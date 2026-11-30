import csv
import json

from datetime import datetime, timezone
from io import BytesIO, StringIO
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import landscape, A4
from reportlab.lib.styles import (
    getSampleStyleSheet,
    ParagraphStyle,
)
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    LongTable,
    KeepTogether,
)


def _formato(valor):
    if isinstance(valor, float):
        return round(valor, 4)
    return valor


def generar_json(network, analysis):
    contenido = {
        "metadata": {
            "application": "AQUANET",
            "exported_at": datetime.now(timezone.utc).isoformat(),
            "instance": network["instance"],
            "expanded": network["expanded"],
            "format_version": "1.0",
        },
        "network": network,
        "analysis": analysis,
    }

    return json.dumps(
        contenido,
        ensure_ascii=False,
        indent=2,
        allow_nan=False,
    ).encode("utf-8")


def generar_csv(network, analysis):
    output = StringIO(newline="")
    writer = csv.writer(output)

    writer.writerow([
        "tipo",
        "instancia",
        "red",
        "sector",
        "fuente",
        "destino",
        "nodo",
        "coordenada_x",
        "coordenada_y",
        "es_fuente",
        "es_oficina",
        "es_nuevo",
        "tuberia_origen",
        "tuberia_destino",
        "longitud",
        "capacidad",
        "flujo_utilizado",
        "capacidad_disponible",
        "utilizacion_porcentaje",
        "direccion",
        "flujo_maximo",
        "corte_minimo",
        "distancia",
        "orden",
        "detalle",
    ])

    nombre = network["instance"]
    etapa = "expandida" if network["expanded"] else "original"

    def escribir(tipo, **datos):
        fila = {
            "tipo": tipo,
            "instancia": nombre,
            "red": etapa,
        }

        fila.update(datos)

        writer.writerow([
            _formato(fila.get(columna, ""))
            for columna in [
                "tipo",
                "instancia",
                "red",
                "sector",
                "fuente",
                "destino",
                "nodo",
                "coordenada_x",
                "coordenada_y",
                "es_fuente",
                "es_oficina",
                "es_nuevo",
                "tuberia_origen",
                "tuberia_destino",
                "longitud",
                "capacidad",
                "flujo_utilizado",
                "capacidad_disponible",
                "utilizacion_porcentaje",
                "flujo_maximo",
                "corte_minimo",
                "distancia",
                "orden",
                "detalle",
            ]
        ])

    # -----------------------------------------
    # INFORMACIÓN GENERAL
    # -----------------------------------------

    escribir(
        "resumen",
        detalle=json.dumps(
            network["counts"],
            ensure_ascii=False,
        ),
    )

    # -----------------------------------------
    # NODOS
    # -----------------------------------------

    sector_por_nodo = analysis["sectorization"]["node_sources"]

    for nodo in network["nodes"]:
        escribir(
            "nodo",
            sector=sector_por_nodo.get(str(nodo["id"]), ""),
            nodo=nodo["id"],
            coordenada_x=nodo["x"],
            coordenada_y=nodo["y"],
            es_fuente=nodo["is_source"],
            es_oficina=nodo["is_office"],
            es_nuevo=nodo["is_new"],
        )

    # -----------------------------------------
    # TUBERÍAS
    # -----------------------------------------

    for tuberia in network["edges"]:
        escribir(
            "tuberia",
            tuberia_origen=tuberia["source"],
            tuberia_destino=tuberia["target"],
            longitud=tuberia["length"],
            capacidad=tuberia["capacity"],
        )

    # -----------------------------------------
    # SECTORIZACIÓN
    # -----------------------------------------

    for fuente, nodos in analysis["sectorization"]["sectors"].items():
        for nodo in nodos:
            escribir(
                "nodo_sector",
                sector=fuente,
                fuente=fuente,
                nodo=nodo,
            )

    for tuberia in analysis["sectorization"]["closed_pipes"]:
        escribir(
            "tuberia_cerrada",
            tuberia_origen=tuberia["u"],
            tuberia_destino=tuberia["v"],
        )

    # -----------------------------------------
    # FRESCURA
    # -----------------------------------------

    for resultado in analysis["freshness"]:
        escribir(
            "frescura",
            fuente=resultado["source"],
            destino=resultado["destination"],
            distancia=resultado["distance"],
        )

    # -----------------------------------------
    # FLUJO MÁXIMO
    # -----------------------------------------

    for resultado in analysis["maximum_flow"]:
        escribir(
            "resumen_flujo",
            fuente=resultado["source"],
            destino=resultado["destination"],
            flujo_maximo=resultado["maximum_flow"],
            corte_minimo=resultado["minimum_cut_capacity"],
            distancia=resultado["destination_distance"],
        )

        for tuberia in resultado["pipes"]:
            escribir(
                "flujo_tuberia",
                fuente=resultado["source"],
                tuberia_origen=tuberia["u"],
                tuberia_destino=tuberia["v"],
                capacidad=tuberia["capacity"],
                flujo_utilizado=tuberia["used"],
                capacidad_disponible=tuberia["remaining"],
                utilizacion_porcentaje=tuberia["utilization_percent"],
                direccion=tuberia["direction"],
                flujo_maximo=resultado["maximum_flow"],
                corte_minimo=resultado["minimum_cut_capacity"],
            )

    # -----------------------------------------
    # RUTA DE MUESTREO
    # -----------------------------------------

    ruta = analysis["sampling"]

    escribir(
        "resumen_muestreo",
        fuente=ruta["office"],
        distancia=ruta["total_length"],
        detalle=json.dumps(
            ruta["unreachable_nodes"],
            ensure_ascii=False,
        ),
    )

    for indice, paso in enumerate(ruta["steps"], start=1):
        escribir(
            "paso_muestreo",
            tuberia_origen=paso["from"],
            tuberia_destino=paso["to"],
            longitud=paso["length"],
            orden=indice,
        )

    # -----------------------------------------
    # ANÁLISIS DE OFICINAS
    # -----------------------------------------

    oficinas = analysis["office_analysis"]

    if oficinas is not None:
        for tipo, caso in (
            ("oficina_propuesta", oficinas["proposed"]),
            ("oficina_optima", oficinas["best"]),
        ):
            escribir(
                tipo,
                nodo=caso["new_office_node"],
                distancia=caso["total_distance"],
                flujo_maximo=caso["max_workload"],
            )

        for indice, candidato in enumerate(
            oficinas["top_candidates"],
            start=1,
        ):
            escribir(
                "candidato_oficina",
                nodo=candidato["node"],
                distancia=candidato["total_distance"],
                flujo_maximo=candidato["max_workload"],
                orden=indice,
            )

    return output.getvalue().encode("utf-8-sig")


