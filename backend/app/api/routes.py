from pathlib import Path

from fastapi import APIRouter, HTTPException, Query

from backend.app.graph.loader import leer_grafo
from backend.app.graph.expansion import expandir_red

from typing import Literal

from fastapi import Response

from backend.app.services.exports import (
    generar_json,
    generar_csv,
    generar_pdf,
)


router = APIRouter(prefix="/api")

ROOT = Path(__file__).resolve().parents[3]
CARPETA_GRAFOS = ROOT / "graphs"

INSTANCIAS = ("HAN", "NYT", "FOS", "PES")


@router.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "water-network-api",
    }


@router.get("/instances")
def list_instances():
    disponibles = []

    for nombre in INSTANCIAS:
        archivo = CARPETA_GRAFOS / f"{nombre}.txt"

        if archivo.exists():
            disponibles.append(nombre)

    return {
        "instances": disponibles,
        "total": len(disponibles),
    }


def cargar_instancia(nombre: str, expanded: bool):
    nombre = nombre.upper()

    if nombre not in INSTANCIAS:
        raise HTTPException(
            status_code=404,
            detail=f"La instancia '{nombre}' no existe.",
        )

    archivo = CARPETA_GRAFOS / f"{nombre}.txt"

    if not archivo.exists():
        raise HTTPException(
            status_code=404,
            detail=f"No se encontró el archivo {nombre}.txt.",
        )

    grafo = leer_grafo(str(archivo))

    if expanded:
        grafo = expandir_red(grafo)

    return nombre, grafo


@router.get("/instances/{name}/network")
def get_network(
    name: str,
    expanded: bool = Query(default=False),
):
    nombre, grafo = cargar_instancia(name, expanded)

    # Identificadores de los nodos incorporados en la expansión.
    nodos_nuevos = {
        par[0]
        for par in grafo["agregados"]
    }

    oficinas = sorted(grafo["oficinas"])

    nodos = []

    for id_nodo, datos in sorted(grafo["nodos"].items()):
        nodos.append({
            "id": id_nodo,
            "x": float(datos["x"]),
            "y": float(datos["y"]),
            "is_source": bool(datos["fuente"]),
            "is_office": id_nodo in oficinas,
            "is_new": id_nodo in nodos_nuevos,
        })

    aristas = []

    for arista in grafo["aristas"]:
        aristas.append({
            "source": arista["u"],
            "target": arista["v"],
            "length": float(arista["longitud"]),
            "capacity": float(arista["capacidad"]),
        })

    fuentes = sorted(
        id_nodo
        for id_nodo, datos in grafo["nodos"].items()
        if datos["fuente"]
    )

    return {
        "instance": nombre,
        "expanded": expanded,
        "nodes": nodos,
        "edges": aristas,
        "sources": fuentes,
        "offices": oficinas,
        "new_nodes": sorted(nodos_nuevos),
        "counts": {
            "nodes": len(nodos),
            "edges": len(aristas),
            "sources": len(fuentes),
            "offices": len(oficinas),
        },
    }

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

def serializar_ruta(ruta):
    return {
        "office": ruta["oficina"],
        "nodes_to_sample": ruta["nodos"],
        "steps": [
            {
                "from": u,
                "to": v,
                "length": float(longitud),
            }
            for u, v, longitud in ruta["pasos"]
        ],
        "path": ruta["camino"],
        "total_length": float(ruta["total"]),
        "unreachable_nodes": ruta["no_alcanzables"],
    }


def serializar_caso_oficina(caso):
    return {
        "offices": caso["oficinas"],
        "new_office_node": caso["oficinas"][-1],
        "max_workload": float(caso["maximo"]),
        "total_distance": float(caso["total"]),
        "zones": {
            str(oficina): sorted(nodos)
            for oficina, nodos in caso["zonas"].items()
        },
        "routes": [
            serializar_ruta(ruta)
            for ruta in caso["rutas"]
        ],
    }


