window.__worldMap = null;

window.echarts = {
  registerMap: function(name, data) {
    if (name === "world") window.__worldMap = data;
  }
};