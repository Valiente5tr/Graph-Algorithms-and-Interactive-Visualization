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


ROOT = Path(__file__).resolve().parents[1]
INSTANCIAS = ("HAN", "NYT", "FOS", "PES")


def validar_reporte(lineas, encabezado):
    assert isinstance(lineas, list), "El reporte debe ser una lista."
    assert len(lineas) > 0, "El reporte está vacío."
    assert encabezado in lineas[0], (
        f"No se encontró el encabezado esperado: {encabezado}"
    )


def probar_instancia(nombre):
    print("\n" + "=" * 60)
    print("INSTANCIA:", nombre)
    print("=" * 60)

    ruta_archivo = ROOT / "graphs" / f"{nombre}.txt"
    original = leer_grafo(str(ruta_archivo))
    expandido = expandir_red(original)

    for etapa, grafo in (
        ("ANTES", original),
        ("DESPUES", expandido),
    ):
        print(f"\nValidando reportes de la red: {etapa}")

        # Reporte de sectorización
        sectores, fuentes_asignadas, distancias, tuberias_cerradas = (
            sectorizar(grafo)
        )

        reporte = reporte_sectores(sectores, tuberias_cerradas)
        validar_reporte(reporte, "3. SECTORIZACIÓN")

        # Reporte de frescura
        frescura = calcular_frescura(sectores, distancias)
        reporte = reporte_frescura(frescura)
        validar_reporte(reporte, "4. FRESCURA DEL AGUA")

        # Reporte de flujo máximo
        analisis_flujo = analizar_flujo_maximo(grafo)
        reporte = reporte_flujo_maximo(
            analisis_flujo,
            nombre,
            etapa,
        )
        validar_reporte(reporte, "5. FLUJO MAXIMO POR SECTOR")

        assert any("Flujo maximo:" in linea for linea in reporte)
        assert any("Verificacion de capacidad: CORRECTA" in linea
                   for linea in reporte)
        assert any("Conservacion de flujo: CORRECTA" in linea
                   for linea in reporte)

        # Reporte de ruta de muestreo
        dist, siguiente = distancias_minimas(grafo)

        ruta = ruta_muestras(
            grafo,
            grafo["oficinas"][0],
            dist,
            siguiente,
        )

        reporte = reporte_ruta(ruta)
        validar_reporte(reporte, "Oficina (inicio y fin):")

        # Evitar continuar sin comprobar que los cálculos existen.
        assert ruta["total"] >= 0
        assert len(ruta["camino"]) >= 1

        print(f"  Reportes de {etapa}: CORRECTOS")

    # Reporte de análisis de nueva oficina sobre la red expandida
    analisis_oficina = analizar_nueva_oficina(expandido)

    reporte = reporte_nueva_oficina(
        analisis_oficina,
        expandido,
    )

    validar_reporte(
        reporte,
        "Criterio: minimizar la jornada más larga",
    )

    assert any("Mejores 5 ubicaciones:" in linea for linea in reporte)

    print("  Reporte de nueva oficina: CORRECTO")
    print(f"\nINSTANCIA {nombre}: TODOS LOS REPORTES CORRECTOS")


def main():
    for nombre in INSTANCIAS:
        probar_instancia(nombre)

    print("\n" + "=" * 60)
    print("TODAS LAS PRUEBAS DE REPORTES FUERON CORRECTAS.")
    print("=" * 60)


if __name__ == "__main__":
    main()