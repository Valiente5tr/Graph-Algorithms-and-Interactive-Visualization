# Algoritmos y criterios de análisis

Este documento describe el propósito de los algoritmos y los criterios usados por AQUANET. Las unidades de distancia y capacidad dependen de los datos de entrada.

## 1. Modelo de red

La red se representa como un grafo con nodos y tuberías. Cada nodo conserva un identificador y coordenadas `(x, y)`. Las tuberías relacionan dos nodos y almacenan longitud y capacidad.

Cuando corresponde calcular una longitud geométrica, se utiliza la distancia euclidiana entre las coordenadas de los extremos:

\[
 d(u,v)=\sqrt{(x_v-x_u)^2+(y_v-y_u)^2}
\]

La estructura de adyacencia permite consultar los vecinos y atributos de las tuberías.

## 2. Carga de instancias

`graph/loader.py` lee los archivos de `graphs/` y construye el grafo. Las instancias disponibles son HAN, NYT, FOS y PES. Los archivos contienen secciones para nodos, aristas, oficinas y, cuando aplica, nodos nuevos y oficina nueva.

## 3. Expansión de la red

`graph/expansion.py` trabaja sobre una copia del grafo. Cada nodo nuevo se agrega y se conecta al nodo existente no fuente más cercano según las coordenadas y el criterio implementado. Se registra la conexión agregada y se limpia la lista de nodos pendientes.

La expansión no sustituye el grafo original utilizado como entrada.

## 4. Caminos mínimos y sectorización — Dijkstra

`algorithms/dijkstra.py` implementa Dijkstra con cola de prioridad.

La sectorización calcula las distancias desde las fuentes y asigna cada nodo al sector de la fuente más cercana según las distancias de la red. Las tuberías cuyos extremos quedan asignados a sectores distintos se reportan como tuberías cerradas entre sectores.

## 5. Frescura del agua

Para cada sector se identifica el nodo más lejano de su fuente usando las distancias mínimas calculadas. El resultado incluye fuente, destino y distancia. Este destino también se utiliza como destino del análisis de flujo máximo del sector.

## 6. Flujo máximo — Edmonds-Karp

`algorithms/max_flow.py` implementa Edmonds-Karp, una variante de Ford-Fulkerson que selecciona caminos aumentantes mediante búsqueda en anchura (BFS) sobre la red residual.

Para cada sector se calcula el flujo desde su fuente hasta el nodo más lejano identificado por frescura. El resultado incluye flujo máximo, tuberías con flujo neto, capacidad, uso, capacidad restante, porcentaje de utilización, aumentos y capacidad del corte mínimo.

El algoritmo verifica:

- Que el flujo utilizado respete la capacidad de cada tubería.
- Que se conserve el flujo en los nodos intermedios.
- Que el valor del flujo máximo coincida con la capacidad del corte mínimo.

### Convención para tuberías no dirigidas y registros repetidos

El modelo de entrada representa tuberías como conexiones entre nodos. La implementación de flujo utiliza una capacidad compartida por par de nodos y un flujo neto con signo para expresar la dirección utilizada. Los registros duplicados idénticos de una misma conexión se consideran una sola tubería física; registros para el mismo par con capacidades distintas se acumulan como tuberías paralelas, según la lógica del módulo. Esta convención debe mantenerse en mente al preparar nuevas instancias.

## 7. Rutas de muestreo

`algorithms/sampling.py` calcula distancias entre pares mediante Floyd-Warshall y utiliza esa información para construir una ruta de muestreo que inicia y termina en la oficina. El módulo contiene procedimientos de construcción y mejora de orden, incluyendo heurísticas 2-opt y Or-opt.

El método es una estrategia heurística de construcción y mejora de rutas; no debe interpretarse como una demostración de optimalidad global para cualquier instancia.

## 8. Optimización de una nueva oficina

`algorithms/office.py` evalúa la asignación de nodos a las oficinas a través de distancias de la red y compara ubicaciones candidatas.

El criterio documentado por el proyecto es minimizar la jornada más larga de los ingenieros y, en caso de empate, utilizar la suma de los recorridos como criterio de desempate.

El endpoint de análisis incluye este bloque cuando se solicita la red expandida.

## 9. Reportes y visualizaciones

- `services/reports.py` prepara reportes textuales.
- `services/exports.py` genera datos JSON, CSV y documentos PDF.
- `visualization/plots.py` produce gráficas estáticas con Matplotlib.
- El frontend utiliza Cytoscape.js para la exploración interactiva y el PNG exportado desde la interfaz.
