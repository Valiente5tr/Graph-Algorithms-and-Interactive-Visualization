import { useState, type ReactNode } from "react";

import {
  Building2,
  ChartPie,
  ChevronRight,
  CircleCheck,
  CircleX,
  Crosshair,
  Hourglass,
  Route,
  TriangleAlert,
  Waves,
  type LucideIcon,
} from "lucide-react";

import type {
  AnalysisResponse,
  MaximumFlowResult,
} from "../types/analysis";

import type {
  AnalysisTab,
  PipeReference,
} from "../types/ui";

import {
  buildSectorColors,
  formatNumber,
  plural,
} from "../lib/palette";

interface AnalysisPanelProps {
  data: AnalysisResponse;
  selectedPipe: PipeReference | null;
  selectedSector: number | null;

  onModeChange: (mode: AnalysisTab) => void;
  onPipeSelect: (pipe: PipeReference | null) => void;
  onSectorSelect: (sector: number | null) => void;
  onFocusNode: (nodeId: number) => void;
}

const TABS: {
  id: AnalysisTab;
  label: string;
  icon: LucideIcon;
}[] = [
  { id: "sectors", label: "Sectores", icon: ChartPie },
  { id: "freshness", label: "Frescura", icon: Hourglass },
  { id: "flow", label: "Flujo", icon: Waves },
  { id: "sampling", label: "Muestreo", icon: Route },
  { id: "offices", label: "Oficinas", icon: Building2 },
];

function samePipe(
  a: PipeReference | null,
  u: number,
  v: number,
): boolean {
  if (!a) return false;

  return (
    Math.min(a.u, a.v) === Math.min(u, v) &&
    Math.max(a.u, a.v) === Math.max(u, v)
  );
}

function MethodNote({
  method,
  children,
}: {
  method: string;
  children: ReactNode;
}) {
  return (
    <p className="method-note">
      <span className="method-tag">{method}</span>
      {children}
    </p>
  );
}

function SectionTitle({
  title,
  aside,
}: {
  title: string;
  aside?: ReactNode;
}) {
  return (
    <div className="section-title">
      <h3>{title}</h3>
      {aside && <span>{aside}</span>}
    </div>
  );
}

function Check({ ok, label }: { ok: boolean; label: string }) {
  const Icon = ok ? CircleCheck : CircleX;

  return (
    <li className={ok ? "is-ok" : "is-bad"}>
      <Icon size={14} strokeWidth={2} aria-hidden="true" />
      {label}
    </li>
  );
}

