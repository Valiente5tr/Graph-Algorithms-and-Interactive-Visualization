# AQUANET — Water Network Optimization

Sistema de análisis y optimización de redes de distribución de agua mediante algoritmos de grafos, una API REST y una interfaz web interactiva.

[**Acceder a AQUANET**](https://valiente5tr.github.io/Graph-Algorithms-and-Interactive-Visualization/)

AQUANET cuenta con una aplicación web publicada mediante **GitHub Pages**, con despliegue automatizado utilizando GitHub Actions.

### ¿Cómo funciona actualmente?

La aplicación utiliza una arquitectura distribuida:

- **Frontend:** alojado en GitHub Pages mediante React, TypeScript y Vite. La interfaz permanece publicada y accesible desde Internet.
- **Backend:** ejecutado localmente en un Mac mini mediante Python y FastAPI.
- **Conectividad:** Cloudflare Tunnel permite que la aplicación web se comunique de forma segura con el backend local mediante HTTPS.

> **Estado:** aplicación funcional tambien en entorno local.

## Descripción

AQUANET permite cargar distintas instancias de redes de distribución de agua, representar sus nodos y tuberías, analizar su estructura y comparar resultados antes y después de incorporar nodos nuevos.

El proyecto separa los cálculos de la interfaz: los algoritmos se implementan en Python, FastAPI expone sus resultados mediante JSON y el frontend consume esa API para presentar una visualización interactiva.

## Funcionalidades

- Carga y representación de instancias de grafos desde archivos de texto.
- Cálculo de longitudes euclidianas de tuberías a partir de coordenadas.
- Expansión de la red conectando nodos nuevos con nodos existentes elegibles.
- Sectorización mediante Dijkstra, asignando cada nodo a la fuente más cercana.
- Análisis de frescura del agua mediante la identificación del nodo más lejano de cada sector.
- Cálculo de flujo máximo por sector mediante Edmonds-Karp y validaciones de capacidad, conservación y corte mínimo.
- Cálculo de rutas de muestreo y análisis de ubicación de una nueva oficina.
- Visualización de redes y resultados con Cytoscape.js.
- Exploración por sectores, frescura, flujo, muestreo y oficinas.
- Selección de nodos y tuberías, enfoque de elementos y controles de zoom.
- Exportación de reportes y datos en PDF, CSV y JSON.
- Exportación del grafo visible como imagen PNG.

## Tecnologías

| Capa | Tecnología |
|---|---|
| Backend | Python, FastAPI, Uvicorn |
| Algoritmos y análisis | Python |
| Reportes PDF | ReportLab |
| Visualización de reportes | Matplotlib |
| Frontend | React, TypeScript, Vite |
| Visualización interactiva | Cytoscape.js |
| Pruebas backend | pytest, FastAPI TestClient |
| Lint frontend | Oxlint |

## Estructura del repositorio

```text
Graph-Algorithms-and-Interactive-Visualization/
├── backend/
│   ├── app/
│   │   ├── algorithms/       # Algoritmos de grafos y optimización
│   │   ├── api/              # Rutas HTTP de FastAPI
│   │   ├── graph/            # Modelo, carga y expansión de grafos
│   │   ├── services/         # Orquestación, reportes y exportaciones
│   │   ├── visualization/    # Gráficas generadas con Matplotlib
│   │   └── main.py           # Aplicación FastAPI
│   ├── tests/                # Pruebas automatizadas del backend
│   └── requirements.txt
├── docs/                     # Documentación técnica y de uso
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/       # Componentes React
│   │   ├── services/         # Comunicación con la API
│   │   └── types/            # Tipos TypeScript
│   ├── package.json
│   └── vite.config.ts
├── graphs/                   # Instancias HAN, NYT, FOS y PES
├── notebooks/                # Notebook académico original
├── scripts/                  # Ejecución y pruebas manuales
├── outputs/                  # Resultados generados localmente (ignorado por Git)
├── pytest.ini
└── .gitignore
```

## Requisitos

Entorno utilizado para las últimas validaciones registradas:

- Python 3.14.2
- Node.js 25.5.0
- npm 11.x

Las dependencias del backend se encuentran en `backend/requirements.txt` y las del frontend en `frontend/package.json`.

## Instalación y ejecución local

### 1. Clonar el repositorio

```bash
git clone https://github.com/Valiente5tr/Graph-Algorithms-and-Interactive-Visualization.git
cd Graph-Algorithms-and-Interactive-Visualization
```

### 2. Preparar el backend

Crear y activar el entorno virtual desde la raíz:

```bash
python3 -m venv .venv
source .venv/bin/activate
```

Instalar dependencias:

```bash
python -m pip install -r backend/requirements.txt
```

Iniciar la API desde la raíz del repositorio:

```bash
uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
```

La API queda disponible en `http://127.0.0.1:8000` y la documentación interactiva en `http://127.0.0.1:8000/docs`.

### 3. Preparar el frontend

En una segunda terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite muestra la dirección local; con la configuración predeterminada suele ser `http://localhost:5173`.

El backend y el frontend deben permanecer ejecutándose al mismo tiempo.

### 4. Construir el frontend para producción

Desde `frontend/`:

```bash
npm run build
```

La salida se genera en `frontend/dist/`. Este paso construye los archivos estáticos; por sí solo no publica la aplicación en Internet.

## Pruebas y verificaciones

Desde la raíz, con `.venv` activo:

```bash
python -m pytest -v
python -m py_compile backend/app/api/routes.py backend/app/services/exports.py
```

Desde `frontend/`:

```bash
npm run build
npm run lint
```

Última validación registrada:

- Backend: **27 pruebas aprobadas**.
- Compilación Python de rutas y exportaciones: correcta.
- Frontend: compilación de TypeScript y Vite correcta.
- Oxlint: cero errores y una advertencia `react(set-state-in-effect)` en `src/App.tsx` (línea 176 en esa ejecución).
- Revisión manual de las instancias y modos de visualización: realizada por el equipo.

La advertencia de lint no impidió la compilación. Conviene revisarla en una pasada futura de mantenimiento.

## Documentación adicional

- [Arquitectura](docs/arquitectura.md)
- [Algoritmos y criterios](docs/algoritmos.md)
- [API REST](docs/api.md)
- [Instalación y guía de uso](docs/instalacion-y-uso.md)
- [Exportaciones](docs/exportaciones.md)
- [Estado, supuestos y despliegue pendiente](docs/estado-y-despliegue.md)

## Datos e interpretación

Las instancias de entrada se encuentran en `graphs/` y el notebook académico se conserva en `notebooks/`. Las distancias y capacidades utilizan las unidades definidas por los datos de cada instancia; no se debe asumir una unidad física específica si el archivo de entrada no la declara.

Los resultados de análisis se calculan bajo los criterios implementados en el proyecto. En particular, el análisis de flujo máximo se ejecuta desde cada fuente hacia el nodo más lejano identificado por el análisis de frescura de su sector.

