const PAS = 40;
const FESTONS = 20;
const LARGEUR = PAS * FESTONS;
const ETOILE = "M0-8l1.9 5.4 5.7.1-4.5 3.5 1.6 5.5L0 3.3l-4.7 3.2 1.6-5.5-4.5-3.5 5.7-.1z";
const COULEURS = ["#c89b3c", "#a8603f", "#d9b45f", "#7a3b2e"];

/**
 * Guirlande dorée de la nouvelle année : des étoiles, et les chiffres de
 * l'année au centre. Le dessin est large et recadré au milieu, jamais étiré.
 */
export function GuirlandeNouvelAn({ annee }: { annee: number }) {
  const chiffres = String(annee).split("");
  const debut = (FESTONS - chiffres.length) / 2;
  let fil = "M0 4";
  for (let i = 0; i < FESTONS; i++) fil += ` Q${i * PAS + PAS / 2} 20 ${(i + 1) * PAS} 4`;
  return (
    <svg
      viewBox={`0 0 ${LARGEUR} 48`}
      preserveAspectRatio="xMidYMin slice"
      className="pointer-events-none block h-12 w-full"
      aria-hidden="true"
    >
      <path d={fil} fill="none" stroke="#c89b3c" strokeWidth="1.5" />
      {Array.from({ length: FESTONS }, (_, i) => {
        const x = i * PAS + PAS / 2;
        const chiffre = chiffres[i - debut];
        return (
          <g key={i} className="noel-boule" style={{ animationDelay: `${(i % 3) * 0.6}s` }}>
            <line x1={x} y1="12" x2={x} y2="20" stroke="#a67d29" strokeWidth="1" />
            {chiffre ? (
              <>
                <circle cx={x} cy="32" r="13" fill="#7a3b2e" stroke="#d9b45f" strokeWidth="2" />
                <text x={x} y="38" textAnchor="middle" fontSize="17" fontWeight="700" fill="#f6dfa4">
                  {chiffre}
                </text>
              </>
            ) : (
              <path d={ETOILE} transform={`translate(${x} 27)`} fill={COULEURS[i % COULEURS.length]} />
            )}
          </g>
        );
      })}
    </svg>
  );
}
