"""
SIG-Hospital - Capa de acceso a datos (SQLite)
================================================
Define el esquema relacional completo del sistema hospitalario
y utilidades de conexión.
"""
import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hospital.db")

SCHEMA_SQL = """
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS especialidades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    descripcion TEXT
);

CREATE TABLE IF NOT EXISTS consultorios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    numero TEXT NOT NULL,
    piso INTEGER,
    especialidad_id INTEGER,
    FOREIGN KEY (especialidad_id) REFERENCES especialidades(id)
);

CREATE TABLE IF NOT EXISTS medicos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    apellido TEXT NOT NULL,
    especialidad_id INTEGER,
    cedula TEXT,
    telefono TEXT,
    email TEXT,
    fecha_ingreso TEXT,
    activo INTEGER DEFAULT 1,
    FOREIGN KEY (especialidad_id) REFERENCES especialidades(id)
);

CREATE TABLE IF NOT EXISTS pacientes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    apellido TEXT NOT NULL,
    genero TEXT,
    fecha_nacimiento TEXT,
    telefono TEXT,
    email TEXT,
    direccion TEXT,
    tipo_sangre TEXT,
    fecha_registro TEXT
);

CREATE TABLE IF NOT EXISTS citas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    paciente_id INTEGER,
    medico_id INTEGER,
    consultorio_id INTEGER,
    fecha TEXT,
    hora TEXT,
    estado TEXT,
    motivo TEXT,
    fecha_creacion TEXT,
    FOREIGN KEY (paciente_id) REFERENCES pacientes(id),
    FOREIGN KEY (medico_id) REFERENCES medicos(id),
    FOREIGN KEY (consultorio_id) REFERENCES consultorios(id)
);

CREATE TABLE IF NOT EXISTS consultas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cita_id INTEGER,
    paciente_id INTEGER,
    medico_id INTEGER,
    fecha TEXT,
    sintomas TEXT,
    notas TEXT,
    costo REAL,
    FOREIGN KEY (cita_id) REFERENCES citas(id),
    FOREIGN KEY (paciente_id) REFERENCES pacientes(id),
    FOREIGN KEY (medico_id) REFERENCES medicos(id)
);

CREATE TABLE IF NOT EXISTS diagnosticos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    consulta_id INTEGER,
    paciente_id INTEGER,
    enfermedad TEXT,
    cie10 TEXT,
    gravedad TEXT,
    fecha TEXT,
    FOREIGN KEY (consulta_id) REFERENCES consultas(id),
    FOREIGN KEY (paciente_id) REFERENCES pacientes(id)
);

CREATE TABLE IF NOT EXISTS medicamentos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    categoria TEXT,
    precio_unitario REAL,
    stock INTEGER
);

CREATE TABLE IF NOT EXISTS tratamientos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    diagnostico_id INTEGER,
    paciente_id INTEGER,
    medicamento_id INTEGER,
    dosis TEXT,
    duracion_dias INTEGER,
    fecha_inicio TEXT,
    FOREIGN KEY (diagnostico_id) REFERENCES diagnosticos(id),
    FOREIGN KEY (paciente_id) REFERENCES pacientes(id),
    FOREIGN KEY (medicamento_id) REFERENCES medicamentos(id)
);

CREATE TABLE IF NOT EXISTS hospitalizaciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    paciente_id INTEGER,
    medico_id INTEGER,
    area TEXT,
    fecha_ingreso TEXT,
    fecha_alta TEXT,
    motivo TEXT,
    costo_diario REAL,
    estado TEXT,
    FOREIGN KEY (paciente_id) REFERENCES pacientes(id),
    FOREIGN KEY (medico_id) REFERENCES medicos(id)
);

CREATE TABLE IF NOT EXISTS pagos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    paciente_id INTEGER,
    cita_id INTEGER,
    hospitalizacion_id INTEGER,
    monto REAL,
    metodo_pago TEXT,
    fecha_pago TEXT,
    estado TEXT,
    FOREIGN KEY (paciente_id) REFERENCES pacientes(id),
    FOREIGN KEY (cita_id) REFERENCES citas(id),
    FOREIGN KEY (hospitalizacion_id) REFERENCES hospitalizaciones(id)
);

CREATE TABLE IF NOT EXISTS estudios_clinicos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    paciente_id INTEGER,
    tipo_estudio TEXT NOT NULL,
    fecha_solicitud TEXT,
    fecha_resultado TEXT,
    resultado TEXT,
    medico_solicitante_id INTEGER,
    notas TEXT,
    FOREIGN KEY (paciente_id) REFERENCES pacientes(id),
    FOREIGN KEY (medico_solicitante_id) REFERENCES medicos(id)
);
"""


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db(reset: bool = False):
    """Crea el esquema. Si reset=True, borra el archivo previo."""
    if reset and os.path.exists(DB_PATH):
        os.remove(DB_PATH)
    conn = get_connection()
    conn.executescript(SCHEMA_SQL)
    conn.commit()
    conn.close()


def rows_to_dicts(rows):
    return [dict(r) for r in rows]


if __name__ == "__main__":
    init_db(reset=True)
    print(f"Base de datos inicializada en: {DB_PATH}")