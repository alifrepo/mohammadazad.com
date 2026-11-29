// Stub so the ECharts world-map data file can hand over its geometry without loading ECharts itself.
window.__worldMap = null;
window.echarts = { registerMap: function (name, data) { if (name === 'world') window.__worldMap = data; } };
