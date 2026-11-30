import csv
import io
import json

import pytest

from fastapi.testclient import TestClient

from backend.app.main import app


client = TestClient(app)


@pytest.mark.parametrize("expanded", [False, True])
def test_export_json(expanded):
    response = client.get(
        "/api/instances/HAN/export/json",
        params={"expanded": expanded},
    )

    assert response.status_code == 200
    assert response.headers["content-type"].startswith(
        "application/json"
    )

    assert "attachment;" in response.headers["content-disposition"]

    data = response.json()

    assert data["metadata"]["application"] == "AQUANET"
    assert data["metadata"]["instance"] == "HAN"
    assert data["metadata"]["expanded"] is expanded

    assert data["network"]["nodes"]
    assert data["network"]["edges"]

    assert data["analysis"]["sectorization"]
    assert data["analysis"]["maximum_flow"]
    assert data["analysis"]["sampling"]


@pytest.mark.parametrize("expanded", [False, True])
def test_export_csv(expanded):
    response = client.get(
        "/api/instances/HAN/export/csv",
        params={"expanded": expanded},
    )

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/csv")

    assert "attachment;" in response.headers["content-disposition"]

    contenido = response.content.decode("utf-8-sig")

    filas = list(
        csv.DictReader(io.StringIO(contenido))
    )

    assert len(filas) > 0

    tipos = {
        fila["tipo"]
        for fila in filas
    }

    assert "nodo" in tipos
    assert "tuberia" in tipos
    assert "nodo_sector" in tipos
    assert "frescura" in tipos
    assert "resumen_flujo" in tipos
    assert "flujo_tuberia" in tipos
    assert "paso_muestreo" in tipos

    if expanded:
        assert "oficina_propuesta" in tipos
        assert "oficina_optima" in tipos


@pytest.mark.parametrize("expanded", [False, True])
def test_export_pdf(expanded):
    response = client.get(
        "/api/instances/HAN/export/pdf",
        params={"expanded": expanded},
    )

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"

    assert "attachment;" in response.headers["content-disposition"]

    assert response.content.startswith(b"%PDF-")
    assert len(response.content) > 1000


def test_export_instancia_inexistente():
    response = client.get(
        "/api/instances/ABC/export/json"
    )

    assert response.status_code == 404


def test_export_formato_no_admitido():
    response = client.get(
        "/api/instances/HAN/export/xml"
    )

    assert response.status_code == 422