
import math


def flujo_maximo_sector(grafo, fuente, destino, nodos_sector):
    """
    Calcula el flujo máximo entre una fuente y un destino
    utilizando el algoritmo Edmonds-Karp.

    Las tuberías se consideran no dirigidas y tienen
    una capacidad compartida entre ambos sentidos.

    Complejidad temporal:
    O(V * E^2)

    Complejidad espacial:
    O(V^2 + E)
    """

    nodos = sorted(nodos_sector)

    if fuente not in nodos or destino not in nodos:
        raise ValueError(
            "La fuente y el destino deben pertenecer al sector."
        )

    # Crear una correspondencia entre IDs reales e índices.
    posicion = {}

    for i in range(len(nodos)):
        posicion[nodos[i]] = i

    # Agrupar las capacidades de las tuberías.
    capacidades = {}
    capacidades_vistas = {}
    repetidas_ignoradas = 0

    for arista in grafo["aristas"]:

        u = arista["u"]
        v = arista["v"]

        # Solo se consideran tuberías dentro del sector.
        if u not in posicion or v not in posicion:
            continue

        par = (min(u, v), max(u, v))
        capacidad = float(arista["capacidad"])

        if par not in capacidades:

            capacidades[par] = 0.0
            capacidades_vistas[par] = []

        # Ignorar registros idénticos en sentido inverso.
        repetida = False

        for capacidad_vista in capacidades_vistas[par]:

            if abs(capacidad - capacidad_vista) < 1e-9:
                repetida = True
                break

        if repetida:

            repetidas_ignoradas += 1
            continue

        capacidades_vistas[par].append(capacidad)
        capacidades[par] += capacidad

    # Construir la matriz residual.
    # Cada tubería permite flujo en ambas direcciones.
    n = len(nodos)

    residual = []
    ady_residual = []

    for i in range(n):

        residual.append([0.0] * n)
        ady_residual.append([])

    for par, capacidad in capacidades.items():

        u, v = par

        i = posicion[u]
        j = posicion[v]

        residual[i][j] += capacidad
        residual[j][i] += capacidad

        ady_residual[i].append(j)
        ady_residual[j].append(i)

    indice_fuente = posicion[fuente]
    indice_destino = posicion[destino]

    flujo_total = 0.0
    aumentos = 0

    # Edmonds-Karp: buscar caminos aumentantes mediante BFS.
    while indice_fuente != indice_destino:

        padres = [-1] * n
        padres[indice_fuente] = indice_fuente

        cola = [indice_fuente]
        frente = 0

        # Búsqueda BFS en el grafo residual.
        while frente < len(cola) and padres[indice_destino] == -1:

            u = cola[frente]
            frente += 1

            for v in ady_residual[u]:

                if padres[v] == -1 and residual[u][v] > 1e-9:

                    padres[v] = u
                    cola.append(v)

                    if v == indice_destino:
                        break

        # No hay más caminos aumentantes.
        if padres[indice_destino] == -1:
            break

        # Encontrar el cuello de botella del camino.
        aumento = math.inf
        actual = indice_destino

        while actual != indice_fuente:

            anterior = padres[actual]

            if residual[anterior][actual] < aumento:
                aumento = residual[anterior][actual]

            actual = anterior

        # Actualizar las capacidades residuales.
        actual = indice_destino

        while actual != indice_fuente:

            anterior = padres[actual]

            residual[anterior][actual] -= aumento
            residual[actual][anterior] += aumento

            actual = anterior

        flujo_total += aumento
        aumentos += 1

    # Recuperar el flujo utilizado en cada tubería.
    tuberias = []
    balance = {}

    for nodo in nodos:
        balance[nodo] = 0.0

    for par in sorted(capacidades):

        u, v = par
        capacidad = capacidades[par]

        i = posicion[u]
        j = posicion[v]

        # Flujo neto considerando la dirección u -> v.
        flujo_neto = capacidad - residual[i][j]

        utilizado = abs(flujo_neto)
        restante = max(0.0, capacidad - utilizado)

        porcentaje = 0.0

        if capacidad > 0:
            porcentaje = 100.0 * utilizado / capacidad

        sentido = "sin flujo"

        if flujo_neto > 1e-9:
            sentido = str(u) + " -> " + str(v)

        elif flujo_neto < -1e-9:
            sentido = str(v) + " -> " + str(u)

        tuberias.append({
            "u": u,
            "v": v,
            "capacidad": capacidad,
            "flujo_neto": flujo_neto,
            "sentido": sentido,
            "utilizado": utilizado,
            "restante": restante,
            "porcentaje": porcentaje
        })

        # Calcular el balance neto de cada nodo.
        balance[u] += flujo_neto
        balance[v] -= flujo_neto

    # Verificar las restricciones de capacidad.
    errores_capacidad = []

    for tuberia in tuberias:

        if tuberia["utilizado"] > tuberia["capacidad"] + 1e-6:
            errores_capacidad.append(
                (tuberia["u"], tuberia["v"])
            )

    # Verificar la conservación del flujo.
    errores_conservacion = []

    for nodo in nodos:

        if nodo != fuente and nodo != destino:

            if abs(balance[nodo]) > 1e-6:
                errores_conservacion.append(
                    (nodo, balance[nodo])
                )

    # Obtener los nodos alcanzables desde la fuente
    # en la red residual.
    alcanzables = [False] * n

    alcanzables[indice_fuente] = True

    cola = [indice_fuente]
    frente = 0

    while frente < len(cola):

        u = cola[frente]
        frente += 1

        for v in ady_residual[u]:

            if not alcanzables[v] and residual[u][v] > 1e-9:

                alcanzables[v] = True
                cola.append(v)

    # Calcular la capacidad del corte mínimo.
    corte_minimo = 0.0

    for par, capacidad in capacidades.items():

        u, v = par

        i = posicion[u]
        j = posicion[v]

        if alcanzables[i] != alcanzables[j]:
            corte_minimo += capacidad

    # Validaciones del resultado.
    validacion = {
        "capacidad": len(errores_capacidad) == 0,
        "conservacion": len(errores_conservacion) == 0,
        "maximo_minimo_corte": (
            abs(corte_minimo - flujo_total) < 1e-6
        ),
        "balance_fuente": balance[fuente],
        "balance_destino": balance[destino],
        "errores_capacidad": errores_capacidad,
        "errores_conservacion": errores_conservacion
    }

    return {
        "fuente": fuente,
        "destino": destino,
        "flujo_maximo": flujo_total,
        "tuberias": tuberias,
        "aumentos": aumentos,
        "repetidas_ignoradas": repetidas_ignoradas,
        "corte_minimo": corte_minimo,
        "validacion": validacion
    }
