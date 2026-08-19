"""
SIG-Hospital: Sistema Integral de Gestión y Análisis Hospitalario
====================================================================
API REST (Flask) — Backend
"""
from datetime import datetime

import pandas as pd
from flask import Flask, jsonify, request
from flask_cors import CORS

import ml_analisis
from database import get_connection, init_db, rows_to_dicts

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}}, supports_credentials=True)

TABLES = {
    "pacientes": ["nombre", "apellido", "genero", "fecha_nacimiento", "telefono", "email", "direccion", "tipo_sangre"],
    "especialidades": ["nombre", "descripcion"],
    "consultorios": ["numero", "piso", "especialidad_id"],
    "medicos": ["nombre", "apellido", "especialidad_id", "cedula", "telefono", "email", "fecha_ingreso", "activo"],
    "citas": ["paciente_id", "medico_id", "consultorio_id", "fecha", "hora", "estado", "motivo"],
    "consultas": ["cita_id", "paciente_id", "medico_id", "fecha", "sintomas", "notas", "costo"],
    "diagnosticos": ["consulta_id", "paciente_id", "enfermedad", "cie10", "gravedad", "fecha"],
    "medicamentos": ["nombre", "categoria", "precio_unitario", "stock"],
    "tratamientos": ["diagnostico_id", "paciente_id", "medicamento_id", "dosis", "duracion_dias", "fecha_inicio"],
    "hospitalizaciones": ["paciente_id", "medico_id", "area", "fecha_ingreso", "fecha_alta", "motivo", "costo_diario", "estado"],
    "pagos": ["paciente_id", "cita_id", "hospitalizacion_id", "monto", "metodo_pago", "fecha_pago", "estado"],
    "estudios_clinicos": ["paciente_id", "tipo_estudio", "fecha_solicitud", "fecha_resultado", "resultado", "medico_solicitante_id", "notas"],
}


# ====================================================================
# HEALTH / INIT
# ====================================================================
@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "message": "SIG-Hospital API activa"}), 200


@app.route("/api/reset_db", methods=["POST"])
def reset_db():
    init_db(reset=False)
    return jsonify({"mensaje": "Esquema verificado/creado"}), 200


# ====================================================================
# CRUD GENÉRICO
# ====================================================================
def _select_enriquecido(tabla):
    joins = {
        "consultorios": """
            SELECT c.*, e.nombre AS especialidad_nombre
            FROM consultorios c LEFT JOIN especialidades e ON c.especialidad_id = e.id
        """,
        "medicos": """
            SELECT m.*, e.nombre AS especialidad_nombre
            FROM medicos m LEFT JOIN especialidades e ON m.especialidad_id = e.id
        """,
        "citas": """
            SELECT ci.*, p.nombre AS paciente_nombre, p.apellido AS paciente_apellido,
                    m.nombre AS medico_nombre, m.apellido AS medico_apellido,
                    co.numero AS consultorio_numero
            FROM citas ci
            LEFT JOIN pacientes p ON ci.paciente_id = p.id
            LEFT JOIN medicos m ON ci.medico_id = m.id
            LEFT JOIN consultorios co ON ci.consultorio_id = co.id
        """,
        "consultas": """
            SELECT co.*, p.nombre AS paciente_nombre, p.apellido AS paciente_apellido,
                    m.nombre AS medico_nombre, m.apellido AS medico_apellido
            FROM consultas co
            LEFT JOIN pacientes p ON co.paciente_id = p.id
            LEFT JOIN medicos m ON co.medico_id = m.id
        """,
        "diagnosticos": """
            SELECT d.*, p.nombre AS paciente_nombre, p.apellido AS paciente_apellido
            FROM diagnosticos d LEFT JOIN pacientes p ON d.paciente_id = p.id
        """,
        "tratamientos": """
            SELECT t.*, med.nombre AS medicamento_nombre, 
                    p.nombre AS paciente_nombre, p.apellido AS paciente_apellido
            FROM tratamientos t
            LEFT JOIN medicamentos med ON t.medicamento_id = med.id
            LEFT JOIN pacientes p ON t.paciente_id = p.id
        """,
        "hospitalizaciones": """
            SELECT h.*, p.nombre AS paciente_nombre, p.apellido AS paciente_apellido,
                    m.nombre AS medico_nombre, m.apellido AS medico_apellido
            FROM hospitalizaciones h
            LEFT JOIN pacientes p ON h.paciente_id = p.id
            LEFT JOIN medicos m ON h.medico_id = m.id
        """,
        "pagos": """
            SELECT pa.*, p.nombre AS paciente_nombre, p.apellido AS paciente_apellido
            FROM pagos pa LEFT JOIN pacientes p ON pa.paciente_id = p.id
        """,
        "estudios_clinicos": """
            SELECT ec.*, 
                    p.nombre AS paciente_nombre, p.apellido AS paciente_apellido,
                    m.nombre AS medico_nombre, m.apellido AS medico_apellido
            FROM estudios_clinicos ec
            LEFT JOIN pacientes p ON ec.paciente_id = p.id
            LEFT JOIN medicos m ON ec.medico_solicitante_id = m.id
        """,
    }
    return joins.get(tabla, f"SELECT * FROM {tabla}")


