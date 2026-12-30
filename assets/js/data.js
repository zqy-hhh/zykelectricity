/* ============================================================
 * 地下站点智慧通风节能管控平台 · 数据与状态层
 * 说明：本平台为演示环境，站点、设备、监测与能耗数据均为
 *      按文献公开参数与典型日规律构造的模拟数据，不代表真实监测结果。
 * ============================================================ */
(function () {
  'use strict';

  const MV = (window.MV = window.MV || {});

  /* ---------- 工具 ---------- */
  const rnd = (i) => {
    const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const round = (v, d) => {
    const p = Math.pow(10, d || 0);
    return Math.round(v * p) / p;
  };

  /* ---------- 模块配置 ---------- */
  const MODULES = [
    {
      key: 'dashboard', code: '01', name: '综合管控', full: '综合管控总览', img: 'dashboard-bg.jpg',
      sub: '多站点运行总览 · 核心指标 · 异常提醒 · 趋势分析'
    },
    {
      key: 'data', code: '02', name: '数据中心', full: '数据中心', img: 'air-quality.jpg',
      sub: '多源数据导入 · 数据校验 · 站点与设备档案 · 参数版本'
    },
    {
      key: 'air', code: '03', name: '空气质量', full: '空气质量分析', img: 'air-quality.jpg',
      sub: '污染物实时监测 · 历史趋势 · 站点对比 · 达标评价'
    },
    {
      key: 'exposure', code: '04', name: '客流暴露', full: '客流暴露评估', img: 'login-bg.jpg',
      sub: '客流密度 · 停留时间 · 污染-客流耦合 · 四维风险评分'
    },
    {
      key: 'vent', code: '05', name: '通风诊断', full: '通风能效诊断', img: 'vent-equipment.jpg',
      sub: '风机监测 · 风量分析 · 功率与能耗 · 运行错配诊断'
    },
    {
      key: 'optimize', code: '06', name: '节能优化', full: '智能节能优化', img: 'vent-equipment.jpg',
      sub: '按需通风 · 措施库 · 单项/组合模拟 · 方案 A/B 对比'
    },
    {
      key: 'evaluate', code: '07', name: '节能评价', full: '节能减排评价', img: 'dashboard-bg.jpg',
      sub: '节电核算 · 费用分析 · 减碳核算 · 投资回收期'
    }
  ];
  const MODULE_MAP = {};
  MODULES.forEach((m) => (MODULE_MAP[m.key] = m));

  /* ---------- 站点基础数据（模拟） ---------- */
  const STATIONS = [
    {
      id: 'S01', name: '云栖路站', type: '地下二层岛式', doors: '屏蔽门', pax: 26800, area: 18600,
      pm25: 52.4, pm10: 76.4, co2: 780, co: 2.0, tvoc: 0.38, hcho: 0.028, temp: 26.2, hum: 56,
      outPm25: 35.2, outTemp: 29.5, airflow: 18.6, targetAirflow: 17.2, freq: 38.5, power: 268,
      todayEnergy: 2140, annual: 78.6, saveRate: 0.146, score: { E: 62, P: 58, D: 78, M: 80 }
    },
    {
      id: 'S02', name: '江湾广场站', type: '地下三层换乘', doors: '屏蔽门', pax: 42100, area: 26400,
      pm25: 58.6, pm10: 86.9, co2: 1020, co: 2.6, tvoc: 0.51, hcho: 0.036, temp: 27.1, hum: 61,
      outPm25: 36.4, outTemp: 29.8, airflow: 29.8, targetAirflow: 25.4, freq: 44.2, power: 452,
      todayEnergy: 3560, annual: 84.2, saveRate: 0.158, score: { E: 78, P: 86, D: 70, M: 72 }
    },
    {
      id: 'S03', name: '科技园站', type: '地下二层岛式', doors: '屏蔽门', pax: 18400, area: 16200,
      pm25: 51.2, pm10: 74.8, co2: 760, co: 1.9, tvoc: 0.35, hcho: 0.026, temp: 25.8, hum: 55,
      outPm25: 34.8, outTemp: 29.2, airflow: 15.6, targetAirflow: 16.4, freq: 36.2, power: 218,
      todayEnergy: 1720, annual: 68.5, saveRate: 0.132, score: { E: 58, P: 55, D: 82, M: 84 }
    },
    {
      id: 'S04', name: '南湖公园站', type: '地下一层侧式', doors: '屏蔽门', pax: 12900, area: 12800,
      pm25: 48.8, pm10: 71.2, co2: 690, co: 1.7, tvoc: 0.31, hcho: 0.022, temp: 25.4, hum: 52,
      outPm25: 33.9, outTemp: 28.9, airflow: 13.2, targetAirflow: 12.4, freq: 33.8, power: 176,
      todayEnergy: 1390, annual: 46.8, saveRate: 0.121, score: { E: 50, P: 48, D: 88, M: 86 }
    },
    {
      id: 'S05', name: '滨江枢纽站', type: '地下二层换乘', doors: '屏蔽门', pax: 38600, area: 24800,
      pm25: 56.4, pm10: 82.5, co2: 960, co: 2.4, tvoc: 0.48, hcho: 0.034, temp: 26.8, hum: 60,
      outPm25: 36.1, outTemp: 29.7, airflow: 27.6, targetAirflow: 23.8, freq: 42.6, power: 408,
      todayEnergy: 3210, annual: 81.5, saveRate: 0.152, score: { E: 74, P: 82, D: 66, M: 70 }
    },
    {
      id: 'S06', name: '新港大道站', type: '地下二层岛式', doors: '屏蔽门', pax: 15300, area: 15100,
      pm25: 50.6, pm10: 73.6, co2: 720, co: 1.8, tvoc: 0.33, hcho: 0.024, temp: 25.6, hum: 54,
      outPm25: 34.4, outTemp: 29.1, airflow: 14.8, targetAirflow: 16.0, freq: 34.5, power: 198,
      todayEnergy: 1560, annual: 38.2, saveRate: 0.128, score: { E: 56, P: 52, D: 80, M: 78 }
    }
  ];
  const STATION_MAP = {};
  STATIONS.forEach((s) => (STATION_MAP[s.id] = s));

  /* ---------- 时间序列曲线（确定性模拟） ---------- */
  const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0') + ':00');
  const PAX_PROFILE = [0.18, 0.1, 0.08, 0.08, 0.22, 0.62, 2.2, 6.8, 9.6, 6.4, 4.6, 4.2, 4.4, 4.1, 4.0, 4.6, 6.2, 8.4, 7.2, 4.8, 3.2, 2.4, 1.4, 0.6];
  const POWER_PROFILE = [0.42, 0.4, 0.4, 0.4, 0.45, 0.62, 0.8, 0.95, 1.0, 0.94, 0.9, 0.92, 0.96, 0.92, 0.9, 0.94, 1.0, 1.02, 0.98, 0.9, 0.82, 0.74, 0.62, 0.5];
  const PM_PROFILE = [0.72, 0.7, 0.69, 0.7, 0.74, 0.82, 0.94, 1.06, 1.12, 1.02, 0.96, 0.94, 0.93, 0.95, 0.96, 1.0, 1.08, 1.14, 1.06, 0.96, 0.88, 0.82, 0.78, 0.74];
  const CO2_PROFILE = [0.52, 0.48, 0.46, 0.46, 0.52, 0.62, 0.78, 0.94, 1.02, 0.92, 0.82, 0.8, 0.82, 0.8, 0.8, 0.84, 0.94, 1.0, 0.96, 0.86, 0.74, 0.66, 0.6, 0.54];

  function shaped(profile, level, amp, seed) {
    return profile.map((p, i) => level * (1 + amp * (p - 0.85)) * (0.985 + 0.03 * rnd(seed + i)));
  }

  const series = {
    hours: HOURS,
    months: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    paxHourly(st) {
      const f = st.pax / 26800;
      return PAX_PROFILE.map((p, i) => Math.round(p * 1000 * f * 1.05 + rnd(st.pax + i) * 60));
    },
    totalPaxHourly() {
      return PAX_PROFILE.map((p, i) => STATIONS.reduce((a, s) => a + (s.pax / 26800) * p * 1050 + rnd(s.pax + i) * 60, 0));
    },
    powerHourly(st) {
      return shaped(POWER_PROFILE, st.power, 1.1, st.power).map((v) => round(v, 0));
    },
    totalPowerHourly() {
      return HOURS.map((_, i) => STATIONS.reduce((a, s) => a + shaped(POWER_PROFILE, s.power, 1.1, s.power)[i], 0));
    },
    pm25Hourly(st) {
      return shaped(PM_PROFILE, st.pm25, 0.9, st.pm25 * 3).map((v) => round(v, 1));
    },
    co2Hourly(st) {
      return shaped(CO2_PROFILE, st.co2, 1.25, st.co2 * 2).map((v) => Math.round(v));
    },
    monthlyEnergy(st) {
      const season = [0.86, 0.74, 0.82, 0.9, 1.02, 1.16, 1.3, 1.32, 1.12, 0.96, 0.86, 0.9];
      const vals = season.map((k, i) => round((st.annual / 12) * k * (0.985 + 0.03 * rnd(st.annual * 10 + i)), 2));
      const sum = vals.reduce((a, b) => a + b, 0);
      return vals.map((v) => round((v * st.annual) / sum, 2));
    },
    monthlyTotalEnergy() {
      const out = new Array(12).fill(0);
      STATIONS.forEach((s) => this.monthlyEnergy(s).forEach((v, i) => (out[i] += v)));
      return out.map((v) => round(v, 1));
    }
  };

  /* ---------- 分区客流暴露基础数据（客流暴露评估） ---------- */
  function zones(st) {
    const k = st.pax / 26800;
    const defs = [
      { zone: '站厅层', density: 0.42 * k, dwell: 3.2, ppm: st.pm25 - 6.2 },
      { zone: '站台层', density: 0.86 * k, dwell: 4.5, ppm: st.pm25 + 2.4 },
      { zone: '车厢内', density: 1.08 * Math.sqrt(k), dwell: 6.8, ppm: st.pm25 + 8.6 },
      { zone: '出入口通道', density: 0.3 * k, dwell: 1.6, ppm: st.pm25 - 9.8 }
    ];
    return defs.map((z) => {
      const dose = round((z.ppm / 50) * (z.dwell / 4.5) * (0.62 + 0.38 * z.density), 2);
      z.density = round(z.density, 2);
      z.ppm = round(z.ppm, 1);
      z.dose = dose;
      z.level = dose >= 1.22 ? '高' : dose >= 0.9 ? '中' : '低';
      return z;
    });
  }

  /* ---------- 设备清单（模拟） ---------- */
  const DEVICE_SPECS = [
    { code: 'AHU-01', name: '组合式空调机组', rated: 110, share: 0.36, dp: [150, 210] },
    { code: 'AHU-02', name: '组合式空调机组', rated: 90, share: 0.28, dp: [140, 200] },
    { code: 'PAU-01', name: '新风机组', rated: 45, share: 0.16, dp: [110, 180] },
    { code: 'EHF-01', name: '排热风机', rated: 75, share: 0.2, dp: [0, 0] },
    { code: 'TVF-01', name: '隧道风机', rated: 132, share: 0, dp: [0, 0] }
  ];
  const DEVICE_OVERRIDE = {
    'S02-AHU-01': { tag: '过度通风', note: '实际风量高于目标风量 17%，高峰前后仍按固定频率运行' },
    'S02-EHF-01': { tag: '过度通风', note: '排热风机工频运行，站台温度已低于设定区间' },
    'S05-AHU-01': { tag: '过滤器异常', dp: 318, note: '过滤器压差 318 Pa，超过维护阈值 280 Pa' },
    'S05-AHU-02': { tag: '过度通风', note: '实际风量高于目标风量 16%，存在大马拉小车现象' },
    'S03-PAU-01': { tag: '通风不足', note: '实测风量低于目标风量 7%，站台 CO₂ 接近预警线' },
    'S03-EHF-01': { tag: '设备运行异常', freq: 47.8, note: '同频率下功率偏高 21%，疑似皮带松动或叶轮积尘' },
    'S06-EHF-01': { tag: '通风不足', note: '实测风量低于目标风量 9%，需复核风阀开度与频率设定' },
    'S06-PAU-01': { tag: '数据不足', note: '风量传感器通信中断超过 30 min，数据不可用于诊断' }
  };

  const DEVICES = [];
  STATIONS.forEach((st, si) => {
    DEVICE_SPECS.forEach((spec, di) => {
      const id = st.id + '-' + spec.code;
      const standby = spec.code === 'TVF-01';
      const ov = DEVICE_OVERRIDE[id] || {};
      const baseFreq = st.freq + (di - 1) * 1.1;
      const freq = ov.freq || (standby ? 0 : round(clamp(baseFreq, 28, 49), 1));
      const airflow = standby ? 0 : Math.round((st.airflow * 10000 * spec.share) / (1 + 0.08 * (rnd(si * 10 + di) - 0.5)));
      const target = standby ? 0 : Math.round(airflow / (1 + (ov.tag === '过度通风' ? 0.165 : ov.tag === '通风不足' ? -0.08 : 0.02 + 0.05 * rnd(si + di * 7))));
      const power = standby ? 0 : Math.round(spec.rated * Math.pow(freq / 50, 2.6) * (0.9 + 0.14 * rnd(si * 3 + di)));
      const dp = spec.dp[0] === 0 ? null : ov.dp || Math.round(spec.dp[0] + (spec.dp[1] - spec.dp[0]) * rnd(si * 5 + di * 2));
      let tag = ov.tag;
      if (!tag) {
        if (standby) tag = '备用';
        else if (target && airflow / target > 1.12) tag = '过度通风';
        else if (target && airflow / target < 0.92) tag = '通风不足';
        else tag = '正常运行';
      }
      DEVICES.push({
        id, name: spec.name + ' ' + spec.code, spec: spec.code, station: st.id, stationName: st.name,
        rated: spec.rated, freq, airflow: ov.tag === '数据不足' ? null : airflow,
        target: ov.tag === '数据不足' ? target : target, power,
        dp: dp, tag, note: ov.note || (tag === '正常运行' ? '风量、功率与频率处于合理区间' : tag === '备用' ? '事故工况备用，日常待机' : '建议纳入错配清单复核'),
        runtime: Math.round(1200 + rnd(si * 11 + di) * 2600)
      });
    });
  });

  /* ---------- 报警与事件 ---------- */
  const ALARMS = [
    { id: 'AL-1230-01', time: '2026-12-30 08:42', station: '江湾广场站', target: '站台层 CO₂ 传感器', metric: 'CO₂', value: '1 020 ppm', level: '一级', type: '空气质量', reason: '早高峰客流集中，CO₂ 超过平台管理限值 1 000 ppm，需提高新风量并复核按需通风设定', status: '待处理' },
    { id: 'AL-1230-02', time: '2026-12-30 08:15', station: '滨江枢纽站', target: 'AHU-01 过滤器', metric: '过滤器压差', value: '318 Pa', level: '二级', type: '通风设备', reason: '过滤器压差超过维护阈值 280 Pa，风阻增大导致单位风量能耗上升', status: '处理中' },
    { id: 'AL-1230-03', time: '2026-12-30 07:58', station: '江湾广场站', target: '站台层 PM₂.₅', metric: 'PM₂.₅', value: '76.8 μg/m³', level: '二级', type: '空气质量', reason: '短时浓度超过 GB 3095 二级日均参考值 75 μg/m³，与列车活塞风及室外背景浓度叠加有关', status: '待处理' },
    { id: 'AL-1230-04', time: '2026-12-30 07:30', station: '科技园站', target: '排热风机 EHF-01', metric: '运行功率', value: '42.6 kW', level: '二级', type: '通风设备', reason: '同频率下功率偏高约 21%，疑似皮带松动或叶轮积尘', status: '待处理' },
    { id: 'AL-1229-11', time: '2026-12-29 23:40', station: '新港大道站', target: '新风机组 PAU-01', metric: '通信状态', value: '中断', level: '三级', type: '数据异常', reason: '风量传感器通信中断超过 30 min，该设备数据暂不参与诊断', status: '处理中' },
    { id: 'AL-1229-10', time: '2026-12-29 21:12', station: '滨江枢纽站', target: '大系统送/排风', metric: '风量偏差', value: '+12.4%', level: '三级', type: '通风设备', reason: '送风量与排风量偏差超过 10%，站台正压偏高，建议复核风阀开度', status: '待处理' },
    { id: 'AL-1229-09', time: '2026-12-29 15:26', station: '南湖公园站', target: '数据采集网关', metric: '数据完整率', value: '92.1%', level: '三级', type: '数据异常', reason: '15:00—15:26 出现 6 条缺失记录，已标记待核', status: '已处置' },
    { id: 'AL-1228-06', time: '2026-12-28 10:05', station: '云栖路站', target: '站台层 PM₂.₅', metric: 'PM₂.₅', value: '69.4 μg/m³', level: '三级', type: '空气质量', reason: '监测值高于近 7 日同期均值，短暂波动后恢复', status: '已处置' }
  ];
  const ALARM_RULES = [
    { key: 'pm25', name: 'PM₂.₅ 浓度上限', value: 75, unit: 'μg/m³', basis: 'GB 3095—2012 二级日均（参考）' },
    { key: 'co2', name: 'CO₂ 浓度上限', value: 1000, unit: 'ppm', basis: '运营管理引导值（可调）' },
    { key: 'co', name: 'CO 浓度上限', value: 10, unit: 'mg/m³', basis: 'GB 37488—2019（参考）' },
    { key: 'tvoc', name: 'TVOC 浓度上限', value: 0.6, unit: 'mg/m³', basis: 'GB 37488—2019（参考）' },
    { key: 'dp', name: '过滤器压差上限', value: 280, unit: 'Pa', basis: '设备维护阈值' },
    { key: 'bias', name: '风量偏差上限', value: 12, unit: '%', basis: '运行管理阈值' }
  ];

  /* ---------- 排放因子（生态环境部、国家统计局 2025 年第 47 号公告） ---------- */
  const FACTORS = [
    { key: 'national', name: '全国电力平均', value: 0.5306, note: '全国平均二氧化碳排放因子' },
    { key: 'north', name: '华北区域平均', value: 0.6361, note: '华北区域电力平均排放因子' },
    { key: 'east', name: '华东区域平均', value: 0.5500, note: '华东区域电力平均排放因子' },
    { key: 'nonfossil', name: '全国平均（不含市场化非化石电量）', value: 0.6096, note: '特定核算口径' },
    { key: 'fossil', name: '全国化石能源电力', value: 0.8273, note: '化石能源电力核算口径' }
  ];

  /* ---------- 节能措施库（措施节电率为模拟取值，量级参照文献） ---------- */
  const MEASURES = [
    { key: 'm1', name: '风机变频调节', rate: 0.068, desc: '按风量需求调节风机频率，遵循风机相似定律降低轴功率', ref: '张世勇、张国华（2012）；方兴等（2024）策略3 6.8%' },
    { key: 'm2', name: '分时段通风控制', rate: 0.042, desc: '按运营时段划分通风模式，非高峰与夜间降低运行档位', ref: '张世勇、张国华（2012）' },
    { key: 'm3', name: '按需通风（CO₂/客流联动）', rate: 0.086, desc: '依据客流与 CO₂ 浓度动态修正目标风量', ref: '方兴等（2024）策略1 10.4%' },
    { key: 'm4', name: '设备运行时间优化', rate: 0.031, desc: '压缩非运营时段设备空转，联动运营时刻表', ref: '付强等（2019）运行策略对比' },
    { key: 'm5', name: '过滤器维护优化', rate: 0.018, desc: '按压差状态安排清洗更换，降低系统阻力', ref: '张世勇、张国华（2012）' },
    { key: 'm6', name: '区段风量合理分配', rate: 0.024, desc: '站厅、站台与出入口区段风量按需再分配', ref: '方兴等（2024）全局协调优化' }
  ];

  /* ---------- 文献支撑 ---------- */
  const cnki = (kw) => 'https://kns.cnki.net/kns8s/defaultresult/index?kw=' + encodeURIComponent(kw);
  const LITERATURE = [
    {
      id: 'L1', module: '空气质量分析', title: '地铁车站内空气中细颗粒物质量浓度特征及影响因素分析',
      authors: '刘承昊、纪文静', source: '《城市轨道交通研究》2023 年第 26 卷第 12 期',
      params: ['设备区 PM₂.₅ 年平均 47.50 μg/m³', '站台区 PM₂.₅ 年平均 54.92 μg/m³', '室外 PM₂.₅ 年平均 35.7 μg/m³', '室外—设备区相关系数 0.87', '室外—站台区相关系数 0.75', '站台区—设备区相关系数 0.84'],
      usage: '空气质量监测基准、室内外对比与相关性分析（南京 5 座地铁站同步监测）',
      links: [{ label: 'DOI 10.16037/j.1007-869x.2023.12.019', url: 'https://doi.org/10.16037/j.1007-869x.2023.12.019' }]
    },
    {
      id: 'L2', module: '客流暴露评估', title: 'Factors affecting variability in PM2.5 exposure concentrations in a metro system',
      authors: 'Li, Z., Che, W., Frey, H. C., & Lau, A. K. H.', source: 'Environmental Research, 2018',
      params: ['站台及车厢 PM₂.₅ 中非环境来源约占 50%', '列车开门时污染物短时变化', '车门附近与车厢中部存在暴露空间差异'],
      usage: '客流暴露评估、区域风险分析与污染来源分析（香港地铁系统）',
      links: [
        { label: 'DOI 10.1016/j.envres.2017.09.006', url: 'https://doi.org/10.1016/j.envres.2017.09.006' },
        { label: 'PubMed 摘要记录', url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Factors+affecting+variability+in+PM2.5+exposure+concentrations+in+a+metro+system' }
      ]
    },
    {
      id: 'L3', module: '通风能效诊断', title: '地铁车站变风量空调系统能耗模拟分析',
      authors: '付强、冯炼、袁中原', source: '《制冷与空调》2019 年第 33 卷第 1 期，第 21—24 页',
      params: ['空调能耗占通风空调系统能耗约 60%～70%', '通风能耗占比约 30%～40%', '变风量系统较定风量系统全年总能耗约降低 30%'],
      usage: '能耗结构分析、定风量/变风量系统对比与节能模拟（重庆某站 EnergyPlus 模型）',
      links: [{ label: 'CNKI 检索：地铁车站变风量空调系统能耗模拟分析', url: cnki('地铁车站变风量空调系统能耗模拟分析') }]
    },
    {
      id: 'L4', module: '智能节能优化 / 通风能效诊断', title: '地铁车站环控系统全局协调优化控制研究与应用',
      authors: '方兴、李元阳、胡钦、史万涛、费杰、管绪磊、闫锐', source: '《制冷技术》2024 年第 44 卷第 6 期，第 64—74 页',
      params: ['优化控制对比固定设定值策略 1：平均节能 10.4%', '对比策略 2：平均节能 22.4%', '对比策略 3：平均节能 6.8%', '对比既有高效机房策略：典型日平均能耗再降 5.2%'],
      usage: '风量、冷量、水流量协同优化与方案对比；冷冻水出水温度与 AHU 送风温度协同',
      links: [{ label: 'CNKI 检索：地铁车站环控系统全局协调优化控制研究与应用', url: cnki('地铁车站环控系统全局协调优化控制研究与应用') }]
    },
    {
      id: 'L5', module: '数据中心 / 能耗评价', title: '地铁车站用能模型及能耗评价指标体系研究',
      authors: '苏子怡', source: '清华大学博士学位论文，2023 年',
      params: ['样本：11 个城市、30 条线路、332 座车站（2017.04—2021.12）', '通风空调模型提取 15 项关键输入参数', '简化模型 CVRMSE 在 7.6% 以内', '屏蔽门车站通风空调年能耗约束值 18～86 万 kWh/年', '屏蔽门车站通风空调年能耗引导值 18～53 万 kWh/年'],
      usage: '能耗基准、字段设计与能效对标；约束值/引导值有特定站型与模型边界，不作统一标准',
      links: [{ label: 'CNKI 检索：地铁车站用能模型及能耗评价指标体系研究', url: cnki('地铁车站用能模型及能耗评价指标体系研究') }]
    },
    {
      id: 'L6', module: '节能减排评价', title: '关于发布 2023 年电力二氧化碳排放因子的公告（公告 2025 年第 47 号）',
      authors: '生态环境部、国家统计局', source: '官方公告，2025 年 12 月 31 日',
      params: ['全国电力平均排放因子 0.5306 kgCO₂/kWh', '华北区域 0.6361 kgCO₂/kWh', '华东区域 0.5500 kgCO₂/kWh', '全国平均（不含市场化交易非化石能源电量）0.6096 kgCO₂/kWh', '全国化石能源电力 0.8273 kgCO₂/kWh'],
      usage: '减碳量核算：减碳量 = 节电量 × 电力排放因子；排放因子须与所在地、核算口径、年份匹配',
      links: [
        { label: '生态环境部官方公告', url: 'https://www.mee.gov.cn/' },
        { label: '生态环境部政策解读', url: 'https://www.mee.gov.cn/zwgk/zcjd/' }
      ]
    },
    {
      id: 'L7', module: '空气质量 / 报警管理', title: 'GB 37488—2019《公共场所卫生指标及限值要求》',
      authors: '国家卫生健康委员会', source: '国家标准',
      params: ['CO、PM₁₀、TVOC、甲醛等卫生指标', '集中空调通风系统卫生学指标'],
      usage: '空气质量卫生指标参考。注意：标准中地下空间条款明确排除地铁站台与地铁车厢，应用前需核对地铁适用标准、地方要求与运营要求',
      links: [
        { label: '国家标准全文公开系统', url: 'https://openstd.samr.gov.cn/bzgk/gb/index' },
        { label: '国家卫生健康委员会', url: 'https://www.nhc.gov.cn/' }
      ]
    },
    {
      id: 'L8', module: '智能节能优化 / 通风诊断', title: '城市轨道交通通风空调系统的节能研究与应用',
      authors: '张世勇、张国华', source: '《电气化铁道》2012 年第 1 期',
      params: ['通风空调系统能耗测试方法', '风机变频调速', '风机运行参数监测', '设备耗电量统计与运行控制策略'],
      usage: '传统通风节能措施库与设备监测理论依据',
      links: [{ label: 'CNKI 检索：城市轨道交通通风空调系统的节能研究与应用', url: cnki('城市轨道交通通风空调系统的节能研究与应用') }]
    }
  ];
  const REF_PLATFORMS = [
    { name: 'ThingsBoard', url: 'https://thingsboard.io/', desc: '物联网平台：仪表盘、实时数据卡片、折线/柱状图、设备管理、报警列表与数据筛选导出' },
    { name: 'Siemens Desigo CC', url: 'https://www.siemens.com/global/en/products/buildings/automation/desigo/desigo-cc.html', desc: '楼宇综合管理平台：暖通设备监控、运行状态、能耗分析、故障报警与历史趋势' }
  ];

  /* ---------- 本地存储 ---------- */
  const store = {
    get(key, def) {
      try {
        const v = localStorage.getItem('mvp_' + key);
        return v ? JSON.parse(v) : def;
      } catch (e) {
        return def;
      }
    },
    set(key, val) {
      try {
        localStorage.setItem('mvp_' + key, JSON.stringify(val));
      } catch (e) {
        /* 忽略存储异常 */
      }
    }
  };

  const DEFAULT_SETTINGS = {
    tariff: 0.72,
    factor: 'national',
    invest: 120,
    adminCode: 'VENT-ADMIN-2026',
    limits: { pm25: 75, pm10: 150, co2: 1000, co: 10, tvoc: 0.6, hcho: 0.1, dp: 280, bias: 12 },
    weights: { E: 0.35, P: 0.35, D: 0.15, M: 0.15 },
    measures: ['m1', 'm3', 'm6']
  };

  function seedUsers() {
    return [
      { username: 'admin', password: 'Admin@2026', role: 'admin', realName: '系统管理员', station: '全线网', createdAt: '2026-12-20 09:00', status: '启用' },
      { username: 'user', password: 'User@2026', role: 'user', realName: '运营值班员', station: '云栖路站', createdAt: '2026-12-22 14:30', status: '启用' }
    ];
  }
  function seedLogs() {
    return [
      { time: '2026-12-30 08:05', user: 'system', action: '数据同步', detail: '完成 6 座站点 08:00 批次监测数据入库（模拟）' },
      { time: '2026-12-30 08:42', user: 'system', action: '报警触发', detail: '江湾广场站 站台层 CO₂ 1 020 ppm，等级：一级' }
    ];
  }

  /* ---------- 运行状态 ---------- */
  const state = {
    route: 'dashboard',
    station: 'ALL',
    range: 'today',
    airPollutant: 'pm25',
    ventDevice: null,
    ventTab: 'overview',
    dataTab: 'overview',
    alarmTab: 'realtime',
    adminTab: 'users',
    riskWeights: { E: 0.35, P: 0.35, D: 0.15, M: 0.15 },
    measures: ['m1', 'm3', 'm6'],
    sim: { pax: 100, outTemp: 29, targetCo2: 1000 },
    eval: { base: 'fixed', factor: 'national', tariff: 0.72, invest: 120, rate: 0.224 },
    search: '',
    lastUpdate: ''
  };

  /* ---------- 领域计算 ---------- */
  const calc = {
    factor(key) {
      return FACTORS.find((f) => f.key === key) || FACTORS[0];
    },
    measureRate(keys) {
      const sel = MEASURES.filter((m) => keys.indexOf(m.key) >= 0);
      if (!sel.length) return 0;
      let remain = 1;
      sel.forEach((m) => (remain *= 1 - m.rate));
      /* 组合折减系数 0.92：考虑措施间耦合与安全约束，上限 22.4%（方兴等，2024） */
      return clamp((1 - remain) * 0.92, 0, 0.224);
    },
    /* 单站相对暴露风险指数（0—100） */
    riskIndex(st, w) {
      const s = st.score;
      return round(s.E * w.E + s.P * w.P + s.D * w.D + s.M * w.M, 1);
    },
    riskRanking(w) {
      return STATIONS.map((st) => ({ station: st, index: calc.riskIndex(st, w) })).sort((a, b) => b.index - a.index);
    },
    compliance(st) {
      const lim = DEFAULT_SETTINGS.limits;
      const checks = [
        { key: 'pm25', label: 'PM₂.₅', value: st.pm25, limit: lim.pm25, unit: 'μg/m³' },
        { key: 'pm10', label: 'PM₁₀', value: st.pm10, limit: lim.pm10, unit: 'μg/m³' },
        { key: 'co2', label: 'CO₂', value: st.co2, limit: lim.co2, unit: 'ppm' },
        { key: 'co', label: 'CO', value: st.co, limit: lim.co, unit: 'mg/m³' },
        { key: 'tvoc', label: 'TVOC', value: st.tvoc, limit: lim.tvoc, unit: 'mg/m³' },
        { key: 'hcho', label: '甲醛', value: st.hcho, limit: lim.hcho, unit: 'mg/m³' }
      ];
      checks.forEach((c) => (c.ok = c.value <= c.limit));
      return checks;
    },
    complianceRate() {
      let pass = 0, total = 0;
      STATIONS.forEach((st) => calc.compliance(st).forEach((c) => { total++; if (c.ok) pass++; }));
      return round((pass / total) * 100, 1);
    },
    /* 年节电（万kWh）与减碳、费用 */
    savings(rate, factorKey, tariff) {
      const annual = STATIONS.reduce((a, s) => a + s.annual, 0);
      const saveKwh = annual * rate * 10000; /* kWh */
      const factor = calc.factor(factorKey).value;
      return {
        annualEnergy: round(annual, 1),
        rate: round(rate * 100, 1),
        saveKwh: Math.round(saveKwh),
        saveWan: round(saveKwh / 10000, 1),
        carbonKg: Math.round(saveKwh * factor),
        carbonTon: round((saveKwh * factor) / 1000, 1),
        money: Math.round(saveKwh * tariff),
        moneyWan: round((saveKwh * tariff) / 10000, 1),
        factor: factor
      };
    }
  };

  /* ---------- 操作日志 ---------- */
  function addLog(user, action, detail) {
    const logs = store.get('logs', null) || seedLogs();
    logs.unshift({ time: nowStr(), user: user || (MV.auth && MV.auth.current() ? MV.auth.current().username : 'system'), action, detail });
    store.set('logs', logs.slice(0, 80));
  }
  function nowStr() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  /* ---------- 站点级汇总指标 ---------- */
  function overview() {
    const totalPower = STATIONS.reduce((a, s) => a + s.power, 0);
    const todayEnergy = STATIONS.reduce((a, s) => a + s.todayEnergy, 0);
    const avgPm25 = round(STATIONS.reduce((a, s) => a + s.pm25, 0) / STATIONS.length, 1);
    const avgCo2 = Math.round(STATIONS.reduce((a, s) => a + s.co2, 0) / STATIONS.length);
    const saveRate = STATIONS.reduce((a, s) => a + s.annual * s.saveRate, 0) / STATIONS.reduce((a, s) => a + s.annual, 0);
    const savedToday = Math.round(todayEnergy * saveRate);
    const factor = calc.factor(store.get('settings', DEFAULT_SETTINGS).factor || 'national').value;
    const carbonToday = round((savedToday * factor) / 1000, 2);
    return {
      stations: STATIONS.length,
      online: STATIONS.length,
      totalPower: Math.round(totalPower),
      todayEnergy: Math.round(todayEnergy),
      avgPm25, avgCo2, saveRate: round(saveRate * 100, 1),
      savedToday, carbonToday,
      complianceRate: calc.complianceRate(),
      highRisk: calc.riskRanking(store.get('settings', DEFAULT_SETTINGS).weights || DEFAULT_SETTINGS.weights).filter((r) => r.index >= 70).length
    };
  }

  MV.data = {
    MODULES, MODULE_MAP, STATIONS, STATION_MAP, DEVICES, ALARMS, ALARM_RULES, FACTORS, MEASURES,
    LITERATURE, REF_PLATFORMS, DEFAULT_SETTINGS, series, zones, store, state, calc, overview,
    addLog, nowStr, seedUsers, seedLogs, rnd, clamp, round, HOURS
  };
  MV.state = state;
})();
