interface NetworkControlsProps {
  instances: string[];
  selectedInstance: string;
  expanded: boolean;
  onInstanceChange: (instance: string) => void;
  onExpandedChange: (expanded: boolean) => void;
  disabled?: boolean;
}

export default function NetworkControls({
  instances,
  selectedInstance,
  expanded,
  onInstanceChange,
  onExpandedChange,
  disabled = false,
}: NetworkControlsProps) {
  return (
    <section className="panel">
      <h2>Configuración de red</h2>

      <div className="control-group">
        <label htmlFor="instance">
          Instancia
        </label>

        <select
          id="instance"
          value={selectedInstance}
          onChange={(event) =>
            onInstanceChange(event.target.value)
          }
          disabled={disabled}
        >
          {instances.map((instance) => (
            <option key={instance} value={instance}>
              {instance}
            </option>
          ))}
        </select>
      </div>

      <label className="expansion-control">
        <input
          type="checkbox"
          checked={expanded}
          onChange={(event) =>
            onExpandedChange(event.target.checked)
          }
          disabled={disabled}
        />

        <span>
          <strong>Mostrar red expandida</strong>
          <small>
            Incluir los nuevos nodos y conexiones.
          </small>
        </span>
      </label>
    </section>
  );
}