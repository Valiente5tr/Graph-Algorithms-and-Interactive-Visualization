import math

from ..graph.model import formato


def distancias_minimas(grafo):
    """
    Calcula las distancias mínimas entre todos los pares de nodos
    mediante Floyd-Warshall.

    También almacena el siguiente nodo necesario para reconstruir
    el camino más corto entre cualquier par.

    Complejidad:
    Tiempo: O(V^3)
    Espacio: O(V^2)
    """

    ids = sorted(grafo["nodos"])

    dist = {}
    siguiente = {}

    # Inicializar las matrices de distancias y siguientes nodos.
    for a in ids:

        dist[a] = {}
        siguiente[a] = {}

        for b in ids:

            if a == b:
                dist[a][b] = 0
                siguiente[a][b] = b

            else:
                dist[a][b] = math.inf
                siguiente[a][b] = None

    # Registrar las tuberías directas.
    # Si existen conexiones repetidas, se conserva la más corta.
    for arista in grafo["aristas"]:

        u = arista["u"]
        v = arista["v"]
        longitud = arista["longitud"]

        if longitud < dist[u][v]:

            dist[u][v] = longitud
            dist[v][u] = longitud

            siguiente[u][v] = v
            siguiente[v][u] = u

    # Algoritmo Floyd-Warshall.
    # Se comprueba si pasar por k mejora la distancia entre i y j.
    for k in ids:

        for i in ids:

            if dist[i][k] == math.inf:
                continue

            for j in ids:

                nueva_distancia = dist[i][k] + dist[k][j]

                if nueva_distancia < dist[i][j]:

                    dist[i][j] = nueva_distancia
                    siguiente[i][j] = siguiente[i][k]

    return dist, siguiente


def camino_mas_corto(a, b, siguiente):
    """
    Reconstruye el camino más corto entre dos nodos
    utilizando la matriz de siguientes nodos.

    Complejidad:
    O(L), donde L es el número de nodos del camino.
    """

    if siguiente[a][b] is None:
        raise ValueError(
            f"No existe un camino entre los nodos {a} y {b}."
        )

    camino = [a]

    actual = a

    while actual != b:

        actual = siguiente[actual][b]

        if actual is None:
            raise ValueError(
                f"No fue posible reconstruir el camino entre {a} y {b}."
            )

        camino.append(actual)

    return camino


def costo_ciclo(orden, dist):
    """
    Calcula la longitud total de un ciclo.

    Considera también la conexión entre el último nodo
    y el primero.

    Complejidad:
    O(V)
    """

    if len(orden) <= 1:
        return 0

    total = 0

    for i in range(len(orden)):

        siguiente_nodo = orden[(i + 1) % len(orden)]

        total += dist[orden[i]][siguiente_nodo]

    return total


def vecino_mas_cercano(inicio, nodos, dist):
    """
    Construye una ruta inicial seleccionando siempre
    el nodo pendiente más cercano al actual.

    Complejidad:
    O(V^2)
    """

    orden = [inicio]

    pendientes = []

    for nodo in nodos:

        if nodo != inicio:
            pendientes.append(nodo)

    while len(pendientes) > 0:

        actual = orden[-1]

        mejor = pendientes[0]

        for nodo in pendientes:

            if dist[actual][nodo] < dist[actual][mejor]:
                mejor = nodo

        orden.append(mejor)
        pendientes.remove(mejor)

    return orden


def mejorar_2opt(orden, dist):
    """
    Mejora un ciclo intercambiando pares de aristas.

    Si sustituir dos conexiones por otras dos reduce
    la longitud total, invierte el segmento correspondiente.

    Devuelve True cuando se encontró alguna mejora.

    Complejidad:
    O(V^2) por iteración completa.
    """

    n = len(orden)

    mejoro = False
    hubo_cambio = True

    while hubo_cambio:

        hubo_cambio = False

        for i in range(n - 1):

            for j in range(i + 2, n):

                if i == 0 and j == n - 1:
                    continue

                a = orden[i]
                b = orden[i + 1]

                c = orden[j]
                d = orden[(j + 1) % n]

                # Costo del cambio de las dos aristas.
                cambio = (
                    dist[a][c] + dist[b][d]
                    - dist[a][b] - dist[c][d]
                )

                if cambio < -1e-9:

                    orden[i + 1:j + 1] = orden[i + 1:j + 1][::-1]

                    hubo_cambio = True
                    mejoro = True

    return mejoro


def mejorar_oropt(orden, dist):
    """
    Mejora un ciclo moviendo segmentos de uno, dos
    o tres nodos a otra posición de la ruta.

    El segmento puede insertarse en el orden original
    o invertido.

    Complejidad:
    O(V^2) por búsqueda de mejora.
    """

    n = len(orden)

    for largo in [1, 2, 3]:

        if largo >= n - 1:
            break

        for i in range(n - largo + 1):

            tramo = orden[i:i + largo]

            antes = orden[i - 1]
            despues = orden[(i + largo) % n]

            # Ahorro que se obtiene al quitar el segmento.
            ahorro = (
                dist[antes][tramo[0]]
                + dist[tramo[-1]][despues]
                - dist[antes][despues]
            )

            resto = orden[:i] + orden[i + largo:]

            for k in range(len(resto)):

                p = resto[k]
                q = resto[(k + 1) % len(resto)]

                if p == antes and q == despues:
                    continue

                # Insertar el tramo en el orden original.
                normal = (
                    dist[p][tramo[0]]
                    + dist[tramo[-1]][q]
                    - dist[p][q]
                )

                # Insertar el tramo en orden inverso.
                reves = (
                    dist[p][tramo[-1]]
                    + dist[tramo[0]][q]
                    - dist[p][q]
                )

                if min(normal, reves) < ahorro - 1e-9:

                    if reves < normal:
                        tramo = tramo[::-1]

                    nuevo = (
                        resto[:k + 1]
                        + tramo
                        + resto[k + 1:]
                    )

                    orden[:] = nuevo

                    return True

    return False


