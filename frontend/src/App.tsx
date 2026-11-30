import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Unplug,
  X,
} from "lucide-react";

import Header from "./components/Header";
import AnalysisPanel from "./components/AnalysisPanel";
import NodeSearch from "./components/NodeSearch";
import MapLegend from "./components/MapLegend";
import ElementInspector from "./components/ElementInspector";
import MethodsSection from "./components/MethodsSection";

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
  downloadExport,
  type ExportFormat,
} from "./services/api";

import { buildSectorColors } from "./lib/palette";

import "./App.css";

const NetworkGraph = lazy(
  () => import("./components/NetworkGraph"),
);

function MapMessage({
  tone = "info",
  children,
}: {
  tone?: "info" | "error";
  children: ReactNode;
}) {
  return (
    <div className="map-message-wrap">
      <div className={`map-message is-${tone}`}>{children}</div>
    </div>
  );
}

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

  const [panelOpen, setPanelOpen] = useState(true);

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

  // Búsqueda: selecciona el nodo y lo centra.
  const handleSearchNode = useCallback(
    (nodeId: number) => {
      const node = network?.nodes.find(
        (item) => item.id === nodeId,
      );

      if (!node) return;

      setSelectedNode(node);
      setSelectedEdge(null);
      setSelectedPipe(null);
      handleFocusNode(nodeId);
    },
    [network, handleFocusNode],
  );

  const handleCloseInspector = useCallback(() => {
    setSelectedNode(null);
    setSelectedEdge(null);
    setSelectedPipe(null);
  }, []);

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

  // ------------------------------------------------
  // 9. EXPORTACIONES
  // ------------------------------------------------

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

  // ------------------------------------------------
  // DATOS DERIVADOS
  // ------------------------------------------------

  const nodeIds = useMemo(
    () => network?.nodes.map((node) => node.id) ?? [],
    [network],
  );

  const sectorColors = useMemo(
    () =>
      analysis
        ? buildSectorColors(analysis.sectorization.sectors)
        : new Map<number, string>(),
    [analysis],
  );

  const selectedEdgeIndex =
    selectedEdge && network
      ? network.edges.indexOf(selectedEdge)
      : -1;

  const ready = Boolean(network && analysis && !loading);

  return (
    <div className="app">
      <Header
        apiStatus={apiStatus}
        instances={instances}
        selectedInstance={selectedInstance}
        expanded={expanded}
        onInstanceChange={setSelectedInstance}
        onExpandedChange={setExpanded}
        controlsDisabled={loading || instances.length === 0}
        exportingFormat={exportingFormat}
        exportDisabled={!ready}
        onExport={handleExport}
      />

      <main className={`stage ${panelOpen ? "" : "panel-closed"}`}>
        {/* ---------------------------------------
            PANEL LATERAL
        --------------------------------------- */}

        <aside
          id="side-panel"
          className="side-panel"
          aria-label="Análisis de la red"
          hidden={!panelOpen}
        >
          <NodeSearch
            key={`${selectedInstance}-${expanded}`}
            nodeIds={nodeIds}
            disabled={!ready}
            onSelect={handleSearchNode}
          />

          {ready && analysis ? (
            <AnalysisPanel
              data={analysis}
              selectedPipe={selectedPipe}
              selectedSector={selectedSector}
              onModeChange={handleModeChange}
              onPipeSelect={handlePipeSelect}
              onSectorSelect={handleSectorSelect}
              onFocusNode={handleFocusNode}
            />
          ) : (
            <div className="panel-skeleton" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          )}
        </aside>

        {/* ---------------------------------------
            MAPA
        --------------------------------------- */}

        <section className="map-area" aria-label="Mapa de la red">
          <button
            type="button"
            className="panel-toggle"
            onClick={() => setPanelOpen((open) => !open)}
            aria-expanded={panelOpen}
            aria-controls="side-panel"
            title={panelOpen ? "Ocultar panel" : "Mostrar panel"}
          >
            {panelOpen ? (
              <ChevronLeft size={16} strokeWidth={1.75} />
            ) : (
              <ChevronRight size={16} strokeWidth={1.75} />
            )}
          </button>

          {loading ? (
            <MapMessage>
              <LoaderCircle size={18} strokeWidth={1.75} className="spin" />
              Cargando {selectedInstance}…
            </MapMessage>
          ) : error ? (
            <MapMessage tone="error">
              <Unplug size={20} strokeWidth={1.75} />
              <div>
                <strong>No se pudo conectar con el backend</strong>
                <p>{error}</p>
                <small>
                  Verifica que FastAPI esté corriendo en el puerto 8000.
                </small>
              </div>
            </MapMessage>
          ) : network && analysis ? (
            <Suspense
              fallback={
                <MapMessage>
                  <LoaderCircle size={18} strokeWidth={1.75} className="spin" />
                  Preparando el mapa…
                </MapMessage>
              }
            >
              <NetworkGraph
                network={network}
                analysis={analysis}
                visualizationMode={visualizationMode}
                highlightedPipe={selectedPipe}
                selectedSector={selectedSector}
                focusRequest={focusRequest}
                selectedNodeId={selectedNode?.id ?? null}
                selectedEdgeIndex={
                  selectedEdgeIndex >= 0 ? selectedEdgeIndex : null
                }
                onNodeSelect={handleNodeSelect}
                onEdgeSelect={handleEdgeSelect}
              />
            </Suspense>
          ) : (
            <MapMessage>No hay información disponible.</MapMessage>
          )}

          {ready && (
            <div className="map-overlay-right">
              <MapLegend
                mode={visualizationMode}
                hasNewNodes={(network?.new_nodes.length ?? 0) > 0}
              />

              <ElementInspector
                node={selectedNode}
                edge={selectedEdge}
                analysis={analysis}
                sectorColors={sectorColors}
                onClose={handleCloseInspector}
                onFocusNode={handleFocusNode}
              />
            </div>
          )}

          {exportError && (
            <div className="toast" role="alert">
              <span>{exportError}</span>
              <button
                type="button"
                className="icon-button"
                aria-label="Cerrar aviso"
                onClick={() => setExportError(null)}
              >
                <X size={15} strokeWidth={1.75} />
              </button>
            </div>
          )}
        </section>
      </main>

      <MethodsSection />
    </div>
  );
}

export default App;
