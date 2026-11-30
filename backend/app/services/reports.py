def _formato(numero):
    numero = round(numero, 2)
    if numero == int(numero):
        return str(int(numero))
    return str(numero)


def reporte_sectores(sectores, tuberiasCerradas):
    lineas = []

    lineas.append("3. SECTORIZACIÓN")
    lineas.append("Número de sectores: " + str(len(sectores)))
    lineas.append("")

    for fuente, nodos in sectores.items():
        lineas.append("Sector: " + str(fuente))
        lineas.append("Fuente: " + str(fuente))
        lineas.append("Cantidad de nodos: " + str(len(nodos)))
        lineas.append("Nodos: " + str(sorted(nodos)))
        lineas.append("")

    lineas.append("Tuberías cerradas: " + str(len(tuberiasCerradas)))

    for arista in tuberiasCerradas:
        lineas.append(str(arista["u"]) + " - " + str(arista["v"]))

    lineas.append("")
    return lineas


def reporte_frescura(frescura):
    lineas = []

    lineas.append("4. FRESCURA DEL AGUA")
    lineas.append("")

    for fuente, datos in frescura.items():
        lineas.append("Sector: " + str(fuente))
        lineas.append("Fuente: " + str(datos["origen"]))
        lineas.append("Nodo más lejano: " + str(datos["destino"]))
        lineas.append("Distancia: " + _formato(datos["distancia"]))
        lineas.append("")

    return lineas


def reporte_flujo_maximo(analisis, nombre, etapa):
    lineas = []

    lineas.append("5. FLUJO MAXIMO POR SECTOR")
    lineas.append("Instancia: " + nombre)
    lineas.append("Red: " + etapa)
    lineas.append("Capacidades tomadas del atributo 'capacidad'.")
    lineas.append("")

    for fuente in sorted(analisis["resultados"]):
        resultado = analisis["resultados"][fuente]

        lineas.append("SECTOR " + str(fuente))
        lineas.append("Fuente (origen): " + str(resultado["fuente"]))
        lineas.append("Nodo mas lejano (destino): " + str(resultado["destino"]))
        lineas.append("Distancia a la fuente: " + _formato(resultado["distancia_destino"]))
        lineas.append("Flujo maximo: " + _formato(resultado["flujo_maximo"]))
        lineas.append("Caminos aumentantes encontrados: " + str(resultado["aumentos"]))
        lineas.append("Tuberias del sector: " + str(len(resultado["tuberias"])))
        lineas.append("")

        lineas.append(
            "Tuberia   Sentido        Capacidad   Flujo utilizado   "
            "Capacidad libre   Uso (%)"
        )

        for tuberia in resultado["tuberias"]:
            nombre_tuberia = str(tuberia["u"]) + " - " + str(tuberia["v"])

            lineas.append(
                nombre_tuberia.ljust(10)
                + tuberia["sentido"].ljust(15)
                + _formato(tuberia["capacidad"]).rjust(10)
                + _formato(tuberia["utilizado"]).rjust(17)
                + _formato(tuberia["restante"]).rjust(17)
                + _formato(tuberia["porcentaje"]).rjust(12)
            )

        validacion = resultado["validacion"]

        lineas.append("")
        lineas.append(
            "Verificacion de capacidad: "
            + ("CORRECTA" if validacion["capacidad"] else "ERROR")
        )
        lineas.append(
            "Conservacion de flujo: "
            + ("CORRECTA" if validacion["conservacion"] else "ERROR")
        )
        lineas.append(
            "Flujo maximo = corte minimo: "
            + ("CORRECTO" if validacion["maximo_minimo_corte"] else "ERROR")
        )
        lineas.append(
            "Capacidad del corte minimo: "
            + _formato(resultado["corte_minimo"])
        )
        lineas.append(
            "Balance de la fuente: "
            + _formato(validacion["balance_fuente"])
        )
        lineas.append(
            "Balance del destino: "
            + _formato(validacion["balance_destino"])
        )

        if resultado["repetidas_ignoradas"] > 0:
            lineas.append(
                "Registros repetidos identicos ignorados: "
                + str(resultado["repetidas_ignoradas"])
            )

        lineas.append("")

    lineas.append(
        "Tuberias cerradas entre sectores (excluidas del flujo): "
        + str(len(analisis["tuberias_cerradas"]))
    )

    for arista in analisis["tuberias_cerradas"]:
        lineas.append(str(arista["u"]) + " - " + str(arista["v"]))

    return lineas


def reporte_ruta(ruta):
    lineas = []

    lineas.append("Oficina (inicio y fin): " + str(ruta["oficina"]))
    lineas.append("Nodos por muestrear: " + str(len(ruta["nodos"])))
    lineas.append("")
    lineas.append("Paso  Tubería          Longitud   Acumulado")

    acumulado = 0
    muestreados = [ruta["oficina"]]

    for i in range(len(ruta["pasos"])):
        u, v, longitud = ruta["pasos"][i]
        acumulado += longitud

        nota = ""
        if v in muestreados:
            nota = "  (solo de paso)"
        else:
            muestreados.append(v)

        tuberia = str(u) + " -> " + str(v)

        lineas.append(
            str(i + 1).rjust(4)
            + "  "
            + tuberia.ljust(14)
            + _formato(longitud).rjust(10)
            + _formato(acumulado).rjust(12)
            + nota
        )

    lineas.append("")

    secuencia = []
    for n in ruta["camino"]:
        secuencia.append(str(n))

    lineas.append("Secuencia: " + " -> ".join(secuencia))
    lineas.append("Tuberías recorridas: " + str(len(ruta["pasos"])))
    lineas.append("Longitud total del recorrido: " + _formato(ruta["total"]))

    if len(ruta["no_alcanzables"]) > 0:
        lineas.append(
            "OJO: nodos sin camino desde la oficina (no se visitan): "
            + str(ruta["no_alcanzables"])
        )

    return lineas


