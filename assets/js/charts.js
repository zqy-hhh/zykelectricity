/* ============================================================
 * 地下站点智慧通风节能管控平台 · 图表层（ECharts 封装）
 * 仅使用四类图形：柱状图、折线图、雷达图、平滑曲线（面积）
 * ============================================================ */
(function () {
  'use strict';
  const MV = (window.MV = window.MV || {});
  const PALETTE = ['#2f9bff', '#38c6f4', '#1f6fe0', '#7cc4ff', '#0e4f9e', '#8fe3ff'];

  const axis = {
    axisLine: { lineStyle: { color: '#c9dcf2' } },
    axisTick: { show: false },
    axisLabel: { color: '#6a88a6', fontSize: 11 },
    splitLine: { lineStyle: { color: '#e8f1fb', type: 'dashed' } }
  };

  function base(option) {
    const tip = {
      trigger: 'axis',
      backgroundColor: 'rgba(255,255,255,.97)',
      borderColor: '#cfe2f7',
      borderWidth: 1,
      padding: [8, 12],
      textStyle: { color: '#12304f', fontSize: 12 },
      extraCssText: 'box-shadow:0 8px 24px rgba(22,80,150,.14);border-radius:8px;'
    };
    return Object.assign(
      {
        color: PALETTE,
        textStyle: { fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif' },
        tooltip: tip,
        legend: { top: 0, right: 4, icon: 'roundRect', itemWidth: 10, itemHeight: 6, itemGap: 14, textStyle: { color: '#4d6b88', fontSize: 11 } },
        grid: { left: 10, right: 16, top: 40, bottom: 6, containLabel: true },
        animationDuration: 700
      },
      option
    );
  }

  function line(opt) {
    const cats = opt.x;
    return base({
      tooltip: Object.assign({}, base({}).tooltip, { valueFormatter: opt.unit ? (v) => v + ' ' + opt.unit : undefined }),
      legend: opt.legend === false ? { show: false } : undefined,
      xAxis: Object.assign({ type: 'category', data: cats, boundaryGap: false }, axis, { splitLine: { show: false } }),
      yAxis: Object.assign({ type: 'value', name: opt.yName || '', nameTextStyle: { color: '#8aa3bd', fontSize: 11 } }, axis),
      series: opt.series.map((s) => ({
        name: s.name,
        type: 'line',
        data: s.data,
        smooth: s.smooth !== false,
        symbol: 'circle',
        symbolSize: 5,
        showSymbol: false,
        lineStyle: { width: s.width || 2.4, color: s.color },
        itemStyle: { color: s.color || PALETTE[0] },
        areaStyle: s.area
          ? {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: (s.color || PALETTE[0]) + '44' },
                { offset: 1, color: (s.color || PALETTE[0]) + '04' }
              ])
            }
          : undefined
      }))
    });
  }

  function bar(opt) {
    const horizontal = !!opt.horizontal;
    const catAxis = Object.assign({ type: 'category', data: opt.x, axisLabel: { color: '#587693', fontSize: 11, interval: 0, rotate: opt.rotate || 0 } }, axis, { splitLine: { show: false } });
    const valAxis = Object.assign({ type: 'value', name: opt.yName || '', nameTextStyle: { color: '#8aa3bd', fontSize: 11 } }, axis);
    return base({
      legend: opt.legend === false ? { show: false } : undefined,
      grid: { left: 10, right: opt.horizontal && opt.valueLabel !== false ? 46 : 16, top: 40, bottom: 6, containLabel: true },
      xAxis: horizontal ? valAxis : catAxis,
      yAxis: horizontal ? catAxis : valAxis,
      series: opt.series.map((s) => ({
        name: s.name,
        type: 'bar',
        data: s.data,
        barMaxWidth: opt.barMaxWidth || 22,
        barGap: '18%',
        itemStyle: {
          borderRadius: horizontal ? [0, 5, 5, 0] : [5, 5, 0, 0],
          color: s.color || (s.gradient === false
            ? PALETTE[0]
            : new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: s.color || '#38b6ff' },
                { offset: 1, color: s.colorEnd || '#1f6fe0' }
              ]))
        },
        label: opt.label ? { show: true, position: horizontal ? 'right' : 'top', color: '#3c5f82', fontSize: 11, formatter: opt.label } : undefined
      }))
    });
  }

  function radar(opt) {
    return base({
      tooltip: { trigger: 'item', backgroundColor: 'rgba(255,255,255,.97)', borderColor: '#cfe2f7', textStyle: { color: '#12304f', fontSize: 12 } },
      legend: opt.legend === false ? { show: false } : { bottom: 0, icon: 'roundRect', itemWidth: 10, itemHeight: 6, textStyle: { color: '#4d6b88', fontSize: 11 } },
      radar: {
        indicator: opt.indicators,
        radius: opt.radius || '62%',
        center: ['50%', '48%'],
        splitNumber: 4,
        axisName: { color: '#4d6b88', fontSize: 11 },
        splitLine: { lineStyle: { color: '#dbe9f8' } },
        splitArea: { areaStyle: { color: ['rgba(240,248,255,.55)', 'rgba(255,255,255,.2)'] } },
        axisLine: { lineStyle: { color: '#dbe9f8' } }
      },
      series: [
        {
          type: 'radar',
          symbolSize: 4,
          data: opt.series.map((s, i) => ({
            name: s.name,
            value: s.values,
            lineStyle: { width: 2, color: s.color || PALETTE[i % PALETTE.length] },
            itemStyle: { color: s.color || PALETTE[i % PALETTE.length] },
            areaStyle: { color: (s.color || PALETTE[i % PALETTE.length]) + '2e' }
          }))
        }
      ]
    });
  }

  const charts = {
    instances: {},
    render(id, option) {
      const el = document.getElementById(id);
      if (!el || !window.echarts) return null;
      let inst = echarts.getInstanceByDom(el);
      if (!inst) inst = echarts.init(el);
      inst.setOption(option, true);
      charts.instances[id] = inst;
      return inst;
    },
    dispose() {
      Object.keys(charts.instances).forEach((id) => {
        try {
          charts.instances[id].dispose();
        } catch (e) {
          /* ignore */
        }
      });
      charts.instances = {};
    },
    resize() {
      Object.keys(charts.instances).forEach((id) => {
        try {
          charts.instances[id].resize();
        } catch (e) {
          /* ignore */
        }
      });
    },
    line, bar, radar, PALETTE
  };

  let timer = null;
  window.addEventListener('resize', function () {
    clearTimeout(timer);
    timer = setTimeout(() => charts.resize(), 160);
  });

  MV.charts = charts;
})();
