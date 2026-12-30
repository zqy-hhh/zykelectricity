/* ============================================================
 * 08 报警与事件管理 / 09 系统管理
 * ============================================================ */
(function () {
  'use strict';
  const MV = window.MV;
  const D = MV.data;
  const state = D.state;
  const C = MV.charts;

  const LV_CLS = { '一级': 'lv1', '二级': 'lv2', '三级': 'lv3' };
  const LV_TAG = { '一级': 'tag-danger', '二级': 'tag-warn', '三级': 'tag-info' };

  /* ==================== 08 报警与事件管理 ==================== */
  function alarmStats() {
    const list = MV.alarms();
    const active = list.filter((a) => a.status !== '已处置');
    return {
      total: list.length,
      active: active.length,
      pending: list.filter((a) => a.status === '待处理').length,
      doing: list.filter((a) => a.status === '处理中').length,
      done: list.filter((a) => a.status === '已处置').length,
      lv1: active.filter((a) => a.level === '一级').length,
      lv2: active.filter((a) => a.level === '二级').length,
      lv3: active.filter((a) => a.level === '三级').length
    };
  }
  function alarmCard(a, withActions) {
    const isAdmin = MV.auth && MV.auth.isAdmin();
    const next = a.status === '待处理' ? '处理中' : a.status === '处理中' ? '已处置' : null;
    const nextLabel = next === '处理中' ? '开始处理' : next === '已处置' ? '标记已处置' : '';
    return (
      '<div class="alarm-item"><span class="alarm-lv ' + (LV_CLS[a.level] || 'lv3') + '">' + a.level + '</span>' +
      '<div class="alarm-main"><div class="alarm-title">' + a.station + ' · ' + a.target + ' <span class="tag tag-muted">' + a.type + '</span>' + (a.status !== '已处置' ? '<span class="tag ' + (LV_TAG[a.level] || 'tag-info') + '">' + a.status + '</span>' : '<span class="tag tag-ok">已处置</span>') + '</div>' +
      '<div class="alarm-desc">' + a.metric + '：<b>' + a.value + '</b> · ' + a.reason + '</div>' +
      '<div class="alarm-meta"><span>' + a.time + '</span><span>编号 ' + a.id + '</span><span>等级 ' + a.level + '</span>' + (a.handler ? '<span>处理人：' + a.handler + '（' + a.handledAt + '）</span>' : '') + '</div>' +
      (a.result ? '<div class="alarm-desc" style="color:#2f7d5a">处置结果：' + a.result + '</div>' : '') +
      '</div>' +
      (withActions && next
        ? '<div class="alarm-side">' + (isAdmin ? '<button class="btn btn-soft btn-sm" type="button" data-act="alarmHandle" data-id="' + a.id + '" data-next="' + next + '">' + nextLabel + '</button>' : '<span class="tool-note">仅管理员可处置</span>') + '</div>'
        : '') +
      '</div>'
    );
  }

  function alarmToolbar() {
    const tabs = [['realtime', '实时报警'], ['history', '报警历史'], ['records', '处理记录'], ['rules', '规则设置']];
    return (
      '<div class="tabs">' + tabs.map((t) => '<button type="button" class="tab' + (state.alarmTab === t[0] ? ' active' : '') + '" data-act="alarmTab" data-tab="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' +
      '<span class="tool-spacer"></span>' +
      '<button class="chip-btn" type="button" data-act="alarmExport">' + MV.icon('download', 14) + '导出报警记录</button>' +
      '<button class="chip-btn primary" type="button" data-act="alarmRules">' + MV.icon('sliders', 14) + '报警规则设置</button>'
    );
  }

  function alarmKpis() {
    const s = alarmStats();
    const items = [
      { label: '未处置报警', val: s.active, dec: 0, unit: '条', icon: 'bell', cls: 'amber', foot: '待处理 ' + s.pending + ' · 处理中 ' + s.doing },
      { label: '一级（严重）', val: s.lv1, dec: 0, unit: '条', icon: 'alert', cls: 'red', foot: '影响空气质量达标，需立即响应' },
      { label: '二级（重要）', val: s.lv2, dec: 0, unit: '条', icon: 'alert', cls: 'amber', foot: '设备异常或短时超限' },
      { label: '三级（一般）', val: s.lv3, dec: 0, unit: '条', icon: 'info', cls: '', foot: '数据异常或轻微偏差' }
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

  function alarmTable(list, showActions) {
    const isAdmin = MV.auth && MV.auth.isAdmin();
    return (
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>时间</th><th>站点</th><th>异常对象</th><th>指标</th><th>数值</th><th>等级</th><th>类型</th><th>触发原因</th><th>状态</th>' + (showActions ? '<th>操作</th>' : '') + '</tr></thead><tbody>' +
      list
        .map((a) => {
          const next = a.status === '待处理' ? '处理中' : a.status === '处理中' ? '已处置' : null;
          return (
            '<tr class="' + (a.status !== '已处置' && a.level === '一级' ? 'row-flag' : '') + '"><td class="num">' + a.time + '</td><td class="strong">' + a.station + '</td><td>' + a.target + '</td><td>' + a.metric + '</td><td class="num strong">' + a.value + '</td>' +
            '<td><span class="tag ' + (LV_TAG[a.level] || 'tag-info') + '">' + a.level + '</span></td><td>' + a.type + '</td><td style="max-width:280px;font-size:11.5px">' + a.reason + '</td>' +
            '<td><span class="tag ' + (a.status === '已处置' ? 'tag-ok' : a.status === '处理中' ? 'tag-info' : 'tag-warn') + '">' + a.status + '</span></td>' +
            (showActions ? '<td>' + (next && isAdmin ? '<button class="btn btn-soft btn-sm" type="button" data-act="alarmHandle" data-id="' + a.id + '" data-next="' + next + '">' + (next === '处理中' ? '开始处理' : '标记已处置') + '</button>' : '<span class="tool-note">' + (next ? '仅管理员' : '—') + '</span>') + '</td>' : '') +
            '</tr>'
          );
        })
        .join('') +
      '</tbody></table></div>' +
      (list.length ? '' : '<div class="empty">暂无记录</div>')
    );
  }

  function alarmRulesPanel() {
    const lim = MV.settings().limits;
    const isAdmin = MV.auth && MV.auth.isAdmin();
    const defs = [
      { key: 'pm25', name: 'PM₂.₅ 浓度上限', unit: 'μg/m³', val: lim.pm25, basis: 'GB 3095—2012 二级日均 75 μg/m³（参考）' },
      { key: 'co2', name: 'CO₂ 浓度上限', unit: 'ppm', val: lim.co2, basis: '运营管理引导值，可按车站运营要求调整' },
      { key: 'co', name: 'CO 浓度上限', unit: 'mg/m³', val: lim.co, basis: 'GB 37488—2019（参考）' },
      { key: 'tvoc', name: 'TVOC 浓度上限', unit: 'mg/m³', val: lim.tvoc, basis: 'GB 37488—2019（参考）' },
      { key: 'dp', name: '过滤器压差上限', unit: 'Pa', val: lim.dp, basis: '设备维护阈值' },
      { key: 'bias', name: '风量偏差上限', unit: '%', val: lim.bias, basis: '运行管理阈值，超过判定为过度通风 / 通风不足' }
    ];
    return (
      '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>报警规则设置</h3><small>' + (isAdmin ? '修改后点击「保存规则」生效' : '仅管理员可修改规则，当前为只读') + '</small></div></div>' +
      '<div class="panel-body flush table-wrap"><table class="tbl"><thead><tr><th>规则名称</th><th>阈值</th><th>单位</th><th>依据 / 说明</th><th>启用状态</th></tr></thead><tbody>' +
      defs
        .map(
          (d) =>
            '<tr><td class="strong">' + d.name + '</td><td>' + (isAdmin ? '<input type="number" class="rule-input" data-rule="' + d.key + '" value="' + d.val + '" style="width:96px;height:32px;border:1px solid #cfe0f3;border-radius:8px;padding:0 8px">' : '<span class="num">' + d.val + '</span>') + '</td><td>' + d.unit + '</td><td style="font-size:11.5px;color:#5b7997">' + d.basis + '</td><td><span class="tag tag-ok">启用</span></td></tr>'
        )
        .join('') +
      '</tbody></table></div>' +
      (isAdmin ? '<div style="padding:12px 16px"><button class="btn btn-primary btn-sm" type="button" data-act="alarmSaveRules">' + MV.icon('save', 14) + '保存规则</button></div>' : '') +
      '</div>' +
      '<div class="note warn mt">' + MV.icon('alert', 16) + '<div>报警阈值与触发规则需按目标车站适用的现行标准、环评批复和运营要求核定；GB 37488—2019 地下空间条款不适用于地铁站台与车厢，平台默认值仅作演示参考。</div></div>'
    );
  }

  MV.routes.alarms = {
    toolbar: alarmToolbar,
    render() {
      const tab = state.alarmTab;
      const list = MV.alarms();
      let body = '';
      if (tab === 'history') {
        body = '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>报警历史记录</h3><small>全部报警事件（' + list.length + ' 条 · 模拟）</small></div></div><div class="panel-body flush">' + alarmTable(list, true) + '</div></div>';
      } else if (tab === 'records') {
        const done = list.filter((a) => a.status === '已处置');
        const logs = (D.store.get('logs', null) || D.seedLogs()).filter((l) => l.action === '处置报警' || l.action === '报警触发').slice(0, 12);
        body =
          '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>报警处理状态</h3><small>已处置 ' + done.length + ' 条 · 处理中 ' + list.filter((a) => a.status === '处理中').length + ' 条</small></div></div><div class="panel-body flush">' + alarmTable(list.filter((a) => a.status !== '待处理'), false) + '</div></div>' +
          '<div class="panel mt"><div class="panel-head"><div class="panel-title"><h3>处理过程记录</h3><small>来源：操作日志</small></div></div><div class="panel-body">' +
          (logs.length ? logs.map((l) => '<div class="log-item"><time>' + l.time + '</time><b>' + l.action + '</b><span>' + l.detail + '（' + l.user + '）</span></div>').join('') : '<div class="empty">暂无处理记录</div>') +
          '</div></div>';
      } else if (tab === 'rules') {
        body = alarmRulesPanel();
      } else {
        const active = list.filter((a) => a.status !== '已处置');
        body =
          '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>实时报警</h3><small>未处置报警 ' + active.length + ' 条 · 点击右侧按钮处置（需管理员）</small></div></div>' +
          '<div class="panel-body">' + (active.length ? '<div class="alarm-list">' + active.map((a) => alarmCard(a, true)).join('') + '</div>' : '<div class="empty">当前无未处置报警</div>') + '</div></div>' +
          '<div class="grid g-2 mt">' +
          '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>报警等级分类</h3><small>按等级统计全部报警（条）</small></div></div><div class="panel-body"><div id="alarmLevel" class="chart chart-sm"></div></div></div>' +
          '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>报警类型分布</h3><small>空气质量 / 通风设备 / 数据异常（条）</small></div></div><div class="panel-body"><div id="alarmType" class="chart chart-sm"></div></div></div>' +
          '</div>';
      }
      return '<div class="kpi-grid">' + alarmKpis() + '</div><div class="mt">' + body + '</div>';
    },
    mount() {
      MV.act('alarmTab', function (d) {
        state.alarmTab = d.tab;
        MV.refresh();
      });
      MV.act('alarmRules', function () {
        state.alarmTab = 'rules';
        MV.refresh();
      });
      MV.act('alarmHandle', function (d) {
        if (!MV.requireAdmin()) return;
        const list = MV.alarms();
        const a = list.find((x) => x.id === d.id);
        if (!a) return;
        if (d.next === '处理中') {
          a.status = '处理中';
          a.handler = (MV.auth.current() || {}).username;
          a.handledAt = D.nowStr();
          MV.saveAlarms(list);
          D.addLog(null, '处置报警', '开始处理 ' + a.id + '（' + a.station + ' ' + a.metric + '）');
          MV.refresh();
          MV.toast('报警 ' + a.id + ' 已进入处理中', 'ok');
          return;
        }
        const body =
          '<div class="note warn">' + MV.icon('alert', 16) + '<div><strong>' + a.id + '</strong> · ' + a.station + ' ' + a.target + ' · ' + a.metric + ' ' + a.value + '<br>' + a.reason + '</div></div>' +
          '<div class="field mt"><label>处置措施与结果（将写入处理记录）</label><div class="input-wrap" style="padding:8px 0"><textarea id="alarmResult" rows="3" style="width:100%;border:0;outline:0;resize:vertical;padding:0 12px;font-family:inherit;font-size:13px" placeholder="例如：提高新风机组频率至 42 Hz，复核按需通风目标 CO₂，浓度恢复后关闭报警"></textarea></div></div>';
        MV.modal({
          title: '处置报警',
          sub: '确认后状态变更为「已处置」',
          body: body,
          footer: '<button class="btn btn-ghost" data-close>取消</button><button class="btn btn-primary" id="alarmOk">确认处置</button>',
          onMount(el, close) {
            el.querySelector('#alarmOk').addEventListener('click', function () {
              const txt = el.querySelector('#alarmResult').value.trim() || '已按运行规程处置并复核';
              a.status = '已处置';
              a.handler = (MV.auth.current() || {}).username;
              a.handledAt = D.nowStr();
              a.result = txt;
              MV.saveAlarms(list);
              D.addLog(null, '处置报警', '已处置 ' + a.id + '：' + txt);
              close();
              MV.refresh();
              MV.toast('报警 ' + a.id + ' 已处置', 'ok');
            });
          }
        });
      });
      MV.act('alarmExport', function () {
        const list = MV.alarms();
        MV.exportCSV('报警与事件记录_' + D.nowStr().replace(/[: ]/g, '-'), ['编号', '时间', '站点', '异常对象', '指标', '数值', '等级', '类型', '触发原因', '状态', '处理人', '处理时间', '处置结果'], list.map((a) => [a.id, a.time, a.station, a.target, a.metric, a.value, a.level, a.type, a.reason, a.status, a.handler || '', a.handledAt || '', a.result || '']));
        MV.toast('已导出报警记录（CSV）', 'ok');
      });
      MV.act('alarmSaveRules', function () {
        if (!MV.requireAdmin()) return;
        const s = MV.settings();
        const root = document.getElementById('view');
        let ok = true;
        MV.$$('[data-rule]', root).forEach(function (el) {
          const v = parseFloat(el.value);
          if (isNaN(v) || v <= 0) {
            ok = false;
            return;
          }
          s.limits[el.dataset.rule] = v;
        });
        if (!ok) return MV.toast('阈值必须为正数', 'warn');
        MV.saveSettings(s);
        D.ALARM_RULES.forEach((r) => {
          if (s.limits[r.key] != null) r.value = s.limits[r.key];
        });
        D.addLog(null, '规则设置', '更新报警阈值：PM₂.₅ ' + s.limits.pm25 + '、CO₂ ' + s.limits.co2 + '、压差 ' + s.limits.dp + ' Pa');
        MV.refresh();
        MV.toast('报警规则已保存', 'ok');
      });

      if (state.alarmTab === 'realtime' || !state.alarmTab) {
        const list = MV.alarms();
        C.render('alarmLevel', C.bar({
          x: ['一级（严重）', '二级（重要）', '三级（一般）'],
          yName: '条',
          legend: false,
          label: '{c}',
          series: [{ name: '报警数', data: ['一级', '二级', '三级'].map((lv) => list.filter((a) => a.level === lv).length), color: '#ffb35c', colorEnd: '#e0821f' }]
        }));
        C.render('alarmType', C.bar({
          horizontal: true,
          x: ['空气质量', '通风设备', '数据异常'],
          yName: '条',
          legend: false,
          label: '{c}',
          series: [{ name: '报警数', data: ['空气质量', '通风设备', '数据异常'].map((t) => list.filter((a) => a.type === t).length), color: '#38c6f4', colorEnd: '#1f6fe0' }]
        }));
      }
    },
    exportData() {
      const list = MV.alarms();
      MV.exportCSV('报警与事件记录', ['编号', '时间', '站点', '异常对象', '指标', '数值', '等级', '类型', '触发原因', '状态'], list.map((a) => [a.id, a.time, a.station, a.target, a.metric, a.value, a.level, a.type, a.reason, a.status]));
      MV.toast('已导出报警记录（CSV）', 'ok');
    }
  };

  /* ==================== 09 系统管理 ==================== */
  const PERM_ROWS = [
    ['综合管控总览', true, true], ['数据中心（查看 / 查询）', true, true], ['数据导入 / 删除 / 校验', true, false],
    ['空气质量分析', true, true], ['客流暴露评估（含权重设置）', true, true], ['通风能效诊断', true, true],
    ['智能节能优化（模拟 / 保存方案）', true, true], ['节能减排评价（生成报告）', true, true],
    ['报警与事件管理（查看）', true, true], ['报警处置', true, false], ['报警规则设置', true, false],
    ['系统管理（用户 / 参数 / 日志 / 设置）', true, false]
  ];
  const MODEL_PARAMS = [
    ['站台区 PM₂.₅ 年均浓度', '54.92 μg/m³', '刘承昊、纪文静（2023）', 'v1.2'],
    ['设备区 / 室外 PM₂.₅ 年均', '47.50 / 35.7 μg/m³', '刘承昊、纪文静（2023）', 'v1.2'],
    ['空调 / 通风能耗占比', '60%～70% / 30%～40%', '付强等（2019）', 'v1.1'],
    ['变风量较定风量节能', '约 30%', '付强等（2019）', 'v1.1'],
    ['优化控制节能率', '10.4% / 22.4% / 6.8%（再降 5.2%）', '方兴等（2024）', 'v1.1'],
    ['年能耗约束值 / 引导值', '18～86 / 18～53 万kWh/年', '苏子怡（2023）', 'v1.1'],
    ['简化模型误差 CVRMSE', '≤ 7.6%', '苏子怡（2023）', 'v1.0'],
    ['全国电力平均 CO₂ 排放因子', '0.5306 kgCO₂/kWh', '生态环境部、国家统计局（2025）', 'v1.0'],
    ['非环境来源颗粒物占比', '约 50%（站台及车厢）', 'Li 等（2018）', 'v1.0']
  ];

  function adminToolbar() {
    const tabs = [['users', '用户管理'], ['roles', '角色权限'], ['stations', '站点设备档案'], ['params', '模型参数'], ['logs', '操作日志'], ['settings', '系统设置']];
    return (
      '<div class="tabs">' + tabs.map((t) => '<button type="button" class="tab' + (state.adminTab === t[0] ? ' active' : '') + '" data-act="adminTab" data-tab="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' +
      '<span class="tool-spacer"></span>' +
      '<span class="tool-note">' + MV.icon('shield', 14) + '系统管理为后台功能 · 仅管理员可见</span>' +
      '<button class="chip-btn primary" type="button" data-act="adminAddUser">' + MV.icon('plus', 14) + '新增用户</button>'
    );
  }

  function usersPanel() {
    const users = MV.users();
    const me = (MV.auth.current() || {}).username;
    return (
      '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>用户列表</h3><small>共 ' + users.length + ' 个账号 · 账号信息保存在本机浏览器</small></div></div>' +
      '<div class="panel-body flush table-wrap"><table class="tbl"><thead><tr><th>用户名</th><th>姓名 / 昵称</th><th>角色</th><th>所属站点</th><th>注册时间</th><th>状态</th><th>操作</th></tr></thead><tbody>' +
      users
        .map(
          (u) =>
            '<tr><td class="strong">' + MV.esc(u.username) + (u.username === me ? ' <span class="tag tag-info">当前</span>' : '') + '</td><td>' + MV.esc(u.realName || '—') + '</td>' +
            '<td><span class="tag ' + (u.role === 'admin' ? 'tag-info' : 'tag-cyan') + '">' + (u.role === 'admin' ? '管理员' : '普通用户') + '</span></td>' +
            '<td>' + MV.esc(u.station || '—') + '</td><td class="num">' + MV.esc(u.createdAt) + '</td>' +
            '<td><span class="tag ' + (u.status === '启用' ? 'tag-ok' : 'tag-muted') + '">' + u.status + '</span></td>' +
            '<td class="cell-actions">' +
            (u.username === me ? '<span class="tool-note">—</span>' : '<button class="btn btn-soft btn-sm" type="button" data-act="adminToggleUser" data-u="' + MV.esc(u.username) + '">' + (u.status === '启用' ? '停用' : '启用') + '</button><button class="btn btn-danger btn-sm" type="button" data-act="adminDelUser" data-u="' + MV.esc(u.username) + '">删除</button>') +
            '</td></tr>'
        )
        .join('') +
      '</tbody></table></div></div>' +
      '<div class="note mt">' + MV.icon('info', 16) + '<div>管理员：全部业务模块 + 数据导入 / 删除 / 校验 + 报警处置 + 系统管理；普通用户：全部业务模块查看与模拟，不含数据导入、报警处置、系统管理。演示环境账号密码明文保存在本地浏览器，仅用于角色权限演示。</div></div>'
    );
  }

  function rolesPanel() {
    return (
      '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>角色权限矩阵</h3><small>平台两类角色的访问与操作权限</small></div></div>' +
      '<div class="panel-body flush table-wrap"><table class="tbl perm-matrix"><thead><tr><th>功能 / 操作</th><th>管理员</th><th>普通用户</th></tr></thead><tbody>' +
      PERM_ROWS.map((r) => '<tr><td>' + r[0] + '</td><td>' + (r[1] ? '<span class="perm-yes">✓ 允许</span>' : '<span class="perm-no">—</span>') + '</td><td>' + (r[2] ? '<span class="perm-yes">✓ 允许</span>' : '<span class="perm-no">— 禁止</span>') + '</td></tr>').join('') +
      '</tbody></table></div></div>'
    );
  }

  function stationsAdminPanel() {
    return (
      '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>站点档案</h3><small>' + D.STATIONS.length + ' 座地下车站</small></div></div><div class="panel-body flush table-wrap"><table class="tbl"><thead><tr><th>编号</th><th>站点</th><th>站型</th><th>门体</th><th>日均客流</th><th>面积(m²)</th><th>年能耗(万kWh)</th><th>能耗判定</th></tr></thead><tbody>' +
      D.STATIONS.map((s) => '<tr><td class="num">' + s.id + '</td><td class="strong">' + s.name + '</td><td>' + s.type + '</td><td>' + s.doors + '</td><td class="num">' + MV.fmt(s.pax) + '</td><td class="num">' + MV.fmt(s.area) + '</td><td class="num">' + s.annual + '</td><td>' + (s.annual > 86 ? '<span class="tag tag-danger">超约束值</span>' : s.annual > 53 ? '<span class="tag tag-warn">超引导值</span>' : '<span class="tag tag-ok">低于引导值</span>') + '</td></tr>').join('') +
      '</tbody></table></div></div>' +
      '<div class="panel mt"><div class="panel-head"><div class="panel-title"><h3>设备档案</h3><small>' + D.DEVICES.length + ' 台通风空调设备</small></div></div><div class="panel-body flush table-wrap" style="max-height:360px"><table class="tbl"><thead><tr><th>设备编号</th><th>名称</th><th>站点</th><th>额定功率(kW)</th><th>频率(Hz)</th><th>风量(m³/h)</th><th>压差(Pa)</th><th>状态</th></tr></thead><tbody>' +
      D.DEVICES.map((d) => '<tr><td class="num strong">' + d.id + '</td><td>' + d.name + '</td><td>' + d.stationName + '</td><td class="num">' + d.rated + '</td><td class="num">' + d.freq + '</td><td class="num">' + (d.airflow == null ? '—' : MV.fmt(d.airflow)) + '</td><td class="num">' + (d.dp == null ? '—' : d.dp) + '</td><td><span class="tag ' + (d.tag === '正常运行' || d.tag === '备用' ? 'tag-ok' : 'tag-warn') + '">' + d.tag + '</span></td></tr>').join('') +
      '</tbody></table></div></div>'
    );
  }

  function paramsPanel() {
    return (
      '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>模型参数与版本记录</h3><small>参数取值来自公开文献与官方公告，详见「文献支撑」</small></div>' +
      '<div class="panel-actions"><button class="chip-btn primary" type="button" data-top="refs">' + MV.icon('book', 14) + '文献支撑与链接</button></div></div>' +
      '<div class="panel-body flush table-wrap"><table class="tbl"><thead><tr><th>参数名称</th><th>取值</th><th>来源</th><th>版本</th></tr></thead><tbody>' +
      MODEL_PARAMS.map((p) => '<tr><td class="strong">' + p[0] + '</td><td>' + p[1] + '</td><td>' + p[2] + '</td><td><span class="tag tag-info">' + p[3] + '</span></td></tr>').join('') +
      '</tbody></table></div></div>'
    );
  }

  function logsPanel() {
    const logs = D.store.get('logs', null) || D.seedLogs();
    return (
      '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>操作日志</h3><small>关键操作记录（最近 ' + Math.min(logs.length, 60) + ' 条）</small></div></div>' +
      '<div class="panel-body">' + (logs.length ? logs.slice(0, 60).map((l) => '<div class="log-item"><time>' + l.time + '</time><b>' + l.action + '</b><span>' + l.detail + '（' + l.user + '）</span></div>').join('') : '<div class="empty">暂无操作日志</div>') + '</div></div>'
    );
  }

  function settingsPanel() {
    const s = MV.settings();
    return (
      '<div class="grid g-2">' +
      '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>核算与优化参数</h3><small>影响节能评价、减碳核算与报警阈值</small></div></div>' +
      '<div class="panel-body"><div class="form-grid">' +
      '<div class="field"><label>电价（元/kWh）</label><div class="input-wrap"><input id="setTariff" type="number" step="0.01" value="' + s.tariff + '"></div></div>' +
      '<div class="field"><label>改造投资（万元）</label><div class="input-wrap"><input id="setInvest" type="number" step="1" value="' + s.invest + '"></div></div>' +
      '<div class="field"><label>默认排放因子口径</label><div class="input-wrap"><select id="setFactor">' + D.FACTORS.map((f) => '<option value="' + f.key + '"' + (s.factor === f.key ? ' selected' : '') + '>' + f.name + ' · ' + f.value.toFixed(4) + '</option>').join('') + '</select></div></div>' +
      '<div class="field"><label>管理员邀请码</label><div class="input-wrap"><input id="setCode" type="text" value="' + MV.esc(s.adminCode) + '" maxlength="24"></div></div>' +
      '<div class="field"><label>PM₂.₅ 参考限值（μg/m³）</label><div class="input-wrap"><input id="setPm25" type="number" value="' + s.limits.pm25 + '"></div></div>' +
      '<div class="field"><label>CO₂ 管理限值（ppm）</label><div class="input-wrap"><input id="setCo2" type="number" value="' + s.limits.co2 + '"></div></div>' +
      '</div><div style="margin-top:14px"><button class="btn btn-primary" type="button" data-act="adminSaveSettings">' + MV.icon('save', 15) + '保存系统设置</button></div></div></div>' +
      '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>平台信息</h3><small>版本与运行环境</small></div></div><div class="panel-body">' +
      '<div class="metric-row"><span>平台名称</span><b>地下站点智慧通风节能管控平台</b></div>' +
      '<div class="metric-row"><span>版本</span><b>V1.0 · 标准专业版（方案 B）</b></div>' +
      '<div class="metric-row"><span>功能模块</span><b>7 个业务模块 + 报警管理 + 系统管理</b></div>' +
      '<div class="metric-row"><span>数据说明</span><b>演示环境 · 模拟数据</b></div>' +
      '<div class="metric-row"><span>运行定位</span><b>运行分析与辅助决策 · 不直接控制现场风机</b></div>' +
      '<div class="metric-row"><span>参考文献</span><b>' + D.LITERATURE.length + ' 篇文献 / 标准</b></div>' +
      '</div></div></div>'
    );
  }

  MV.routes.admin = {
    toolbar: adminToolbar,
    render() {
      const tab = state.adminTab || 'users';
      let body = '';
      if (tab === 'roles') body = rolesPanel();
      else if (tab === 'stations') body = stationsAdminPanel();
      else if (tab === 'params') body = paramsPanel();
      else if (tab === 'logs') body = logsPanel();
      else if (tab === 'settings') body = settingsPanel();
      else body = usersPanel();
      return body;
    },
    mount() {
      MV.act('adminTab', function (d) {
        state.adminTab = d.tab;
        MV.refresh();
      });
      MV.act('adminAddUser', function () {
        if (state.adminTab === 'stations' || state.adminTab === 'params' || state.adminTab === 'logs' || state.adminTab === 'settings' || state.adminTab === 'roles') {
          state.adminTab = 'users';
          MV.refresh();
        }
        const body =
          '<div class="form-grid">' +
          '<div class="field"><label>用户名</label><div class="input-wrap"><input id="auUser" type="text" placeholder="4—16 位字母或数字" maxlength="16"></div></div>' +
          '<div class="field"><label>姓名 / 昵称</label><div class="input-wrap"><input id="auName" type="text" placeholder="显示名称" maxlength="12"></div></div>' +
          '<div class="field"><label>角色</label><div class="input-wrap"><select id="auRole"><option value="user">普通用户</option><option value="admin">管理员</option></select></div></div>' +
          '<div class="field"><label>所属站点</label><div class="input-wrap"><select id="auStation"><option>全线网</option>' + D.STATIONS.map((s) => '<option>' + s.name + '</option>').join('') + '</select></div></div>' +
          '<div class="field"><label>初始密码</label><div class="input-wrap"><input id="auPass" type="text" value="User@2026" maxlength="32"></div></div>' +
          '</div>';
        MV.modal({
          title: '新增用户',
          sub: '由管理员创建账号',
          body: body,
          footer: '<button class="btn btn-ghost" data-close>取消</button><button class="btn btn-primary" id="auSave">创建账号</button>',
          onMount(el, close) {
            el.querySelector('#auSave').addEventListener('click', function () {
              const username = el.querySelector('#auUser').value.trim();
              const pass = el.querySelector('#auPass').value;
              if (!/^[A-Za-z0-9_]{4,16}$/.test(username)) return MV.toast('用户名需为 4—16 位字母、数字或下划线', 'warn');
              if (!pass || pass.length < 6) return MV.toast('密码不少于 6 位', 'warn');
              const users = MV.users();
              if (users.some((u) => u.username === username)) return MV.toast('用户名已存在', 'warn');
              users.push({ username, password: pass, role: el.querySelector('#auRole').value, realName: el.querySelector('#auName').value.trim() || username, station: el.querySelector('#auStation').value, createdAt: D.nowStr(), status: '启用' });
              MV.saveUsers(users);
              D.addLog(null, '新增用户', '新增账号 ' + username + '（' + (el.querySelector('#auRole').value === 'admin' ? '管理员' : '普通用户') + '）');
              close();
              MV.refresh();
              MV.toast('用户 ' + username + ' 已创建', 'ok');
            });
          }
        });
      });
      MV.act('adminToggleUser', function (d) {
        const users = MV.users();
        const u = users.find((x) => x.username === d.u);
        if (!u) return;
        u.status = u.status === '启用' ? '停用' : '启用';
        MV.saveUsers(users);
        D.addLog(null, '用户管理', (u.status === '启用' ? '启用' : '停用') + '账号 ' + u.username);
        MV.refresh();
        MV.toast('账号 ' + u.username + ' 已' + u.status, 'ok');
      });
      MV.act('adminDelUser', function (d) {
        MV.modal({
          title: '删除用户',
          sub: '该操作将保留操作日志',
          cls: 'narrow',
          body: '<p style="font-size:13px;color:#3d5d7d">确认删除账号 <b>' + MV.esc(d.u) + '</b>？删除后该账号无法登录。</p>',
          footer: '<button class="btn btn-ghost" data-close>取消</button><button class="btn btn-danger" id="duOk">确认删除</button>',
          onMount(el, close) {
            el.querySelector('#duOk').addEventListener('click', function () {
              const users = MV.users().filter((x) => x.username !== d.u);
              if (!users.some((x) => x.role === 'admin')) return MV.toast('至少保留一个管理员账号', 'warn');
              MV.saveUsers(users);
              D.addLog(null, '用户管理', '删除账号 ' + d.u);
              close();
              MV.refresh();
              MV.toast('账号已删除', 'ok');
            });
          }
        });
      });
      MV.act('adminSaveSettings', function () {
        const g = (id) => document.getElementById(id);
        const s = MV.settings();
        const tariff = parseFloat(g('setTariff').value);
        const invest = parseFloat(g('setInvest').value);
        const pm25 = parseFloat(g('setPm25').value);
        const co2 = parseFloat(g('setCo2').value);
        const code = g('setCode').value.trim();
        if ([tariff, invest, pm25, co2].some((v) => isNaN(v) || v <= 0)) return MV.toast('请填写有效的数值参数', 'warn');
        if (code.length < 6) return MV.toast('邀请码不少于 6 位', 'warn');
        s.tariff = tariff;
        s.invest = invest;
        s.factor = g('setFactor').value;
        s.adminCode = code;
        s.limits.pm25 = pm25;
        s.limits.co2 = co2;
        MV.saveSettings(s);
        state.eval.factor = s.factor;
        D.ALARM_RULES.forEach((r) => {
          if (s.limits[r.key] != null) r.value = s.limits[r.key];
        });
        D.addLog(null, '系统设置', '更新电价 ' + tariff + '、投资 ' + invest + ' 万元、排放因子 ' + s.factor + '、邀请码与限值');
        MV.refresh();
        MV.toast('系统设置已保存', 'ok');
      });
    }
  };
})();
