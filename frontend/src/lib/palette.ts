/**
 * Colores compartidos entre el mapa, la simbología y el panel
 * de análisis, para que un sector se vea igual en todos lados.
 */

export const SECTOR_COLORS = [
  "#1c64a8",
  "#2f8a4f",
  "#c46a1c",
  "#7a4fa3",
  "#b93d70",
  "#12827f",
  "#8a6a12",
  "#4f6b8a",
];

export const MAP_COLORS = {
  paper: "#f2f0e9",
  ink: "#1b2530",
  node: "#6b7884",
  pipe: "#a4adb6",
  pipeIdle: "#cdd2d6",
  source: "#1b2530",
  office: "#d99a0b",
  newNode: "#7a4fa3",
  closed: "#b3261e",
  route: "#16795a",
  highlight: "#e8a200",
  water: "#1c64a8",
  white: "#ffffff",
};

/** Asigna un color a cada fuente, en orden ascendente. */
export function buildSectorColors(
  sectors: Record<string, number[]>,
): Map<number, string> {
  const colors = new Map<number, string>();

  Object.keys(sectors)
    .map(Number)
    .sort((a, b) => a - b)
    .forEach((source, index) => {
      colors.set(
        source,
        SECTOR_COLORS[index % SECTOR_COLORS.length],
      );
    });

  return colors;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("es-MX", {
    maximumFractionDigits: 2,
  }).format(value);
}

export function plural(
  count: number,
  singular: string,
  pluralForm: string,
): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}