def reporte_nueva_oficina(analisis, grafo):
    solo = analisis["solo"]
    prop = analisis["propuesta"]
    mejor = analisis["mejor"]

    nueva_prop = prop["oficinas"][-1]
    nueva_mejor = mejor["oficinas"][-1]

    lineas = []

    lineas.append(
        "Criterio: minimizar la jornada más larga entre los ingenieros "
        "(desempate: suma de recorridos)."
    )
    lineas.append("Cada nodo se asigna a la oficina más cercana por la red.")
    lineas.append("")

    lineas.append(
        "Sin oficina nueva (1 ingeniero en "
        + str(solo["oficina"])
        + "): recorrido de "
        + _formato(solo["total"])
    )
    lineas.append("")

    casos = [
        ("Con la oficina PROPUESTA en el nodo " + str(nueva_prop), prop),
        ("Con la MEJOR oficina encontrada, nodo " + str(nueva_mejor), mejor),
    ]

    for titulo, caso in casos:
        lineas.append(titulo + ":")

        for r in caso["rutas"]:
            zona = []
            for n in caso["zonas"][r["oficina"]]:
                zona.append(str(n))

            lineas.append(
                "  Ingeniero de la oficina "
                + str(r["oficina"])
                + ": "
                + str(len(caso["zonas"][r["oficina"]]))
                + " nodos, recorrido de "
                + _formato(r["total"])
            )
            lineas.append("    Zona: " + ", ".join(zona))

        lineas.append(
            "  Jornada más larga: "
            + _formato(caso["maximo"])
            + " | Suma de recorridos: "
            + _formato(caso["total"])
        )
        lineas.append("")

    reduccion = 100 * (solo["total"] - prop["maximo"]) / solo["total"]

    lineas.append(
        "Efecto de la oficina propuesta: la jornada más larga baja de "
        + _formato(solo["total"])
        + " a "
        + _formato(prop["maximo"])
        + " ("
        + _formato(reduccion)
        + " % menos)."
    )

    if nueva_mejor == nueva_prop or abs(mejor["maximo"] - prop["maximo"]) < 1e-6:
        lineas.append(
            "Conclusión: el nodo propuesto ("
            + str(nueva_prop)
            + ") es la mejor ubicación con este criterio."
        )
    else:
        mejora = 100 * (prop["maximo"] - mejor["maximo"]) / prop["maximo"]

        lineas.append(
            "Conclusión: conviene más abrirla en el nodo "
            + str(nueva_mejor)
            + " que en el propuesto ("
            + str(nueva_prop)
            + "): la jornada más larga baja de "
            + _formato(prop["maximo"])
            + " a "
            + _formato(mejor["maximo"])
            + " ("
            + _formato(mejora)
            + " % menos)."
        )

        iguales = []
        for caso in analisis["candidatos"][1:]:
            if (
                abs(caso["maximo"] - mejor["maximo"]) < 1e-6
                and abs(caso["total"] - mejor["total"]) < 1e-6
            ):
                iguales.append(str(caso["oficinas"][-1]))

        if len(iguales) > 0:
            lineas.append(
                "  Estos nodos dan exactamente el mismo resultado "
                "y también serían buena opción: "
                + ", ".join(iguales)
            )

    lineas.append("")
    lineas.append("Mejores 5 ubicaciones:")
    lineas.append("  Nodo   Jornada más larga   Suma de recorridos")

    for caso in analisis["candidatos"][:5]:
        nodo = str(caso["oficinas"][-1])

        if caso["oficinas"][-1] == nueva_prop:
            nodo += "*"

        lineas.append(
            "  "
            + nodo.ljust(5)
            + _formato(caso["maximo"]).rjust(18)
            + _formato(caso["total"]).rjust(21)
        )

    posicion = 1
    empatados = 0

    for caso in analisis["candidatos"]:
        if caso["oficinas"][-1] == nueva_prop:
            continue

        if (
            round(caso["maximo"], 6),
            round(caso["total"], 6),
        ) < (
            round(prop["maximo"], 6),
            round(prop["total"], 6),
        ):
            posicion += 1
        elif (
            abs(caso["maximo"] - prop["maximo"]) < 1e-6
            and abs(caso["total"] - prop["total"]) < 1e-6
        ):
            empatados += 1

        texto = (
        "  (* = propuesto; queda en el lugar "
        + str(posicion)
        + " de "
        + str(len(analisis["candidatos"]))
    )

    if empatados > 0:
        texto += ", empatado con otros " + str(empatados) + " nodos"

    lineas.append(texto + ")")

    return lineas


def imprimir_reporte(lineas):
    for linea in lineas:
        print(linea)
    print()