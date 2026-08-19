// ============================================================
// SIG-Hospital — Fábrica de gráficos (Chart.js) + Heatmap propio
// ============================================================
window.Charts = window.Charts || {};

const FONT_UI = "-apple-system, Segoe UI, Roboto, sans-serif";
const FONT_MONO = "SFMono-Regular, Consolas, Menlo, monospace";

// ---- Plugin: dibuja el porcentaje sobre cada segmento de pastel/dona ----
const PercentageLabelsPlugin = {
  id: "percentageLabels",
  afterDraw(chart) {
    if (chart.config.type !== "doughnut" && chart.config.type !== "pie") return;
    const { ctx } = chart;
    const meta = chart.getDatasetMeta(0);
    const data = chart.data.datasets[0].data;
    const total = data.reduce((a, b) => a + (b || 0), 0);
    if (!total) return;
    ctx.save();
    meta.data.forEach((arc, i) => {
      const value = data[i] || 0;
      if (!value) return;
      const pct = (value / total) * 100;
      if (pct < 4) return;
      const pos = arc.tooltipPosition();
      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "rgba(0,0,0,0.35)";
      ctx.shadowBlur = 3;
      ctx.fillText(`${pct.toFixed(0)}%`, pos.x, pos.y);
    });
    ctx.restore();
  },
};
Chart.register(PercentageLabelsPlugin);

const Charts = window.Charts;

