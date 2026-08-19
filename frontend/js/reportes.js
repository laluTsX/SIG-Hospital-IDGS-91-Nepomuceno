// ============================================================
// SIG-Hospital — Reportes e Indicadores (Unidad V)
// ============================================================
const Reportes = {
  mounted: false,
  ultimaCarga: null, // guarda los datos+conclusiones de la última carga, para el PDF

  async cargar() {
    if (!this.mounted) {
      await PeriodFilter.mount("reportes", {
        rangoUrl: "/api/reportes/rango_fechas",
        onApply: () => this.cargarTodo(),
      });
      document.getElementById("btn-generar-pdf").addEventListener("click", () => this.generarPDF());
      this.mounted = true;
    }
    await this.cargarTodo();
  },

  qs() { return PeriodFilter.queryString("reportes"); },

  async cargarTodo() {
    this.ultimaCarga = { secciones: [] };
    await Promise.all([
      this.cargarEnfermedades(),
      this.cargarMedicamentos(),
      this.cargarOcupacion(),
      this.cargarIngresosCombo(),
      this.cargarMetodosPago(),
      this.cargarIngresosAcumulados(),
      this.cargarDispersion(),
      this.cargarHeatmap(),
    ]);
  },

  registrar(titulo, canvasId, conclusionTexto, orden) {
    this.ultimaCarga.secciones.push({ titulo, canvasId, conclusionTexto, orden });
  },

  async cargarEnfermedades() {
    const conc = document.getElementById("conclusion-enfermedades");
    try {
      const data = await Api.get("/api/reportes/frecuencia_enfermedades" + this.qs());
      if (!data.length) { conc.innerHTML = UI.conclusionHTML("No hay diagnósticos registrados en el periodo."); return; }
      Charts.bar("chart-enfermedades", data.map(d => d.enfermedad), data.map(d => d.total), {
        horizontal: true, thickness: 12, xTitle: "Número de casos", yTitle: "Enfermedad",
      });
      const total = data.reduce((a, b) => a + b.total, 0);
      const top = data[0];
      const pct = total ? ((top.total / total) * 100).toFixed(0) : 0;
      const texto = `<b>${top.enfermedad}</b> es el diagnóstico más frecuente del periodo con <b>${top.total} casos</b> (${pct}% del top-15). Gravedad predominante: ${top.gravedad}.`;
      conc.innerHTML = UI.conclusionHTML(texto);
      this.registrar("Frecuencia de enfermedades (Top 15)", "chart-enfermedades", texto, 1);
    } catch (e) { conc.innerHTML = ""; }
  },

  async cargarMedicamentos() {
    const conc = document.getElementById("conclusion-medicamentos");
    try {
      const data = await Api.get("/api/reportes/uso_medicamentos" + this.qs());
      if (!data.length) { conc.innerHTML = UI.conclusionHTML("No hay tratamientos registrados en el periodo."); return; }
      Charts.bar("chart-medicamentos", data.map(d => d.nombre), data.map(d => d.veces_recetado), {
        horizontal: true, thickness: 14, xTitle: "Veces recetado", yTitle: "Medicamento",
      });
      const top = data[0];
      const texto = `<b>${top.nombre}</b> (${top.categoria}) es el medicamento más recetado, con <b>${top.veces_recetado}</b> prescripciones en el periodo. Conviene asegurar stock suficiente.`;
      conc.innerHTML = UI.conclusionHTML(texto);
      this.registrar("Uso de medicamentos (Top 10)", "chart-medicamentos", texto, 2);
    } catch (e) { conc.innerHTML = ""; }
  },

  async cargarOcupacion() {
    const conc = document.getElementById("conclusion-ocupacion");
    try {
      const data = await Api.get("/api/reportes/ocupacion_hospitalaria" + this.qs());
      if (!data.length) { conc.innerHTML = UI.conclusionHTML("No hay hospitalizaciones registradas en el periodo."); return; }
      const areas = [...new Set(data.map(d => d.area))];
      const estados = [...new Set(data.map(d => d.estado))];
      const colores = { "Hospitalizado": PALETTE.blue, "Alta": PALETTE.green };
      const datasets = estados.map(estado => ({
        label: estado,
        data: areas.map(area => (data.find(d => d.area === area && d.estado === estado) || {}).total || 0),
        backgroundColor: colores[estado] || PALETTE.violet,
        borderRadius: 5,
      }));
      Charts.stackedBar("chart-ocupacion", areas, datasets, { xTitle: "Área hospitalaria", yTitle: "Número de pacientes" });
      const porArea = areas.map(a => ({ area: a, total: data.filter(d => d.area === a).reduce((s, d) => s + d.total, 0) }));
      const top = [...porArea].sort((a, b) => b.total - a.total)[0];
      const texto = `El área con mayor ocupación es <b>${top.area}</b> con <b>${top.total}</b> pacientes registrados en el periodo.`;
      conc.innerHTML = UI.conclusionHTML(texto);
      this.registrar("Ocupación hospitalaria por área", "chart-ocupacion", texto, 3);
    } catch (e) { conc.innerHTML = ""; }
  },

  async cargarIngresosCombo() {
    const conc = document.getElementById("conclusion-ingresos");
    try {
      const data = await Api.get("/api/reportes/costos_mensuales" + this.qs());
      if (!data.length) { conc.innerHTML = UI.conclusionHTML("No hay pagos confirmados en el periodo."); return; }
      Charts.comboBarLine("chart-ingresos", data.map(d => d.mes), data.map(d => d.total), data.map(d => d.num_pagos), {
        barLabel: "Ingresos ($)", lineLabel: "Número de pagos",
        xTitle: "Mes", yLeftTitle: "Ingresos ($)", yRightTitle: "Número de pagos",
      });
      const mejorMes = [...data].sort((a, b) => b.total - a.total)[0];
      const totalPeriodo = data.reduce((a, b) => a + b.total, 0);
      const texto = `El mes con mayores ingresos fue <b>${mejorMes.mes}</b> (${UI.money(mejorMes.total)}, ${mejorMes.num_pagos} pagos). Ingreso total del periodo: <b>${UI.money(totalPeriodo)}</b>.`;
      conc.innerHTML = UI.conclusionHTML(texto);
      this.registrar("Ingresos mensuales (monto vs. número de pagos)", "chart-ingresos", texto, 4);
    } catch (e) { conc.innerHTML = ""; }
  },

  async cargarMetodosPago() {
    const conc = document.getElementById("conclusion-metodos-pago");
    try {
      const data = await Api.get("/api/reportes/metodos_pago" + this.qs());
      if (!data.length) { conc.innerHTML = UI.conclusionHTML("No hay pagos confirmados en el periodo."); return; }
      Charts.doughnut("chart-metodos-pago", data.map(d => d.metodo_pago), data.map(d => d.total));
      const total = data.reduce((a, b) => a + b.total, 0);
      const top = data[0];
      const pct = total ? ((top.total / total) * 100).toFixed(0) : 0;
      const texto = `<b>${top.metodo_pago}</b> es el método de pago preferido (${pct}% de las transacciones, ${UI.money(top.monto_total)} recaudados).`;
      conc.innerHTML = UI.conclusionHTML(texto);
      this.registrar("Distribución por método de pago", "chart-metodos-pago", texto, 5);
    } catch (e) { conc.innerHTML = ""; }
  },

  async cargarIngresosAcumulados() {
    const conc = document.getElementById("conclusion-acumulado");
    try {
      const data = await Api.get("/api/reportes/costos_mensuales" + this.qs());
      if (!data.length) { conc.innerHTML = ""; return; }
      let acumulado = 0;
      const serie = data.map(d => { acumulado += d.total; return acumulado; });
      Charts.line("chart-acumulado", data.map(d => d.mes), serie, {
        label: "Ingresos acumulados", xTitle: "Mes", yTitle: "Ingresos acumulados ($)", color: PALETTE.green,
      });
      const texto = `Al cierre del periodo, el hospital acumuló <b>${UI.money(acumulado)}</b> en ingresos confirmados a lo largo de ${data.length} mes(es).`;
      conc.innerHTML = UI.conclusionHTML(texto);
      this.registrar("Ingresos acumulados en el periodo", "chart-acumulado", texto, 6);
    } catch (e) { conc.innerHTML = ""; }
  },

  async cargarDispersion() {
    const conc = document.getElementById("conclusion-dispersion");
    try {
      const data = await Api.get("/api/reportes/dispersion_pacientes" + this.qs());
      if (!data.length) { conc.innerHTML = UI.conclusionHTML("No hay suficientes datos de pacientes en el periodo."); return; }
      const puntos = data.map(d => ({ x: d.edad, y: d.gasto_total, paciente: d.paciente, num_citas: d.num_citas }));
      Charts.scatter("chart-dispersion", puntos, {
        color: PALETTE.violet, xTitle: "Edad (años)", yTitle: "Gasto total ($)",
        tooltipLabel: (raw) => `${raw.paciente}: ${raw.x} años, ${UI.money(raw.y)} (${raw.num_citas} citas)`,
      });
      // correlación simple (Pearson) para dar una conclusión con sustento estadístico
      const xs = data.map(d => d.edad).filter(v => v !== null);
      const ys = data.map(d => d.gasto_total);
      const n = xs.length;
      const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
      let num = 0, dx2 = 0, dy2 = 0;
      for (let i = 0; i < n; i++) { num += (xs[i] - mx) * (ys[i] - my); dx2 += (xs[i] - mx) ** 2; dy2 += (ys[i] - my) ** 2; }
      const r = (dx2 && dy2) ? (num / Math.sqrt(dx2 * dy2)) : 0;
      const fuerza = Math.abs(r) < 0.2 ? "muy débil o nula" : Math.abs(r) < 0.4 ? "débil" : Math.abs(r) < 0.6 ? "moderada" : "fuerte";
      const texto = `La correlación entre edad y gasto total es <b>${fuerza}</b> (r ≈ ${r.toFixed(2)}), lo que ${Math.abs(r) < 0.3 ? "sugiere que el gasto no depende principalmente de la edad, sino de otros factores (frecuencia de visitas, tipo de padecimiento)." : "indica que la edad del paciente influye de forma perceptible en su gasto total."}`;
      conc.innerHTML = UI.conclusionHTML(texto);
      this.registrar("Dispersión: edad vs. gasto total por paciente", "chart-dispersion", texto, 7);
    } catch (e) { conc.innerHTML = ""; }
  },

  async cargarHeatmap() {
    const conc = document.getElementById("conclusion-heatmap");
    const cont = document.getElementById("heatmap-container");
    try {
      const data = await Api.get("/api/reportes/heatmap_citas" + this.qs());
      this.ultimoHeatmap = data;
      cont.innerHTML = Charts.heatmapHTML(data.dias, data.bloques, data.matriz);
      let max = -1, diaIdx = 0, bloqueIdx = 0;
      data.matriz.forEach((fila, i) => fila.forEach((v, j) => { if (v > max) { max = v; diaIdx = i; bloqueIdx = j; } }));
      const texto = max > 0
        ? `El momento de mayor saturación es <b>${data.dias[diaIdx]}</b> en el bloque de <b>${data.bloques[bloqueIdx]}h</b>, con ${max} citas. Ideal para reforzar personal en ese horario.`
        : "No hay suficientes citas en el periodo para identificar un patrón claro.";
      conc.innerHTML = UI.conclusionHTML(texto);
      this.registrar("Mapa de calor: citas por día de la semana y horario", null, texto, 8);
    } catch (e) {
      cont.innerHTML = UI.emptyStateHTML("No se pudo cargar el mapa de calor");
    }
  },

  // ------------------------------------------------------------
  // GENERACIÓN DE REPORTE PDF
  // ------------------------------------------------------------
  _dibujarHeatmapPDF(doc, marginX, y, pageW) {
    const data = this.ultimoHeatmap;
    if (!data || !data.matriz) { return y + 10; }
    const { dias, bloques, matriz } = data;
    const max = Math.max(1, ...matriz.flat());
    const rowLabelW = 60;
    const gap = 3;
    const cellW = (pageW - marginX * 2 - rowLabelW) / bloques.length - gap;
    const cellH = 16;

    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    bloques.forEach((b, j) => {
      const x = marginX + rowLabelW + j * (cellW + gap);
      doc.setTextColor(100, 116, 139);
      doc.text(`${b}h`, x + cellW / 2, y, { align: "center" });
    });
    y += 10;

    dias.forEach((dia, i) => {
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(dia, marginX, y + cellH / 2 + 2, { align: "left" });
      bloques.forEach((_, j) => {
        const v = matriz[i][j];
        const t = v / max;
        const r = Math.round(227 + (11 - 227) * t);
        const g = Math.round(247 + (90 - 247) * t);
        const bl = Math.round(244 + (81 - 244) * t);
        doc.setFillColor(v ? r : 245, v ? g : 247, v ? bl : 250);
        const x = marginX + rowLabelW + j * (cellW + gap);
        doc.rect(x, y, cellW, cellH, "F");
        doc.setFontSize(7.5);
        doc.setTextColor(t > 0.45 ? 255 : 40, t > 0.45 ? 255 : 40, t > 0.45 ? 255 : 40);
        doc.text(String(v || ""), x + cellW / 2, y + cellH / 2 + 2, { align: "center" });
      });
      y += cellH + 2;
    });
    return y + 10;
  },

  async generarPDF() {
    const btn = document.getElementById("btn-generar-pdf");
    const progress = document.getElementById("pdf-progress");
    btn.disabled = true;
    progress.classList.add("active");
    try {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const pageW = doc.internal.pageSize.getWidth();
      const marginX = 40;
      let y = 50;

      const ahora = new Date();
      const fechaGeneracion = ahora.toLocaleDateString("es-MX", { day: "2-digit", month: "long", year: "numeric" });
      const horaGeneracion = ahora.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

      // Encabezado
      doc.setFont("helvetica", "bold");
      doc.setFontSize(17);
      doc.setTextColor(11, 18, 32);
      doc.text("SIG-Hospital — Reporte de Indicadores", marginX, y);
      y += 20;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text(`Generado el ${fechaGeneracion} a las ${horaGeneracion}`, marginX, y);
      y += 14;
      doc.text(`Periodo analizado: ${PeriodFilter.label("reportes")}`, marginX, y);
      y += 10;
      doc.setDrawColor(225, 231, 240);
      doc.line(marginX, y, pageW - marginX, y);
      y += 24;

      // KPIs resumidos
      try {
        const k = await Api.get("/api/reportes/kpis" + this.qs());
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(11, 18, 32);
        doc.text("Indicadores clave del periodo", marginX, y);
        y += 16;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(51, 65, 85);
        const kpiLines = [
          `Pacientes registrados: ${k.total_pacientes}   ·   Médicos activos: ${k.total_medicos}`,
          `Citas en el periodo: ${k.total_citas}   ·   Tasa de cancelación: ${k.tasa_cancelacion_pct}%`,
          `Ingresos confirmados: ${UI.money(k.ingresos_totales)}   ·   Pendiente de cobro: ${UI.money(k.pagos_pendientes)}`,
        ];
        kpiLines.forEach(l => { doc.text(l, marginX, y); y += 15; });
        y += 10;
      } catch (e) { /* continuar sin KPIs si falla */ }

      // Cada gráfica: título + imagen + conclusión (en el mismo orden del dashboard)
      const secciones = [...this.ultimaCarga.secciones].sort((a, b) => a.orden - b.orden);
      for (const seccion of secciones) {
        const chart = seccion.canvasId ? Charts.getInstance(seccion.canvasId) : null;
        const imgHeight = 200;
        if (y + imgHeight + 70 > doc.internal.pageSize.getHeight() - 40) {
          doc.addPage();
          y = 50;
        }
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(11, 18, 32);
        doc.text(seccion.titulo, marginX, y);
        y += 12;

        if (chart) {
          const imgData = chart.toBase64Image();
          const imgW = pageW - marginX * 2;
          doc.addImage(imgData, "PNG", marginX, y, imgW, imgHeight, undefined, "FAST");
          y += imgHeight + 12;
        } else if (seccion.titulo.includes("Mapa de calor")) {
          // El heatmap es HTML/CSS, no canvas: se resume como tabla de texto compacta.
          y = this._dibujarHeatmapPDF(doc, marginX, y, pageW);
        } else {
          y += 6;
        }

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(11, 90, 81);
        const textoPlano = seccion.conclusionTexto
          .replace(/<\/?b>/g, "")
          .replace(/≈/g, "~")
          .replace(/[’‘]/g, "'")
          .replace(/[“”]/g, '"');
        const lineas = doc.splitTextToSize(`Conclusión: ${textoPlano}`, pageW - marginX * 2);
        doc.text(lineas, marginX, y);
        y += lineas.length * 12 + 22;
      }

      // Pie de página con fecha/hora en cada página
      const totalPaginas = doc.internal.getNumberOfPages();
      for (let p = 1; p <= totalPaginas; p++) {
        doc.setPage(p);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text(
          `SIG-Hospital · Reporte generado ${fechaGeneracion} ${horaGeneracion} · Página ${p} de ${totalPaginas}`,
          marginX, doc.internal.pageSize.getHeight() - 20
        );
      }

      const marcaTiempo = ahora.toISOString().slice(0, 19).replace(/[:T]/g, "-");
      doc.save(`reporte-sig-hospital-${marcaTiempo}.pdf`);
      UI.toast("Reporte PDF generado correctamente");
    } catch (e) {
      console.error(e);
      UI.toast("No se pudo generar el PDF: " + e.message, "error");
    } finally {
      btn.disabled = false;
      progress.classList.remove("active");
    }
  },
};
