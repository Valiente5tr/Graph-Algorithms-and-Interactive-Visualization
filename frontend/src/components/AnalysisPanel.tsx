import { useState } from "react";

import type {
  AnalysisResponse,
  MaximumFlowResult,
} from "../types/analysis";

import type {
  AnalysisTab,
  PipeReference,
} from "../types/ui";

interface AnalysisPanelProps {
  data: AnalysisResponse;
  selectedPipe: PipeReference | null;
  selectedSector: number | null;

  onModeChange: (mode: AnalysisTab) => void;
  onPipeSelect: (pipe: PipeReference | null) => void;
  onSectorSelect: (sector: number | null) => void;
  onFocusNode: (nodeId: number) => void;
}

const TABS: { id: AnalysisTab; label: string }[] = [
  { id: "sectors", label: "Sectorización" },
  { id: "freshness", label: "Frescura" },
  { id: "flow", label: "Flujo máximo" },
  { id: "sampling", label: "Muestreo" },
  { id: "offices", label: "Oficinas" },
];

function formatNumber(value: number): string {
  return new Intl.NumberFormat("es-MX", {
    maximumFractionDigits: 2,
  }).format(value);
}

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

function FlowDetails({
  result,
  selectedPipe,
  onPipeSelect,
}: {
  result: MaximumFlowResult;
  selectedPipe: PipeReference | null;
  onPipeSelect: (pipe: PipeReference | null) => void;
}) {
  return (
    <>
      <div className="analysis-summary-grid">
        <div className="analysis-metric">
          <span>Flujo máximo</span>
          <strong>{formatNumber(result.maximum_flow)}</strong>
        </div>

        <div className="analysis-metric">
          <span>Corte mínimo</span>
          <strong>
            {formatNumber(result.minimum_cut_capacity)}
          </strong>
        </div>

        <div className="analysis-metric">
          <span>Distancia al destino</span>
          <strong>
            {formatNumber(result.destination_distance)}
          </strong>
        </div>

        <div className="analysis-metric">
          <span>Aumentos</span>
          <strong>{result.augmentations}</strong>
        </div>
      </div>

      <div className="flow-heading">
        <h4>
          Fuente {result.source} → Destino {result.destination}
        </h4>

        <span className="validation-badge">
          {result.validation.capacidad &&
          result.validation.conservacion &&
          result.validation.maximo_minimo_corte
            ? "Validación correcta"
            : "Revisar validación"}
        </span>
      </div>

      <div className="table-wrapper">
        <table className="analysis-table">
          <thead>
            <tr>
              <th>Tubería</th>
              <th>Capacidad</th>
              <th>Utilizado</th>
              <th>Disponible</th>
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

              return (
                <tr
                  key={`${pipe.u}-${pipe.v}-${index}`}
                  className={
                    selected
                      ? "pipe-row-selected"
                      : "pipe-row"
                  }
                  onClick={() =>
                    onPipeSelect(
                      selected
                        ? null
                        : { u: pipe.u, v: pipe.v },
                    )
                  }
                  tabIndex={0}
                  aria-selected={selected}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" ||
                      event.key === " "
                    ) {
                      event.preventDefault();

                      onPipeSelect(
                        selected
                          ? null
                          : { u: pipe.u, v: pipe.v },
                      );
                    }
                  }}
                >
                  <td>{pipe.u} – {pipe.v}</td>
                  <td>{formatNumber(pipe.capacity)}</td>
                  <td>{formatNumber(pipe.used)}</td>
                  <td>{formatNumber(pipe.remaining)}</td>

                  <td>
                    <div className="utilization-cell">
                      <div className="utilization-bar">
                        <div
                          className="utilization-fill"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(
                                0,
                                pipe.utilization_percent,
                              ),
                            )}%`,
                          }}
                        />
                      </div>

                      {formatNumber(
                        pipe.utilization_percent,
                      )}%
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="interaction-hint">
        Selecciona una tubería para localizarla en el grafo.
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

  function changeTab(tab: AnalysisTab) {
    setActiveTab(tab);
    onModeChange(tab);
    onPipeSelect(null);
  }

  return (
    <section className="analysis-panel">
      <div className="analysis-header">
        <div>
          <h2>Análisis de la red</h2>
          <p>
            Resultados calculados por los algoritmos del backend.
          </p>
        </div>

        <span className="analysis-instance">
          {data.instance} ·{" "}
          {data.expanded ? "Expandida" : "Original"}
        </span>
      </div>

      <nav className="analysis-tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={
              activeTab === tab.id ? "active" : ""
            }
            onClick={() => changeTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="analysis-content">
        {/* SECTORIZACIÓN */}

        {activeTab === "sectors" && (
          <>
            <div className="analysis-section-heading">
              <h3>Sectores de distribución</h3>
              <span>
                {data.sectorization.total_sectors} sectores
              </span>
            </div>

            <div className="sector-grid">
              {Object.entries(
                data.sectorization.sectors,
              ).map(([source, nodes]) => {
                const id = Number(source);
                const selected = selectedSector === id;

                return (
                  <button
                    type="button"
                    className={`sector-card interactive-card ${
                      selected ? "selected-sector-card" : ""
                    }`}
                    key={source}
                    onClick={() => {
                      onSectorSelect(
                        selected ? null : id,
                      );
                      onFocusNode(id);
                    }}
                    aria-pressed={selected}
                  >
                    <div className="sector-card-heading">
                      <strong>Sector {source}</strong>
                      <span>{nodes.length} nodos</span>
                    </div>

                    <p>Fuente principal: {source}</p>

                    <div className="node-chips">
                      {nodes.map((node) => (
                        <span key={node}>{node}</span>
                      ))}
                    </div>

                    <small>
                      {selected
                        ? "Sector seleccionado"
                        : "Seleccionar y enfocar sector"}
                    </small>
                  </button>
                );
              })}
            </div>

            <div className="analysis-section-heading">
              <h3>Tuberías cerradas entre sectores</h3>
              <span>
                {data.sectorization.closed_pipes.length}
              </span>
            </div>

            {data.sectorization.closed_pipes.length > 0 ? (
              <div className="node-chips">
                {data.sectorization.closed_pipes.map(
                  (pipe, index) => (
                    <span
                      key={`${pipe.u}-${pipe.v}-${index}`}
                      className="closed-pipe-chip"
                      title="Tubería entre dos sectores"
                    >
                      {pipe.u} – {pipe.v}
                    </span>
                  ),
                )}
              </div>
            ) : (
              <p className="muted">
                No existen tuberías cerradas.
              </p>
            )}
          </>
        )}

        {/* FRESCURA */}

        {activeTab === "freshness" && (
          <>
            <div className="analysis-section-heading">
              <h3>Frescura del agua</h3>
              <span>
                Destino más lejano de cada fuente
              </span>
            </div>

            <div className="result-card-grid">
              {data.freshness.map((item) => (
                <button
                  type="button"
                  className="result-card interactive-card"
                  key={item.source}
                  onClick={() => onFocusNode(item.destination)}
                >
                  <span className="result-label">
                    Fuente {item.source}
                  </span>

                  <strong>
                    Nodo {item.destination}
                  </strong>

                  <span className="result-value">
                    {formatNumber(item.distance)}
                  </span>

                  <small>Enfocar destino en el grafo</small>
                </button>
              ))}
            </div>
          </>
        )}

        {/* FLUJO MÁXIMO */}

        {activeTab === "flow" && (
          <>
            <div className="analysis-section-heading">
              <h3>Flujo máximo por sector</h3>
              <span>Edmonds-Karp</span>
            </div>

            <div className="flow-source-selector">
              {data.maximum_flow.map((flow) => (
                <button
                  key={flow.source}
                  type="button"
                  className={
                    selectedFlow?.source === flow.source
                      ? "selected"
                      : ""
                  }
                  onClick={() => {
                    setSelectedSource(flow.source);
                    onPipeSelect(null);
                    onFocusNode(flow.source);
                  }}
                >
                  Fuente {flow.source}
                </button>
              ))}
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
            <div className="analysis-section-heading">
              <h3>Ruta de muestreo</h3>
              <span>Oficina {data.sampling.office}</span>
            </div>

            <div className="analysis-summary-grid">
              <div className="analysis-metric">
                <span>Distancia total</span>
                <strong>
                  {formatNumber(data.sampling.total_length)}
                </strong>
              </div>

              <div className="analysis-metric">
                <span>Tuberías recorridas</span>
                <strong>
                  {data.sampling.steps.length}
                </strong>
              </div>

              <div className="analysis-metric">
                <span>Nodos de muestreo</span>
                <strong>
                  {data.sampling.nodes_to_sample.length}
                </strong>
              </div>
            </div>

            <h4>Secuencia del recorrido</h4>

            <div className="path-sequence">
              {data.sampling.path.map((node, index) => (
                <span key={`${node}-${index}`}>
                  <button
                    type="button"
                    onClick={() => onFocusNode(node)}
                    className="path-node-button"
                  >
                    {node}
                  </button>

                  {index < data.sampling.path.length - 1 && (
                    <b> → </b>
                  )}
                </span>
              ))}
            </div>

            <div className="analysis-section-heading">
              <h3>Tramos del recorrido</h3>
              <span>
                {data.sampling.steps.length} pasos
              </span>
            </div>

            <div className="route-steps">
              {data.sampling.steps.map((step, index) => (
                <button
                  type="button"
                  key={`${step.from}-${step.to}-${index}`}
                  className={`route-step ${
                    samePipe(
                      selectedPipe,
                      step.from,
                      step.to,
                    )
                      ? "route-step-selected"
                      : ""
                  }`}
                  onClick={() =>
                    onPipeSelect({
                      u: step.from,
                      v: step.to,
                    })
                  }
                >
                  <span className="route-step-number">
                    {index + 1}
                  </span>

                  <span className="route-step-nodes">
                    {step.from} → {step.to}
                  </span>

                  <span className="route-step-length">
                    {formatNumber(step.length)}
                  </span>
                </button>
              ))}
            </div>

            {data.sampling.unreachable_nodes.length > 0 && (
              <p className="warning-text">
                Nodos sin camino desde la oficina:{" "}
                {data.sampling.unreachable_nodes.join(", ")}
              </p>
            )}
          </>
        )}

        {/* OFICINAS */}

        {activeTab === "offices" && (
          <>
            {!data.office_analysis ? (
              <p className="muted">
                El análisis de nueva oficina está disponible
                al consultar la red expandida.
              </p>
            ) : (
              <>
                <div className="analysis-section-heading">
                  <h3>Optimización de oficinas</h3>
                  <span>Comparación de ubicaciones</span>
                </div>

                <div className="office-comparison">
                  <button
                    type="button"
                    className="result-card interactive-card"
                    onClick={() =>
                      onFocusNode(
                        data.office_analysis!.proposed.new_office_node,
                      )
                    }
                  >
                    <span className="result-label">
                      Ubicación propuesta
                    </span>

                    <strong>
                      Nodo{" "}
                      {data.office_analysis.proposed.new_office_node}
                    </strong>

                    <span className="result-value">
                      {formatNumber(
                        data.office_analysis.proposed.max_workload,
                      )}
                    </span>

                    <small>
                      Jornada más larga · Enfocar
                    </small>
                  </button>

                  <button
                    type="button"
                    className="result-card best-office interactive-card"
                    onClick={() =>
                      onFocusNode(
                        data.office_analysis!.best.new_office_node,
                      )
                    }
                  >
                    <span className="result-label">
                      Mejor ubicación
                    </span>

                    <strong>
                      Nodo{" "}
                      {data.office_analysis.best.new_office_node}
                    </strong>

                    <span className="result-value">
                      {formatNumber(
                        data.office_analysis.best.max_workload,
                      )}
                    </span>

                    <small>
                      Jornada más larga · Enfocar
                    </small>
                  </button>
                </div>

                <div className="analysis-section-heading">
                  <h3>Mejores candidatos</h3>
                  <span>Top 5</span>
                </div>

                <div className="table-wrapper">
                  <table className="analysis-table">
                    <thead>
                      <tr>
                        <th>Nodo</th>
                        <th>Jornada máxima</th>
                        <th>Distancia total</th>
                      </tr>
                    </thead>

                    <tbody>
                      {data.office_analysis.top_candidates.map(
                        (candidate) => (
                          <tr
                            key={candidate.node}
                            className="candidate-row"
                            onClick={() =>
                              onFocusNode(candidate.node)
                            }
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
                            <td>{candidate.node}</td>
                            <td>
                              {formatNumber(candidate.max_workload)}
                            </td>
                            <td>
                              {formatNumber(candidate.total_distance)}
                            </td>
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                </div>

                <p className="interaction-hint">
                  Selecciona una ubicación para encontrarla en el grafo.
                </p>
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}