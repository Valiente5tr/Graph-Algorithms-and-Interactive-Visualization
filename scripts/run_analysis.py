import argparse
from pathlib import Path

from backend.app.graph.loader import leer_grafo
from backend.app.graph.expansion import expandir_red

from backend.app.algorithms.dijkstra import (
    sectorizar,
    calcular_frescura,
)

from backend.app.algorithms.sampling import (
    distancias_minimas,
    ruta_muestras,
)

from backend.app.algorithms.office import analizar_nueva_oficina

from backend.app.services.analysis import analizar_flujo_maximo

from backend.app.services.reports import (
    reporte_sectores,
    reporte_frescura,
    reporte_flujo_maximo,
    reporte_ruta,
    reporte_nueva_oficina,
)

from backend.app.visualization.plots import (
    graficar_red,
    graficar_sectores,
    graficar_flujo_maximo,
    graficar_utilizacion,
    graficar_recorridos,
)


ROOT = Path(__file__).resolve().parents[1]

CARPETA_GRAFOS = ROOT / "graphs"
CARPETA_REPORTES = ROOT / "outputs" / "reports"
CARPETA_GRAFICAS = ROOT / "outputs" / "visualizations"

INSTANCIAS = ("HAN", "NYT", "FOS", "PES")


def guardar_reporte(ruta, secciones):
    lineas = []

    for titulo, contenido in secciones:
        lineas.append("=" * 65)
        lineas.append(titulo)
        lineas.append("=" * 65)
        lineas.append("")
        lineas.extend(contenido)
        lineas.append("")

    ruta.parent.mkdir(parents=True, exist_ok=True)

    with open(ruta, "w", encoding="utf-8") as archivo:
        archivo.write("\n".join(lineas))


def validar_flujos(analisis):
    for fuente, resultado in analisis["resultados"].items():
        validacion = resultado["validacion"]

        if not (
            validacion["capacidad"]
            and validacion["conservacion"]
            and validacion["maximo_minimo_corte"]
        ):
            raise RuntimeError(
                "Falló la validación del flujo máximo "
                f"en el sector {fuente}."
            )


def analizar_etapa(nombre, etapa, grafo):
    print(f"\nAnalizando {nombre} - RED {etapa.upper()}")

    secciones = []

    # -------------------------------------------------
    # PUNTOS 3 Y 4: SECTORIZACIÓN Y FRESCURA
    # -------------------------------------------------

    sectores, fuente_asignada, distancias_sector, tuberias_cerradas = (
        sectorizar(grafo)
    )

    frescura = calcular_frescura(
        sectores,
        distancias_sector,
    )

    secciones.append(
        (
            "PUNTO 3: SECTORIZACIÓN",
            reporte_sectores(sectores, tuberias_cerradas),
        )
    )

    secciones.append(
        (
            "PUNTO 4: FRESCURA DEL AGUA",
            reporte_frescura(frescura),
        )
    )

    # -------------------------------------------------
    # PUNTO 5: FLUJO MÁXIMO
    # -------------------------------------------------

    analisis_flujo = analizar_flujo_maximo(grafo)

    validar_flujos(analisis_flujo)

    secciones.append(
        (
            "PUNTO 5: FLUJO MÁXIMO POR SECTOR",
            reporte_flujo_maximo(
                analisis_flujo,
                nombre,
                etapa,
            ),
        )
    )

    # -------------------------------------------------
    # PUNTO 6: RUTA DE MUESTREO
    # -------------------------------------------------

    dist, siguiente = distancias_minimas(grafo)

    ruta = ruta_muestras(
        grafo,
        grafo["oficinas"][0],
        dist,
        siguiente,
    )

    secciones.append(
        (
            "PUNTO 6: RUTA DE MUESTREO",
            reporte_ruta(ruta),
        )
    )

    # -------------------------------------------------
    # GENERACIÓN DE GRÁFICAS
    # -------------------------------------------------

    prefijo = f"{nombre}_{etapa}"

    # Gráfica 1: red.
    graficar_red(
        grafo,
        f"{nombre} - Red {etapa}",
        CARPETA_GRAFICAS / f"{prefijo}_red.png",
    )

    # Gráfica 2: sectores y frescura.
    graficar_sectores(
        grafo,
        fuente_asignada,
        frescura,
        f"{nombre} - Sectorización y frescura ({etapa})",
        CARPETA_GRAFICAS / f"{prefijo}_sectores.png",
    )

    # Gráfica 3: flujo máximo.
    graficar_flujo_maximo(
        grafo,
        analisis_flujo,
        f"{nombre} - Flujo máximo ({etapa})",
        CARPETA_GRAFICAS / f"{prefijo}_flujo.png",
    )

    # Gráfica 4: utilización de tuberías.
    graficar_utilizacion(
        grafo,
        analisis_flujo,
        f"{nombre} - Utilización de tuberías ({etapa})",
        CARPETA_GRAFICAS / f"{prefijo}_utilizacion.png",
    )

    # Gráfica 5: ruta de muestreo.
    graficar_recorridos(
        grafo,
        [ruta],
        f"{nombre} - Recorrido de muestras ({etapa})",
        CARPETA_GRAFICAS / f"{prefijo}_recorrido.png",
    )

    # Guardar el reporte de esta etapa.
    ruta_reporte = CARPETA_REPORTES / f"{prefijo}.txt"

    guardar_reporte(ruta_reporte, secciones)

    print("  Sectores:", len(sectores))
    print("  Nodos:", len(grafo["nodos"]))
    print("  Longitud del recorrido:", round(ruta["total"], 2))
    print("  Validaciones de flujo: CORRECTAS")
    print("  Reporte:", ruta_reporte.name)

    return {
        "sectores": sectores,
        "frescura": frescura,
        "flujo": analisis_flujo,
        "ruta": ruta,
    }


