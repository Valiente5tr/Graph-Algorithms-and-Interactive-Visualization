
from .sampling import (
    distancias_minimas,
    ruta_muestras
)

from ..graph.model import formato


def repartir_nodos(grafo, oficinas, dist):
    """
    Asigna cada nodo a la oficina con menor distancia
    calculada sobre la red.

    Complejidad:
    O(V * K), donde K es la cantidad de oficinas.
    """

    if not oficinas:
        raise ValueError("Debe existir al menos una oficina.")

    zonas = {}

    for oficina in oficinas:
        zonas[oficina] = []

    for nodo in sorted(grafo["nodos"]):

        mejor = oficinas[0]

        for oficina in oficinas:

            if dist[oficina][nodo] < dist[mejor][nodo]:
                mejor = oficina

        zonas[mejor].append(nodo)

    return zonas


def evaluar_oficinas(grafo, oficinas, dist, siguiente):
    """
    Calcula los recorridos de los ingenieros para una
    distribución determinada de oficinas.

    Cada nodo se asigna a la oficina más cercana
    por la red.

    Complejidad:
    Depende del algoritmo de optimización de las rutas.
    """

    zonas = repartir_nodos(
        grafo,
        oficinas,
        dist
    )

    rutas = []

    for oficina in oficinas:

        rutas.append(
            ruta_muestras(
                grafo,
                oficina,
                dist,
                siguiente,
                zonas[oficina]
            )
        )

    maximo = 0
    total = 0

    for ruta in rutas:

        maximo = max(maximo, ruta["total"])
        total += ruta["total"]

    return {
        "oficinas": oficinas,
        "zonas": zonas,
        "rutas": rutas,
        "maximo": maximo,
        "total": total
    }


def criterio(caso, propuesta):
    """
    Define el criterio para comparar ubicaciones.

    1. Minimizar la jornada más larga.
    2. Minimizar la suma de recorridos.
    3. Preferir la ubicación propuesta en caso de empate.

    Complejidad:
    O(1)
    """

    es_propuesta = 0

    if caso["oficinas"][-1] != propuesta:
        es_propuesta = 1

    return (
        round(caso["maximo"], 6),
        round(caso["total"], 6),
        es_propuesta
    )


def analizar_nueva_oficina(grafo):
    """
    Compara la operación sin oficina nueva, con la ubicación
    propuesta y con las ubicaciones alternativas.

    La mejor ubicación se determina minimizando la jornada
    más larga de los ingenieros.

    Complejidad:
    O(V) evaluaciones de oficina, además del costo de
    optimizar los recorridos de cada evaluación.
    """

    # Calcular distancias mínimas entre todos los nodos.
    dist, siguiente = distancias_minimas(grafo)

    actuales = grafo["oficinas"]
    propuesta = grafo["nueva_oficina"]

    if not actuales:
        raise ValueError("La red no tiene una oficina base.")

    if propuesta is None:
        raise ValueError("No se definió una nueva oficina propuesta.")

    if propuesta in actuales:
        raise ValueError(
            "La nueva oficina propuesta ya existe como oficina actual."
        )

    if propuesta not in grafo["nodos"]:
        raise ValueError(
            "El nodo de la nueva oficina no existe en la red."
        )

    # Situación actual: un solo ingeniero.
    solo = ruta_muestras(
        grafo,
        actuales[0],
        dist,
        siguiente
    )

    # Situación con la ubicación propuesta.
    con_propuesta = evaluar_oficinas(
        grafo,
        actuales + [propuesta],
        dist,
        siguiente
    )

    candidatos = []

    # Probar las ubicaciones posibles.
    for nodo in sorted(grafo["nodos"]):

        if nodo in actuales:
            continue

        if nodo == propuesta:

            candidatos.append(con_propuesta)

        else:

            candidatos.append(
                evaluar_oficinas(
                    grafo,
                    actuales + [nodo],
                    dist,
                    siguiente
                )
            )

    # Ordenar según el criterio definido.
    candidatos.sort(
        key=lambda caso: criterio(caso, propuesta)
    )

    return {
        "solo": solo,
        "propuesta": con_propuesta,
        "mejor": candidatos[0],
        "candidatos": candidatos
    }


