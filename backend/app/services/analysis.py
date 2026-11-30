
from ..algorithms.dijkstra import (
    sectorizar,
    calcular_frescura
)

from ..algorithms.max_flow import flujo_maximo_sector


def analizar_flujo_maximo(grafo):
    """
    Calcula el flujo máximo de cada sector.

    Utiliza:
    - Dijkstra para sectorizar la red.
    - Frescura para identificar el nodo más lejano.
    - Edmonds-Karp para calcular el flujo máximo.

    Retorna los sectores, las tuberías cerradas,
    las distancias y los resultados de flujo.
    """

    # Obtener los sectores y sus distancias.
    (
        sectores,
        fuente_asignada,
        distancias_minimas,
        tuberias_cerradas
    ) = sectorizar(grafo)

    # Obtener la fuente y el nodo más lejano de cada sector.
    frescura = calcular_frescura(
        sectores,
        distancias_minimas
    )

    resultados = {}

    for fuente in sorted(sectores):

        destino = frescura[fuente]["destino"]

        resultado = flujo_maximo_sector(
            grafo,
            fuente,
            destino,
            sectores[fuente]
        )

        resultado["distancia_destino"] = (
            frescura[fuente]["distancia"]
        )

        resultado["nodos_sector"] = sorted(
            sectores[fuente]
        )

        resultados[fuente] = resultado

    return {
        "sectores": sectores,
        "fuentes_asignadas": fuente_asignada,
        "distancias_minimas": distancias_minimas,
        "frescura": frescura,
        "tuberias_cerradas": tuberias_cerradas,
        "resultados": resultados
    }
