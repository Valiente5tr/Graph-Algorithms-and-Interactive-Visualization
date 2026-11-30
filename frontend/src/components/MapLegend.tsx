import { useState, type ReactNode } from "react";
import { ChevronDown, Layers } from "lucide-react";

import type { AnalysisTab } from "../types/ui";
import { MAP_COLORS, SECTOR_COLORS } from "../lib/palette";

interface MapLegendProps {
  mode: AnalysisTab;
  hasNewNodes: boolean;
}

const C = MAP_COLORS;

/* Símbolos dibujados igual que en el mapa. */

function Symbol({ children }: { children: ReactNode }) {
  return (
    <svg
      className="legend-symbol"
      width="22"
      height="16"
      viewBox="0 0 22 16"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const circle = (fill: string, stroke = C.white, sw = 1.5) => (
  <Symbol>
    <circle cx="11" cy="8" r="5.5" fill={fill} stroke={stroke} strokeWidth={sw} />
  </Symbol>
);

const ring = (stroke: string) => (
  <Symbol>
    <circle cx="11" cy="8" r="5" fill={C.node} stroke={stroke} strokeWidth="2.6" />
  </Symbol>
);

const line = (stroke: string, width = 2.5, dash?: string) => (
  <Symbol>
    <line
      x1="2"
      y1="8"
      x2="20"
      y2="8"
      stroke={stroke}
      strokeWidth={width}
      strokeDasharray={dash}
      strokeLinecap="round"
    />
  </Symbol>
);

const SOURCE = (
  <Symbol>
    <rect x="5" y="2" width="12" height="12" rx="2" fill={C.source} stroke={C.white} strokeWidth="1.5" />
  </Symbol>
);

const OFFICE = (
  <Symbol>
    <path d="M11 1.5 17.5 8 11 14.5 4.5 8z" fill={C.office} stroke={C.white} strokeWidth="1.5" />
  </Symbol>
);

const NEW_NODE = (
  <Symbol>
    <path d="M11 2 17 14H5z" fill={C.newNode} stroke={C.white} strokeWidth="1.5" strokeLinejoin="round" />
  </Symbol>
);

const STAR = (
  <Symbol>
    <path
      d="m11 1.5 1.9 4.1 4.4.5-3.3 3 .9 4.4L11 11.3l-3.9 2.2.9-4.4-3.3-3 4.4-.5z"
      fill={C.highlight}
      stroke={C.ink}
      strokeWidth="1"
      strokeLinejoin="round"
    />
  </Symbol>
);

const ROUTE = (
  <Symbol>
    <line x1="2" y1="8" x2="16" y2="8" stroke={C.route} strokeWidth="3" strokeLinecap="round" />
    <path d="M15 4.5 20 8l-5 3.5z" fill={C.route} />
  </Symbol>
);

const SECTOR_SWATCH = (
  <Symbol>
    {SECTOR_COLORS.slice(0, 4).map((color, index) => (
      <circle key={color} cx={4 + index * 4.6} cy="8" r="3.4" fill={color} stroke={C.white} strokeWidth="1" />
    ))}
  </Symbol>
);

interface LegendRow {
  symbol: ReactNode;
  label: string;
}

function modeRows(mode: AnalysisTab): LegendRow[] {
  switch (mode) {
    case "sectors":
      return [
        { symbol: SECTOR_SWATCH, label: "Color del sector de su fuente" },
        { symbol: line(C.closed, 2.5, "4 3"), label: "Tubería cerrada entre sectores" },
      ];
    case "freshness":
      return [
        { symbol: STAR, label: "Nodo más lejano de su fuente" },
      ];
    case "flow":
      return [
        { symbol: line(SECTOR_COLORS[0], 4.5), label: "Con flujo (grosor = % de uso)" },
        { symbol: line(C.pipeIdle, 2), label: "Sin flujo" },
        { symbol: ring(C.highlight), label: "Fuente y destino del sector" },
      ];
    case "sampling":
      return [
        { symbol: ROUTE, label: "Ruta de muestreo" },
        { symbol: ring(C.route), label: "Nodo del recorrido" },
      ];
    case "offices":
      return [
        { symbol: ring(C.water), label: "Ubicación propuesta" },
        { symbol: ring(C.route), label: "Mejor ubicación" },
      ];
  }
}

export default function MapLegend({
  mode,
  hasNewNodes,
}: MapLegendProps) {
  const [open, setOpen] = useState(
    () =>
      typeof window === "undefined" ||
      window.matchMedia("(min-width: 861px)").matches,
  );

  const base: LegendRow[] = [
    { symbol: SOURCE, label: "Fuente de agua" },
    { symbol: OFFICE, label: "Oficina" },
    ...(hasNewNodes
      ? [{ symbol: NEW_NODE, label: "Nodo nuevo" }]
      : []),
    { symbol: circle(C.node), label: "Nodo" },
    { symbol: line(C.pipe, 2), label: "Tubería" },
  ];

  return (
    <section className={`map-card legend ${open ? "is-open" : ""}`}>
      <button
        type="button"
        className="map-card-header"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Layers size={15} strokeWidth={1.75} aria-hidden="true" />
        <span>Simbología</span>
        <ChevronDown
          size={15}
          strokeWidth={1.75}
          className="chevron"
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="legend-body">
          <ul className="legend-list">
            {base.map((row) => (
              <li key={row.label}>
                {row.symbol}
                {row.label}
              </li>
            ))}
          </ul>

          <ul className="legend-list legend-mode">
            {modeRows(mode).map((row) => (
              <li key={row.label}>
                {row.symbol}
                {row.label}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
