/* ============================================================
 * 07 节能减排评价
 * ============================================================ */
(function () {
  'use strict';
  const MV = window.MV;
  const D = MV.data;
  const state = D.state;
  const C = MV.charts;

  state.eval = Object.assign({ base: 'fixed', opt: 'current', factor: 'national' }, state.eval || {});
  if (!state.eval.base) state.eval.base = 'fixed';
  if (!state.eval.opt) state.eval.opt = 'current';
  if (!state.eval.factor) state.eval.factor = 'national';
  if (!state.measures) state.measures = ['m1', 'm3', 'm6'];

  function simRate() {
    const base = D.calc.measureRate(state.measures);
    const paxAdj = ((state.sim.pax - 100) / 100) * 0.08;
    const tempAdj = (state.sim.outTemp - 29) * 0.006;
    const co2Adj = ((state.sim.targetCo2 - 1000) / 1000) * 0.06;
    return D.clamp(base + paxAdj + tempAdj + co2Adj, 0, 0.30);
  }
  function optRate() {
    const opt = state.eval.opt;
    let r;
    if (opt === 'current') r = simRate();
    else if (opt === 'lit2') r = 0.224;
    else if (opt === 'lit1') r = 0.104;
    else if (opt.indexOf('scheme:') === 0) {
      const s = MV.schemes()[Number(opt.split(':')[1])];
      r = s ? s.rate / 100 : simRate();
    } else r = simRate();
    if (state.eval.base === 'efficient') {
      /* 既有高效机房策略基准（典型日再降 5.2%，方兴等 2024），按组合口径折算 */
      const baseSave = 0.104;
      r = 1 - (1 - baseSave) * (1 - r);
    }
    return r;
  }
  function compute() {
    const settings = MV.settings();
    const rate = optRate();
    const annualBase = D.STATIONS.reduce((a, s) => a + s.annual, 0);
    const saveWan = annualBase * rate;
    const saveKwh = saveWan * 10000;
    const factor = D.calc.factor(state.eval.factor).value;
    const tariff = settings.tariff;
    const invest = settings.invest; /* 万元 */
    const moneyWan = (saveKwh * tariff) / 10000;
    const carbon = (saveKwh * factor) / 1000; /* t */
    const payback = moneyWan > 0 ? invest / moneyWan : 0;
    const unitInvest = saveKwh > 0 ? (invest * 10000) / saveKwh : 0; /* 元 / kWh */
    return { rate, annualBase, saveWan: D.round(saveWan, 1), saveKwh: Math.round(saveKwh), factor, tariff, invest, moneyWan: D.round(moneyWan, 1), carbon: D.round(carbon, 1), payback: D.round(payback, 2), unitInvest: D.round(unitInvest, 2) };
  }

  function baseLabel() {
    return state.eval.base === 'fixed' ? '改造前 · 固定设定值' : '改造前 · 既有高效机房策略';
  }
  function optLabel() {
    const o = state.eval.opt;
    if (o === 'current') return '方案 B · 当前组合优化';
    if (o === 'lit1') return '文献策略 1（10.4%）';
    if (o === 'lit2') return '文献策略 2（22.4%）';
    if (o.indexOf('scheme:') === 0) {
      const s = MV.schemes()[Number(o.split(':')[1])];
      return s ? s.name : '已保存方案';
    }
    return '方案 B';
  }

  function kpis(c) {
    const items = [
      { label: '年节电量', val: c.saveWan, dec: 1, unit: '万kWh', icon: 'bolt', cls: 'green', foot: '基准年能耗 ' + D.round(c.annualBase, 1) + ' 万kWh' },
      { label: '节电率', val: D.round(c.rate * 100, 1), dec: 1, unit: '%', icon: 'gauge', cls: '', foot: '优化工况：' + optLabel() },
      { label: '年节约电费', val: c.moneyWan, dec: 1, unit: '万元', icon: 'save', cls: 'green', foot: '电价 ' + c.tariff.toFixed(2) + ' 元/kWh' },
      { label: '年减碳量', val: c.carbon, dec: 1, unit: 'tCO₂', icon: 'layers', cls: 'cyan', foot: '因子 ' + c.factor.toFixed(4) + ' kgCO₂/kWh' },
      { label: '静态投资回收期', val: c.payback, dec: 2, unit: '年', icon: 'clock', cls: 'amber', foot: '改造投资 ' + c.invest + ' 万元（可调）' },
      { label: '单位节电投资', val: c.unitInvest, dec: 2, unit: '元/kWh', icon: 'target', cls: '', foot: '投资 ÷ 年节电量' }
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

  function detailTable(c) {
    const rows = [
      ['基准工况', baseLabel(), '优化前对照工况（固定设定值 / 既有高效机房策略）'],
      ['优化工况', optLabel(), '节能措施组合后的运行方案'],
      ['基准年能耗', D.round(c.annualBase, 1) + ' 万kWh', '6 座屏蔽门车站通风空调年能耗合计（模拟）'],
      ['年节电量', c.saveWan + ' 万kWh（' + MV.fmt(c.saveKwh) + ' kWh）', '基准年能耗 × 节电率'],
      ['节电率', D.round(c.rate * 100, 1) + '%', '方案 B 含措施耦合折减；文献参照 6.8% / 10.4% / 22.4%'],
      ['年节约电费', c.moneyWan + ' 万元', '年节电量 × 电价 ' + c.tariff.toFixed(2) + ' 元/kWh'],
      ['年减碳量', c.carbon + ' tCO₂（' + MV.fmt(Math.round(c.saveKwh * c.factor)) + ' kgCO₂）', '减碳量 = 节电量 × 电力排放因子（' + D.calc.factor(state.eval.factor).name + ' ' + c.factor.toFixed(4) + '）'],
      ['改造投资', c.invest + ' 万元', '变频器、传感器、控制策略改造等（可调，演示取值）'],
      ['静态投资回收期', c.payback + ' 年', '改造投资 ÷ 年节约电费，未计运维与折现']
    ];
    return '<div class="table-wrap"><table class="tbl"><thead><tr><th>核算项</th><th>数值</th><th>口径说明</th></tr></thead><tbody>' + rows.map((r) => '<tr><td class="strong">' + r[0] + '</td><td class="num strong">' + r[1] + '</td><td style="font-size:11.5px;color:#5b7997">' + r[2] + '</td></tr>').join('') + '</tbody></table></div>';
  }

  function stationTable(c) {
    return (
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>站点</th><th>基准年能耗(万kWh)</th><th>节电率</th><th>年节电(万kWh)</th><th>年减碳(tCO₂)</th><th>年节约电费(万元)</th></tr></thead><tbody>' +
      D.STATIONS.map((s) => {
        const r = s.saveRate;
        const sv = s.annual * r;
        return '<tr><td class="strong">' + s.name + '</td><td class="num">' + s.annual + '</td><td class="num">' + (r * 100).toFixed(1) + '%</td><td class="num">' + D.round(sv, 1) + '</td><td class="num">' + D.round((sv * 10000 * c.factor) / 1000, 1) + '</td><td class="num">' + D.round(sv * c.tariff, 1) + '</td></tr>';
      }).join('') +
      '<tr style="background:#f4faff"><td class="strong">合计</td><td class="num strong">' + D.round(c.annualBase, 1) + '</td><td class="num strong">' + D.round(c.rate * 100, 1) + '%</td><td class="num strong">' + c.saveWan + '</td><td class="num strong">' + c.carbon + '</td><td class="num strong">' + c.moneyWan + '</td></tr>' +
      '</tbody></table></div>'
    );
  }

  function mount() {
    const c = compute();
    const months = D.series.months;
    const totalMonthly = D.series.monthlyTotalEnergy();
    const annualSum = totalMonthly.reduce((a, b) => a + b, 0);
    const savedMonthly = totalMonthly.map((v) => D.round((v / annualSum) * c.saveWan, 2));
    let cum = 0;
    const cumCarbon = savedMonthly.map((v) => {
      cum += (v * 10000 * c.factor) / 1000;
      return D.round(cum, 1);
    });

    /* 1. 优化前后各站能耗对比 */
    C.render(
      'evCompare',
      C.bar({
        x: D.STATIONS.map((s) => s.name.replace('站', '')),
        yName: '万kWh/年',
        series: [
          { name: '基准工况', data: D.STATIONS.map((s) => s.annual), color: '#cfe6ff', colorEnd: '#9cc9f5' },
          { name: '优化工况', data: D.STATIONS.map((s) => D.round(s.annual * (1 - c.rate), 1)), color: '#38b6ff', colorEnd: '#1f6fe0' }
        ]
      })
    );

    /* 2. 月度节能趋势（双轴） */
    C.render('evMonthly', {
      color: ['#38b6ff', '#1f6fe0'],
      textStyle: { fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif' },
      tooltip: { trigger: 'axis', backgroundColor: 'rgba(255,255,255,.97)', borderColor: '#cfe2f7', textStyle: { color: '#12304f', fontSize: 12 } },
      legend: { top: 0, right: 4, icon: 'roundRect', itemWidth: 10, itemHeight: 6, textStyle: { color: '#4d6b88', fontSize: 11 } },
      grid: { left: 10, right: 12, top: 40, bottom: 6, containLabel: true },
      xAxis: { type: 'category', data: months, boundaryGap: false, axisLine: { lineStyle: { color: '#c9dcf2' } }, axisTick: { show: false }, axisLabel: { color: '#6a88a6', fontSize: 11 } },
      yAxis: [
        { type: 'value', name: '万kWh', nameTextStyle: { color: '#8aa3bd', fontSize: 11 }, splitLine: { lineStyle: { color: '#e8f1fb', type: 'dashed' } }, axisLabel: { color: '#6a88a6', fontSize: 11 } },
        { type: 'value', name: 'tCO₂', nameTextStyle: { color: '#8aa3bd', fontSize: 11 }, splitLine: { show: false }, axisLabel: { color: '#6a88a6', fontSize: 11 } }
      ],
      series: [
        { name: '月度节电量（万kWh）', type: 'bar', yAxisIndex: 0, data: savedMonthly, barMaxWidth: 18, itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#6cc8ff' }, { offset: 1, color: '#1f6fe0' }]), borderRadius: [5, 5, 0, 0] } },
        { name: '累计减碳量（tCO₂）', type: 'line', yAxisIndex: 1, data: cumCarbon, smooth: true, showSymbol: false, lineStyle: { width: 2.4, color: '#0e4f9e' }, areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#1f6fe033' }, { offset: 1, color: '#1f6fe003' }]) } }
      ]
    });

    /* 3. 投资回收曲线 */
    const years = ['第0年', '第1年', '第2年', '第3年', '第4年', '第5年', '第6年', '第7年', '第8年'];
    const net = years.map((_, i) => D.round(i * c.moneyWan - c.invest, 1));
    C.render(
      'evPayback',
      C.line({
        x: years,
        unit: '万元',
        yName: '万元',
        series: [
          { name: '累计净收益', data: net, color: '#1f6fe0', area: true },
          { name: '改造投资', data: years.map(() => c.invest), color: '#ffb35c' }
        ]
      })
    );

    /* 4. 综合评价雷达 */
    C.render(
      'evRadar',
      C.radar({
        legend: false,
        radius: '64%',
        indicators: [
          { name: '节电效果', max: 100 },
          { name: '减碳效益', max: 100 },
          { name: '经济性', max: 100 },
          { name: '回收速度', max: 100 },
          { name: '可推广性', max: 100 }
        ],
        series: [
          {
            name: '综合评价',
            values: [
              Math.round(D.clamp((c.rate / 0.30) * 100, 10, 100)),
              Math.round(D.clamp((c.carbon / 320) * 100, 10, 100)),
              Math.round(D.clamp(100 - c.payback * 11, 20, 100)),
              Math.round(D.clamp(125 - c.payback * 18, 20, 100)),
              82
            ],
            color: '#1f6fe0'
          }
        ]
      })
    );
  }

  function reportRows() {
    const c = compute();
    return [
      ['基准工况', baseLabel()],
      ['优化工况', optLabel()],
      ['基准年能耗(万kWh)', D.round(c.annualBase, 1)],
      ['节电率(%)', D.round(c.rate * 100, 1)],
      ['年节电量(万kWh)', c.saveWan],
      ['年节电量(kWh)', c.saveKwh],
      ['电价(元/kWh)', c.tariff],
      ['年节约电费(万元)', c.moneyWan],
      ['排放因子(kgCO₂/kWh)', c.factor],
      ['排放因子口径', D.calc.factor(state.eval.factor).name],
      ['年减碳量(tCO₂)', c.carbon],
      ['改造投资(万元)', c.invest],
      ['静态投资回收期(年)', c.payback]
    ];
  }

  function exportExcel() {
    const rows = reportRows();
    const header = ['核算项', '数值'];
    MV.exportCSV('节能减排评价核算表_' + D.nowStr().replace(/[: ]/g, '-'), header, rows);
    MV.addReport({ title: '节能减排评价核算表', module: '07 节能减排评价', author: (MV.auth.current() || {}).username || '—', summary: '节电率 ' + D.round(optRate() * 100, 1) + '%，年节电 ' + D.round(D.STATIONS.reduce((a, s) => a + s.annual, 0) * optRate(), 1) + ' 万kWh', csv: [header.join(',')].concat(rows.map((r) => r.join(','))).join('\r\n') });
    D.addLog(null, '导出 Excel', '导出节能减排评价核算表（CSV）');
    MV.toast('核算表已导出（CSV）并保存至报告中心', 'ok');
  }

  function openPdf() {
    const c = compute();
    const rows = reportRows();
    const body =
      '<div style="font-size:13px;color:#0f2a47;line-height:1.7"><div style="text-align:center;margin-bottom:8px"><div style="font-size:17px;font-weight:700">节能减排评价报告</div><div style="font-size:11px;color:#7c97b3">地下站点智慧通风节能管控平台 · 生成时间 ' + D.nowStr() + ' · 演示数据</div></div>' +
      '<table class="tbl" style="margin-top:8px"><tbody>' + rows.map((r) => '<tr><td style="width:220px;color:#5d7b99">' + r[0] + '</td><td class="strong num">' + r[1] + '</td></tr>').join('') + '</tbody></table>' +
      '<div class="note" style="margin-top:10px">' + MV.icon('info', 16) + '<div>核算边界：6 座屏蔽门车站通风空调年能耗合计（模拟基准 ' + D.round(c.annualBase, 1) + ' 万kWh/年）。节电量、减碳量与投资回收期均为模拟估算，受基准选取、运行工况、气候与客流影响，存在不确定性；减排因子须与所在地、核算口径、年份匹配。</div></div></div>';
    MV.modal({
      title: '节能减排评价报告（打印预览）',
      sub: '点击「打印 / 另存为 PDF」输出正式报告',
      cls: 'wide',
      body: body,
      footer: '<button class="btn btn-ghost" data-close>关闭</button><button class="btn btn-primary" id="evPrint">打印 / 另存为 PDF</button>',
      onMount(el) {
        el.querySelector('#evPrint').addEventListener('click', function () {
          window.print();
        });
        D.addLog(null, '生成报告', '生成节能减排评价报告（PDF 打印预览）');
      }
    });
  }

  MV.routes.evaluate = {
    toolbar() {
      const schemes = MV.schemes();
      const optOpts = '<option value="current"' + (state.eval.opt === 'current' ? ' selected' : '') + '>方案 B · 当前组合优化</option>' +
        '<option value="lit1"' + (state.eval.opt === 'lit1' ? ' selected' : '') + '>文献策略 1（10.4%）</option>' +
        '<option value="lit2"' + (state.eval.opt === 'lit2' ? ' selected' : '') + '>文献策略 2（22.4%）</option>' +
        schemes.map((s, i) => '<option value="scheme:' + i + '"' + (state.eval.opt === 'scheme:' + i ? ' selected' : '') + '>已保存：' + s.name + '</option>').join('');
      const fOpts = D.FACTORS.map((f) => '<option value="' + f.key + '"' + (state.eval.factor === f.key ? ' selected' : '') + '>' + f.name + ' · ' + f.value.toFixed(4) + '</option>').join('');
      return (
        '<span class="tool-label">基准工况</span>' +
        '<label class="chip-btn"><select data-change="evalBase"><option value="fixed"' + (state.eval.base === 'fixed' ? ' selected' : '') + '>改造前 · 固定设定值</option><option value="efficient"' + (state.eval.base === 'efficient' ? ' selected' : '') + '>改造前 · 既有高效机房策略</option></select></label>' +
        '<span class="tool-label">优化工况</span>' +
        '<label class="chip-btn"><select data-change="evalOpt">' + optOpts + '</select></label>' +
        '<span class="tool-label">排放因子</span>' +
        '<label class="chip-btn"><select data-change="evalFactor">' + fOpts + '</select></label>' +
        '<span class="tool-sep"></span>' +
        '<button class="chip-btn" type="button" data-act="evRun">' + MV.icon('refresh', 14) + '节电 / 费用 / 减碳核算</button>' +
        '<button class="chip-btn" type="button" data-act="evInvest">' + MV.icon('sliders', 14) + '投资与回收期</button>' +
        '<span class="tool-spacer"></span>' +
        '<button class="chip-btn" type="button" data-act="evExport">' + MV.icon('download', 14) + '导出 Excel</button>' +
        '<button class="chip-btn primary" type="button" data-act="evPdf">' + MV.icon('file', 14) + '生成报告 / PDF</button>'
      );
    },
    render() {
      const c = compute();
      return (
        '<div class="kpi-grid">' + kpis(c) + '</div>' +
        '<div class="panel mt"><div class="panel-head"><div class="panel-title"><h3>核算工况</h3><small>基准工况：' + baseLabel() + ' → 优化工况：' + optLabel() + '</small></div>' +
        '<div class="panel-actions"><span class="tag tag-info">电价 ' + c.tariff.toFixed(2) + ' 元/kWh</span><span class="tag tag-info">因子 ' + c.factor.toFixed(4) + '</span><span class="tag tag-info">投资 ' + c.invest + ' 万元</span></div></div>' +
        '<div class="panel-body"><div class="steps">' +
        '<div class="step"><i>01</i><strong>确定基准与优化工况</strong><span>基准：' + baseLabel() + '；优化：' + optLabel() + '</span></div>' +
        '<div class="step"><i>02</i><strong>节电量与节电率</strong><span>节电率 ' + D.round(c.rate * 100, 1) + '%，年节电 ' + c.saveWan + ' 万kWh</span></div>' +
        '<div class="step"><i>03</i><strong>费用与减碳核算</strong><span>年节约电费 ' + c.moneyWan + ' 万元，年减碳 ' + c.carbon + ' tCO₂</span></div>' +
        '<div class="step"><i>04</i><strong>投资与回收期</strong><span>投资 ' + c.invest + ' 万元，静态回收期 ' + c.payback + ' 年</span></div>' +
        '</div></div></div>' +

        '<div class="grid g-2 mt">' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>优化前后能耗对比</h3><small>各站点年能耗（万kWh）</small></div></div><div class="panel-body"><div id="evCompare" class="chart chart-sm"></div></div></div>' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>月度节能趋势</h3><small>月度节电量（柱）与累计减碳量（曲线）</small></div></div><div class="panel-body"><div id="evMonthly" class="chart chart-sm"></div></div></div>' +
        '</div>' +

        '<div class="grid g-main mt">' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>投资回收期分析</h3><small>累计净收益与改造投资（万元）· 静态回收期 ' + c.payback + ' 年</small></div></div><div class="panel-body"><div id="evPayback" class="chart"></div></div></div>' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>节能效果综合评价</h3><small>五维评分（模拟）</small></div></div><div class="panel-body"><div id="evRadar" class="chart"></div></div></div>' +
        '</div>' +

        '<div class="grid g-2 mt">' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>核算结果明细</h3><small>节电量、费用、减碳与回收期</small></div></div><div class="panel-body">' + detailTable(c) + '</div></div>' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>各站点节能明细</h3><small>按站点节电率折算（模拟）</small></div></div><div class="panel-body">' + stationTable(c) + '</div></div>' +
        '</div>' +
        '<div class="note warn mt">' + MV.icon('alert', 16) + '<div><strong>核算边界与不确定性：</strong>节电量、减碳量与投资回收期基于模拟工况与文献参数估算，未计入设备维护、电价波动与折现；排放因子必须与项目所在地、核算口径和适用年份匹配，不得混用全国因子、区域因子和市场口径因子。平台首版定位为运行分析与辅助决策工具，不直接控制现场风机。</div></div>' +
        MV.litLine(['L6', 'L4', 'L5'])
      );
    },
    mount() {
      mount();
      MV.onChange('evalBase', function (v) {
        state.eval.base = v;
        MV.refresh();
        MV.toast('基准工况已切换为：' + baseLabel(), 'ok');
      });
      MV.onChange('evalOpt', function (v) {
        state.eval.opt = v;
        MV.refresh();
        MV.toast('优化工况已切换为：' + optLabel(), 'ok');
      });
      MV.onChange('evalFactor', function (v) {
        state.eval.factor = v;
        const s = MV.settings();
        s.factor = v;
        MV.saveSettings(s);
        MV.refresh();
        MV.toast('排放因子已切换：' + D.calc.factor(v).name + ' ' + D.calc.factor(v).value.toFixed(4), 'ok');
      });
      MV.act('evRun', function () {
        MV.refresh();
        MV.toast('已完成节电量、节电率、费用与减碳核算（模拟）', 'ok');
      });
      MV.act('evInvest', function () {
        const s = MV.settings();
        const body =
          '<div class="form-grid">' +
          '<div class="field"><label>电价（元/kWh）</label><div class="input-wrap"><input id="evTariff" type="number" step="0.01" value="' + s.tariff + '"></div></div>' +
          '<div class="field"><label>改造投资（万元）</label><div class="input-wrap"><input id="evInvest" type="number" step="1" value="' + s.invest + '"></div></div>' +
          '</div><div class="note" style="margin-top:12px">' + MV.icon('info', 16) + '<div>静态投资回收期 = 改造投资 ÷ 年节约电费，未计设备维护、电价波动与资金折现；投资额仅用于演示。</div></div>';
        MV.modal({
          title: '投资分析参数',
          sub: '录入电价与设备改造投资成本',
          body: body,
          footer: '<button class="btn btn-ghost" data-close>取消</button><button class="btn btn-primary" id="evSaveInvest">保存并重新计算</button>',
          onMount(el, close) {
            el.querySelector('#evSaveInvest').addEventListener('click', function () {
              const t = parseFloat(el.querySelector('#evTariff').value);
              const inv = parseFloat(el.querySelector('#evInvest').value);
              if (isNaN(t) || t <= 0) return MV.toast('请输入有效电价', 'warn');
              if (isNaN(inv) || inv <= 0) return MV.toast('请输入有效投资额', 'warn');
              s.tariff = t;
              s.invest = inv;
              MV.saveSettings(s);
              D.addLog(null, '投资分析', '电价 ' + t + ' 元/kWh，改造投资 ' + inv + ' 万元');
              close();
              MV.refresh();
              MV.toast('已更新投资参数并重算回收期', 'ok');
            });
          }
        });
      });
      MV.act('evExport', exportExcel);
      MV.act('evPdf', openPdf);
    },
    exportData: exportExcel
  };
})();
