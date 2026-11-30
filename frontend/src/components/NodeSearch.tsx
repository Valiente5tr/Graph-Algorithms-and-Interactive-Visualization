import { useState, type FormEvent } from "react";
import { Search, X } from "lucide-react";

interface NodeSearchProps {
  nodeIds: number[];
  disabled?: boolean;
  onSelect: (nodeId: number) => void;
}

export default function NodeSearch({
  nodeIds,
  disabled = false,
  onSelect,
}: NodeSearchProps) {
  const [value, setValue] = useState("");
  const [notFound, setNotFound] = useState<string | null>(null);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const query = value.trim();
    if (!query) return;

    const id = Number(query);

    if (Number.isInteger(id) && nodeIds.includes(id)) {
      setNotFound(null);
      onSelect(id);
    } else {
      setNotFound(query);
    }
  }

  return (
    <div className="node-search-wrap">
      <form
        className={`node-search ${notFound ? "has-error" : ""}`}
        role="search"
        onSubmit={handleSubmit}
      >
        <Search
          size={16}
          strokeWidth={1.75}
          className="node-search-icon"
          aria-hidden="true"
        />

        <input
          type="text"
          inputMode="numeric"
          placeholder={
            nodeIds.length > 0
              ? `Buscar nodo (1 – ${Math.max(...nodeIds)})`
              : "Buscar nodo"
          }
          aria-label="Buscar nodo por número"
          value={value}
          disabled={disabled}
          onChange={(event) => {
            setValue(event.target.value);
            setNotFound(null);
          }}
        />

        {value && (
          <button
            type="button"
            className="icon-button"
            aria-label="Limpiar búsqueda"
            onClick={() => {
              setValue("");
              setNotFound(null);
            }}
          >
            <X size={15} strokeWidth={1.75} />
          </button>
        )}
      </form>

      {notFound && (
        <p className="node-search-error" role="alert">
          No hay un nodo «{notFound}» en esta red.
        </p>
      )}
    </div>
  );
}
