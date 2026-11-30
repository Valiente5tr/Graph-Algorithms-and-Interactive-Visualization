# Instalación y guía de uso

## 1. Requisitos

- Git.
- Python y `venv`.
- Node.js y npm.
- Navegador moderno.

El proyecto fue probado en macOS con Python 3.14.2, Node.js 25.5.0 y arquitectura Apple Silicon (`darwin-arm64`). Otras plataformas pueden requerir adaptar los comandos de activación del entorno virtual.

## 2. Clonar el proyecto

```bash
git clone https://github.com/Valiente5tr/Graph-Algorithms-and-Interactive-Visualization.git
cd Graph-Algorithms-and-Interactive-Visualization
```

## 3. Preparar Python

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
```

En Windows, la activación habitual es:

```powershell
.venv\Scripts\Activate.ps1
```

## 4. Ejecutar el backend

Desde la raíz, con el entorno virtual activo:

```bash
uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
```

Comprobar:

- `http://127.0.0.1:8000/api/health`
- `http://127.0.0.1:8000/api/instances`
- `http://127.0.0.1:8000/docs`

## 5. Ejecutar el frontend

Abrir una segunda terminal:

```bash
cd frontend
npm install
npm run dev
```

Abrir la dirección indicada por Vite, normalmente `http://localhost:5173`.

El frontend utiliza `VITE_API_URL` si está definida. Para cambiar la dirección de la API en desarrollo, crear `frontend/.env.local` con:

```text
VITE_API_URL=http://127.0.0.1:8000
```

Después de modificar variables `VITE_*`, reiniciar el servidor de Vite.

## 6. Flujo de uso

1. Seleccionar una instancia: HAN, NYT, FOS o PES.
2. Elegir red original o expandida.
3. Explorar la red en el visualizador.
4. Cambiar entre los paneles de sectorización, frescura, flujo máximo, muestreo y oficinas.
5. Seleccionar nodos o tuberías para consultar detalles.
6. Seleccionar tarjetas de sectores, destinos, candidatos o tramos para enfocar el grafo.
7. Utilizar los controles de zoom y ajuste.
8. Descargar PDF, CSV o JSON desde el panel de exportación.
9. Descargar el PNG desde la barra de herramientas del visualizador.

## 7. Controles de visualización

- `+`: acercar.
- `−`: alejar.
- `Ajustar`: encuadrar la red completa.
- Selección de nodo: muestra identificador, coordenadas y atributos.
- Selección de tubería: muestra extremos, longitud y capacidad.
- Selección de sector: filtra visualmente la red al sector seleccionado; se puede regresar a la vista completa.

Los colores y símbolos distinguen fuentes, oficinas, nodos nuevos y elementos resaltados por cada modo de análisis.

## 8. Detener los servidores

En cada terminal, presionar `Ctrl + C`.

## 9. Pruebas

Desde la raíz:

```bash
source .venv/bin/activate
python -m pytest -v
```

Desde `frontend/`:

```bash
npm run build
npm run lint
```
