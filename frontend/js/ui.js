// ============================================================
// SIG-Hospital — Utilidades de interfaz
// ============================================================
const UI = {
  toast(message, type = "success") {
    const container = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    const icon = type === "error"
      ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>'
      : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>';
    el.innerHTML = `${icon}<span>${message}</span>`;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  },

  money(v) {
    if (v === null || v === undefined) return "$0.00";
    return "$" + Number(v).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  },

  fecha(v) {
    if (!v) return "—";
    return v;
  },

  edad(fechaNacimiento) {
    if (!fechaNacimiento) return "—";
    const nac = new Date(fechaNacimiento);
    const hoy = new Date();
    let edad = hoy.getFullYear() - nac.getFullYear();
    const m = hoy.getMonth() - nac.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) edad--;
    return edad;
  },

  initials(nombre, apellido) {
    return `${(nombre || "?")[0] || ""}${(apellido || "")[0] || ""}`.toUpperCase();
  },

  badge(text, tone) {
    return `<span class="badge badge-${tone}"><span class="badge-dot"></span>${text}</span>`;
  },

  estadoBadge(estado) {
    const map = {
      "Completada": "green", "Pagado": "green", "Alta": "green",
      "Programada": "blue", "Hospitalizado": "blue",
      "Pendiente": "amber",
      "Cancelada": "red", "No asistió": "red",
      "Leve": "green", "Moderada": "amber", "Grave": "red",
    };
    return this.badge(estado || "—", map[estado] || "gray");
  },

  openModal(title) {
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-overlay").classList.add("open");
  },

  closeModal() {
    document.getElementById("modal-overlay").classList.remove("open");
    document.getElementById("modal-form").innerHTML = "";
  },

  loaderHTML(msg = "Entrenando modelo y calculando métricas...") {
    return `<div class="loader"><div class="spinner"></div>${msg}</div>`;
  },

  emptyStateHTML(msg = "Sin registros todavía") {
    return `<div class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 12h8M8 8h8M8 16h5"/></svg>
      <div>${msg}</div>
    </div>`;
  },

  conclusionHTML(text) {
    return `<div class="chart-conclusion">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2 2 7l10 5 10-5-10-5Z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
      <span>${text}</span>
    </div>`;
  },

  fechaCorta(iso) {
    if (!iso) return "—";
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  },
};

// Cierre de modal
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("modal-close").addEventListener("click", UI.closeModal);
  document.getElementById("modal-cancel").addEventListener("click", UI.closeModal);
  document.getElementById("modal-overlay").addEventListener("click", (e) => {
    if (e.target.id === "modal-overlay") UI.closeModal();
  });
});
