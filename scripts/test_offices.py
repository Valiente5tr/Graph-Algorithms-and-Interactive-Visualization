from backend.app.graph.loader import leer_grafo
from backend.app.graph.expansion import expandir_red

from backend.app.algorithms.office import (
    analizar_nueva_oficina,
    reporte_nueva_oficina
)

import os

nombres = ["HAN", "NYT", "FOS", "PES"]

os.makedirs("outputs", exist_ok=True)

for nombre in nombres:

    print("\n" + "=" * 65)
    print("INSTANCIA:", nombre)
    print("=" * 65)

    grafo = leer_grafo(f"graphs/{nombre}.txt")
    expandido = expandir_red(grafo)

    analisis = analizar_nueva_oficina(expandido)

    solo = analisis["solo"]
    propuesta = analisis["propuesta"]
    mejor = analisis["mejor"]

    print("\nRESULTADOS GENERALES")

    print("Oficina actual:", solo["oficina"])
    print("Nueva oficina propuesta:", propuesta["oficinas"][-1])
    print("Mejor oficina encontrada:", mejor["oficinas"][-1])

    print("\nJORNADAS")

    print("Un ingeniero:", round(solo["total"], 2))
    print("Con oficina propuesta:", round(propuesta["maximo"], 2))
    print("Con mejor oficina:", round(mejor["maximo"], 2))

    print("\nVALIDACIONES")

    for escenario in [propuesta, mejor]:

        for ruta in escenario["rutas"]:

            oficina = ruta["oficina"]

            assert ruta["camino"][0] == oficina
            assert ruta["camino"][-1] == oficina
            assert len(ruta["no_alcanzables"]) == 0

            visitados = set(ruta["camino"])
            nodos_asignados = set(escenario["zonas"][oficina])

            assert nodos_asignados.issubset(visitados)

            suma = sum(paso[2] for paso in ruta["pasos"])

            assert abs(suma - ruta["total"]) < 1e-6

    print("Rutas y asignaciones: OK")

    lineas = reporte_nueva_oficina(analisis, expandido)

    ruta_salida = f"outputs/{nombre}_oficinas.txt"

    with open(ruta_salida, "w", encoding="utf-8") as archivo:
        archivo.write("\n".join(lineas))

    print("Reporte guardado:", ruta_salida)

    print("\n" + "\n".join(lineas))

print("\nTODOS LOS ANALISIS DE OFICINAS TERMINARON.")