
import copy
import math

from .model import (
    agregar_nodo,
    agregar_arista,
    distancia_euclidiana,
    formato
)


def nodo_mas_cercano(grafo, x, y):
    """
    Busca el nodo no-fuente más cercano a unas coordenadas.

    Complejidad:
    O(V), donde V es el número de nodos.
    """

    mejor_nodo = None
    mejor_distancia = math.inf

    for id_nodo in grafo["nodos"]:

        nodo = grafo["nodos"][id_nodo]

        # Los nodos fuente no pueden recibir conexiones nuevas.
        if nodo["fuente"]:
            continue

        d = distancia_euclidiana(
            x,
            y,
            nodo["x"],
            nodo["y"]
        )

        if d < mejor_distancia:

            mejor_distancia = d
            mejor_nodo = id_nodo

    return mejor_nodo, mejor_distancia


def expandir_red(grafo):
    """
    Crea una copia de la red y agrega los nodos nuevos.

    Cada nodo nuevo se conecta con el nodo no-fuente
    más cercano que exista en ese momento.

    Complejidad:
    O(K * V), donde K es la cantidad de nodos nuevos
    y V es la cantidad de nodos de la red.
    """

    expandido = copy.deepcopy(grafo)

    for nuevo in grafo["nuevos"]:

        x = nuevo[0]
        y = nuevo[1]
        capacidad = nuevo[2]

        # Buscar el nodo más cercano que no sea fuente.
        cercano, d = nodo_mas_cercano(
            expandido,
            x,
            y
        )

        if cercano is None:
            raise ValueError(
                "No existe un nodo no-fuente para conectar la expansión."
            )

        # El identificador será mayor al máximo actual.
        nuevo_id = max(expandido["nodos"]) + 1

        # Incorporar el nuevo nodo y su tubería.
        agregar_nodo(
            expandido,
            nuevo_id,
            x,
            y,
            False
        )

        agregar_arista(
            expandido,
            nuevo_id,
            cercano,
            capacidad
        )

        expandido["agregados"].append(
            (nuevo_id, cercano)
        )

        print(
            "Nodo nuevo", nuevo_id,
            "en (" + formato(x) + ", " + formato(y) + ")",
            "-> se conecta al nodo", cercano,
            "| longitud:", formato(d),
            "| capacidad:", formato(capacidad)
        )

    # Ya no existen nodos pendientes.
    expandido["nuevos"] = []

    print()

    return expandido
