
from math import isclose

from backend.app.graph.loader import leer_grafo
from backend.app.graph.expansion import expandir_red

from backend.app.services.analysis import analizar_flujo_maximo


# Resultados de referencia obtenidos en Google Colab.
# Se utilizan para comprobar que la migración conserva
# los mismos resultados.

resultados_esperados = {
    "HAN": {
        "antes": {1: 16.0, 13: 16.0},
        "despues": {1: 16.0, 13: 16.0}
    },
    "NYT": {
        "antes": {17: 73.0, 19: 61.0},
        "despues": {17: 73.0, 19: 20.0}
    },
    "FOS": {
        "antes": {7: 55.0, 37: 58.8},
        "despues": {7: 55.0, 37: 58.8}
    },
    "PES": {
        "antes": {1: 151.0, 7: 101.0},
        "despues": {1: 151.0, 7: 101.0}
    }
}


def comprobar_resultado(nombre, etapa, analisis):

    esperados = resultados_esperados[nombre][etapa]
    obtenidos = analisis["resultados"]

    assert set(obtenidos) == set(esperados), (
        f"Fuentes incorrectas en {nombre} ({etapa})."
    )

    for fuente, esperado in esperados.items():

        resultado = obtenidos[fuente]
        validacion = resultado["validacion"]

        # Comprobar el flujo máximo contra Colab.
        assert isclose(
            resultado["flujo_maximo"],
            esperado,
            rel_tol=1e-9,
            abs_tol=1e-6
        ), (
            f"Flujo diferente en {nombre} ({etapa}), "
            f"fuente {fuente}: "
            f"{resultado['flujo_maximo']} != {esperado}"
        )

        # Comprobar las tres validaciones del algoritmo.
        assert validacion["capacidad"], (
            f"Se excedió una capacidad en {nombre}, fuente {fuente}."
        )

        assert validacion["conservacion"], (
            f"No se conserva el flujo en {nombre}, fuente {fuente}."
        )

        assert validacion["maximo_minimo_corte"], (
            f"Max-flow/min-cut no coincide en {nombre}, fuente {fuente}."
        )

        # Comprobar que ninguna tubería exceda su capacidad.
        for tuberia in resultado["tuberias"]:

            assert tuberia["utilizado"] <= tuberia["capacidad"] + 1e-6

        print(
            f"  Fuente {fuente} -> destino {resultado['destino']} "
            f"| flujo: {resultado['flujo_maximo']:.2f} "
            f"| corte mínimo: {resultado['corte_minimo']:.2f} "
            f"| capacidades: OK "
            f"| conservación: OK"
        )


def main():

    nombres = ["HAN", "NYT", "FOS", "PES"]

    for nombre in nombres:

        print("\n" + "=" * 65)
        print("INSTANCIA:", nombre)
        print("=" * 65)

        original = leer_grafo(f"graphs/{nombre}.txt")
        expandido = expandir_red(original)

        # Analizar las dos versiones de la red.
        for etapa, grafo in [
            ("antes", original),
            ("despues", expandido)
        ]:

            print("\nRED:", etapa.upper())

            analisis = analizar_flujo_maximo(grafo)

            comprobar_resultado(
                nombre,
                etapa,
                analisis
            )

            print(
                "Tuberías cerradas:",
                len(analisis["tuberias_cerradas"])
            )

            print(
                "Validación de la etapa:",
                "CORRECTA"
            )

    print("\n" + "=" * 65)
    print("TODAS LAS PRUEBAS DE EDMONDS-KARP FUERON CORRECTAS.")
    print("=" * 65)


if __name__ == "__main__":
    main()
