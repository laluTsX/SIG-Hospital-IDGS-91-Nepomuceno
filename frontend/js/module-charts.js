// ============================================================
// SIG-Hospital — Gráficas por módulo (COMPLETO)
// ============================================================
(function() {
  'use strict';

  function initModuleCharts() {
    if (typeof Charts === 'undefined' && typeof window.Charts === 'undefined') {
      console.warn('Charts no está definido, reintentando en 300ms...');
      setTimeout(initModuleCharts, 300);
      return;
    }

    console.log('✅ Charts disponible, inicializando ModuleCharts...');

    const ChartsLib = typeof window.Charts !== 'undefined' ? window.Charts : Charts;
    const ApiLib = typeof window.Api !== 'undefined' ? window.Api : Api;
    const UILib = typeof window.UI !== 'undefined' ? window.UI : UI;
    const PeriodFilterLib = typeof window.PeriodFilter !== 'undefined' ? window.PeriodFilter : PeriodFilter;
    const PALETTE_Lib = typeof window.PALETTE !== 'undefined' ? window.PALETTE : PALETTE;
    const CHART_COLOR_SEQUENCE_Lib = typeof window.CHART_COLOR_SEQUENCE !== 'undefined' ? window.CHART_COLOR_SEQUENCE : CHART_COLOR_SEQUENCE;

    window.ModuleCharts = {

      _norm(v) {
        if (v === null || v === undefined) return "";
        return String(v).trim();
      },

      countBy(arr, keyFn) {
        const map = new Map();
        arr.forEach(item => {
          const k = this._norm(keyFn(item));
          if (!k) return;
          map.set(k, (map.get(k) || 0) + 1);
        });
        return map;
      },

      mapToSorted(map, topN = null) {
        let entries = [...map.entries()].sort((a, b) => b[1] - a[1]);
        if (topN) entries = entries.slice(0, topN);
        return { labels: entries.map(e => e[0]), data: entries.map(e => e[1]) };
      },

      sum(arr, keyFn) {
        return arr.reduce((acc, item) => acc + (Number(keyFn(item)) || 0), 0);
      },

      bin(values, edges, unitLabel = "") {
        const labels = [];
        const data = new Array(edges.length - 1).fill(0);
        for (let i = 0; i < edges.length - 1; i++) {
          const a = edges[i], b = edges[i + 1];
          labels.push(b === Infinity ? `${a}+ ${unitLabel}`.trim() : `${a}–${b} ${unitLabel}`.trim());
        }
        values.forEach(v => {
          if (v === null || v === undefined || isNaN(v)) return;
          for (let i = 0; i < edges.length - 1; i++) {
            if (v >= edges[i] && v < edges[i + 1]) { data[i]++; return; }
          }
        });
        return { labels, data };
      },

      pct(part, total) {
        if (!total) return 0;
        return ((part / total) * 100).toFixed(0);
      },

      clearCanvas(id, msg) {
        const el = document.getElementById(id);
        if (!el) return;
        const wrap = el.closest(".chart-wrap");
        if (ChartsLib && ChartsLib._destroy) ChartsLib._destroy(id);
        if (wrap) {
          wrap.innerHTML = `<canvas id="${id}"></canvas>`;
        }
        const concId = "conclusion-" + id.replace("chart-", "");
        const conc = document.getElementById(concId);
        if (conc) {
          conc.innerHTML = (UILib && UILib.emptyStateHTML) ? UILib.emptyStateHTML(msg || "No hay datos suficientes para graficar en el periodo seleccionado.") : msg;
        }
      },

      // ------------------------------------------------------------
      // RENDER PRINCIPAL
      // ------------------------------------------------------------
      render(tabla, data) {
        try {
          switch (tabla) {
            case "pacientes": 
              this.pacientes(data); 
              this.pacientesMensual(data); 
              this.pacientesEdad(data); 
              this.pacientesSangre(data);
              break;
            case "medicos": 
              this.medicos(data); 
              this.medicosEstado(data); 
              this.medicosIngresos(data); 
              this.medicosEspecialidadDonut(data);
              break;
            case "citas": 
              this.citas(data); 
              this.citasMes(data); 
              this.citasDia(data); 
              this.citasEstado(data);
              break;
            case "consultas": 
              this.consultas(data); 
              this.consultasMes(data); 
              this.consultasIngresos(data); 
              this.consultasMedico(data);
              break;
            case "diagnosticos": 
              this.diagnosticos(data); 
              this.diagnosticosMes(data); 
              this.diagnosticosGravedad(data); 
              this.diagnosticosEnfermedad(data);
              break;
            case "tratamientos": 
              this.tratamientos(data); 
              this.tratamientosMes(data); 
              this.tratamientosDosis(data); 
              this.tratamientosDuracion(data);
              break;
            case "hospitalizaciones": 
              this.hospitalizaciones(data); 
              this.hospitalizacionesMes(data); 
              this.hospitalizacionesEstancia(data); 
              this.hospitalizacionesEstado(data);
              break;
            case "pagos": 
              this.pagos(data); 
              this.pagosAcumulado(data); 
              this.pagosMetodo(data); 
              this.pagosEstado(data);
              break;
            case "especialidades": this.especialidades(data); break;
            case "consultorios": this.consultorios(data); break;
            case "medicamentos": this.medicamentos(data); break;
            case "estudios_clinicos": this.estudios_clinicos(data); break;
          }
        } catch (e) {
          console.error(`ModuleCharts.render(${tabla}) falló:`, e);
        }
      },

      // ==============================================================
      // PACIENTES — 4 gráficas
      // ==============================================================
      pacientes(data) {
        if (!document.getElementById("chart-pac-genero")) return;
        if (!data.length) { this.clearCanvas("chart-pac-genero"); return; }
        
        const map = this.countBy(data, p => p.genero === "M" ? "Masculino" : p.genero === "F" ? "Femenino" : "No especificado");
        const { labels, data: vals } = this.mapToSorted(map);
        ChartsLib.doughnut("chart-pac-genero", labels, vals, { pie: true });
        const total = vals.reduce((a, b) => a + b, 0);
        document.getElementById("conclusion-pac-genero").innerHTML = UILib.conclusionHTML(
          `Género predominante: <b>${labels[0]}</b> con ${this.pct(vals[0], total)}% (${vals[0]} de ${total} pacientes).`
        );
      },

      pacientesEdad(data) {
        if (!document.getElementById("chart-pac-edad")) return;
        const edades = data.map(p => UILib.edad(p.fecha_nacimiento)).filter(e => e !== null);
        if (!edades.length) { this.clearCanvas("chart-pac-edad"); return; }
        const { labels, data: vals } = this.bin(edades, [0, 10, 20, 30, 40, 50, 60, 70, 80, Infinity], "años");
        ChartsLib.bar("chart-pac-edad", labels, vals, { xTitle: "Rango de edad", yTitle: "Pacientes", thickness: 26 });
        const maxIdx = vals.indexOf(Math.max(...vals));
        const promedio = (edades.reduce((a, b) => a + b, 0) / edades.length).toFixed(0);
        document.getElementById("conclusion-pac-edad").innerHTML = UILib.conclusionHTML(
          `Rango etario más frecuente: <b>${labels[maxIdx]}</b> (${vals[maxIdx]} pacientes). Edad promedio: <b>${promedio} años</b>.`
        );
      },

      pacientesSangre(data) {
        if (!document.getElementById("chart-pac-sangre")) return;
        const map = this.countBy(data, p => p.tipo_sangre);
        if (!map.size) { this.clearCanvas("chart-pac-sangre"); return; }
        const { labels, data: vals } = this.mapToSorted(map);
        ChartsLib.doughnut("chart-pac-sangre", labels, vals);
        const total = vals.reduce((a, b) => a + b, 0);
        document.getElementById("conclusion-pac-sangre").innerHTML = UILib.conclusionHTML(
          `Tipo de sangre más común: <b>${labels[0]}</b> (${this.pct(vals[0], total)}%).`
        );
      },

      pacientesMensual(data) {
        if (!document.getElementById("chart-pac-mensual")) return;
        const map = new Map();
        data.forEach(p => {
          if (!p.fecha_registro) return;
          const mes = p.fecha_registro.substring(0, 7);
          map.set(mes, (map.get(mes) || 0) + 1);
        });
        const meses = [...map.keys()].sort();
        if (!meses.length) { this.clearCanvas("chart-pac-mensual"); return; }
        const nombres = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
        const labels = meses.map(m => {
          const [y, mo] = m.split("-");
          return `${nombres[parseInt(mo)-1]} ${y}`;
        });
        const vals = meses.map(m => map.get(m));
        ChartsLib.line("chart-pac-mensual", labels, vals, {
          label: "Pacientes registrados", xTitle: "Mes", yTitle: "Nuevos pacientes",
          color: PALETTE_Lib.blue
        });
        const maxIdx = vals.indexOf(Math.max(...vals));
        document.getElementById("conclusion-pac-mensual").innerHTML = UILib.conclusionHTML(
          `Mes con más registros: <b>${labels[maxIdx]}</b> (${vals[maxIdx]} pacientes nuevos).`
        );
      },

      // ==============================================================
      // MÉDICOS — 4 gráficas
      // ==============================================================
      medicos(data) {
        if (!document.getElementById("chart-med-especialidad-bar")) return;
        const map = this.countBy(data, m => m.especialidad_nombre);
        if (!map.size) { this.clearCanvas("chart-med-especialidad-bar"); return; }
        const { labels, data: vals } = this.mapToSorted(map);
        ChartsLib.bar("chart-med-especialidad-bar", labels, vals, {
          horizontal: true, thickness: 16, xTitle: "Número de médicos", yTitle: "Especialidad",
        });
        const total = vals.reduce((a, b) => a + b, 0);
        document.getElementById("conclusion-med-especialidad-bar").innerHTML = UILib.conclusionHTML(
          `Especialidad con más médicos: <b>${labels[0]}</b> (${vals[0]} de ${total}, ${this.pct(vals[0], total)}%).`
        );
      },

      medicosEspecialidadDonut(data) {
        if (!document.getElementById("chart-med-especialidad-donut")) return;
        const map = this.countBy(data, m => m.especialidad_nombre);
        if (!map.size) { this.clearCanvas("chart-med-especialidad-donut"); return; }
        const { labels, data: vals } = this.mapToSorted(map);
        ChartsLib.doughnut("chart-med-especialidad-donut", labels, vals);
        document.getElementById("conclusion-med-especialidad-donut").innerHTML = UILib.conclusionHTML(
          `Distribución de ${map.size} especialidades entre ${data.length} médicos.`
        );
      },

      medicosEstado(data) {
        if (!document.getElementById("chart-med-estado")) return;
        const activos = data.filter(m => m.activo == 1).length;
        const inactivos = data.filter(m => m.activo == 0).length;
        ChartsLib.doughnut("chart-med-estado", ["Activos", "Inactivos"], [activos, inactivos]);
        document.getElementById("conclusion-med-estado").innerHTML = UILib.conclusionHTML(
          `<b>${activos} médicos activos</b> y <b>${inactivos} inactivos</b> en el sistema.`
        );
      },

      medicosIngresos(data) {
        if (!document.getElementById("chart-med-ingresos")) return;
        const conc = document.getElementById("conclusion-med-ingresos");
        const qs = PeriodFilterLib.queryString("medicos");
        ApiLib.get(`/api/reportes/demanda_especialidad_general${qs}`)
          .then(datos => {
            if (!datos.length) { this.clearCanvas("chart-med-ingresos"); return; }
            ChartsLib.bar("chart-med-ingresos", datos.map(d => d.especialidad), datos.map(d => d.total_citas), {
              horizontal: true, thickness: 14, xTitle: "Citas atendidas", yTitle: "Especialidad",
              color: PALETTE_Lib.amber
            });
            const top = datos[0];
            conc.innerHTML = UILib.conclusionHTML(
              `<b>${top.especialidad}</b> genera mayor demanda con <b>${top.total_citas} citas</b> (mayor ingreso potencial).`
            );
          }).catch(() => { conc.innerHTML = UILib.emptyStateHTML("No se pudo cargar los ingresos."); });
      },

      // ==============================================================
      // CITAS — 4 gráficas
      // ==============================================================
      citas(data) {
        if (!document.getElementById("chart-citas-motivo")) return;
        const map = this.countBy(data, c => c.motivo);
        if (!map.size) { this.clearCanvas("chart-citas-motivo"); return; }
        const { labels, data: vals } = this.mapToSorted(map, 8);
        ChartsLib.bar("chart-citas-motivo", labels, vals, { horizontal: true, thickness: 16, xTitle: "Citas", yTitle: "Motivo" });
        const total = vals.reduce((a, b) => a + b, 0);
        document.getElementById("conclusion-citas-motivo").innerHTML = UILib.conclusionHTML(
          `Motivo más común: <b>"${labels[0]}"</b> (${this.pct(vals[0], total)}%).`
        );
      },

      citasEstado(data) {
        if (!document.getElementById("chart-citas-estado")) return;
        const map = this.countBy(data, c => c.estado);
        if (!map.size) { this.clearCanvas("chart-citas-estado"); return; }
        const { labels, data: vals } = this.mapToSorted(map);
        ChartsLib.doughnut("chart-citas-estado", labels, vals);
        const total = vals.reduce((a, b) => a + b, 0);
        document.getElementById("conclusion-citas-estado").innerHTML = UILib.conclusionHTML(
          `<b>${this.pct(vals[0], total)}%</b> de citas están en estado <b>${labels[0]}</b>.`
        );
      },

      citasDia(data) {
        if (!document.getElementById("chart-citas-dia")) return;
        const orden = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
        const counts = Object.fromEntries(orden.map(d => [d, 0]));
        data.forEach(c => {
          if (!c.fecha) return;
          const d = new Date(c.fecha + "T00:00:00");
          if (isNaN(d.getTime())) return;
          const dia = orden[d.getDay() === 0 ? 6 : d.getDay() - 1];
          if (counts[dia] !== undefined) counts[dia]++;
        });
        const vals = orden.map(d => counts[d]);
        if (!vals.some(v => v > 0)) { this.clearCanvas("chart-citas-dia"); return; }
        ChartsLib.bar("chart-citas-dia", orden, vals, { xTitle: "Día", yTitle: "Citas", thickness: 26, color: PALETTE_Lib.violet });
        const maxIdx = vals.indexOf(Math.max(...vals));
        document.getElementById("conclusion-citas-dia").innerHTML = UILib.conclusionHTML(
          `<b>${orden[maxIdx]}</b> es el día con más citas (${vals[maxIdx]}).`
        );
      },

      citasMes(data) {
        if (!document.getElementById("chart-citas-mes")) return;
        const map = new Map();
        data.forEach(c => {
          if (!c.fecha) return;
          const mes = c.fecha.substring(0, 7);
          map.set(mes, (map.get(mes) || 0) + 1);
        });
        const meses = [...map.keys()].sort();
        if (!meses.length) { this.clearCanvas("chart-citas-mes"); return; }
        const nombres = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
        const labels = meses.map(m => {
          const [y, mo] = m.split("-");
          return `${nombres[parseInt(mo)-1]} ${y}`;
        });
        const vals = meses.map(m => map.get(m));
        ChartsLib.line("chart-citas-mes", labels, vals, {
          label: "Citas", xTitle: "Mes", yTitle: "Citas", color: PALETTE_Lib.teal
        });
        const maxIdx = vals.indexOf(Math.max(...vals));
        document.getElementById("conclusion-citas-mes").innerHTML = UILib.conclusionHTML(
          `<b>${labels[maxIdx]}</b> fue el mes con más citas (${vals[maxIdx]}).`
        );
      },

      // ==============================================================
      // CONSULTAS — 4 gráficas
      // ==============================================================
      consultas(data) {
        if (!document.getElementById("chart-cons-medico")) return;
        const map = this.countBy(data, c => (c.medico_nombre || c.medico_apellido) ? `Dr(a). ${c.medico_nombre || ""} ${c.medico_apellido || ""}`.trim() : "");
        if (!map.size) { this.clearCanvas("chart-cons-medico"); return; }
        const { labels, data: vals } = this.mapToSorted(map, 10);
        ChartsLib.bar("chart-cons-medico", labels, vals, { horizontal: true, thickness: 16, xTitle: "Consultas", yTitle: "Médico" });
        const total = vals.reduce((a, b) => a + b, 0);
        document.getElementById("conclusion-cons-medico").innerHTML = UILib.conclusionHTML(
          `<b>${labels[0]}</b> atendió más consultas (${this.pct(vals[0], total)}%).`
        );
      },

      consultasMedico(data) {
        if (!document.getElementById("chart-cons-medico-donut")) return;
        // Usamos el mismo canvas pero con donut si existe
        const map = this.countBy(data, c => (c.medico_nombre || c.medico_apellido) ? `Dr(a). ${c.medico_nombre || ""} ${c.medico_apellido || ""}`.trim() : "");
        if (!map.size) { this.clearCanvas("chart-cons-medico-donut"); return; }
        const { labels, data: vals } = this.mapToSorted(map, 8);
        ChartsLib.doughnut("chart-cons-medico-donut", labels, vals);
        document.getElementById("conclusion-cons-medico-donut").innerHTML = UILib.conclusionHTML(
          `Distribución de consultas entre ${map.size} médicos.`
        );
      },

      consultasMes(data) {
        if (!document.getElementById("chart-cons-mes")) return;
        const map = new Map();
        data.forEach(c => {
          if (!c.fecha) return;
          const mes = c.fecha.substring(0, 7);
          map.set(mes, (map.get(mes) || 0) + 1);
        });
        const meses = [...map.keys()].sort();
        if (!meses.length) { this.clearCanvas("chart-cons-mes"); return; }
        const nombres = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
        const labels = meses.map(m => {
          const [y, mo] = m.split("-");
          return `${nombres[parseInt(mo)-1]} ${y}`;
        });
        const vals = meses.map(m => map.get(m));
        ChartsLib.line("chart-cons-mes", labels, vals, {
          label: "Consultas", xTitle: "Mes", yTitle: "Consultas", color: PALETTE_Lib.blue
        });
        const maxIdx = vals.indexOf(Math.max(...vals));
        document.getElementById("conclusion-cons-mes").innerHTML = UILib.conclusionHTML(
          `<b>${labels[maxIdx]}</b> tuvo más consultas (${vals[maxIdx]}).`
        );
      },

      consultasIngresos(data) {
        if (!document.getElementById("chart-cons-ingresos")) return;
        const map = new Map();
        data.forEach(c => {
          if (!c.fecha || !c.costo) return;
          const mes = c.fecha.substring(0, 7);
          map.set(mes, (map.get(mes) || 0) + Number(c.costo));
        });
        const meses = [...map.keys()].sort();
        if (!meses.length) { this.clearCanvas("chart-cons-ingresos"); return; }
        const nombres = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
        const labels = meses.map(m => {
          const [y, mo] = m.split("-");
          return `${nombres[parseInt(mo)-1]} ${y}`;
        });
        const vals = meses.map(m => map.get(m));
        ChartsLib.bar("chart-cons-ingresos", labels, vals.map(v => +v.toFixed(2)), {
          xTitle: "Mes", yTitle: "Ingresos ($)", thickness: 26, color: PALETTE_Lib.green
        });
        const maxIdx = vals.indexOf(Math.max(...vals));
        document.getElementById("conclusion-cons-ingresos").innerHTML = UILib.conclusionHTML(
          `<b>${labels[maxIdx]}</b> generó más ingresos: <b>${UILib.money(vals[maxIdx])}</b>.`
        );
      },

      // ==============================================================
      // DIAGNÓSTICOS — 4 gráficas
      // ==============================================================
      diagnosticos(data) {
        if (!document.getElementById("chart-diag-enfermedad")) return;
        const map = this.countBy(data, d => d.enfermedad);
        if (!map.size) { this.clearCanvas("chart-diag-enfermedad"); return; }
        const { labels, data: vals } = this.mapToSorted(map, 10);
        ChartsLib.bar("chart-diag-enfermedad", labels, vals, { horizontal: true, thickness: 16, xTitle: "Diagnósticos", yTitle: "Enfermedad" });
        const total = vals.reduce((a, b) => a + b, 0);
        document.getElementById("conclusion-diag-enfermedad").innerHTML = UILib.conclusionHTML(
          `<b>${labels[0]}</b> es la enfermedad más frecuente (${this.pct(vals[0], total)}%).`
        );
      },

      diagnosticosEnfermedad(data) {
        if (!document.getElementById("chart-diag-enfermedad-donut")) return;
        const map = this.countBy(data, d => d.enfermedad);
        if (!map.size) { this.clearCanvas("chart-diag-enfermedad-donut"); return; }
        const { labels, data: vals } = this.mapToSorted(map, 8);
        ChartsLib.doughnut("chart-diag-enfermedad-donut", labels, vals);
        document.getElementById("conclusion-diag-enfermedad-donut").innerHTML = UILib.conclusionHTML(
          `Top ${Math.min(8, map.size)} enfermedades más diagnosticadas.`
        );
      },

      diagnosticosGravedad(data) {
        if (!document.getElementById("chart-diag-gravedad")) return;
        const orden = ["Leve", "Moderada", "Grave"];
        const map = this.countBy(data, d => d.gravedad);
        if (!map.size) { this.clearCanvas("chart-diag-gravedad"); return; }
        const labels = orden.filter(o => map.has(o));
        const vals = labels.map(l => map.get(l));
        ChartsLib.doughnut("chart-diag-gravedad", labels, vals);
        const total = vals.reduce((a, b) => a + b, 0);
        document.getElementById("conclusion-diag-gravedad").innerHTML = UILib.conclusionHTML(
          `<b>${labels[0]}</b> es la gravedad más común (${this.pct(vals[0], total)}%). Graves: ${map.get("Grave") || 0}.`
        );
      },

      diagnosticosMes(data) {
        if (!document.getElementById("chart-diag-mes")) return;
        const map = new Map();
        data.forEach(d => {
          if (!d.fecha) return;
          const mes = d.fecha.substring(0, 7);
          map.set(mes, (map.get(mes) || 0) + 1);
        });
        const meses = [...map.keys()].sort();
        if (!meses.length) { this.clearCanvas("chart-diag-mes"); return; }
        const nombres = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
        const labels = meses.map(m => {
          const [y, mo] = m.split("-");
          return `${nombres[parseInt(mo)-1]} ${y}`;
        });
        const vals = meses.map(m => map.get(m));
        ChartsLib.line("chart-diag-mes", labels, vals, {
          label: "Diagnósticos", xTitle: "Mes", yTitle: "Diagnósticos", color: PALETTE_Lib.red
        });
        const maxIdx = vals.indexOf(Math.max(...vals));
        document.getElementById("conclusion-diag-mes").innerHTML = UILib.conclusionHTML(
          `<b>${labels[maxIdx]}</b> tuvo más diagnósticos (${vals[maxIdx]}).`
        );
      },

      // ==============================================================
      // TRATAMIENTOS — 4 gráficas
      // ==============================================================
      tratamientos(data) {
        if (!document.getElementById("chart-trat-medicamento")) return;
        const map = this.countBy(data, t => t.medicamento_nombre);
        if (!map.size) { this.clearCanvas("chart-trat-medicamento"); return; }
        const { labels, data: vals } = this.mapToSorted(map, 10);
        ChartsLib.bar("chart-trat-medicamento", labels, vals, { horizontal: true, thickness: 16, xTitle: "Tratamientos", yTitle: "Medicamento" });
        const total = vals.reduce((a, b) => a + b, 0);
        document.getElementById("conclusion-trat-medicamento").innerHTML = UILib.conclusionHTML(
          `<b>${labels[0]}</b> es el más recetado (${this.pct(vals[0], total)}%).`
        );
      },

      tratamientosDuracion(data) {
        if (!document.getElementById("chart-trat-duracion")) return;
        const duraciones = data.map(t => t.duracion_dias).filter(d => d !== null && d !== undefined && !isNaN(d));
        if (!duraciones.length) { this.clearCanvas("chart-trat-duracion"); return; }
        const { labels, data: vals } = this.bin(duraciones, [0, 4, 8, 15, 31, Infinity], "días");
        ChartsLib.bar("chart-trat-duracion", labels, vals, { xTitle: "Duración", yTitle: "Tratamientos", thickness: 26, color: PALETTE_Lib.blue });
        const maxIdx = vals.indexOf(Math.max(...vals));
        const promedio = (duraciones.reduce((a, b) => a + b, 0) / duraciones.length).toFixed(0);
        document.getElementById("conclusion-trat-duracion").innerHTML = UILib.conclusionHTML(
          `Duración más común: <b>${labels[maxIdx]}</b> (promedio: ${promedio} días).`
        );
      },

      tratamientosDosis(data) {
        if (!document.getElementById("chart-trat-dosis")) return;
        const map = this.countBy(data, t => t.dosis);
        if (!map.size) { this.clearCanvas("chart-trat-dosis"); return; }
        const { labels, data: vals } = this.mapToSorted(map, 8);
        ChartsLib.bar("chart-trat-dosis", labels, vals, { xTitle: "Dosis", yTitle: "Tratamientos", thickness: 26, color: PALETTE_Lib.amber });
        const total = vals.reduce((a, b) => a + b, 0);
        document.getElementById("conclusion-trat-dosis").innerHTML = UILib.conclusionHTML(
          `Dosis más recetada: <b>"${labels[0]}"</b> (${this.pct(vals[0], total)}%).`
        );
      },

      tratamientosMes(data) {
        if (!document.getElementById("chart-trat-mes")) return;
        const map = new Map();
        data.forEach(t => {
          if (!t.fecha_inicio) return;
          const mes = t.fecha_inicio.substring(0, 7);
          map.set(mes, (map.get(mes) || 0) + 1);
        });
        const meses = [...map.keys()].sort();
        if (!meses.length) { this.clearCanvas("chart-trat-mes"); return; }
        const nombres = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
        const labels = meses.map(m => {
          const [y, mo] = m.split("-");
          return `${nombres[parseInt(mo)-1]} ${y}`;
        });
        const vals = meses.map(m => map.get(m));
        ChartsLib.line("chart-trat-mes", labels, vals, {
          label: "Tratamientos", xTitle: "Mes", yTitle: "Nuevos tratamientos", color: PALETTE_Lib.violet
        });
        const maxIdx = vals.indexOf(Math.max(...vals));
        document.getElementById("conclusion-trat-mes").innerHTML = UILib.conclusionHTML(
          `<b>${labels[maxIdx]}</b> inició más tratamientos (${vals[maxIdx]}).`
        );
      },

      // ==============================================================
      // HOSPITALIZACIONES — 4 gráficas
      // ==============================================================
      hospitalizaciones(data) {
        if (!document.getElementById("chart-hosp-area")) return;
        const map = this.countBy(data, h => h.area);
        if (!map.size) { this.clearCanvas("chart-hosp-area"); return; }
        const { labels, data: vals } = this.mapToSorted(map);
        ChartsLib.bar("chart-hosp-area", labels, vals, { xTitle: "Área", yTitle: "Ingresos", thickness: 26, color: PALETTE_Lib.violet });
        const total = vals.reduce((a, b) => a + b, 0);
        document.getElementById("conclusion-hosp-area").innerHTML = UILib.conclusionHTML(
          `<b>${labels[0]}</b> es el área con más ingresos (${this.pct(vals[0], total)}%).`
        );
      },

      hospitalizacionesEstado(data) {
        if (!document.getElementById("chart-hosp-estado")) return;
        const map = this.countBy(data, h => h.estado);
        if (!map.size) { this.clearCanvas("chart-hosp-estado"); return; }
        const { labels, data: vals } = this.mapToSorted(map);
        ChartsLib.doughnut("chart-hosp-estado", labels, vals);
        const total = vals.reduce((a, b) => a + b, 0);
        document.getElementById("conclusion-hosp-estado").innerHTML = UILib.conclusionHTML(
          `<b>${this.pct(vals[0], total)}%</b> de ingresos están en estado <b>${labels[0]}</b>.`
        );
      },

      hospitalizacionesEstancia(data) {
        if (!document.getElementById("chart-hosp-estancia")) return;
        const porArea = {};
        data.forEach(h => {
          if (!h.fecha_ingreso || !h.fecha_alta) return;
          const ing = new Date(h.fecha_ingreso), alta = new Date(h.fecha_alta);
          if (isNaN(ing.getTime()) || isNaN(alta.getTime())) return;
          const dias = Math.max(0, Math.round((alta - ing) / 86400000));
          const area = h.area || "Sin área";
          if (!porArea[area]) porArea[area] = { total: 0, n: 0 };
          porArea[area].total += dias; porArea[area].n++;
        });
        const areas = Object.keys(porArea);
        if (!areas.length) { this.clearCanvas("chart-hosp-estancia", "No hay datos de estancia."); return; }
        const promedios = areas.map(a => +(porArea[a].total / porArea[a].n).toFixed(1));
        ChartsLib.bar("chart-hosp-estancia", areas, promedios, { xTitle: "Área", yTitle: "Días promedio", thickness: 26, color: PALETTE_Lib.red });
        const maxIdx = promedios.indexOf(Math.max(...promedios));
        document.getElementById("conclusion-hosp-estancia").innerHTML = UILib.conclusionHTML(
          `<b>${areas[maxIdx]}</b> tiene la mayor estancia promedio: <b>${promedios[maxIdx]} días</b>.`
        );
      },

      hospitalizacionesMes(data) {
        if (!document.getElementById("chart-hosp-mes")) return;
        const map = new Map();
        data.forEach(h => {
          if (!h.fecha_ingreso) return;
          const mes = h.fecha_ingreso.substring(0, 7);
          map.set(mes, (map.get(mes) || 0) + 1);
        });
        const meses = [...map.keys()].sort();
        if (!meses.length) { this.clearCanvas("chart-hosp-mes"); return; }
        const nombres = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
        const labels = meses.map(m => {
          const [y, mo] = m.split("-");
          return `${nombres[parseInt(mo)-1]} ${y}`;
        });
        const vals = meses.map(m => map.get(m));
        ChartsLib.line("chart-hosp-mes", labels, vals, {
          label: "Ingresos", xTitle: "Mes", yTitle: "Ingresos", color: PALETTE_Lib.blue
        });
        const maxIdx = vals.indexOf(Math.max(...vals));
        document.getElementById("conclusion-hosp-mes").innerHTML = UILib.conclusionHTML(
          `<b>${labels[maxIdx]}</b> tuvo más ingresos (${vals[maxIdx]}).`
        );
      },

      // ==============================================================
      // PAGOS — 4 gráficas
      // ==============================================================
      pagos(data) {
        if (!document.getElementById("chart-pag-monto")) return;
        const map = new Map();
        data.forEach(p => {
          if (!p.fecha_pago || !p.monto) return;
          const mes = p.fecha_pago.substring(0, 7);
          map.set(mes, (map.get(mes) || 0) + Number(p.monto));
        });
        const meses = [...map.keys()].sort();
        if (!meses.length) { this.clearCanvas("chart-pag-monto"); return; }
        const nombres = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
        const labels = meses.map(m => {
          const [y, mo] = m.split("-");
          return `${nombres[parseInt(mo)-1]} ${y}`;
        });
        const vals = meses.map(m => map.get(m));
        ChartsLib.bar("chart-pag-monto", labels, vals.map(v => +v.toFixed(2)), {
          xTitle: "Mes", yTitle: "Monto ($)", thickness: 26, color: PALETTE_Lib.teal
        });
        const maxIdx = vals.indexOf(Math.max(...vals));
        document.getElementById("conclusion-pag-monto").innerHTML = UILib.conclusionHTML(
          `<b>${labels[maxIdx]}</b> registró más ingresos: <b>${UILib.money(vals[maxIdx])}</b>.`
        );
      },

      pagosMetodo(data) {
        if (!document.getElementById("chart-pag-metodo")) return;
        const map = this.countBy(data, p => p.metodo_pago);
        if (!map.size) { this.clearCanvas("chart-pag-metodo"); return; }
        const { labels, data: vals } = this.mapToSorted(map);
        ChartsLib.doughnut("chart-pag-metodo", labels, vals);
        const total = vals.reduce((a, b) => a + b, 0);
        document.getElementById("conclusion-pag-metodo").innerHTML = UILib.conclusionHTML(
          `<b>${labels[0]}</b> es el método más usado (${this.pct(vals[0], total)}%).`
        );
      },

      pagosEstado(data) {
        if (!document.getElementById("chart-pag-estado")) return;
        const map = this.countBy(data, p => p.estado);
        if (!map.size) { this.clearCanvas("chart-pag-estado"); return; }
        const labels = ["Pagado", "Pendiente"].filter(l => map.has(l));
        const vals = labels.map(l => map.get(l));
        ChartsLib.doughnut("chart-pag-estado", labels, vals);
        const total = vals.reduce((a, b) => a + b, 0);
        const pendientes = map.get("Pendiente") || 0;
        const montoPendiente = this.sum(data.filter(p => p.estado === "Pendiente"), p => p.monto);
        document.getElementById("conclusion-pag-estado").innerHTML = UILib.conclusionHTML(
          `<b>${this.pct(pendientes, total)}%</b> pendientes (${UILib.money(montoPendiente)}).`
        );
      },

      pagosAcumulado(data) {
        if (!document.getElementById("chart-pag-acumulado")) return;
        const map = new Map();
        data.forEach(p => {
          if (!p.fecha_pago || !p.monto) return;
          const mes = p.fecha_pago.substring(0, 7);
          map.set(mes, (map.get(mes) || 0) + Number(p.monto));
        });
        const meses = [...map.keys()].sort();
        if (!meses.length) { this.clearCanvas("chart-pag-acumulado"); return; }
        const nombres = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
        const labels = meses.map(m => {
          const [y, mo] = m.split("-");
          return `${nombres[parseInt(mo)-1]} ${y}`;
        });
        let acumulado = 0;
        const vals = meses.map(m => { acumulado += map.get(m); return acumulado; });
        ChartsLib.line("chart-pag-acumulado", labels, vals.map(v => +v.toFixed(2)), {
          label: "Acumulado", xTitle: "Mes", yTitle: "Monto acumulado ($)", color: PALETTE_Lib.green
        });
        const total = vals[vals.length - 1];
        document.getElementById("conclusion-pag-acumulado").innerHTML = UILib.conclusionHTML(
          `Ingreso acumulado total: <b>${UILib.money(total)}</b>.`
        );
      },

      // ==============================================================
      // MÓDULOS DE APOYO
      // ==============================================================
      especialidades(data) {
        if (!document.getElementById("chart-esp-demanda")) return;
        const conc = document.getElementById("conclusion-esp-demanda");
        const qs = PeriodFilterLib.queryString("especialidades");
        ApiLib.get(`/api/reportes/demanda_especialidad_general${qs}`)
          .then(datos => {
            if (!datos.length) { this.clearCanvas("chart-esp-demanda"); return; }
            ChartsLib.bar("chart-esp-demanda", datos.map(d => d.especialidad), datos.map(d => d.total_citas), {
              horizontal: true, thickness: 14, xTitle: "Citas", yTitle: "Especialidad",
            });
            const total = datos.reduce((a, b) => a + b.total_citas, 0);
            const top = datos[0];
            conc.innerHTML = UILib.conclusionHTML(
              `<b>${top.especialidad}</b> tiene mayor demanda (${this.pct(top.total_citas, total)}%).`
            );
          }).catch(() => { conc.innerHTML = UILib.emptyStateHTML("No se pudo cargar."); });

        const map = this.countBy(data, e => e.nombre);
        const { labels, data: vals } = this.mapToSorted(map);
        const conc2 = document.getElementById("conclusion-esp-dist");
        if (!labels.length) { this.clearCanvas("chart-esp-dist"); return; }
        ChartsLib.doughnut("chart-esp-dist", labels, vals);
        conc2.innerHTML = UILib.conclusionHTML(`Total: <b>${data.length} especialidades</b>.`);
      },

      consultorios(data) {
        if (!document.getElementById("chart-cons-uso")) return;
        const qs = PeriodFilterLib.queryString("consultorios");
        const conc = document.getElementById("conclusion-cons-uso");
        ApiLib.get(`/api/reportes/consultorios_uso${qs}`)
          .then(datos => {
            if (!datos.length) { this.clearCanvas("chart-cons-uso"); return; }
            ChartsLib.bar("chart-cons-uso", datos.map(d => `Consultorio ${d.consultorio}`), datos.map(d => d.total_citas), {
              horizontal: true, thickness: 14, xTitle: "Citas", yTitle: "Consultorio",
            });
            const top = datos[0];
            conc.innerHTML = UILib.conclusionHTML(
              `<b>Consultorio ${top.consultorio}</b> es el más usado (${top.total_citas} citas).`
            );
          }).catch(() => { conc.innerHTML = UILib.emptyStateHTML("No se pudo cargar."); });

        const conc2 = document.getElementById("conclusion-cons-ocupacion");
        ApiLib.get(`/api/reportes/consultorios_uso${qs}`)
          .then(datos => {
            if (!datos.length) { this.clearCanvas("chart-cons-ocupacion"); return; }
            ChartsLib.bar("chart-cons-ocupacion", datos.map(d => `Consultorio ${d.consultorio}`), datos.map(d => d.horas_ocupadas_estimadas), {
              xTitle: "Consultorio", yTitle: "Horas ocupadas", thickness: 20, color: PALETTE_Lib.amber
            });
            const total = datos.reduce((a, b) => a + b.horas_ocupadas_estimadas, 0);
            conc2.innerHTML = UILib.conclusionHTML(`Total estimado: <b>${total} horas</b> ocupadas.`);
          }).catch(() => { conc2.innerHTML = UILib.emptyStateHTML("No se pudo cargar."); });
      },

      medicamentos(data) {
        if (!document.getElementById("chart-med-recetados")) return;
        const qs = PeriodFilterLib.queryString("medicamentos");
        const conc = document.getElementById("conclusion-med-recetados");
        ApiLib.get(`/api/reportes/medicamentos_mas_recetados${qs}`)
          .then(datos => {
            if (!datos.length) { this.clearCanvas("chart-med-recetados"); return; }
            ChartsLib.bar("chart-med-recetados", datos.map(d => d.medicamento), datos.map(d => d.veces_recetado), {
              horizontal: true, thickness: 14, xTitle: "Veces recetado", yTitle: "Medicamento",
            });
            const top = datos[0];
            conc.innerHTML = UILib.conclusionHTML(
              `<b>${top.medicamento}</b> es el más recetado (${top.veces_recetado} veces).`
            );
          }).catch(() => { conc.innerHTML = UILib.emptyStateHTML("No se pudo cargar."); });

        const conc2 = document.getElementById("conclusion-med-stock");
        if (!data.length) { this.clearCanvas("chart-med-stock"); return; }
        const sorted = [...data].sort((a, b) => (a.stock || 0) - (b.stock || 0)).slice(0, 8);
        ChartsLib.bar("chart-med-stock", sorted.map(m => m.nombre), sorted.map(m => m.stock || 0), {
          xTitle: "Medicamento", yTitle: "Stock", thickness: 16, color: PALETTE_Lib.red
        });
        const stockBajo = data.filter(m => m.stock !== null && m.stock < 30);
        conc2.innerHTML = UILib.conclusionHTML(
          `<b>${stockBajo.length}</b> medicamentos con stock crítico (<30 unidades).`
        );
      },

      estudios_clinicos(data) {
        if (!document.getElementById("chart-ec-tipo")) return;
        const qs = PeriodFilterLib.queryString("estudios_clinicos");
        const conc = document.getElementById("conclusion-ec-tipo");

        ApiLib.get(`/api/reportes/estudios_clinicos_tipo${qs}`)
          .then(datos => {
            if (!datos.length) { this.clearCanvas("chart-ec-tipo"); return; }
            ChartsLib.doughnut("chart-ec-tipo", datos.map(d => d.tipo_estudio), datos.map(d => d.total));
            const total = datos.reduce((a, b) => a + b.total, 0);
            const top = datos[0];
            conc.innerHTML = UILib.conclusionHTML(
              `<b>${top.tipo_estudio}</b> es el más solicitado (${this.pct(top.total, total)}%).`
            );
          }).catch(() => { conc.innerHTML = UILib.emptyStateHTML("No se pudo cargar."); });

        const conc2 = document.getElementById("conclusion-ec-resultados");
        const resultMap = this.countBy(data, e => e.resultado);
        if (!resultMap.size) { this.clearCanvas("chart-ec-resultados"); }
        else {
          const { labels, data: vals } = this.mapToSorted(resultMap);
          ChartsLib.doughnut("chart-ec-resultados", labels, vals);
          const total = vals.reduce((a, b) => a + b, 0);
          const pendientes = resultMap.get("Pendiente") || 0;
          conc2.innerHTML = UILib.conclusionHTML(
            `<b>${this.pct(pendientes, total)}%</b> pendientes.`
          );
        }

        const conc3 = document.getElementById("conclusion-ec-tendencia");
        ApiLib.get(`/api/reportes/estudios_clinicos_tendencia${qs}`)
          .then(datos => {
            if (!datos.length) { this.clearCanvas("chart-ec-tendencia"); return; }
            const nombres = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
            const labels = datos.map(d => {
              const [y, m] = d.mes.split("-");
              return `${nombres[parseInt(m)-1]} ${y}`;
            });
            ChartsLib.line("chart-ec-tendencia", labels, datos.map(d => d.total), {
              label: "Solicitudes", xTitle: "Mes", yTitle: "Estudios", color: PALETTE_Lib.violet
            });
            const maxIdx = datos.map(d => d.total).indexOf(Math.max(...datos.map(d => d.total)));
            conc3.innerHTML = UILib.conclusionHTML(
              `Pico en <b>${labels[maxIdx]}</b> (${datos[maxIdx].total} estudios).`
            );
          }).catch(() => { conc3.innerHTML = UILib.emptyStateHTML("No se pudo cargar."); });

        const stat = document.getElementById("stat-ec-resumen");
        if (stat) {
          const conResultado = data.filter(e => e.resultado && e.resultado !== "Pendiente").length;
          const tiposDistintos = this.countBy(data, e => e.tipo_estudio).size;
          stat.innerHTML = `
            <div style="display:grid; grid-template-columns: repeat(4,1fr); gap:12px; margin-top:4px;">
              <div style="background:#f8fafc; border-radius:8px; padding:14px 12px; text-align:center; border:1px solid #e2e8f0;">
                <div style="font-size:22px; font-weight:700; color:#0ea99a;">${data.length}</div>
                <div style="font-size:11px; color:#64748b; font-weight:600;">Estudios</div>
              </div>
              <div style="background:#f0fdf4; border-radius:8px; padding:14px 12px; text-align:center; border:1px solid #bbf7d0;">
                <div style="font-size:22px; font-weight:700; color:#16a34a;">${conResultado}</div>
                <div style="font-size:11px; color:#64748b; font-weight:600;">Con resultado</div>
              </div>
              <div style="background:#fefce8; border-radius:8px; padding:14px 12px; text-align:center; border:1px solid #fde68a;">
                <div style="font-size:22px; font-weight:700; color:#ca8a04;">${data.length - conResultado}</div>
                <div style="font-size:11px; color:#64748b; font-weight:600;">Pendientes</div>
              </div>
              <div style="background:#f1f5f9; border-radius:8px; padding:14px 12px; text-align:center; border:1px solid #e2e8f0;">
                <div style="font-size:22px; font-weight:700; color:#7c6fe0;">${tiposDistintos}</div>
                <div style="font-size:11px; color:#64748b; font-weight:600;">Tipos distintos</div>
              </div>
            </div>
          `;
        }
      },
    };

    console.log('✅ ModuleCharts inicializado correctamente');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initModuleCharts);
  } else {
    setTimeout(initModuleCharts, 50);
  }

})();