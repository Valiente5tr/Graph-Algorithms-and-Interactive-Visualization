from pathlib import Path

import matplotlib.pyplot as plt


def _formato(numero):
    numero = round(numero, 2)

    if numero == int(numero):
        return str(int(numero))

    return str(numero)


def _finalizar_grafica(figura, ruta_imagen, mostrar):
    ruta = Path(ruta_imagen)
    ruta.parent.mkdir(parents=True, exist_ok=True)

    figura.savefig(ruta, bbox_inches="tight")

    if mostrar:
        plt.show()

    plt.close(figura)


def graficar_red(grafo, titulo, ruta_imagen, mostrar=False):
    if len(grafo["nodos"]) > 50:
        figura = plt.figure(figsize=(24, 14))
    else:
        figura = plt.figure(figsize=(16, 9))

    # Nodos y tuberías que vienen de la expansión.
    nodos_nuevos = []

    for par in grafo["agregados"]:
        nodos_nuevos.append(par[0])

    # Tuberías.
    for arista in grafo["aristas"]:
        u = grafo["nodos"][arista["u"]]
        v = grafo["nodos"][arista["v"]]

        if arista["u"] in nodos_nuevos or arista["v"] in nodos_nuevos:
            plt.plot(
                [u["x"], v["x"]],
                [u["y"], v["y"]],
                color="purple",
                linestyle="--",
                zorder=1,
            )
        else:
            plt.plot(
                [u["x"], v["x"]],
                [u["y"], v["y"]],
                color="green",
                zorder=1,
            )

        medio_x = (u["x"] + v["x"]) / 2
        medio_y = (u["y"] + v["y"]) / 2

        texto = (
            _formato(arista["capacidad"])
            + "\n"
            + _formato(arista["longitud"])
        )

        plt.text(
            medio_x,
            medio_y,
            texto,
            fontsize=7,
            ha="center",
            va="center",
        )

    # Nodos.
    for id_nodo, nodo in grafo["nodos"].items():
        if nodo["fuente"]:
            color = "red"
        elif id_nodo in grafo["oficinas"]:
            color = "orange"
        elif id_nodo in nodos_nuevos:
            color = "purple"
        else:
            color = "steelblue"

        plt.scatter(
            nodo["x"],
            nodo["y"],
            color=color,
            s=30,
            zorder=2,
        )

        plt.text(
            nodo["x"],
            nodo["y"],
            " " + str(id_nodo),
            fontsize=9,
            color=color,
            va="bottom",
        )

    # Leyenda.
    plt.plot(
        [],
        [],
        color="green",
        label="Tubería (capacidad / longitud)",
    )

    plt.scatter([], [], color="steelblue", label="Nodo")
    plt.scatter([], [], color="red", label="Fuente")
    plt.scatter([], [], color="orange", label="Oficina")

    if len(nodos_nuevos) > 0:
        plt.plot(
            [],
            [],
            color="purple",
            linestyle="--",
            label="Tubería nueva",
        )
        plt.scatter([], [], color="purple", label="Nodo nuevo")

    plt.legend(loc="best", fontsize=8)
    plt.title(titulo)
    plt.axis("equal")

    _finalizar_grafica(figura, ruta_imagen, mostrar)


