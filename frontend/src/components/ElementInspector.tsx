import type { ReactNode } from "react";
import { Cable, CircleDot, Crosshair, X } from "lucide-react";

import type { NetworkEdge, NetworkNode } from "../types/network";
import type { AnalysisResponse } from "../types/analysis";
import { formatNumber } from "../lib/palette";

interface ElementInspectorProps {
  node: NetworkNode | null;
  edge: NetworkEdge | null;
  analysis: AnalysisResponse | null;
  sectorColors: Map<number, string>;
  onClose: () => void;
  onFocusNode: (nodeId: number) => void;
}

function Row({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="kv-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export default function ElementInspector({
  node,
  edge,
  analysis,
  sectorColors,
  onClose,
  onFocusNode,
}: ElementInspectorProps) {
  if (!node && !edge) return null;

  if (node) {
    const sectorRaw =
      analysis?.sectorization.node_sources[String(node.id)];
    const sector =
      sectorRaw === undefined ? null : Number(sectorRaw);

    const tags = [
      node.is_source && "Fuente",
      node.is_office && "Oficina",
      node.is_new && "Nodo nuevo",
    ].filter(Boolean) as string[];

    return (
      <section className="map-card inspector" aria-label="Elemento seleccionado">
        <header className="inspector-header">
          <CircleDot size={18} strokeWidth={1.75} aria-hidden="true" />

          <div>
            <h2>
              Nodo <span className="num">{node.id}</span>
            </h2>

            <div className="tag-row">
              {tags.length > 0 ? (
                tags.map((tag) => (
                  <span key={tag} className="tag">
                    {tag}
                  </span>
                ))
              ) : (
                <span className="tag tag-quiet">Nodo de la red</span>
              )}
            </div>
          </div>

          <button
            type="button"
            className="icon-button"
            aria-label="Cerrar"
            onClick={onClose}
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </header>

        <dl className="kv-list">
          <Row label="Coordenada X">
            <span className="num">{node.x}</span>
          </Row>

          <Row label="Coordenada Y">
            <span className="num">{node.y}</span>
          </Row>

          {sector !== null && (
            <Row label="Sector">
              <span className="sector-ref">
                <span
                  className="swatch"
                  style={{ background: sectorColors.get(sector) }}
                />
                Fuente <span className="num">{sector}</span>
              </span>
            </Row>
          )}
        </dl>

        <button
          type="button"
          className="text-button"
          onClick={() => onFocusNode(node.id)}
        >
          <Crosshair size={15} strokeWidth={1.75} aria-hidden="true" />
          Centrar en el mapa
        </button>
      </section>
    );
  }

  const pipe = edge!;

  const closed = analysis?.sectorization.closed_pipes.some(
    (item) =>
      (item.u === pipe.source && item.v === pipe.target) ||
      (item.u === pipe.target && item.v === pipe.source),
  );

  return (
    <section className="map-card inspector" aria-label="Elemento seleccionado">
      <header className="inspector-header">
        <Cable size={18} strokeWidth={1.75} aria-hidden="true" />

        <div>
          <h2>
            Tubería{" "}
            <span className="num">
              {pipe.source}–{pipe.target}
            </span>
          </h2>

          <div className="tag-row">
            {closed ? (
              <span className="tag tag-danger">
                Cerrada entre sectores
              </span>
            ) : (
              <span className="tag tag-quiet">Tubería</span>
            )}
          </div>
        </div>

        <button
          type="button"
          className="icon-button"
          aria-label="Cerrar"
          onClick={onClose}
        >
          <X size={16} strokeWidth={1.75} />
        </button>
      </header>

      <dl className="kv-list">
        <Row label="Nodo de origen">
          <button
            type="button"
            className="link-num"
            onClick={() => onFocusNode(pipe.source)}
          >
            {pipe.source}
          </button>
        </Row>

        <Row label="Nodo de destino">
          <button
            type="button"
            className="link-num"
            onClick={() => onFocusNode(pipe.target)}
          >
            {pipe.target}
          </button>
        </Row>

        <Row label="Longitud">
          <span className="num">{formatNumber(pipe.length)}</span>
        </Row>

        <Row label="Capacidad">
          <span className="num">{formatNumber(pipe.capacity)}</span>
        </Row>
      </dl>
    </section>
  );
}
