/* ============================================================
 * 登录 / 注册 / 会话与角色
 * ============================================================ */
(function () {
  'use strict';
  const MV = window.MV;
  const D = MV.data;

  function session() {
    return D.store.get('session', null);
  }
  MV.auth = {
    current() {
      const s = session();
      if (!s) return null;
      const u = MV.users().find((x) => x.username === s.username);
      if (!u || u.status !== '启用') return null;
      u.__session = true;
      return u;
    },
    isAdmin() {
      const u = MV.auth.current();
      return !!u && u.role === 'admin';
    },
    login(username, password) {
      const u = MV.users().find((x) => x.username === username);
      if (!u) return { ok: false, msg: '用户名不存在，请先注册账号' };
      if (u.status !== '启用') return { ok: false, msg: '该账号已被管理员停用，请联系管理员' };
      if (u.password !== password) return { ok: false, msg: '密码不正确，请重新输入' };
      D.store.set('session', { username: u.username, at: Date.now() });
      D.addLog(u.username, '登录', '用户登录平台（' + (u.role === 'admin' ? '管理员' : '普通用户') + '）');
      return { ok: true, user: u };
    },
    logout() {
      const u = MV.auth.current();
      if (u) D.addLog(u.username, '退出登录', '用户退出平台');
      D.store.set('session', null);
      leaveApp();
    },
    enter(user) {
      enterApp(user);
    }
  };

  /* ==================== 视图切换 ==================== */
  function enterApp(user) {
    const authView = document.getElementById('authView');
    const appView = document.getElementById('appView');
    authView.classList.add('hidden');
    appView.classList.remove('hidden');
    document.body.style.overflow = '';

    /* 顶栏用户信息 */
    const avatar = document.getElementById('userAvatar');
    avatar.textContent = (user.realName || user.username).slice(0, 1).toUpperCase();
    avatar.classList.toggle('admin', user.role === 'admin');
    document.getElementById('userName').textContent = user.realName || user.username;
    document.getElementById('userRole').textContent = user.role === 'admin' ? '管理员 · 全部权限' : '普通用户 · 查看与模拟';
    document.getElementById('btnAdmin').title = user.role === 'admin' ? '系统管理（管理员）' : '系统管理（仅管理员可访问）';

    /* 同步设置到运行状态 */
    const s = MV.settings();
    D.state.riskWeights = Object.assign({}, s.weights);
    D.state.eval.factor = s.factor;
    D.state.alarmTab = D.state.alarmTab || 'realtime';
    D.state.adminTab = D.state.adminTab || 'users';

    const rangeSel = document.getElementById('rangeSelect');
    if (rangeSel) rangeSel.value = D.state.range;

    MV.go('dashboard');
    MV.updateBadge();
  }

  function leaveApp() {
    MV.charts.dispose();
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
    document.getElementById('modalRoot').innerHTML = '';
    document.getElementById('drawerRoot').innerHTML = '';
    document.getElementById('appView').classList.add('hidden');
    document.getElementById('authView').classList.remove('hidden');
    if (location.hash) {
      try {
        history.replaceState(null, '', location.pathname + location.search);
      } catch (e) {
        location.hash = '';
      }
    }
    const gp = document.getElementById('loginPass');
    if (gp) gp.value = '';
    setMsg('loginMsg', '', false);
    setMsg('regMsg', '', false);
  }

  /* ==================== 提示 ==================== */
  function setMsg(id, text, ok) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('ok', !!ok);
  }
  function shake(id) {
    const form = document.getElementById(id);
    if (!form) return;
    form.classList.remove('shake');
    void form.offsetWidth;
    form.classList.add('shake');
  }

  /* ==================== 标签切换 ==================== */
  function switchTab(tab) {
    const loginForm = document.getElementById('loginForm');
    const regForm = document.getElementById('registerForm');
    const ink = document.getElementById('authInk');
    MV.$$('.auth-tab').forEach((b) => b.classList.toggle('active', b.dataset.authtab === tab));
    const isLogin = tab === 'login';
    loginForm.classList.toggle('hidden', !isLogin);
    regForm.classList.toggle('hidden', isLogin);
    ink.classList.toggle('right', !isLogin);
    if (isLogin) setMsg('loginMsg', '', false);
    else {
      setMsg('regMsg', '', false);
      const code = MV.settings().adminCode || 'VENT-ADMIN-2026';
      const hint = document.querySelector('#adminCodeField .field-hint');
      if (hint) hint.innerHTML = '演示环境邀请码：<b>' + code + '</b>';
    }
  }

  function roleChanged() {
    const checked = document.querySelector('input[name="regRole"]:checked');
    const role = checked ? checked.value : 'user';
    document.getElementById('adminCodeField').classList.toggle('hidden', role !== 'admin');
    MV.$$('.role-option').forEach(function (label) {
      const input = label.querySelector('input');
      label.classList.toggle('active', input.checked);
    });
  }

  /* ==================== 初始化 ==================== */
  function init() {
    const authView = document.getElementById('authView');
    if (!authView) return;

    /* 品牌 SVG */
    const logo = MV.icon('fan', 27);
    const a = document.getElementById('authLogo');
    const b = document.getElementById('appLogo');
    if (a) a.innerHTML = logo;
    if (b) b.innerHTML = logo;

    /* 记住用户名 */
    const remembered = D.store.get('remember', '');
    if (remembered) {
      document.getElementById('loginUser').value = remembered;
      document.getElementById('rememberMe').checked = true;
    }

    /* 标签 */
    MV.$$('[data-authtab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.dataset.authtab);
      });
    });

    /* 角色选择 */
    MV.$$('input[name="regRole"]').forEach(function (input) {
      input.addEventListener('change', roleChanged);
    });
    roleChanged();

    /* 密码显示切换 */
    const eye = document.getElementById('toggleLoginPass');
    if (eye) {
      eye.addEventListener('click', function () {
        const input = document.getElementById('loginPass');
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        eye.textContent = show ? '隐藏' : '显示';
      });
    }

    /* 演示账号填充 */
    MV.$$('.demo-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const isAdmin = btn.dataset.demo === 'admin';
        document.getElementById('loginUser').value = isAdmin ? 'admin' : 'user';
        document.getElementById('loginPass').value = isAdmin ? 'Admin@2026' : 'User@2026';
        document.getElementById('loginPass').type = 'password';
        if (eye) eye.textContent = '显示';
        setMsg('loginMsg', '', false);
        document.getElementById('loginForm').classList.remove('shake');
      });
    });

    /* 登录提交 */
    document.getElementById('loginForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const username = document.getElementById('loginUser').value.trim();
      const password = document.getElementById('loginPass').value;
      if (!username) return fail('loginForm', 'loginMsg', '请输入用户名');
      if (!password) return fail('loginForm', 'loginMsg', '请输入密码');
      const res = MV.auth.login(username, password);
      if (!res.ok) return fail('loginForm', 'loginMsg', res.msg);
      const remember = document.getElementById('rememberMe').checked;
      D.store.set('remember', remember ? username : '');
      setMsg('loginMsg', '', false);
      MV.toast('欢迎回来，' + (res.user.realName || res.user.username) + '（' + (res.user.role === 'admin' ? '管理员' : '普通用户') + '）', 'ok');
      enterApp(res.user);
    });

    /* 注册提交 */
    document.getElementById('registerForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const username = document.getElementById('regUser').value.trim();
      const realName = document.getElementById('regName').value.trim();
      const station = document.getElementById('regStation').value;
      const pass = document.getElementById('regPass').value;
      const pass2 = document.getElementById('regPass2').value;
      const role = (document.querySelector('input[name="regRole"]:checked') || {}).value || 'user';
      const code = document.getElementById('regAdminCode').value.trim();

      if (!/^[A-Za-z0-9_]{4,16}$/.test(username)) return fail('registerForm', 'regMsg', '用户名需为 4—16 位字母、数字或下划线');
      if (pass.length < 6) return fail('registerForm', 'regMsg', '密码长度不少于 6 位');
      if (pass !== pass2) return fail('registerForm', 'regMsg', '两次输入的密码不一致');
      const users = MV.users();
      if (users.some((u) => u.username === username)) return fail('registerForm', 'regMsg', '该用户名已被注册，请更换');
      const settings = MV.settings();
      if (role === 'admin' && code !== settings.adminCode) return fail('registerForm', 'regMsg', '管理员邀请码不正确，请核对后重试');
      if (role === 'admin' && !users.some((u) => u.role === 'admin')) return fail('registerForm', 'regMsg', '系统需保留管理员账号');

      const user = {
        username, password: pass, role, realName: realName || username, station,
        createdAt: D.nowStr(), status: '启用'
      };
      users.push(user);
      MV.saveUsers(users);
      D.addLog(username, '注册账号', '新用户注册（' + (role === 'admin' ? '管理员' : '普通用户') + '，' + station + '）');
      D.store.set('session', { username, at: Date.now() });
      setMsg('regMsg', '注册成功，正在进入平台…', true);
      MV.toast('注册成功：' + username + '（' + (role === 'admin' ? '管理员' : '普通用户') + '）', 'ok');
      enterApp(user);
    });

    function fail(formId, msgId, msg) {
      setMsg(msgId, msg, false);
      shake(formId);
    }

    /* 会话恢复 */
    const cur = MV.auth.current();
    if (cur) enterApp(cur);

    window.addEventListener('hashchange', function () {
      if (!MV.auth.current()) return;
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
