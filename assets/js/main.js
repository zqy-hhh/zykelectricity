/* ============================================================
 * 启动入口：状态同步与路由守卫
 * ============================================================ */
(function () {
  'use strict';
  const MV = window.MV;
  const D = MV.data;

  function boot() {
    const s = MV.settings();
    D.state.riskWeights = Object.assign({}, s.weights);
    D.state.eval = Object.assign({ base: 'fixed', opt: 'current', factor: s.factor }, D.state.eval || {});
    if (!D.state.eval.opt) D.state.eval.opt = 'current';
    D.state.eval.factor = s.factor;

    /* 已登录且地址带路由时按路由进入 */
    const cur = MV.auth && MV.auth.current();
    const hashRoute = (location.hash || '').replace(/^#\//, '');
    if (cur && hashRoute && MV.routes[hashRoute] && D.state.route !== hashRoute) {
      MV.renderRoute();
    }

    /* 页面回到前台时更新数据时间提示（不改变数据值） */
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && MV.auth.current()) {
        const el = document.getElementById('heroUpdate');
        if (el && D.state.lastUpdate) el.textContent = '数据更新 ' + D.state.lastUpdate;
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