def graficar_sectores(
    grafo,
    fuente_asignada,
    frescura,
    titulo,
    ruta_imagen,
    mostrar=False,
):
    figura = plt.figure(figsize=(16, 9))

    colores = {}
    mapa_colores = plt.get_cmap("tab10")

    for i, fuente in enumerate(frescura):
        colores[fuente] = mapa_colores(i % 10)

    # Tuberías.
    for arista in grafo["aristas"]:
        u = arista["u"]
        v = arista["v"]

        nodo_u = grafo["nodos"][u]
        nodo_v = grafo["nodos"][v]

        x = [nodo_u["x"], nodo_v["x"]]
        y = [nodo_u["y"], nodo_v["y"]]

        if fuente_asignada[u] != fuente_asignada[v]:
            plt.plot(x, y, color="red", linestyle="--")
        else:
            plt.plot(
                x,
                y,
                color=colores.get(fuente_asignada[u], "gray"),
            )

    # Nodos.
    for id_nodo, nodo in grafo["nodos"].items():
        fuente = fuente_asignada[id_nodo]
        color = colores.get(fuente, "gray")

        if nodo["fuente"]:
            marcador = "s"
            tamano = 150

        elif (
            fuente is not None
            and id_nodo == frescura[fuente]["destino"]
        ):
            marcador = "*"
            tamano = 250

        else:
            marcador = "o"
            tamano = 50

        plt.scatter(
            nodo["x"],
            nodo["y"],
            color=color,
            marker=marcador,
            s=tamano,
            zorder=3,
        )

        plt.annotate(
            str(id_nodo),
            (nodo["x"], nodo["y"]),
            xytext=(7, 7),
            textcoords="offset points",
            fontsize=9,
        )

    # Leyenda.
    for fuente, color in colores.items():
        plt.scatter([], [], color=color, label=f"Sector {fuente}")

    plt.scatter([], [], color="gray", marker="s", label="Fuente")
    plt.scatter([], [], color="gray", marker="*", label="Nodo más lejano")

    plt.plot(
        [],
        [],
        color="red",
        linestyle="--",
        label="Tubería cerrada",
    )

    plt.title(titulo)
    plt.legend()
    plt.axis("equal")

    _finalizar_grafica(figura, ruta_imagen, mostrar)

def graficar_flujo_maximo(
    grafo,
    analisis,
    titulo,
    ruta_imagen,
    mostrar=False,
):
    if len(grafo["nodos"]) > 50:
        figura, ax = plt.subplots(figsize=(24, 14))
    else:
        figura, ax = plt.subplots(figsize=(16, 9))

    colores = {}
    mapa_colores = plt.get_cmap("tab10")

    for i, fuente in enumerate(sorted(analisis["sectores"])):
        colores[fuente] = mapa_colores(i % 10)

    tuberias_resultado = {}
    destinos = {}

    for fuente, resultado in analisis["resultados"].items():
        destinos[resultado["destino"]] = fuente

        for tuberia in resultado["tuberias"]:
            par = (min(tuberia["u"], tuberia["v"]),
                   max(tuberia["u"], tuberia["v"]))
            tuberias_resultado[par] = tuberia

    dibujadas = set()

    for arista in grafo["aristas"]:
        u = arista["u"]
        v = arista["v"]

        par = (min(u, v), max(u, v))

        if par in dibujadas:
            continue

        dibujadas.add(par)

        nodo_u = grafo["nodos"][u]
        nodo_v = grafo["nodos"][v]

        x = [nodo_u["x"], nodo_v["x"]]
        y = [nodo_u["y"], nodo_v["y"]]

        # Las tuberías entre sectores permanecen cerradas.
        if analisis["fuentes_asignadas"][u] != analisis["fuentes_asignadas"][v]:
            ax.plot(
                x,
                y,
                color="red",
                linestyle="--",
                linewidth=1.5,
                zorder=1,
            )

        else:
            fuente = analisis["fuentes_asignadas"][u]
            tuberia = tuberias_resultado.get(par)

            if tuberia is not None:
                grosor = 1.0 + 3.0 * tuberia["porcentaje"] / 100.0

                ax.plot(
                    x,
                    y,
                    color=colores[fuente],
                    linewidth=grosor,
                    zorder=2,
                )

                # Flecha que indica la dirección del flujo.
                if abs(tuberia["flujo_neto"]) > 1e-9:
                    nodo_a = grafo["nodos"][tuberia["u"]]
                    nodo_b = grafo["nodos"][tuberia["v"]]

                    if tuberia["flujo_neto"] > 0:
                        origen_flujo = nodo_a
                        destino_flujo = nodo_b
                    else:
                        origen_flujo = nodo_b
                        destino_flujo = nodo_a

                    ax.annotate(
                        "",
                        xy=(destino_flujo["x"], destino_flujo["y"]),
                        xytext=(origen_flujo["x"], origen_flujo["y"]),
                        arrowprops={
                            "arrowstyle": "-|>",
                            "color": colores[fuente],
                            "lw": 1.3,
                            "shrinkA": 7,
                            "shrinkB": 7,
                        },
                        zorder=3,
                    )

                medio_x = (x[0] + x[1]) / 2
                medio_y = (y[0] + y[1]) / 2

                texto = (
                    _formato(tuberia["utilizado"])
                    + "/"
                    + _formato(tuberia["capacidad"])
                )

                ax.text(
                    medio_x,
                    medio_y,
                    texto,
                    fontsize=7,
                    ha="center",
                    va="center",
                    bbox={
                        "facecolor": "white",
                        "edgecolor": "none",
                        "alpha": 0.65,
                        "pad": 0.4,
                    },
                )

    # Dibujar los nodos.
    for id_nodo, nodo in grafo["nodos"].items():
        fuente = analisis["fuentes_asignadas"][id_nodo]
        color = colores.get(fuente, "gray")

        if nodo["fuente"]:
            ax.scatter(
                nodo["x"],
                nodo["y"],
                color=color,
                marker="s",
                s=110,
                edgecolors="black",
                zorder=4,
            )

        elif id_nodo in destinos:
            ax.scatter(
                nodo["x"],
                nodo["y"],
                color="gold",
                marker="*",
                s=230,
                edgecolors="black",
                zorder=5,
            )

        else:
            ax.scatter(
                nodo["x"],
                nodo["y"],
                color=color,
                s=25,
                zorder=3,
            )

        ax.annotate(
            str(id_nodo),
            (nodo["x"], nodo["y"]),
            xytext=(5, 5),
            textcoords="offset points",
            fontsize=8,
        )

    # Leyenda.
    for fuente, color in colores.items():
        resultado = analisis["resultados"][fuente]

        ax.plot(
            [],
            [],
            color=color,
            linewidth=3,
            label=(
                "Sector "
                + str(fuente)
                + " | flujo "
                + _formato(resultado["flujo_maximo"])
            ),
        )

    ax.plot(
        [],
        [],
        color="red",
        linestyle="--",
        label="Tubería cerrada",
    )

    ax.scatter([], [], color="black", marker="s", label="Fuente")
    ax.scatter(
        [],
        [],
        color="gold",
        marker="*",
        edgecolors="black",
        label="Destino (nodo más lejano)",
    )

    ax.legend(loc="best", fontsize=8)
    ax.set_title(titulo + " - grosor proporcional al porcentaje utilizado")
    ax.axis("equal")

    _finalizar_grafica(figura, ruta_imagen, mostrar)


