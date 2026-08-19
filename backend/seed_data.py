"""
SIG-Hospital - Generador de datos simulados
=============================================
Genera un dataset realista para todas las tablas del sistema.
Ejecutar:  python seed_data.py
"""
import random
from datetime import datetime, timedelta

from faker import Faker

from database import get_connection, init_db

fake = Faker("es_MX")
random.seed(42)
Faker.seed(42)

# ------------------------------------------------------------------
# Catálogos base
# ------------------------------------------------------------------
ESPECIALIDADES = [
    ("Medicina General", "Consulta y atención primaria"),
    ("Pediatría", "Atención médica infantil"),
    ("Ginecología", "Salud reproductiva femenina"),
    ("Cardiología", "Enfermedades del corazón"),
    ("Traumatología", "Lesiones musculoesqueléticas"),
    ("Dermatología", "Enfermedades de la piel"),
    ("Oftalmología", "Salud visual"),
    ("Neurología", "Sistema nervioso"),
    ("Urgencias", "Atención de emergencias"),
    ("Cirugía General", "Procedimientos quirúrgicos"),
]

AREAS_HOSPITALIZACION = ["Urgencias", "Cirugía", "Pediatría", "UCI", "Medicina Interna"]
ESTADOS_CITA = ["Completada", "Completada", "Completada", "Programada", "Cancelada", "No asistió"]
GRAVEDADES = ["Leve", "Moderada", "Grave"]
METODOS_PAGO = ["Efectivo", "Tarjeta", "Seguro médico", "Transferencia"]

TIPOS_ESTUDIO = ["Hemograma", "Química sanguínea", "Radiografía de tórax", "Ultrasonido", 
                "Electrocardiograma", "Resonancia magnética", "Tomografía", "Biopsia", 
                "Cultivo", "Prueba de esfuerzo"]
RESULTADOS_ESTUDIO = ["Normal", "Anormal", "Pendiente", "Inconcluso"]

ENFERMEDADES = [
    ("Infección respiratoria aguda", "J06.9", "Leve"),
    ("Hipertensión arterial", "I10", "Moderada"),
    ("Diabetes mellitus tipo 2", "E11", "Moderada"),
    ("Gastroenteritis", "A09", "Leve"),
    ("Migraña", "G43", "Leve"),
    ("Fractura de extremidad", "S52", "Grave"),
    ("Asma bronquial", "J45", "Moderada"),
    ("Dermatitis atópica", "L20", "Leve"),
    ("Apendicitis aguda", "K35", "Grave"),
    ("Infección urinaria", "N39.0", "Leve"),
    ("Neumonía", "J18", "Grave"),
    ("Ansiedad generalizada", "F41.1", "Moderada"),
    ("Anemia", "D64.9", "Leve"),
    ("Insuficiencia cardiaca", "I50", "Grave"),
    ("Conjuntivitis", "H10", "Leve"),
    ("Lumbalgia", "M54.5", "Moderada"),
    ("COVID-19", "U07.1", "Moderada"),
    ("Otitis media", "H66", "Leve"),
    ("Preeclampsia", "O14", "Grave"),
    ("Artritis reumatoide", "M06", "Moderada"),
]

MEDICAMENTOS = [
    ("Paracetamol 500mg", "Analgésico", 25),
    ("Ibuprofeno 400mg", "Antiinflamatorio", 35),
    ("Amoxicilina 500mg", "Antibiótico", 60),
    ("Losartán 50mg", "Antihipertensivo", 80),
    ("Metformina 850mg", "Antidiabético", 55),
    ("Omeprazol 20mg", "Antiácido", 40),
    ("Loratadina 10mg", "Antihistamínico", 30),
    ("Salbutamol inhalador", "Broncodilatador", 120),
    ("Diclofenaco 50mg", "Antiinflamatorio", 28),
    ("Cefalexina 500mg", "Antibiótico", 70),
    ("Ácido acetilsalicílico 100mg", "Antiagregante", 22),
    ("Insulina NPH", "Antidiabético", 210),
    ("Furosemida 40mg", "Diurético", 45),
    ("Sertralina 50mg", "Antidepresivo", 95),
    ("Prednisona 20mg", "Corticoesteroide", 38),
    ("Azitromicina 500mg", "Antibiótico", 90),
    ("Enalapril 10mg", "Antihipertensivo", 42),
    ("Ranitidina 150mg", "Antiácido", 26),
    ("Clonazepam 2mg", "Ansiolítico", 65),
    ("Complejo B", "Suplemento", 33),
]

