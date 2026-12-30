/* ============================================================
 * 01 综合管控总览
 * ============================================================ */
(function () {
  'use strict';
  const MV = window.MV;
  const D = MV.data;
  const state = D.state;
  const C = MV.charts;

  function stats() {
    const scoped = MV.scopeStations();
    const all = D.STATIONS;
    const scale = MV.rangeInfo().factor;
    const totalPower = scoped.reduce((a, s) => a + s.power, 0);
    const todayEnergy = scoped.reduce((a, s) => a + s.todayEnergy, 0);
    const saveRate = scoped.reduce((a, s) => a + s.annual * s.saveRate, 0) / scoped.reduce((a, s) => a + s.annual, 0);
    const saved = Math.round(todayEnergy * saveRate * 1.02 * scale);
    const factor = D.calc.factor(MV.settings().factor).value;
    const carbon = (saved * factor) / 1000;
    const settings = MV.settings();
    const rank = D.calc.riskRanking(settings.weights);
    const highRisk = rank.filter((r) => r.index >= 70);
    const activeAlarms = MV.alarms().filter((a) => a.status !== '已处置' && (state.station === 'ALL' || a.station === (D.STATION_MAP[state.station] || {}).name));
    const pmAvg = scoped.reduce((a, s) => a + s.pm25, 0) / scoped.length;
    const outAvg = scoped.reduce((a, s) => a + s.outPm25, 0) / scoped.length;
    return { scoped, all, scale, totalPower, todayEnergy, saveRate, saved, carbon, factor, highRisk, activeAlarms, pmAvg, outAvg, settings };
  }

  function kpis(s) {
    const cr = D.calc.complianceRate();
    const list = [
      { label: '空气质量达标率', val: cr, dec: 1, unit: '%', icon: 'wind', cls: 'cyan', foot: '6 项指标 × 6 座站点 · 仅江湾广场站 CO₂ 超限', delta: '+1.4%', up: true },
      { label: '通风系统总功率', val: s.totalPower, dec: 0, unit: 'kW', icon: 'gauge', cls: '', foot: '空调约 65% · 通风约 35%（付强等，2019）', delta: '-2.1%', up: true },
      { label: '累计节电量', val: s.saved, dec: 0, unit: 'kWh', icon: 'bolt', cls: 'green', foot: '节电率 ' + (s.saveRate * 100).toFixed(1) + '% · ' + MV.rangeInfo().label + '口径', delta: '+3.2%', up: true },
      { label: '辅助减碳量', val: s.carbon, dec: 2, unit: 'tCO₂', icon: 'layers', cls: 'cyan', foot: '排放因子 ' + s.factor.toFixed(4) + ' kgCO₂/kWh', delta: '+3.2%', up: true },
      { label: '高风险站点数', val: s.highRisk.length, dec: 0, unit: '座', icon: 'alert', cls: 'amber', foot: s.highRisk.length ? s.highRisk.map((r) => r.station.name).join('、') : '暂无高风险站点', delta: '持平', up: null },
      { label: '在线站点', val: s.scoped.length, dec: 0, unit: '/ ' + D.STATIONS.length + ' 座', icon: 'target', cls: 'green', foot: '数据完整率 99.7% · 待核记录 5 条', delta: '正常', up: true }
    ];
    return list
      .map(
        (k, i) =>
          '<div class="kpi-card" style="animation-delay:' + i * 0.05 + 's">' +
          '<div class="kpi-top"><span class="kpi-label">' + k.label + '</span><span class="kpi-ico ' + k.cls + '">' + MV.icon(k.icon, 15) + '</span></div>' +
          '<div class="kpi-val"><span data-count="' + k.val + '" data-dec="' + k.dec + '">0</span><small>' + k.unit + '</small></div>' +
          '<div class="kpi-foot"><span>' + k.foot + '</span>' +
          (k.up === null ? '<span class="delta flat">持平</span>' : '<span class="delta ' + (k.up ? 'up' : 'down') + '">' + (k.up ? '▲' : '▼') + ' ' + k.delta + '</span>') +
          '</div></div>'
      )
      .join('');
  }

  function stationCards(s) {
    return s.scoped
      .map((st, i) => {
        const warn = st.co2 > s.settings.limits.co2 || st.pm25 > 55;
        const tag = warn ? '<span class="tag tag-warn">需关注</span>' : '<span class="tag tag-ok">达标</span>';
        const annualPct = Math.min(100, (st.annual / 86) * 100);
        const guide = st.annual > 53 ? '超引导值' : '低于引导值';
        return (
          '<button type="button" class="station-card' + (state.station === st.id ? ' active' : '') + '" data-act="pickStation" data-id="' + st.id + '" style="animation-delay:' + i * 0.045 + 's">' +
          '<div class="st-top"><div><div class="st-name"><i class="' + (warn ? 'warn' : '') + '"></i>' + st.name + '</div><div class="st-type">' + st.type + ' · ' + st.doors + '</div></div>' + tag + '</div>' +
          '<div class="st-metrics">' +
          '<div class="st-m"><span>PM₂.₅ 站台</span><strong class="' + (st.pm25 > 55 ? 'hot' : '') + '">' + st.pm25.toFixed(1) + '<em>μg/m³</em></strong></div>' +
          '<div class="st-m"><span>CO₂ 浓度</span><strong class="' + (st.co2 > s.settings.limits.co2 ? 'danger' : '') + '">' + st.co2 + '<em>ppm</em></strong></div>' +
          '<div class="st-m"><span>实时功率</span><strong>' + st.power + '<em>kW</em></strong></div>' +
          '<div class="st-m"><span>今日能耗</span><strong>' + MV.fmt(st.todayEnergy) + '<em>kWh</em></strong></div>' +
          '</div>' +
          '<div class="st-bar"><i style="width:' + annualPct + '%"></i></div>' +
          '<div class="st-foot"><span>年能耗 ' + st.annual + ' 万kWh · ' + guide + '</span><span>节电率 ' + (st.saveRate * 100).toFixed(1) + '%</span></div>' +
          '</button>'
        );
      })
      .join('');
  }

  function alarmList(list) {
    if (!list.length) return '<div class="empty">当前筛选范围内暂无待处理报警</div>';
    return (
      '<div class="alarm-list">' +
      list
        .slice(0, 4)
        .map((a) => {
          const lv = { '一级': 'lv1', '二级': 'lv2', '三级': 'lv3' }[a.level] || 'lv3';
          return (
            '<div class="alarm-item"><span class="alarm-lv ' + lv + '">' + a.level + '</span>' +
            '<div class="alarm-main"><div class="alarm-title">' + a.station + ' · ' + a.target + ' <span class="tag tag-muted">' + a.type + '</span></div>' +
            '<div class="alarm-desc">' + a.metric + ' ' + a.value + '：' + a.reason + '</div>' +
            '<div class="alarm-meta"><span>' + a.time + '</span><span>编号 ' + a.id + '</span><span>状态：' + a.status + '</span></div></div></div>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  function radarScore(st) {
    const list = st === 'ALL' ? D.STATIONS : [st];
    const avg = (fn) => list.reduce((a, s) => a + fn(s), 0) / list.length;
    const air = Math.max(42, Math.min(100, 100 - (avg((s) => s.pm25) - 44) * 2.4));
    const vent = Math.max(40, Math.min(100, 100 - Math.abs(avg((s) => s.airflow / s.targetAirflow) - 1) * 260));
    const save = Math.max(40, Math.min(100, avg((s) => s.saveRate) / 0.16 * 100));
    const devHealth = Math.max(40, 100 - list.reduce((a, s) => a + D.DEVICES.filter((d) => d.station === s.id && d.tag !== '正常运行' && d.tag !== '备用').length, 0) * 5);
    const mgmt = avg((s) => s.score.M);
    return [Math.round(air), Math.round(vent), Math.round(save), Math.round(devHealth), Math.round(mgmt)];
  }

  function mount(root) {
    const s = stats();
    const scoped = s.scoped;
    const isAll = state.station === 'ALL';
    const hours = D.series.hours;

    /* 功率趋势 */
    let powerSeries;
    if (isAll) powerSeries = D.series.totalPowerHourly().map((v) => Math.round(v));
    else powerSeries = D.series.powerHourly(scoped[0]);
    C.render(
      'dashPower',
      C.line({
        x: hours,
        unit: 'kW',
        yName: 'kW',
        series: [{ name: isAll ? '全线网总功率' : scoped[0].name + ' 总功率', data: powerSeries, color: '#2f9bff', area: true }]
      })
    );

    /* 今日能耗对比 */
    C.render(
      'dashEnergy',
      C.bar({
        horizontal: true,
        x: scoped.map((x) => x.name.replace('站', '')),
        yName: 'kWh',
        legend: false,
        label: '{c}',
        series: [{ name: '今日能耗', data: scoped.map((x) => x.todayEnergy), color: '#3aa8ff', colorEnd: '#1f6fe0' }]
      })
    );

    /* 空气质量 24h */
    const pmIn = hours.map((_, i) => D.round(scoped.reduce((a, x) => a + D.series.pm25Hourly(x)[i], 0) / scoped.length, 1));
    const pmOut = hours.map((_, i) => D.round(scoped.reduce((a, x) => a + x.outPm25 * (0.94 + 0.12 * Math.sin((i / 24) * Math.PI * 2 - 1.2)), 0) / scoped.length, 1));
    C.render(
      'dashAir',
      C.line({
        x: hours,
        unit: 'μg/m³',
        yName: 'μg/m³',
        series: [
          { name: '站台 PM₂.₅', data: pmIn, color: '#1f6fe0', area: true },
          { name: '室外 PM₂.₅', data: pmOut, color: '#7cc4ff' }
        ]
      })
    );

    /* 能效画像雷达 */
    const vals = radarScore(isAll ? 'ALL' : scoped[0]);
    C.render(
      'dashRadar',
      C.radar({
        legend: false,
        radius: '64%',
        indicators: [
          { name: '空气质量', max: 100 },
          { name: '通风效率', max: 100 },
          { name: '节能水平', max: 100 },
          { name: '设备健康', max: 100 },
          { name: '管理保障', max: 100 }
        ],
        series: [{ name: isAll ? '全线网' : scoped[0].name, values: vals, color: '#2f9bff' }]
      })
    );

    /* 年能耗对标 */
    C.render(
      'dashBench',
      C.bar({
        x: D.STATIONS.map((x) => x.name.replace('站', '')),
        yName: '万kWh/年',
        legend: false,
        label: '{c}',
        series: [
          {
            name: '年能耗',
            data: D.STATIONS.map((x) => x.annual),
            color: '#38b6ff',
            colorEnd: '#1f6fe0'
          }
        ]
      })
    );
  }

  MV.routes.dashboard = {
    toolbar() {
      return (
        '<span class="tool-label">站点选择</span>' +
        '<label class="chip-btn"><select data-change="station">' + MV.stationOptions() + '</select></label>' +
        '<span class="tool-sep"></span>' +
        '<button class="chip-btn" type="button" data-act="dashRefresh">' + MV.icon('refresh', 14) + '数据刷新</button>' +
        '<button class="chip-btn" type="button" data-act="dashFull">' + MV.icon('expand', 14) + '全屏展示</button>' +
        '<button class="chip-btn" type="button" data-act="dashExport">' + MV.icon('download', 14) + '导出总览</button>' +
        '<button class="chip-btn" type="button" data-act="dashAbnormal">' + MV.icon('alert', 14) + '异常详情</button>' +
        '<span class="tool-spacer"></span>' +
        '<button class="chip-btn primary" type="button" data-act="dashTrend">查看趋势 ' + MV.icon('arrow', 13) + '</button>'
      );
    },
    render() {
      const s = stats();
      const isAll = state.station === 'ALL';
      return (
        '<div class="kpi-grid">' + kpis(s) + '</div>' +
        '<div class="panel mt"><div class="panel-head"><div class="panel-title"><h3>多站点运行总览</h3><small>点击站点卡片切换范围 · 状态依据 PM₂.₅ 预警值 55 μg/m³ 与 CO₂ 管理限值判定</small></div>' +
        '<div class="panel-actions"><span class="tag tag-info">' + (isAll ? '全线网 6 座站点' : '已聚焦：' + D.STATION_MAP[state.station].name) + '</span></div></div>' +
        '<div class="panel-body"><div class="station-grid">' + stationCards(s) + '</div></div></div>' +

        '<div class="grid g-main mt">' +
        '<div class="panel" id="panelTrend"><div class="panel-head"><div class="panel-title"><h3>通风空调总功率趋势</h3><small>24 小时逐时功率（模拟）</small></div></div>' +
        '<div class="panel-body"><div id="dashPower" class="chart"></div></div></div>' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>各站今日能耗对比</h3><small>单位：kWh</small></div></div>' +
        '<div class="panel-body"><div id="dashEnergy" class="chart"></div></div></div>' +
        '</div>' +

        '<div class="grid g-main mt">' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>空气质量 24 小时变化</h3><small>站台与室外 PM₂.₅ 浓度对比</small></div></div>' +
        '<div class="panel-body"><div id="dashAir" class="chart"></div></div></div>' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>待处置与异常提醒</h3><small>报警管理集成于总览，完整列表见消息中心</small></div>' +
        '<div class="panel-actions"><button class="chip-btn primary" type="button" data-act="toAlarms">全部报警 ' + MV.icon('arrow', 12) + '</button></div></div>' +
        '<div class="panel-body">' + alarmList(s.activeAlarms) + '</div></div>' +
        '</div>' +

        '<div class="grid g-2 mt">' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>能效画像雷达</h3><small>' + (isAll ? '全线网综合' : D.STATION_MAP[state.station].name) + ' · 五维评分（模拟）</small></div></div>' +
        '<div class="panel-body"><div id="dashRadar" class="chart chart-sm"></div></div></div>' +
        '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>年能耗对标</h3><small>约束值 18～86 万kWh/年 · 引导值 18～53 万kWh/年（苏子怡，2023）</small></div></div>' +
        '<div class="panel-body"><div id="dashBench" class="chart chart-sm"></div></div></div>' +
        '</div>' +
        MV.litLine(['L5', 'L3', 'L6'])
      );
    },
    mount(root) {
      mount(root);
      MV.act('station', function () {});
      MV.onChange('station', function (v) {
        state.station = v;
        MV.refresh();
      });
      MV.act('pickStation', function (d) {
        state.station = state.station === d.id ? 'ALL' : d.id;
        MV.refresh();
      });
      MV.act('dashRefresh', function () {
        MV.refresh();
        MV.toast('总览数据已刷新（模拟）', 'ok');
      });
      MV.act('dashFull', function () {
        const btn = document.getElementById('heroFull');
        if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
        else document.exitFullscreen && document.exitFullscreen();
      });
      MV.act('dashExport', function () {
        MV.defaultExport();
      });
      MV.act('dashAbnormal', function () {
        const list = MV.alarms().filter((a) => a.status !== '已处置');
        const body =
          '<div class="note warn">' + MV.icon('alert', 16) + '<div><strong>异常详情</strong>：以下为当前未处置报警，点击「前往报警管理」可查看处理记录或由管理员处置。</div></div>' +
          '<div class="mt">' + alarmList(list) + '</div>';
        MV.modal({
          title: '异常站点与指标详情',
          sub: '共 ' + list.length + ' 条待处理 / 处理中报警',
          cls: 'wide',
          body: body,
          footer: '<button class="btn btn-primary" data-close id="goAlarms">前往报警管理</button><button class="btn btn-ghost" data-close>关闭</button>',
          onMount(el, close) {
            el.querySelector('#goAlarms').addEventListener('click', function () {
              close();
              MV.go('alarms');
            });
          }
        });
      });
      MV.act('dashTrend', function () {
        const el = document.getElementById('panelTrend');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        MV.toast('已定位至 24 小时功率趋势分析', 'ok');
      });
      MV.act('toAlarms', function () {
        MV.go('alarms');
      });
    },
    exportData() {
      MV.defaultExport();
    }
  };
})();
