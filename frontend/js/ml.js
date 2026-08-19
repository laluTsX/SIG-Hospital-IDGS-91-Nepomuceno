// ============================================================
// SIG-Hospital — Extracción de conocimiento: Unidad III y IV
// ============================================================
const ML = {
  init() {
    document.querySelectorAll(".tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
        document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(btn.dataset.tab).classList.add("active");
      });
    });
    document.getElementById("btn-run-regresion").addEventListener("click", () => this.ejecutarRegresion());
    document.getElementById("btn-run-clasificacion").addEventListener("click", () => this.ejecutarClasificacion());
    document.getElementById("btn-run-clustering").addEventListener("click", () => this.ejecutarClustering());
  },

  async ejecutarRegresion() {
    const el = document.getElementById("regresion-resultado");
    const algoritmo = document.getElementById("select-regresion").value;
    el.innerHTML = UI.loaderHTML();
    try {
      const r = await Api.post("/api/ml/regresion_costo", { algoritmo });
      if (r.error) { el.innerHTML = UI.emptyStateHTML(r.error); return; }
      el.innerHTML = `
        <div class="metric-strip">
          <div class="metric-box"><div class="v">${r.r2.toFixed(3)}</div><div class="l">R² (bondad de ajuste)</div></div>
          <div class="metric-box"><div class="v">${UI.money(r.mae)}</div><div class="l">Error absoluto medio</div></div>
          <div class="metric-box"><div class="v">${UI.money(r.rmse)}</div><div class="l">RMSE</div></div>
          <div class="metric-box"><div class="v">${r.n_muestras_entrenamiento}/${r.n_muestras_prueba}</div><div class="l">Train / Test</div></div>
        </div>
        <p style="font-size:12.5px; color:var(--text-muted); margin:10px 2px 4px;">
          Modelo: <strong>${r.modelo}</strong> · Variables predictoras: ${r.features.join(", ")}.
          ${r.modelo.includes("Lineal") ? "Los coeficientes indican cuánto cambia el costo estimado por cada unidad de la variable correspondiente." : "Los valores muestran la importancia relativa de cada variable en el bosque aleatorio."}
        </p>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Variable</th><th>${r.modelo.includes("Lineal") ? "Coeficiente" : "Importancia"}</th></tr></thead>
            <tbody>
              ${r.features.map((f, i) => `<tr><td>${f}</td><td class="mono">${r.coeficientes_o_importancias[i].toFixed(3)}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>`;
    } catch (e) {
      el.innerHTML = UI.emptyStateHTML(e.message || "No se pudo ejecutar el modelo");
    }
  },

  async ejecutarClasificacion() {
    const el = document.getElementById("clasificacion-resultado");
    const algoritmo = document.getElementById("select-clasificacion").value;
    el.innerHTML = UI.loaderHTML();
    try {
      const r = await Api.post("/api/ml/clasificacion_gravedad", { algoritmo });
      if (r.error) { el.innerHTML = UI.emptyStateHTML(r.error); return; }
      const cm = r.matriz_confusion;
      el.innerHTML = `
        <div class="metric-strip">
          <div class="metric-box"><div class="v">${(r.accuracy * 100).toFixed(1)}%</div><div class="l">Exactitud (accuracy)</div></div>
          <div class="metric-box"><div class="v">${(r.precision * 100).toFixed(1)}%</div><div class="l">Precisión</div></div>
          <div class="metric-box"><div class="v">${(r.recall * 100).toFixed(1)}%</div><div class="l">Sensibilidad (recall)</div></div>
          <div class="metric-box"><div class="v">${(r.f1_score * 100).toFixed(1)}%</div><div class="l">F1-score</div></div>
        </div>
        <p style="font-size:12.5px; color:var(--text-muted); margin:10px 2px 4px;">
          Algoritmo: <strong>${r.algoritmo.replace("_"," ")}</strong> sobre ${r.n_muestras} diagnósticos históricos. Clases: ${r.clases.join(", ")}.
        </p>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Matriz de confusión</th>${r.clases.map(c => `<th>${c} (pred.)</th>`).join("")}</tr></thead>
            <tbody>
              ${cm.map((fila, i) => `<tr><td class="cell-strong">${r.clases[i]} (real)</td>${fila.map(v => `<td class="mono">${v}</td>`).join("")}</tr>`).join("")}
            </tbody>
          </table>
        </div>`;
    } catch (e) {
      el.innerHTML = UI.emptyStateHTML(e.message || "No se pudo ejecutar el modelo");
    }
  },

  async ejecutarClustering() {
    const el = document.getElementById("clustering-resultado");
    el.innerHTML = UI.loaderHTML("Calculando K-Means, codo, silueta y PCA...");
    try {
      const r = await Api.post("/api/ml/segmentacion_pacientes", {});
      if (r.error) { el.innerHTML = UI.emptyStateHTML(r.error); return; }
      const filas = r.cluster_stats.map(s => `
        <tr>
          <td><span class="cell-strong">Cluster ${s.cluster}</span></td>
          <td>${r.cluster_labels[s.cluster] || "—"}</td>
          <td class="mono">${r.cluster_distribution[s.cluster] ?? 0}</td>
          <td class="mono">${s.edad}</td>
          <td class="mono">${s.num_citas}</td>
          <td class="mono">${UI.money(s.gasto_total)}</td>
        </tr>`).join("");
      el.innerHTML = `
        <div class="metric-strip">
          <div class="metric-box"><div class="v">${r.best_k}</div><div class="l">k óptimo (silueta)</div></div>
          <div class="metric-box"><div class="v">${r.n_muestras}</div><div class="l">Pacientes analizados</div></div>
          <div class="metric-box"><div class="v">${(r.pca_variance_ratio[0]*100).toFixed(1)}%</div><div class="l">Varianza PC1</div></div>
          <div class="metric-box"><div class="v">${(r.pca_variance_ratio[1]*100).toFixed(1)}%</div><div class="l">Varianza PC2</div></div>
        </div>
        <div class="table-wrap" style="margin-bottom:16px;">
          <table>
            <thead><tr><th>Grupo</th><th>Perfil</th><th>Pacientes</th><th>Edad prom.</th><th>Citas prom.</th><th>Gasto prom.</th></tr></thead>
            <tbody>${filas}</tbody>
          </table>
        </div>
        <img class="pca-img" src="data:image/png;base64,${r.grafico_png_base64}" alt="Método del codo, silueta y PCA" />`;
    } catch (e) {
      el.innerHTML = UI.emptyStateHTML(e.message || "No se pudo ejecutar el clustering");
    }
  },
};

document.addEventListener("DOMContentLoaded", () => ML.init());