@router.get("/instances/{name}/analysis")
def get_network_analysis(
    name: str,
    expanded: bool = Query(default=False),
):
    nombre, grafo = cargar_instancia(name, expanded)

    # -----------------------------------------
    # 1. SECTORIZACIÓN
    # -----------------------------------------

    sectores, fuente_asignada, distancias_sector, tuberias_cerradas = (
        sectorizar(grafo)
    )

    sectorizacion = {
        "total_sectors": len(sectores),
        "sectors": {
            str(fuente): sorted(nodos)
            for fuente, nodos in sectores.items()
        },
        "node_sources": {
            str(nodo): fuente
            for nodo, fuente in fuente_asignada.items()
        },
        "closed_pipes": tuberias_cerradas,
    }

    # -----------------------------------------
    # 2. FRESCURA DEL AGUA
    # -----------------------------------------

    frescura = calcular_frescura(
        sectores,
        distancias_sector,
    )

    frescura_json = [
        {
            "source": fuente,
            "destination": datos["destino"],
            "distance": float(datos["distancia"]),
        }
        for fuente, datos in frescura.items()
    ]

    # -----------------------------------------
    # 3. FLUJO MÁXIMO
    # -----------------------------------------

    analisis_flujo = analizar_flujo_maximo(grafo)

    flujos = []

    for fuente, resultado in analisis_flujo["resultados"].items():
        tuberias = []

        for tuberia in resultado["tuberias"]:
            tuberias.append({
                "u": tuberia["u"],
                "v": tuberia["v"],
                "capacity": float(tuberia["capacidad"]),
                "used": float(tuberia["utilizado"]),
                "remaining": float(tuberia["restante"]),
                "utilization_percent": float(tuberia["porcentaje"]),
                "net_flow": float(tuberia["flujo_neto"]),
                "direction": tuberia["sentido"],
            })

        flujos.append({
            "source": resultado["fuente"],
            "destination": resultado["destino"],
            "destination_distance": float(
                resultado["distancia_destino"]
            ),
            "sector_nodes": resultado["nodos_sector"],
            "maximum_flow": float(resultado["flujo_maximo"]),
            "minimum_cut_capacity": float(resultado["corte_minimo"]),
            "augmentations": resultado["aumentos"],
            "pipes": tuberias,
            "validation": resultado["validacion"],
        })

    # -----------------------------------------
    # 4. RUTA DE MUESTREO
    # -----------------------------------------

    distancias, siguiente = distancias_minimas(grafo)

    if not grafo["oficinas"]:
        raise HTTPException(
            status_code=422,
            detail="La instancia no tiene una oficina definida.",
        )

    ruta = ruta_muestras(
        grafo,
        grafo["oficinas"][0],
        distancias,
        siguiente,
    )

    sampling = serializar_ruta(ruta)

    # -----------------------------------------
    # 5. NUEVA OFICINA
    # -----------------------------------------

    oficinas_json = None

    if expanded:
        analisis_oficina = analizar_nueva_oficina(grafo)

        oficinas_json = {
            "proposed": serializar_caso_oficina(
                analisis_oficina["propuesta"]
            ),
            "best": serializar_caso_oficina(
                analisis_oficina["mejor"]
            ),
            "top_candidates": [
                {
                    "node": caso["oficinas"][-1],
                    "max_workload": float(caso["maximo"]),
                    "total_distance": float(caso["total"]),
                }
                for caso in analisis_oficina["candidatos"][:5]
            ],
        }

    # -----------------------------------------
    # RESPUESTA
    # -----------------------------------------

    return {
        "instance": nombre,
        "expanded": expanded,
        "network": {
            "nodes": len(grafo["nodos"]),
            "edges": len(grafo["aristas"]),
            "offices": grafo["oficinas"],
        },
        "sectorization": sectorizacion,
        "freshness": frescura_json,
        "maximum_flow": flujos,
        "sampling": sampling,
        "office_analysis": oficinas_json,
    }

@router.get("/instances/{name}/export/{file_format}")
def export_instance(
    name: str,
    file_format: Literal["json", "csv", "pdf"],
    expanded: bool = Query(default=False),
):
    # Recuperar geometría y análisis con los servicios existentes.
    network = get_network(name, expanded)
    analysis = get_network_analysis(name, expanded)

    # Generar el archivo solicitado.
    if file_format == "json":
        contenido = generar_json(network, analysis)
        media_type = "application/json"

    elif file_format == "csv":
        contenido = generar_csv(network, analysis)
        media_type = "text/csv; charset=utf-8"

    else:
        contenido = generar_pdf(network, analysis)
        media_type = "application/pdf"

    etapa = "expandida" if expanded else "original"

    filename = (
        f"AQUANET_{network['instance']}_{etapa}.{file_format}"
    )

    return Response(
        content=contenido,
        media_type=media_type,
        headers={
            "Content-Disposition": (
                f'attachment; filename="{filename}"'
            ),
        },
    )
