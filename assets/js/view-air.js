/* ============================================================
 * 03 空气质量分析
 * ============================================================ */
(function () {
  'use strict';
  const MV = window.MV;
  const D = MV.data;
  const state = D.state;
  const C = MV.charts;

  const POLL = {
    pm25: { label: 'PM₂.₅', unit: 'μg/m³', limit: 75, warn: 55, field: 'pm25', dec: 1, profile: 'pm', ref: 'GB 3095—2012 二级日均 75 μg/m³（参考）' },
    pm10: { label: 'PM₁₀', unit: 'μg/m³', limit: 150, warn: 100, field: 'pm10', dec: 1, profile: 'pm', ref: 'GB 3095—2012 二级日均 150 μg/m³（参考）' },
    co2: { label: 'CO₂', unit: 'ppm', limit: 1000, warn: 900, field: 'co2', dec: 0, profile: 'co2', ref: '运营管理引导值 1 000 ppm（可调）' },
    co: { label: 'CO', unit: 'mg/m³', limit: 10, warn: 8, field: 'co', dec: 1, profile: 'pm', ref: 'GB 37488—2019 卫生限值（参考）' },
    tvoc: { label: 'TVOC', unit: 'mg/m³', limit: 0.6, warn: 0.5, field: 'tvoc', dec: 2, profile: 'pm', ref: 'GB 37488—2019 卫生限值（参考）' },
    hcho: { label: '甲醛', unit: 'mg/m³', limit: 0.1, warn: 0.08, field: 'hcho', dec: 3, profile: 'co2', ref: 'GB 37488—2019 卫生限值（参考）' }
  };
  const PM_PROFILE = [0.72, 0.7, 0.69, 0.7, 0.74, 0.82, 0.94, 1.06, 1.12, 1.02, 0.96, 0.94, 0.93, 0.95, 0.96, 1.0, 1.08, 1.14, 1.06, 0.96, 0.88, 0.82, 0.78, 0.74];
  const CO2_PROFILE = [0.52, 0.48, 0.46, 0.46, 0.52, 0.62, 0.78, 0.94, 1.02, 0.92, 0.82, 0.8, 0.82, 0.8, 0.8, 0.84, 0.94, 1.0, 0.96, 0.86, 0.74, 0.66, 0.6, 0.54];

  function poll() {
    return POLL[state.airPollutant] || POLL.pm25;
  }
  function avg(arr) {
    return arr.reduce((a, b) => a + b, 0) / arr.length;
  }
  function exceeds() {
    const list = [];
    D.STATIONS.forEach((st) => {
      const checks = D.calc.compliance(st);
      checks.forEach((c) => {
        if (!c.ok) list.push({ st, key: c.key, label: c.label, value: c.value, limit: c.limit, unit: c.unit, rate: D.round((c.value / c.limit - 1) * 100, 1) });
      });
    });
    return list;
  }

  function hourlySeries(st, p) {
    const prof = p.profile === 'pm' ? PM_PROFILE : CO2_PROFILE;
    const base = st[p.field];
    return prof.map((v, i) => {
      const val = base * (0.9 + 0.2 * (v - 0.8)) * (0.99 + 0.02 * D.rnd(i + base));
      return D.round(val, p.dec);
    });
  }

  function kpis() {
    const scoped = MV.scopeStations();
    const cr = D.calc.complianceRate();
    const items = [
      { label: '站台 PM₂.₅ 均值', val: D.round(avg(scoped.map((s) => s.pm25)), 1), dec: 1, unit: 'μg/m³', icon: 'wind', cls: 'cyan', foot: '文献基准 54.92 μg/m³（南京 5 站）' },
      { label: '室外 PM₂.₅ 均值', val: D.round(avg(scoped.map((s) => s.outPm25)), 1), dec: 1, unit: 'μg/m³', icon: 'layers', cls: '', foot: '文献基准 35.7 μg/m³ · 室内外比 ' + D.round(avg(scoped.map((s) => s.pm25 / s.outPm25)), 2) },
      { label: 'CO₂ 均值', val: Math.round(avg(scoped.map((s) => s.co2))), dec: 0, unit: 'ppm', icon: 'droplet', cls: 'amber', foot: '管理限值 1 000 ppm · 江湾广场站超限' },
      { label: '空气质量达标率', val: cr, dec: 1, unit: '%', icon: 'check', cls: 'green', foot: '35 / 36 项监测指标达标' },
      { label: 'TVOC 均值', val: D.round(avg(scoped.map((s) => s.tvoc)), 2), dec: 2, unit: 'mg/m³', icon: 'sliders', cls: '', foot: '限值 0.6 mg/m³（GB 37488，参考）' },
      { label: '超标指标数', val: exceeds().length, dec: 0, unit: '项', icon: 'alert', cls: 'amber', foot: exceeds().map((e) => e.st.name + ' ' + e.label).join('、') || '全部达标' }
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

  function realtimePanel() {
    const scoped = MV.scopeStations();
    const items = [
      ['PM₂.₅', D.round(avg(scoped.map((s) => s.pm25)), 1), 'μg/m³', avg(scoped.map((s) => s.pm25)) <= 55 ? 'ok' : 'warn'],
      ['PM₁₀', D.round(avg(scoped.map((s) => s.pm10)), 1), 'μg/m³', 'ok'],
      ['CO₂', Math.round(avg(scoped.map((s) => s.co2))), 'ppm', avg(scoped.map((s) => s.co2)) > 1000 ? 'danger' : avg(scoped.map((s) => s.co2)) > 900 ? 'warn' : 'ok'],
      ['CO', D.round(avg(scoped.map((s) => s.co)), 1), 'mg/m³', 'ok'],
      ['TVOC', D.round(avg(scoped.map((s) => s.tvoc)), 2), 'mg/m³', 'ok'],
      ['甲醛', D.round(avg(scoped.map((s) => s.hcho)), 3), 'mg/m³', 'ok'],
      ['温度', D.round(avg(scoped.map((s) => s.temp)), 1), '℃', 'ok'],
      ['湿度', Math.round(avg(scoped.map((s) => s.hum))), '%', 'ok']
    ];
    return (
      '<div class="st-metrics" style="grid-template-columns:repeat(2,minmax(0,1fr))">' +
      items
        .map((it) => '<div class="st-m"><span>' + it[0] + '</span><strong class="' + (it[3] === 'warn' ? 'hot' : it[3] === 'danger' ? 'danger' : '') + '">' + it[1] + '<em>' + it[2] + '</em></strong></div>')
        .join('') +
      '</div><div class="note" style="margin-top:10px">' + MV.icon('info', 16) + '<div>实时值为所选范围（' + (state.station === 'ALL' ? '全线网' : D.STATION_MAP[state.station].name) + '）模拟监测均值，刷新口径：1 min。</div></div>'
    );
  }

  function complianceTable() {
    const scoped = MV.scopeStations();
    const rows = Object.keys(POLL).map((k) => {
      const p = POLL[k];
      const vals = scoped.map((s) => s[p.field]);
      const passed = scoped.filter((s) => s[p.field] <= p.limit).length;
      return { p, mean: D.round(avg(vals), p.dec), passed, rate: D.round((passed / scoped.length) * 100, 1) };
    });
    return (
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>指标</th><th>均值</th><th>参考限值</th><th>达标站点</th><th>达标率</th></tr></thead><tbody>' +
      rows
        .map(
          (r) =>
            '<tr><td class="strong">' + r.p.label + '</td><td class="num">' + r.mean + ' ' + r.p.unit + '</td><td class="num">≤ ' + r.p.limit + '</td><td class="num">' + r.passed + ' / ' + scoped.length + '</td>' +
            '<td><span class="tag ' + (r.rate === 100 ? 'tag-ok' : r.rate >= 80 ? 'tag-warn' : 'tag-danger') + '">' + r.rate + '%</span></td></tr>'
        )
        .join('') +
      '</tbody></table></div>' +
      '<div class="note warn" style="margin-top:10px">' + MV.icon('alert', 16) + '<div>限值口径：PM₂.₅ / PM₁₀ 参照 GB 3095—2012 二级日均；CO / TVOC / 甲醛参照 GB 37488—2019；CO₂ 为运营管理引导值。GB 37488 地下空间条款不适用于地铁站台与车厢，应用前需按目标车站适用标准核定。</div></div>'
    );
  }

  function anomalyTable() {
    const list = MV.alarms().filter((a) => a.type === '空气质量');
    if (!list.length) return '<div class="empty">暂无空气质量异常事件</div>';
    return (
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>时间</th><th>站点</th><th>监测点</th><th>指标</th><th>监测值</th><th>触发原因</th><th>状态</th></tr></thead><tbody>' +
      list
        .map((a) => '<tr><td class="num">' + a.time + '</td><td class="strong">' + a.station + '</td><td>' + a.target + '</td><td>' + a.metric + '</td><td class="num">' + a.value + '</td><td style="max-width:320px">' + a.reason + '</td><td><span class="tag ' + (a.status === '已处置' ? 'tag-ok' : a.status === '处理中' ? 'tag-info' : 'tag-warn') + '">' + a.status + '</span></td></tr>')
        .join('') +
      '</tbody></table></div>'
    );
  }

  function mount() {
    const p = poll();
    const scoped = MV.scopeStations();
    const hours = D.series.hours;

    /* 1. 趋势曲线 */
    const base = scoped.map((st) => hourlySeries(st, p));
    const main = hours.map((_, i) => D.round(avg(base.map((arr) => arr[i])), p.dec));
    const series = [{ name: '站台层（实测模拟）', data: main, color: '#1f6fe0', area: true }];
    if (state.airCompare) {
      if (state.airPollutant === 'pm25' || state.airPollutant === 'pm10') {
        const field = state.airPollutant === 'pm25' ? 'outPm25' : 'outPm10';
        const out = hours.map((_, i) => {
          const v = avg(scoped.map((s) => (s[field] || s.outPm25 * 1.45))) * (0.95 + 0.1 * Math.sin((i / 24) * Math.PI * 2 - 1.1));
          return D.round(v, p.dec);
        });
        series.push({ name: '室外', data: out, color: '#7cc4ff' });
      }
      series.push({ name: '设备区', data: main.map((v) => D.round(v * 0.88, p.dec)), color: '#38c6f4' });
      series.push({ name: '站厅层', data: main.map((v) => D.round(v * 0.92, p.dec)), color: '#8fe3ff' });
    }
    C.render('airTrend', C.line({ x: hours, unit: p.unit, yName: p.unit, series }));

    /* 2. 站点对比 */
    C.render(
      'airCompare',
      C.bar({
        horizontal: true,
        x: scoped.map((s) => s.name.replace('站', '')),
        yName: p.unit,
        legend: false,
        label: '{c}',
        series: [{ name: p.label, data: scoped.map((s) => s[p.field]), color: '#3aa8ff', colorEnd: '#1f6fe0' }]
      })
    );

    /* 3. 超标持续时间 */
    const exceedHours = scoped.map((s) => (s[p.field] > p.limit ? D.round(((s[p.field] - p.limit) / p.limit) * 9 + 1.5, 1) : 0));
    C.render(
      'airExceed',
      C.bar({
        x: scoped.map((s) => s.name.replace('站', '')),
        yName: 'h',
        legend: false,
        label: '{c}',
        series: [{ name: '超标时长', data: exceedHours, color: '#ffb35c', colorEnd: '#e0821f' }]
      })
    );

    /* 4. 相关系数 */
    C.render(
      'airCorr',
      C.bar({
        x: ['室外—设备区', '站台—设备区', '室外—站台'],
        yName: 'r',
        legend: false,
        label: '{c}',
        series: [{ name: '相关系数', data: [0.87, 0.84, 0.75], color: '#38c6f4', colorEnd: '#1f6fe0' }]
      })
    );
  }

  function exportReport() {
    const rows = [];
    const header = ['站点', 'PM2.5(μg/m³)', 'PM10(μg/m³)', 'CO2(ppm)', 'CO(mg/m³)', 'TVOC(mg/m³)', '甲醛(mg/m³)', '温度(℃)', '湿度(%)', '达标判定'];
    D.STATIONS.forEach((st) => {
      const bad = D.calc.compliance(st).filter((c) => !c.ok);
      rows.push([st.name, st.pm25, st.pm10, st.co2, st.co, st.tvoc, st.hcho, st.temp, st.hum, bad.length ? '存在超标：' + bad.map((b) => b.label).join('、') : '达标']);
    });
    const csv = [header.join(',')].concat(rows.map((r) => r.join(','))).join('\r\n');
    MV.exportCSV('空气质量分析报告_' + D.nowStr().replace(/[: ]/g, '-'), header, rows);
    MV.addReport({ title: '空气质量分析报告', module: '03 空气质量分析', author: (MV.auth.current() || {}).username || '—', summary: '6 座站点 6 项指标达标评价，达标率 ' + D.calc.complianceRate() + '%', csv });
    D.addLog(null, '生成报告', '生成空气质量分析报告（CSV）');
    MV.toast('空气质量分析报告已导出并保存至报告中心', 'ok');
  }

  MV.routes.air = {
    toolbar() {
      const opts = Object.keys(POLL).map((k) => '<option value="' + k + '"' + (state.airPollutant === k ? ' selected' : '') + '>' + POLL[k].label + '</option>').join('');
      return (
        '<span class="tool-label">污染物选择</span>' +
        '<label class="chip-btn"><select data-change="airPollutant">' + opts + '</select></label>' +
        '<label class="chip-btn"><select data-change="station">' + MV.stationOptions() + '</select></label>' +
        '<span class="tool-sep"></span>' +
        '<button class="chip-btn' + (state.airCompare ? ' active' : '') + '" type="button" data-act="airCompare">' + MV.icon('layers', 14) + '趋势对比</button>' +
        '<button class="chip-btn" type="button" data-act="airRealtime">' + MV.icon('clock', 14) + '实时监测</button>' +
        '<button class="chip-btn" type="button" data-act="airStationCompare">' + MV.icon('bars', 14) + '站点对比</button>' +
        '<button class="chip-btn" type="button" data-act="airOver">' + MV.icon('filter', 14) + '超标筛选</button>' +
        '<button class="chip-btn" type="button" data-act="airLocate">' + MV.icon('target', 14) + '异常定位</button>' +
        '<button class="chip-btn" type="button" data-act="airAssess">' + MV.icon('check', 14) + '达标分析</button>' +
        '<span class="tool-spacer"></span>' +
        '<button class="chip-btn primary" type="button" data-act="airReport">' + MV.icon('file', 14) + '导出报告</button>'
      );
    },
    render() {
      const p = poll();
      return (
        '<div class="kpi-grid">' + kpis() + '</div>' +
        '<div class="grid g-main mt">' +
        '<div class="panel" id="airTrendPanel"><div class="panel-head"><div class="panel-title"><h3>' + p.label + ' 浓度 24 小时变化</h3><small>' + p.unit + ' · ' + (state.airCompare ? '已开启趋势对比（站台 / 室外 / 设备区 / 站厅）' : '仅显示站台层均值，点击「趋势对比」叠加其他区域') + '</small></div>' +
        '<div class="panel-actions"><span class="tag tag-info">参考限值 ≤ ' + p.limit + ' ' + p.unit + '</span></div></div>' +
        '<div class="panel-body"><div id="airTrend" class="chart"></div></div></div>' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>实时监测数值</h3><small>' + (state.station === 'ALL' ? '全线网均值' : D.STATION_MAP[state.station].name) + ' · 演示数据</small></div></div>' +
        '<div class="panel-body">' + realtimePanel() + '</div></div>' +
        '</div>' +

        '<div class="grid g-2 mt">' +
        '<div class="panel" id="airComparePanel"><div class="panel-head"><div class="panel-title"><h3>站点 ' + p.label + ' 浓度对比</h3><small>单位：' + p.unit + '</small></div></div><div class="panel-body"><div id="airCompare" class="chart chart-sm"></div></div></div>' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>超标持续时间统计</h3><small>' + p.label + ' 日均超过限值的估算时长（h）</small></div></div><div class="panel-body"><div id="airExceed" class="chart chart-sm"></div></div></div>' +
        '</div>' +

        '<div class="grid g-main mt">' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>空气质量达标评价</h3><small>参考限值口径见下方说明</small></div></div><div class="panel-body">' + complianceTable() + '</div></div>' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>室内外 PM₂.₅ 相关性</h3><small>刘承昊、纪文静（2023）南京 5 站实测</small></div></div>' +
        '<div class="panel-body"><div id="airCorr" class="chart chart-sm"></div>' +
        '<div class="note" style="margin-top:4px">' + MV.icon('book', 16) + '<div>设备区 PM₂.₅ 年均 47.50 μg/m³、站台区 54.92 μg/m³、室外 35.7 μg/m³；室外与设备区相关系数 0.87，站台区与设备区 0.84，说明站内浓度受室外背景与列车活塞作用共同影响。</div></div></div></div>' +
        '</div>' +

        '<div class="panel mt"><div class="panel-head"><div class="panel-title"><h3>污染异常事件</h3><small>来源：报警与事件管理 · 空气质量类</small></div></div><div class="panel-body">' + anomalyTable() + '</div></div>' +
        MV.litLine(['L1', 'L7'])
      );
    },
    mount(root) {
      mount();
      MV.onChange('airPollutant', function (v) {
        state.airPollutant = v;
        MV.refresh();
      });
      MV.onChange('station', function (v) {
        state.station = v;
        MV.refresh();
      });
      MV.act('airCompare', function () {
        state.airCompare = !state.airCompare;
        MV.refresh();
        MV.toast(state.airCompare ? '已开启多区域趋势对比' : '已关闭趋势对比', 'ok');
      });
      MV.act('airRealtime', function () {
        MV.refresh();
        MV.toast('实时监测数值已更新至最新模拟批次', 'ok');
      });
      MV.act('airStationCompare', function () {
        const el = document.getElementById('airComparePanel');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      MV.act('airOver', function () {
        const list = exceeds();
        const body = list.length
          ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>站点</th><th>指标</th><th>监测值</th><th>参考限值</th><th>超出幅度</th></tr></thead><tbody>' + list.map((e) => '<tr class="row-flag"><td class="strong">' + e.st.name + '</td><td>' + e.label + '</td><td class="num">' + e.value + ' ' + e.unit + '</td><td class="num">≤ ' + e.limit + '</td><td><span class="tag tag-danger">+' + e.rate + '%</span></td></tr>').join('') + '</tbody></table></div><div class="note warn" style="margin-top:10px">' + MV.icon('alert', 16) + '<div>超限记录已同步至报警与事件管理，需优先提高新风量并复核按需通风设定；空气质量约束优先于节能目标。</div></div>'
          : '<div class="empty">当前没有超过参考限值的记录</div>';
        MV.modal({ title: '超标记录筛选', sub: '按平台参考限值筛查（共 ' + list.length + ' 项）', cls: 'wide', body, footer: '<button class="btn btn-primary" data-close>关闭</button>' });
      });
      MV.act('airLocate', function () {
        let worst = null;
        D.STATIONS.forEach((st) => {
          D.calc.compliance(st).forEach((c) => {
            if (!c.ok) {
              const rate = c.value / c.limit;
              if (!worst || rate > worst.rate) worst = { st, c, rate };
            }
          });
        });
        if (!worst) {
          const max = D.STATIONS.reduce((a, b) => (b.pm25 > a.pm25 ? b : a));
          state.station = max.id;
          MV.refresh();
          MV.toast('未发现超标项，已定位至 PM₂.₅ 最高的 ' + max.name, 'ok');
          return;
        }
        state.station = worst.st.id;
        state.airPollutant = worst.c.key;
        MV.refresh();
        const el = document.getElementById('airTrendPanel');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        MV.toast('异常定位：' + worst.st.name + ' ' + worst.c.label + ' ' + worst.c.value + '（限值 ' + worst.c.limit + '）', 'warn', 3200);
      });
      MV.act('airAssess', function () {
        const scoped = MV.scopeStations();
        const keys = Object.keys(POLL);
        let html = '<div class="table-wrap"><table class="tbl"><thead><tr><th>指标</th><th>达标站点</th><th>达标率</th><th>判定</th></tr></thead><tbody>';
        let allPass = true;
        keys.forEach((k) => {
          const p = POLL[k];
          const pass = scoped.filter((s) => s[p.field] <= p.limit).length;
          const rate = D.round((pass / scoped.length) * 100, 1);
          if (rate < 100) allPass = false;
          html += '<tr><td class="strong">' + p.label + '</td><td class="num">' + pass + ' / ' + scoped.length + '</td><td class="num">' + rate + '%</td><td><span class="tag ' + (rate === 100 ? 'tag-ok' : 'tag-warn') + '">' + (rate === 100 ? '达标' : '部分超标') + '</span></td></tr>';
        });
        html += '</tbody></table></div>';
        MV.modal({
          title: '空气质量达标分析',
          sub: (state.station === 'ALL' ? '全线网' : D.STATION_MAP[state.station].name) + ' · 参考限值口径',
          cls: 'wide',
          body: html + '<div class="note ' + (allPass ? '' : 'warn') + '" style="margin-top:10px">' + MV.icon('info', 16) + '<div>' + (allPass ? '当前范围内各指标站点均值均满足平台参考限值。' : '存在超限指标：江湾广场站 CO₂ 1020 ppm，超过运营管理引导值 1 000 ppm，需结合客流与新风量复核。') + '</div></div>',
          footer: '<button class="btn btn-primary" data-close>关闭</button>'
        });
      });
      MV.act('airReport', exportReport);
    },
    exportData: exportReport
  };
})();
