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

from backend.app.visualization.plots import (
    graficar_red,
    graficar_sectores,
    graficar_flujo_maximo,
    graficar_utilizacion,
    graficar_recorridos,
)


ROOT = Path(__file__).resolve().parents[1]
CARPETA_SALIDA = ROOT / "outputs" / "visualizations"

INSTANCIAS = ("HAN", "NYT", "FOS", "PES")


def validar_imagen(ruta):
    assert ruta.exists(), f"No se generó la imagen: {ruta}"
    assert ruta.stat().st_size > 0, f"La imagen está vacía: {ruta}"


def guardar_red_y_sectores(nombre, etapa, grafo):
    # Gráfica de la red.
    ruta_red = CARPETA_SALIDA / f"{nombre}_{etapa}_red.png"

    graficar_red(
        grafo,
        f"{nombre} - Red {etapa}",
        ruta_red,
    )

    validar_imagen(ruta_red)

    # Cálculo de sectores y frescura.
    sectores, fuente_asignada, distancias, tuberias_cerradas = (
        sectorizar(grafo)
    )

    frescura = calcular_frescura(sectores, distancias)

    # Gráfica de sectores.
    ruta_sectores = (
        CARPETA_SALIDA / f"{nombre}_{etapa}_sectores.png"
    )

    graficar_sectores(
        grafo,
        fuente_asignada,
        frescura,
        f"{nombre} - Sectorización y frescura ({etapa})",
        ruta_sectores,
    )

    validar_imagen(ruta_sectores)

    print("  Red:", ruta_red.name, "OK")
    print("  Sectores:", ruta_sectores.name, "OK")


def guardar_graficas_flujo(nombre, etapa, grafo):
    analisis = analizar_flujo_maximo(grafo)

    # Gráfica de flujo máximo.
    ruta_flujo = (
        CARPETA_SALIDA / f"{nombre}_{etapa}_flujo.png"
    )

    graficar_flujo_maximo(
        grafo,
        analisis,
        f"{nombre} - Flujo máximo ({etapa})",
        ruta_flujo,
    )

    validar_imagen(ruta_flujo)

    # Gráfica de utilización de tuberías.
    ruta_utilizacion = (
        CARPETA_SALIDA / f"{nombre}_{etapa}_utilizacion.png"
    )

    graficar_utilizacion(
        grafo,
        analisis,
        f"{nombre} - Utilización de tuberías ({etapa})",
        ruta_utilizacion,
    )

    validar_imagen(ruta_utilizacion)

    print("  Flujo máximo:", ruta_flujo.name, "OK")
    print("  Utilización:", ruta_utilizacion.name, "OK")


def guardar_grafica_muestreo(nombre, etapa, grafo):
    dist, siguiente = distancias_minimas(grafo)

    ruta = ruta_muestras(
        grafo,
        grafo["oficinas"][0],
        dist,
        siguiente,
    )

    ruta_imagen = (
        CARPETA_SALIDA / f"{nombre}_{etapa}_recorrido.png"
    )

    graficar_recorridos(
        grafo,
        [ruta],
        f"{nombre} - Recorrido de muestras ({etapa})",
        ruta_imagen,
    )

    validar_imagen(ruta_imagen)

    print("  Recorrido:", ruta_imagen.name, "OK")


def guardar_graficas_oficinas(nombre, grafo):
    analisis = analizar_nueva_oficina(grafo)

    # Recorridos con la oficina propuesta.
    propuesta = analisis["propuesta"]

    ruta_propuesta = (
        CARPETA_SALIDA / f"{nombre}_oficina_propuesta.png"
    )

    graficar_recorridos(
        grafo,
        propuesta["rutas"],
        (
            f"{nombre} - Recorridos con oficina propuesta "
            f"({propuesta['oficinas'][-1]})"
        ),
        ruta_propuesta,
    )

    validar_imagen(ruta_propuesta)

    print("  Oficina propuesta:", ruta_propuesta.name, "OK")

    # Recorridos con la mejor oficina encontrada.
    mejor = analisis["mejor"]

    if mejor["oficinas"] != propuesta["oficinas"]:
        ruta_mejor = (
            CARPETA_SALIDA / f"{nombre}_oficina_mejor.png"
        )

        graficar_recorridos(
            grafo,
            mejor["rutas"],
            (
                f"{nombre} - Recorridos con la mejor oficina "
                f"({mejor['oficinas'][-1]})"
            ),
            ruta_mejor,
        )

        validar_imagen(ruta_mejor)

        print("  Mejor oficina:", ruta_mejor.name, "OK")


def probar_instancia(nombre):
    print("\n" + "=" * 55)
    print("INSTANCIA:", nombre)
    print("=" * 55)

    ruta_archivo = ROOT / "graphs" / f"{nombre}.txt"

    original = leer_grafo(str(ruta_archivo))
    expandido = expandir_red(original)

    etapas = (
        ("antes", original),
        ("despues", expandido),
    )

    for etapa, grafo in etapas:
        print(f"\nGenerando gráficas de la red {etapa}...")

        guardar_red_y_sectores(nombre, etapa, grafo)
        guardar_graficas_flujo(nombre, etapa, grafo)
        guardar_grafica_muestreo(nombre, etapa, grafo)

    print("\nGenerando gráficas de las oficinas...")
    guardar_graficas_oficinas(nombre, expandido)

    print(f"\nINSTANCIA {nombre}: TODAS LAS GRÁFICAS CORRECTAS")


def main():
    CARPETA_SALIDA.mkdir(parents=True, exist_ok=True)

    for nombre in INSTANCIAS:
        probar_instancia(nombre)

    print("\n" + "=" * 55)
    print("TODAS LAS GRÁFICAS FUERON GENERADAS CORRECTAMENTE.")
    print("Ubicación:", CARPETA_SALIDA)
    print("=" * 55)


if __name__ == "__main__":
    main()