import { useEffect, useRef, useState } from "react";

import cytoscape, {
  type Core,
  type ElementDefinition,
} from "cytoscape";

import type {
  NetworkNode,
  NetworkEdge,
  NetworkResponse,
} from "../types/network";

import type {
  AnalysisResponse,
} from "../types/analysis";

import type {
  AnalysisTab,
  PipeReference,
  FocusRequest,
} from "../types/ui";

interface NetworkGraphProps {
  network: NetworkResponse;
  analysis: AnalysisResponse;
  visualizationMode: AnalysisTab;
  highlightedPipe: PipeReference | null;
  selectedSector: number | null;
  focusRequest: FocusRequest | null;
  onNodeSelect: (node: NetworkNode | null) => void;
  onEdgeSelect: (edge: NetworkEdge | null) => void;
}

const SECTOR_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#f97316",
  "#84cc16",
];

function getPairKey(u: number, v: number): string {
  return `${Math.min(u, v)}-${Math.max(u, v)}`;
}

export default function NetworkGraph({
  network,
  analysis,
  visualizationMode,
  highlightedPipe,
  selectedSector,
  focusRequest,
  onNodeSelect,
  onEdgeSelect,
}: NetworkGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);
  const [exportingPng, setExportingPng] = useState(false);
  const [pngError, setPngError] = useState<string | null>(null);

  // ------------------------------------------------
  // 1. CREAR EL GRAFO
  // ------------------------------------------------

  useEffect(() => {
    if (!containerRef.current) return;

    const sources = Object.keys(
      analysis.sectorization.sectors,
    )
      .map(Number)
      .sort((a, b) => a - b);

    const sectorColors = new Map<number, string>();

    sources.forEach((source, index) => {
      sectorColors.set(
        source,
        SECTOR_COLORS[index % SECTOR_COLORS.length],
      );
    });

    const nodes: ElementDefinition[] =
      network.nodes.map((node) => {
        const source = Number(
          analysis.sectorization.node_sources[
            String(node.id)
          ],
        );

        const classes: string[] = [];

        if (node.is_new) classes.push("new-node");
        if (node.is_office) classes.push("office-node");
        if (node.is_source) classes.push("source-node");

        return {
          data: {
            id: String(node.id),
            label: String(node.id),
            sector: source,
            sectorColor:
              sectorColors.get(source) ?? "#64748b",
          },
          position: {
            x: node.x,
            y: node.y,
          },
          classes: classes.join(" "),
        };
      });

    const edges: ElementDefinition[] =
      network.edges.map((edge, index) => ({
        data: {
          id: `edge-${index}`,
          index,
          source: String(edge.source),
          target: String(edge.target),
          length: edge.length,
          capacity: edge.capacity,
        },
      }));

    const cy = cytoscape({
      container: containerRef.current,
      elements: [...nodes, ...edges],

      layout: {
        name: "preset",
        fit: true,
        padding: 45,
      },

      minZoom: 0.05,
      maxZoom: 5,
      wheelSensitivity: 0.2,

      style: [
        {
          selector: "node",
          style: {
            label: "data(label)",
            width: 27,
            height: 27,
            "background-color": "#64748b",
            color: "#ffffff",
            "font-size": 10,
            "font-weight": "bold",
            "text-valign": "center",
            "text-halign": "center",
            "border-width": 1,
            "border-color": "#ffffff",
          },
        },
        {
          selector: "node.office-node",
          style: {
            shape: "diamond",
            "background-color": "#f59e0b",
            width: 34,
            height: 34,
          },
        },
        {
          selector: "node.new-node",
          style: {
            shape: "triangle",
            "background-color": "#8b5cf6",
            width: 31,
            height: 31,
          },
        },
        {
          selector: "node.source-node",
          style: {
            shape: "round-rectangle",
            "background-color": "#ef4444",
            width: 36,
            height: 36,
            "border-width": 3,
          },
        },
        {
          selector: "node.sector-highlight",
          style: {
            "background-color": "data(sectorColor)",
            "border-width": 2,
            "border-color": "#e2e8f0",
          },
        },
        {
          selector: "node.sector-muted",
          style: {
            opacity: 0.16,
          },
        },
        {
          selector: "node.freshness-target",
          style: {
            shape: "star",
            "background-color": "#fbbf24",
            width: 40,
            height: 40,
            "border-width": 3,
            "border-color": "#ffffff",
          },
        },
        {
          selector: "node.sampling-node",
          style: {
            "border-width": 4,
            "border-color": "#10b981",
          },
        },
        {
          selector: "node.flow-endpoint",
          style: {
            "border-width": 4,
            "border-color": "#fbbf24",
          },
        },
        {
          selector: "node.office-proposed",
          style: {
            "border-width": 5,
            "border-color": "#38bdf8",
          },
        },
        {
          selector: "node.office-best",
          style: {
            "border-width": 6,
            "border-color": "#10b981",
          },
        },
        {
          selector: "node:selected",
          style: {
            "border-color": "#ffffff",
            "border-width": 6,
          },
        },
        {
          selector: "edge",
          style: {
            width: 1.5,
            "line-color": "#475569",
            "curve-style": "bezier",
            opacity: 0.7,
          },
        },
        {
          selector: "edge.sector-edge",
          style: {
            width: 2.5,
            "line-color": "data(edgeColor)",
            opacity: 0.9,
          },
        },
        {
          selector: "edge.closed-pipe",
          style: {
            width: 2.5,
            "line-color": "#ef4444",
            "line-style": "dashed",
            opacity: 1,
          },
        },
        {
          selector: "edge.edge-muted",
          style: {
            opacity: 0.07,
          },
        },
        {
          selector: "edge.flow-edge",
          style: {
            width: "mapData(utilization, 0, 100, 2, 8)",
            "line-color": "data(flowColor)",
            "target-arrow-color": "data(flowColor)",
            "source-arrow-color": "data(flowColor)",
            "line-cap": "round",
            opacity: 1,
            label: "data(flowLabel)",
            "font-size": 8,
            color: "#ffffff",
            "text-background-color": "#0b1120",
            "text-background-opacity": 0.85,
            "text-background-padding": "2px",
          },
        },
        {
          selector: "edge.flow-forward",
          style: {
            "target-arrow-shape": "triangle",
          },
        },
        {
          selector: "edge.flow-reverse",
          style: {
            "source-arrow-shape": "triangle",
          },
        },
        {
          selector: "edge.flow-idle",
          style: {
            "line-color": "#334155",
            opacity: 0.3,
          },
        },
        {
          selector: "edge.sampling-edge",
          style: {
            width: 4,
            "line-color": "#10b981",
            "target-arrow-color": "#10b981",
            "source-arrow-color": "#10b981",
            label: "data(routeLabel)",
            color: "#a7f3d0",
            "font-size": 9,
            "font-weight": "bold",
            "text-background-color": "#0b1120",
            "text-background-opacity": 0.9,
            "text-background-padding": "3px",
            opacity: 1,
          },
        },
        {
          selector: "edge.sampling-forward",
          style: {
            "target-arrow-shape": "triangle",
          },
        },
        {
          selector: "edge.sampling-reverse",
          style: {
            "source-arrow-shape": "triangle",
          },
        },
        {
          selector: "edge.table-selected-pipe",
          style: {
            width: 9,
            "line-color": "#facc15",
            "target-arrow-color": "#facc15",
            "source-arrow-color": "#facc15",
            "target-arrow-shape": "triangle",
            "source-arrow-shape": "triangle",
            opacity: 1,
            "z-index": 999,
          },
        },
        {
          selector: "edge:selected",
          style: {
            "line-color": "#ffffff",
            width: 5,
            opacity: 1,
          },
        },
      ],
    });

    cyRef.current = cy;

    // Selección de nodos.
    cy.on("tap", "node", (event) => {
      const id = Number(event.target.id());

      const selected = network.nodes.find(
        (node) => node.id === id,
      );

      onEdgeSelect(null);
      onNodeSelect(selected ?? null);
    });

    // Selección de tuberías.
    cy.on("tap", "edge", (event) => {
      const index = Number(event.target.data("index"));

      const selected = network.edges[index];

      onNodeSelect(null);
      onEdgeSelect(selected ?? null);
    });

    // Limpiar al pulsar el fondo.
    cy.on("tap", (event) => {
      if (event.target === cy) {
        onNodeSelect(null);
        onEdgeSelect(null);
      }
    });

    return () => {
      cy.destroy();
      cyRef.current = null;
    };
  }, [
    network,
    analysis.sectorization,
    onNodeSelect,
    onEdgeSelect,
  ]);

  // ------------------------------------------------
  // 2. APLICAR EL MODO VISUAL
  // ------------------------------------------------

  useEffect(() => {
    const cy = cyRef.current;

    if (!cy) return;

    const sources = Object.keys(
    analysis.sectorization.sectors,
    )
    .map(Number)
    .sort((a, b) => a - b);

    cy.batch(() => {
      cy.nodes().removeClass(
        [
          "sector-highlight",
          "sector-muted",
          "freshness-target",
          "sampling-node",
          "flow-endpoint",
          "office-proposed",
          "office-best",
        ].join(" "),
      );

      cy.edges().removeClass(
        [
          "sector-edge",
          "closed-pipe",
          "edge-muted",
          "flow-edge",
          "flow-forward",
          "flow-reverse",
          "flow-idle",
          "sampling-edge",
          "sampling-forward",
          "sampling-reverse",
        ].join(" "),
      );

      // Modo de sectorización.
      if (visualizationMode === "sectors") {
        for (const edge of network.edges) {
          const sourceSector = Number(
            analysis.sectorization.node_sources[
              String(edge.source)
            ],
          );

          const targetSector = Number(
            analysis.sectorization.node_sources[
              String(edge.target)
            ],
          );

          const element = cy.getElementById(
            `edge-${network.edges.indexOf(edge)}`,
          );

          if (sourceSector !== targetSector) {
            element.addClass("closed-pipe");
          } else {
            element.addClass("sector-edge");
          }
        }

        cy.nodes().addClass("sector-highlight");
      }

      // Modo de frescura.
      if (visualizationMode === "freshness") {
        for (const item of analysis.freshness) {
          cy.getElementById(
            String(item.destination),
          ).addClass("freshness-target");
        }
      }

      // Modo de flujo máximo.
      if (visualizationMode === "flow") {
        const flowsByPair = new Map<
          string,
          {
            pipe: (typeof analysis.maximum_flow)[number]["pipes"][number];
            source: number;
          }
        >();

        for (const result of analysis.maximum_flow) {
          for (const pipe of result.pipes) {
            flowsByPair.set(
              getPairKey(pipe.u, pipe.v),
              {
                pipe,
                source: result.source,
              },
            );
          }

          cy.getElementById(String(result.source))
            .addClass("flow-endpoint");

          cy.getElementById(String(result.destination))
            .addClass("flow-endpoint");
        }

        network.edges.forEach((edge, index) => {
          const element = cy.getElementById(`edge-${index}`);

          const flow = flowsByPair.get(
            getPairKey(edge.source, edge.target),
          );

          if (!flow) {
            element.addClass("flow-idle");
            return;
          }

          const { pipe, source } = flow;

          element.data({
            flowColor:
              SECTOR_COLORS[
                Math.max(0, sources.indexOf(source)) %
                  SECTOR_COLORS.length
              ],
            utilization: pipe.utilization_percent,
            flowLabel:
              `${pipe.used.toFixed(1)}/${pipe.capacity.toFixed(1)}`,
          });

          if (pipe.used <= 1e-9) {
            element.addClass("flow-idle");
            return;
          }

          element.addClass("flow-edge");

          const flowFrom =
            pipe.net_flow >= 0 ? pipe.u : pipe.v;

          if (edge.source === flowFrom) {
            element.addClass("flow-forward");
          } else {
            element.addClass("flow-reverse");
          }
        });
      }

      // Modo de muestreo.
      if (visualizationMode === "sampling") {
        const routeByPair = new Map<
          string,
          Array<{
            from: number;
            to: number;
            step: number;
          }>
        >();

        analysis.sampling.steps.forEach((step, index) => {
          const key = getPairKey(step.from, step.to);
          const existing = routeByPair.get(key) ?? [];

          existing.push({
            from: step.from,
            to: step.to,
            step: index + 1,
          });

          routeByPair.set(key, existing);
        });

        for (const node of analysis.sampling.path) {
          cy.getElementById(String(node))
            .addClass("sampling-node");
        }

        network.edges.forEach((edge, index) => {
          const element = cy.getElementById(`edge-${index}`);

          const steps = routeByPair.get(
            getPairKey(edge.source, edge.target),
          );

          if (!steps) return;

          element.addClass("sampling-edge");

          element.data(
            "routeLabel",
            steps.map((step) => `#${step.step}`).join(", "),
          );

          const forward = steps.some(
            (step) =>
              step.from === edge.source &&
              step.to === edge.target,
          );

          const reverse = steps.some(
            (step) =>
              step.from === edge.target &&
              step.to === edge.source,
          );

          if (forward) element.addClass("sampling-forward");
          if (reverse) element.addClass("sampling-reverse");
        });
      }

      // Modo de oficinas.
      if (
        visualizationMode === "offices" &&
        analysis.office_analysis
      ) {
        cy.getElementById(
          String(analysis.office_analysis.proposed.new_office_node),
        ).addClass("office-proposed");

        cy.getElementById(
          String(analysis.office_analysis.best.new_office_node),
        ).addClass("office-best");
      }

      // Filtrar un sector.
      if (
        visualizationMode === "sectors" &&
        selectedSector !== null
      ) {
        cy.nodes().forEach((node) => {
          if (Number(node.data("sector")) !== selectedSector) {
            node.addClass("sector-muted");
          }
        });

        cy.edges().forEach((edge) => {
          const sourceSector = Number(
            cy.getElementById(edge.data("source")).data("sector"),
          );

          const targetSector = Number(
            cy.getElementById(edge.data("target")).data("sector"),
          );

          if (
            sourceSector !== selectedSector &&
            targetSector !== selectedSector
          ) {
            edge.addClass("edge-muted");
          }
        });
      }
    });
  }, [
    network,
    analysis,
    visualizationMode,
    selectedSector,
  ]);

  // ------------------------------------------------
  // 3. RESALTAR UNA TUBERÍA
  // ------------------------------------------------

  useEffect(() => {
    const cy = cyRef.current;

    if (!cy) return;

    cy.edges().removeClass("table-selected-pipe");

    if (!highlightedPipe) return;

    const matches = cy.edges().filter((edge) => {
      const source = Number(edge.data("source"));
      const target = Number(edge.data("target"));

      return (
        getPairKey(source, target) ===
        getPairKey(highlightedPipe.u, highlightedPipe.v)
      );
    });

    if (matches.length === 0) return;

    matches.addClass("table-selected-pipe");

    const elements = matches.union(
      matches.connectedNodes(),
    );

    cy.animate({
      fit: {
        eles: elements,
        padding: 140,
      },
      duration: 400,
    });
  }, [highlightedPipe, network, analysis, visualizationMode]);

  // ------------------------------------------------
  // 4. ENFOCAR UN NODO
  // ------------------------------------------------

  useEffect(() => {
    const cy = cyRef.current;

    if (!cy || !focusRequest) return;

    const node = cy.getElementById(
      String(focusRequest.nodeId),
    );

    if (node.empty()) return;

    cy.animate(
      {
        center: {
          eles: node,
        },
        zoom: Math.max(cy.zoom(), 1.35),
        duration: 400,
      },
    );
  }, [focusRequest, network]);

  // ------------------------------------------------
  // 5. ENFOCAR UN SECTOR
  // ------------------------------------------------

  useEffect(() => {
    const cy = cyRef.current;

    if (!cy || visualizationMode !== "sectors") return;

    if (selectedSector === null) {
      cy.animate({
        fit: {
          eles: cy.elements(),
          padding: 45,
        },
        duration: 350,
      });

      return;
    }

    const nodes = cy.nodes().filter(
      (node) =>
        Number(node.data("sector")) === selectedSector,
    );

    if (nodes.empty()) return;

    const elements = nodes.union(nodes.connectedEdges());

    cy.animate({
      fit: {
        eles: elements,
        padding: 100,
      },
      duration: 350,
    });
  }, [selectedSector, visualizationMode, network]);

  // ------------------------------------------------
  // 6. CONTROLES DE ZOOM
  // ------------------------------------------------

  function zoomIn() {
    const cy = cyRef.current;
    if (!cy) return;

    cy.zoom({
      level: Math.min(cy.zoom() * 1.25, cy.maxZoom()),
      renderedPosition: {
        x: cy.width() / 2,
        y: cy.height() / 2,
      },
    });
  }

  function zoomOut() {
    const cy = cyRef.current;
    if (!cy) return;

    cy.zoom({
      level: Math.max(cy.zoom() / 1.25, cy.minZoom()),
      renderedPosition: {
        x: cy.width() / 2,
        y: cy.height() / 2,
      },
    });
  }

  function fitGraph() {
    const cy = cyRef.current;
    if (!cy) return;

    cy.animate({
      fit: {
        eles: cy.elements(),
        padding: 45,
      },
      duration: 350,
    });
  }

  async function exportPng() {
  const cy = cyRef.current;

  if (!cy || exportingPng) return;

  setExportingPng(true);
  setPngError(null);

  try {
    const blob = await cy.png({
      output: "blob-promise",
      full: false,
      scale: 2,
      bg: "#101b2d",
    }) as Blob;

    const url = URL.createObjectURL(blob);

    const anchor = document.createElement("a");

    const etapa = network.expanded
      ? "expandida"
      : "original";

    anchor.href = url;
    anchor.download =
      `AQUANET_${network.instance}_${etapa}_${visualizationMode}.png`;

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    window.setTimeout(
      () => URL.revokeObjectURL(url),
      1000,
    );
  } catch (err) {
    setPngError(
      err instanceof Error
        ? err.message
        : "No se pudo generar la imagen.",
    );
  } finally {
    setExportingPng(false);
  }
}

  return (
    <div className="graph-container">
      <div className="graph-toolbar">
        <button
          type="button"
          title="Acercar"
          aria-label="Acercar"
          onClick={zoomIn}
        >
          +
        </button>

        <button
          type="button"
          title="Alejar"
          aria-label="Alejar"
          onClick={zoomOut}
        >
          −
        </button>

        <button
          type="button"
          title="Ajustar toda la red"
          aria-label="Ajustar toda la red"
          onClick={fitGraph}
        >
          Ajustar
        </button>

        <button
            type="button"
            title="Descargar visualización PNG"
            onClick={() => void exportPng()}
            disabled={exportingPng}
            >
            {exportingPng ? "..." : "PNG"}
            </button>
      </div>

      {pngError && (
        <div className="graph-export-error" role="alert">
            {pngError}
        </div>
        )}

      <div
        ref={containerRef}
        className="cytoscape-graph"
      />
    </div>
  );
}