/* ============================================================
 * 04 客流暴露评估
 * ============================================================ */
(function () {
  'use strict';
  const MV = window.MV;
  const D = MV.data;
  const state = D.state;
  const C = MV.charts;

  const DIM = {
    E: { name: '环境风险 E', desc: '污染物浓度、超标频次与区域差异' },
    P: { name: '人员暴露 P', desc: '客流密度、停留时间与暴露剂量' },
    D: { name: '设备保障 D', desc: '通风设备完好率与调控能力' },
    M: { name: '管理保障 M', desc: '运维响应、监测覆盖与制度执行' }
  };

  function weights() {
    const w = state.riskWeights;
    const sum = w.E + w.P + w.D + w.M || 1;
    return { E: w.E / sum, P: w.P / sum, D: w.D / sum, M: w.M / sum };
  }
  function level(idx) {
    return idx >= 75 ? '高风险' : idx >= 60 ? '中风险' : '低风险';
  }
  function levelCls(idx) {
    return idx >= 75 ? 'tag-danger' : idx >= 60 ? 'tag-warn' : 'tag-ok';
  }
  function avgZone(st) {
    const zs = D.zones(st);
    const density = zs.reduce((a, z) => a + z.density, 0) / zs.length;
    const dwell = zs.reduce((a, z) => a + z.dwell * z.density, 0) / zs.reduce((a, z) => a + z.density, 0);
    const dose = Math.max.apply(null, zs.map((z) => z.dose));
    return { zs, density: D.round(density, 2), dwell: D.round(dwell, 1), dose };
  }
  function currentPax(st) {
    return D.series.paxHourly(st)[17];
  }

  function kpis() {
    const scoped = MV.scopeStations();
    const w = weights();
    const rank = D.calc.riskRanking(w);
    const pax = scoped.reduce((a, s) => a + currentPax(s), 0);
    const density = D.round(scoped.reduce((a, s) => a + avgZone(s).density, 0) / scoped.length, 2);
    const dwell = D.round(scoped.reduce((a, s) => a + avgZone(s).dwell, 0) / scoped.length, 1);
    const pm = D.round(scoped.reduce((a, s) => a + s.pm25 + 2.4, 0) / scoped.length, 1);
    const top = rank[0];
    const high = rank.filter((r) => r.index >= 75).length;
    const items = [
      { label: '当前在站客流（17:00）', val: pax, dec: 0, unit: '人', icon: 'users', cls: '', foot: '晚高峰时段 · 全线网' },
      { label: '平均客流密度', val: density, dec: 2, unit: '人/m²', icon: 'target', cls: 'cyan', foot: '站台层为密度最高区域' },
      { label: '加权平均停留时间', val: dwell, dec: 1, unit: 'min', icon: 'clock', cls: '', foot: '按分区密度加权（模拟）' },
      { label: '站台 PM₂.₅ 暴露浓度', val: pm, dec: 1, unit: 'μg/m³', icon: 'wind', cls: 'amber', foot: '非环境来源约占站台及车厢 50%（Li 等，2018）' },
      { label: '最高相对暴露风险指数', val: top.index, dec: 1, unit: '—', icon: 'gauge', cls: 'amber', foot: top.station.name + ' · ' + level(top.index) },
      { label: '高风险站点数', val: high, dec: 0, unit: '座', icon: 'alert', cls: 'amber', foot: rank.filter((r) => r.index >= 75).map((r) => r.station.name).join('、') || '暂无' }
    ];
    return items
      .map(
        (k, i) =>
          '<div class="kpi-card" style="animation-delay:' + i * 0.05 + 's"><div class="kpi-top"><span class="kpi-label">' + k.label + '</span><span class="kpi-ico ' + k.cls + '">' + MV.icon(k.icon, 15) + '</span></div>' +
          '<div class="kpi-val"><span data-count="' + k.val + '" data-dec="' + k.dec + '">0</span><small>' + k.unit + '</small></div>' +
          '<div class="kpi-foot"><span>' + k.foot + '</span></div></div>'
      )
      .join('');
  }

  function rankTable() {
    const w = weights();
    const rank = D.calc.riskRanking(w);
    const advise = {
      S02: '高峰时段提高站台新风量，站台门开启时段加强送风，按需通风目标 CO₂ 下调至 900 ppm',
      S05: '优先更换 AHU-01 过滤器，复核大系统送排风量平衡与风阀开度',
      S01: '维持既有通风策略，关注早高峰站台 PM₂.₅ 短时抬升',
      S03: '复核排热风机 EHF-01 功率偏高原因，评估变频调节空间',
      S06: '恢复 PAU-01 风量传感器通信，核实排热风机风量不足',
      S04: '运行状态良好，可作为按需通风试点站点'
    };
    return (
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>排名</th><th>站点</th><th>环境风险 E</th><th>人员暴露 P</th><th>设备保障 D</th><th>管理保障 M</th><th>相对暴露风险指数</th><th>等级</th><th>重点建议</th></tr></thead><tbody>' +
      rank
        .map(
          (r, i) =>
            '<tr><td><span class="rank-badge ' + (i === 0 ? 'top' : i === 1 ? 'top2' : i === 2 ? 'top3' : '') + '">' + (i + 1) + '</span></td>' +
            '<td class="strong">' + r.station.name + '</td><td class="num">' + r.station.score.E + '</td><td class="num">' + r.station.score.P + '</td><td class="num">' + r.station.score.D + '</td><td class="num">' + r.station.score.M + '</td>' +
            '<td class="num strong">' + r.index + '</td><td><span class="tag ' + levelCls(r.index) + '">' + level(r.index) + '</span></td><td style="max-width:300px;font-size:11.5px;color:#5d7b99">' + (advise[r.station.id] || '—') + '</td></tr>'
        )
        .join('') +
      '</tbody></table></div>' +
      '<div class="legend-row" style="margin-top:10px"><span>权重：E ' + Math.round(w.E * 100) + '%</span><span>P ' + Math.round(w.P * 100) + '%</span><span>D ' + Math.round(w.D * 100) + '%</span><span>M ' + Math.round(w.M * 100) + '%</span><span>· 高风险 ≥ 75，中风险 60—75，低风险 &lt; 60</span></div>'
    );
  }

  function zoneTable() {
    const scoped = MV.scopeStations();
    return (
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>站点</th><th>站厅密度</th><th>站台密度</th><th>车厢密度</th><th>站台停留</th><th>车厢停留</th><th>站台 PM₂.₅</th><th>最大暴露剂量</th><th>等级</th></tr></thead><tbody>' +
      scoped
        .map((st) => {
          const az = avgZone(st);
          const total = az.dose;
          return (
            '<tr><td class="strong">' + st.name + '</td><td class="num">' + az.zs[0].density + '</td><td class="num">' + az.zs[1].density + '</td><td class="num">' + az.zs[2].density + '</td>' +
            '<td class="num">' + az.zs[1].dwell + ' min</td><td class="num">' + az.zs[2].dwell + ' min</td><td class="num">' + az.zs[1].ppm + '</td><td class="num strong">' + total + '</td>' +
            '<td><span class="tag ' + (total >= 1.22 ? 'tag-danger' : total >= 0.9 ? 'tag-warn' : 'tag-ok') + '">' + (total >= 1.22 ? '高' : total >= 0.9 ? '中' : '低') + '</span></td></tr>'
          );
        })
        .join('') +
      '</tbody></table></div>' +
      '<div class="note" style="margin-top:10px">' + MV.icon('info', 16) + '<div>暴露剂量为相对指标：浓度比（以 50 μg/m³ 为基准）× 停留时间比（以 4.5 min 为基准）× 密度修正。Li 等（2018）指出车门附近与车厢中部存在暴露空间差异，列车开门时污染物会出现短时变化。</div></div>'
    );
  }

  function mount() {
    const scoped = MV.scopeStations();
    const w = weights();
    const rank = D.calc.riskRanking(w);
    const hours = D.series.hours;
    const focus = state.station === 'ALL' ? rank[0].station : scoped[0];

    /* 分时段客流（柱状图） */
    const paxSeries = hours.map((_, i) => scoped.reduce((a, s) => a + D.series.paxHourly(s)[i], 0));
    C.render(
      'expPax',
      C.bar({
        x: hours.map((h) => h.slice(0, 2)),
        yName: '人次',
        legend: false,
        barMaxWidth: 16,
        series: [{ name: '分时客流', data: paxSeries, color: '#38b6ff', colorEnd: '#1f6fe0' }]
      })
    );

    /* 污染—客流耦合双轴 */
    const pmSeries = hours.map((_, i) => D.round(scoped.reduce((a, s) => a + D.series.pm25Hourly(s)[i], 0) / scoped.length, 1));
    const paxAxis = hours.map((_, i) => Math.round(paxSeries[i] / 100) / 10);
    C.render('expCouple', {
      color: ['#7cc4ff', '#1f6fe0'],
      textStyle: { fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif' },
      tooltip: { trigger: 'axis', backgroundColor: 'rgba(255,255,255,.97)', borderColor: '#cfe2f7', textStyle: { color: '#12304f', fontSize: 12 } },
      legend: { top: 0, right: 4, icon: 'roundRect', itemWidth: 10, itemHeight: 6, textStyle: { color: '#4d6b88', fontSize: 11 } },
      grid: { left: 10, right: 12, top: 40, bottom: 6, containLabel: true },
      xAxis: { type: 'category', data: hours.map((h) => h.slice(0, 2)), boundaryGap: false, axisLine: { lineStyle: { color: '#c9dcf2' } }, axisTick: { show: false }, axisLabel: { color: '#6a88a6', fontSize: 11 } },
      yAxis: [
        { type: 'value', name: '人次(千)', nameTextStyle: { color: '#8aa3bd', fontSize: 11 }, splitLine: { lineStyle: { color: '#e8f1fb', type: 'dashed' } }, axisLabel: { color: '#6a88a6', fontSize: 11 } },
        { type: 'value', name: 'μg/m³', nameTextStyle: { color: '#8aa3bd', fontSize: 11 }, splitLine: { show: false }, axisLabel: { color: '#6a88a6', fontSize: 11 } }
      ],
      series: [
        {
          name: '客流量（千人次）',
          type: 'line',
          yAxisIndex: 0,
          data: paxAxis,
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 2.2, color: '#7cc4ff' },
          areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#7cc4ff55' }, { offset: 1, color: '#7cc4ff05' }]) }
        },
        {
          name: '站台 PM₂.₅',
          type: 'line',
          yAxisIndex: 1,
          data: pmSeries,
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 2.4, color: '#1f6fe0' }
        }
      ]
    });

    /* 停留时间分布 */
    const zonesAvg = ['站厅层', '站台层', '车厢内', '出入口通道'].map((name, i) => D.round(scoped.reduce((a, s) => a + D.zones(s)[i].dwell, 0) / scoped.length, 1));
    C.render(
      'expDwell',
      C.bar({
        horizontal: true,
        x: ['站厅层', '站台层', '车厢内', '出入口通道'],
        yName: 'min',
        legend: false,
        label: '{c}',
        series: [{ name: '平均停留时间', data: zonesAvg, color: '#38c6f4', colorEnd: '#2f9bff' }]
      })
    );

    /* 四维风险雷达 */
    const avgScore = { E: 63, P: 63.5, D: 77.3, M: 78.3 };
    C.render(
      'expRadar',
      C.radar({
        radius: '60%',
        indicators: [
          { name: '环境风险 E', max: 100 },
          { name: '人员暴露 P', max: 100 },
          { name: '设备保障 D', max: 100 },
          { name: '管理保障 M', max: 100 }
        ],
        series: [
          { name: focus.name, values: [focus.score.E, focus.score.P, focus.score.D, focus.score.M], color: '#1f6fe0' },
          { name: '全线网均值', values: [avgScore.E, avgScore.P, avgScore.D, avgScore.M], color: '#8fd0ff' }
        ]
      })
    );

    /* 分区暴露剂量 */
    const az = avgZone(focus);
    C.render(
      'expZone',
      C.bar({
        x: az.zs.map((z) => z.zone),
        yName: '相对剂量',
        legend: false,
        label: '{c}',
        series: [{ name: '暴露剂量', data: az.zs.map((z) => z.dose), color: '#3aa8ff', colorEnd: '#1f6fe0' }]
      })
    );
  }

  MV.routes.exposure = {
    toolbar() {
      return (
        '<span class="tool-label">客流与暴露</span>' +
        '<label class="chip-btn"><select data-change="station">' + MV.stationOptions() + '</select></label>' +
        '<span class="tool-sep"></span>' +
        '<button class="chip-btn" type="button" data-act="expJump" data-target="expPaxPanel">' + MV.icon('users', 14) + '客流查询</button>' +
        '<button class="chip-btn" type="button" data-act="expJump" data-target="expZonePanel">' + MV.icon('target', 14) + '密度分析</button>' +
        '<button class="chip-btn" type="button" data-act="expJump" data-target="expDwellPanel">' + MV.icon('clock', 14) + '停留分析</button>' +
        '<button class="chip-btn" type="button" data-act="expJump" data-target="expCouplePanel">' + MV.icon('layers', 14) + '时段对比 / 耦合分析</button>' +
        '<button class="chip-btn" type="button" data-act="expWeight">' + MV.icon('sliders', 14) + '权重设置</button>' +
        '<button class="chip-btn" type="button" data-act="expCalc">' + MV.icon('gauge', 14) + '风险计算</button>' +
        '<span class="tool-spacer"></span>' +
        '<button class="chip-btn primary" type="button" data-act="expList">' + MV.icon('file', 14) + '生成治理清单</button>'
      );
    },
    render() {
      const rank = D.calc.riskRanking(weights());
      const top = rank[0];
      return (
        '<div class="kpi-grid">' + kpis() + '</div>' +
        '<div class="grid g-main mt">' +
        '<div class="panel" id="expCouplePanel"><div class="panel-head"><div class="panel-title"><h3>污染物浓度与客流耦合曲线</h3><small>站台 PM₂.₅（右轴）与分时客流（左轴）同一时间轴</small></div></div><div class="panel-body"><div id="expCouple" class="chart"></div></div></div>' +
        '<div class="panel" id="expPaxPanel"><div class="panel-head"><div class="panel-title"><h3>分时段客流</h3><small>单位：人次 · 早晚高峰特征</small></div></div><div class="panel-body"><div id="expPax" class="chart"></div></div></div>' +
        '</div>' +

        '<div class="grid g-3 mt">' +
        '<div class="panel" id="expDwellPanel"><div class="panel-head"><div class="panel-title"><h3>人员停留时间分布</h3><small>单位：min</small></div></div><div class="panel-body"><div id="expDwell" class="chart chart-sm"></div></div></div>' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>四维暴露风险评分</h3><small>' + top.station.name + '（最高）与全线网均值</small></div></div><div class="panel-body"><div id="expRadar" class="chart chart-sm"></div></div></div>' +
        '<div class="panel" id="expZonePanel"><div class="panel-head"><div class="panel-title"><h3>分区暴露剂量</h3><small>' + top.station.name + ' · 相对指数</small></div></div><div class="panel-body"><div id="expZone" class="chart chart-sm"></div></div></div>' +
        '</div>' +

        '<div class="panel mt"><div class="panel-head"><div class="panel-title"><h3>站点风险排名</h3><small>相对暴露风险指数 = E×w₁ + P×w₂ + D×w₃ + M×w₄（权重可调）</small></div>' +
        '<div class="panel-actions"><button class="chip-btn primary" type="button" data-act="expWeight">' + MV.icon('sliders', 14) + '权重设置</button></div></div>' +
        '<div class="panel-body">' + rankTable() + '</div></div>' +

        '<div class="panel mt"><div class="panel-head"><div class="panel-title"><h3>分区暴露基础数据</h3><small>客流密度（人/m²）· 停留时间 · 站台 PM₂.₅（μg/m³）</small></div></div><div class="panel-body">' + zoneTable() + '</div></div>' +
        MV.litLine(['L2'], '非环境来源颗粒物约占站台及车厢 PM₂.₅ 的 50%，车门附近与车厢中部暴露存在空间差异；香港地铁研究数值不能直接作为其他城市固定参数。')
      );
    },
    mount() {
      mount();
      MV.onChange('station', function (v) {
        state.station = v;
        MV.refresh();
      });
      MV.act('expJump', function (d) {
        const el = document.getElementById(d.target);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      MV.act('expWeight', function () {
        const w = weights();
        const body =
          '<div class="note">' + MV.icon('info', 16) + '<div>四维权重合计将自动归一化。权重设置需有依据：默认 E、P 各 0.35，D、M 各 0.15，可根据运营管理重点调整并保存。</div></div>' +
          '<div class="mt" style="display:flex;flex-direction:column;gap:12px">' +
          Object.keys(DIM)
            .map(
              (k) =>
                '<div><div class="slider-row"><span title="' + DIM[k].desc + '">' + DIM[k].name + '</span><input type="range" min="0" max="100" step="5" value="' + Math.round(w[k] * 100) + '" data-w="' + k + '"><b id="wv' + k + '">' + Math.round(w[k] * 100) + '%</b></div>' +
                '<div style="font-size:11px;color:#93abc4;margin-top:3px;padding-left:108px">' + DIM[k].desc + '</div></div>'
            )
            .join('') +
          '</div>';
        MV.modal({
          title: '风险评价权重设置',
          sub: '环境风险 E · 人员暴露 P · 设备保障 D · 管理保障 M',
          body: body,
          footer: '<button class="btn btn-ghost" data-close>取消</button><button class="btn btn-primary" id="wSave">保存权重并重新计算</button>',
          onMount(el, close) {
            const vals = {};
            Object.keys(DIM).forEach((k) => {
              const input = el.querySelector('[data-w="' + k + '"]');
              vals[k] = Number(input.value) / 100;
              input.addEventListener('input', function () {
                vals[k] = Number(input.value) / 100;
                el.querySelector('#wv' + k).textContent = input.value + '%';
              });
            });
            el.querySelector('#wSave').addEventListener('click', function () {
              const sum = vals.E + vals.P + vals.D + vals.M;
              if (sum <= 0) return MV.toast('权重合计不能为 0', 'warn');
              state.riskWeights = { E: vals.E / sum, P: vals.P / sum, D: vals.D / sum, M: vals.M / sum };
              const s = MV.settings();
              s.weights = state.riskWeights;
              MV.saveSettings(s);
              D.addLog(null, '权重设置', '调整风险权重 E' + Math.round(state.riskWeights.E * 100) + ' / P' + Math.round(state.riskWeights.P * 100) + ' / D' + Math.round(state.riskWeights.D * 100) + ' / M' + Math.round(state.riskWeights.M * 100));
              close();
              MV.refresh();
              MV.toast('权重已保存，风险排名已重新计算', 'ok');
            });
          }
        });
      });
      MV.act('expCalc', function () {
        const rank = D.calc.riskRanking(weights());
        const w = weights();
        MV.modal({
          title: '相对暴露风险计算结果',
          sub: '按当前权重重算 6 座站点',
          cls: 'wide',
          body:
            '<div class="table-wrap"><table class="tbl"><thead><tr><th>排名</th><th>站点</th><th>E×' + w.E.toFixed(2) + '</th><th>P×' + w.P.toFixed(2) + '</th><th>D×' + w.D.toFixed(2) + '</th><th>M×' + w.M.toFixed(2) + '</th><th>风险指数</th><th>等级</th></tr></thead><tbody>' +
            rank.map((r, i) => '<tr><td>' + (i + 1) + '</td><td class="strong">' + r.station.name + '</td><td class="num">' + D.round(r.station.score.E * w.E, 1) + '</td><td class="num">' + D.round(r.station.score.P * w.P, 1) + '</td><td class="num">' + D.round(r.station.score.D * w.D, 1) + '</td><td class="num">' + D.round(r.station.score.M * w.M, 1) + '</td><td class="num strong">' + r.index + '</td><td><span class="tag ' + levelCls(r.index) + '">' + level(r.index) + '</span></td></tr>').join('') +
            '</tbody></table></div><div class="note" style="margin-top:10px">' + MV.icon('info', 16) + '<div>相对暴露风险指数用于站间横向比较，不代表绝对健康风险；评分维度为模拟构造，实际应用需结合现场实测与运营评估。</div></div>',
          footer: '<button class="btn btn-primary" data-close>关闭</button>'
        });
        MV.toast('风险指数已重新计算', 'ok');
      });
      MV.act('expList', function () {
        const rank = D.calc.riskRanking(weights()).filter((r) => r.index >= 60);
        const body =
          '<div class="note warn">' + MV.icon('alert', 16) + '<div>重点治理站点清单：风险指数 ≥ 60 的站点，按指数降序排列。</div></div>' +
          '<div class="table-wrap mt"><table class="tbl"><thead><tr><th>优先级</th><th>站点</th><th>风险指数</th><th>主要短板</th><th>建议措施</th></tr></thead><tbody>' +
          rank
            .map((r, i) => {
              const s = r.station.score;
              const low = Object.keys(s).sort((a, b) => s[b] - s[a]).pop();
              const lowMap = { E: '环境风险偏高', P: '人员暴露偏高', D: '设备保障偏弱', M: '管理保障偏弱' };
              const actMap = { E: '提高站台新风比，强化高峰时段送风', P: '优化客流动线与站台候车组织，缩短高峰停留', D: '更换高阻过滤器、复核送排风平衡', M: '加密巡检与报警响应，完善运维记录' };
              return '<tr><td><span class="rank-badge top">' + (i + 1) + '</span></td><td class="strong">' + r.station.name + '</td><td class="num">' + r.index + '</td><td>' + lowMap[low] + '</td><td>' + actMap[low] + '</td></tr>';
            })
            .join('') +
          '</tbody></table></div>';
        MV.modal({
          title: '重点治理站点清单',
          sub: '共 ' + rank.length + ' 座站点纳入重点治理',
          cls: 'wide',
          body: body,
          footer: '<button class="btn btn-ghost" data-close>关闭</button><button class="btn btn-primary" id="expListDl">导出清单</button>',
          onMount(el, close) {
            el.querySelector('#expListDl').addEventListener('click', function () {
              MV.exportCSV('重点治理站点清单_' + D.nowStr().slice(0, 10), ['优先级', '站点', '相对暴露风险指数', '等级'], rank.map((r, i) => [i + 1, r.station.name, r.index, level(r.index)]));
              MV.toast('已导出重点治理站点清单（CSV）', 'ok');
              D.addLog(null, '生成清单', '导出重点治理站点清单 ' + rank.length + ' 座');
            });
          }
        });
      });
    },
    exportData() {
      const rank = D.calc.riskRanking(weights());
      MV.exportCSV('客流暴露风险评估_' + D.nowStr().slice(0, 10), ['排名', '站点', '环境风险E', '人员暴露P', '设备保障D', '管理保障M', '相对暴露风险指数', '等级'], rank.map((r, i) => [i + 1, r.station.name, r.station.score.E, r.station.score.P, r.station.score.D, r.station.score.M, r.index, level(r.index)]));
      MV.toast('已导出客流暴露风险评估结果（CSV）', 'ok');
    }
  };
})();
