const ALGORITHMS: {
  name: string;
  usedIn: string;
  description: string;
}[] = [
  {
    name: "Dijkstra",
    usedIn: "Sectores · Frescura",
    description:
      "Calcula la distancia mínima por la red desde cada fuente. Con ella se asigna cada nodo al sector de la fuente más cercana y se identifica el nodo más lejano de cada sector, que es donde el agua llega con menor frescura.",
  },
  {
    name: "Edmonds-Karp",
    usedIn: "Flujo máximo",
    description:
      "Variante de Ford-Fulkerson que busca caminos aumentantes con BFS. Obtiene el flujo máximo desde cada fuente hasta el nodo más lejano de su sector y comprueba que coincida con la capacidad del corte mínimo.",
  },
  {
    name: "Floyd-Warshall",
    usedIn: "Muestreo · Oficinas",
    description:
      "Calcula las distancias mínimas entre todos los pares de nodos. Es la base para trazar las rutas de muestreo y para evaluar dónde colocar una oficina.",
  },
  {
    name: "Vecino más cercano, 2-opt y Or-opt",
    usedIn: "Muestreo",
    description:
      "Construyen y después mejoran la ruta de muestreo que sale de la oficina y regresa a ella. Es un método heurístico: da buenas rutas, pero no garantiza el óptimo global.",
  },
  {
    name: "Evaluación de candidatos",
    usedIn: "Oficinas",
    description:
      "Prueba cada nodo como posible nueva oficina y elige el que minimiza la jornada más larga de los ingenieros, usando la distancia total como desempate.",
  },
  {
    name: "Distancia euclidiana",
    usedIn: "Modelo · Expansión",
    description:
      "Calcula la longitud de las tuberías a partir de las coordenadas y conecta cada nodo nuevo con el nodo existente más cercano que no sea fuente.",
  },
];

export default function MethodsSection() {
  return (
    <section className="methods" aria-labelledby="methods-title">
      <div className="methods-inner">
        <div className="methods-intro">
          <h2 id="methods-title">Sobre este proyecto</h2>

          <p>
            AQUANET es un proyecto académico de análisis de redes de
            distribución de agua. Los resultados que aparecen en el mapa se
            calculan en el servidor aplicando los siguientes algoritmos de
            grafos.
          </p>
        </div>

        <dl className="methods-list">
          {ALGORITHMS.map((algorithm) => (
            <div key={algorithm.name} className="methods-item">
              <dt>
                {algorithm.name}
                <span className="methods-used">{algorithm.usedIn}</span>
              </dt>
              <dd>{algorithm.description}</dd>
            </div>
          ))}
        </dl>

        <p className="methods-note">
          Instancias de prueba: HAN, NYT, FOS y PES. Las coordenadas de los
          nodos son abstractas y no corresponden a una ubicación geográfica
          real. Construido con FastAPI, React y Cytoscape.js.
        </p>
      </div>
    </section>
  );
}
