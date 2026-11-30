import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import Header from "./components/Header";
import NetworkControls from "./components/NetworkControls";
import AnalysisPanel from "./components/AnalysisPanel";

import type {
  ApiStatus,
} from "./components/Header";

import type {
  AnalysisTab,
  FocusRequest,
  PipeReference,
} from "./types/ui";

import type {
  NetworkNode,
  NetworkEdge,
  NetworkResponse,
} from "./types/network";

import type {
  AnalysisResponse,
} from "./types/analysis";

import {
  getHealth,
  getInstances,
  getNetwork,
  getAnalysis,
} from "./services/api";

import ExportPanel from "./components/ExportPanel";

import {
  downloadExport,
  type ExportFormat,
} from "./services/api";

import "./App.css";

const NetworkGraph = lazy(
  () => import("./components/NetworkGraph"),
);

function App() {
  const [instances, setInstances] = useState<string[]>([]);
  const [selectedInstance, setSelectedInstance] = useState("HAN");
  const [expanded, setExpanded] = useState(false);

  const [network, setNetwork] =
    useState<NetworkResponse | null>(null);

  const [analysis, setAnalysis] =
    useState<AnalysisResponse | null>(null);

  const [selectedNode, setSelectedNode] =
    useState<NetworkNode | null>(null);

  const [selectedEdge, setSelectedEdge] =
    useState<NetworkEdge | null>(null);

  const [selectedPipe, setSelectedPipe] =
    useState<PipeReference | null>(null);

  const [selectedSector, setSelectedSector] =
    useState<number | null>(null);

  const [visualizationMode, setVisualizationMode] =
    useState<AnalysisTab>("sectors");

  const [focusRequest, setFocusRequest] =
    useState<FocusRequest | null>(null);

  const focusSequence = useRef(0);

  const [apiStatus, setApiStatus] =
    useState<ApiStatus>("checking");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [exportingFormat, setExportingFormat] =
  useState<ExportFormat | null>(null);

  const [exportError, setExportError] =
  useState<string | null>(null);

  // ------------------------------------------------
  // 1. COMPROBAR CONEXIÓN CON FASTAPI
  // ------------------------------------------------

  useEffect(() => {
    let active = true;
    let currentController: AbortController | null = null;

    const checkHealth = async () => {
      currentController?.abort();

      const controller = new AbortController();
      currentController = controller;

      try {
        await getHealth(controller.signal);

        if (active) {
          setApiStatus("connected");
        }
      } catch (err) {
        const error = err as Error;

        if (
          active &&
          error.name !== "AbortError"
        ) {
          setApiStatus("disconnected");
        }
      }
    };

    void checkHealth();

    const interval = window.setInterval(
      () => void checkHealth(),
      10000,
    );

    return () => {
      active = false;
      window.clearInterval(interval);
      currentController?.abort();
    };
  }, []);

  // ------------------------------------------------
  // 2. CARGAR LAS INSTANCIAS
  // ------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();

    getInstances(controller.signal)
      .then((data) => {
        setInstances(data.instances);

        if (data.instances.length > 0) {
          setSelectedInstance(data.instances[0]);
        }
      })
      .catch((err: Error) => {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      });

    return () => controller.abort();
  }, []);

  // ------------------------------------------------
  // 3. CARGAR RED Y ANÁLISIS
  // ------------------------------------------------

  useEffect(() => {
    if (!selectedInstance) return;

    const controller = new AbortController();

    setLoading(true);
    setError(null);

    setNetwork(null);
    setAnalysis(null);

    setSelectedNode(null);
    setSelectedEdge(null);
    setSelectedPipe(null);
    setSelectedSector(null);
    setFocusRequest(null);

    Promise.all([
      getNetwork(
        selectedInstance,
        expanded,
        controller.signal,
      ),

      getAnalysis(
        selectedInstance,
        expanded,
        controller.signal,
      ),
    ])
      .then(([networkData, analysisData]) => {
        setNetwork(networkData);
        setAnalysis(analysisData);
        setVisualizationMode("sectors");
      })
      .catch((err: Error) => {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [selectedInstance, expanded]);

  // ------------------------------------------------
  // 4. SELECCIONAR NODOS
  // ------------------------------------------------

  const handleNodeSelect = useCallback(
    (node: NetworkNode | null) => {
      setSelectedNode(node);
      setSelectedEdge(null);
      setSelectedPipe(null);
    },
    [],
  );

  // ------------------------------------------------
  // 5. SELECCIONAR TUBERÍAS
  // ------------------------------------------------

  const handleEdgeSelect = useCallback(
    (edge: NetworkEdge | null) => {
      setSelectedEdge(edge);
      setSelectedPipe(
        edge
          ? {
              u: edge.source,
              v: edge.target,
            }
          : null,
      );
      setSelectedNode(null);
    },
    [],
  );

  // Selección desde una tabla o desde la ruta.
  const handlePipeSelect = useCallback(
    (pipe: PipeReference | null) => {
      setSelectedPipe(pipe);

      if (!pipe) {
        setSelectedEdge(null);
        return;
      }

      const selected = network?.edges.find((edge) => {
        return (
          (
            edge.source === pipe.u &&
            edge.target === pipe.v
          ) ||
          (
            edge.source === pipe.v &&
            edge.target === pipe.u
          )
        );
      });

      setSelectedNode(null);
      setSelectedEdge(selected ?? null);
    },
    [network],
  );

  // ------------------------------------------------
  // 6. NAVEGACIÓN POR NODOS
  // ------------------------------------------------

  const handleFocusNode = useCallback(
    (nodeId: number) => {
      focusSequence.current += 1;

      setFocusRequest({
        nodeId,
        token: focusSequence.current,
      });
    },
    [],
  );

  // ------------------------------------------------
  // 7. CAMBIO DE ANÁLISIS
  // ------------------------------------------------

  const handleModeChange = useCallback(
    (mode: AnalysisTab) => {
      setVisualizationMode(mode);

      if (mode !== "sectors") {
        setSelectedSector(null);
      }
    },
    [],
  );

  // ------------------------------------------------
  // 8. SELECCIÓN DE SECTORES
  // ------------------------------------------------

  const handleSectorSelect = useCallback(
    (sector: number | null) => {
      setSelectedSector(sector);
      setVisualizationMode("sectors");
      setSelectedPipe(null);
      setSelectedEdge(null);
    },
    [],
  );

  const handleExport = useCallback(
    async (format: ExportFormat) => {
      setExportingFormat(format);
      setExportError(null);

      try {
        await downloadExport(
          selectedInstance,
          expanded,
          format,
        );
      } catch (err) {
        setExportError(
          err instanceof Error
            ? err.message
            : "No se pudo generar la descarga.",
        );
      } finally {
        setExportingFormat(null);
      }
    },
    [selectedInstance, expanded],
  );

  return (
    <div className="app">
      <Header apiStatus={apiStatus} />

      <main className="dashboard">
        {/* ---------------------------------------
            BARRA IZQUIERDA
        --------------------------------------- */}

        <aside className="sidebar">
          <NetworkControls
            instances={instances}
            selectedInstance={selectedInstance}
            expanded={expanded}
            onInstanceChange={setSelectedInstance}
            onExpandedChange={setExpanded}
            disabled={loading || instances.length === 0}
          />

          <section className="panel">
            <h2>Estado de la red</h2>

            {network ? (
              <div className="metrics">
                <div className="metric">
                  <strong>{network.counts.nodes}</strong>
                  <span>Nodos</span>
                </div>

                <div className="metric">
                  <strong>{network.counts.edges}</strong>
                  <span>Tuberías</span>
                </div>

                <div className="metric">
                  <strong>{network.counts.sources}</strong>
                  <span>Fuentes</span>
                </div>

                <div className="metric">
                  <strong>{network.counts.offices}</strong>
                  <span>Oficinas</span>
                </div>
              </div>
            ) : (
              <p className="muted">
                Esperando información de la red...
              </p>
            )}
          </section>

          <section className="panel">
            <h2>Referencias</h2>

            <div className="legend-item">
              <span className="legend-dot source-color" />
              Fuente de agua
            </div>

            <div className="legend-item">
              <span className="legend-dot office-color" />
              Oficina
            </div>

            <div className="legend-item">
              <span className="legend-dot new-color" />
              Nodo nuevo
            </div>

            <div className="legend-item">
              <span className="legend-dot normal-color" />
              Nodo
            </div>
          </section>
        </aside>

        {/* ---------------------------------------
            VISUALIZADOR
        --------------------------------------- */}

        <section className="workspace">
          <div className="workspace-header">
            <div>
              <h2>Visualización de red</h2>

              <p>
                Instancia {selectedInstance} ·{" "}
                {expanded ? "Red expandida" : "Red original"}
              </p>
            </div>

            {network && !loading && (
              <span className="loaded-badge">
                Datos cargados
              </span>
            )}
          </div>

          <div className="graph-panel">
            {loading ? (
              <div className="message">
                Cargando información de la red...
              </div>
            ) : error ? (
              <div className="message error">
                <strong>Error de conexión</strong>
                <p>{error}</p>
                <small>
                  Comprueba que FastAPI esté ejecutándose.
                </small>
              </div>
            ) : network && analysis ? (
              <Suspense
                fallback={
                  <div className="message">
                    Cargando visualizador...
                  </div>
                }
              >
                <NetworkGraph
                  network={network}
                  analysis={analysis}
                  visualizationMode={visualizationMode}
                  highlightedPipe={selectedPipe}
                  selectedSector={selectedSector}
                  focusRequest={focusRequest}
                  onNodeSelect={handleNodeSelect}
                  onEdgeSelect={handleEdgeSelect}
                />
              </Suspense>
            ) : (
              <div className="message">
                No hay información disponible.
              </div>
            )}
          </div>

          <div className="graph-footer">
            <span>
              Zoom, desplazamiento y selección de elementos.
            </span>

            {selectedSector !== null &&
              visualizationMode === "sectors" && (
                <button
                  type="button"
                  onClick={() => handleSectorSelect(null)}
                >
                  Mostrar todos los sectores
                </button>
              )}
          </div>
        </section>

        {/* ---------------------------------------
            BARRA DERECHA
        --------------------------------------- */}

        <aside className="details-sidebar">
          <section className="panel">
            <h2>Información del elemento</h2>

            {selectedNode ? (
              <>
                <div className="selected-node">
                  <span className="selected-node-number">
                    {selectedNode.id}
                  </span>

                  <div>
                    <strong>Nodo {selectedNode.id}</strong>
                    <p>Elemento seleccionado</p>
                  </div>
                </div>

                <div className="detail-row">
                  <span>Coordenada X</span>
                  <strong>{selectedNode.x}</strong>
                </div>

                <div className="detail-row">
                  <span>Coordenada Y</span>
                  <strong>{selectedNode.y}</strong>
                </div>

                <div className="detail-row">
                  <span>Fuente</span>
                  <strong>
                    {selectedNode.is_source ? "Sí" : "No"}
                  </strong>
                </div>

                <div className="detail-row">
                  <span>Oficina</span>
                  <strong>
                    {selectedNode.is_office ? "Sí" : "No"}
                  </strong>
                </div>

                <div className="detail-row">
                  <span>Nodo nuevo</span>
                  <strong>
                    {selectedNode.is_new ? "Sí" : "No"}
                  </strong>
                </div>
              </>
            ) : selectedEdge ? (
              <>
                <div className="selected-node">
                  <span className="selected-edge-icon">
                    ↔
                  </span>

                  <div>
                    <strong>Tubería</strong>
                    <p>
                      {selectedEdge.source} →{" "}
                      {selectedEdge.target}
                    </p>
                  </div>
                </div>

                <div className="detail-row">
                  <span>Nodo de origen</span>
                  <strong>{selectedEdge.source}</strong>
                </div>

                <div className="detail-row">
                  <span>Nodo de destino</span>
                  <strong>{selectedEdge.target}</strong>
                </div>

                <div className="detail-row">
                  <span>Longitud</span>
                  <strong>
                    {selectedEdge.length.toFixed(2)}
                  </strong>
                </div>

                <div className="detail-row">
                  <span>Capacidad</span>
                  <strong>{selectedEdge.capacity}</strong>
                </div>
              </>
            ) : (
              <p className="muted">
                Selecciona un nodo o una tubería en el grafo
                para consultar sus características.
              </p>
            )}
          </section>
        </aside>

        {/* ---------------------------------------
            ANÁLISIS
        --------------------------------------- */}

        <section className="analysis-section-wrapper">
          {analysis && !loading && (
            <AnalysisPanel
              data={analysis}
              selectedPipe={selectedPipe}
              selectedSector={selectedSector}
              onModeChange={handleModeChange}
              onPipeSelect={handlePipeSelect}
              onSectorSelect={handleSectorSelect}
              onFocusNode={handleFocusNode}
            />
          )}
        </section>

        {analysis && !loading && (
        <section className="analysis-section-wrapper">
          <ExportPanel
            instance={selectedInstance}
            expanded={expanded}
            loadingFormat={exportingFormat}
            error={exportError}
            onDownload={handleExport}
          />
        </section>
      )}
      </main>
    </div>
  );
}

export default App;