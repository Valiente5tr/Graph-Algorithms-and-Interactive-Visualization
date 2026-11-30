from math import isclose
from pathlib import Path

import pytest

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


ROOT = Path(__file__).resolve().parents[2]
CARPETA_GRAFOS = ROOT / "graphs"

INSTANCIAS = ("HAN", "NYT", "FOS", "PES")

FLUJOS_ESPERADOS = {
    "HAN": {
        "antes": {1: 16, 13: 16},
        "despues": {1: 16, 13: 16},
    },
    "NYT": {
        "antes": {17: 73, 19: 61},
        "despues": {17: 73, 19: 20},
    },
    "FOS": {
        "antes": {7: 55, 37: 58.8},
        "despues": {7: 55, 37: 58.8},
    },
    "PES": {
        "antes": {1: 151, 7: 101},
        "despues": {1: 151, 7: 101},
    },
}


@pytest.mark.parametrize("nombre", INSTANCIAS)
def test_pipeline_completo(nombre):
    # 1. Carga de la instancia.
    archivo = CARPETA_GRAFOS / f"{nombre}.txt"
    original = leer_grafo(str(archivo))

    assert original["nodos"]
    assert original["aristas"]
    assert original["oficinas"]

    # 2. Expansión de la red.
    expandido = expandir_red(original)

    assert len(expandido["nodos"]) == (
        len(original["nodos"]) + len(original["nuevos"])
    )
    assert len(expandido["nodos"]) >= len(original["nodos"])
    assert len(expandido["nuevos"]) == 0

    etapas = (
        ("antes", original),
        ("despues", expandido),
    )

    for etapa, grafo in etapas:
        # 3. Sectorización.
        sectores, fuente_asignada, distancias, cerradas = (
            sectorizar(grafo)
        )

        nodos_asignados = [
            nodo
            for nodos_sector in sectores.values()
            for nodo in nodos_sector
        ]

        assert set(nodos_asignados) == set(grafo["nodos"])
        assert len(nodos_asignados) == len(set(nodos_asignados))
        assert set(fuente_asignada) == set(grafo["nodos"])

        # 4. Frescura.
        frescura = calcular_frescura(sectores, distancias)

        assert set(frescura) == set(sectores)

        for datos in frescura.values():
            assert datos["destino"] in grafo["nodos"]
            assert datos["distancia"] >= 0

        # 5. Flujo máximo.
        analisis_flujo = analizar_flujo_maximo(grafo)

        resultados = analisis_flujo["resultados"]
        esperados = FLUJOS_ESPERADOS[nombre][etapa]

        assert set(resultados) == set(esperados)

        for fuente, esperado in esperados.items():
            resultado = resultados[fuente]
            validacion = resultado["validacion"]

            assert isclose(
                resultado["flujo_maximo"],
                esperado,
                rel_tol=1e-9,
                abs_tol=1e-6,
            )

            assert validacion["capacidad"]
            assert validacion["conservacion"]
            assert validacion["maximo_minimo_corte"]

            assert isclose(
                resultado["flujo_maximo"],
                resultado["corte_minimo"],
                rel_tol=1e-9,
                abs_tol=1e-6,
            )

        # 6. Ruta de muestreo.
        distancias_muestreo, siguiente = distancias_minimas(grafo)

        ruta = ruta_muestras(
            grafo,
            grafo["oficinas"][0],
            distancias_muestreo,
            siguiente,
        )

        assert ruta["camino"]
        assert ruta["total"] >= 0

        # 7. Verificación de generación de reportes.
        reportes = [
            reporte_sectores(sectores, cerradas),
            reporte_frescura(frescura),
            reporte_flujo_maximo(analisis_flujo, nombre, etapa),
            reporte_ruta(ruta),
        ]

        for reporte in reportes:
            assert isinstance(reporte, list)
            assert len(reporte) > 0

    # 8. Análisis de nueva oficina sobre la red expandida.
    analisis_oficina = analizar_nueva_oficina(expandido)

    assert analisis_oficina["propuesta"]["oficinas"]
    assert analisis_oficina["mejor"]["oficinas"]
    assert analisis_oficina["candidatos"]

    reporte_oficina = reporte_nueva_oficina(
        analisis_oficina,
        expandido,
    )

    assert reporte_oficina
    assert any(
        "Mejores 5 ubicaciones:" in linea
        for linea in reporte_oficina
    )