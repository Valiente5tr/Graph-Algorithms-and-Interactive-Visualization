from pathlib import Path

from .model import (
    crear_grafo,
    agregar_nodo,
    agregar_arista
)


def nombre_seccion(encabezado):
    """
    Identifica el tipo de sección de una instancia.

    Se consideran las diferentes variantes de encabezados
    presentes en los archivos proporcionados.
    """

    encabezado = encabezado.upper()

    # El orden importa porque NEW OFFICE contiene NEW y OFFICE.
    if "NEW OFFICE" in encabezado:
        return "nueva_oficina"

    if "NEW" in encabezado:
        return "nuevos"

    if "OFFICE" in encabezado:
        return "oficina"

    if "NODE" in encabezado:
        return "nodos"

    if "EDGE" in encabezado:
        return "aristas"

    return ""


def leer_grafo(ruta):
    """
    Lee una instancia desde un archivo de texto
    y construye su estructura de grafo.

    Formato esperado:
    - Encabezado: cantidad de nodos y aristas.
    - [NODES]: identificador, coordenadas y fuente.
    - [EDGES]: nodos extremos y capacidad.
    - [OFFICE]/[OFFICES]: ubicación de la oficina.
    - [NEW]/[NEW NODES]: coordenadas y capacidad de nodos nuevos.
    - [NEW OFFICE]: nodo propuesto para la nueva oficina.
    """

    ruta = Path(ruta)

    if not ruta.is_file():
        raise FileNotFoundError(
            "No se encontró el archivo de la instancia: " + str(ruta)
        )

    grafo = crear_grafo()

    with ruta.open("r", encoding="utf-8") as archivo:
        lineas = archivo.readlines()

    seccion = "encabezado"

    for numero_linea, linea in enumerate(lineas, start=1):

        linea = linea.strip()

        # Ignorar líneas vacías.
        if not linea:
            continue

        # Identificar el encabezado de una sección.
        if linea.startswith("[") and linea.endswith("]"):

            seccion = nombre_seccion(linea)

            if not seccion:
                raise ValueError(
                    f"Sección desconocida en línea {numero_linea}: {linea}"
                )

            continue

        partes = linea.split()

        try:

            if seccion == "encabezado":

                if len(partes) < 2:
                    raise ValueError("El encabezado necesita dos cantidades.")

                grafo["n_esperado"] = int(partes[0])
                grafo["m_esperado"] = int(partes[1])

            elif seccion == "nodos":

                if len(partes) < 4:
                    raise ValueError("El nodo necesita cuatro valores.")

                id_nodo = int(partes[0])
                x = float(partes[1])
                y = float(partes[2])

                if partes[3] not in ("0", "1"):
                    raise ValueError("La condición de fuente debe ser 0 o 1.")

                fuente = partes[3] == "1"

                agregar_nodo(
                    grafo,
                    id_nodo,
                    x,
                    y,
                    fuente
                )

            elif seccion == "aristas":

                if len(partes) < 3:
                    raise ValueError("La tubería necesita tres valores.")

                u = int(partes[0])
                v = int(partes[1])
                capacidad = float(partes[2])

                if u not in grafo["nodos"] or v not in grafo["nodos"]:
                    raise ValueError(
                        f"La tubería {u}-{v} referencia un nodo inexistente."
                    )

                agregar_arista(
                    grafo,
                    u,
                    v,
                    capacidad
                )

            elif seccion == "oficina":

                grafo["oficinas"].append(int(partes[0]))

            elif seccion == "nuevos":

                if len(partes) < 3:
                    raise ValueError("El nodo nuevo necesita tres valores.")

                x = float(partes[0])
                y = float(partes[1])
                capacidad = float(partes[2])

                grafo["nuevos"].append((x, y, capacidad))

            elif seccion == "nueva_oficina":

                grafo["nueva_oficina"] = int(partes[0])

        except (ValueError, IndexError) as error:

            raise ValueError(
                f"Error leyendo la línea {numero_linea} "
                f"de {ruta.name}: {error}"
            ) from error

    # Comprobar que exista el encabezado principal.
    if "n_esperado" not in grafo or "m_esperado" not in grafo:
        raise ValueError(
            f"El archivo {ruta.name} no contiene un encabezado válido."
        )

    # Verificar que la oficina exista.
    for id_oficina in grafo["oficinas"]:

        if id_oficina not in grafo["nodos"]:
            raise ValueError(
                f"La oficina {id_oficina} no existe en el grafo."
            )

    # Verificar que la nueva oficina exista.
    if (
        grafo["nueva_oficina"] is not None
        and grafo["nueva_oficina"] not in grafo["nodos"]
    ):
        raise ValueError(
            f"La nueva oficina propuesta no existe: {grafo['nueva_oficina']}"
        )

    return grafo