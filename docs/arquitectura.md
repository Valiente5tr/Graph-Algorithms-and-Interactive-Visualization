# Arquitectura de AQUANET

## 1. Vista general

AQUANET utiliza una arquitectura por capas. El backend contiene el modelo de red, los algoritmos y los servicios de análisis. FastAPI expone esos servicios mediante endpoints REST. El frontend React consume la API y representa la información con Cytoscape.js.

```text
┌──────────────────────────────────────────────┐
│              Frontend (React)                │
│ Controles · paneles · tablas · exportaciones │
│             Cytoscape.js                     │
└──────────────────────┬───────────────────────┘
                       │ HTTP / JSON
┌──────────────────────▼───────────────────────┐
│                 FastAPI                      │
│          backend/app/api/routes.py           │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│                  Services                    │
│ Análisis · reportes · generación de archivos │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│             Graph + Algorithms               │
│ Modelo · carga · Dijkstra · flujo · rutas     │
└──────────────────────────────────────────────┘
```

## 2. Backend

### `backend/app/graph/`

- `model.py`: estructura del grafo y operaciones para agregar nodos y aristas, calcular distancias y consultar información de la red.
- `loader.py`: lectura de las instancias de texto y construcción del modelo.
- `expansion.py`: incorporación de nodos nuevos y conexión con nodos existentes elegibles.

### `backend/app/algorithms/`

- `dijkstra.py`: caminos mínimos, sectorización y frescura.
- `max_flow.py`: algoritmo de flujo máximo Edmonds-Karp y verificaciones asociadas.
- `sampling.py`: distancias entre nodos y construcción/mejora de rutas de muestreo.
- `office.py`: asignación de nodos a oficinas y evaluación de ubicaciones candidatas.

### `backend/app/services/`

- `analysis.py`: coordina la sectorización, frescura y flujo máximo por sector.
- `reports.py`: prepara reportes de texto.
- `exports.py`: genera los contenidos descargables JSON, CSV y PDF.

### `backend/app/visualization/`

- `plots.py`: gráficas estáticas de la red, sectores, flujo, utilización y recorridos mediante Matplotlib.

### `backend/app/api/`

- `routes.py`: endpoints de salud, catálogo de instancias, geometría, análisis y exportaciones.
- `main.py`: construcción de la aplicación FastAPI, configuración CORS e inclusión del router.

## 3. Frontend

El frontend se organiza por componentes y responsabilidades:

- `components/`: encabezado, controles de red, visualizador Cytoscape, panel de análisis y panel de exportaciones.
- `services/api.ts`: solicitudes HTTP a FastAPI y descarga de archivos.
- `types/`: contratos TypeScript para la geometría, los resultados de análisis y el estado de interfaz.
- `App.tsx`: estado compartido, carga de datos, selección y coordinación de los componentes.

`NetworkGraph` se carga de forma diferida mediante `React.lazy`, por lo que el código de Cytoscape queda en un chunk separado del paquete principal.

## 4. Flujo de datos

1. El usuario elige una instancia y el estado original o expandido.
2. React solicita geometría y análisis a FastAPI.
3. FastAPI lee el archivo correspondiente desde `graphs/`.
4. Si se solicita expansión, se ejecuta el servicio de expansión.
5. Los algoritmos calculan sectorización, frescura, flujo, muestreo y, para la red expandida, el análisis de oficina.
6. FastAPI devuelve estructuras JSON.
7. React actualiza paneles, tablas y visualización.
8. Las exportaciones se generan bajo demanda; el PNG se obtiene del grafo visible en el navegador.

## 5. Almacenamiento

Las instancias se almacenan como archivos de texto en `graphs/`. El proyecto no utiliza una base de datos para el flujo implementado. Los archivos generados en `outputs/` son resultados locales y están excluidos del control de versiones.

## 6. Comunicación y configuración

Durante el desarrollo:

- API: `http://127.0.0.1:8000`.
- Frontend Vite: normalmente `http://localhost:5173`.
- Swagger UI: `http://127.0.0.1:8000/docs`.

FastAPI configura CORS para los orígenes locales `localhost:5173` y `127.0.0.1:5173`. Para producción deberán añadirse los dominios reales del frontend.

El frontend admite la variable `VITE_API_URL`; cuando no se define, utiliza `http://127.0.0.1:8000`.
