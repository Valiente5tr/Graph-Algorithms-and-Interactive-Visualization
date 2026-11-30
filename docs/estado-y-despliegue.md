# Estado del proyecto, supuestos y despliegue

## 1. Estado funcional

A la fecha de la última validación compartida:

- Las 4 instancias (HAN, NYT, FOS y PES) están integradas.
- El backend expone endpoints de salud, catálogo, geometría, análisis y exportación.
- El frontend permite cambiar instancias y estados de red, explorar el grafo, consultar los análisis y descargar archivos.
- PDF, CSV y JSON se generan desde el backend.
- PNG se genera desde la visualización activa del navegador.
- El usuario realizó una revisión manual de las combinaciones de instancia, estado de red y modos visuales.

## 2. Validaciones registradas

La salida compartida del entorno local registra:

| Verificación | Resultado |
|---|---|
| pytest backend | 27 pruebas aprobadas |
| `py_compile` de rutas y exportaciones | Correcto |
| `npm run build` | Correcto |
| `npm run lint` | 0 errores; 1 advertencia |
| Commit de funcionalidades | `3b5051a` |
| Push a `origin/main` | Correcto |

La advertencia registrada por Oxlint es `react(set-state-in-effect)` en `src/App.tsx` (línea 176 en la ejecución reportada), relacionada con cambios de estado síncronos dentro de un efecto. No bloqueó la compilación, pero conviene revisarla.

## 3. Supuestos y consideraciones

- Las unidades físicas de coordenadas, longitud y capacidad dependen de cada archivo de entrada; no se deben atribuir metros, litros por segundo u otras unidades sin confirmación en los datos.
- El análisis de flujo máximo se ejecuta desde cada fuente hacia el destino más lejano de su sector según el análisis de frescura.
- La implementación trata la capacidad de una tubería no dirigida como capacidad compartida por el par de nodos y representa el flujo neto con signo.
- Los registros duplicados idénticos de una misma conexión se tratan como una sola tubería física; las conexiones del mismo par con capacidades distintas se acumulan como paralelas según el módulo de flujo.
- La ruta de muestreo utiliza construcción y mejora heurística; no debe presentarse como óptimo global garantizado.
- El análisis de nueva oficina se incluye para la red expandida.
- Los archivos de `outputs/` son generados y se excluyen del control de versiones.

## 4. Seguridad y operación

La configuración documentada corresponde a desarrollo local. Antes de exponer el sistema a Internet se requiere:

1. Configurar una URL HTTPS pública para el backend.
2. Definir `VITE_API_URL` con la dirección pública de la API al construir el frontend.
3. Restringir CORS a los dominios reales del frontend.
4. Definir una estrategia de alojamiento persistente para la API y los archivos de `graphs/`.
5. Evaluar límites de tamaño, concurrencia y tiempos de procesamiento para los endpoints de análisis y exportación.
6. Decidir si el uso público requiere autenticación, cuotas o protección adicional.

No se documenta una URL de producción porque el despliegue todavía no está realizado ni verificado.

## 5. Lista de comprobación para desplegar

- [ ] Elegir proveedor de hosting para frontend.
- [ ] Elegir proveedor para backend Python.
- [ ] Publicar los archivos de instancias junto con el backend o incorporarlos al paquete de despliegue.
- [ ] Configurar variables de entorno y CORS.
- [ ] Construir frontend con `npm run build`.
- [ ] Probar `/api/health` desde el dominio público.
- [ ] Probar consulta de instancias, análisis y exportaciones desde el frontend público.
- [ ] Verificar descargas PDF, CSV, JSON y PNG fuera del entorno local.
- [ ] Registrar URL final y procedimiento de mantenimiento.

## 6. Historial de respaldo

El commit reportado para la integración de API, dashboard y exportaciones es `3b5051a` (`feat: add export capabilities and interactive dashboard`), subido a `origin/main`.
