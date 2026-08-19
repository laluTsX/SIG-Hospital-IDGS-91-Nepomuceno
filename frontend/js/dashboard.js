// ============================================================
// SIG-Hospital — Dashboard general
// ============================================================
const Dashboard = {
  mounted: false,

  async cargar() {
    if (!this.mounted) {
      const slot = document.getElementById("period-slot-dashboard");
      if (slot) slot.innerHTML = PeriodFilter.barHTML("dashboard");
      await PeriodFilter.mount("dashboard", {
        rangoUrl: "/api/reportes/rango_fechas",
        onApply: () => this.cargarTodo(),
      });
      this.mounted = true;
    }
    await this.cargarTodo();
  },

  qs() { return PeriodFilter.queryString("dashboard"); },

  async cargarTodo() {
    await Promise.all([
      this.cargarKPIs(),
      this.cargarDemanda(),
      this.cargarEstadosCitas(),
      this.cargarHorarios(),
      this.cargarTendencia(),
      this.cargarTipoSangre(),
      this.cargarFrecuentes(),
    ]);
  },

  async cargarKPIs() {
    const grid = document.getElementById("kpi-grid");
    try {
      const k = await Api.get("/api/reportes/kpis" + this.qs());
      const cards = [
        { tone: "teal", label: "Pacientes registrados", value: k.total_pacientes, sub: `${k.total_medicos} médicos activos`, icon: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z' },
        { tone: "blue", label: "Citas en el periodo", value: k.total_citas, sub: `${k.citas_hoy} programadas hoy`, icon: 'M8 2v4M16 2v4M3 10h18M3 4h18v18H3z' },
        { tone: "amber", label: "Tasa de cancelación", value: `${k.tasa_cancelacion_pct}%`, sub: `${k.citas_canceladas ?? 0} citas canceladas / no asistidas`, icon: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z' },
        { tone: "red", label: "Ingresos confirmados", value: UI.money(k.ingresos_totales), sub: `${UI.money(k.pagos_pendientes)} pendiente de cobro`, icon: 'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6' },
      ];
      grid.innerHTML = cards.map(c => `
        <div class="kpi-card kpi-${c.tone}">
          <div class="icon-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${c.icon}"/></svg></div>
          <div class="kpi-label">${c.label}</div>
          <div class="kpi-value">${c.value}</div>
          <div class="kpi-sub">${c.sub}</div>
        </div>`).join("");
    } catch (e) {
      grid.innerHTML = `<div style="grid-column:1/-1">${UI.emptyStateHTML("No se pudo conectar con la API en " + CONFIG.API_BASE_URL + ". Verifica que el backend Flask esté corriendo.")}</div>`;
    }
  },

  async cargarDemanda() {
    const conc = document.getElementById("conclusion-demanda");
    try {
      const data = await Api.get("/api/reportes/demanda_especialidad" + this.qs());
      if (!data.length) { conc.innerHTML = UI.conclusionHTML("No hay citas registradas en el periodo seleccionado."); return; }
      Charts.bar("chart-demanda", data.map(d => d.especialidad), data.map(d => d.total_citas), {
        horizontal: true, thickness: 14, xTitle: "Número de citas", yTitle: "Especialidad",
      });
      const total = data.reduce((a, b) => a + b.total_citas, 0);
      const top = data[0];
      const pct = total ? ((top.total_citas / total) * 100).toFixed(0) : 0;
      conc.innerHTML = UI.conclusionHTML(`<b>${top.especialidad}</b> concentra la mayor demanda con <b>${top.total_citas} citas</b> (${pct}% del total del periodo). Esto puede orientar la asignación de personal y consultorios.`);
    } catch (e) { conc.innerHTML = ""; }
  },

  async cargarEstadosCitas() {
    const conc = document.getElementById("conclusion-estados");
    try {
      const data = await Api.get("/api/reportes/cancelaciones" + this.qs());
      if (!data.length) { conc.innerHTML = UI.conclusionHTML("No hay citas registradas en el periodo seleccionado."); return; }
      Charts.doughnut("chart-estados", data.map(d => d.estado), data.map(d => d.total));
      const total = data.reduce((a, b) => a + b.total, 0);
      const top = [...data].sort((a, b) => b.total - a.total)[0];
      const pct = total ? ((top.total / total) * 100).toFixed(0) : 0;
      const noAsistio = data.find(d => d.estado === "Cancelada" || d.estado === "No asistió");
      conc.innerHTML = UI.conclusionHTML(`El <b>${pct}%</b> de las citas del periodo están en estado <b>${top.estado}</b>. ${noAsistio ? `Vigilar cancelaciones ayuda a reducir tiempo de consultorio ocioso.` : ""}`);
    } catch (e) { conc.innerHTML = ""; }
  },

  async cargarHorarios() {
    const conc = document.getElementById("conclusion-horarios");
    try {
      const data = await Api.get("/api/reportes/horarios_saturacion" + this.qs());
      if (!data.length) { conc.innerHTML = UI.conclusionHTML("No hay citas registradas en el periodo seleccionado."); return; }
      Charts.line("chart-horarios", data.map(d => d.hora), data.map(d => d.total_citas), {
        label: "Citas", xTitle: "Hora del día", yTitle: "Número de citas",
      });
      const pico = [...data].sort((a, b) => b.total_citas - a.total_citas)[0];
      conc.innerHTML = UI.conclusionHTML(`La hora de mayor saturación es <b>${pico.hora}</b> con <b>${pico.total_citas} citas</b>. Reforzar personal en ese bloque horario reduciría tiempos de espera.`);
    } catch (e) { conc.innerHTML = ""; }
  },

  async cargarTendencia() {
    const conc = document.getElementById("conclusion-tendencia");
    try {
      const data = await Api.get("/api/reportes/tendencia_citas" + this.qs());
      if (!data.length) { conc.innerHTML = UI.conclusionHTML("No hay citas registradas en el periodo seleccionado."); return; }
      const labels = data.map(d => UI.fechaCorta(d.fecha));
      Charts.line("chart-tendencia", labels, data.map(d => d.total), {
        label: "Citas registradas", xTitle: "Fecha", yTitle: "Citas por día", color: PALETTE.blue,
      });
      const primera = data[0].total, ultima = data[data.length - 1].total;
      const tendenciaTexto = ultima > primera ? "una tendencia al alza" : (ultima < primera ? "una tendencia a la baja" : "una tendencia estable");
      const promedio = (data.reduce((a, b) => a + b.total, 0) / data.length).toFixed(1);
      conc.innerHTML = UI.conclusionHTML(`El registro diario de citas muestra <b>${tendenciaTexto}</b> en el periodo, con un promedio de <b>${promedio} citas/día</b>.`);
    } catch (e) { conc.innerHTML = ""; }
  },

  async cargarTipoSangre() {
    const conc = document.getElementById("conclusion-sangre");
    try {
      const data = await Api.get("/api/reportes/tipo_sangre");
      if (!data.length) { conc.innerHTML = ""; return; }
      Charts.doughnut("chart-sangre", data.map(d => d.tipo_sangre), data.map(d => d.total), { pie: true });
      const total = data.reduce((a, b) => a + b.total, 0);
      const top = data[0];
      const pct = total ? ((top.total / total) * 100).toFixed(0) : 0;
      conc.innerHTML = UI.conclusionHTML(`El tipo de sangre más común entre los pacientes registrados es <b>${top.tipo_sangre}</b> (${pct}%). Útil como referencia para el banco de sangre del hospital.`);
    } catch (e) { conc.innerHTML = ""; }
  },

  async cargarFrecuentes() {
    const tbody = document.querySelector("#tabla-frecuentes tbody");
    const conc = document.getElementById("conclusion-frecuentes");
    try {
      const data = await Api.get("/api/reportes/pacientes_frecuentes" + this.qs());
      if (!data.length) { tbody.innerHTML = `<tr><td colspan="2">${UI.emptyStateHTML()}</td></tr>`; conc.innerHTML = ""; return; }
      tbody.innerHTML = data.map(p => `
        <tr>
          <td><span class="cell-strong">${p.nombre} ${p.apellido}</span></td>
          <td><span class="mono">${p.num_citas}</span></td>
        </tr>`).join("");
      const top = data[0];
      conc.innerHTML = UI.conclusionHTML(`<b>${top.nombre} ${top.apellido}</b> es el paciente con más citas en el periodo (<b>${top.num_citas}</b>). Los pacientes frecuentes son candidatos a seguimiento proactivo o programas de atención preferente.`);
    } catch (e) {
      tbody.innerHTML = `<tr><td colspan="2">${UI.emptyStateHTML("Sin conexión con la API")}</td></tr>`;
    }
  },
};
