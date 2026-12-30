/* ============================================================
 * 05 通风能效诊断
 * ============================================================ */
(function () {
  'use strict';
  const MV = window.MV;
  const D = MV.data;
  const state = D.state;
  const C = MV.charts;

  const TAGS = ['正常运行', '过度通风', '通风不足', '过滤器异常', '设备运行异常', '数据不足', '备用'];
  const TAG_CLS = {
    '正常运行': 'tag-ok', '备用': 'tag-muted', '过度通风': 'tag-warn', '通风不足': 'tag-warn',
    '过滤器异常': 'tag-danger', '设备运行异常': 'tag-danger', '数据不足': 'tag-info'
  };

  function scopedDevices() {
    return D.DEVICES.filter((d) => state.station === 'ALL' || d.station === state.station);
  }
  function currentDevice() {
    const list = scopedDevices();
    if (state.ventDevice) {
      const hit = list.find((d) => d.id === state.ventDevice);
      if (hit) return hit;
    }
    return list.find((d) => d.tag === '过滤器异常') || list[0];
  }
  function abnormal(list) {
    return list.filter((d) => d.tag !== '正常运行' && d.tag !== '备用');
  }

  function kpis() {
    const list = scopedDevices();
    const run = list.filter((d) => d.tag !== '备用' && d.tag !== '数据不足');
    const freq = D.round(run.reduce((a, d) => a + d.freq, 0) / run.length, 1);
    const air = D.round(run.reduce((a, d) => a + (d.airflow || 0), 0) / 10000, 1);
    const target = D.round(run.reduce((a, d) => a + (d.target || 0), 0) / 10000, 1);
    const power = run.reduce((a, d) => a + d.power, 0);
    const bad = abnormal(list).length;
    const items = [
      { label: '通风空调设备', val: list.length, dec: 0, unit: '台', icon: 'fan', cls: '', foot: '运行 ' + run.length + ' 台 · 备用 ' + list.filter((d) => d.tag === '备用').length + ' 台' },
      { label: '平均运行频率', val: freq, dec: 1, unit: 'Hz', icon: 'gauge', cls: 'cyan', foot: '额定 50 Hz · 变频区间 30—50 Hz' },
      { label: '实时总风量', val: air, dec: 1, unit: '万m³/h', icon: 'wind', cls: '', foot: '目标风量 ' + target + ' 万m³/h' },
      { label: '实际 / 目标风量偏差', val: D.round(((air - target) / target) * 100, 1), dec: 1, unit: '%', icon: 'target', cls: 'amber', foot: '偏差超 ±12% 判定为过度通风或通风不足' },
      { label: '通风空调实时功率', val: power, dec: 0, unit: 'kW', icon: 'bolt', cls: 'green', foot: '空调约 65% · 通风约 35%' },
      { label: '异常设备数', val: bad, dec: 0, unit: '台', icon: 'alert', cls: 'amber', foot: '过度通风 / 通风不足 / 过滤器异常 / 设备异常 / 数据不足' }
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

  function ringHtml(freq) {
    const r = 52;
    const c = 2 * Math.PI * r;
    const pct = Math.max(0, Math.min(1, freq / 50));
    return (
      '<div class="ring" style="width:150px;height:150px;margin:0 auto">' +
      '<svg width="150" height="150" viewBox="0 0 150 150">' +
      '<defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#38c6f4"/><stop offset="1" stop-color="#1f6fe0"/></linearGradient></defs>' +
      '<circle class="ring-track" cx="75" cy="75" r="' + r + '" stroke-width="11"></circle>' +
      '<circle class="ring-val" cx="75" cy="75" r="' + r + '" stroke-width="11" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - pct)).toFixed(1) + '"></circle>' +
      '</svg>' +
      '<div class="ring-label"><strong>' + freq.toFixed(1) + '</strong><span>运行频率 Hz</span></div></div>'
    );
  }

  function devicePanel(d) {
    const dev = d || currentDevice();
    const ratio = dev.target ? D.round((dev.airflow / dev.target - 1) * 100, 1) : 0;
    return (
      '<div class="dc-top" style="margin-bottom:6px"><div><div class="dc-name" style="font-size:15px">' + dev.id + ' ' + dev.name + '</div><div class="dc-station">' + dev.stationName + ' · 额定功率 ' + dev.rated + ' kW · 累计运行 ' + MV.fmt(dev.runtime) + ' h</div></div><span class="tag ' + (TAG_CLS[dev.tag] || 'tag-muted') + '">' + dev.tag + '</span></div>' +
      ringHtml(dev.freq) +
      '<div style="margin-top:12px">' +
      '<div class="metric-row"><span>实测风量</span><b>' + (dev.airflow == null ? '—' : MV.fmt(dev.airflow) + ' m³/h') + '</b></div>' +
      '<div class="metric-row"><span>目标风量</span><b>' + (dev.target ? MV.fmt(dev.target) + ' m³/h' : '—') + '</b></div>' +
      '<div class="metric-row"><span>风量偏差</span><b class="' + (Math.abs(ratio) > 12 ? 'hot' : 'ok') + '">' + (dev.airflow == null || !dev.target ? '数据不足' : (ratio >= 0 ? '+' : '') + ratio + '%') + '</b></div>' +
      '<div class="metric-row"><span>实时功率</span><b>' + dev.power + ' kW</b></div>' +
      '<div class="metric-row"><span>过滤器压差</span><b class="' + (dev.dp != null && dev.dp > 280 ? 'danger' : '') + '">' + (dev.dp == null ? '无过滤段' : dev.dp + ' Pa') + '</b></div>' +
      '<div class="metric-row"><span>运行状态</span><b>运行中</b></div>' +
      '</div>' +
      '<div class="note ' + (dev.tag === '正常运行' ? '' : 'warn') + '" style="margin-top:10px">' + MV.icon('info', 16) + '<div><strong>诊断说明：</strong>' + dev.note + '</div></div>'
    );
  }

  function mismatchTable(list) {
    const rows = abnormal(list);
    if (!rows.length) return '<div class="empty">所选范围内设备运行正常，未识别到通风错配</div>';
    return (
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>设备编号</th><th>站点</th><th>设备名称</th><th>诊断标签</th><th>实测风量(m³/h)</th><th>目标风量(m³/h)</th><th>偏差</th><th>功率(kW)</th><th>诊断说明与建议</th></tr></thead><tbody>' +
      rows
        .map((d) => {
          const dev = d.target ? D.round((d.airflow / d.target - 1) * 100, 1) : null;
          const bias = d.airflow == null ? '—' : (dev >= 0 ? '+' : '') + dev + '%';
          return (
            '<tr class="row-flag"><td class="num strong">' + d.id + '</td><td>' + d.stationName + '</td><td>' + d.name + '</td>' +
            '<td><span class="tag ' + (TAG_CLS[d.tag] || 'tag-muted') + '">' + d.tag + '</span></td>' +
            '<td class="num">' + (d.airflow == null ? '—' : MV.fmt(d.airflow)) + '</td><td class="num">' + MV.fmt(d.target) + '</td>' +
            '<td class="num ' + (Math.abs(dev) > 12 ? 'strong' : '') + '">' + bias + '</td><td class="num">' + d.power + '</td>' +
            '<td style="max-width:330px;font-size:11.5px">' + d.note + '</td></tr>'
          );
        })
        .join('') +
      '</tbody></table></div>'
    );
  }

  function mount() {
    const list = scopedDevices();
    const dev = currentDevice();
    const focusStation = state.station === 'ALL' ? dev.station : state.station;
    const stObj = D.STATION_MAP[focusStation];
    const hours = D.series.hours;

    /* 风量对比（聚焦站点设备） */
    const stDevs = D.DEVICES.filter((d) => d.station === focusStation);
    C.render(
      'ventFlow',
      C.bar({
        x: stDevs.map((d) => d.spec),
        yName: '万m³/h',
        series: [
          { name: '实测风量', data: stDevs.map((d) => (d.airflow == null ? 0 : D.round(d.airflow / 10000, 2))), color: '#2f9bff', colorEnd: '#1f6fe0' },
          { name: '目标风量', data: stDevs.map((d) => D.round(d.target / 10000, 2)), color: '#bfe3ff', colorEnd: '#8fd0ff' }
        ]
      })
    );

    /* 功率曲线 */
    C.render(
      'ventPower',
      C.line({
        x: hours,
        unit: 'kW',
        yName: 'kW',
        series: [{ name: stObj.name + ' 总功率', data: D.series.powerHourly(stObj), color: '#2f9bff', area: true }]
      })
    );

    /* 设备能耗统计 */
    const top = list.filter((d) => d.power > 0).sort((a, b) => b.power - a.power).slice(0, 8);
    C.render(
      'ventEnergy',
      C.bar({
        horizontal: true,
        x: top.map((d) => d.spec),
        yName: 'kW',
        legend: false,
        label: '{c}',
        series: [{ name: '实时功率', data: top.map((d) => d.power), color: '#38c6f4', colorEnd: '#1f6fe0' }]
      })
    );

    /* 过滤器压差趋势 */
    const ahus = stDevs.filter((d) => d.dp != null);
    C.render(
      'ventDp',
      C.line({
        x: hours,
        unit: 'Pa',
        yName: 'Pa',
        series: ahus.map((d, i) => ({
          name: d.spec + ' 压差',
          data: hours.map((_, h) => Math.round(d.dp * (0.9 + 0.12 * Math.sin((h / 24) * Math.PI * 2 - 0.8)) + (d.dp > 280 ? h * 0.9 : 0))),
          color: i === 0 ? '#1f6fe0' : '#38c6f4',
          area: i === 0
        }))
      })
    );

    /* 年能耗对标 */
    C.render(
      'ventBench',
      C.bar({
        x: D.STATIONS.map((s) => s.name.replace('站', '')),
        yName: '万kWh/年',
        series: [
          { name: '年能耗', data: D.STATIONS.map((s) => s.annual), color: '#2f9bff', colorEnd: '#1f6fe0' },
          { name: '引导值 53', data: D.STATIONS.map(() => 53), color: '#ffe0b0', colorEnd: '#ffc470' },
          { name: '约束值 86', data: D.STATIONS.map(() => 86), color: '#ffd0cd', colorEnd: '#f29b96' }
        ]
      })
    );
  }

  function report() {
    const rows = D.DEVICES.map((d) => {
      const bias = d.target && d.airflow != null ? D.round((d.airflow / d.target - 1) * 100, 1) + '%' : '—';
      return [d.id, d.stationName, d.name, d.rated, d.freq, d.airflow == null ? '数据不足' : d.airflow, d.target, bias, d.power, d.dp == null ? '—' : d.dp, d.tag, d.note];
    });
    const header = ['设备编号', '站点', '设备名称', '额定功率(kW)', '运行频率(Hz)', '实测风量(m³/h)', '目标风量(m³/h)', '风量偏差', '实时功率(kW)', '过滤器压差(Pa)', '诊断标签', '诊断说明'];
    MV.exportCSV('通风能效诊断报告_' + D.nowStr().replace(/[: ]/g, '-'), header, rows);
    MV.addReport({ title: '通风能效诊断报告', module: '05 通风能效诊断', author: (MV.auth.current() || {}).username || '—', summary: '30 台设备诊断，异常 ' + abnormal(D.DEVICES).length + ' 台（模拟数据）', csv: [header.join(',')].concat(rows.map((r) => r.join(','))).join('\r\n') });
    D.addLog(null, '生成报告', '生成通风能效诊断报告（30 台设备）');
    MV.toast('诊断报告已导出并保存至报告中心', 'ok');
  }

  MV.routes.vent = {
    toolbar() {
      const list = scopedDevices();
      const dev = currentDevice();
      const opts = list.map((d) => '<option value="' + d.id + '"' + (dev && d.id === dev.id ? ' selected' : '') + '>' + d.id + ' ' + d.spec + (d.tag !== '正常运行' && d.tag !== '备用' ? '（' + d.tag + '）' : '') + '</option>').join('');
      return (
        '<span class="tool-label">站点</span>' +
        '<label class="chip-btn"><select data-change="station">' + MV.stationOptions() + '</select></label>' +
        '<span class="tool-label">设备选择</span>' +
        '<label class="chip-btn"><select data-change="ventDevice">' + opts + '</select></label>' +
        '<span class="tool-sep"></span>' +
        '<button class="chip-btn" type="button" data-act="ventJump" data-target="ventFlowPanel">' + MV.icon('wind', 14) + '风量分析</button>' +
        '<button class="chip-btn" type="button" data-act="ventJump" data-target="ventPowerPanel">' + MV.icon('bolt', 14) + '功率 / 能耗</button>' +
        '<button class="chip-btn" type="button" data-act="ventJump" data-target="ventDpPanel">' + MV.icon('gauge', 14) + '压差监测</button>' +
        '<button class="chip-btn" type="button" data-act="ventFault">' + MV.icon('alert', 14) + '故障记录</button>' +
        '<span class="tool-spacer"></span>' +
        '<button class="chip-btn primary" type="button" data-act="ventDiag">' + MV.icon('shield', 14) + '错配诊断</button>' +
        '<button class="chip-btn primary" type="button" data-act="ventReport">' + MV.icon('file', 14) + '诊断报告</button>'
      );
    },
    render() {
      const list = scopedDevices();
      const dev = currentDevice();
      const counts = TAGS.map((t) => ({ tag: t, n: list.filter((d) => d.tag === t).length, cls: TAG_CLS[t] })).filter((c) => c.n > 0);
      return (
        '<div class="kpi-grid">' + kpis() + '</div>' +
        '<div class="grid g-side mt">' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>设备运行状态</h3><small>风机频率 · 风量 · 功率 · 压差</small></div></div>' +
        '<div class="panel-body">' + devicePanel(dev) + '</div></div>' +
        '<div class="panel" id="ventFlowPanel"><div class="panel-head"><div class="panel-title"><h3>实际风量与目标风量对比</h3><small>' + D.STATION_MAP[dev.station].name + ' · 单位：万m³/h</small></div>' +
        '<div class="panel-actions"><span class="tag tag-info">过度通风 &gt; +12%</span><span class="tag tag-warn">通风不足 &lt; −12%</span></div></div>' +
        '<div class="panel-body"><div id="ventFlow" class="chart chart-sm"></div></div></div>' +
        '</div>' +

        '<div class="grid g-2 mt">' +
        '<div class="panel" id="ventPowerPanel"><div class="panel-head"><div class="panel-title"><h3>风机系统功率 24 小时曲线</h3><small>' + D.STATION_MAP[dev.station].name + ' · 单位：kW</small></div></div><div class="panel-body"><div id="ventPower" class="chart chart-sm"></div></div></div>' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>设备能耗统计</h3><small>实时功率排名前 8 设备（kW）</small></div></div><div class="panel-body"><div id="ventEnergy" class="chart chart-sm"></div></div></div>' +
        '</div>' +

        '<div class="grid g-2 mt">' +
        '<div class="panel" id="ventDpPanel"><div class="panel-head"><div class="panel-title"><h3>过滤器压差趋势</h3><small>维护阈值 280 Pa · 单位：Pa</small></div></div><div class="panel-body"><div id="ventDp" class="chart chart-sm"></div></div></div>' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>屏蔽门车站年能耗对标</h3><small>约束值 18～86 万kWh/年 · 引导值 18～53 万kWh/年（苏子怡，2023）</small></div></div><div class="panel-body"><div id="ventBench" class="chart chart-sm"></div></div></div>' +
        '</div>' +

        '<div class="panel mt"><div class="panel-head"><div class="panel-title"><h3>通风错配诊断结果</h3><small>' + (state.station === 'ALL' ? '全线网' : D.STATION_MAP[state.station].name) + ' · 异常设备 ' + abnormal(list).length + ' 台</small></div>' +
        '<div class="panel-actions">' + counts.map((c) => '<span class="tag ' + c.cls + '">' + c.tag + ' ' + c.n + '</span>').join('') + '</div></div>' +
        '<div class="panel-body">' + mismatchTable(list) + '</div></div>' +
        MV.litLine(['L3', 'L5', 'L8'], '空调能耗约占通风空调系统 60%～70%，通风约占 30%～40%；变风量系统较定风量全年总能耗约降低 30%（重庆某站 EnergyPlus 模拟）。')
      );
    },
    mount() {
      mount();
      MV.onChange('station', function (v) {
        state.station = v;
        state.ventDevice = null;
        MV.refresh();
      });
      MV.onChange('ventDevice', function (v) {
        state.ventDevice = v;
        MV.refresh();
      });
      MV.act('ventJump', function (d) {
        const el = document.getElementById(d.target);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      MV.act('ventFault', function () {
        const rows = abnormal(D.DEVICES).filter((d) => d.tag === '设备运行异常' || d.tag === '过滤器异常' || d.tag === '数据不足');
        const body =
          '<div class="note warn">' + MV.icon('alert', 16) + '<div><strong>故障与异常记录</strong>：来源于设备运行诊断与数据质量检查，处理记录保存在操作日志。</div></div>' +
          '<div class="table-wrap mt"><table class="tbl"><thead><tr><th>设备</th><th>站点</th><th>异常类型</th><th>累计运行(h)</th><th>诊断说明</th><th>建议</th></tr></thead><tbody>' +
          rows
            .map((d) => '<tr class="row-flag"><td class="strong">' + d.id + '</td><td>' + d.stationName + '</td><td><span class="tag ' + TAG_CLS[d.tag] + '">' + d.tag + '</span></td><td class="num">' + MV.fmt(d.runtime) + '</td><td style="max-width:240px">' + d.note + '</td><td style="max-width:220px">' + (d.tag === '过滤器异常' ? '按压差更换或清洗过滤器，更换后复核风机功率' : d.tag === '设备运行异常' ? '停机检查皮带张力、叶轮积尘与轴承状态' : '恢复传感器通信后重新纳入诊断') + '</td></tr>')
            .join('') +
          '</tbody></table></div>';
        MV.modal({ title: '故障与异常记录', sub: '共 ' + rows.length + ' 台设备需关注', cls: 'wide', body, footer: '<button class="btn btn-primary" data-close>关闭</button>' });
      });
      MV.act('ventDiag', function () {
        const list = scopedDevices();
        const bad = abnormal(list);
        const counts = TAGS.map((t) => t + ' ' + list.filter((d) => d.tag === t).length + ' 台').join(' · ');
        MV.modal({
          title: '通风错配诊断结果',
          sub: '诊断规则：风量偏差 ±12%、过滤器压差 280 Pa、同频率功率偏差 20%、传感器通信状态',
          body:
            '<div class="result-strip"><div class="result-cell"><span>诊断设备</span><strong>' + list.length + '<small>台</small></strong></div><div class="result-cell"><span>正常运行</span><strong>' + list.filter((d) => d.tag === '正常运行').length + '<small>台</small></strong></div><div class="result-cell"><span>错配 / 异常</span><strong>' + bad.length + '<small>台</small></strong></div><div class="result-cell"><span>数据不足</span><strong>' + list.filter((d) => d.tag === '数据不足').length + '<small>台</small></strong></div></div>' +
            '<div class="note" style="margin-top:10px">' + MV.icon('info', 16) + '<div>' + counts + '<br>优先处置建议：① 滨江枢纽站 AHU-01 过滤器压差 318 Pa，更换滤网；② 江湾广场站、滨江枢纽站大系统风量高于目标 16%～17%，转入按需通风与变频调节；③ 科技园站 PAU-01、新港大道站 EHF-01 风量不足，复核风阀与频率设定；④ 新港大道站 PAU-01 传感器通信中断，数据暂不参与优化计算。</div></div>',
          footer: '<button class="btn btn-primary" data-close>关闭</button>',
          onMount() {
            D.addLog(null, '运行诊断', '完成 ' + list.length + ' 台设备错配诊断，异常 ' + bad.length + ' 台');
            MV.toast('错配诊断完成：发现 ' + bad.length + ' 台异常或错配设备', bad.length ? 'warn' : 'ok');
          }
        });
      });
      MV.act('ventReport', report);
    },
    exportData: report
  };
})();
