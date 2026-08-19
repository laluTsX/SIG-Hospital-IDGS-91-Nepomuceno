// ============================================================
// SIG-Hospital — CRUD genérico para los módulos operativos
// ============================================================
const CRUD = {
  state: {},
  editingId: null,
  editingTabla: null,
  periodMounted: new Set(),

  modules: {
    pacientes: {
      label: "paciente",
      columns: [
        { key: "id", header: "ID", render: r => `<span class="mono cell-muted">#${r.id}</span>` },
        { key: "nombre", header: "Paciente", render: r => `<span class="cell-strong">${r.nombre} ${r.apellido}</span>` },
        { key: "genero", header: "Género" },
        { key: "edad", header: "Edad", render: r => `<span class="mono">${UI.edad(r.fecha_nacimiento)}</span>` },
        { key: "tipo_sangre", header: "Tipo sangre", render: r => UI.badge(r.tipo_sangre || "—", "blue") },
        { key: "telefono", header: "Teléfono" },
        { key: "email", header: "Email" },
      ],
      searchFields: ["nombre", "apellido", "email"],
      form: [
        { name: "nombre", label: "Nombre", type: "text", required: true },
        { name: "apellido", label: "Apellido", type: "text", required: true },
        { name: "genero", label: "Género", type: "select", options: ["M", "F"] },
        { name: "fecha_nacimiento", label: "Fecha de nacimiento", type: "date" },
        { name: "tipo_sangre", label: "Tipo de sangre", type: "select", options: ["O+","O-","A+","A-","B+","B-","AB+","AB-"] },
        { name: "telefono", label: "Teléfono", type: "text" },
        { name: "email", label: "Email", type: "email" },
        { name: "direccion", label: "Dirección", type: "textarea", full: true },
      ],
    },

    especialidades: {
      label: "especialidad",
      columns: [
        { key: "id", header: "ID", render: r => `<span class="mono cell-muted">#${r.id}</span>` },
        { key: "nombre", header: "Nombre", render: r => `<span class="cell-strong">${r.nombre}</span>` },
        { key: "descripcion", header: "Descripción", cls: "wrap" },
      ],
      searchFields: ["nombre", "descripcion"],
      form: [
        { name: "nombre", label: "Nombre", type: "text", required: true },
        { name: "descripcion", label: "Descripción", type: "textarea", full: true },
      ],
    },

    medicos: {
      label: "médico",
      columns: [
        { key: "id", header: "ID", render: r => `<span class="mono cell-muted">#${r.id}</span>` },
        { key: "nombre", header: "Médico", render: r => `<span class="cell-strong">Dr(a). ${r.nombre} ${r.apellido}</span>` },
        { key: "especialidad_nombre", header: "Especialidad", render: r => UI.badge(r.especialidad_nombre || "—", "blue") },
        { key: "cedula", header: "Cédula" },
        { key: "telefono", header: "Teléfono" },
        { key: "activo", header: "Estado", render: r => r.activo ? UI.estadoBadge("Completada").replace("Completada","Activo") : UI.estadoBadge("Cancelada").replace("Cancelada","Inactivo") },
      ],
      searchFields: ["nombre", "apellido", "especialidad_nombre", "cedula"],
      form: [
        { name: "nombre", label: "Nombre", type: "text", required: true },
        { name: "apellido", label: "Apellido", type: "text", required: true },
        { name: "especialidad_id", label: "Especialidad", type: "remote-select", remote: "especialidades", display: r => r.nombre },
        { name: "cedula", label: "Cédula profesional", type: "text" },
        { name: "telefono", label: "Teléfono", type: "text" },
        { name: "email", label: "Email", type: "email" },
        { name: "fecha_ingreso", label: "Fecha de ingreso", type: "date" },
      ],
    },

    consultorios: {
      label: "consultorio",
      columns: [
        { key: "id", header: "ID", render: r => `<span class="mono cell-muted">#${r.id}</span>` },
        { key: "numero", header: "Número", render: r => `<span class="cell-strong">${r.numero}</span>` },
        { key: "piso", header: "Piso" },
        { key: "especialidad_nombre", header: "Especialidad" },
      ],
      searchFields: ["numero", "especialidad_nombre"],
      form: [
        { name: "numero", label: "Número", type: "text", required: true },
        { name: "piso", label: "Piso", type: "number" },
        { name: "especialidad_id", label: "Especialidad", type: "remote-select", remote: "especialidades", display: r => r.nombre },
      ],
    },

    citas: {
      label: "cita",
      columns: [
        { key: "id", header: "ID", render: r => `<span class="mono cell-muted">#${r.id}</span>` },
        { key: "paciente", header: "Paciente", render: r => `<span class="cell-strong">${r.paciente_nombre || ""} ${r.paciente_apellido || ""}</span>` },
        { key: "medico", header: "Médico", render: r => `Dr(a). ${r.medico_nombre || ""} ${r.medico_apellido || ""}` },
        { key: "fecha", header: "Fecha", render: r => `<span class="mono">${r.fecha || ""} ${r.hora || ""}</span>` },
        { key: "motivo", header: "Motivo", cls: "wrap" },
        { key: "estado", header: "Estado", render: r => UI.estadoBadge(r.estado) },
      ],
      searchFields: ["paciente_nombre", "paciente_apellido", "medico_nombre", "motivo"],
      form: [
        { name: "paciente_id", label: "Paciente", type: "remote-select", remote: "pacientes", display: r => `${r.nombre} ${r.apellido}`, required: true },
        { name: "medico_id", label: "Médico", type: "remote-select", remote: "medicos", display: r => `Dr(a). ${r.nombre} ${r.apellido}`, required: true },
        { name: "consultorio_id", label: "Consultorio", type: "remote-select", remote: "consultorios", display: r => `${r.numero}` },
        { name: "fecha", label: "Fecha", type: "date", required: true },
        { name: "hora", label: "Hora", type: "time", required: true },
        { name: "estado", label: "Estado", type: "select", options: ["Programada", "Completada", "Cancelada", "No asistió"] },
        { name: "motivo", label: "Motivo", type: "textarea", full: true },
      ],
    },

    consultas: {
      label: "consulta",
      columns: [
        { key: "id", header: "ID", render: r => `<span class="mono cell-muted">#${r.id}</span>` },
        { key: "paciente", header: "Paciente", render: r => `<span class="cell-strong">${r.paciente_nombre || ""} ${r.paciente_apellido || ""}</span>` },
        { key: "medico", header: "Médico", render: r => `Dr(a). ${r.medico_nombre || ""} ${r.medico_apellido || ""}` },
        { key: "fecha", header: "Fecha", render: r => `<span class="mono">${r.fecha || ""}</span>` },
        { key: "sintomas", header: "Síntomas", cls: "wrap" },
        { key: "costo", header: "Costo", render: r => `<span class="mono">${UI.money(r.costo)}</span>` },
      ],
      searchFields: ["paciente_nombre", "paciente_apellido", "medico_nombre", "sintomas"],
      form: [
        { name: "paciente_id", label: "Paciente", type: "remote-select", remote: "pacientes", display: r => `${r.nombre} ${r.apellido}`, required: true },
        { name: "medico_id", label: "Médico", type: "remote-select", remote: "medicos", display: r => `Dr(a). ${r.nombre} ${r.apellido}`, required: true },
        { name: "cita_id", label: "Cita relacionada (opcional)", type: "remote-select", remote: "citas", display: r => `#${r.id} — ${r.fecha}` },
        { name: "fecha", label: "Fecha", type: "date", required: true },
        { name: "costo", label: "Costo", type: "number", step: "0.01" },
        { name: "sintomas", label: "Síntomas", type: "textarea", full: true },
        { name: "notas", label: "Notas clínicas", type: "textarea", full: true },
      ],
    },

    diagnosticos: {
      label: "diagnóstico",
      columns: [
        { key: "id", header: "ID", render: r => `<span class="mono cell-muted">#${r.id}</span>` },
        { key: "paciente", header: "Paciente", render: r => `<span class="cell-strong">${r.paciente_nombre || ""} ${r.paciente_apellido || ""}</span>` },
        { key: "enfermedad", header: "Enfermedad" },
        { key: "cie10", header: "CIE-10", render: r => `<span class="mono">${r.cie10 || "—"}</span>` },
        { key: "gravedad", header: "Gravedad", render: r => UI.estadoBadge(r.gravedad) },
        { key: "fecha", header: "Fecha", render: r => `<span class="mono">${r.fecha || ""}</span>` },
      ],
      searchFields: ["paciente_nombre", "paciente_apellido", "enfermedad"],
      form: [
        { name: "paciente_id", label: "Paciente", type: "remote-select", remote: "pacientes", display: r => `${r.nombre} ${r.apellido}`, required: true },
        { name: "consulta_id", label: "Consulta relacionada", type: "remote-select", remote: "consultas", display: r => `#${r.id} — ${r.fecha}` },
        { name: "enfermedad", label: "Enfermedad / diagnóstico", type: "text", required: true, full: true },
        { name: "cie10", label: "Código CIE-10", type: "text" },
        { name: "gravedad", label: "Gravedad", type: "select", options: ["Leve", "Moderada", "Grave"] },
        { name: "fecha", label: "Fecha", type: "date" },
      ],
    },

    medicamentos: {
      label: "medicamento",
      columns: [
        { key: "id", header: "ID", render: r => `<span class="mono cell-muted">#${r.id}</span>` },
        { key: "nombre", header: "Nombre", render: r => `<span class="cell-strong">${r.nombre}</span>` },
        { key: "categoria", header: "Categoría", render: r => UI.badge(r.categoria || "—", "violet") },
        { key: "precio_unitario", header: "Precio", render: r => `<span class="mono">${UI.money(r.precio_unitario)}</span>` },
        { key: "stock", header: "Stock", render: r => `<span class="mono">${r.stock ?? 0}</span>` },
      ],
      searchFields: ["nombre", "categoria"],
      form: [
        { name: "nombre", label: "Nombre", type: "text", required: true },
        { name: "categoria", label: "Categoría", type: "text" },
        { name: "precio_unitario", label: "Precio unitario", type: "number", step: "0.01" },
        { name: "stock", label: "Stock disponible", type: "number" },
      ],
    },

    tratamientos: {
      label: "tratamiento",
      columns: [
        { key: "id", header: "ID", render: r => `<span class="mono cell-muted">#${r.id}</span>` },
        { key: "paciente", header: "Paciente", render: r => `<span class="cell-strong">${r.paciente_nombre || ""} ${r.paciente_apellido || ""}</span>` },
        { key: "medicamento_nombre", header: "Medicamento" },
        { key: "dosis", header: "Dosis" },
        { key: "duracion_dias", header: "Duración", render: r => `<span class="mono">${r.duracion_dias ?? "—"} días</span>` },
        { key: "fecha_inicio", header: "Inicio", render: r => `<span class="mono">${r.fecha_inicio || ""}</span>` },
      ],
      searchFields: ["paciente_nombre", "paciente_apellido", "medicamento_nombre"],
      form: [
        { name: "paciente_id", label: "Paciente", type: "remote-select", remote: "pacientes", display: r => `${r.nombre} ${r.apellido}`, required: true },
        { name: "diagnostico_id", label: "Diagnóstico relacionado", type: "remote-select", remote: "diagnosticos", display: r => `#${r.id} — ${r.enfermedad}` },
        { name: "medicamento_id", label: "Medicamento", type: "remote-select", remote: "medicamentos", display: r => r.nombre, required: true },
        { name: "dosis", label: "Dosis", type: "text" },
        { name: "duracion_dias", label: "Duración (días)", type: "number" },
        { name: "fecha_inicio", label: "Fecha de inicio", type: "date" },
      ],
    },

    hospitalizaciones: {
      label: "hospitalización",
      endpointOverride: "hospitalizaciones",
      columns: [
        { key: "id", header: "ID", render: r => `<span class="mono cell-muted">#${r.id}</span>` },
        { key: "paciente", header: "Paciente", render: r => `<span class="cell-strong">${r.paciente_nombre || ""} ${r.paciente_apellido || ""}</span>` },
        { key: "area", header: "Área", render: r => UI.badge(r.area || "—", "violet") },
        { key: "fecha_ingreso", header: "Ingreso", render: r => `<span class="mono">${r.fecha_ingreso || ""}</span>` },
        { key: "fecha_alta", header: "Alta", render: r => `<span class="mono">${r.fecha_alta || "—"}</span>` },
        { key: "costo_diario", header: "Costo/día", render: r => `<span class="mono">${UI.money(r.costo_diario)}</span>` },
        { key: "estado", header: "Estado", render: r => UI.estadoBadge(r.estado) },
      ],
      searchFields: ["paciente_nombre", "paciente_apellido", "area", "motivo"],
      form: [
        { name: "paciente_id", label: "Paciente", type: "remote-select", remote: "pacientes", display: r => `${r.nombre} ${r.apellido}`, required: true },
        { name: "medico_id", label: "Médico responsable", type: "remote-select", remote: "medicos", display: r => `Dr(a). ${r.nombre} ${r.apellido}` },
        { name: "area", label: "Área", type: "select", options: ["Urgencias", "Cirugía", "Pediatría", "UCI", "Medicina Interna"] },
        { name: "motivo", label: "Motivo de ingreso", type: "text", full: true },
        { name: "fecha_ingreso", label: "Fecha de ingreso", type: "date", required: true },
        { name: "fecha_alta", label: "Fecha de alta (si aplica)", type: "date" },
        { name: "costo_diario", label: "Costo diario", type: "number", step: "0.01" },
        { name: "estado", label: "Estado", type: "select", options: ["Hospitalizado", "Alta"] },
      ],
    },

    pagos: {
      label: "pago",
      columns: [
        { key: "id", header: "ID", render: r => `<span class="mono cell-muted">#${r.id}</span>` },
        { key: "paciente", header: "Paciente", render: r => `<span class="cell-strong">${r.paciente_nombre || ""} ${r.paciente_apellido || ""}</span>` },
        { key: "monto", header: "Monto", render: r => `<span class="mono">${UI.money(r.monto)}</span>` },
        { key: "metodo_pago", header: "Método", render: r => UI.badge(r.metodo_pago || "—", "blue") },
        { key: "fecha_pago", header: "Fecha", render: r => `<span class="mono">${r.fecha_pago || ""}</span>` },
        { key: "estado", header: "Estado", render: r => UI.estadoBadge(r.estado) },
      ],
      searchFields: ["paciente_nombre", "paciente_apellido", "metodo_pago"],
      form: [
        { name: "paciente_id", label: "Paciente", type: "remote-select", remote: "pacientes", display: r => `${r.nombre} ${r.apellido}`, required: true },
        { name: "cita_id", label: "Cita relacionada", type: "remote-select", remote: "citas", display: r => `#${r.id} — ${r.fecha}` },
        { name: "hospitalizacion_id", label: "Hospitalización relacionada", type: "remote-select", remote: "hospitalizaciones", display: r => `#${r.id} — ${r.area}` },
        { name: "monto", label: "Monto", type: "number", step: "0.01", required: true },
        { name: "metodo_pago", label: "Método de pago", type: "select", options: ["Efectivo", "Tarjeta", "Seguro médico", "Transferencia"] },
        { name: "fecha_pago", label: "Fecha de pago", type: "date" },
        { name: "estado", label: "Estado", type: "select", options: ["Pagado", "Pendiente"] },
      ],
    },

    estudios_clinicos: {
      label: "estudio clínico",
      columns: [
        { key: "id", header: "ID", render: r => `<span class="mono cell-muted">#${r.id}</span>` },
        { key: "paciente", header: "Paciente", render: r => `<span class="cell-strong">${r.paciente_nombre || ""} ${r.paciente_apellido || ""}</span>` },
        { key: "tipo_estudio", header: "Tipo" },
        { key: "fecha_solicitud", header: "Solicitud", render: r => `<span class="mono">${r.fecha_solicitud || ""}</span>` },
        { key: "fecha_resultado", header: "Resultado", render: r => `<span class="mono">${r.fecha_resultado || "—"}</span>` },
        { key: "resultado", header: "Resultado", render: r => UI.estadoBadge(r.resultado || "Pendiente") },
        { key: "medico_solicitante", header: "Médico solicitante", render: r => `Dr(a). ${r.medico_nombre || ""} ${r.medico_apellido || ""}` },
      ],
      searchFields: ["paciente_nombre", "paciente_apellido", "tipo_estudio"],
      form: [
        { name: "paciente_id", label: "Paciente", type: "remote-select", remote: "pacientes", display: r => `${r.nombre} ${r.apellido}`, required: true },
        { name: "tipo_estudio", label: "Tipo de estudio", type: "text", required: true },
        { name: "medico_solicitante_id", label: "Médico solicitante", type: "remote-select", remote: "medicos", display: r => `Dr(a). ${r.nombre} ${r.apellido}` },
        { name: "fecha_solicitud", label: "Fecha de solicitud", type: "date", required: true },
        { name: "fecha_resultado", label: "Fecha de resultado", type: "date" },
        { name: "resultado", label: "Resultado", type: "select", options: ["Normal", "Anormal", "Pendiente", "Inconcluso"] },
        { name: "notas", label: "Notas", type: "textarea", full: true },
      ],
    },
  },

  async cargarTabla(tabla) {
    await this._asegurarPeriodo(tabla);
    const mod = this.modules[tabla];
    const tbl = document.getElementById(`tabla-${tabla}`);
    const qs = PeriodFilter.queryString(tabla);
    tbl.querySelector("thead").innerHTML =
      "<tr>" + mod.columns.map(c => `<th>${c.header}</th>`).join("") + "<th></th></tr>";
    tbl.querySelector("tbody").innerHTML = `<tr><td colspan="${mod.columns.length + 1}">${UI.loaderHTML("Cargando registros...")}</td></tr>`;

    try {
      const data = await Api.get(`/api/${tabla}${qs}`);
      this.state[tabla] = data;
      this.renderTabla(tabla, data);
      const badge = document.getElementById(`badge-${tabla}`);
      if (badge) badge.textContent = data.length;
      
      // ============================================================
      // 🔥 RENDERIZAR GRÁFICAS DEL MÓDULO
      // ============================================================
    if (typeof window.ModuleCharts !== 'undefined' && window.ModuleCharts.render) {
      const tablaReal = tabla === "hospitalizacion" ? "hospitalizaciones" : tabla;
      setTimeout(function() {
        window.ModuleCharts.render(tablaReal, data);
      }, 100);
    }
      
    } catch (e) {
      tbl.querySelector("tbody").innerHTML = `<tr><td colspan="${mod.columns.length + 1}">${UI.emptyStateHTML("No se pudo conectar con la API. Verifica que el backend esté corriendo en " + CONFIG.API_BASE_URL)}</td></tr>`;
    }
  },

  async _asegurarPeriodo(tabla) {
    if (this.periodMounted.has(tabla)) return;
    const slot = document.getElementById(`period-slot-${tabla}`);
    if (!slot) { this.periodMounted.add(tabla); return; }
    slot.innerHTML = PeriodFilter.barHTML(tabla, { compact: true });
    await PeriodFilter.mount(tabla, {
      rangoUrl: `/api/${tabla}/rango_fechas`,
      onApply: () => this.cargarTabla(tabla),
    });
    this.periodMounted.add(tabla);
  },

  renderTabla(tabla, data) {
    const mod = this.modules[tabla];
    const tbody = document.querySelector(`#tabla-${tabla} tbody`);
    if (!data.length) {
      tbody.innerHTML = `<tr><td colspan="${mod.columns.length + 1}">${UI.emptyStateHTML()}</td></tr>`;
      return;
    }
    tbody.innerHTML = data.map(row => {
      const cells = mod.columns.map(c => {
        const content = c.render ? c.render(row) : (row[c.key] ?? "—");
        return `<td class="${c.cls || ""}">${content}</td>`;
      }).join("");
      return `<tr>
        ${cells}
        <td>
          <div class="row-actions">
            <button class="btn btn-ghost btn-sm" data-edit="${tabla}" data-id="${row.id}" title="Editar">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
            </button>
            <button class="btn btn-ghost btn-sm btn-danger-ghost" data-del="${tabla}" data-id="${row.id}" title="Eliminar">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6"/></svg>
            </button>
          </div>
        </td>
      </tr>`;
    }).join("");

    tbody.querySelectorAll("[data-edit]").forEach(btn =>
      btn.addEventListener("click", () => this.abrirFormulario(btn.dataset.edit, parseInt(btn.dataset.id)))
    );
    tbody.querySelectorAll("[data-del]").forEach(btn =>
      btn.addEventListener("click", () => this.confirmarEliminar(btn.dataset.del, parseInt(btn.dataset.id)))
    );
  },

  filtrar(tabla, term) {
    const mod = this.modules[tabla];
    const data = this.state[tabla] || [];
    const t = term.trim().toLowerCase();
    if (!t) return this.renderTabla(tabla, data);
    const filtrado = data.filter(row =>
      mod.searchFields.some(f => (row[f] || "").toString().toLowerCase().includes(t))
    );
    this.renderTabla(tabla, filtrado);
  },

  async abrirFormulario(tabla, id = null) {
    const mod = this.modules[tabla];
    this.editingId = id;
    this.editingTabla = tabla;
    UI.openModal(id ? `Editar ${mod.label}` : `Nuevo ${mod.label}`);

    const form = document.getElementById("modal-form");
    form.innerHTML = mod.form.map(f => this._fieldHTML(f)).join("");

    for (const f of mod.form) {
      if (f.type === "remote-select") {
        const select = form.querySelector(`[name="${f.name}"]`);
        select.innerHTML = `<option value="">— Ninguno —</option>`;
        try {
          const opciones = await Api.listar(f.remote);
          opciones.forEach(o => {
            const opt = document.createElement("option");
            opt.value = o.id;
            opt.textContent = `#${o.id} · ${f.display(o)}`;
            select.appendChild(opt);
          });
        } catch (e) { /* silencioso */ }
      }
    }

    let registro = {};
    if (id) {
      registro = (this.state[tabla] || []).find(r => r.id === id) || await Api.get(`/api/${tabla}/${id}`);
      mod.form.forEach(f => {
        const el = form.querySelector(`[name="${f.name}"]`);
        if (el && registro[f.name] !== undefined && registro[f.name] !== null) el.value = registro[f.name];
      });
    }
  },

  _fieldHTML(f) {
    const req = f.required ? "required" : "";
    const wrapClass = f.full ? "form-field full" : "form-field";
    let control = "";
    if (f.type === "select") {
      control = `<select name="${f.name}" ${req}><option value="">Seleccionar...</option>${f.options.map(o => `<option value="${o}">${o}</option>`).join("")}</select>`;
    } else if (f.type === "remote-select") {
      control = `<select name="${f.name}" ${req}><option value="">Cargando...</option></select>`;
    } else if (f.type === "textarea") {
      control = `<textarea name="${f.name}" ${req}></textarea>`;
    } else {
      control = `<input type="${f.type}" name="${f.name}" ${f.step ? `step="${f.step}"` : ""} ${req} />`;
    }
    return `<div class="${wrapClass}"><label>${f.label}</label>${control}</div>`;
  },

  async guardar() {
    const tabla = this.editingTabla;
    const mod = this.modules[tabla];
    const form = document.getElementById("modal-form");
    const data = {};
    let valido = true;
    mod.form.forEach(f => {
      const el = form.querySelector(`[name="${f.name}"]`);
      let val = el.value;
      if (f.required && !val) valido = false;
      if (["number"].includes(f.type) || f.type === "remote-select") {
        data[f.name] = val === "" ? null : (f.type === "remote-select" ? parseInt(val) : parseFloat(val));
      } else {
        data[f.name] = val === "" ? null : val;
      }
    });
    if (!valido) { UI.toast("Completa los campos obligatorios", "error"); return; }

    try {
      if (this.editingId) {
        await Api.actualizar(tabla, this.editingId, data);
        UI.toast(`${mod.label[0].toUpperCase() + mod.label.slice(1)} actualizado correctamente`);
      } else {
        await Api.crear(tabla, data);
        UI.toast(`${mod.label[0].toUpperCase() + mod.label.slice(1)} creado correctamente`);
      }
      UI.closeModal();
      this.cargarTabla(tabla);
    } catch (e) {
      UI.toast(e.message || "Ocurrió un error al guardar", "error");
    }
  },

  async confirmarEliminar(tabla, id) {
    const mod = this.modules[tabla];
    if (!confirm(`¿Eliminar este ${mod.label}? Esta acción no se puede deshacer.`)) return;
    try {
      await Api.eliminar(tabla, id);
      UI.toast(`${mod.label[0].toUpperCase() + mod.label.slice(1)} eliminado`);
      this.cargarTabla(tabla);
    } catch (e) {
      UI.toast(e.message || "No se pudo eliminar", "error");
    }
  },
};

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("modal-save").addEventListener("click", () => CRUD.guardar());

  Object.keys(CRUD.modules).forEach(tabla => {
    const addBtn = document.getElementById(`btn-add-${tabla}`);
    if (addBtn) addBtn.addEventListener("click", () => CRUD.abrirFormulario(tabla));
    const search = document.getElementById(`search-${tabla}`);
    if (search) search.addEventListener("input", (e) => CRUD.filtrar(tabla, e.target.value));
  });
});