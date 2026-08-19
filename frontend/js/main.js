// ============================================================
// SIG-Hospital — Router de vistas e inicialización general
// ============================================================
const PAGE_META = {
  dashboard: { title: "Dashboard general", sub: "Vista consolidada de la operación hospitalaria" },
  pacientes: { title: "Pacientes", sub: "Administración de la información básica de pacientes" },
  medicos: { title: "Médicos", sub: "Personal médico y especialidades" },
  citas: { title: "Citas", sub: "Registro y seguimiento de citas médicas" },
  consultas: { title: "Consultas", sub: "Información generada durante la atención médica" },
  diagnosticos: { title: "Diagnósticos", sub: "Registro de enfermedades y diagnósticos" },
  tratamientos: { title: "Tratamientos", sub: "Medicamentos y tratamientos asignados" },
  hospitalizacion: { title: "Hospitalización", sub: "Ingreso, estancia y alta de pacientes" },
  pagos: { title: "Pagos", sub: "Cobros por consultas y hospitalizaciones" },
  especialidades: { title: "Especialidades", sub: "Catálogo de especialidades médicas" },
  consultorios: { title: "Consultorios", sub: "Administración de consultorios" },
  medicamentos: { title: "Medicamentos", sub: "Catálogo de medicamentos y stock" },
  estudios_clinicos: { title: "Estudios Clínicos", sub: "Solicitud y resultados de estudios" },
  reportes: { title: "Reportes e indicadores", sub: "Unidad V — Presentación y visualización de datos" },
  ml: { title: "Modelos de extracción de conocimiento", sub: "Unidades III y IV — Análisis supervisado y no supervisado" },
};

const loadedViews = new Set();

function mostrarVista(viewName) {
  document.querySelectorAll(".nav-item").forEach(n => n.classList.toggle("active", n.dataset.view === viewName));
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === `view-${viewName}`));

  const meta = PAGE_META[viewName];
  // Si no encuentra la vista, usa un título genérico
  if (meta) {
    document.getElementById("page-title").textContent = meta.title;
    document.getElementById("page-subtitle").textContent = meta.sub;
  } else {
    document.getElementById("page-title").textContent = viewName.charAt(0).toUpperCase() + viewName.slice(1);
    document.getElementById("page-subtitle").textContent = "Módulo del sistema";
  }

  cargarVista(viewName);
}

function cargarVista(viewName) {
  const tablasCRUD = [
    "pacientes", "medicos", "citas", "consultas", "diagnosticos", 
    "tratamientos", "hospitalizacion", "pagos",
    "especialidades", "consultorios", "medicamentos", "estudios_clinicos"
  ];
  const tablaReal = viewName === "hospitalizacion" ? "hospitalizaciones" : viewName;

  if (viewName === "dashboard") {
    Dashboard.cargar();
  } else if (tablasCRUD.includes(viewName)) {
    CRUD.cargarTabla(tablaReal);
  } else if (viewName === "reportes") {
    Reportes.cargar();
  }
  // "ml" no autocarga: el usuario ejecuta los modelos bajo demanda
}

function actualizarBadges() {
  const tablas = [
    ["pacientes", "pacientes"], ["medicos", "medicos"], ["citas", "citas"],
    ["consultas", "consultas"], ["diagnosticos", "diagnosticos"],
    ["tratamientos", "tratamientos"], ["hospitalizacion", "hospitalizaciones"], 
    ["pagos", "pagos"],
    ["especialidades", "especialidades"],
    ["consultorios", "consultorios"],
    ["medicamentos", "medicamentos"],
    ["estudios_clinicos", "estudios_clinicos"],
  ];
  tablas.forEach(async ([badgeKey, tabla]) => {
    try {
      const data = await Api.listar(tabla);
      const badge = document.getElementById(`badge-${badgeKey}`);
      if (badge) badge.textContent = data.length;
    } catch (e) { /* silencioso */ }
  });
}

function actualizarFecha() {
  const el = document.getElementById("topbar-date");
  const ahora = new Date();
  el.textContent = ahora.toLocaleDateString("es-MX", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("click", () => mostrarVista(item.dataset.view));
  });

  actualizarFecha();
  actualizarBadges();
  mostrarVista("dashboard");
});