Object.assign(Charts, {

  _instances: {},

  _destroy(id) {
    if (this._instances[id]) { this._instances[id].destroy(); delete this._instances[id]; }
  },

  getInstance(id) { return this._instances[id]; },

  baseOptions(extra = {}) {
    return Object.assign({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false, labels: { font: { family: FONT_UI, size: 11.5 } } },
        tooltip: {
          backgroundColor: "#0b1220",
          padding: 10,
          titleFont: { family: FONT_UI, size: 12, weight: "600" },
          bodyFont: { family: FONT_MONO, size: 12 },
          cornerRadius: 8,
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { font: { family: FONT_UI, size: 11 }, color: PALETTE.text } },
        y: { grid: { color: PALETTE.grid }, ticks: { font: { family: FONT_MONO, size: 11 }, color: PALETTE.text } },
      },
    }, extra);
  },

  axisTitle(text) {
    return { display: true, text, font: { family: FONT_UI, size: 11, weight: "600" }, color: PALETTE.text, padding: { top: 6, bottom: 0 } };
  },

  bar(canvasId, labels, data, opts = {}) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId).getContext("2d");
    this._instances[canvasId] = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [{
          label: opts.label || "",
          data,
          backgroundColor: opts.horizontal ? CHART_COLOR_SEQUENCE : PALETTE.teal,
          borderRadius: 6,
          barThickness: opts.thickness || 18,
        }],
      },
      options: this.baseOptions({
        indexAxis: opts.horizontal ? "y" : "x",
        scales: {
          x: {
            grid: { display: !opts.horizontal, color: PALETTE.grid },
            ticks: { font: { family: opts.horizontal ? FONT_MONO : FONT_UI, size: 11 } },
            title: opts.xTitle ? this.axisTitle(opts.xTitle) : undefined,
          },
          y: {
            grid: { display: opts.horizontal, color: PALETTE.grid },
            ticks: { font: { family: opts.horizontal ? FONT_UI : FONT_MONO, size: 11 } },
            title: opts.yTitle ? this.axisTitle(opts.yTitle) : undefined,
          },
        },
      }),
    });
  },

  line(canvasId, labels, data, opts = {}) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId).getContext("2d");
    const gradient = ctx.createLinearGradient(0, 0, 0, 260);
    const base = opts.color || PALETTE.teal;
    gradient.addColorStop(0, this._withAlpha(base, 0.28));
    gradient.addColorStop(1, this._withAlpha(base, 0.02));
    this._instances[canvasId] = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [{
          label: opts.label || "",
          data,
          borderColor: base,
          backgroundColor: gradient,
          fill: true,
          tension: 0.35,
          pointRadius: opts.pointRadius ?? 3,
          pointBackgroundColor: base,
        }],
      },
      options: this.baseOptions({
        scales: {
          x: { grid: { display: false }, ticks: { font: { family: FONT_UI, size: 10.5 }, maxRotation: 0, autoSkip: true }, title: opts.xTitle ? this.axisTitle(opts.xTitle) : undefined },
          y: { grid: { color: PALETTE.grid }, ticks: { font: { family: FONT_MONO, size: 11 } }, title: opts.yTitle ? this.axisTitle(opts.yTitle) : undefined },
        },
      }),
    });
  },

  _withAlpha(hex, alpha) {
    const h = hex.replace("#", "");
    const r = parseInt(h.substring(0, 2), 16), g = parseInt(h.substring(2, 4), 16), b = parseInt(h.substring(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  },

  doughnut(canvasId, labels, data, opts = {}) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId).getContext("2d");
    this._instances[canvasId] = new Chart(ctx, {
      type: opts.pie ? "pie" : "doughnut",
      data: {
        labels,
        datasets: [{ data, backgroundColor: CHART_COLOR_SEQUENCE, borderWidth: 3, borderColor: "#fff" }],
      },
      options: this.baseOptions({
        cutout: opts.pie ? 0 : "68%",
        scales: {},
        plugins: {
          legend: {
            display: true, position: "bottom",
            labels: {
              font: { family: FONT_UI, size: 11 }, boxWidth: 9, padding: 12,
              generateLabels: (chart) => {
                const ds = chart.data.datasets[0];
                const total = ds.data.reduce((a, b) => a + (b || 0), 0);
                return chart.data.labels.map((label, i) => {
                  const value = ds.data[i] || 0;
                  const pct = total ? ((value / total) * 100).toFixed(0) : 0;
                  return {
                    text: `${label} — ${pct}%`,
                    fillStyle: ds.backgroundColor[i],
                    strokeStyle: "#fff",
                    index: i,
                  };
                });
              },
            },
          },
          tooltip: {
            backgroundColor: "#0b1220", padding: 10, cornerRadius: 8,
            titleFont: { family: FONT_UI, size: 12, weight: "600" },
            bodyFont: { family: FONT_MONO, size: 12 },
            callbacks: {
              label: (item) => {
                const ds = item.dataset;
                const total = ds.data.reduce((a, b) => a + (b || 0), 0);
                const pct = total ? ((item.raw / total) * 100).toFixed(1) : 0;
                return ` ${item.label}: ${item.raw} (${pct}%)`;
              },
            },
          },
        },
      }),
    });
  },

  scatter(canvasId, points, opts = {}) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId).getContext("2d");
    this._instances[canvasId] = new Chart(ctx, {
      type: "scatter",
      data: {
        datasets: [{
          label: opts.label || "",
          data: points,
          backgroundColor: this._withAlpha(opts.color || PALETTE.violet, 0.65),
          borderColor: opts.color || PALETTE.violet,
          borderWidth: 1,
          pointRadius: opts.pointRadius || 5,
          pointHoverRadius: 7,
        }],
      },
      options: this.baseOptions({
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#0b1220", padding: 10, cornerRadius: 8,
            titleFont: { family: FONT_UI, size: 12, weight: "600" },
            bodyFont: { family: FONT_MONO, size: 11.5 },
            callbacks: {
              label: (item) => opts.tooltipLabel ? opts.tooltipLabel(item.raw) : `(${item.raw.x}, ${item.raw.y})`,
            },
          },
        },
        scales: {
          x: { grid: { color: PALETTE.grid }, ticks: { font: { family: FONT_MONO, size: 11 } }, title: opts.xTitle ? this.axisTitle(opts.xTitle) : undefined },
          y: { grid: { color: PALETTE.grid }, ticks: { font: { family: FONT_MONO, size: 11 } }, title: opts.yTitle ? this.axisTitle(opts.yTitle) : undefined },
        },
      }),
    });
  },

  comboBarLine(canvasId, labels, barData, lineData, opts = {}) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId).getContext("2d");
    this._instances[canvasId] = new Chart(ctx, {
      data: {
        labels,
        datasets: [
          {
            type: "bar",
            label: opts.barLabel || "Barras",
            data: barData,
            backgroundColor: PALETTE.teal,
            borderRadius: 5,
            yAxisID: "yLeft",
            order: 2,
          },
          {
            type: "line",
            label: opts.lineLabel || "Línea",
            data: lineData,
            borderColor: PALETTE.amber,
            backgroundColor: PALETTE.amber,
            pointBackgroundColor: PALETTE.amber,
            tension: 0.35,
            yAxisID: "yRight",
            order: 1,
          },
        ],
      },
      options: this.baseOptions({
        plugins: {
          legend: { display: true, position: "bottom", labels: { font: { family: FONT_UI, size: 11 }, boxWidth: 9 } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: { family: FONT_UI, size: 10.5 } }, title: opts.xTitle ? this.axisTitle(opts.xTitle) : undefined },
          yLeft: {
            position: "left", grid: { color: PALETTE.grid },
            ticks: { font: { family: FONT_MONO, size: 11 }, color: PALETTE.teal },
            title: opts.yLeftTitle ? this.axisTitle(opts.yLeftTitle) : undefined,
          },
          yRight: {
            position: "right", grid: { display: false },
            ticks: { font: { family: FONT_MONO, size: 11 }, color: PALETTE.amber },
            title: opts.yRightTitle ? this.axisTitle(opts.yRightTitle) : undefined,
          },
        },
      }),
    });
  },

  stackedBar(canvasId, labels, datasets, opts = {}) {
    this._destroy(canvasId);
    const ctx = document.getElementById(canvasId).getContext("2d");
    this._instances[canvasId] = new Chart(ctx, {
      type: "bar",
      data: { labels, datasets },
      options: this.baseOptions({
        plugins: { legend: { display: true, position: "bottom", labels: { font: { family: FONT_UI, size: 11 }, boxWidth: 9 } } },
        scales: {
          x: { stacked: true, grid: { display: false }, ticks: { font: { family: FONT_UI, size: 11 } }, title: opts.xTitle ? this.axisTitle(opts.xTitle) : undefined },
          y: { stacked: true, grid: { color: PALETTE.grid }, ticks: { font: { family: FONT_MONO, size: 11 } }, title: opts.yTitle ? this.axisTitle(opts.yTitle) : undefined },
        },
      }),
    });
  },

  heatmapHTML(dias, bloques, matriz) {
    const max = Math.max(1, ...matriz.flat());
    const colorFor = (v) => {
      if (!v) return "transparent";
      const t = v / max;
      const stops = [
        [227, 247, 244], [14, 169, 154], [11, 90, 81],
      ];
      const seg = t < 0.5 ? [stops[0], stops[1], t * 2] : [stops[1], stops[2], (t - 0.5) * 2];
      const [c1, c2, f] = seg;
      const r = Math.round(c1[0] + (c2[0] - c1[0]) * f);
      const g = Math.round(c1[1] + (c2[1] - c1[1]) * f);
      const b = Math.round(c1[2] + (c2[2] - c1[2]) * f);
      return `rgb(${r},${g},${b})`;
    };
    const textColor = (v) => (v / max > 0.42 ? "#fff" : "#0b5a51");

    let html = `<div class="heatmap-wrap"><div class="heatmap-grid" style="grid-template-columns: 74px repeat(${bloques.length}, 1fr);">`;
    html += `<div></div>`;
    bloques.forEach(b => html += `<div class="heatmap-col-label">${b}h</div>`);
    dias.forEach((dia, i) => {
      html += `<div class="heatmap-row-label">${dia}</div>`;
      bloques.forEach((_, j) => {
        const v = matriz[i][j];
        html += `<div class="heatmap-cell ${v ? "" : "empty"}" style="background:${colorFor(v)}; color:${v ? textColor(v) : "inherit"}" title="${dia}, bloque ${bloques[j]}h: ${v} citas">${v || "·"}</div>`;
      });
    });
    html += `</div>`;
    html += `<div class="heatmap-legend"><span>Menos citas</span><span class="grad"></span><span>Más citas (máx. ${max})</span></div>`;
    html += `</div>`;
    return html;
  },
});

// Asegurar que Charts esté disponible globalmente
window.Charts = Charts;

console.log('✅ Charts.js cargado y disponible globalmente');