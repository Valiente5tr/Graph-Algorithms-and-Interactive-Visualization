import pytest

from fastapi.testclient import TestClient

from backend.app.main import app


client = TestClient(app)


def test_health_check():
    response = client.get("/api/health")

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "ok"
    assert data["service"] == "water-network-api"


def test_list_instances():
    response = client.get("/api/instances")

    assert response.status_code == 200

    data = response.json()

    assert data["total"] == 4
    assert set(data["instances"]) == {"HAN", "NYT", "FOS", "PES"}


@pytest.mark.parametrize(
    "nombre,nodos_originales,nodos_expandidos",
    [
        ("HAN", 32, 35),
        ("NYT", 20, 23),
        ("FOS", 37, 39),
        ("PES", 71, 73),
    ],
)
def test_obtener_red(nombre, nodos_originales, nodos_expandidos):
    # Comprobar la red original.
    response = client.get(
        f"/api/instances/{nombre}/network"
    )

    assert response.status_code == 200

    data = response.json()

    assert data["instance"] == nombre
    assert data["expanded"] is False
    assert data["counts"]["nodes"] == nodos_originales
    assert len(data["nodes"]) == nodos_originales
    assert len(data["edges"]) > 0
    assert len(data["sources"]) > 0

    ids = [nodo["id"] for nodo in data["nodes"]]

    assert len(ids) == len(set(ids))

    # Comprobar la red expandida.
    response = client.get(
        f"/api/instances/{nombre}/network",
        params={"expanded": True},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["expanded"] is True
    assert data["counts"]["nodes"] == nodos_expandidos
    assert len(data["nodes"]) == nodos_expandidos
    assert len(data["new_nodes"]) > 0

    nodos_nuevos = [
        nodo["id"]
        for nodo in data["nodes"]
        if nodo["is_new"]
    ]

    assert set(nodos_nuevos) == set(data["new_nodes"])


def test_instancia_inexistente():
    response = client.get(
        "/api/instances/ABC/network"
    )

    assert response.status_code == 404

FLUJOS_API_ESPERADOS = {
    "HAN": {
        False: {1: 16, 13: 16},
        True: {1: 16, 13: 16},
    },
    "NYT": {
        False: {17: 73, 19: 61},
        True: {17: 73, 19: 20},
    },
    "FOS": {
        False: {7: 55, 37: 58.8},
        True: {7: 55, 37: 58.8},
    },
    "PES": {
        False: {1: 151, 7: 101},
        True: {1: 151, 7: 101},
    },
}


@pytest.mark.parametrize("nombre", ["HAN", "NYT", "FOS", "PES"])
@pytest.mark.parametrize("expanded", [False, True])
def test_analisis_completo(nombre, expanded):
    response = client.get(
        f"/api/instances/{nombre}/analysis",
        params={"expanded": expanded},
    )

    assert response.status_code == 200

    data = response.json()

    # Información general.
    assert data["instance"] == nombre
    assert data["expanded"] is expanded
    assert data["network"]["nodes"] > 0
    assert data["network"]["edges"] > 0

    # Sectorización.
    sectorizacion = data["sectorization"]

    assert sectorizacion["total_sectors"] == 2
    assert len(sectorizacion["sectors"]) == 2
    assert sectorizacion["node_sources"]

    # Frescura.
    assert len(data["freshness"]) == 2

    for sector in data["freshness"]:
        assert sector["destination"] is not None
        assert sector["distance"] >= 0

    # Flujo máximo.
    flujos = {
        resultado["source"]: resultado["maximum_flow"]
        for resultado in data["maximum_flow"]
    }

    esperados = FLUJOS_API_ESPERADOS[nombre][expanded]

    assert set(flujos) == set(esperados)

    for fuente, esperado in esperados.items():
        assert flujos[fuente] == pytest.approx(
            esperado,
            abs=1e-6,
        )

    for resultado in data["maximum_flow"]:
        validacion = resultado["validation"]

        assert validacion["capacidad"]
        assert validacion["conservacion"]
        assert validacion["maximo_minimo_corte"]

        for tuberia in resultado["pipes"]:
            assert tuberia["used"] <= tuberia["capacity"] + 1e-6

    # Ruta de muestreo.
    sampling = data["sampling"]

    assert sampling["path"]
    assert sampling["total_length"] >= 0

    # Análisis de nueva oficina.
    if expanded:
        oficinas = data["office_analysis"]

        assert oficinas is not None
        assert oficinas["proposed"]["new_office_node"] is not None
        assert oficinas["best"]["new_office_node"] is not None
        assert len(oficinas["top_candidates"]) > 0
    else:
        assert data["office_analysis"] is None