ALIAS_PRINCIPAL = {
    "consultorios": "c",
    "medicos": "m",
    "citas": "ci",
    "consultas": "co",
    "diagnosticos": "d",
    "tratamientos": "t",
    "hospitalizaciones": "h",
    "pagos": "pa",
    "estudios_clinicos": "ec",
}

CAMPO_FECHA_TABLA = {
    "pacientes": "fecha_registro",
    "medicos": "fecha_ingreso",
    "citas": "fecha",
    "consultas": "fecha",
    "diagnosticos": "fecha",
    "tratamientos": "fecha_inicio",
    "hospitalizaciones": "fecha_ingreso",
    "pagos": "fecha_pago",
    "estudios_clinicos": "fecha_solicitud",
}


@app.route("/api/<tabla>", methods=["GET"])
def listar(tabla):
    if tabla not in TABLES:
        return jsonify({"error": "Tabla no válida"}), 404
    try:
        conn = get_connection()
        limit = request.args.get("limit", type=int)
        desde = request.args.get("desde") or None
        hasta = request.args.get("hasta") or None
        alias = ALIAS_PRINCIPAL.get(tabla)
        order_col = f"{alias}.id" if alias else "id"
        query = _select_enriquecido(tabla)
        params = []
        campo_fecha = CAMPO_FECHA_TABLA.get(tabla)
        if campo_fecha and (desde or hasta):
            campo_calificado = f"{alias}.{campo_fecha}" if alias else campo_fecha
            if desde:
                query += f" WHERE {campo_calificado} >= ?"
                params.append(desde)
                if hasta:
                    query += f" AND {campo_calificado} <= ?"
                    params.append(hasta)
            elif hasta:
                query += f" WHERE {campo_calificado} <= ?"
                params.append(hasta)
        query += f" ORDER BY {order_col} DESC"
        if limit:
            query += f" LIMIT {limit}"
        rows = conn.execute(query, params).fetchall()
        conn.close()
        return jsonify(rows_to_dicts(rows)), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/<tabla>/rango_fechas", methods=["GET"])
def rango_fechas_tabla(tabla):
    campo = CAMPO_FECHA_TABLA.get(tabla)
    if not campo:
        return jsonify({"min_fecha": None, "max_fecha": None}), 200
    conn = get_connection()
    row = conn.execute(
        f"SELECT MIN({campo}) mn, MAX({campo}) mx FROM {tabla} WHERE {campo} IS NOT NULL"
    ).fetchone()
    conn.close()
    return jsonify({"min_fecha": row["mn"], "max_fecha": row["mx"]}), 200


