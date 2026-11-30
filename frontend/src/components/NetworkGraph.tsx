import { useEffect, useRef, useState } from "react";

import cytoscape, {
  type Core,
  type ElementDefinition,
} from "cytoscape";

import {
  ImageDown,
  LoaderCircle,
  Maximize,
  Minus,
  Plus,
} from "lucide-react";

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

import {
  MAP_COLORS as C,
  SECTOR_COLORS,
  buildSectorColors,
  plural,
} from "../lib/palette";

interface NetworkGraphProps {
  network: NetworkResponse;
  analysis: AnalysisResponse;
  visualizationMode: AnalysisTab;
  highlightedPipe: PipeReference | null;
  selectedSector: number | null;
  focusRequest: FocusRequest | null;
  selectedNodeId: number | null;
  selectedEdgeIndex: number | null;
  onNodeSelect: (node: NetworkNode | null) => void;
  onEdgeSelect: (edge: NetworkEdge | null) => void;
}

const FONT = "IBM Plex Sans, system-ui, sans-serif";
const MONO = "IBM Plex Mono, ui-monospace, monospace";

function getPairKey(u: number, v: number): string {
  return `${Math.min(u, v)}-${Math.max(u, v)}`;
}

/** Paso "redondo" (1, 2 o 5 × 10ⁿ) menor o igual a value. */
function niceStep(value: number): number {
  const power = 10 ** Math.floor(Math.log10(value));
  const fraction = value / power;

  return (fraction >= 5 ? 5 : fraction >= 2 ? 2 : 1) * power;
}

const scaleFormat = new Intl.NumberFormat("es-MX", {
  maximumFractionDigits: 3,
});

/** Ancho que ocupan las tarjetas flotantes de la derecha. */
const RIGHT_OVERLAY = 284;

/**
 * Ajusta la vista a los elementos dejando libre la franja derecha
 * donde flotan la simbología y la ficha (como hace un mapa web con
 * sus paneles). En pantallas angostas usa un margen uniforme.
 */
function fitView(
  cy: Core,
  eles: ReturnType<Core["elements"]>,
  padding: number,
  duration = 350,
) {
  if (eles.empty()) return;

  const bb = eles.boundingBox();
  const width = cy.width();
  const height = cy.height();

  // Altura real de las tarjetas flotantes (simbología, ficha).
  const overlay = cy
    .container()
    ?.closest(".map-area")
    ?.querySelector(".map-overlay-right");

  const overlayBottom = overlay
    ? overlay.getBoundingClientRect().height + 12
    : 0;

  // Dos formas de esquivar las tarjetas: dejar libre la franja
  // derecha o dejar libre la parte superior. Se usa la que
  // permita mayor acercamiento.
  const options =
    width > 760
      ? [
          { top: padding, right: padding + RIGHT_OVERLAY },
          { top: Math.max(padding, overlayBottom + 16), right: padding },
        ]
      : [{ top: padding, right: padding }];

  let best = { zoom: 0, top: padding, availW: 0, availH: 0 };

  for (const option of options) {
    const availW = Math.max(width - padding - option.right, 40);
    const availH = Math.max(height - option.top - padding, 40);

    const zoom = Math.min(
      availW / Math.max(bb.w, 1),
      availH / Math.max(bb.h, 1),
    );

    if (zoom > best.zoom) {
      best = { zoom, top: option.top, availW, availH };
    }
  }

  const zoom = Math.min(
    Math.max(best.zoom, cy.minZoom()),
    // No acercar de más cuando se ajusta a uno o dos nodos.
    Math.min(cy.maxZoom(), 2.2),
  );

  const pan = {
    x: padding + (best.availW - bb.w * zoom) / 2 - bb.x1 * zoom,
    y: best.top + (best.availH - bb.h * zoom) / 2 - bb.y1 * zoom,
  };

  if (duration > 0) {
    cy.animate({ zoom, pan, duration });
  } else {
    cy.viewport({ zoom, pan });
  }
}

