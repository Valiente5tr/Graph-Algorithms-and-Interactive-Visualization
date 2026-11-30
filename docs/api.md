# API REST de AQUANET

La API está implementada con FastAPI. En desarrollo se ejecuta en `http://127.0.0.1:8000`.

La documentación OpenAPI interactiva está disponible en:

- Swagger UI: `http://127.0.0.1:8000/docs`
- OpenAPI JSON: `http://127.0.0.1:8000/openapi.json`

Todas las respuestas de análisis y geometría se entregan en JSON, salvo las rutas de exportación que devuelven archivos.

## 1. Comprobar estado

`GET /api/health`

Respuesta ilustrativa:

```json
{
  "status": "ok",
  "service": "water-network-api"
}
```

## 2. Listar instancias

`GET /api/instances`

Respuesta ilustrativa:

```json
{
  "instances": ["HAN", "NYT", "FOS", "PES"],
  "total": 4
}
```

La lista incluye las instancias cuyo archivo `.txt` está disponible en `graphs/`.

## 3. Consultar geometría de una red

`GET /api/instances/{name}/network`

Parámetros de consulta:

| Parámetro | Tipo | Predeterminado | Descripción |
|---|---|---|---|
| `expanded` | boolean | `false` | Indica si se solicita la red expandida. |

Ejemplo:

```text
GET /api/instances/NYT/network?expanded=true
```

La respuesta contiene:

- `instance`, `expanded`.
- `nodes`: identificador, coordenadas, fuente, oficina y condición de nodo nuevo.
- `edges`: origen, destino, longitud y capacidad.
- `sources`, `offices`, `new_nodes`.
- `counts`: cantidades de nodos, aristas, fuentes y oficinas.

## 4. Consultar análisis

`GET /api/instances/{name}/analysis`

Parámetro `expanded`, con el mismo comportamiento que en el endpoint de geometría.

La respuesta incluye:

| Campo | Contenido |
|---|---|
| `network` | Cantidades de nodos, aristas y oficinas. |
| `sectorization` | Sectores, asignación nodo-fuente y tuberías cerradas. |
| `freshness` | Fuente, nodo más lejano y distancia. |
| `maximum_flow` | Flujo máximo, corte mínimo, tuberías, utilización y validaciones por sector. |
| `sampling` | Oficina, nodos, pasos, secuencia, longitud y nodos no alcanzables. |
| `office_analysis` | Comparación de propuesta, mejor ubicación y candidatos; `null` para red original. |

Ejemplo:

```text
GET /api/instances/HAN/analysis?expanded=true
```

## 5. Exportar resultados

`GET /api/instances/{name}/export/{file_format}`

Formatos admitidos:

- `json`
- `csv`
- `pdf`

Parámetro `expanded` disponible y predeterminado en `false`.

Ejemplos:

```text
GET /api/instances/HAN/export/json
GET /api/instances/NYT/export/csv?expanded=true
GET /api/instances/PES/export/pdf?expanded=true
```

La respuesta se entrega como descarga mediante `Content-Disposition`.

## 6. Códigos de respuesta relevantes

- `200`: solicitud procesada correctamente.
- `404`: instancia o archivo inexistente.
- `422`: parámetro o formato no admitido, según la validación de FastAPI.
- `500`: error interno no previsto durante el procesamiento.

## 7. Ejemplo con cURL

```bash
curl http://127.0.0.1:8000/api/health

curl "http://127.0.0.1:8000/api/instances/NYT/network?expanded=true"

curl -OJ "http://127.0.0.1:8000/api/instances/NYT/export/pdf?expanded=true"
```

## 8. CORS y producción

En el entorno local, FastAPI permite los orígenes `http://localhost:5173` y `http://127.0.0.1:5173`. Al desplegar, la lista debe actualizarse con los dominios reales del frontend. No se debe dejar una configuración de desarrollo como sustituto de la configuración de producción.
