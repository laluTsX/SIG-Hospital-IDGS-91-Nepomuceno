// ============================================================
// SIG-Hospital — Selector de periodo (rango de fechas) reutilizable
// ============================================================
const PeriodFilter = {
  state: {}, // prefix -> { desde, hasta, min, max }

  barHTML(prefix, { compact = false } = {}) {
    if (compact) {
      return `
        <div class="toolbar-period" id="period-bar-${prefix}">
          <span>Periodo:</span>
          <input type="date" id="period-desde-${prefix}" />
          <span class="period-sep">→</span>
          <input type="date" id="period-hasta-${prefix}" />
          <button class="btn btn-ghost btn-sm" id="period-apply-${prefix}">Filtrar</button>
          <button class="btn btn-ghost btn-sm" id="period-reset-${prefix}">Ver todo</button>
          <span class="period-caption" id="period-caption-${prefix}"></span>
        </div>`;
    }
    return `
      <div class="period-bar" id="period-bar-${prefix}">
        <div class="period-label">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
          Periodo mostrado: <strong id="period-caption-${prefix}">cargando…</strong>
        </div>
        <input type="date" id="period-desde-${prefix}" />
        <span class="period-sep">→</span>
        <input type="date" id="period-hasta-${prefix}" />
        <button class="btn btn-primary btn-sm" id="period-apply-${prefix}">Aplicar</button>
        <button class="btn btn-ghost btn-sm" id="period-reset-${prefix}">Ver todo el periodo</button>
      </div>`;
  },

  async mount(prefix, { rangoUrl, onApply }) {
    this.state[prefix] = { desde: null, hasta: null, min: null, max: null, onApply };
    const desdeInput = document.getElementById(`period-desde-${prefix}`);
    const hastaInput = document.getElementById(`period-hasta-${prefix}`);
    const caption = document.getElementById(`period-caption-${prefix}`);
    const applyBtn = document.getElementById(`period-apply-${prefix}`);
    const resetBtn = document.getElementById(`period-reset-${prefix}`);

    try {
      const rango = await Api.get(rangoUrl);
      const min = rango.min_fecha, max = rango.max_fecha;
      this.state[prefix].min = min;
      this.state[prefix].max = max;
      if (desdeInput) { desdeInput.min = min; desdeInput.max = max; }
      if (hastaInput) { hastaInput.min = min; hastaInput.max = max; }
      if (caption) caption.textContent = min && max ? `${min} → ${max}` : "sin datos";
    } catch (e) {
      if (caption) caption.textContent = "no disponible";
    }

    if (applyBtn) {
      applyBtn.addEventListener("click", () => {
        const desde = desdeInput.value || null;
        const hasta = hastaInput.value || null;
        this.state[prefix].desde = desde;
        this.state[prefix].hasta = hasta;
        onApply(desde, hasta);
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        desdeInput.value = "";
        hastaInput.value = "";
        this.state[prefix].desde = null;
        this.state[prefix].hasta = null;
        onApply(null, null);
      });
    }
  },

  queryString(prefix) {
    const s = this.state[prefix];
    if (!s) return "";
    const parts = [];
    if (s.desde) parts.push(`desde=${s.desde}`);
    if (s.hasta) parts.push(`hasta=${s.hasta}`);
    return parts.length ? `?${parts.join("&")}` : "";
  },

  label(prefix) {
    const s = this.state[prefix];
    if (!s) return "todo el periodo";
    if (!s.desde && !s.hasta) return `todo el periodo (${s.min || "?"} a ${s.max || "?"})`;
    return `${s.desde || s.min} a ${s.hasta || s.max}`;
  },
};
