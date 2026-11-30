export type ApiStatus =
  | "checking"
  | "connected"
  | "disconnected";

interface HeaderProps {
  apiStatus: ApiStatus;
}

const STATUS_LABELS: Record<ApiStatus, string> = {
  checking: "Comprobando backend",
  connected: "Backend conectado",
  disconnected: "Backend desconectado",
};

export default function Header({
  apiStatus,
}: HeaderProps) {
  return (
    <header className="app-header">
      <div className="brand">
        <div className="brand-icon">A</div>

        <div>
          <h1>AQUANET</h1>
          <p>Water Network Optimization</p>
        </div>
      </div>

      <div
        className={`header-status ${apiStatus}`}
        role="status"
        aria-live="polite"
      >
        <span className="status-indicator" />
        {STATUS_LABELS[apiStatus]}
      </div>
    </header>
  );
}