def graficar_utilizacion(
    grafo,
    analisis,
    titulo,
    ruta_imagen,
    mostrar=False,
):
    nombres = []
    porcentajes = []
    colores_barras = []

    mapa_colores = plt.get_cmap("tab10")
    fuentes_ordenadas = sorted(analisis["resultados"])

    colores = {}

    for i, fuente in enumerate(fuentes_ordenadas):
        colores[fuente] = mapa_colores(i % 10)

    for fuente in fuentes_ordenadas:
        for tuberia in analisis["resultados"][fuente]["tuberias"]:
            nombres.append(
                str(fuente)
                + ": "
                + str(tuberia["u"])
                + "-"
                + str(tuberia["v"])
            )

            porcentajes.append(tuberia["porcentaje"])
            colores_barras.append(colores[fuente])

    alto = max(6, len(nombres) * 0.22)
    figura, ax = plt.subplots(figsize=(14, alto))

    posiciones = list(range(len(nombres)))

    ax.barh(
        posiciones,
        porcentajes,
        color=colores_barras,
    )

    ax.set_yticks(posiciones)
    ax.set_yticklabels(nombres, fontsize=7)
    ax.set_xlim(0, 100)

    ax.set_xlabel("Capacidad utilizada (%)")
    ax.set_ylabel("Tuberías agrupadas por sector")
    ax.set_title(titulo)

    ax.grid(axis="x", alpha=0.25)
    ax.invert_yaxis()

    figura.tight_layout()

    _finalizar_grafica(figura, ruta_imagen, mostrar)


def _grafo_longitud(grafo, u, v):
    # Longitud de la tubería directa más corta si hay repetidas.
    mejor = float("inf")

    for vecino, longitud, capacidad in grafo["adyacencia"][u]:
        if vecino == v and longitud < mejor:
            mejor = longitud

    return mejor