def mejor_orden(nodos, dist):
    """
    Busca el mejor ciclo encontrado probando diferentes
    nodos iniciales, vecino más cercano, 2-opt y Or-opt.

    Es una heurística: no garantiza el óptimo global.
    """

    mejor = None
    mejor_costo = math.inf

    for inicio in nodos:

        orden = vecino_mas_cercano(
            inicio,
            nodos,
            dist
        )

        sigue = True

        while sigue:

            sigue = mejorar_2opt(orden, dist)

            if mejorar_oropt(orden, dist):
                sigue = True

        costo = costo_ciclo(orden, dist)

        if costo < mejor_costo - 1e-9:

            mejor_costo = costo
            mejor = orden[:]

    return mejor


def ruta_muestras(grafo, oficina, dist, siguiente, nodos=None):
    """
    Construye una ruta que sale de una oficina,
    visita todos los nodos indicados y regresa a ella.

    Si no se especifica una lista de nodos, considera
    todos los nodos de la red.

    Primero optimiza el orden de visita y después
    reconstruye los caminos reales sobre las tuberías.

    Complejidad:
    Depende de la heurística de optimización del recorrido
    y del tamaño de los caminos reconstruidos.
    """

    if nodos is None:
        nodos = sorted(grafo["nodos"])

    no_alcanzables = []
    por_visitar = []

    # Separar nodos que pueden alcanzarse desde la oficina.
    for nodo in nodos:

        if dist[oficina][nodo] == math.inf:
            no_alcanzables.append(nodo)

        else:
            por_visitar.append(nodo)

    if oficina not in por_visitar:
        por_visitar.append(oficina)

    # Determinar el orden de visita.
    if len(por_visitar) == 1:

        orden = [oficina]

    else:

        orden = mejor_orden(
            por_visitar,
            dist
        )

        # Rotar el ciclo para comenzar en la oficina.
        posicion = orden.index(oficina)

        orden = orden[posicion:] + orden[:posicion]

    # Reconstruir el recorrido real sobre las tuberías.
    camino = [oficina]

    for i in range(len(orden)):

        a = orden[i]
        b = orden[(i + 1) % len(orden)]

        tramo = camino_mas_corto(
            a,
            b,
            siguiente
        )

        camino = camino + tramo[1:]

    # Registrar cada conexión recorrida.
    pasos = []
    total = 0

    for i in range(len(camino) - 1):

        u = camino[i]
        v = camino[i + 1]

        longitud = dist[u][v]

        pasos.append((u, v, longitud))

        total += longitud

    return {
        "oficina": oficina,
        "nodos": por_visitar,
        "orden": orden,
        "camino": camino,
        "pasos": pasos,
        "total": total,
        "no_alcanzables": no_alcanzables
    }


def reporte_ruta(ruta):
    """
    Genera un reporte legible del recorrido de muestreo.
    """

    lineas = []

    lineas.append(
        "Oficina (inicio y fin): " + str(ruta["oficina"])
    )

    lineas.append(
        "Nodos por muestrear: " + str(len(ruta["nodos"]))
    )

    lineas.append("")

    lineas.append(
        "Paso  Tubería          Longitud   Acumulado"
    )

    acumulado = 0

    muestreados = [ruta["oficina"]]

    for i in range(len(ruta["pasos"])):

        u, v, longitud = ruta["pasos"][i]

        acumulado += longitud

        nota = ""

        if v in muestreados:
            nota = "  (solo de paso)"

        else:
            muestreados.append(v)

        tuberia = str(u) + " -> " + str(v)

        lineas.append(
            str(i + 1).rjust(4) +
            "  " + tuberia.ljust(14) +
            formato(longitud).rjust(10) +
            formato(acumulado).rjust(12) +
            nota
        )

    lineas.append("")

    secuencia = []

    for nodo in ruta["camino"]:
        secuencia.append(str(nodo))

    lineas.append(
        "Secuencia: " + " -> ".join(secuencia)
    )

    lineas.append(
        "Tuberías recorridas: " + str(len(ruta["pasos"]))
    )

    lineas.append(
        "Longitud total del recorrido: " + formato(ruta["total"])
    )

    if len(ruta["no_alcanzables"]) > 0:

        lineas.append(
            "OJO: nodos sin camino desde la oficina: " +
            str(ruta["no_alcanzables"])
        )

    return lineas


def grafo_longitud(grafo, u, v):
    """
    Obtiene la longitud de la tubería directa más corta
    entre dos nodos conectados.

    Complejidad:
    O(G), donde G es el grado del nodo u.
    """

    mejor = math.inf

    for vecino, longitud, capacidad in grafo["adyacencia"][u]:

        if vecino == v and longitud < mejor:
            mejor = longitud

    return mejor