function FlowDetails({
  result,
  selectedPipe,
  onPipeSelect,
}: {
  result: MaximumFlowResult;
  selectedPipe: PipeReference | null;
  onPipeSelect: (pipe: PipeReference | null) => void;
}) {
  const v = result.validation;

  return (
    <>
      <dl className="kv-grid">
        <div>
          <dt>Flujo máximo</dt>
          <dd className="num">{formatNumber(result.maximum_flow)}</dd>
        </div>

        <div>
          <dt>Corte mínimo</dt>
          <dd className="num">
            {formatNumber(result.minimum_cut_capacity)}
          </dd>
        </div>

        <div>
          <dt>Distancia al destino</dt>
          <dd className="num">
            {formatNumber(result.destination_distance)}
          </dd>
        </div>

        <div>
          <dt>Caminos aumentantes</dt>
          <dd className="num">{result.augmentations}</dd>
        </div>
      </dl>

      <ul className="checks" aria-label="Validaciones del flujo">
        <Check ok={v.capacidad} label="Capacidad" />
        <Check ok={v.conservacion} label="Conservación" />
        <Check ok={v.maximo_minimo_corte} label="Flujo = corte mínimo" />
      </ul>

      <SectionTitle
        title={`Tuberías del sector`}
        aside={
          <span className="num">
            {result.source} → {result.destination}
          </span>
        }
      />

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Tubería</th>
              <th className="r">Cap.</th>
              <th className="r">Usado</th>
              <th className="r">Libre</th>
              <th>Uso</th>
            </tr>
          </thead>

          <tbody>
            {result.pipes.map((pipe, index) => {
              const selected = samePipe(
                selectedPipe,
                pipe.u,
                pipe.v,
              );

              const toggle = () =>
                onPipeSelect(
                  selected ? null : { u: pipe.u, v: pipe.v },
                );

              const usage = Math.min(
                100,
                Math.max(0, pipe.utilization_percent),
              );

              return (
                <tr
                  key={`${pipe.u}-${pipe.v}-${index}`}
                  className={selected ? "is-selected" : ""}
                  onClick={toggle}
                  tabIndex={0}
                  aria-selected={selected}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" ||
                      event.key === " "
                    ) {
                      event.preventDefault();
                      toggle();
                    }
                  }}
                >
                  <td className="num">
                    {pipe.u}–{pipe.v}
                  </td>
                  <td className="num r">
                    {formatNumber(pipe.capacity)}
                  </td>
                  <td className="num r">
                    {formatNumber(pipe.used)}
                  </td>
                  <td className="num r">
                    {formatNumber(pipe.remaining)}
                  </td>
                  <td>
                    <div className="usage">
                      <div className="usage-bar">
                        <span style={{ width: `${usage}%` }} />
                      </div>
                      <span className="num">
                        {formatNumber(pipe.utilization_percent)}%
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="hint">
        Selecciona una fila para ubicar la tubería en el mapa.
      </p>
    </>
  );
}

export default function AnalysisPanel({
  data,
  selectedPipe,
  selectedSector,
  onModeChange,
  onPipeSelect,
  onSectorSelect,
  onFocusNode,
}: AnalysisPanelProps) {
  const [activeTab, setActiveTab] =
    useState<AnalysisTab>("sectors");

  const [selectedSource, setSelectedSource] =
    useState<number | null>(null);

  const selectedFlow =
    data.maximum_flow.find(
      (flow) => flow.source === selectedSource,
    ) ?? data.maximum_flow[0];

  const sectorColors = buildSectorColors(
    data.sectorization.sectors,
  );

  function changeTab(tab: AnalysisTab) {
    setActiveTab(tab);
    onModeChange(tab);
    onPipeSelect(null);
  }

  const office = data.office_analysis;

  return (
    <section className="analysis">
      <nav
        className="layer-tabs"
        role="tablist"
        aria-label="Capa de análisis"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`layer-tab ${active ? "is-active" : ""}`}
              onClick={() => changeTab(tab.id)}
            >
              <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="analysis-body" role="tabpanel">
        {/* SECTORIZACIÓN */}

        {activeTab === "sectors" && (
          <>
            <MethodNote method="Dijkstra">
              Cada nodo queda en el sector de la fuente más cercana
              siguiendo la red.
            </MethodNote>

            <SectionTitle
              title="Sectores"
              aside={
                selectedSector !== null ? (
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => onSectorSelect(null)}
                  >
                    Mostrar todos
                  </button>
                ) : (
                  plural(
                    data.sectorization.total_sectors,
                    "sector",
                    "sectores",
                  )
                )
              }
            />

            <ul className="row-list">
              {Object.entries(data.sectorization.sectors).map(
                ([source, nodes]) => {
                  const id = Number(source);
                  const selected = selectedSector === id;

                  return (
                    <li key={source}>
                      <button
                        type="button"
                        className={`row ${selected ? "is-selected" : ""}`}
                        aria-pressed={selected}
                        onClick={() => {
                          onSectorSelect(selected ? null : id);
                          onFocusNode(id);
                        }}
                      >
                        <span
                          className="swatch"
                          style={{
                            background: sectorColors.get(id),
                          }}
                        />
                        <span className="row-main">
                          Fuente <span className="num">{source}</span>
                        </span>
                        <span className="row-meta">
                          {plural(nodes.length, "nodo", "nodos")}
                        </span>
                        <ChevronRight
                          size={15}
                          strokeWidth={1.75}
                          className="row-chevron"
                          aria-hidden="true"
                        />
                      </button>

                      {selected && (
                        <div className="chips">
                          {nodes.map((node) => (
                            <span key={node} className="chip num">
                              {node}
                            </span>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                },
              )}
            </ul>

            <SectionTitle
              title="Tuberías cerradas entre sectores"
              aside={
                <span className="num">
                  {data.sectorization.closed_pipes.length}
                </span>
              }
            />

            {data.sectorization.closed_pipes.length > 0 ? (
              <div className="chips">
                {data.sectorization.closed_pipes.map(
                  (pipe, index) => (
                    <button
                      type="button"
                      key={`${pipe.u}-${pipe.v}-${index}`}
                      className={`chip chip-danger num ${
                        samePipe(selectedPipe, pipe.u, pipe.v)
                          ? "is-selected"
                          : ""
                      }`}
                      title="Ubicar en el mapa"
                      onClick={() =>
                        onPipeSelect({ u: pipe.u, v: pipe.v })
                      }
                    >
                      {pipe.u}–{pipe.v}
                    </button>
                  ),
                )}
              </div>
            ) : (
              <p className="muted">No hay tuberías cerradas.</p>
            )}
          </>
        )}

        {/* FRESCURA */}

        {activeTab === "freshness" && (
          <>
            <MethodNote method="Dijkstra">
              Para cada fuente, el nodo de su sector al que el agua
              tarda más en llegar.
            </MethodNote>

            <SectionTitle title="Nodo más lejano por fuente" />

            <ul className="row-list">
              {data.freshness.map((item) => (
                <li key={item.source}>
                  <button
                    type="button"
                    className="row"
                    onClick={() => onFocusNode(item.destination)}
                  >
                    <span
                      className="swatch"
                      style={{
                        background: sectorColors.get(item.source),
                      }}
                    />
                    <span className="row-main">
                      Fuente <span className="num">{item.source}</span>
                      <span className="row-arrow">→</span>
                      Nodo <span className="num">{item.destination}</span>
                    </span>
                    <span className="row-meta num">
                      {formatNumber(item.distance)}
                    </span>
                    <Crosshair
                      size={15}
                      strokeWidth={1.75}
                      className="row-chevron"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ))}
            </ul>

            <p className="hint">
              La cifra es la distancia mínima desde la fuente.
            </p>
          </>
        )}

        {/* FLUJO MÁXIMO */}

        {activeTab === "flow" && (
          <>
            <MethodNote method="Edmonds-Karp">
              Flujo máximo desde cada fuente hasta el nodo más lejano
              de su sector.
            </MethodNote>

            <div
              className="segmented segmented-block"
              role="radiogroup"
              aria-label="Fuente"
            >
              {data.maximum_flow.map((flow) => {
                const active =
                  selectedFlow?.source === flow.source;

                return (
                  <button
                    key={flow.source}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={active ? "is-active" : ""}
                    onClick={() => {
                      setSelectedSource(flow.source);
                      onPipeSelect(null);
                      onFocusNode(flow.source);
                    }}
                  >
                    <span
                      className="swatch swatch-sm"
                      style={{
                        background: sectorColors.get(flow.source),
                      }}
                    />
                    Fuente {flow.source}
                  </button>
                );
              })}
            </div>

            {selectedFlow ? (
              <FlowDetails
                result={selectedFlow}
                selectedPipe={selectedPipe}
                onPipeSelect={onPipeSelect}
              />
            ) : (
              <p className="muted">
                No hay resultados de flujo disponibles.
              </p>
            )}
          </>
        )}

        {/* MUESTREO */}

        {activeTab === "sampling" && (
          <>
            <MethodNote method="Floyd-Warshall · 2-opt · Or-opt">
              Recorrido que sale de la oficina, visita los puntos de
              muestreo y regresa.
            </MethodNote>

            <dl className="kv-grid kv-grid-3">
              <div>
                <dt>Distancia total</dt>
                <dd className="num">
                  {formatNumber(data.sampling.total_length)}
                </dd>
              </div>

              <div>
                <dt>Tramos</dt>
                <dd className="num">{data.sampling.steps.length}</dd>
              </div>

              <div>
                <dt>Puntos</dt>
                <dd className="num">
                  {data.sampling.nodes_to_sample.length}
                </dd>
              </div>
            </dl>

            <SectionTitle
              title="Secuencia"
              aside={
                <>
                  Oficina <span className="num">{data.sampling.office}</span>
                </>
              }
            />

            <ol className="path">
              {data.sampling.path.map((node, index) => (
                <li key={`${node}-${index}`}>
                  <button
                    type="button"
                    className="chip num"
                    onClick={() => onFocusNode(node)}
                  >
                    {node}
                  </button>
                </li>
              ))}
            </ol>

            <SectionTitle
              title="Tramos"
              aside={plural(data.sampling.steps.length, "paso", "pasos")}
            />

            <ol className="steps">
              {data.sampling.steps.map((step, index) => {
                const selected = samePipe(
                  selectedPipe,
                  step.from,
                  step.to,
                );

                return (
                  <li key={`${step.from}-${step.to}-${index}`}>
                    <button
                      type="button"
                      className={`step ${selected ? "is-selected" : ""}`}
                      onClick={() =>
                        onPipeSelect({ u: step.from, v: step.to })
                      }
                    >
                      <span className="step-index num">
                        {index + 1}
                      </span>
                      <span className="num">
                        {step.from} → {step.to}
                      </span>
                      <span className="step-length num">
                        {formatNumber(step.length)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            {data.sampling.unreachable_nodes.length > 0 && (
              <p className="notice">
                <TriangleAlert size={15} strokeWidth={1.75} aria-hidden="true" />
                Sin camino desde la oficina:{" "}
                <span className="num">
                  {data.sampling.unreachable_nodes.join(", ")}
                </span>
              </p>
            )}
          </>
        )}

        {/* OFICINAS */}

        {activeTab === "offices" && (
          <>
            {!office ? (
              <div className="empty">
                <Building2 size={22} strokeWidth={1.5} aria-hidden="true" />
                <p>
                  El análisis de nueva oficina se calcula sobre la red
                  expandida. Cámbiala desde <strong>Red → Expandida</strong>{" "}
                  en la barra superior.
                </p>
              </div>
            ) : (
              <>
                <MethodNote method="Evaluación de candidatos">
                  Se prueba cada nodo como nueva oficina y se elige el que
                  reduce la jornada más larga.
                </MethodNote>

                <div className="compare">
                  <button
                    type="button"
                    className="compare-card"
                    onClick={() =>
                      onFocusNode(office.proposed.new_office_node)
                    }
                  >
                    <span className="compare-label">
                      <span className="ring ring-water" />
                      Propuesta
                    </span>
                    <strong>
                      Nodo{" "}
                      <span className="num">
                        {office.proposed.new_office_node}
                      </span>
                    </strong>
                    <span className="compare-value num">
                      {formatNumber(office.proposed.max_workload)}
                    </span>
                    <span className="compare-caption">
                      jornada más larga
                    </span>
                  </button>

                  <button
                    type="button"
                    className="compare-card is-best"
                    onClick={() =>
                      onFocusNode(office.best.new_office_node)
                    }
                  >
                    <span className="compare-label">
                      <span className="ring ring-route" />
                      Mejor ubicación
                    </span>
                    <strong>
                      Nodo{" "}
                      <span className="num">
                        {office.best.new_office_node}
                      </span>
                    </strong>
                    <span className="compare-value num">
                      {formatNumber(office.best.max_workload)}
                    </span>
                    <span className="compare-caption">
                      jornada más larga
                    </span>
                  </button>
                </div>

                <SectionTitle
                  title="Mejores candidatos"
                  aside={`Top ${office.top_candidates.length}`}
                />

                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Nodo</th>
                        <th className="r">Jornada máx.</th>
                        <th className="r">Distancia total</th>
                      </tr>
                    </thead>

                    <tbody>
                      {office.top_candidates.map((candidate) => (
                        <tr
                          key={candidate.node}
                          onClick={() => onFocusNode(candidate.node)}
                          tabIndex={0}
                          onKeyDown={(event) => {
                            if (
                              event.key === "Enter" ||
                              event.key === " "
                            ) {
                              event.preventDefault();
                              onFocusNode(candidate.node);
                            }
                          }}
                        >
                          <td className="num">{candidate.node}</td>
                          <td className="num r">
                            {formatNumber(candidate.max_workload)}
                          </td>
                          <td className="num r">
                            {formatNumber(candidate.total_distance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="hint">
                  Selecciona un candidato para ubicarlo en el mapa.
                </p>
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