def graficar_recorridos(
    grafo,
    rutas,
    titulo,
    ruta_imagen,
    mostrar=False,
):
    if len(grafo["nodos"]) > 50:
        figura, ax = plt.subplots(figsize=(24, 14))
    else:
        figura, ax = plt.subplots(figsize=(16, 9))

    colores = ["crimson", "royalblue", "darkorange", "seagreen"]

    # Tamaño de la red para separar las flechas cuando hay varios recorridos.
    xs = []
    ys = []

    for id_nodo in grafo["nodos"]:
        xs.append(grafo["nodos"][id_nodo]["x"])
        ys.append(grafo["nodos"][id_nodo]["y"])

    escala = max(
        max(xs) - min(xs),
        max(ys) - min(ys),
    )

    # Red de fondo.
    for arista in grafo["aristas"]:
        u = grafo["nodos"][arista["u"]]
        v = grafo["nodos"][arista["v"]]

        ax.plot(
            [u["x"], v["x"]],
            [u["y"], v["y"]],
            color="lightgray",
            linewidth=1,
            zorder=1,
        )

    for id_nodo, nodo in grafo["nodos"].items():
        ax.scatter(
            nodo["x"],
            nodo["y"],
            color="gray",
            s=15,
            zorder=2,
        )

        ax.text(
            nodo["x"],
            nodo["y"],
            " " + str(id_nodo),
            fontsize=9,
            color="black",
            va="bottom",
            zorder=6,
        )

    # Recorridos.
    for r, ruta in enumerate(rutas):
        color = colores[r % len(colores)]
        desplazamiento = 0

        if len(rutas) > 1:
            desplazamiento = (
                r - (len(rutas) - 1) / 2
            ) * escala * 0.006

        pasos_por_tuberia = {}

        for i, paso in enumerate(ruta["pasos"]):
            u, v, longitud = paso

            par = (min(u, v), max(u, v))

            if par not in pasos_por_tuberia:
                pasos_por_tuberia[par] = []

            pasos_por_tuberia[par].append(i + 1)

            nu = grafo["nodos"][u]
            nv = grafo["nodos"][v]

            largo = (
                (nv["x"] - nu["x"]) ** 2
                + (nv["y"] - nu["y"]) ** 2
            ) ** 0.5

            dx = 0
            dy = 0

            if largo > 0:
                dx = -(nv["y"] - nu["y"]) / largo * desplazamiento
                dy = (nv["x"] - nu["x"]) / largo * desplazamiento

            ax.annotate(
                "",
                xy=(nv["x"] + dx, nv["y"] + dy),
                xytext=(nu["x"] + dx, nu["y"] + dy),
                arrowprops={
                    "arrowstyle": "-|>",
                    "color": color,
                    "lw": 1.8,
                    "shrinkA": 5,
                    "shrinkB": 5,
                },
                zorder=3,
            )

        for par, pasos in pasos_por_tuberia.items():
            nu = grafo["nodos"][par[0]]
            nv = grafo["nodos"][par[1]]

            numeros = [str(p) for p in pasos]

            texto = (
                "#"
                + ",".join(numeros)
                + "\n"
                + _formato(_grafo_longitud(grafo, par[0], par[1]))
            )

            ax.text(
                (nu["x"] + nv["x"]) / 2,
                (nu["y"] + nv["y"]) / 2 + desplazamiento * 3,
                texto,
                fontsize=7,
                color=color,
                ha="center",
                va="center",
                zorder=4,
                bbox={
                    "facecolor": "white",
                    "edgecolor": "none",
                    "alpha": 0.7,
                    "pad": 0.5,
                },
            )

        oficina = grafo["nodos"][ruta["oficina"]]

        ax.scatter(
            oficina["x"],
            oficina["y"],
            marker="*",
            s=350,
            color=color,
            edgecolors="black",
            zorder=5,
        )

        ax.plot(
            [],
            [],
            color=color,
            linewidth=2,
            label=(
                "Oficina "
                + str(ruta["oficina"])
                + ": total "
                + _formato(ruta["total"])
            ),
        )

    ax.scatter(
        [],
        [],
        marker="*",
        s=150,
        color="white",
        edgecolors="black",
        label="Oficina",
    )

    ax.legend(loc="best", fontsize=9)
    ax.set_title(titulo)
    ax.axis("equal")

    _finalizar_grafica(figura, ruta_imagen, mostrar)