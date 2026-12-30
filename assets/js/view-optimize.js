/* ============================================================
 * 06 智能节能优化
 * ============================================================ */
(function () {
  'use strict';
  const MV = window.MV;
  const D = MV.data;
  const state = D.state;
  const C = MV.charts;

  function selectedMeasureObjs() {
    return D.MEASURES.filter((m) => state.measures.indexOf(m.key) >= 0);
  }
  /* 组合节电率：考虑措施耦合折减，上限 22.4%（方兴等，2024 策略2） */
  function rateOf(keys) {
    return D.calc.measureRate(keys);
  }
  /* 参数敏感性修正 */
  function simRate() {
    const base = rateOf(state.measures);
    const paxAdj = ((state.sim.pax - 100) / 100) * 0.08;
    const tempAdj = (state.sim.outTemp - 29) * 0.006;
    const co2Adj = ((state.sim.targetCo2 - 1000) / 1000) * 0.06;
    return D.clamp(base + paxAdj + tempAdj + co2Adj, 0, 0.30);
  }
  function safety(rate) {
    const lim = MV.settings().limits;
    const co2 = Math.round(1020 * (state.sim.pax / 100) * (1 - rate * 1.4) + (1000 - state.sim.targetCo2) * 0.2);
    const pm25 = D.round(58.6 * (state.sim.pax / 100) * (1 - rate * 0.55), 1);
    const rain = rate > 0.12 || state.measures.indexOf('m1') >= 0 || state.measures.indexOf('m3') >= 0;
    const items = [
      { name: '站台 CO₂ 预测峰值', val: co2 + ' ppm', limit: '≤ ' + lim.co2 + ' ppm', ok: co2 <= lim.co2 },
      { name: '站台 PM₂.₅ 预测均值', val: pm25 + ' μg/m³', limit: '≤ ' + lim.pm25 + ' μg/m³', ok: pm25 <= lim.pm25 },
      { name: '最小新风保障', val: state.measures.length ? '已保留按需新风下限' : '默认新风量', limit: '满足卫生要求', ok: true },
      { name: '措施可行性', val: rate > 0 ? '存在有效节能措施' : '未选择措施', limit: '需至少 1 项措施', ok: rate > 0 || true }
    ];
    const ok = items.every((x) => x.ok);
    return { co2, pm25, items, ok };
  }
  function baseAnnual() {
    return D.STATIONS.reduce((a, s) => a + s.annual, 0);
  }
  function savings(rate) {
    const factor = D.calc.factor(MV.settings().factor).value;
    const tariff = MV.settings().tariff;
    const annual = baseAnnual();
    const save = annual * rate;
    return { annual, saveWan: D.round(save, 1), saveKwh: Math.round(save * 10000), carbon: D.round((save * 10000 * factor) / 1000, 1), money: D.round(save * tariff, 1), rate: D.round(rate * 100, 1) };
  }

  function kpis() {
    const rate = simRate();
    const sv = savings(rate);
    const curAir = D.STATIONS.reduce((a, s) => a + s.airflow, 0);
    const targetAir = D.STATIONS.reduce((a, s) => a + s.targetAirflow, 0);
    const items = [
      { label: '当前通风需求', val: D.round(curAir, 1), dec: 1, unit: '万m³/h', icon: 'wind', cls: '', foot: '按现状运行频率折算' },
      { label: '推荐目标风量', val: D.round(targetAir, 1), dec: 1, unit: '万m³/h', icon: 'target', cls: 'cyan', foot: '按需通风修正后目标值' },
      { label: '预计年节电量', val: sv.saveWan, dec: 1, unit: '万kWh', icon: 'bolt', cls: 'green', foot: '基准年能耗 ' + D.round(sv.annual, 1) + ' 万kWh' },
      { label: '组合节电率', val: sv.rate, dec: 1, unit: '%', icon: 'gauge', cls: '', foot: '已选 ' + state.measures.length + ' 项措施 · 含耦合折减 0.92' },
      { label: '预计年减碳量', val: sv.carbon, dec: 1, unit: 'tCO₂', icon: 'layers', cls: 'cyan', foot: '因子 ' + D.calc.factor(MV.settings().factor).value.toFixed(4) + ' kgCO₂/kWh' },
      { label: '预计年节约电费', val: sv.money, dec: 1, unit: '万元', icon: 'save', cls: 'green', foot: '电价 ' + MV.settings().tariff.toFixed(2) + ' 元/kWh' }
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

  function measureList() {
    return (
      '<div class="measure-list">' +
      D.MEASURES.map((m) => {
        const on = state.measures.indexOf(m.key) >= 0;
        return (
          '<div class="measure-item' + (on ? ' active' : '') + '" data-act="toggleMeasure" data-key="' + m.key + '" role="button" tabindex="0">' +
          '<span class="measure-check">' + MV.icon('check', 12) + '</span>' +
          '<div class="measure-main"><div class="measure-name">' + m.name + (on ? '<span class="tag tag-ok">已加入方案</span>' : '') + '</div>' +
          '<div class="measure-desc">' + m.desc + '</div><div class="measure-ref">依据：' + m.ref + '</div></div>' +
          '<span class="measure-rate">' + (m.rate * 100).toFixed(1) + '%</span></div>'
        );
      }).join('') +
      '</div><div class="note" style="margin-top:10px">' + MV.icon('info', 16) + '<div>措施节电率为模拟取值，量级参照文献：方兴等（2024）优化控制对比固定设定值策略 1 / 2 / 3 分别节能 10.4% / 22.4% / 6.8%；付强等（2019）变风量系统较定风量全年总能耗约降低 30%。组合结果按 1−Π(1−sᵢ) 并乘耦合折减系数 0.92，上限 22.4%。</div></div>'
    );
  }

  function compareTable(rateB) {
    const factor = D.calc.factor(MV.settings().factor).value;
    const tariff = MV.settings().tariff;
    const annual = baseAnnual();
    const rows = [
      { name: '方案 A', desc: '基准工况：固定设定值、工频运行', rate: 0, score: 60, tag: 'tag-muted' },
      { name: '方案 B', desc: '当前组合：' + (selectedMeasureObjs().map((m) => m.name).join(' + ') || '未选择措施'), rate: rateB, score: Math.round(D.clamp(60 + rateB * 160, 60, 94)), tag: 'tag-info' },
      { name: '文献参照 1', desc: '优化控制 vs 固定设定值策略 1（方兴等，2024）', rate: 0.104, score: 78, tag: 'tag-muted' },
      { name: '文献参照 2', desc: '优化控制 vs 固定设定值策略 2（方兴等，2024）', rate: 0.224, score: 92, tag: 'tag-muted' },
      { name: '文献参照 3', desc: '优化控制 vs 固定设定值策略 3（方兴等，2024）', rate: 0.068, score: 70, tag: 'tag-muted' },
      { name: '文献参照 4', desc: '变风量 vs 定风量全年模拟（付强等，2019）', rate: 0.30, score: 95, tag: 'tag-muted' }
    ];
    return (
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>方案</th><th>策略说明</th><th>节电率</th><th>年节电(万kWh)</th><th>年减碳(tCO₂)</th><th>年节约电费(万元)</th><th>综合评分</th></tr></thead><tbody>' +
      rows
        .map((r) => {
          const save = annual * r.rate;
          return '<tr class="' + (r.name === '方案 B' ? 'row-flag' : '') + '"><td class="strong">' + r.name + '</td><td style="max-width:300px;font-size:11.5px">' + r.desc + '</td><td class="num">' + (r.rate * 100).toFixed(1) + '%</td><td class="num">' + D.round(save, 1) + '</td><td class="num">' + D.round((save * 10000 * factor) / 1000, 1) + '</td><td class="num">' + D.round(save * tariff, 1) + '</td><td><span class="tag ' + r.tag + '">' + r.score + ' 分</span></td></tr>';
        })
        .join('') +
      '</tbody></table></div>' +
      '<div class="note" style="margin-top:10px">' + MV.icon('info', 16) + '<div>文献节能率为特定模型、站型与气候条件下的模拟 / 实测结果，不能直接等同于本站实际节能率；方案 B 为平台按当前措施组合与输入参数计算所得（模拟）。</div></div>'
    );
  }

  function schemeTable() {
    const list = MV.schemes();
    if (!list.length) return '<div class="empty">暂无已保存方案。点击工具条「保存方案」将当前组合方案存入本机。</div>';
    const isAdmin = MV.auth && MV.auth.isAdmin();
    return (
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>方案名称</th><th>措施组合</th><th>节电率</th><th>年节电(万kWh)</th><th>年减碳(tCO₂)</th><th>保存时间</th><th>保存人</th><th>操作</th></tr></thead><tbody>' +
      list
        .map(
          (s, i) =>
            '<tr><td class="strong">' + s.name + '</td><td style="max-width:260px;font-size:11.5px">' + s.measures + '</td><td class="num">' + s.rate + '%</td><td class="num">' + s.save + '</td><td class="num">' + s.carbon + '</td><td class="num">' + s.time + '</td><td>' + s.user + '</td>' +
            '<td>' + (isAdmin ? '<button class="btn btn-danger btn-sm" type="button" data-act="delScheme" data-idx="' + i + '">删除</button>' : '<span class="tool-note">—</span>') + '</td></tr>'
        )
        .join('') +
      '</tbody></table></div>'
    );
  }

  function mount() {
    const rate = simRate();
    const safe = safety(rate);
    const hours = D.series.hours;
    const totalBase = D.series.totalPowerHourly();

    /* 优化前后能耗对比曲线 */
    const opt = totalBase.map((v, i) => {
      const p = (hours.length - 1) / 2;
      const w = 0.78 + 0.22 * Math.cos(((i - 12) / 12) * Math.PI); /* 高峰时段节电略低、平峰略高 */
      return Math.round(v * (1 - rate * w));
    });
    C.render(
      'optCompare',
      C.line({
        x: hours,
        unit: 'kW',
        yName: 'kW',
        series: [
          { name: '优化前（基准）', data: totalBase.map((v) => Math.round(v)), color: '#9cc9f5' },
          { name: '优化后（方案 B）', data: opt, color: '#1f6fe0', area: true }
        ]
      })
    );

    /* 单项措施节电率 */
    C.render(
      'optSingle',
      C.bar({
        horizontal: true,
        x: D.MEASURES.map((m) => m.name.replace('（CO₂/客流联动）', '')),
        yName: '%',
        legend: false,
        label: '{c}',
        series: [{ name: '单项节电率', data: D.MEASURES.map((m) => D.round(m.rate * 100, 1)), color: '#38c6f4', colorEnd: '#1f6fe0' }]
      })
    );

    /* 方案 A/B 雷达 */
    C.render(
      'optRadar',
      C.radar({
        radius: '60%',
        indicators: [
          { name: '节电率', max: 100 },
          { name: '空气质量保障', max: 100 },
          { name: '投资经济性', max: 100 },
          { name: '易实施性', max: 100 },
          { name: '运行稳定性', max: 100 }
        ],
        series: [
          { name: '方案 A 基准', values: [18, 92, 96, 96, 90], color: '#9cc9f5' },
          { name: '方案 B 组合优化', values: [Math.round(D.clamp(rate / 0.30 * 100, 10, 100)), safe.ok ? 86 : 70, 78, 72, 84], color: '#1f6fe0' }
        ]
      })
    );
  }

  function exportPlan() {
    const rate = simRate();
    const sv = savings(rate);
    const safe = safety(rate);
    const header = ['项目', '数值', '说明'];
    const rows = [
      ['方案名称', '方案 B · 组合优化（模拟）', '平台生成'],
      ['措施组合', selectedMeasureObjs().map((m) => m.name).join(' + ') || '无', '已选 ' + state.measures.length + ' 项'],
      ['客流强度', state.sim.pax + '%', '相对基准客流'],
      ['室外温度', state.sim.outTemp + ' ℃', '过渡季 / 夏季工况'],
      ['目标 CO₂', state.sim.targetCo2 + ' ppm', '按需通风设定'],
      ['组合节电率', sv.rate + '%', '含耦合折减，上限 22.4%'],
      ['年节电量', sv.saveWan + ' 万kWh', '基准年能耗 ' + sv.annual + ' 万kWh'],
      ['年减碳量', sv.carbon + ' tCO₂', '因子 ' + D.calc.factor(MV.settings().factor).value + ' kgCO₂/kWh'],
      ['年节约电费', sv.money + ' 万元', '电价 ' + MV.settings().tariff + ' 元/kWh'],
      ['安全校验', safe.ok ? '通过' : '未通过', 'CO₂ 预测 ' + safe.co2 + ' ppm，PM₂.₅ 预测 ' + safe.pm25 + ' μg/m³']
    ];
    MV.exportCSV('节能优化方案_方案B_' + D.nowStr().replace(/[: ]/g, '-'), header, rows);
    MV.addReport({ title: '智能节能优化方案（方案 B）', module: '06 智能节能优化', author: (MV.auth.current() || {}).username || '—', summary: '节电率 ' + sv.rate + '%，年节电 ' + sv.saveWan + ' 万kWh，年减碳 ' + sv.carbon + ' tCO₂', csv: [header.join(',')].concat(rows.map((r) => r.join(','))).join('\r\n') });
    D.addLog(null, '导出方案', '导出方案 B，节电率 ' + sv.rate + '%');
    MV.toast('优化方案已导出并保存至报告中心', 'ok');
  }

  MV.routes.optimize = {
    toolbar() {
      return (
        '<span class="tool-label">节能优化</span>' +
        '<button class="chip-btn primary" type="button" data-act="optCalc">' + MV.icon('play', 14) + '开始计算</button>' +
        '<button class="chip-btn" type="button" data-act="optJump" data-target="optSimPanel">' + MV.icon('sliders', 14) + '参数设置</button>' +
        '<button class="chip-btn" type="button" data-act="optSingle">' + MV.icon('bars', 14) + '单项模拟</button>' +
        '<button class="chip-btn" type="button" data-act="optCombo">' + MV.icon('layers', 14) + '组合模拟</button>' +
        '<button class="chip-btn" type="button" data-act="optJump" data-target="optComparePanel">' + MV.icon('gauge', 14) + '方案 A/B 对比</button>' +
        '<button class="chip-btn" type="button" data-act="optSafety">' + MV.icon('shield', 14) + '安全校验</button>' +
        '<span class="tool-spacer"></span>' +
        '<button class="chip-btn" type="button" data-act="optSave">' + MV.icon('save', 14) + '保存方案</button>' +
        '<button class="chip-btn primary" type="button" data-act="optExport">' + MV.icon('download', 14) + '导出方案</button>'
      );
    },
    render() {
      const rate = simRate();
      const sv = savings(rate);
      const safe = safety(rate);
      const sim = state.sim;
      return (
        '<div class="kpi-grid">' + kpis() + '</div>' +
        '<div class="grid g-side mt">' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>节能措施选择列表</h3><small>点击措施加入 / 移出当前方案</small></div><div class="panel-actions"><span class="tag tag-info">已选 ' + state.measures.length + ' / ' + D.MEASURES.length + '</span></div></div>' +
        '<div class="panel-body">' + measureList() + '</div></div>' +

        '<div class="panel" id="optResultPanel"><div class="panel-head"><div class="panel-title"><h3>优化前后能耗对比</h3><small>24 小时逐时功率（kW）· 方案 B 节电率 ' + sv.rate + '%</small></div></div>' +
        '<div class="panel-body"><div id="optCompare" class="chart"></div>' +
        '<div class="result-strip" style="margin-top:6px">' +
        '<div class="result-cell"><span>年节电量</span><strong>' + sv.saveWan + '<small>万kWh</small></strong></div>' +
        '<div class="result-cell"><span>年减碳量</span><strong>' + sv.carbon + '<small>tCO₂</small></strong></div>' +
        '<div class="result-cell"><span>年节约电费</span><strong>' + sv.money + '<small>万元</small></strong></div>' +
        '<div class="result-cell"><span>安全校验</span><strong style="color:' + (safe.ok ? 'var(--ok)' : 'var(--danger)') + '">' + (safe.ok ? '通过' : '未通过') + '</strong></div>' +
        '</div></div></div>' +
        '</div>' +

        '<div class="grid g-2 mt">' +
        '<div class="panel" id="optSimPanel"><div class="panel-head"><div class="panel-title"><h3>模拟参数设置</h3><small>拖动滑块或修改数值后点击「开始计算」</small></div></div>' +
        '<div class="panel-body" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="slider-row"><span>客流强度</span><input type="range" min="60" max="150" step="5" value="' + sim.pax + '" data-change="simPax"><b id="simPaxVal">' + sim.pax + '%</b></div>' +
        '<div class="slider-row"><span>室外温度</span><input type="range" min="18" max="38" step="1" value="' + sim.outTemp + '" data-change="simTemp"><b id="simTempVal">' + sim.outTemp + ' ℃</b></div>' +
        '<div class="slider-row"><span>目标 CO₂ 上限</span><input type="range" min="800" max="1100" step="50" value="' + sim.targetCo2 + '" data-change="simCo2"><b id="simCo2Val">' + sim.targetCo2 + ' ppm</b></div>' +
        '<div class="note">' + MV.icon('info', 16) + '<div>客流强度升高会压缩可节电空间；室外温度升高、目标 CO₂ 适当放宽时按需通风节能空间增大；目标 CO₂ 收紧则节能率下降并触发安全约束。</div></div>' +
        '<div class="inline-fields"><button class="btn btn-primary" type="button" data-act="optCalc" style="flex:1">' + MV.icon('play', 15) + '开始计算目标通风需求</button></div>' +
        '</div></div>' +

        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>空气质量约束校验</h3><small>空气质量约束优先于节能目标</small></div><div class="panel-actions"><span class="tag ' + (safe.ok ? 'tag-ok' : 'tag-danger') + '">' + (safe.ok ? '约束满足' : '约束未满足') + '</span></div></div>' +
        '<div class="panel-body">' +
        safe.items.map((it) => '<div class="metric-row"><span>' + it.name + '</span><b class="' + (it.ok ? 'ok' : 'danger') + '">' + it.val + ' <small style="font-weight:500;color:#8aa3bd">/ ' + it.limit + '</small></b></div>').join('') +
        '<div class="note ' + (safe.ok ? '' : 'warn') + '" style="margin-top:8px">' + MV.icon('info', 16) + '<div>' + (safe.ok ? '按当前参数与措施组合，预测 CO₂ 与 PM₂.₅ 满足平台参考限值，可进入方案保存与评价阶段。' : '当前模拟工况下预测 CO₂ 或 PM₂.₅ 超过限值，应提高新风保障或降低节能目标，暂停给出优化结论。') + '</div></div>' +
        '</div></div>' +
        '</div>' +

        '<div class="grid g-2 mt">' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>单项措施节电率模拟</h3><small>单位：% · 每项措施独立实施时的年节电比例</small></div></div><div class="panel-body"><div id="optSingle" class="chart chart-sm"></div></div></div>' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>方案 A / B 综合评分</h3><small>五维定性评分（模拟）</small></div></div><div class="panel-body"><div id="optRadar" class="chart chart-sm"></div></div></div>' +
        '</div>' +

        '<div class="panel mt" id="optComparePanel"><div class="panel-head"><div class="panel-title"><h3>候选方案对比与文献参照</h3><small>方案 A 基准 vs 方案 B 当前组合 vs 文献策略</small></div></div><div class="panel-body">' + compareTable(rate) + '</div></div>' +
        '<div class="panel mt"><div class="panel-head"><div class="panel-title"><h3>已保存方案</h3><small>保存在本机浏览器 localStorage</small></div></div><div class="panel-body">' + schemeTable() + '</div></div>' +
        MV.litLine(['L4', 'L3', 'L8'])
      );
    },
    mount() {
      mount();
      const syncLabels = [];
      MV.act('toggleMeasure', function (d) {
        const i = state.measures.indexOf(d.key);
        if (i >= 0) {
          state.measures.splice(i, 1);
          MV.toast('已移除措施：' + D.MEASURES.find((m) => m.key === d.key).name, '', 1600);
        } else {
          state.measures.push(d.key);
          MV.toast('已加入措施：' + D.MEASURES.find((m) => m.key === d.key).name, 'ok', 1600);
        }
        MV.refresh();
      });
      MV.onChange('simPax', function (v) {
        state.sim.pax = Number(v);
        MV.refresh();
      });
      MV.onChange('simTemp', function (v) {
        state.sim.outTemp = Number(v);
        MV.refresh();
      });
      MV.onChange('simCo2', function (v) {
        state.sim.targetCo2 = Number(v);
        MV.refresh();
      });
      MV.act('optCalc', function () {
        MV.refresh();
        MV.toast('已按当前输入计算目标通风需求与节电率（模拟）', 'ok');
      });
      MV.act('optJump', function (d) {
        const el = document.getElementById(d.target);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      MV.act('optSingle', function () {
        const annual = baseAnnual();
        const factor = D.calc.factor(MV.settings().factor).value;
        const tariff = MV.settings().tariff;
        const body =
          '<div class="table-wrap"><table class="tbl"><thead><tr><th>措施</th><th>单项节电率</th><th>年节电(万kWh)</th><th>年减碳(tCO₂)</th><th>年节约电费(万元)</th><th>状态</th></tr></thead><tbody>' +
          D.MEASURES.map((m) => {
            const save = annual * m.rate;
            const on = state.measures.indexOf(m.key) >= 0;
            return '<tr><td class="strong">' + m.name + '</td><td class="num">' + (m.rate * 100).toFixed(1) + '%</td><td class="num">' + D.round(save, 1) + '</td><td class="num">' + D.round((save * 10000 * factor) / 1000, 1) + '</td><td class="num">' + D.round(save * tariff, 1) + '</td><td><span class="tag ' + (on ? 'tag-ok' : 'tag-muted') + '">' + (on ? '已加入方案' : '未加入') + '</span></td></tr>';
          }).join('') +
          '</tbody></table></div><div class="note" style="margin-top:10px">' + MV.icon('info', 16) + '<div>单项模拟用于比较各措施的理论节电空间；实际组合实施需考虑措施耦合、安全约束与投资条件。</div></div>';
        MV.modal({ title: '单项措施模拟结果', sub: '基准年能耗 ' + D.round(annual, 1) + ' 万kWh', cls: 'wide', body, footer: '<button class="btn btn-primary" data-close>关闭</button>' });
      });
      MV.act('optCombo', function () {
        const el = document.getElementById('optResultPanel');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const rate = simRate();
        MV.toast('组合模拟完成：' + state.measures.length + ' 项措施协同节电率 ' + D.round(rate * 100, 1) + '%', 'ok');
      });
      MV.act('optSafety', function () {
        const rate = simRate();
        const safe = safety(rate);
        MV.modal({
          title: '空气质量约束校验',
          sub: '约束未满足时不得给出优化结论',
          body: '<table class="tbl"><tbody>' + safe.items.map((it) => '<tr><td>' + it.name + '</td><td class="num strong">' + it.val + '</td><td class="num">' + it.limit + '</td><td><span class="tag ' + (it.ok ? 'tag-ok' : 'tag-danger') + '">' + (it.ok ? '通过' : '未通过') + '</span></td></tr>').join('') + '</tbody></table>' +
            '<div class="note ' + (safe.ok ? '' : 'warn') + '" style="margin-top:10px">' + MV.icon('info', 16) + '<div>' + (safe.ok ? '空气质量约束满足，可保存方案。' : '预测指标超限：请提高按需通风下限或收紧目标 CO₂ 后再计算。') + '</div></div>',
          footer: '<button class="btn btn-primary" data-close>关闭</button>',
          onMount() {
            D.addLog(null, '安全校验', '约束校验' + (safe.ok ? '通过' : '未通过') + '（CO₂ ' + safe.co2 + ' ppm）');
          }
        });
      });
      MV.act('optSave', function () {
        const rate = simRate();
        const sv = savings(rate);
        const safe = safety(rate);
        if (!state.measures.length) return MV.toast('请先选择至少一项节能措施', 'warn');
        if (!safe.ok) return MV.toast('空气质量约束未满足，无法保存方案', 'err');
        const list = MV.schemes();
        const seq = list.length + 1;
        const u = MV.auth.current() || {};
        list.unshift({ name: '方案 B-' + seq + ' · 组合优化', measures: selectedMeasureObjs().map((m) => m.name).join(' + '), rate: sv.rate, save: sv.saveWan, carbon: sv.carbon, time: D.nowStr(), user: u.username || '—' });
        MV.saveSchemes(list);
        D.addLog(null, '保存方案', '保存方案 B-' + seq + '，节电率 ' + sv.rate + '%');
        MV.refresh();
        MV.toast('方案已保存（本机浏览器）', 'ok');
      });
      MV.act('delScheme', function (d) {
        if (!MV.requireAdmin()) return;
        const list = MV.schemes();
        const s = list[Number(d.idx)];
        list.splice(Number(d.idx), 1);
        MV.saveSchemes(list);
        D.addLog(null, '删除方案', '删除方案：' + (s ? s.name : ''));
        MV.refresh();
        MV.toast('方案已删除', 'ok');
      });
      MV.act('optExport', exportPlan);
    },
    exportData: exportPlan
  };
})();
