# Exportaciones de resultados

AQUANET permite descargar los resultados de la instancia seleccionada y del estado de red actual (original o expandido).

## 1. PDF — Reporte técnico

El PDF contiene, según corresponda:

- Identificación de instancia y estado de red.
- Resumen de nodos, tuberías, fuentes, oficinas y sectores.
- Asignación de nodos a sectores.
- Frescura del agua.
- Resultados de flujo máximo y corte mínimo.
- Tabla de utilización por tubería.
- Secuencia y pasos de muestreo.
- Comparación de oficina propuesta, mejor ubicación y candidatos para la red expandida.

Es un reporte tabular en orientación horizontal. Las tablas extensas pueden ocupar varias páginas y repetir sus encabezados.

## 2. CSV — Datos tabulares

El CSV utiliza codificación UTF-8 con BOM para facilitar su apertura en programas de hojas de cálculo.

Es un formato de filas tipadas: la columna `tipo` indica qué representa cada registro. Entre los tipos incluidos se encuentran:

- `resumen`
- `nodo`
- `tuberia`
- `nodo_sector`
- `tuberia_cerrada`
- `frescura`
- `resumen_flujo`
- `flujo_tuberia`
- `resumen_muestreo`
- `paso_muestreo`
- `oficina_propuesta`
- `oficina_optima`
- `candidato_oficina`

Las columnas que no aplican a un tipo de registro quedan vacías. Para filtrar o analizar el archivo, utilizar la columna `tipo`.

## 3. JSON — Datos completos

El JSON contiene tres bloques principales:

- `metadata`: nombre de aplicación, fecha de exportación, instancia, estado de red y versión de formato.
- `network`: geometría y atributos de nodos y tuberías.
- `analysis`: sectorización, frescura, flujo máximo, muestreo y análisis de oficinas cuando se solicita red expandida.

Es el formato recomendado para reutilizar resultados desde otros programas.

## 4. PNG — Visualización del grafo

El PNG se genera en el navegador desde la instancia actual de Cytoscape. Conserva el modo visual activo, los estilos aplicados y la vista encuadrada en ese momento.

La exportación utiliza una escala de 2 para obtener una imagen de mayor resolución. No sustituye el PDF: representa el grafo visible, no todas las tablas del análisis.

## 5. Nombres de archivos

Los archivos incluyen la aplicación, la instancia y el estado de red. Por ejemplo:

```text
AQUANET_NYT_expandida.pdf
AQUANET_NYT_expandida.csv
AQUANET_NYT_expandida.json
AQUANET_NYT_expandida_flow.png
```

## 6. Generación

PDF, CSV y JSON se generan en el backend bajo demanda. PNG se genera en el frontend. No es necesario guardar de forma permanente los archivos exportados en el servidor.
