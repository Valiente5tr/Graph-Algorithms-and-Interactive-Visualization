import math


def crear_grafo():
    """
    Crea la estructura principal de una red de distribución.

    El grafo utiliza un diccionario para almacenar nodos,
    aristas, adyacencias, oficinas y nodos pendientes de agregar.
    """

    grafo = {
        "nodos": {},
        "aristas": [],
        "adyacencia": {},
        "oficinas": [],
        "nuevos": [],
        "nueva_oficina": None,
        "agregados": []
    }

    return grafo


def agregar_nodo(grafo, id_nodo, x, y, fuente):
    """
    Agrega un nodo con sus coordenadas y condición de fuente.

    Complejidad:
    O(1) promedio para insertar el nodo y su lista de adyacencia.
    """

    grafo["nodos"][id_nodo] = {
        "x": float(x),
        "y": float(y),
        "fuente": bool(fuente)
    }

    grafo["adyacencia"][id_nodo] = []


def distancia_euclidiana(x1, y1, x2, y2):
    """
    Calcula la distancia euclidiana entre dos coordenadas.

    Complejidad:
    O(1)
    """

    return math.sqrt(
        (x2 - x1) ** 2 +
        (y2 - y1) ** 2
    )


def longitud_tuberia(grafo, u, v):
    """
    Calcula la longitud de una tubería usando las
    coordenadas de sus dos nodos extremos.

    Complejidad:
    O(1)
    """

    nodo_u = grafo["nodos"][u]
    nodo_v = grafo["nodos"][v]

    return distancia_euclidiana(
        nodo_u["x"],
        nodo_u["y"],
        nodo_v["x"],
        nodo_v["y"]
    )


def agregar_arista(grafo, u, v, capacidad):
    """
    Agrega una tubería no dirigida entre dos nodos.

    La arista se almacena una sola vez en la lista de aristas,
    pero se agrega a la adyacencia de ambos nodos.

    Complejidad:
    O(1) promedio para agregar la conexión.
    """

    longitud = longitud_tuberia(grafo, u, v)

    grafo["aristas"].append({
        "u": u,
        "v": v,
        "capacidad": float(capacidad),
        "longitud": longitud
    })

    # La tubería puede recorrerse desde ambos extremos.
    grafo["adyacencia"][u].append(
        (v, longitud, float(capacidad))
    )

    grafo["adyacencia"][v].append(
        (u, longitud, float(capacidad))
    )


def fuentes(grafo):
    """
    Obtiene los identificadores de los nodos que son fuentes.

    Complejidad:
    O(V), donde V es el número de nodos.
    """

    lista = []

    for id_nodo in grafo["nodos"]:

        if grafo["nodos"][id_nodo]["fuente"]:
            lista.append(id_nodo)

    return lista


def formato(numero):
    """
    Formatea números para mostrar como máximo dos decimales.
    """

    numero = round(numero, 2)

    if numero == int(numero):
        return str(int(numero))

    return str(numero)


def tuberias_repetidas(grafo):
    """
    Identifica conexiones que aparecen más de una vez,
    independientemente del orden de sus extremos.

    Complejidad:
    O(E²) con la lista utilizada para registrar conexiones.
    """

    vistas = []
    repetidas = []

    for arista in grafo["aristas"]:

        par = (
            min(arista["u"], arista["v"]),
            max(arista["u"], arista["v"])
        )

        if par in vistas:
            repetidas.append(par)

        else:
            vistas.append(par)

    return repetidas


def resumen(grafo, nombre):
    """
    Imprime un resumen general de la instancia.
    """

    n = len(grafo["nodos"])
    m = len(grafo["aristas"])

    print("=====", nombre, "=====")

    print("Nodos:", n, "(archivo dice", grafo["n_esperado"], ")")
    print("Tuberías:", m, "(archivo dice", grafo["m_esperado"], ")")
    print("Fuentes:", fuentes(grafo))
    print("Oficina(s):", grafo["oficinas"])
    print("Nodos nuevos por agregar:", len(grafo["nuevos"]))
    print("Nueva oficina propuesta:", grafo["nueva_oficina"])

    if n != grafo["n_esperado"] or m != grafo["m_esperado"]:
        print("OJO: los conteos no coinciden con el encabezado del archivo")

    repetidas = tuberias_repetidas(grafo)

    if repetidas:
        print("OJO: tuberías que aparecen más de una vez:", repetidas)

    print()


def imprimir_tuberias(grafo):
    """
    Muestra las tuberías, sus capacidades y longitudes.
    """

    print("Tubería    Capacidad   Longitud")

    for arista in grafo["aristas"]:

        nombre = str(arista["u"]) + " - " + str(arista["v"])

        print(
            nombre.ljust(10),
            formato(arista["capacidad"]).rjust(9),
            formato(arista["longitud"]).rjust(10)
        )

    print()