def reporte_nueva_oficina(analisis, grafo):
    """
    Genera un reporte con la comparación entre la
    ubicación propuesta y la mejor ubicación encontrada.
    """

    solo = analisis["solo"]
    prop = analisis["propuesta"]
    mejor = analisis["mejor"]

    nueva_prop = prop["oficinas"][-1]
    nueva_mejor = mejor["oficinas"][-1]

    lineas = []

    lineas.append(
        "Criterio: minimizar la jornada más larga entre los ingenieros."
    )

    lineas.append(
        "Desempate: minimizar la suma de los recorridos."
    )

    lineas.append(
        "Cada nodo se asigna a la oficina más cercana por la red."
    )

    lineas.append("")

    lineas.append(
        "Sin oficina nueva (1 ingeniero en " +
        str(solo["oficina"]) +
        "): recorrido de " +
        formato(solo["total"])
    )

    lineas.append("")

    casos = [
        (
            "Con la oficina PROPUESTA en el nodo " +
            str(nueva_prop),
            prop
        ),
        (
            "Con la MEJOR oficina encontrada, nodo " +
            str(nueva_mejor),
            mejor
        )
    ]

    for titulo, caso in casos:

        lineas.append(titulo + ":")

        for ruta in caso["rutas"]:

            zona = []

            for nodo in caso["zonas"][ruta["oficina"]]:
                zona.append(str(nodo))

            lineas.append(
                "  Ingeniero de la oficina " +
                str(ruta["oficina"]) +
                ": " +
                str(len(caso["zonas"][ruta["oficina"]])) +
                " nodos, recorrido de " +
                formato(ruta["total"])
            )

            lineas.append(
                "    Zona: " + ", ".join(zona)
            )

        lineas.append(
            "  Jornada más larga: " +
            formato(caso["maximo"]) +
            " | Suma de recorridos: " +
            formato(caso["total"])
        )

        lineas.append("")

    reduccion = 0

    if solo["total"] > 0:

        reduccion = (
            100 * (solo["total"] - prop["maximo"])
            / solo["total"]
        )

    lineas.append(
        "Efecto de la oficina propuesta: la jornada más larga " +
        "baja de " +
        formato(solo["total"]) +
        " a " +
        formato(prop["maximo"]) +
        " (" +
        formato(reduccion) +
        " % menos)."
    )

    if nueva_mejor == nueva_prop:

        lineas.append(
            "Conclusión: el nodo propuesto (" +
            str(nueva_prop) +
            ") es la mejor ubicación con este criterio."
        )

    else:

        mejora = 100 * (
            prop["maximo"] - mejor["maximo"]
        ) / prop["maximo"] if prop["maximo"] > 0 else 0

        lineas.append(
            "Conclusión: conviene más abrirla en el nodo " +
            str(nueva_mejor) +
            " que en el propuesto (" +
            str(nueva_prop) +
            "): la jornada más larga baja de " +
            formato(prop["maximo"]) +
            " a " +
            formato(mejor["maximo"]) +
            " (" +
            formato(mejora) +
            " % menos)."
        )

        iguales = []

        for caso in analisis["candidatos"][1:]:

            if (
                abs(caso["maximo"] - mejor["maximo"]) < 1e-6
                and abs(caso["total"] - mejor["total"]) < 1e-6
            ):

                iguales.append(str(caso["oficinas"][-1]))

        if iguales:

            lineas.append(
                "  Estos nodos dan exactamente el mismo resultado " +
                "y también serían buena opción: " +
                ", ".join(iguales)
            )

    lineas.append("")

    lineas.append("Mejores 5 ubicaciones:")
    lineas.append(
        "  Nodo   Jornada más larga   Suma de recorridos"
    )

    for caso in analisis["candidatos"][:5]:

        nodo = str(caso["oficinas"][-1])

        if caso["oficinas"][-1] == nueva_prop:
            nodo += "*"

        lineas.append(
            "  " +
            nodo.ljust(5) +
            formato(caso["maximo"]).rjust(18) +
            formato(caso["total"]).rjust(21)
        )

    # Determinar la posición de la ubicación propuesta.
    posicion = 1
    empatados = 0

    for caso in analisis["candidatos"]:

        if caso["oficinas"][-1] == nueva_prop:
            continue

        if (
            round(caso["maximo"], 6),
            round(caso["total"], 6)
        ) < (
            round(prop["maximo"], 6),
            round(prop["total"], 6)
        ):

            posicion += 1

        elif (
            abs(caso["maximo"] - prop["maximo"]) < 1e-6
            and abs(caso["total"] - prop["total"]) < 1e-6
        ):

            empatados += 1

    texto = (
        "  (* = propuesto; queda en el lugar " +
        str(posicion) +
        " de " +
        str(len(analisis["candidatos"]))
    )

    if empatados > 0:

        texto += (
            ", empatado con otros " +
            str(empatados) +
            " nodos"
        )

    lineas.append(texto + ")")

    return lineas
