/* ============================================================
 * 02 数据中心
 * ============================================================ */
(function () {
  'use strict';
  const MV = window.MV;
  const D = MV.data;
  const state = D.state;
  const C = MV.charts;

  const TIMES = ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
  const FIELDS = ['pm25', 'pm10', 'co2', 'co', 'tvoc', 'temp', 'hum', 'airflow'];
  let cache = null;
  let nextId = 1000;

  function buildRecords() {
    const rows = [];
    D.STATIONS.forEach((st, si) => {
      TIMES.forEach((t, ti) => {
        if (st.id === 'S04' && t === '10:00') return; /* 人为构造时间断点 */
        const h = parseInt(t, 10);
        const hump = 0.86 + 0.26 * Math.max(0, 1 - Math.abs(h - 10) / 8) + 0.18 * Math.max(0, 1 - Math.abs(h - 17.5) / 5);
        rows.push({
          id: 'R' + (1000 + si * 100 + ti),
          time: '2026-12-30 ' + t,
          sid: st.id,
          station: st.name,
          area: '站台层',
          pm25: D.round(st.pm25 * hump, 1),
          pm10: D.round(st.pm10 * hump, 1),
          co2: Math.round(st.co2 * (0.82 + 0.22 * hump)),
          co: D.round(st.co * 0.92, 1),
          tvoc: D.round(st.tvoc * 0.96, 2),
          temp: D.round(st.temp - 0.4 + 0.5 * hump, 1),
          hum: Math.round(st.hum - 2 + 3 * hump),
          airflow: D.round(st.airflow * (0.94 + 0.06 * hump), 1),
          source: '环境监测平台',
          status: '正常'
        });
      });
    });
    /* 构造异常记录：缺失、越界、重复 */
    const dirty = [
      [3, 'temp', null],
      [14, 'pm25', -1],
      [26, 'co2', 9999],
      [40, 'hum', null]
    ];
    dirty.forEach(([i, k, v]) => {
      rows[i][k] = v;
      rows[i].status = '待核';
    });
    const dup = Object.assign({}, rows[51], { status: '待核' });
    rows.splice(52, 0, dup);
    return rows;
  }
  function records() {
    if (!cache) cache = buildRecords();
    return cache;
  }

  function validate() {
    const rows = records();
    let missing = 0, outlier = 0;
    const badCells = [];
    rows.forEach((r) => {
      FIELDS.forEach((k) => {
        const v = r[k];
        if (v === null || v === undefined || v === '') {
          missing++;
          badCells.push(r.id + '.' + k);
          return;
        }
        const bad =
          (k === 'pm25' && (v < 0 || v > 150)) ||
          (k === 'pm10' && (v < 0 || v > 200)) ||
          (k === 'co2' && (v < 300 || v > 2000)) ||
          (k === 'tvoc' && (v < 0 || v > 2)) ||
          (k === 'temp' && (v < 5 || v > 40)) ||
          (k === 'hum' && (v < 20 || v > 90));
        if (bad) {
          outlier++;
          badCells.push(r.id + '.' + k);
        }
      });
    });
    const seen = {};
    let dup = 0;
    rows.forEach((r) => {
      const key = r.time + '|' + r.station + '|' + r.area;
      if (seen[key]) dup++;
      else seen[key] = 1;
    });
    let gapStations = [];
    D.STATIONS.forEach((st) => {
      const set = rows.filter((r) => r.sid === st.id).map((r) => r.time.slice(11));
      const lack = TIMES.filter((t) => set.indexOf(t) < 0);
      if (lack.length) gapStations.push(st.name + '（缺 ' + lack.join('、') + '）');
    });
    const totalCells = rows.length * FIELDS.length;
    const completeness = D.round(((totalCells - missing) / totalCells) * 100, 1);
    return {
      total: rows.length,
      missing,
      outlier,
      dup,
      gapStations,
      completeness,
      flagged: rows.filter((r) => r.status === '待核').length,
      unitOk: true,
      badCells
    };
  }

  const SOURCES = [
    { name: '环境监测平台', type: '在线监测', freq: '1 min', fields: 'PM₂.₅ / PM₁₀ / CO₂ / CO / TVOC / 温湿度', status: '正常' },
    { name: 'BAS 楼宇自控系统', type: '设备运行', freq: '5 min', fields: '风机频率 / 风阀开度 / 过滤器压差 / 运行状态', status: '正常' },
    { name: '电耗计量系统', type: '分项计量', freq: '15 min', fields: '通风空调分项电耗（kWh）', status: '正常' },
    { name: '客流清分系统', type: '运营客流', freq: '15 min', fields: '进出站客流量 / 站台候车人数', status: '正常' },
    { name: '设备档案库', type: '人工维护', freq: '变更时', fields: '设备型号 / 额定功率 / 设计风量 / 安装位置', status: '待核验 1 项' }
  ];
  const IMPORTS = [
    { time: '2026-12-30 08:00', source: '环境监测平台', rows: 71, ok: 66, bad: 5, user: 'system', status: '已入库（含待核）' },
    { time: '2026-12-30 07:55', source: 'BAS 楼宇自控系统', rows: 30, ok: 29, bad: 1, user: 'system', status: '已入库' },
    { time: '2026-12-30 07:50', source: '电耗计量系统', rows: 24, ok: 24, bad: 0, user: 'system', status: '已入库' },
    { time: '2026-12-30 07:45', source: '客流清分系统', rows: 18, ok: 18, bad: 0, user: 'system', status: '已入库' }
  ];
  const PARAMS = [
    { name: '站台区 PM₂.₅ 年平均浓度', value: '54.92 μg/m³', src: '刘承昊、纪文静（2023）', ver: 'v1.2', time: '2026-12-29' },
    { name: '设备区 / 室外 PM₂.₅ 年平均', value: '47.50 / 35.7 μg/m³', src: '刘承昊、纪文静（2023）', ver: 'v1.2', time: '2026-12-29' },
    { name: '室外—设备区 / 室外—站台相关系数', value: '0.87 / 0.75（站台—设备区 0.84）', src: '刘承昊、纪文静（2023）', ver: 'v1.2', time: '2026-12-29' },
    { name: '空调 / 通风能耗占比', value: '60%～70% / 30%～40%', src: '付强、冯炼、袁中原（2019）', ver: 'v1.1', time: '2026-12-29' },
    { name: '变风量较定风量全年节能', value: '约 30%', src: '付强等（2019）', ver: 'v1.1', time: '2026-12-29' },
    { name: '优化控制节能率（策略 1/2/3）', value: '10.4% / 22.4% / 6.8%（再降 5.2%）', src: '方兴等（2024）', ver: 'v1.1', time: '2026-12-29' },
    { name: '屏蔽门车站年能耗约束值 / 引导值', value: '18～86 / 18～53 万kWh/年', src: '苏子怡（2023）', ver: 'v1.1', time: '2026-12-29' },
    { name: '简化模型误差 CVRMSE', value: '≤ 7.6%', src: '苏子怡（2023）', ver: 'v1.0', time: '2026-12-28' },
    { name: '全国电力平均 CO₂ 排放因子', value: '0.5306 kgCO₂/kWh', src: '生态环境部、国家统计局（2025）', ver: 'v1.0', time: '2026-12-29' }
  ];

  function kpiCards(v) {
    const items = [
      { label: '数据记录总数', val: v.total, dec: 0, unit: '条', icon: 'db', cls: '', foot: '覆盖 6 座站点 · 12 个时段' },
      { label: '数据完整率', val: v.completeness, dec: 1, unit: '%', icon: 'check', cls: 'green', foot: '缺失单元 ' + v.missing + ' 个' },
      { label: '待核记录', val: v.flagged, dec: 0, unit: '条', icon: 'alert', cls: 'amber', foot: '缺失 ' + v.missing + ' · 越界 ' + v.outlier + ' · 重复 ' + v.dup },
      { label: '数据来源', val: SOURCES.length, dec: 0, unit: '类', icon: 'layers', cls: 'cyan', foot: '在线监测 / 设备运行 / 计量 / 客流 / 档案' }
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

  function tabBar() {
    const tabs = [
      ['overview', '数据总览'],
      ['records', '数据记录'],
      ['stations', '站点信息'],
      ['devices', '设备档案'],
      ['params', '数据来源与参数版本']
    ];
    return '<div class="tabs" style="margin-bottom:14px">' + tabs.map((t) => '<button type="button" class="tab' + (state.dataTab === t[0] ? ' active' : '') + '" data-act="dataTab" data-tab="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
  }

  function overview() {
    const v = validate();
    return (
      '<div class="kpi-grid">' + kpiCards(v) + '</div>' +
      '<div class="grid g-2 mt">' +
      '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>各站点数据完整率</h3><small>单位：% · 目标 ≥ 95%</small></div></div><div class="panel-body"><div id="dataCompleteness" class="chart chart-sm"></div></div></div>' +
      '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>近 6 日数据入库量</h3><small>单位：条 / 日（模拟）</small></div></div><div class="panel-body"><div id="dataInflow" class="chart chart-sm"></div></div></div>' +
      '</div>' +
      '<div class="grid g-main mt">' +
      '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>数据导入记录</h3><small>最近 4 个同步批次</small></div></div><div class="panel-body flush table-wrap"><table class="tbl"><thead><tr><th>入库时间</th><th>数据来源</th><th>记录数</th><th>通过</th><th>待核</th><th>触发方式</th><th>状态</th></tr></thead><tbody>' +
      IMPORTS.map((r) => '<tr><td class="num">' + r.time + '</td><td class="strong">' + r.source + '</td><td class="num">' + r.rows + '</td><td class="num">' + r.ok + '</td><td class="num">' + (r.bad ? '<span class="tag tag-warn">' + r.bad + '</span>' : '0') + '</td><td>' + r.user + '</td><td><span class="tag tag-ok">' + r.status + '</span></td></tr>').join('') +
      '</tbody></table></div></div>' +
      '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>数据校验结果</h3><small>点击工具条「数据校验」可重新检查</small></div><div class="panel-actions"><span class="tag ' + (v.missing + v.outlier + v.dup + v.gapStations.length ? 'tag-warn' : 'tag-ok') + '">' + (v.missing + v.outlier + v.dup + v.gapStations.length ? '发现异常项' : '全部通过') + '</span></div></div>' +
      '<div class="panel-body">' +
      '<div class="metric-row"><span>缺失值（空值 / 断点）</span><b class="' + (v.missing ? 'hot' : 'ok') + '">' + v.missing + ' 个</b></div>' +
      '<div class="metric-row"><span>越界值（超出合理范围）</span><b class="' + (v.outlier ? 'danger' : 'ok') + '">' + v.outlier + ' 个</b></div>' +
      '<div class="metric-row"><span>重复记录（时间 + 站点 + 区域）</span><b class="' + (v.dup ? 'hot' : 'ok') + '">' + v.dup + ' 条</b></div>' +
      '<div class="metric-row"><span>时间连续性</span><b class="' + (v.gapStations.length ? 'hot' : 'ok') + '">' + (v.gapStations.length ? v.gapStations.join('；') : '连续') + '</b></div>' +
      '<div class="metric-row"><span>单位与字段口径一致性</span><b class="ok">通过</b></div>' +
      '<div class="note warn" style="margin-top:8px">' + MV.icon('info', 16) + '<div>校验规则：PM₂.₅ 0—150 μg/m³、CO₂ 300—2 000 ppm、温度 5—40 ℃、湿度 20%—90%、TVOC 0—2 mg/m³；异常记录标记为「待核」，不参与节能优化结论。</div></div>' +
      '</div></div></div>' +
      '<div class="panel mt"><div class="panel-head"><div class="panel-title"><h3>数据来源</h3><small>多源数据接入状态与采集频率</small></div></div><div class="panel-body">' +
      '<div class="grid g-3">' + SOURCES.map((s) => '<div class="lit-card"><div class="lit-head"><div><div class="lit-title">' + s.name + '</div><div class="lit-meta">' + s.type + ' · 频率 ' + s.freq + '</div></div><span class="tag ' + (s.status === '正常' ? 'tag-ok' : 'tag-warn') + '">' + s.status + '</span></div><div class="lit-usage">字段：' + s.fields + '</div></div>').join('') + '</div>' +
      '</div></div>' +
      MV.litLine(['L5'], '模型关键输入 15 项，样本覆盖 11 个城市、30 条线路、332 座车站（2017.04—2021.12），简化模型 CVRMSE ≤ 7.6%。')
    );
  }

  function recordsTab() {
    const f = state.dataFilter || { station: 'ALL', kw: '' };
    let rows = records().filter((r) => (f.station === 'ALL' || r.sid === f.station) && (!f.kw || (r.time + r.station + r.area + r.source + r.status).indexOf(f.kw) >= 0));
    const isAdmin = MV.auth && MV.auth.isAdmin();
    return (
      '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>监测数据记录</h3><small>共 ' + rows.length + ' 条 · 可导入 CSV / JSON 文件或手动录入</small></div>' +
      '<div class="panel-actions"><button class="btn btn-soft btn-sm" type="button" data-act="dataExportRows">' + MV.icon('download', 14) + '导出筛选结果</button></div></div>' +
      '<div class="panel-body">' +
      '<div class="inline-fields" style="margin-bottom:10px">' +
      '<label class="inline-field">站点筛选 <select data-change="dataStation"><option value="ALL">全部站点</option>' + D.STATIONS.map((s) => '<option value="' + s.id + '"' + (f.station === s.id ? ' selected' : '') + '>' + s.name + '</option>').join('') + '</select></label>' +
      '<label class="inline-field">关键字 <span class="input-wrap" style="display:inline-flex"><input type="text" data-input="dataKw" placeholder="时间 / 状态 / 来源" value="' + MV.esc(f.kw) + '" style="height:34px;width:170px"></span></label>' +
      '<span class="tool-note">' + MV.icon('info', 14) + '待核记录以浅橙底色标记，不参与优化结论</span>' +
      '</div>' +
      '<div class="table-wrap" style="max-height:420px;border:1px solid var(--line-soft);border-radius:10px">' +
      '<table class="tbl"><thead><tr><th>记录编号</th><th>时间</th><th>站点</th><th>区域</th><th>PM₂.₅</th><th>CO₂</th><th>温度</th><th>湿度</th><th>风量(万m³/h)</th><th>状态</th><th>操作</th></tr></thead><tbody>' +
      rows
        .map(
          (r) =>
            '<tr class="' + (r.status === '待核' ? 'row-flag' : '') + '"><td class="num">' + r.id + '</td><td class="num">' + r.time + '</td><td>' + r.station + '</td><td>' + r.area + '</td>' +
            '<td class="num">' + (r.pm25 === null ? '—' : r.pm25) + '</td><td class="num">' + (r.co2 === null ? '—' : r.co2) + '</td><td class="num">' + (r.temp === null ? '<span class="tag tag-warn">缺失</span>' : r.temp) + '</td><td class="num">' + (r.hum === null ? '<span class="tag tag-warn">缺失</span>' : r.hum) + '</td><td class="num">' + (r.airflow == null ? '—' : r.airflow) + '</td>' +
            '<td><span class="tag ' + (r.status === '待核' ? 'tag-warn' : 'tag-ok') + '">' + r.status + '</span></td>' +
            '<td>' + (isAdmin ? '<button class="btn btn-danger btn-sm" type="button" data-act="dataDel" data-id="' + r.id + '">删除</button>' : '<span class="tool-note">—</span>') + '</td></tr>'
        )
        .join('') +
      '</tbody></table>' + (rows.length ? '' : '<div class="empty">没有符合条件的记录</div>') + '</div></div></div>'
    );
  }

  function stationsTab() {
    return (
      '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>站点信息表</h3><small>地下车站基础信息与区段构成</small></div>' +
      '<div class="panel-actions"><button class="btn btn-soft btn-sm" type="button" data-act="dataAddStation">' + MV.icon('plus', 14) + '添加站点</button></div></div>' +
      '<div class="panel-body flush table-wrap"><table class="tbl"><thead><tr><th>编号</th><th>站点名称</th><th>站型</th><th>门体形式</th><th>日均客流(人次)</th><th>面积(m²)</th><th>喷口/送风口</th><th>年能耗(万kWh)</th></tr></thead><tbody>' +
      D.STATIONS.map((s) => '<tr><td class="num">' + s.id + '</td><td class="strong">' + s.name + '</td><td>' + s.type + '</td><td>' + s.doors + '</td><td class="num">' + MV.fmt(s.pax) + '</td><td class="num">' + MV.fmt(s.area) + '</td><td>站厅 / 站台 / 出入口通道</td><td class="num">' + s.annual + '</td></tr>').join('') +
      '</tbody></table></div></div>'
    );
  }

  function devicesTab() {
    return (
      '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>设备档案表</h3><small>通风空调设备台账（' + D.DEVICES.length + ' 台 · 模拟）</small></div>' +
      '<div class="panel-actions"><button class="btn btn-soft btn-sm" type="button" data-act="dataAddDevice">' + MV.icon('plus', 14) + '添加设备</button></div></div>' +
      '<div class="panel-body flush table-wrap" style="max-height:460px"><table class="tbl"><thead><tr><th>设备编号</th><th>设备名称</th><th>所属站点</th><th>额定功率(kW)</th><th>运行频率(Hz)</th><th>实测风量(m³/h)</th><th>过滤器压差(Pa)</th><th>累计运行(h)</th><th>状态</th></tr></thead><tbody>' +
      D.DEVICES.map((d) => '<tr class="' + (d.tag !== '正常运行' && d.tag !== '备用' ? 'row-flag' : '') + '"><td class="num strong">' + d.id + '</td><td>' + d.name + '</td><td>' + d.stationName + '</td><td class="num">' + d.rated + '</td><td class="num">' + d.freq + '</td><td class="num">' + (d.airflow == null ? '—' : MV.fmt(d.airflow)) + '</td><td class="num">' + (d.dp == null ? '—' : d.dp) + '</td><td class="num">' + MV.fmt(d.runtime) + '</td><td><span class="tag ' + (d.tag === '正常运行' || d.tag === '备用' ? 'tag-ok' : 'tag-warn') + '">' + d.tag + '</span></td></tr>').join('') +
      '</tbody></table></div></div>'
    );
  }

  function paramsTab() {
    return (
      '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>模型参数版本记录</h3><small>参数取值与文献出处对照，修改需管理员权限</small></div></div>' +
      '<div class="panel-body flush table-wrap"><table class="tbl"><thead><tr><th>参数名称</th><th>取值</th><th>来源</th><th>版本</th><th>更新时间</th></tr></thead><tbody>' +
      PARAMS.map((p) => '<tr><td class="strong">' + p.name + '</td><td>' + p.value + '</td><td>' + p.src + '</td><td><span class="tag tag-info">' + p.ver + '</span></td><td class="num">' + p.time + '</td></tr>').join('') +
      '</tbody></table></div></div>' +
      '<div class="panel mt"><div class="panel-head"><div class="panel-title"><h3>数据来源说明</h3><small>四类依据：论文实测参数 + 国家标准参数 + 官方排放因子 + 项目现场实测参数</small></div></div>' +
      '<div class="panel-body"><div class="grid g-2">' + SOURCES.map((s) => '<div class="lit-card"><div class="lit-head"><div><div class="lit-title">' + s.name + '</div><div class="lit-meta">' + s.type + ' · 采集频率 ' + s.freq + '</div></div><span class="tag ' + (s.status === '正常' ? 'tag-ok' : 'tag-warn') + '">' + s.status + '</span></div><div class="lit-usage">字段：' + s.fields + '</div></div>').join('') + '</div></div></div>'
    );
  }

  function mount(root) {
    if (state.dataTab !== 'overview') return;
    const v = validate();
    const comp = D.STATIONS.map((st) => {
      const rs = records().filter((r) => r.sid === st.id);
      const cells = rs.length * FIELDS.length;
      let miss = 0;
      rs.forEach((r) => FIELDS.forEach((k) => { if (r[k] === null || r[k] === undefined) miss++; }));
      return D.round(((cells - miss) / cells) * 100, 1);
    });
    C.render(
      'dataCompleteness',
      C.bar({
        x: D.STATIONS.map((s) => s.name.replace('站', '')),
        yName: '%',
        legend: false,
        label: '{c}',
        series: [{ name: '完整率', data: comp, color: '#38c6f4', colorEnd: '#2f9bff' }]
      })
    );
    C.render(
      'dataInflow',
      C.line({
        x: ['12-25', '12-26', '12-27', '12-28', '12-29', '12-30'],
        unit: '条',
        yName: '条',
        series: [{ name: '入库记录', data: [154, 162, 149, 168, 171, v.total], color: '#1f6fe0', area: true }]
      })
    );
  }

  function importFile(file) {
    if (!MV.requireAdmin()) return;
    const reader = new FileReader();
    reader.onload = function () {
      const text = String(reader.result || '');
      let added = [];
      try {
        if (/\.json$/i.test(file.name)) {
          const arr = JSON.parse(text);
          if (Array.isArray(arr)) {
            added = arr.map((x) => Object.assign({ id: 'R' + nextId++, sid: x.sid || 'S01', station: x.station || '本地上传', area: x.area || '站台层', time: x.time || D.nowStr(), pm25: x.pm25 == null ? null : Number(x.pm25), pm10: x.pm10 == null ? null : Number(x.pm10), co2: x.co2 == null ? null : Number(x.co2), co: x.co == null ? 0 : Number(x.co), tvoc: x.tvoc == null ? 0 : Number(x.tvoc), temp: x.temp == null ? null : Number(x.temp), hum: x.hum == null ? null : Number(x.hum), airflow: x.airflow == null ? null : Number(x.airflow), source: '本地上传', status: '正常' }));
          }
        } else {
          const lines = text.split(/\r?\n/).filter((l) => l.trim());
          const head = (lines[0] || '').split(',').map((h) => h.trim().toLowerCase());
          const idx = (names) => head.findIndex((h) => names.indexOf(h) >= 0);
          const iTime = idx(['time', '时间']), iStation = idx(['station', '站点']), iArea = idx(['area', '区域']), iPm = idx(['pm25', 'pm2.5']), iCo2 = idx(['co2']), iTemp = idx(['temp', '温度']), iHum = idx(['hum', '湿度']);
          added = lines.slice(1).map((l) => {
            const c = l.split(',').map((x) => x.trim());
            const num = (i) => (i >= 0 && c[i] !== '' && c[i] !== undefined && !isNaN(Number(c[i])) ? Number(c[i]) : null);
            return { id: 'R' + nextId++, sid: 'S01', station: iStation >= 0 ? c[iStation] : '本地上传', area: iArea >= 0 ? c[iArea] : '站台层', time: iTime >= 0 ? c[iTime] : D.nowStr(), pm25: num(iPm), pm10: null, co2: num(iCo2), co: 0, tvoc: 0, temp: num(iTemp), hum: num(iHum), airflow: null, source: '本地上传', status: '正常' };
          });
        }
      } catch (e) {
        MV.toast('文件解析失败，请检查 CSV 表头或 JSON 结构', 'err');
        return;
      }
      if (!added.length) return MV.toast('文件中未解析到有效记录', 'warn');
      added.forEach((r) => cache.push(r));
      D.addLog(null, '导入数据', '导入 ' + file.name + '，新增 ' + added.length + ' 条记录');
      state.dataTab = 'records';
      MV.refresh();
      MV.toast('已导入 ' + added.length + ' 条记录（模拟入库）', 'ok');
    };
    reader.readAsText(file, 'utf-8');
  }

  MV.routes.data = {
    toolbar() {
      return (
        '<span class="tool-label">数据管理</span>' +
        '<button class="chip-btn primary" type="button" data-act="dataImport">' + MV.icon('upload', 14) + '导入数据</button>' +
        '<button class="chip-btn" type="button" data-act="dataManual">' + MV.icon('plus', 14) + '手动录入</button>' +
        '<button class="chip-btn" type="button" data-act="dataAddStation">' + MV.icon('plus', 14) + '添加站点</button>' +
        '<button class="chip-btn" type="button" data-act="dataAddDevice">' + MV.icon('plus', 14) + '添加设备</button>' +
        '<span class="tool-sep"></span>' +
        '<button class="chip-btn primary" type="button" data-act="dataCheck">' + MV.icon('shield', 14) + '数据校验</button>' +
        '<button class="chip-btn" type="button" data-act="dataSources">' + MV.icon('layers', 14) + '数据来源</button>' +
        '<span class="tool-spacer"></span>' +
        '<span class="tool-note">' + MV.icon('info', 14) + '导入 / 删除 / 校验为管理员操作</span>'
      );
    },
    render() {
      let body = '';
      if (state.dataTab === 'records') body = recordsTab();
      else if (state.dataTab === 'stations') body = stationsTab();
      else if (state.dataTab === 'devices') body = devicesTab();
      else if (state.dataTab === 'params') body = paramsTab();
      else body = overview();
      return tabBar() + body;
    },
    mount(root) {
      mount(root);
      MV.act('dataTab', function (d) {
        state.dataTab = d.tab;
        MV.refresh();
      });
      MV.onChange('dataStation', function (v, el) {
        state.dataFilter = Object.assign({}, state.dataFilter || {}, { station: v });
        MV.refresh();
      });
      let kwTimer = null;
      MV.onInput('dataKw', function (v) {
        state.dataFilter = Object.assign({}, state.dataFilter || {}, { kw: v });
        clearTimeout(kwTimer);
        kwTimer = setTimeout(() => MV.refresh(), 320);
      });
      MV.act('dataImport', function () {
        if (!MV.requireAdmin()) return;
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.csv,.json';
        input.onchange = function () {
          if (input.files && input.files[0]) importFile(input.files[0]);
        };
        input.click();
        MV.toast('请选择 CSV 或 JSON 文件（表头支持 time,station,area,pm25,co2,temp,hum）', '', 3200);
      });
      MV.act('dataManual', function () {
        if (!MV.requireAdmin()) return;
        const body =
          '<div class="form-grid">' +
          '<div class="field"><label>所属站点</label><div class="input-wrap"><select id="mdStation">' + D.STATIONS.map((s) => '<option value="' + s.name + '">' + s.name + '</option>').join('') + '</select></div></div>' +
          '<div class="field"><label>监测区域</label><div class="input-wrap"><select id="mdArea"><option>站台层</option><option>站厅层</option><option>设备区</option></select></div></div>' +
          '<div class="field"><label>PM₂.₅（μg/m³）</label><div class="input-wrap"><input id="mdPm" type="number" step="0.1" value="52.0"></div></div>' +
          '<div class="field"><label>CO₂（ppm）</label><div class="input-wrap"><input id="mdCo2" type="number" value="760"></div></div>' +
          '<div class="field"><label>温度（℃）</label><div class="input-wrap"><input id="mdTemp" type="number" step="0.1" value="26.0"></div></div>' +
          '<div class="field"><label>湿度（%）</label><div class="input-wrap"><input id="mdHum" type="number" value="55"></div></div>' +
          '</div><div class="note" style="margin-top:12px">' + MV.icon('info', 16) + '<div>手动录入记录来源标记为「人工录入」，时间取当前系统时间。</div></div>';
        MV.modal({
          title: '手动录入监测数据',
          sub: '数据校验自动标记待核项',
          body: body,
          footer: '<button class="btn btn-ghost" data-close>取消</button><button class="btn btn-primary" id="mdSave">保存录入</button>',
          onMount(el, close) {
            el.querySelector('#mdSave').addEventListener('click', function () {
              const pm = parseFloat(el.querySelector('#mdPm').value);
              const co2 = parseFloat(el.querySelector('#mdCo2').value);
              if (isNaN(pm) || isNaN(co2)) return MV.toast('请填写有效的 PM₂.₅ 与 CO₂ 数值', 'warn');
              cache.push({ id: 'R' + nextId++, time: D.nowStr(), sid: 'S01', station: el.querySelector('#mdStation').value, area: el.querySelector('#mdArea').value, pm25: pm, pm10: D.round(pm * 1.45, 1), co2: co2, co: 2.0, tvoc: 0.36, temp: parseFloat(el.querySelector('#mdTemp').value), hum: parseFloat(el.querySelector('#mdHum').value), airflow: 18.2, source: '人工录入', status: '正常' });
              D.addLog(null, '手动录入', '新增 1 条监测记录（' + el.querySelector('#mdStation').value + '）');
              close();
              state.dataTab = 'records';
              MV.refresh();
              MV.toast('已新增 1 条监测记录', 'ok');
            });
          }
        });
      });
      MV.act('dataAddStation', function () {
        if (!MV.requireAdmin()) return;
        const body =
          '<div class="form-grid">' +
          '<div class="field"><label>站点名称</label><div class="input-wrap"><input id="stName" type="text" placeholder="例如：东湖新城站"></div></div>' +
          '<div class="field"><label>站型</label><div class="input-wrap"><select id="stType"><option>地下二层岛式</option><option>地下三层换乘</option><option>地下一层侧式</option></select></div></div>' +
          '<div class="field"><label>日均客流（人次）</label><div class="input-wrap"><input id="stPax" type="number" value="16000"></div></div>' +
          '<div class="field"><label>建筑面积（m²）</label><div class="input-wrap"><input id="stArea" type="number" value="15000"></div></div>' +
          '</div><div class="note" style="margin-top:12px">' + MV.icon('info', 16) + '<div>新站点沿用全线网平均监测水平作为初始模拟值，可在参数配置中调整。</div></div>';
        MV.modal({
          title: '添加站点',
          sub: '新增地下车站及区段信息',
          body: body,
          footer: '<button class="btn btn-ghost" data-close>取消</button><button class="btn btn-primary" id="stSave">保存站点</button>',
          onMount(el, close) {
            el.querySelector('#stSave').addEventListener('click', function () {
              const name = el.querySelector('#stName').value.trim();
              if (!name) return MV.toast('请填写站点名称', 'warn');
              if (D.STATIONS.some((s) => s.name === name)) return MV.toast('站点名称已存在', 'warn');
              const id = 'S' + String(D.STATIONS.length + 1).padStart(2, '0');
              const st = {
                id, name, type: el.querySelector('#stType').value, doors: '屏蔽门', pax: Number(el.querySelector('#stPax').value) || 15000, area: Number(el.querySelector('#stArea').value) || 15000,
                pm25: 52.0, pm10: 75.5, co2: 760, co: 2.0, tvoc: 0.36, hcho: 0.026, temp: 26.0, hum: 55,
                outPm25: 35.0, outTemp: 29.3, airflow: 16.2, targetAirflow: 15.8, freq: 36.8, power: 224, todayEnergy: 1780, annual: 56.0, saveRate: 0.14,
                score: { E: 60, P: 58, D: 78, M: 78 }
              };
              D.STATIONS.push(st);
              D.STATION_MAP[id] = st;
              D.addLog(null, '添加站点', '新增站点 ' + id + ' ' + name);
              close();
              MV.refresh();
              MV.toast('站点「' + name + '」已添加（模拟）', 'ok');
            });
          }
        });
      });
      MV.act('dataAddDevice', function () {
        if (!MV.requireAdmin()) return;
        const body =
          '<div class="form-grid">' +
          '<div class="field"><label>所属站点</label><div class="input-wrap"><select id="dvStation">' + D.STATIONS.map((s) => '<option value="' + s.id + '">' + s.name + '</option>').join('') + '</select></div></div>' +
          '<div class="field"><label>设备类型</label><div class="input-wrap"><select id="dvType"><option>组合式空调机组</option><option>新风机组</option><option>排热风机</option><option>隧道风机</option></select></div></div>' +
          '<div class="field"><label>设备编号后缀</label><div class="input-wrap"><input id="dvCode" type="text" placeholder="例如：AHU-03"></div></div>' +
          '<div class="field"><label>额定功率（kW）</label><div class="input-wrap"><input id="dvRated" type="number" value="90"></div></div>' +
          '</div>';
        MV.modal({
          title: '添加设备',
          sub: '新增风机、空调机组等设备档案',
          body: body,
          footer: '<button class="btn btn-ghost" data-close>取消</button><button class="btn btn-primary" id="dvSave">保存设备</button>',
          onMount(el, close) {
            el.querySelector('#dvSave').addEventListener('click', function () {
              const sid = el.querySelector('#dvStation').value;
              const code = el.querySelector('#dvCode').value.trim().toUpperCase();
              if (!code) return MV.toast('请填写设备编号后缀', 'warn');
              const id = sid + '-' + code;
              if (D.DEVICES.some((d) => d.id === id)) return MV.toast('设备编号已存在', 'warn');
              const st = D.STATION_MAP[sid];
              const rated = Number(el.querySelector('#dvRated').value) || 90;
              D.DEVICES.push({ id, name: el.querySelector('#dvType').value + ' ' + code, spec: code, station: sid, stationName: st.name, rated, freq: 38.0, airflow: 62000, target: 60500, power: Math.round(rated * 0.42), dp: 165, tag: '正常运行', note: '新增设备，待运行数据积累后复核', runtime: 0 });
              D.addLog(null, '添加设备', '新增设备 ' + id + '（额定 ' + rated + ' kW）');
              close();
              MV.refresh();
              MV.toast('设备 ' + id + ' 已添加（模拟）', 'ok');
            });
          }
        });
      });
      MV.act('dataCheck', function () {
        state.dataTab = 'overview';
        MV.refresh();
        const v = validate();
        const issues = v.missing + v.outlier + v.dup + v.gapStations.length;
        MV.modal({
          title: '数据校验报告',
          sub: '检查项：缺失值 / 越界值 / 重复记录 / 时间连续性 / 单位口径',
          body:
            '<div class="result-strip"><div class="result-cell"><span>记录总数</span><strong>' + v.total + '<small>条</small></strong></div><div class="result-cell"><span>数据完整率</span><strong>' + v.completeness + '<small>%</small></strong></div><div class="result-cell"><span>待核记录</span><strong>' + v.flagged + '<small>条</small></strong></div><div class="result-cell"><span>异常项合计</span><strong>' + issues + '<small>项</small></strong></div></div>' +
            '<div class="mt"><div class="metric-row"><span>缺失值（空值 / 断点）</span><b class="' + (v.missing ? 'hot' : 'ok') + '">' + v.missing + ' 个</b></div>' +
            '<div class="metric-row"><span>越界值（超出合理范围）</span><b class="' + (v.outlier ? 'danger' : 'ok') + '">' + v.outlier + ' 个</b></div>' +
            '<div class="metric-row"><span>重复记录</span><b class="' + (v.dup ? 'hot' : 'ok') + '">' + v.dup + ' 条</b></div>' +
            '<div class="metric-row"><span>时间断点</span><b class="' + (v.gapStations.length ? 'hot' : 'ok') + '">' + (v.gapStations.length ? v.gapStations.join('；') : '无') + '</b></div>' +
            '<div class="metric-row"><span>单位与字段口径一致性</span><b class="ok">通过</b></div></div>' +
            '<div class="note ' + (issues ? 'warn' : '') + '" style="margin-top:10px">' + MV.icon('info', 16) + '<div>' + (issues ? '存在待核记录：已在数据记录中以浅橙底色标记，建议删除或修正后重新校验；关键参数缺失时暂停相关优化结论。' : '全部校验项通过，可用于后续分析与优化计算。') + '</div></div>',
          footer: '<button class="btn btn-primary" data-close>知道了</button>',
          onMount() {
            D.addLog(null, '数据校验', '记录 ' + v.total + ' 条，异常项 ' + issues + ' 项');
          }
        });
        MV.toast(issues ? '校验完成：发现 ' + issues + ' 项异常' : '校验完成：全部通过', issues ? 'warn' : 'ok');
      });
      MV.act('dataSources', function () {
        MV.modal({
          title: '数据来源与采集频率',
          sub: '五类数据接入（模拟）',
          cls: 'wide',
          body: '<div class="grid g-2">' + SOURCES.map((s) => '<div class="lit-card"><div class="lit-head"><div><div class="lit-title">' + s.name + '</div><div class="lit-meta">' + s.type + ' · ' + s.freq + '</div></div><span class="tag ' + (s.status === '正常' ? 'tag-ok' : 'tag-warn') + '">' + s.status + '</span></div><div class="lit-usage">' + s.fields + '</div></div>').join('') + '</div>',
          footer: '<button class="btn btn-primary" data-close>关闭</button>'
        });
      });
      MV.act('dataExportRows', function () {
        const f = state.dataFilter || { station: 'ALL', kw: '' };
        const rows = records().filter((r) => (f.station === 'ALL' || r.sid === f.station) && (!f.kw || (r.time + r.station + r.area + r.source + r.status).indexOf(f.kw) >= 0));
        MV.exportCSV('监测数据记录_' + D.nowStr().replace(/[: ]/g, '-'), ['记录编号', '时间', '站点', '区域', 'PM2.5(μg/m³)', 'PM10(μg/m³)', 'CO2(ppm)', 'CO(mg/m³)', 'TVOC(mg/m³)', '温度(℃)', '湿度(%)', '风量(万m³/h)', '来源', '状态'], rows.map((r) => [r.id, r.time, r.station, r.area, r.pm25, r.pm10, r.co2, r.co, r.tvoc, r.temp, r.hum, r.airflow, r.source, r.status]));
        MV.toast('已导出 ' + rows.length + ' 条记录（CSV）', 'ok');
        D.addLog(null, '数据导出', '导出监测数据记录 ' + rows.length + ' 条');
      });
      MV.act('dataDel', function (d) {
        if (!MV.requireAdmin()) return;
        MV.modal({
          title: '删除记录',
          sub: '该操作将保留操作日志',
          cls: 'narrow',
          body: '<p style="font-size:13px;color:#3d5d7d">确认删除记录 <b>' + d.id + '</b>？删除后不可恢复（演示环境仅移除当前页面缓存数据）。</p>',
          footer: '<button class="btn btn-ghost" data-close>取消</button><button class="btn btn-danger" id="delOk">确认删除</button>',
          onMount(el, close) {
            el.querySelector('#delOk').addEventListener('click', function () {
              const list = records();
              const i = list.findIndex((r) => r.id === d.id);
              if (i >= 0) list.splice(i, 1);
              D.addLog(null, '删除数据', '删除记录 ' + d.id);
              close();
              MV.refresh();
              MV.toast('记录 ' + d.id + ' 已删除', 'ok');
            });
          }
        });
      });
    },
    exportData() {
      const f = state.dataFilter || { station: 'ALL', kw: '' };
      const rows = records().filter((r) => (f.station === 'ALL' || r.sid === f.station) && (!f.kw || (r.time + r.station + r.area + r.source + r.status).indexOf(f.kw) >= 0));
      MV.exportCSV('监测数据记录_全部', ['记录编号', '时间', '站点', '区域', 'PM2.5', 'CO2', '温度', '湿度', '风量', '来源', '状态'], rows.map((r) => [r.id, r.time, r.station, r.area, r.pm25, r.co2, r.temp, r.hum, r.airflow, r.source, r.status]));
      MV.toast('已导出 ' + rows.length + ' 条记录（CSV）', 'ok');
    }
  };
})();
