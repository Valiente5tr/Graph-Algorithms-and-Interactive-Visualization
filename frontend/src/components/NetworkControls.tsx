interface NetworkControlsProps {
  instances: string[];
  selectedInstance: string;
  expanded: boolean;
  onInstanceChange: (instance: string) => void;
  onExpandedChange: (expanded: boolean) => void;
  disabled?: boolean;
}

const STAGES = [
  {
    value: false,
    label: "Original",
    title: "Red tal como viene en la instancia",
  },
  {
    value: true,
    label: "Expandida",
    title: "Incluye los nodos nuevos y sus conexiones",
  },
];

export default function NetworkControls({
  instances,
  selectedInstance,
  expanded,
  onInstanceChange,
  onExpandedChange,
  disabled = false,
}: NetworkControlsProps) {
  return (
    <div className="topbar-controls">
      <div className="topbar-field">
        <span className="field-label" id="instance-label">
          Instancia
        </span>

        <div
          className="segmented"
          role="radiogroup"
          aria-labelledby="instance-label"
        >
          {instances.map((instance) => {
            const active = instance === selectedInstance;

            return (
              <button
                key={instance}
                type="button"
                role="radio"
                aria-checked={active}
                className={active ? "is-active" : ""}
                onClick={() => onInstanceChange(instance)}
                disabled={disabled}
              >
                {instance}
              </button>
            );
          })}
        </div>
      </div>

      <div className="topbar-field">
        <span className="field-label" id="stage-label">
          Red
        </span>

        <div
          className="segmented"
          role="radiogroup"
          aria-labelledby="stage-label"
        >
          {STAGES.map((stage) => {
            const active = stage.value === expanded;

            return (
              <button
                key={stage.label}
                type="button"
                role="radio"
                aria-checked={active}
                className={active ? "is-active" : ""}
                title={stage.title}
                onClick={() => onExpandedChange(stage.value)}
                disabled={disabled}
              >
                {stage.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