def _parrafo(texto, estilo):
    return Paragraph(
        escape(str(texto)),
        estilo,
    )


def _crear_tabla(filas, anchos, styles):
    tabla = LongTable(
        filas,
        colWidths=anchos,
        repeatRows=1,
        hAlign="LEFT",
    )

    tabla.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#172b4d")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 7),
            ("LEADING", (0, 0), (-1, -1), 9),
            ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#f4f7fb")),
            ("TEXTCOLOR", (0, 1), (-1, -1), colors.HexColor("#243247")),
            ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#d9e2ef")),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 5),
            ("RIGHTPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ])
    )

    return tabla


def generar_pdf(network, analysis):
    buffer = BytesIO()

    documento = SimpleDocTemplate(
        buffer,
        pagesize=landscape(A4),
        rightMargin=14 * mm,
        leftMargin=14 * mm,
        topMargin=17 * mm,
        bottomMargin=16 * mm,
        title=(
            f"AQUANET - {network['instance']} - "
            f"{'Expandida' if network['expanded'] else 'Original'}"
        ),
        author="AQUANET",
    )

    styles = getSampleStyleSheet()

    styles.add(
        ParagraphStyle(
            name="AquaTitle",
            parent=styles["Title"],
            textColor=colors.HexColor("#173b70"),
            fontSize=21,
            leading=25,
            alignment=TA_CENTER,
            spaceAfter=5,
        )
    )

    styles.add(
        ParagraphStyle(
            name="AquaSubtitle",
            parent=styles["Normal"],
            textColor=colors.HexColor("#64748b"),
            fontSize=9,
            alignment=TA_CENTER,
            spaceAfter=15,
        )
    )

    styles.add(
        ParagraphStyle(
            name="AquaHeading",
            parent=styles["Heading2"],
            textColor=colors.HexColor("#1d4ed8"),
            fontSize=12,
            leading=15,
            spaceBefore=12,
            spaceAfter=7,
        )
    )

    styles.add(
        ParagraphStyle(
            name="AquaBody",
            parent=styles["BodyText"],
            fontSize=8,
            leading=11,
            textColor=colors.HexColor("#243247"),
        )
    )

    story = []

    nombre = network["instance"]
    expanded = network["expanded"]
    etapa = "Red expandida" if expanded else "Red original"

    # -----------------------------------------
    # PORTADA Y RESUMEN
    # -----------------------------------------

    story.append(
        Paragraph("AQUANET", styles["AquaTitle"])
    )

    story.append(
        Paragraph(
            "Reporte técnico de análisis y optimización "
            "de redes de distribución de agua",
            styles["AquaSubtitle"],
        )
    )

    story.append(
        Paragraph(
            f"Instancia {escape(nombre)} · {escape(etapa)}",
            styles["Heading1"],
        )
    )

    story.append(Spacer(1, 5 * mm))

    resumen = [
        ["Indicador", "Resultado"],
        ["Nodos", network["counts"]["nodes"]],
        ["Tuberías", network["counts"]["edges"]],
        ["Fuentes", network["counts"]["sources"]],
        ["Oficinas", network["counts"]["offices"]],
        [
            "Sectores",
            analysis["sectorization"]["total_sectors"],
        ],
    ]

    story.append(
        _crear_tabla(
            resumen,
            [100 * mm, 45 * mm],
            styles,
        )
    )

    # -----------------------------------------
    # SECTORIZACIÓN
    # -----------------------------------------

    story.append(
        Paragraph("1. Sectorización de la red", styles["AquaHeading"])
    )

    sectores = [
        ["Fuente", "Cantidad de nodos", "Nodos asignados"]
    ]

    for fuente, nodos in analysis["sectorization"]["sectors"].items():
        sectores.append([
            str(fuente),
            str(len(nodos)),
            ", ".join(str(n) for n in sorted(nodos)),
        ])

    story.append(
        _crear_tabla(
            sectores,
            [35 * mm, 45 * mm, 220 * mm],
            styles,
        )
    )

    story.append(
        Paragraph(
            f"Tuberías cerradas entre sectores: "
            f"{len(analysis['sectorization']['closed_pipes'])}",
            styles["AquaBody"],
        )
    )

    # -----------------------------------------
    # FRESCURA
    # -----------------------------------------

    story.append(
        Paragraph("2. Frescura del agua", styles["AquaHeading"])
    )

    frescura = [
        ["Fuente", "Nodo más lejano", "Distancia"]
    ]

    for resultado in analysis["freshness"]:
        frescura.append([
            str(resultado["source"]),
            str(resultado["destination"]),
            f"{resultado['distance']:.2f}",
        ])

    story.append(
        _crear_tabla(
            frescura,
            [60 * mm, 70 * mm, 70 * mm],
            styles,
        )
    )

    # -----------------------------------------
    # FLUJO MÁXIMO
    # -----------------------------------------

    story.append(
        Paragraph("3. Flujo máximo por sector", styles["AquaHeading"])
    )

    flujos = [
        [
            "Fuente",
            "Destino",
            "Flujo máximo",
            "Corte mínimo",
            "Distancia",
            "Validación",
        ]
    ]

    for resultado in analysis["maximum_flow"]:
        validacion = resultado["validation"]

        correcto = all([
            validacion["capacidad"],
            validacion["conservacion"],
            validacion["maximo_minimo_corte"],
        ])

        flujos.append([
            str(resultado["source"]),
            str(resultado["destination"]),
            f"{resultado['maximum_flow']:.2f}",
            f"{resultado['minimum_cut_capacity']:.2f}",
            f"{resultado['destination_distance']:.2f}",
            "Correcta" if correcto else "Revisar",
        ])

    story.append(
        _crear_tabla(
            flujos,
            [35 * mm, 35 * mm, 45 * mm, 45 * mm, 45 * mm, 45 * mm],
            styles,
        )
    )

    tuberias_flujo = [
        [
            "Fuente",
            "Tubería",
            "Capacidad",
            "Utilizado",
            "Disponible",
            "Uso (%)",
        ]
    ]

    for resultado in analysis["maximum_flow"]:
        for pipe in resultado["pipes"]:
            tuberias_flujo.append([
                str(resultado["source"]),
                f"{pipe['u']} - {pipe['v']}",
                f"{pipe['capacity']:.2f}",
                f"{pipe['used']:.2f}",
                f"{pipe['remaining']:.2f}",
                f"{pipe['utilization_percent']:.2f}",
            ])

    story.append(Spacer(1, 3 * mm))

    story.append(
        _crear_tabla(
            tuberias_flujo,
            [30 * mm, 40 * mm, 42 * mm, 42 * mm, 42 * mm, 42 * mm],
            styles,
        )
    )

    # -----------------------------------------
    # MUESTREO
    # -----------------------------------------

    ruta = analysis["sampling"]

    story.append(
        Paragraph("4. Ruta de muestreo", styles["AquaHeading"])
    )

    story.append(
        Paragraph(
            f"Oficina de inicio: {ruta['office']} · "
            f"Distancia total: {ruta['total_length']:.2f} · "
            f"Tramos recorridos: {len(ruta['steps'])}",
            styles["AquaBody"],
        )
    )

    story.append(
        Paragraph(
            "Secuencia: "
            + " → ".join(str(nodo) for nodo in ruta["path"]),
            styles["AquaBody"],
        )
    )

    if ruta["unreachable_nodes"]:
        story.append(
            Paragraph(
                "Nodos no alcanzables: "
                + ", ".join(
                    str(nodo)
                    for nodo in ruta["unreachable_nodes"]
                ),
                styles["AquaBody"],
            )
        )

    pasos = [
        ["Paso", "Origen", "Destino", "Longitud"]
    ]

    for indice, paso in enumerate(ruta["steps"], start=1):
        pasos.append([
            str(indice),
            str(paso["from"]),
            str(paso["to"]),
            f"{paso['length']:.2f}",
        ])

    story.append(
        _crear_tabla(
            pasos,
            [30 * mm, 45 * mm, 45 * mm, 55 * mm],
            styles,
        )
    )

    # -----------------------------------------
    # OFICINAS
    # -----------------------------------------

    oficinas = analysis["office_analysis"]

    if oficinas is not None:
        story.append(
            Paragraph(
                "5. Optimización de nueva oficina",
                styles["AquaHeading"],
            )
        )

        comparacion = [
            [
                "Alternativa",
                "Nodo",
                "Jornada más larga",
                "Distancia total",
            ],
            [
                "Propuesta",
                str(oficinas["proposed"]["new_office_node"]),
                f"{oficinas['proposed']['max_workload']:.2f}",
                f"{oficinas['proposed']['total_distance']:.2f}",
            ],
            [
                "Mejor ubicación",
                str(oficinas["best"]["new_office_node"]),
                f"{oficinas['best']['max_workload']:.2f}",
                f"{oficinas['best']['total_distance']:.2f}",
            ],
        ]

        story.append(
            _crear_tabla(
                comparacion,
                [60 * mm, 45 * mm, 65 * mm, 65 * mm],
                styles,
            )
        )

        candidatos = [
            [
                "Posición",
                "Nodo",
                "Jornada máxima",
                "Distancia total",
            ]
        ]

        for indice, candidato in enumerate(
            oficinas["top_candidates"],
            start=1,
        ):
            candidatos.append([
                str(indice),
                str(candidato["node"]),
                f"{candidato['max_workload']:.2f}",
                f"{candidato['total_distance']:.2f}",
            ])

        story.append(Spacer(1, 3 * mm))

        story.append(
            _crear_tabla(
                candidatos,
                [35 * mm, 45 * mm, 65 * mm, 65 * mm],
                styles,
            )
        )

    # -----------------------------------------
    # NOTA METODOLÓGICA Y PIE DE PÁGINA
    # -----------------------------------------

    story.append(Spacer(1, 8 * mm))

    story.append(
        Paragraph(
            "Nota: las distancias y capacidades se expresan "
            "en las unidades definidas por los datos de entrada. "
            "Los resultados corresponden a la instancia y al "
            "estado de red indicados en este documento.",
            styles["AquaBody"],
        )
    )

    def pie_pagina(canvas, doc):
        canvas.saveState()

        ancho, _ = landscape(A4)

        canvas.setStrokeColor(colors.HexColor("#d9e2ef"))
        canvas.line(
            14 * mm,
            12 * mm,
            ancho - 14 * mm,
            12 * mm,
        )

        canvas.setFont("Helvetica", 7)
        canvas.setFillColor(colors.HexColor("#64748b"))

        canvas.drawString(
            14 * mm,
            7 * mm,
            "AQUANET · Water Network Optimization",
        )

        canvas.drawRightString(
            ancho - 14 * mm,
            7 * mm,
            f"Página {doc.page}",
        )

        canvas.restoreState()

    documento.build(
        story,
        onFirstPage=pie_pagina,
        onLaterPages=pie_pagina,
    )

    return buffer.getvalue()