@app.route("/api/<tabla>/<int:id_>", methods=["GET"])
def obtener(tabla, id_):
    if tabla not in TABLES:
        return jsonify({"error": "Tabla no válida"}), 404
    conn = get_connection()
    row = conn.execute(f"SELECT * FROM {tabla} WHERE id = ?", (id_,)).fetchone()
    conn.close()
    if not row:
        return jsonify({"error": "No encontrado"}), 404
    return jsonify(dict(row)), 200


@app.route("/api/<tabla>", methods=["POST"])
def crear(tabla):
    if tabla not in TABLES:
        return jsonify({"error": "Tabla no válida"}), 404
    data = request.json or {}
    campos = TABLES[tabla]
    valores = [data.get(c) for c in campos]
    if tabla == "citas" and "fecha_creacion" not in data:
        campos = campos + ["fecha_creacion"]
        valores = valores + [datetime.now().strftime("%Y-%m-%d")]
    placeholders = ", ".join(["?"] * len(campos))
    try:
        conn = get_connection()
        cur = conn.cursor()
        cur.execute(
            f"INSERT INTO {tabla} ({', '.join(campos)}) VALUES ({placeholders})", valores
        )
        conn.commit()
        nuevo_id = cur.lastrowid
        conn.close()
        return jsonify({"mensaje": "Creado", "id": nuevo_id}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/<tabla>/<int:id_>", methods=["PUT"])
def actualizar(tabla, id_):
    if tabla not in TABLES:
        return jsonify({"error": "Tabla no válida"}), 404
    data = request.json or {}
    campos = [c for c in TABLES[tabla] if c in data]
    if not campos:
        return jsonify({"error": "Sin campos para actualizar"}), 400
    valores = [data[c] for c in campos] + [id_]
    set_clause = ", ".join([f"{c} = ?" for c in campos])
    try:
        conn = get_connection()
        conn.execute(f"UPDATE {tabla} SET {set_clause} WHERE id = ?", valores)
        conn.commit()
        conn.close()
        return jsonify({"mensaje": "Actualizado"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/<tabla>/<int:id_>", methods=["DELETE"])
def eliminar(tabla, id_):
    if tabla not in TABLES:
        return jsonify({"error": "Tabla no válida"}), 404
    try:
        conn = get_connection()
        conn.execute(f"DELETE FROM {tabla} WHERE id = ?", (id_,))
        conn.commit()
        conn.close()
        return jsonify({"mensaje": "Eliminado"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ====================================================================
# REPORTES E INDICADORES
# ====================================================================
def _rango_fechas_args():
    desde = request.args.get("desde") or None
    hasta = request.args.get("hasta") or None
    return desde, hasta


def _clausula_rango(campo, desde, hasta, params):
    clausula = ""
    if desde:
        clausula += f" AND {campo} >= ?"
        params.append(desde)
    if hasta:
        clausula += f" AND {campo} <= ?"
        params.append(hasta)
    return clausula


@app.route("/api/reportes/rango_fechas", methods=["GET"])
def rango_fechas_disponible():
    conn = get_connection()
    fuentes = [
        ("citas", "fecha"), ("consultas", "fecha"), ("diagnosticos", "fecha"),
        ("pagos", "fecha_pago"), ("hospitalizaciones", "fecha_ingreso"),
        ("estudios_clinicos", "fecha_solicitud"),
    ]
    minimos, maximos = [], []
    for tabla, campo in fuentes:
        row = conn.execute(f"SELECT MIN({campo}) mn, MAX({campo}) mx FROM {tabla} WHERE {campo} IS NOT NULL").fetchone()
        if row["mn"]:
            minimos.append(row["mn"])
            maximos.append(row["mx"])
    conn.close()
    return jsonify({
        "min_fecha": min(minimos) if minimos else None,
        "max_fecha": max(maximos) if maximos else None,
    }), 200


@app.route("/api/reportes/kpis", methods=["GET"])
def kpis():
    desde, hasta = _rango_fechas_args()
    conn = get_connection()

    params_c = []
    clausula_c = _clausula_rango("fecha", desde, hasta, params_c)
    total_citas = conn.execute(f"SELECT COUNT(*) c FROM citas WHERE 1=1{clausula_c}", params_c).fetchone()["c"]
    params_cc = list(params_c)
    citas_canceladas = conn.execute(
        f"SELECT COUNT(*) c FROM citas WHERE estado IN ('Cancelada','No asistió'){clausula_c}", params_cc
    ).fetchone()["c"]

    params_p = []
    clausula_p = _clausula_rango("fecha_pago", desde, hasta, params_p)
    ingresos_totales = conn.execute(
        f"SELECT COALESCE(SUM(monto),0) s FROM pagos WHERE estado = 'Pagado'{clausula_p}", params_p
    ).fetchone()["s"]
    params_pp = []
    clausula_pp = _clausula_rango("fecha_pago", desde, hasta, params_pp)
    pagos_pendientes = conn.execute(
        f"SELECT COALESCE(SUM(monto),0) s FROM pagos WHERE estado = 'Pendiente'{clausula_pp}", params_pp
    ).fetchone()["s"]

    total_pacientes = conn.execute("SELECT COUNT(*) c FROM pacientes").fetchone()["c"]
    total_medicos = conn.execute("SELECT COUNT(*) c FROM medicos").fetchone()["c"]
    citas_hoy = conn.execute(
        "SELECT COUNT(*) c FROM citas WHERE fecha = ?", (datetime.now().strftime("%Y-%m-%d"),)
    ).fetchone()["c"]
    hospitalizados = conn.execute(
        "SELECT COUNT(*) c FROM hospitalizaciones WHERE estado = 'Hospitalizado'"
    ).fetchone()["c"]
    conn.close()
    tasa_cancelacion = round((citas_canceladas / total_citas) * 100, 1) if total_citas else 0
    return jsonify(
        {
            "total_pacientes": total_pacientes,
            "total_medicos": total_medicos,
            "citas_hoy": citas_hoy,
            "hospitalizados_actualmente": hospitalizados,
            "ingresos_totales": round(ingresos_totales, 2),
            "pagos_pendientes": round(pagos_pendientes, 2),
            "tasa_cancelacion_pct": tasa_cancelacion,
            "total_citas": total_citas,
            "citas_canceladas": citas_canceladas,
            "periodo": {"desde": desde, "hasta": hasta},
        }
    ), 200


@app.route("/api/reportes/demanda_especialidad", methods=["GET"])
def demanda_especialidad():
    desde, hasta = _rango_fechas_args()
    params = []
    clausula = _clausula_rango("ci.fecha", desde, hasta, params)
    conn = get_connection()
    rows = conn.execute(
        f"""SELECT e.nombre AS especialidad, COUNT(ci.id) AS total_citas
            FROM citas ci
            JOIN medicos m ON ci.medico_id = m.id
            JOIN especialidades e ON m.especialidad_id = e.id
            WHERE 1=1{clausula}
            GROUP BY e.nombre ORDER BY total_citas DESC""",
        params,
    ).fetchall()
    conn.close()
    return jsonify(rows_to_dicts(rows)), 200


@app.route("/api/reportes/demanda_especialidad_general", methods=["GET"])
def demanda_especialidad_general():
    desde, hasta = _rango_fechas_args()
    params = []
    clausula = _clausula_rango("c.fecha", desde, hasta, params)
    conn = get_connection()
    rows = conn.execute(
        f"""SELECT e.nombre AS especialidad, COUNT(c.id) AS total_citas,
                    COUNT(DISTINCT c.paciente_id) AS pacientes_unicos
            FROM citas c
            JOIN medicos m ON c.medico_id = m.id
            JOIN especialidades e ON m.especialidad_id = e.id
            WHERE 1=1{clausula}
            GROUP BY e.nombre ORDER BY total_citas DESC""",
        params,
    ).fetchall()
    conn.close()
    return jsonify(rows_to_dicts(rows)), 200


@app.route("/api/reportes/horarios_saturacion", methods=["GET"])
def horarios_saturacion():
    desde, hasta = _rango_fechas_args()
    params = []
    clausula = _clausula_rango("fecha", desde, hasta, params)
    conn = get_connection()
    rows = conn.execute(f"SELECT hora, estado FROM citas WHERE 1=1{clausula}", params).fetchall()
    conn.close()
    conteo = {}
    for r in rows:
        hora = (r["hora"] or "00:00").split(":")[0]
        conteo[hora] = conteo.get(hora, 0) + 1
    data = [{"hora": f"{h}:00", "total_citas": v} for h, v in sorted(conteo.items(), key=lambda x: int(x[0]))]
    return jsonify(data), 200


@app.route("/api/reportes/tendencia_citas", methods=["GET"])
def tendencia_citas():
    desde, hasta = _rango_fechas_args()
    params = []
    clausula = _clausula_rango("fecha", desde, hasta, params)
    conn = get_connection()
    rows = conn.execute(
        f"""SELECT fecha, COUNT(*) AS total FROM citas WHERE 1=1{clausula} GROUP BY fecha ORDER BY fecha""",
        params,
    ).fetchall()
    conn.close()
    return jsonify(rows_to_dicts(rows)), 200


@app.route("/api/reportes/heatmap_citas", methods=["GET"])
def heatmap_citas():
    desde, hasta = _rango_fechas_args()
    params = []
    clausula = _clausula_rango("fecha", desde, hasta, params)
    conn = get_connection()
    rows = conn.execute(f"SELECT fecha, hora FROM citas WHERE 1=1{clausula}", params).fetchall()
    conn.close()

    dias = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]
    bloques = ["00-06", "06-09", "09-12", "12-15", "15-18", "18-21", "21-24"]
    matriz = [[0 for _ in bloques] for _ in dias]

    for r in rows:
        try:
            dt = datetime.strptime(r["fecha"], "%Y-%m-%d")
            dia_idx = dt.weekday()
            hora = int((r["hora"] or "00:00").split(":")[0])
            if hora < 6:
                bloque_idx = 0
            elif hora < 9:
                bloque_idx = 1
            elif hora < 12:
                bloque_idx = 2
            elif hora < 15:
                bloque_idx = 3
            elif hora < 18:
                bloque_idx = 4
            elif hora < 21:
                bloque_idx = 5
            else:
                bloque_idx = 6
            matriz[dia_idx][bloque_idx] += 1
        except Exception:
            continue

    return jsonify({"dias": dias, "bloques": bloques, "matriz": matriz}), 200


@app.route("/api/reportes/dispersion_pacientes", methods=["GET"])
def dispersion_pacientes():
    desde, hasta = _rango_fechas_args()
    params_citas = []
    clausula_citas = _clausula_rango("c.fecha", desde, hasta, params_citas)
    params_pagos = []
    clausula_pagos = _clausula_rango("pa.fecha_pago", desde, hasta, params_pagos)

    conn = get_connection()
    query = f"""
        SELECT p.id, p.nombre, p.apellido, p.fecha_nacimiento,
                (SELECT COUNT(*) FROM citas c WHERE c.paciente_id = p.id{clausula_citas}) AS num_citas,
                (SELECT COALESCE(SUM(monto),0) FROM pagos pa WHERE pa.paciente_id = p.id AND pa.estado='Pagado'{clausula_pagos}) AS gasto_total
        FROM pacientes p
    """
    rows = conn.execute(query, params_citas + params_pagos).fetchall()
    conn.close()

    resultado = []
    for r in rows:
        r = dict(r)
        if r["fecha_nacimiento"]:
            edad = (datetime.now() - datetime.strptime(r["fecha_nacimiento"], "%Y-%m-%d")).days // 365
        else:
            edad = None
        if r["num_citas"] and r["num_citas"] > 0:
            resultado.append({
                "paciente": f"{r['nombre']} {r['apellido']}",
                "edad": edad,
                "num_citas": r["num_citas"],
                "gasto_total": round(r["gasto_total"], 2),
            })
    return jsonify(resultado), 200


@app.route("/api/reportes/frecuencia_enfermedades", methods=["GET"])
def frecuencia_enfermedades():
    desde, hasta = _rango_fechas_args()
    params = []
    clausula = _clausula_rango("fecha", desde, hasta, params)
    conn = get_connection()
    rows = conn.execute(
        f"""SELECT enfermedad, gravedad, COUNT(*) AS total
            FROM diagnosticos WHERE 1=1{clausula} GROUP BY enfermedad, gravedad ORDER BY total DESC LIMIT 15""",
        params,
    ).fetchall()
    conn.close()
    return jsonify(rows_to_dicts(rows)), 200


@app.route("/api/reportes/pacientes_frecuentes", methods=["GET"])
def pacientes_frecuentes():
    desde, hasta = _rango_fechas_args()
    params = []
    clausula = _clausula_rango("ci.fecha", desde, hasta, params)
    conn = get_connection()
    rows = conn.execute(
        f"""SELECT p.id, p.nombre, p.apellido, COUNT(ci.id) AS num_citas
            FROM citas ci JOIN pacientes p ON ci.paciente_id = p.id
            WHERE 1=1{clausula}
            GROUP BY p.id ORDER BY num_citas DESC LIMIT 10""",
        params,
    ).fetchall()
    conn.close()
    return jsonify(rows_to_dicts(rows)), 200


@app.route("/api/reportes/uso_medicamentos", methods=["GET"])
def uso_medicamentos():
    desde, hasta = _rango_fechas_args()
    params = []
    clausula = _clausula_rango("t.fecha_inicio", desde, hasta, params)
    conn = get_connection()
    rows = conn.execute(
        f"""SELECT med.nombre, med.categoria, COUNT(t.id) AS veces_recetado
            FROM tratamientos t JOIN medicamentos med ON t.medicamento_id = med.id
            WHERE 1=1{clausula}
            GROUP BY med.nombre ORDER BY veces_recetado DESC LIMIT 10""",
        params,
    ).fetchall()
    conn.close()
    return jsonify(rows_to_dicts(rows)), 200


@app.route("/api/reportes/medicamentos_mas_recetados", methods=["GET"])
def medicamentos_mas_recetados():
    desde, hasta = _rango_fechas_args()
    params = []
    clausula = _clausula_rango("t.fecha_inicio", desde, hasta, params)
    conn = get_connection()
    rows = conn.execute(
        f"""SELECT med.nombre AS medicamento, med.categoria, COUNT(t.id) AS veces_recetado
            FROM tratamientos t
            JOIN medicamentos med ON t.medicamento_id = med.id
            WHERE 1=1{clausula}
            GROUP BY med.nombre ORDER BY veces_recetado DESC LIMIT 10""",
        params,
    ).fetchall()
    conn.close()
    return jsonify(rows_to_dicts(rows)), 200


@app.route("/api/reportes/ocupacion_hospitalaria", methods=["GET"])
def ocupacion_hospitalaria():
    desde, hasta = _rango_fechas_args()
    params = []
    clausula = _clausula_rango("fecha_ingreso", desde, hasta, params)
    conn = get_connection()
    rows = conn.execute(
        f"""SELECT area, estado, COUNT(*) AS total FROM hospitalizaciones WHERE 1=1{clausula} GROUP BY area, estado""",
        params,
    ).fetchall()
    conn.close()
    return jsonify(rows_to_dicts(rows)), 200


@app.route("/api/reportes/cancelaciones", methods=["GET"])
def cancelaciones():
    desde, hasta = _rango_fechas_args()
    params = []
    clausula = _clausula_rango("fecha", desde, hasta, params)
    conn = get_connection()
    rows = conn.execute(
        f"""SELECT estado, COUNT(*) AS total FROM citas WHERE 1=1{clausula} GROUP BY estado""", params
    ).fetchall()
    conn.close()
    return jsonify(rows_to_dicts(rows)), 200


@app.route("/api/reportes/costos_mensuales", methods=["GET"])
def costos_mensuales():
    desde, hasta = _rango_fechas_args()
    params = []
    clausula = _clausula_rango("fecha_pago", desde, hasta, params)
    conn = get_connection()
    rows = conn.execute(
        f"""SELECT substr(fecha_pago,1,7) AS mes, SUM(monto) AS total, COUNT(*) AS num_pagos
            FROM pagos WHERE estado = 'Pagado'{clausula} GROUP BY mes ORDER BY mes""",
        params,
    ).fetchall()
    conn.close()
    return jsonify(rows_to_dicts(rows)), 200


@app.route("/api/reportes/metodos_pago", methods=["GET"])
def metodos_pago():
    desde, hasta = _rango_fechas_args()
    params = []
    clausula = _clausula_rango("fecha_pago", desde, hasta, params)
    conn = get_connection()
    rows = conn.execute(
        f"""SELECT metodo_pago, COUNT(*) AS total, SUM(monto) AS monto_total
            FROM pagos WHERE estado = 'Pagado'{clausula} GROUP BY metodo_pago ORDER BY total DESC""",
        params,
    ).fetchall()
    conn.close()
    return jsonify(rows_to_dicts(rows)), 200


@app.route("/api/reportes/tipo_sangre", methods=["GET"])
def tipo_sangre():
    conn = get_connection()
    rows = conn.execute(
        """SELECT tipo_sangre, COUNT(*) AS total FROM pacientes
            WHERE tipo_sangre IS NOT NULL GROUP BY tipo_sangre ORDER BY total DESC"""
    ).fetchall()
    conn.close()
    return jsonify(rows_to_dicts(rows)), 200


@app.route("/api/reportes/consultorios_uso", methods=["GET"])
def consultorios_uso():
    desde, hasta = _rango_fechas_args()
    params = []
    clausula = _clausula_rango("c.fecha", desde, hasta, params)
    conn = get_connection()
    rows = conn.execute(
        f"""SELECT co.numero AS consultorio, 
                    COUNT(c.id) AS total_citas,
                    ROUND(COUNT(c.id) * 0.5, 1) AS horas_ocupadas_estimadas
            FROM citas c
            JOIN consultorios co ON c.consultorio_id = co.id
            WHERE 1=1{clausula}
            GROUP BY co.numero ORDER BY total_citas DESC""",
        params,
    ).fetchall()
    conn.close()
    return jsonify(rows_to_dicts(rows)), 200


@app.route("/api/reportes/estudios_clinicos_tipo", methods=["GET"])
def estudios_clinicos_tipo():
    desde, hasta = _rango_fechas_args()
    params = []
    clausula = _clausula_rango("fecha_solicitud", desde, hasta, params)
    conn = get_connection()
    rows = conn.execute(
        f"""SELECT tipo_estudio, COUNT(*) AS total
            FROM estudios_clinicos
            WHERE 1=1{clausula}
            GROUP BY tipo_estudio ORDER BY total DESC""",
        params,
    ).fetchall()
    conn.close()
    return jsonify(rows_to_dicts(rows)), 200


@app.route("/api/reportes/estudios_clinicos_tendencia", methods=["GET"])
def estudios_clinicos_tendencia():
    desde, hasta = _rango_fechas_args()
    params = []
    clausula = _clausula_rango("fecha_solicitud", desde, hasta, params)
    conn = get_connection()
    rows = conn.execute(
        f"""SELECT substr(fecha_solicitud,1,7) AS mes, COUNT(*) AS total
            FROM estudios_clinicos
            WHERE 1=1{clausula}
            GROUP BY mes ORDER BY mes""",
        params,
    ).fetchall()
    conn.close()
    return jsonify(rows_to_dicts(rows)), 200


@app.route("/api/reportes/estudios_clinicos_resultados", methods=["GET"])
def estudios_clinicos_resultados():
    desde, hasta = _rango_fechas_args()
    params = []
    clausula = _clausula_rango("fecha_resultado", desde, hasta, params)
    conn = get_connection()
    rows = conn.execute(
        f"""SELECT resultado, COUNT(*) AS total
            FROM estudios_clinicos
            WHERE resultado IS NOT NULL AND 1=1{clausula}
            GROUP BY resultado ORDER BY total DESC""",
        params,
    ).fetchall()
    conn.close()
    return jsonify(rows_to_dicts(rows)), 200


# ====================================================================
# UNIDAD III — ANÁLISIS SUPERVISADO
# ====================================================================
@app.route("/api/ml/regresion_costo", methods=["POST"])
def api_regresion_costo():
    algoritmo = (request.json or {}).get("algoritmo", "lineal")
    conn = get_connection()
    df = pd.read_sql_query(
        """SELECT h.*, 
                    CAST(julianday(COALESCE(h.fecha_alta, date('now'))) - julianday(h.fecha_ingreso) AS INTEGER) AS dias_estancia,
                    p.fecha_nacimiento
            FROM hospitalizaciones h
            JOIN pacientes p ON h.paciente_id = p.id""",
        conn,
    )
    conn.close()
    if not df.empty:
        df["edad"] = df["fecha_nacimiento"].apply(
            lambda f: (datetime.now() - datetime.strptime(f, "%Y-%m-%d")).days // 365 if f else None
        )
        df.loc[df["dias_estancia"] < 1, "dias_estancia"] = 1
    resultado = ml_analisis.regresion_costo_hospitalizacion(df, algoritmo=algoritmo)
    return jsonify(resultado), (400 if "error" in resultado else 200)


@app.route("/api/ml/clasificacion_gravedad", methods=["POST"])
def api_clasificacion_gravedad():
    algoritmo = (request.json or {}).get("algoritmo", "random_forest")
    conn = get_connection()
    df = pd.read_sql_query(
        """SELECT d.gravedad, p.genero, p.fecha_nacimiento, p.id AS paciente_id
        FROM diagnosticos d JOIN pacientes p ON d.paciente_id = p.id""",
        conn,
    )
    consultas_previas = pd.read_sql_query(
        "SELECT paciente_id, COUNT(*) AS num_consultas_previas FROM consultas GROUP BY paciente_id", conn
    )
    conn.close()
    if not df.empty:
        df["edad"] = df["fecha_nacimiento"].apply(
            lambda f: (datetime.now() - datetime.strptime(f, "%Y-%m-%d")).days // 365 if f else None
        )
        df = df.merge(consultas_previas, on="paciente_id", how="left")
        df["num_consultas_previas"] = df["num_consultas_previas"].fillna(0)
    resultado = ml_analisis.clasificacion_gravedad(df, algoritmo=algoritmo)
    return jsonify(resultado), (400 if "error" in resultado else 200)


# ====================================================================
# UNIDAD IV — ANÁLISIS NO SUPERVISADO
# ====================================================================
@app.route("/api/ml/segmentacion_pacientes", methods=["POST"])
def api_segmentacion_pacientes():
    conn = get_connection()
    df = pd.read_sql_query(
        """SELECT p.id, p.fecha_nacimiento,
                (SELECT COUNT(*) FROM citas c WHERE c.paciente_id = p.id) AS num_citas,
                (SELECT COALESCE(SUM(monto),0) FROM pagos pa WHERE pa.paciente_id = p.id) AS gasto_total
        FROM pacientes p""",
        conn,
    )
    conn.close()
    if not df.empty:
        df["edad"] = df["fecha_nacimiento"].apply(
            lambda f: (datetime.now() - datetime.strptime(f, "%Y-%m-%d")).days // 365 if f else None
        )
    resultado = ml_analisis.segmentacion_pacientes(df)
    return jsonify(resultado), (400 if "error" in resultado else 200)


if __name__ == "__main__":
    init_db(reset=False)
    print("🏥 SIG-Hospital API → http://0.0.0.0:5000")
    app.run(host="0.0.0.0", port=5000, debug=False)