NOMBRES_MED = [fake.first_name() for _ in range(40)]
APELLIDOS_MED = [fake.last_name() for _ in range(40)]

N_PACIENTES = 100
N_MEDICOS = 20
N_CONSULTORIOS = 15
N_CITAS = 220
N_CONSULTAS = 170
N_DIAGNOSTICOS = 170
N_TRATAMIENTOS = 140
N_HOSPITALIZACIONES = 45
N_PAGOS = 200


def fecha_aleatoria(dias_atras=365):
    d = datetime.now() - timedelta(days=random.randint(0, dias_atras))
    return d.strftime("%Y-%m-%d")


def fecha_hora_aleatoria(dias_atras=365):
    d = datetime.now() - timedelta(
        days=random.randint(0, dias_atras),
        hours=random.randint(0, 23),
        minutes=random.choice([0, 15, 30, 45]),
    )
    return d


def seed():
    init_db(reset=True)
    conn = get_connection()
    cur = conn.cursor()

    # -------------------- Especialidades --------------------
    for nombre, desc in ESPECIALIDADES:
        cur.execute(
            "INSERT INTO especialidades (nombre, descripcion) VALUES (?, ?)",
            (nombre, desc),
        )
    conn.commit()
    especialidad_ids = [r["id"] for r in cur.execute("SELECT id FROM especialidades")]

    # -------------------- Consultorios --------------------
    for i in range(N_CONSULTORIOS):
        cur.execute(
            "INSERT INTO consultorios (numero, piso, especialidad_id) VALUES (?, ?, ?)",
            (f"C-{100 + i}", random.randint(1, 4), random.choice(especialidad_ids)),
        )
    conn.commit()
    consultorio_ids = [r["id"] for r in cur.execute("SELECT id FROM consultorios")]

    # -------------------- Medicamentos --------------------
    for nombre, cat, precio in MEDICAMENTOS:
        cur.execute(
            "INSERT INTO medicamentos (nombre, categoria, precio_unitario, stock) VALUES (?, ?, ?, ?)",
            (nombre, cat, precio, random.randint(20, 400)),
        )
    conn.commit()
    medicamento_ids = [r["id"] for r in cur.execute("SELECT id FROM medicamentos")]

    # -------------------- Médicos --------------------
    for i in range(N_MEDICOS):
        genero = random.choice(["M", "F"])
        nombre = fake.first_name_male() if genero == "M" else fake.first_name_female()
        cur.execute(
            """INSERT INTO medicos (nombre, apellido, especialidad_id, cedula, telefono, email, fecha_ingreso, activo)
               VALUES (?, ?, ?, ?, ?, ?, ?, 1)""",
            (
                nombre,
                fake.last_name(),
                random.choice(especialidad_ids),
                f"CED{random.randint(1000000, 9999999)}",
                fake.phone_number(),
                fake.email(),
                fecha_aleatoria(1800),
            ),
        )
    conn.commit()
    medico_rows = list(cur.execute("SELECT id, especialidad_id FROM medicos"))
    medico_ids = [r["id"] for r in medico_rows]
    medico_especialidad = {r["id"]: r["especialidad_id"] for r in medico_rows}

    # -------------------- Pacientes --------------------
    for i in range(N_PACIENTES):
        genero = random.choice(["M", "F"])
        nombre = fake.first_name_male() if genero == "M" else fake.first_name_female()
        edad_dias = random.randint(365, 365 * 90)
        fecha_nac = (datetime.now() - timedelta(days=edad_dias)).strftime("%Y-%m-%d")
        cur.execute(
            """INSERT INTO pacientes (nombre, apellido, genero, fecha_nacimiento, telefono, email, direccion, tipo_sangre, fecha_registro)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                nombre,
                fake.last_name(),
                genero,
                fecha_nac,
                fake.phone_number(),
                fake.email(),
                fake.address().replace("\n", ", "),
                random.choice(["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"]),
                fecha_aleatoria(700),
            ),
        )
    conn.commit()
    paciente_ids = [r["id"] for r in cur.execute("SELECT id FROM pacientes")]

    # -------------------- Citas --------------------
    pacientes_frecuentes = set(random.sample(paciente_ids, k=15))
    citas_por_paciente = {}
    for i in range(N_CITAS):
        if random.random() < 0.4 and pacientes_frecuentes:
            paciente_id = random.choice(list(pacientes_frecuentes))
        else:
            paciente_id = random.choice(paciente_ids)
        medico_id = random.choice(medico_ids)
        consultorio_id = random.choice(consultorio_ids)
        dt = fecha_hora_aleatoria(365)
        estado = random.choice(ESTADOS_CITA)
        cur.execute(
            """INSERT INTO citas (paciente_id, medico_id, consultorio_id, fecha, hora, estado, motivo, fecha_creacion)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                paciente_id,
                medico_id,
                consultorio_id,
                dt.strftime("%Y-%m-%d"),
                dt.strftime("%H:%M"),
                estado,
                random.choice(
                    ["Consulta general", "Seguimiento", "Chequeo de rutina", "Dolor / molestia", "Control de tratamiento"]
                ),
                (dt - timedelta(days=random.randint(1, 10))).strftime("%Y-%m-%d"),
            ),
        )
        citas_por_paciente[paciente_id] = citas_por_paciente.get(paciente_id, 0) + 1
    conn.commit()
    cita_rows = list(
        cur.execute("SELECT id, paciente_id, medico_id, fecha, estado FROM citas WHERE estado = 'Completada'")
    )

    # -------------------- Consultas --------------------
    consultas_creadas = []
    muestra_citas = random.sample(cita_rows, k=min(N_CONSULTAS, len(cita_rows)))
    for c in muestra_citas:
        costo = round(random.uniform(300, 1800), 2)
        cur.execute(
            """INSERT INTO consultas (cita_id, paciente_id, medico_id, fecha, sintomas, notas, costo)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (
                c["id"],
                c["paciente_id"],
                c["medico_id"],
                c["fecha"],
                fake.sentence(nb_words=6),
                fake.sentence(nb_words=10),
                costo,
            ),
        )
        consultas_creadas.append(cur.lastrowid)
    conn.commit()
    consulta_rows = list(cur.execute("SELECT id, paciente_id, fecha FROM consultas"))

    # -------------------- Diagnósticos --------------------
    diagnostico_ids_by_gravedad = []
    muestra_consultas = random.sample(consulta_rows, k=min(N_DIAGNOSTICOS, len(consulta_rows)))
    while len(muestra_consultas) < N_DIAGNOSTICOS:
        muestra_consultas.append(random.choice(consulta_rows))

    for c in muestra_consultas:
        enfermedad, cie10, gravedad = random.choice(ENFERMEDADES)
        cur.execute(
            """INSERT INTO diagnosticos (consulta_id, paciente_id, enfermedad, cie10, gravedad, fecha)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (c["id"], c["paciente_id"], enfermedad, cie10, gravedad, c["fecha"]),
        )
        diagnostico_ids_by_gravedad.append((cur.lastrowid, c["paciente_id"], gravedad))
    conn.commit()

    # -------------------- Tratamientos --------------------
    muestra_diag = random.sample(
        diagnostico_ids_by_gravedad, k=min(N_TRATAMIENTOS, len(diagnostico_ids_by_gravedad))
    )
    while len(muestra_diag) < N_TRATAMIENTOS:
        muestra_diag.append(random.choice(diagnostico_ids_by_gravedad))

    for diag_id, paciente_id, gravedad in muestra_diag:
        duracion = {"Leve": random.randint(3, 7), "Moderada": random.randint(7, 14), "Grave": random.randint(14, 30)}[
            gravedad
        ]
        cur.execute(
            """INSERT INTO tratamientos (diagnostico_id, paciente_id, medicamento_id, dosis, duracion_dias, fecha_inicio)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (
                diag_id,
                paciente_id,
                random.choice(medicamento_ids),
                random.choice(["1 tableta cada 8h", "1 tableta cada 12h", "1 tableta cada 24h", "2 tabletas cada 8h"]),
                duracion,
                fecha_aleatoria(365),
            ),
        )
    conn.commit()

    # -------------------- Hospitalizaciones --------------------
    hosp_ids = []
    for i in range(N_HOSPITALIZACIONES):
        paciente_id = random.choice(paciente_ids)
        medico_id = random.choice(medico_ids)
        ingreso = fecha_hora_aleatoria(300)
        estancia_dias = random.randint(1, 15)
        alta = ingreso + timedelta(days=estancia_dias)
        estado = "Alta" if alta < datetime.now() else "Hospitalizado"
        cur.execute(
            """INSERT INTO hospitalizaciones (paciente_id, medico_id, area, fecha_ingreso, fecha_alta, motivo, costo_diario, estado)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                paciente_id,
                medico_id,
                random.choice(AREAS_HOSPITALIZACION),
                ingreso.strftime("%Y-%m-%d"),
                alta.strftime("%Y-%m-%d") if estado == "Alta" else None,
                random.choice(ENFERMEDADES)[0],
                round(random.uniform(800, 4500), 2),
                estado,
            ),
        )
        hosp_ids.append((cur.lastrowid, paciente_id))
    conn.commit()

    # -------------------- Pagos --------------------
    for i in range(N_PAGOS):
        usar_hosp = random.random() < 0.25 and hosp_ids
        if usar_hosp:
            hosp_id, paciente_id = random.choice(hosp_ids)
            monto = round(random.uniform(3000, 25000), 2)
            cita_id = None
        else:
            cita = random.choice(cita_rows) if cita_rows else None
            hosp_id = None
            if cita:
                paciente_id = cita["paciente_id"]
                cita_id = cita["id"]
            else:
                paciente_id = random.choice(paciente_ids)
                cita_id = None
            monto = round(random.uniform(200, 2200), 2)
        cur.execute(
            """INSERT INTO pagos (paciente_id, cita_id, hospitalizacion_id, monto, metodo_pago, fecha_pago, estado)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (
                paciente_id,
                cita_id,
                hosp_id,
                monto,
                random.choice(METODOS_PAGO),
                fecha_aleatoria(365),
                random.choice(["Pagado", "Pagado", "Pagado", "Pendiente"]),
            ),
        )
    conn.commit()

    # -------------------- Estudios Clínicos --------------------
    for _ in range(80):
        paciente_id = random.choice(paciente_ids)
        medico_id = random.choice(medico_ids)
        fecha_solicitud = fecha_aleatoria(365)
        fecha_resultado = None
        if random.random() > 0.3:
            fecha_resultado = fecha_aleatoria(30)
        
        cur.execute(
            """INSERT INTO estudios_clinicos 
               (paciente_id, tipo_estudio, fecha_solicitud, fecha_resultado, resultado, medico_solicitante_id, notas)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (
                paciente_id,
                random.choice(TIPOS_ESTUDIO),
                fecha_solicitud,
                fecha_resultado,
                random.choice(RESULTADOS_ESTUDIO) if fecha_resultado else None,
                medico_id,
                fake.sentence(nb_words=8)
            )
        )
    conn.commit()
    
    conn.close()

    print("✅ Base de datos poblada con éxito:")
    print(f"   Especialidades: {len(ESPECIALIDADES)}")
    print(f"   Consultorios:   {N_CONSULTORIOS}")
    print(f"   Médicos:        {N_MEDICOS}")
    print(f"   Pacientes:      {N_PACIENTES}")
    print(f"   Citas:          {N_CITAS}")
    print(f"   Consultas:      {len(consultas_creadas)}")
    print(f"   Diagnósticos:   {len(muestra_consultas)}")
    print(f"   Tratamientos:   {len(muestra_diag)}")
    print(f"   Hospitalizaciones: {N_HOSPITALIZACIONES}")
    print(f"   Pagos:          {N_PAGOS}")
    print(f"   Medicamentos:   {len(MEDICAMENTOS)}")
    print(f"   Estudios Clínicos: 80")


if __name__ == "__main__":
    seed()