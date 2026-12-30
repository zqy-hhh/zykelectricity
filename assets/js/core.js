/* ============================================================
 * 地下站点智慧通风节能管控平台 · 核心交互层
 * 顶栏 / 导航 / 路由 / 弹层 / 导出 / 搜索 / 消息中心 / 报告 / 文献
 * ============================================================ */
(function () {
  'use strict';
  const MV = (window.MV = window.MV || {});
  const D = MV.data;
  const state = D.state;

  /* ==================== 图标 ==================== */
  const PATHS = {
    fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10c0-3 1-6 4-6 2 0 3 1.6 3 3.2C19 9.4 16 10 12 10z"/><path d="M14 12c3 0 6 1 6 4 0 2-1.6 3-3.2 3-2.2 0-2.8-3-2.8-7z"/><path d="M12 14c0 3-1 6-4 6-2 0-3-1.6-3-3.2C5 14.6 8 14 12 14z"/><path d="M10 12c-3 0-6-1-6-4 0-2 1.6-3 3.2-3 2.2 0 2.8 3 2.8 7z"/>',
    gauge: '<path d="M4 16a8 8 0 1 1 16 0"/><path d="M12 16l4-5"/><circle cx="12" cy="16" r="1.3"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
    db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7"/>',
    wind: '<path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 12h16a3 3 0 1 1-3 3"/><path d="M3 16h8a2.5 2.5 0 1 1-2.5 2.5"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    bars: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 20h16"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 20h16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 0 2 2h13"/><path d="M9 7h6"/>',
    file: '<path d="M6 2h9l5 5v15H6z"/><path d="M15 2v5h5"/><path d="M9 13h6M9 17h6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    user: '<path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="7" r="4"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
    shield: '<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/><path d="M9 12l2 2 4-4"/>',
    play: '<path d="M6 4l14 8-14 8z"/>',
    save: '<path d="M5 3h11l4 4v14H5z"/><path d="M8 3v6h8V3"/><path d="M8 21v-7h8v7"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/><path d="M3 17.5l9 5 9-5"/>',
    external: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M19 14v6H4V5h6"/>',
    expand: '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>',
    filter: '<path d="M4 5h16l-6 7v6l-4 2v-8z"/>',
    temp: '<path d="M14 14V5a2 2 0 1 0-4 0v9a4 4 0 1 0 4 0z"/>',
    droplet: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5"/>'
  };
  MV.icon = function (name, size) {
    const s = size || 16;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (PATHS[name] || '') + '</svg>';
  };

  /* ==================== 基础工具 ==================== */
  MV.fmt = function (v, dec) {
    if (v == null || isNaN(v)) return '—';
    return Number(v).toLocaleString('zh-CN', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 });
  };
  MV.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  };
  MV.$ = (sel, root) => (root || document).querySelector(sel);
  MV.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  MV.toast = function (msg, type, ms) {
    const wrap = document.getElementById('toastWrap');
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    const ic = type === 'err' || type === 'warn' ? 'alert' : 'check';
    el.innerHTML = MV.icon(ic, 15) + '<span>' + MV.esc(msg) + '</span>';
    wrap.appendChild(el);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 320);
    }, ms || 2400);
  };

  /* 数值滚动 */
  MV.countUp = function (scope) {
    MV.$$('[data-count]', scope || document).forEach(function (el) {
      const target = parseFloat(el.dataset.count);
      const dec = parseInt(el.dataset.dec || '0', 10);
      if (isNaN(target)) return;
      const dur = 850;
      const t0 = performance.now();
      function tick(t) {
        const p = Math.min(1, (t - t0) / dur);
        const e = 1 - Math.pow(1 - p, 3);
        el.textContent = MV.fmt(target * e, dec);
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  };

  /* ==================== 弹窗 / 抽屉 ==================== */
  let escHandler = null;
  function bindEsc(close) {
    if (escHandler) document.removeEventListener('keydown', escHandler);
    escHandler = function (e) {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', escHandler);
  }

  MV.modal = function (opts) {
    const root = document.getElementById('modalRoot');
    root.innerHTML =
      '<div class="modal-mask" data-mask><div class="modal ' + (opts.cls || '') + '">' +
      '<div class="modal-head"><div><h3>' + opts.title + '</h3>' + (opts.sub ? '<small>' + opts.sub + '</small>' : '') + '</div>' +
      '<button class="modal-close" data-close type="button" aria-label="关闭">×</button></div>' +
      '<div class="modal-body">' + opts.body + '</div>' +
      (opts.footer ? '<div class="modal-foot">' + opts.footer + '</div>' : '') +
      '</div></div>';
    const mask = root.firstElementChild;
    const modalEl = mask.querySelector('.modal');
    function close() {
      if (escHandler) {
        document.removeEventListener('keydown', escHandler);
        escHandler = null;
      }
      root.innerHTML = '';
    }
    mask.addEventListener('click', function (e) {
      if (e.target === mask || e.target.closest('[data-close]')) close();
    });
    bindEsc(close);
    if (opts.onMount) opts.onMount(modalEl, close);
    return { el: modalEl, close: close };
  };

  MV.drawer = function (opts) {
    const root = document.getElementById('drawerRoot');
    root.innerHTML =
      '<div class="drawer-mask" data-mask></div><aside class="drawer">' +
      '<div class="drawer-head"><div><h3>' + opts.title + '</h3>' + (opts.sub ? '<small>' + opts.sub + '</small>' : '') + '</div>' +
      '<button class="modal-close" data-close type="button" aria-label="关闭">×</button></div>' +
      '<div class="drawer-body">' + opts.body + '</div></aside>';
    const mask = root.querySelector('.drawer-mask');
    const drawerEl = root.querySelector('.drawer');
    function close() {
      if (escHandler) {
        document.removeEventListener('keydown', escHandler);
        escHandler = null;
      }
      root.innerHTML = '';
    }
    mask.addEventListener('click', close);
    drawerEl.querySelector('[data-close]').addEventListener('click', close);
    bindEsc(close);
    if (opts.onMount) opts.onMount(drawerEl, close);
    return { el: drawerEl, close: close };
  };

  /* ==================== 导出 ==================== */
  MV.exportCSV = function (filename, header, rows) {
    const esc = (c) => {
      const s = c == null ? '' : String(c);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const lines = [header.join(',')].concat(rows.map((r) => r.map(esc).join(',')));
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename.endsWith('.csv') ? filename : filename + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  /* ==================== 设置 / 用户 / 报警 / 报告 ==================== */
  MV.settings = function () {
    const s = D.store.get('settings', {});
    const d = JSON.parse(JSON.stringify(D.DEFAULT_SETTINGS));
    const out = Object.assign(d, s);
    out.limits = Object.assign(JSON.parse(JSON.stringify(D.DEFAULT_SETTINGS.limits)), s.limits || {});
    out.weights = Object.assign(JSON.parse(JSON.stringify(D.DEFAULT_SETTINGS.weights)), s.weights || {});
    return out;
  };
  MV.saveSettings = function (s) {
    D.store.set('settings', s);
  };
  MV.users = function () {
    let u = D.store.get('users', null);
    if (!u || !u.length) {
      u = D.seedUsers();
      D.store.set('users', u);
    }
    return u;
  };
  MV.saveUsers = function (u) {
    D.store.set('users', u);
  };
  MV.alarms = function () {
    let a = D.store.get('alarms', null);
    if (!a || !a.length) {
      a = D.ALARMS.map((x) => Object.assign({}, x));
      D.store.set('alarms', a);
    }
    return a;
  };
  MV.saveAlarms = function (a) {
    D.store.set('alarms', a);
  };
  MV.activeAlarmCount = function () {
    return MV.alarms().filter((a) => a.status !== '已处置').length;
  };
  MV.updateBadge = function () {
    const el = document.getElementById('alarmBadge');
    if (!el) return;
    const n = MV.activeAlarmCount();
    el.textContent = n;
    el.classList.toggle('zero', n === 0);
  };
  MV.requireAdmin = function () {
    if (MV.auth && MV.auth.isAdmin()) return true;
    MV.toast('当前为普通用户，该操作仅管理员可执行', 'warn');
    return false;
  };
  MV.reports = function () {
    return D.store.get('reports', []);
  };
  MV.addReport = function (report) {
    const list = MV.reports();
    list.unshift(Object.assign({ id: 'RP-' + Date.now().toString(36).toUpperCase(), time: D.nowStr() }, report));
    D.store.set('reports', list.slice(0, 40));
  };
  MV.saveSchemes = function (list) {
    D.store.set('schemes', list);
  };
  MV.schemes = function () {
    return D.store.get('schemes', []);
  };

  /* ==================== 范围 / 时间口径 ==================== */
  MV.scopeStations = function () {
    if (state.station === 'ALL') return D.STATIONS.slice();
    return D.STATIONS.filter((s) => s.id === state.station);
  };
  MV.rangeInfo = function () {
    const map = {
      today: { label: '今日', factor: 1, days: 1, text: '2026-12-30' },
      week: { label: '本周', factor: 6.4, days: 6.4, text: '2026-12-25 至 2026-12-30' },
      month: { label: '本月', factor: 27.5, days: 27.5, text: '2026-12-01 至 2026-12-30' }
    };
    return map[state.range] || map.today;
  };
  MV.stationOptions = function (includeAll) {
    let html = includeAll === false ? '' : '<option value="ALL">全线网（6 座站点）</option>';
    D.STATIONS.forEach((s) => {
      html += '<option value="' + s.id + '"' + (state.station === s.id ? ' selected' : '') + '>' + s.name + '</option>';
    });
    return html;
  };
  MV.rangeOptions = function () {
    return ['today', 'week', 'month']
      .map((k) => '<option value="' + k + '"' + (state.range === k ? ' selected' : '') + '>' + ({ today: '今日', week: '本周', month: '本月' }[k]) + '</option>')
      .join('');
  };

  /* ==================== 动作注册 ==================== */
  MV.actions = {};
  MV.changes = {};
  MV.inputs = {};
  MV.act = function (name, fn) {
    MV.actions[name] = fn;
  };
  MV.onChange = function (name, fn) {
    MV.changes[name] = fn;
  };
  MV.onInput = function (name, fn) {
    MV.inputs[name] = fn;
  };

  /* ==================== 顶部工具条动作 ==================== */
  function toggleAlarmPop(anchor) {
    const pop = document.getElementById('alarmPop');
    if (!pop.classList.contains('hidden')) {
      pop.classList.add('hidden');
      return;
    }
    const list = MV.alarms().filter((a) => a.status !== '已处置');
    let html = '<div class="pop-head"><strong>消息中心 · 待处理 ' + list.length + ' 条</strong><button type="button" data-actpop="all">全部报警 ' + MV.icon('arrow', 12) + '</button></div>';
    if (!list.length) {
      html += '<div class="empty">暂无待处理报警</div>';
    } else {
      list.slice(0, 6).forEach((a) => {
        html +=
          '<div class="pop-alarm" data-alarm="' + a.id + '"><i class="' + ({ '一级': 'lv1', '二级': 'lv2', '三级': 'lv3' }[a.level] || 'lv3') + '"></i>' +
          '<div><strong>' + a.station + ' · ' + a.metric + ' ' + a.value + '</strong><span>' + a.time + ' · ' + a.level + ' · ' + a.type + '</span></div></div>';
      });
    }
    pop.innerHTML = html;
    pop.classList.remove('hidden');
    pop.querySelector('[data-actpop="all"]').addEventListener('click', function () {
      pop.classList.add('hidden');
      MV.go('alarms');
    });
    MV.$$('.pop-alarm', pop).forEach(function (el) {
      el.addEventListener('click', function () {
        pop.classList.add('hidden');
        MV.go('alarms');
      });
    });
  }

  function handleTop(action, btn) {
    if (action === 'refresh') {
      btn.classList.remove('spin');
      void btn.offsetWidth;
      btn.classList.add('spin');
      MV.refresh();
      MV.toast('当前页面数据已刷新（模拟）', 'ok');
      setTimeout(() => btn.classList.remove('spin'), 800);
    } else if (action === 'export') {
      const r = MV.routes[state.route];
      if (r && r.exportData) {
        r.exportData();
      } else {
        MV.defaultExport();
      }
    } else if (action === 'bell') {
      toggleAlarmPop(btn);
    } else if (action === 'reports') {
      MV.openReports();
    } else if (action === 'refs') {
      MV.openRefs();
    } else if (action === 'admin') {
      if (MV.auth && MV.auth.isAdmin()) MV.go('admin');
      else MV.toast('系统管理为后台功能，仅管理员可访问', 'warn');
    }
  }

  MV.defaultExport = function () {
    const stations = MV.scopeStations();
    const rows = stations.map((s) => [s.id, s.name, s.type, s.pm25, s.co2, s.tvoc, s.co, s.power, s.todayEnergy, s.annual]);
    MV.exportCSV('综合管控总览_' + D.nowStr().replace(/[: ]/g, '-'), ['站点编号', '站点名称', '站型', 'PM2.5(μg/m³)', 'CO2(ppm)', 'TVOC(mg/m³)', 'CO(mg/m³)', '当前功率(kW)', '今日能耗(kWh)', '年能耗(万kWh)'], rows);
    MV.toast('已导出当前统计口径数据（CSV）', 'ok');
    D.addLog(null, '数据导出', '导出综合管控总览站点统计（' + stations.length + ' 条）');
  };

  /* ==================== 报告中心 ==================== */
  MV.openReports = function () {
    const reports = MV.reports();
    let body = '<div class="note">' + MV.icon('info', 16) + '<div><strong>报告中心</strong>：各模块生成的报告保存在本机浏览器，可随时下载 CSV 明细。报告内容均基于模拟数据，仅用于演示。</div></div>';
    if (!reports.length) {
      body += '<div class="panel mt"><div class="empty">暂无报告。可在空气质量分析、节能减排评价等模块点击「生成报告」后回到此处下载。</div></div>';
    } else {
      body += '<div class="panel mt"><div class="panel-body flush"><table class="tbl"><thead><tr><th>报告名称</th><th>来源模块</th><th>生成时间</th><th>生成人</th><th>操作</th></tr></thead><tbody>';
      reports.forEach((r) => {
        body +=
          '<tr><td class="strong">' + MV.esc(r.title) + '<div style="font-size:11px;color:#8aa3bd;margin-top:2px">' + MV.esc(r.summary || '') + '</div></td>' +
          '<td>' + MV.esc(r.module) + '</td><td class="num">' + MV.esc(r.time) + '</td><td>' + MV.esc(r.author || '—') + '</td>' +
          '<td><button class="btn btn-soft btn-sm" data-dl="' + r.id + '">下载 CSV</button></td></tr>';
      });
      body += '</tbody></table></div></div>';
    }
    MV.drawer({
      title: '报告中心',
      sub: '查看与下载已生成的分析报告',
      body: body,
      onMount(el) {
        MV.$$('[data-dl]', el).forEach(function (btn) {
          btn.addEventListener('click', function () {
            const r = reports.find((x) => x.id === btn.dataset.dl);
            if (!r) return;
            const blob = new Blob(['\uFEFF' + r.csv], { type: 'text/csv;charset=utf-8;' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = r.title.replace(/[\\/:*?"<>|]/g, '_') + '.csv';
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1500);
            MV.toast('报告已开始下载', 'ok');
          });
        });
      }
    });
  };

  /* ==================== 文献支撑 ==================== */
  MV.litCard = function (lit) {
    let links = '';
    lit.links.forEach((l) => {
      links += '<a class="lit-link" href="' + l.url + '" target="_blank" rel="noopener">' + MV.icon('external', 12) + MV.esc(l.label) + '</a>';
    });
    return (
      '<div class="lit-card">' +
      '<div class="lit-head"><div><div class="lit-title">' + MV.esc(lit.title) + '</div>' +
      '<div class="lit-meta">' + MV.esc(lit.authors) + ' · ' + MV.esc(lit.source) + '</div></div>' +
      '<span class="tag tag-info">' + MV.esc(lit.module) + '</span></div>' +
      '<div class="lit-params">' + lit.params.map((p) => '<span>' + MV.esc(p) + '</span>').join('') + '</div>' +
      '<div class="lit-usage">适用：' + MV.esc(lit.usage) + '</div>' +
      '<div class="lit-links">' + links + '</div></div>'
    );
  };
  MV.openRefs = function () {
    let body =
      '<div class="note">' + MV.icon('book', 16) + '<div><strong>文献支撑说明</strong>：以下文献与标准用于平台参数取值与功能设计。公开摘要披露数值不等于原始监测数据集可免费下载；文献结果受站型、气候、客流影响，不能直接作为所有地下车站的通用参数或实际节能成果。</div></div>';
    body += '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>参考文献与公开链接</h3><small>点击条目可跳转至 DOI / CNKI / 官方网站核验</small></div></div><div class="panel-body" style="display:flex;flex-direction:column;gap:10px">';
    D.LITERATURE.forEach((lit) => (body += MV.litCard(lit)));
    body += '</div></div>';
    body += '<div class="panel"><div class="panel-head"><div class="panel-title"><h3>界面组织参考平台</h3><small>吸收其仪表盘与设备监控思路，不直接照搬功能</small></div></div><div class="panel-body" style="display:flex;flex-direction:column;gap:10px">';
    D.REF_PLATFORMS.forEach((p) => {
      body +=
        '<div class="lit-card"><div class="lit-head"><div><div class="lit-title">' + p.name + '</div><div class="lit-meta">' + p.desc + '</div></div></div>' +
        '<div class="lit-links"><a class="lit-link" href="' + p.url + '" target="_blank" rel="noopener">' + MV.icon('external', 12) + p.url + '</a></div></div>';
    });
    body += '</div></div>';
    MV.drawer({ title: '文献支撑与参考平台', sub: '六类知识参数与文献出处对照 · 支撑平台功能设计', body: body });
  };

  /* 模块内文献依据行 */
  MV.litLine = function (ids, extra) {
    const items = D.LITERATURE.filter((l) => ids.indexOf(l.id) >= 0);
    let html = '<div class="note mt">' + MV.icon('book', 16) + '<div style="flex:1"><strong>文献与标准依据：</strong>';
    html += items.map((l) => l.authors + '（' + (l.source.match(/\d{4}/) || [''])[0] + '）').join('；');
    if (extra) html += '。' + extra;
    html += '</div><button class="chip-btn primary" type="button" data-top="refs" style="align-self:center">查看文献链接</button></div>';
    return html;
  };

  /* ==================== 个人中心 ==================== */
  MV.openProfile = function () {
    const u = MV.auth.current();
    if (!u) return;
    const roleText = u.role === 'admin' ? '管理员' : '普通用户';
    const body =
      '<div class="inline-fields" style="margin-bottom:12px"><div class="avatar ' + (u.role === 'admin' ? 'admin' : '') + '" style="width:46px;height:46px;font-size:16px">' + (u.realName || u.username).slice(0, 1) + '</div>' +
      '<div><div style="font-size:15px;font-weight:700;color:#0f2a47">' + MV.esc(u.realName || u.username) + '</div><div style="font-size:12px;color:#7f9cbb">' + MV.esc(u.username) + ' · ' + roleText + '</div></div></div>' +
      '<table class="tbl"><tbody>' +
      '<tr><td style="color:#7f9cbb">所属站点</td><td class="strong">' + MV.esc(u.station || '—') + '</td></tr>' +
      '<tr><td style="color:#7f9cbb">账号角色</td><td class="strong">' + roleText + '</td></tr>' +
      '<tr><td style="color:#7f9cbb">注册时间</td><td class="strong num">' + MV.esc(u.createdAt || '—') + '</td></tr>' +
      '<tr><td style="color:#7f9cbb">权限范围</td><td>' + (u.role === 'admin' ? '全部模块 + 数据导入 + 报警处置 + 系统管理' : '全部业务模块查看与模拟（不含数据导入、报警处置、系统管理）') + '</td></tr>' +
      '</tbody></table>' +
      '<div style="margin-top:16px;padding-top:14px;border-top:1px dashed #d9e8f8">' +
      '<div class="panel-title" style="margin-bottom:8px"><h3>修改密码</h3></div>' +
      '<div class="form-grid"><div class="field"><label>原密码</label><div class="input-wrap"><input type="password" id="pfOld" placeholder="请输入原密码"></div></div>' +
      '<div class="field"><label>新密码</label><div class="input-wrap"><input type="password" id="pfNew" placeholder="不少于 6 位"></div></div></div>' +
      '<button class="btn btn-soft btn-sm" id="pfChange" style="margin-top:10px">保存新密码</button></div>';
    MV.modal({
      title: '个人中心',
      sub: '账号信息与个人设置',
      body: body,
      footer: '<button class="btn btn-danger" data-pf="logout">' + MV.icon('logout', 15) + '退出登录</button><button class="btn btn-ghost" data-close>关闭</button>',
      onMount(el, close) {
        el.querySelector('#pfChange').addEventListener('click', function () {
          const oldP = el.querySelector('#pfOld').value;
          const newP = el.querySelector('#pfNew').value;
          if (oldP !== u.password) return MV.toast('原密码不正确', 'err');
          if (!newP || newP.length < 6) return MV.toast('新密码不少于 6 位', 'warn');
          const users = MV.users();
          const target = users.find((x) => x.username === u.username);
          if (target) target.password = newP;
          MV.saveUsers(users);
          u.password = newP;
          D.addLog(u.username, '修改密码', '用户修改登录密码');
          MV.toast('密码已更新', 'ok');
          el.querySelector('#pfOld').value = '';
          el.querySelector('#pfNew').value = '';
        });
        el.querySelector('[data-pf="logout"]').addEventListener('click', function () {
          close();
          MV.auth.logout();
        });
      }
    });
  };

  /* ==================== 导航与路由 ==================== */
  const EXTRA_ROUTES = {
    alarms: { code: '08', full: '报警与事件管理', sub: '实时报警 · 报警历史 · 处理记录 · 规则设置', img: 'dashboard-bg.jpg' },
    admin: { code: '09', full: '系统管理', sub: '用户与权限 · 站点设备档案 · 模型参数 · 操作日志 · 系统设置', img: 'vent-equipment.jpg' }
  };

  function renderNav() {
    const nav = document.getElementById('mainNav');
    let html = '';
    D.MODULES.forEach((m) => {
      html += '<button class="nav-item' + (state.route === m.key ? ' active' : '') + '" data-nav="' + m.key + '" type="button"><i>' + m.code + '</i>' + m.name + '</button>';
    });
    if (state.route === 'alarms') html += '<button class="nav-item extra active" data-nav="alarms" type="button"><i>08</i>报警管理</button>';
    if (state.route === 'admin') html += '<button class="nav-item extra active" data-nav="admin" type="button"><i>09</i>系统管理</button>';
    nav.innerHTML = html;
  }

  MV.setHero = function (info) {
    document.getElementById('heroCode').textContent = info.code;
    document.getElementById('heroTitle').textContent = info.full;
    document.getElementById('heroSub').textContent = info.sub;
    const bg = document.getElementById('heroBg');
    const url = 'url(assets/img/' + info.img + ')';
    if (bg.dataset.img !== info.img) {
      bg.dataset.img = info.img;
      bg.style.backgroundImage = url;
      bg.classList.remove('swap');
      void bg.offsetWidth;
      bg.classList.add('swap');
    }
  };

  MV.routes = {};

  MV.refresh = function () {
    const r = MV.routes[state.route];
    if (!r) {
      state.route = 'dashboard';
      return MV.refresh();
    }
    MV.charts.dispose();
    MV.actions = {};
    MV.changes = {};
    MV.inputs = {};
    const info = EXTRA_ROUTES[state.route] || D.MODULE_MAP[state.route];
    MV.setHero(info);
    renderNav();
    const tb = document.getElementById('toolbar');
    tb.innerHTML = r.toolbar ? r.toolbar() : '';
    tb.classList.toggle('hidden', !r.toolbar);
    const view = document.getElementById('view');
    view.innerHTML = '<div class="view-enter">' + r.render() + '</div>';
    state.lastUpdate = new Date().toTimeString().slice(0, 8);
    document.getElementById('heroUpdate').textContent = '数据更新 ' + state.lastUpdate;
    document.getElementById('heroRange').textContent = '统计口径：' + MV.rangeInfo().label;
    if (r.mount) r.mount(view);
    MV.countUp(view);
    MV.updateBadge();
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  MV.go = function (route) {
    if (route === 'admin' && !(MV.auth && MV.auth.isAdmin())) {
      MV.toast('系统管理为后台功能，仅管理员可访问', 'warn');
      return;
    }
    if (!MV.routes[route]) route = 'dashboard';
    if (state.route === route && location.hash === '#/' + route) {
      MV.refresh();
      return;
    }
    state.route = route;
    if (location.hash !== '#/' + route) location.hash = '#/' + route;
    /* 直接渲染，不依赖 hashchange 异步回调；hashchange 仅处理浏览器前进 / 后退 */
    MV.refresh();
  };

  MV.renderRoute = function () {
    const r = (location.hash || '').replace(/^#\//, '') || 'dashboard';
    if (r === 'admin' && !(MV.auth && MV.auth.isAdmin())) {
      state.route = 'dashboard';
      location.hash = '#/dashboard';
      return;
    }
    state.route = MV.routes[r] ? r : 'dashboard';
    MV.refresh();
  };

  /* ==================== 全局搜索 ==================== */
  function buildSearchIndex(q) {
    const out = { stations: [], devices: [], indicators: [], modules: [] };
    const kw = q.trim().toLowerCase();
    if (!kw) return out;
    D.STATIONS.forEach((s) => {
      if ((s.name + s.id + s.type).toLowerCase().indexOf(kw) >= 0) out.stations.push({ label: s.name, sub: s.type + ' · ' + s.id, act: () => { state.station = s.id; MV.go('dashboard'); } });
    });
    D.DEVICES.forEach((d) => {
      if ((d.id + d.name + d.stationName + d.tag).toLowerCase().indexOf(kw) >= 0) out.devices.push({ label: d.id + ' ' + d.name, sub: d.stationName + ' · ' + d.tag, act: () => { state.station = d.station; state.ventDevice = d.id; state.ventTab = 'devices'; MV.go('vent'); } });
    });
    [
      { k: 'pm25', label: 'PM₂.₅ 浓度', sub: '空气质量分析', route: 'air' },
      { k: 'co2', label: 'CO₂ 浓度', sub: '空气质量分析', route: 'air' },
      { k: 'tvoc', label: 'TVOC', sub: '空气质量分析', route: 'air' },
      { k: '客流', label: '客流密度与停留时间', sub: '客流暴露评估', route: 'exposure' },
      { k: '风量', label: '风量与运行错配', sub: '通风能效诊断', route: 'vent' },
      { k: '功率', label: '风机功率与频率', sub: '通风能效诊断', route: 'vent' },
      { k: '节电', label: '节电量与减碳量', sub: '节能减排评价', route: 'evaluate' },
      { k: '报警', label: '报警与事件管理', sub: '消息中心', route: 'alarms' }
    ].forEach((x) => {
      if ((x.label + x.k + x.sub).toLowerCase().indexOf(kw) >= 0) out.indicators.push({ label: x.label, sub: x.sub, act: () => MV.go(x.route) });
    });
    D.MODULES.forEach((m) => {
      if ((m.name + m.full + m.sub).toLowerCase().indexOf(kw) >= 0) out.modules.push({ label: m.full, sub: m.code + ' · 功能模块', act: () => MV.go(m.key) });
    });
    return out;
  }

  function renderSearchDrop(q) {
    const drop = document.getElementById('searchDrop');
    const idx = buildSearchIndex(q);
    const groups = [
      ['站点', idx.stations],
      ['设备', idx.devices],
      ['指标 / 事件', idx.indicators],
      ['功能模块', idx.modules]
    ].filter((g) => g[1].length);
    if (!q.trim()) {
      drop.innerHTML = '<div class="search-empty">输入站点、设备编号、指标或模块名称</div>';
      drop.classList.remove('hidden');
      return;
    }
    if (!groups.length) {
      drop.innerHTML = '<div class="search-empty">未找到与「' + MV.esc(q) + '」相关的结果</div>';
      drop.classList.remove('hidden');
      return;
    }
    let html = '';
    let flat = [];
    groups.forEach((g) => {
      html += '<div class="search-group">' + g[0] + '</div>';
      g[1].forEach((it) => {
        const idxNum = flat.length;
        flat.push(it);
        html += '<button type="button" class="search-item" data-sidx="' + idxNum + '"><span>' + MV.esc(it.label) + '</span><small>' + MV.esc(it.sub) + '</small></button>';
      });
    });
    drop.innerHTML = html;
    drop.classList.remove('hidden');
    MV.$$('.search-item', drop).forEach(function (el) {
      el.addEventListener('click', function () {
        const it = flat[Number(el.dataset.sidx)];
        drop.classList.add('hidden');
        document.getElementById('globalSearch').value = '';
        if (it && it.act) it.act();
      });
    });
  }

  /* ==================== 绑定全局事件 ==================== */
  document.addEventListener('click', function (e) {
    const navEl = e.target.closest('[data-nav]');
    if (navEl) {
      MV.go(navEl.dataset.nav);
      return;
    }
    const topEl = e.target.closest('[data-top]');
    if (topEl) {
      handleTop(topEl.dataset.top, topEl);
      return;
    }
    const actEl = e.target.closest('[data-act]');
    if (actEl) {
      if (actEl.disabled) return;
      const fn = MV.actions[actEl.dataset.act];
      if (fn) {
        e.preventDefault();
        fn(actEl.dataset, actEl, e);
      }
      return;
    }
    const pop = document.getElementById('alarmPop');
    if (pop && !pop.classList.contains('hidden') && !e.target.closest('#alarmPop')) {
      pop.classList.add('hidden');
    }
  });

  document.addEventListener('change', function (e) {
    const el = e.target.closest('[data-change]');
    if (el) {
      const fn = MV.changes[el.dataset.change];
      if (fn) fn(el.value, el, e);
    }
  });

  document.addEventListener('input', function (e) {
    const el = e.target.closest('[data-input]');
    if (el) {
      const fn = MV.inputs[el.dataset.input];
      if (fn) fn(el.value, el, e);
    }
    if (e.target.id === 'globalSearch') renderSearchDrop(e.target.value);
  });

  window.addEventListener('hashchange', function () {
    const r = (location.hash || '').replace(/^#\//, '') || 'dashboard';
    if (r !== state.route) MV.renderRoute();
  });

  /* 顶栏按钮初始绑定 */
  document.addEventListener('DOMContentLoaded', function () {
    const chip = document.getElementById('userChip');
    if (chip) chip.addEventListener('click', MV.openProfile);
    const brand = document.getElementById('brandHome');
    if (brand) brand.addEventListener('click', () => MV.go('dashboard'));
    const rangeSel = document.getElementById('rangeSelect');
    if (rangeSel) {
      rangeSel.addEventListener('change', function () {
        state.range = rangeSel.value;
        if (MV.auth && MV.auth.current()) {
          MV.refresh();
          MV.toast('统计口径已切换为「' + MV.rangeInfo().label + '」', 'ok');
        }
      });
    }
    const full = document.getElementById('heroFull');
    if (full) {
      full.addEventListener('click', function () {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
          MV.toast('已进入全屏展示，按 Esc 退出', 'ok');
        } else {
          document.exitFullscreen && document.exitFullscreen();
        }
      });
    }
    document.addEventListener('click', function (e) {
      const sd = document.getElementById('searchDrop');
      if (sd && !e.target.closest('.search-wrap')) sd.classList.add('hidden');
    });
  });
})();
