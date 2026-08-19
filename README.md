# SIG-Hospital
### Sistema Integral de Gestión y Análisis Hospitalario

Proyecto final — Extracción del Conocimiento en Bases de Datos (9° cuatrimestre).
Cubre el caso de estudio de gestión hospitalaria y aplica las 5 unidades de la
secuencia didáctica: introducción al análisis de datos, preparación de datos,
análisis supervisado, análisis no supervisado, y presentación/visualización.


## 1. Estructura del proyecto

```
sig-hospital/
├── backend/                 # API REST en Python (Flask + SQLite)
│   ├── app.py                # Endpoints CRUD, reportes y modelos ML
│   ├── database.py           # Esquema de la base de datos (11 tablas)
│   ├── seed_data.py          # Generador de datos simulados (100+ registros)
│   ├── ml_analisis.py        # Regresión, clasificación, clustering (Unidades III y IV)
│   └── requirements.txt
│
└── frontend/                 # Dashboard en JavaScript (vanilla, sin frameworks)
    ├── index.html
    ├── css/styles.css
    └── js/
        ├── config.js          # URL de la API y paleta de colores
        ├── api.js              # Cliente HTTP hacia el backend
        ├── ui.js                # Utilidades de interfaz (toasts, badges, modal)
        ├── charts.js            # Fábrica de gráficos (Chart.js)
        ├── crud.js               # CRUD genérico para los módulos
        ├── dashboard.js           # Panel principal (KPIs + gráficos)
        ├── reportes.js             # Unidad V — indicadores agregados
        ├── ml.js                    # Unidades III y IV — modelos de ML
        ├── main.js                   # Router / inicialización
        └── vendor/chart.umd.js       # Chart.js 
```

## 2. Requisitos

- Python 3.10+
- Un navegador moderno (Chrome, Edge, Firefox)
- No se requiere Node.js ni instalar nada en el frontend: es HTML/CSS/JS puro.

## 3. Instalación y ejecución

### Paso 1 — Backend

```bash
cd backend
pip install -r requirements.txt

# Generar la base de datos con datos simulados (100 pacientes, 220 citas, etc.)
python seed_data.py

# Levantar la API
python app.py
```

La API queda disponible en `http://127.0.0.1:5000`. Verifica con:
`http://127.0.0.1:5000/health`

> Puedes volver a ejecutar `python seed_data.py` en cualquier momento para
> reiniciar la base de datos con un nuevo conjunto de datos simulados
> (borra y vuelve a crear `hospital.db`).

### Paso 2 — Frontend

En **otra terminal**, desde la carpeta `frontend/`, levanta cualquier servidor
estático (no puede abrirse el `index.html` con doble clic porque el navegador
bloquea las peticiones `fetch` sobre `file://`):

```bash
cd frontend
python -m http.server 8080
```

Abre `http://127.0.0.1:8080` en el navegador.

Si el backend corre en otra URL o puerto, ajusta `API_BASE_URL` en
`frontend/js/config.js`.


## 4. Notas técnicas

- La base de datos es **SQLite** (archivo `hospital.db`), para que el sistema
  funcione de inmediato sin necesidad de instalar ni configurar un servidor de
  base de datos externo. El esquema (`database.py`) es estándar SQL y puede
  migrarse a PostgreSQL/MySQL cambiando únicamente la capa de conexión.
- El frontend es JavaScript vanilla (sin React/Vue) para que no dependa de un
  paso de compilación: se abre directamente en el navegador.
- Chart.js y jsPDF están empaquetados localmente en `frontend/js/vendor/`, por
  lo que el dashboard y la exportación a PDF funcionan sin conexión a internet.