def analizar_oficinas(nombre, grafo):
    print(f"\nAnalizando nueva oficina - {nombre}")

    analisis = analizar_nueva_oficina(grafo)

    # Reporte de nueva oficina.
    contenido = reporte_nueva_oficina(
        analisis,
        grafo,
    )

    ruta_reporte = CARPETA_REPORTES / f"{nombre}_oficinas.txt"

    guardar_reporte(
        ruta_reporte,
        [
            (
                "PUNTO 7: ANÁLISIS DE NUEVA OFICINA",
                contenido,
            )
        ],
    )

    # Gráfica con oficina propuesta.
    propuesta = analisis["propuesta"]

    nodo_propuesto = propuesta["oficinas"][-1]

    graficar_recorridos(
        grafo,
        propuesta["rutas"],
        (
            f"{nombre} - Recorridos con oficina propuesta "
            f"({nodo_propuesto})"
        ),
        CARPETA_GRAFICAS / f"{nombre}_oficina_propuesta.png",
    )

    # Gráfica con la mejor ubicación.
    mejor = analisis["mejor"]

    nodo_mejor = mejor["oficinas"][-1]

    if mejor["oficinas"] != propuesta["oficinas"]:
        graficar_recorridos(
            grafo,
            mejor["rutas"],
            (
                f"{nombre} - Recorridos con la mejor oficina "
                f"({nodo_mejor})"
            ),
            CARPETA_GRAFICAS / f"{nombre}_oficina_mejor.png",
        )

    print("  Oficina propuesta:", nodo_propuesto)
    print("  Mejor ubicación:", nodo_mejor)
    print("  Jornada propuesta:", round(propuesta["maximo"], 2))
    print("  Jornada optimizada:", round(mejor["maximo"], 2))
    print("  Reporte:", ruta_reporte.name)


def procesar_instancia(nombre):
    print("\n" + "=" * 65)
    print("INSTANCIA:", nombre)
    print("=" * 65)

    ruta_archivo = CARPETA_GRAFOS / f"{nombre}.txt"

    original = leer_grafo(str(ruta_archivo))
    expandido = expandir_red(original)

    # Red original.
    analizar_etapa(
        nombre,
        "antes",
        original,
    )

    # Red expandida.
    analizar_etapa(
        nombre,
        "despues",
        expandido,
    )

    # Punto 7: nueva oficina, sobre la red expandida.
    analizar_oficinas(
        nombre,
        expandido,
    )

    print(f"\nINSTANCIA {nombre}: PROCESO COMPLETADO")


def main():
    parser = argparse.ArgumentParser(
        description="Análisis integral de redes de distribución de agua."
    )

    parser.add_argument(
        "--instancia",
        choices=INSTANCIAS,
        help="Procesa únicamente la instancia indicada.",
    )

    args = parser.parse_args()

    CARPETA_REPORTES.mkdir(parents=True, exist_ok=True)
    CARPETA_GRAFICAS.mkdir(parents=True, exist_ok=True)

    instancias = (
        [args.instancia]
        if args.instancia
        else INSTANCIAS
    )

    print("=" * 65)
    print("SISTEMA DE ANÁLISIS DE REDES DE DISTRIBUCIÓN DE AGUA")
    print("=" * 65)

    for nombre in instancias:
        procesar_instancia(nombre)

    print("\n" + "=" * 65)
    print("TODOS LOS ANÁLISIS TERMINARON CORRECTAMENTE.")
    print("Reportes:", CARPETA_REPORTES)
    print("Gráficas:", CARPETA_GRAFICAS)
    print("=" * 65)


if __name__ == "__main__":
    main()