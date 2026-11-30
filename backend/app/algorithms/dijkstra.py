
import heapq

from ..graph.model import fuentes


def dijkstra(grafo, origen):
    """
    Calcula las distancias mínimas desde un nodo origen
    hacia todos los demás nodos mediante Dijkstra.

    Utiliza una fila de prioridad implementada con heapq.

    Complejidad:
    O((V + E) log V), para un grafo disperso.
    """

    distancias = {}
    procesado = {}
    predecesor = {}

    # Inicializar los atributos de todos los nodos.
    for nodo in grafo["nodos"]:

        distancias[nodo] = float("inf")
        procesado[nodo] = 0
        predecesor[nodo] = -1

    distancias[origen] = 0

    q = []
    heapq.heappush(q, (distancias[origen], origen))

    while q:

        prioridad, u = heapq.heappop(q)

        # Ignorar nodos que ya fueron procesados.
        if procesado[u] == 1:
            continue

        procesado[u] = 1

        # Revisar los vecinos del nodo actual.
        for j, longitud, capacidad in grafo["adyacencia"][u]:

            nueva_distancia = distancias[u] + longitud

            if nueva_distancia < distancias[j]:

                distancias[j] = nueva_distancia
                predecesor[j] = u

                if procesado[j] == 0:

                    heapq.heappush(
                        q,
                        (distancias[j], j)
                    )

    return distancias, predecesor


def sectorizar(grafo):
    """
    Divide la red en sectores asociados a la fuente
    que tenga la menor distancia por tuberías.

    También identifica las tuberías que deben cerrarse
    porque conectan nodos de diferentes sectores.

    Complejidad:
    O(S * (V + E) log V), donde S es el número de fuentes.
    """

    listaFuentes = sorted(fuentes(grafo))

    sectores = {}
    distanciasFuentes = {}
    fuentesAsignadas = {}
    distanciasMinimas = {}

    # Calcular las distancias desde cada fuente.
    for fuente in listaFuentes:

        sectores[fuente] = []

        distancias, predecesor = dijkstra(grafo, fuente)

        distanciasFuentes[fuente] = distancias

    # Asignar cada nodo a su fuente más cercana.
    for nodo in grafo["nodos"]:

        distanciaMinima = float("inf")
        fuenteCercana = None

        for fuente in listaFuentes:

            distancia = distanciasFuentes[fuente][nodo]

            if distancia < distanciaMinima:

                distanciaMinima = distancia
                fuenteCercana = fuente

        fuentesAsignadas[nodo] = fuenteCercana
        distanciasMinimas[nodo] = distanciaMinima

        if fuenteCercana is not None:

            sectores[fuenteCercana].append(nodo)

    # Identificar las tuberías que conectan sectores diferentes.
    tuberiasCerradas = []

    for arista in grafo["aristas"]:

        u = arista["u"]
        v = arista["v"]

        if fuentesAsignadas[u] != fuentesAsignadas[v]:

            tuberiasCerradas.append(arista)

    return (
        sectores,
        fuentesAsignadas,
        distanciasMinimas,
        tuberiasCerradas
    )


def calcular_frescura(sectores, distanciasMinimas):
    """
    Identifica el nodo más lejano de cada sector
    con respecto a su fuente.

    Complejidad:
    O(V), considerando que cada nodo pertenece a un sector.
    """

    frescura = {}

    for fuente, nodos in sectores.items():

        nodoMasLejano = fuente
        distanciaMaxima = 0

        for nodo in nodos:

            distancia = distanciasMinimas[nodo]

            if distancia > distanciaMaxima:

                distanciaMaxima = distancia
                nodoMasLejano = nodo

        frescura[fuente] = {
            "origen": fuente,
            "destino": nodoMasLejano,
            "distancia": distanciaMaxima
        }

    return frescura