export default function NetworkGraph({
  network,
  analysis,
  visualizationMode,
  highlightedPipe,
  selectedSector,
  focusRequest,
  selectedNodeId,
  selectedEdgeIndex,
  onNodeSelect,
  onEdgeSelect,
}: NetworkGraphProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);

  const coordsRef = useRef<HTMLSpanElement>(null);
  const zoomRef = useRef<HTMLSpanElement>(null);
  const scaleLabelRef = useRef<HTMLSpanElement>(null);
  const scaleLineRef = useRef<HTMLSpanElement>(null);

  const [exportingPng, setExportingPng] = useState(false);
  const [pngError, setPngError] = useState<string | null>(null);

  // ------------------------------------------------
  // 1. CREAR EL GRAFO
  // ------------------------------------------------

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;

    if (!container || !canvas) return;

    const sectorColors = buildSectorColors(
      analysis.sectorization.sectors,
    );

    // Las coordenadas de las instancias abarcan miles de unidades,
    // lo que deja los nodos diminutos al ajustar la vista. Se dibuja
    // la red en un espacio normalizado (factor k) y todo lo que se
    // muestra al usuario (cursor, escala) se convierte de vuelta a
    // las unidades originales.
    const xs = network.nodes.map((node) => node.x);
    const ys = network.nodes.map((node) => node.y);

    const extent = Math.max(
      Math.max(...xs) - Math.min(...xs),
      Math.max(...ys) - Math.min(...ys),
    ) || 1;

    const k =
      Math.max(900, Math.sqrt(network.nodes.length) * 90) / extent;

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
              sectorColors.get(source) ?? C.node,
          },
          position: {
            x: node.x * k,
            y: node.y * k,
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
          edgeColor: C.pipe,
        },
      }));

    const cy = cytoscape({
      container,
      elements: [...nodes, ...edges],

      layout: {
        name: "preset",
        fit: true,
        padding: 56,
      },

      minZoom: 0.02,
      maxZoom: 6,
      wheelSensitivity: 0.2,
      boxSelectionEnabled: false,

      style: [
        // --- Nodos -------------------------------------------
        {
          selector: "node",
          style: {
            label: "data(label)",
            width: 24,
            height: 24,
            "background-color": C.node,
            color: C.white,
            "font-family": FONT,
            "font-size": 9,
            "font-weight": 600,
            "text-valign": "center",
            "text-halign": "center",
            "border-width": 1.5,
            "border-color": C.white,
          },
        },
        {
          selector: "node.office-node",
          style: {
            shape: "diamond",
            "background-color": C.office,
            width: 32,
            height: 32,
          },
        },
        {
          selector: "node.new-node",
          style: {
            shape: "triangle",
            "background-color": C.newNode,
            width: 30,
            height: 30,
          },
        },
        {
          selector: "node.source-node",
          style: {
            shape: "round-rectangle",
            "background-color": C.source,
            width: 32,
            height: 32,
            "border-width": 2,
          },
        },
        {
          selector: "node.sector-highlight",
          style: {
            "background-color": "data(sectorColor)",
          },
        },
        {
          selector: "node.source-node.sector-highlight",
          style: {
            "border-width": 3,
            "border-color": C.ink,
          },
        },
        {
          selector: "node.sector-muted",
          style: {
            opacity: 0.18,
          },
        },
        {
          selector: "node.freshness-target",
          style: {
            shape: "star",
            "background-color": C.highlight,
            color: C.ink,
            width: 40,
            height: 40,
            "border-width": 1.5,
            "border-color": C.ink,
          },
        },
        {
          selector: "node.sampling-node",
          style: {
            "border-width": 3.5,
            "border-color": C.route,
          },
        },
        {
          selector: "node.flow-endpoint",
          style: {
            "border-width": 3.5,
            "border-color": C.highlight,
          },
        },
        {
          selector: "node.office-proposed",
          style: {
            "border-width": 4.5,
            "border-color": C.water,
          },
        },
        {
          selector: "node.office-best",
          style: {
            "border-width": 5,
            "border-color": C.route,
          },
        },
        {
          selector: "node:selected",
          style: {
            "underlay-color": C.water,
            "underlay-opacity": 0.22,
            "underlay-padding": 8,
            "underlay-shape": "ellipse",
            "border-color": C.ink,
            "border-width": 2.5,
          },
        },

        // --- Tuberías ----------------------------------------
        {
          selector: "edge",
          style: {
            width: 2,
            "line-color": C.pipe,
            "line-cap": "round",
            "curve-style": "bezier",
          },
        },
        {
          selector: "edge.sector-edge",
          style: {
            width: 2.75,
            "line-color": "data(edgeColor)",
          },
        },
        {
          selector: "edge.closed-pipe",
          style: {
            width: 2.5,
            "line-color": C.closed,
            "line-style": "dashed",
            "line-dash-pattern": [6, 4],
          },
        },
        {
          selector: "edge.edge-muted",
          style: {
            opacity: 0.1,
          },
        },
        {
          selector: "edge.flow-edge",
          style: {
            width: "mapData(utilization, 0, 100, 2, 8)",
            "line-color": "data(flowColor)",
            "target-arrow-color": "data(flowColor)",
            "source-arrow-color": "data(flowColor)",
            "arrow-scale": 0.9,
            label: "data(flowLabel)",
            "font-family": MONO,
            "font-size": 8,
            color: C.ink,
            "text-background-color": C.white,
            "text-background-opacity": 0.92,
            "text-background-padding": "2px",
            "text-background-shape": "roundrectangle",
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
            "line-color": C.pipeIdle,
          },
        },
        {
          selector: "edge.sampling-edge",
          style: {
            width: 4,
            "line-color": C.route,
            "target-arrow-color": C.route,
            "source-arrow-color": C.route,
            "arrow-scale": 0.9,
            label: "data(routeLabel)",
            "font-family": MONO,
            "font-size": 8.5,
            "font-weight": 500,
            color: C.route,
            "text-background-color": C.white,
            "text-background-opacity": 0.95,
            "text-background-padding": "2px",
            "text-background-shape": "roundrectangle",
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
          selector: "edge:selected",
          style: {
            "line-color": C.ink,
            width: 4,
          },
        },
        {
          selector: "edge.table-selected-pipe",
          style: {
            width: 7,
            "line-color": C.ink,
            "line-style": "solid",
            "target-arrow-color": C.ink,
            "source-arrow-color": C.ink,
            "target-arrow-shape": "triangle",
            "source-arrow-shape": "triangle",
            opacity: 1,
            "z-index": 999,
          },
        },
      ],
    });

    cyRef.current = cy;

    // --- Cuadrícula, escala y zoom --------------------------

    let frame = 0;

    const updateViewport = () => {
      frame = 0;

      const zoom = cy.zoom();
      const pan = cy.pan();

      // Píxeles en pantalla por unidad original de la instancia.
      const pxPerUnit = zoom * k;
      const step = niceStep(100 / pxPerUnit);
      const major = step * pxPerUnit;

      canvas.style.setProperty("--grid-major-size", `${major}px`);
      canvas.style.setProperty("--grid-minor-size", `${major / 5}px`);
      canvas.style.setProperty("--grid-x", `${pan.x}px`);
      canvas.style.setProperty("--grid-y", `${pan.y}px`);

      if (scaleLineRef.current) {
        scaleLineRef.current.style.width = `${major}px`;
      }

      if (scaleLabelRef.current) {
        scaleLabelRef.current.textContent =
          `${scaleFormat.format(step)} u`;
      }

      if (zoomRef.current) {
        zoomRef.current.textContent = `${zoom.toFixed(2)}×`;
      }
    };

    const scheduleViewport = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(updateViewport);
      }
    };

    fitView(cy, cy.elements(), 56, 0);
    updateViewport();
    cy.on("viewport", scheduleViewport);

    // --- Coordenadas del cursor ------------------------------

    cy.on("mousemove", (event) => {
      if (!coordsRef.current) return;

      const x = event.position.x / k;
      const y = event.position.y / k;

      coordsRef.current.textContent =
        `x ${x.toFixed(1)}   y ${y.toFixed(1)}`;
    });

    const clearCoords = () => {
      if (coordsRef.current) {
        coordsRef.current.textContent = "x —   y —";
      }
    };

    container.addEventListener("mouseleave", clearCoords);

    // --- Redimensionar con el panel lateral ------------------

    // Al abrir o cerrar el panel se conserva el centro de la vista.
    const observer = new ResizeObserver(() => {
      const oldW = cy.width();
      const oldH = cy.height();

      cy.resize();

      const dw = cy.width() - oldW;
      const dh = cy.height() - oldH;

      if (dw !== 0 || dh !== 0) {
        const pan = cy.pan();
        cy.pan({ x: pan.x + dw / 2, y: pan.y + dh / 2 });
      }

      scheduleViewport();
    });

    observer.observe(container);

    // Volver a dibujar las etiquetas cuando cargue la fuente.
    void document.fonts?.ready.then(() => {
      if (!cy.destroyed()) cy.style().update();
    });

    // --- Selección -------------------------------------------

    cy.on("tap", "node", (event) => {
      const id = Number(event.target.id());

      const selected = network.nodes.find(
        (node) => node.id === id,
      );

      onEdgeSelect(null);
      onNodeSelect(selected ?? null);
    });

    cy.on("tap", "edge", (event) => {
      const index = Number(event.target.data("index"));

      const selected = network.edges[index];

      onNodeSelect(null);
      onEdgeSelect(selected ?? null);
    });

    cy.on("tap", (event) => {
      if (event.target === cy) {
        onNodeSelect(null);
        onEdgeSelect(null);
      }
    });

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer.disconnect();
      container.removeEventListener("mouseleave", clearCoords);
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

    const sectorColors = buildSectorColors(
      analysis.sectorization.sectors,
    );

    const sources = [...sectorColors.keys()];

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
        network.edges.forEach((edge, index) => {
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

          const element = cy.getElementById(`edge-${index}`);

          if (sourceSector !== targetSector) {
            element.addClass("closed-pipe");
          } else {
            element.data(
              "edgeColor",
              sectorColors.get(sourceSector) ?? C.pipe,
            );
            element.addClass("sector-edge");
          }
        });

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
  // 3. SINCRONIZAR LA SELECCIÓN
  // ------------------------------------------------

  useEffect(() => {
    const cy = cyRef.current;

    if (!cy) return;

    cy.elements().unselect();

    if (selectedNodeId !== null) {
      cy.getElementById(String(selectedNodeId)).select();
    } else if (selectedEdgeIndex !== null) {
      cy.getElementById(`edge-${selectedEdgeIndex}`).select();
    }
  }, [selectedNodeId, selectedEdgeIndex, network]);

  // ------------------------------------------------
  // 4. RESALTAR UNA TUBERÍA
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

    fitView(cy, elements, 140, 400);
  }, [highlightedPipe, network, analysis, visualizationMode]);

  // ------------------------------------------------
  // 5. ENFOCAR UN NODO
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
  // 6. ENFOCAR UN SECTOR
  // ------------------------------------------------

  useEffect(() => {
    const cy = cyRef.current;

    if (!cy || visualizationMode !== "sectors") return;

    if (selectedSector === null) {
      fitView(cy, cy.elements(), 56);
      return;
    }

    const nodes = cy.nodes().filter(
      (node) =>
        Number(node.data("sector")) === selectedSector,
    );

    if (nodes.empty()) return;

    const elements = nodes.union(nodes.connectedEdges());

    fitView(cy, elements, 80);
  }, [selectedSector, visualizationMode, network]);

  // ------------------------------------------------
  // 7. CONTROLES DEL MAPA
  // ------------------------------------------------

  function zoomBy(factor: number) {
    const cy = cyRef.current;
    if (!cy) return;

    cy.animate({
      zoom: {
        level: Math.min(
          Math.max(cy.zoom() * factor, cy.minZoom()),
          cy.maxZoom(),
        ),
        renderedPosition: {
          x: cy.width() / 2,
          y: cy.height() / 2,
        },
      },
      duration: 160,
    });
  }

  function fitGraph() {
    const cy = cyRef.current;
    if (!cy) return;

    fitView(cy, cy.elements(), 56);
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
        bg: C.paper,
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

  const counts = network.counts;

  return (
    <div className="map">
      <div ref={canvasRef} className="map-canvas">
        <div
          ref={containerRef}
          className="cytoscape-graph"
          aria-label={`Mapa de la red ${network.instance}`}
          role="img"
        />

        <div className="map-controls">
          <div className="control-stack">
            <button
              type="button"
              title="Acercar"
              aria-label="Acercar"
              onClick={() => zoomBy(1.3)}
            >
              <Plus size={17} strokeWidth={1.75} />
            </button>

            <button
              type="button"
              title="Alejar"
              aria-label="Alejar"
              onClick={() => zoomBy(1 / 1.3)}
            >
              <Minus size={17} strokeWidth={1.75} />
            </button>
          </div>

          <div className="control-stack">
            <button
              type="button"
              title="Ver toda la red"
              aria-label="Ver toda la red"
              onClick={fitGraph}
            >
              <Maximize size={16} strokeWidth={1.75} />
            </button>

            <button
              type="button"
              title="Descargar la vista actual como PNG"
              aria-label="Descargar la vista actual como PNG"
              onClick={() => void exportPng()}
              disabled={exportingPng}
            >
              {exportingPng ? (
                <LoaderCircle size={16} strokeWidth={1.75} className="spin" />
              ) : (
                <ImageDown size={16} strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>

        {pngError && (
          <div className="map-error" role="alert">
            {pngError}
          </div>
        )}
      </div>

      <footer className="map-status">
        <span className="status-strong">{network.instance}</span>
        <span>{network.expanded ? "red expandida" : "red original"}</span>

        <span className="status-sep" aria-hidden="true" />

        <span className="status-counts">
          {plural(counts.nodes, "nodo", "nodos")} ·{" "}
          {plural(counts.edges, "tubería", "tuberías")} ·{" "}
          {plural(counts.sources, "fuente", "fuentes")} ·{" "}
          {plural(counts.offices, "oficina", "oficinas")}
        </span>

        <span className="status-spacer" />

        <span ref={coordsRef} className="status-coords num">
          x —   y —
        </span>

        <span ref={zoomRef} className="status-zoom num" title="Nivel de zoom" />

        <span className="scale" title="Escala en unidades de la instancia">
          <span ref={scaleLabelRef} className="num" />
          <span ref={scaleLineRef} className="scale-line" />
        </span>
      </footer>
    </div>
  );
}
