// Décor des fêtes pour les pages publiques (RDV, boutique) :
// guirlande dorée et étoiles qui scintillent, aux couleurs de l'institut.
// Il s'affiche du 1er décembre au 6 janvier, puis disparaît tout seul.

/** Vrai du 1er décembre au 6 janvier inclus (heure d'Abidjan = UTC). */
export function enPeriodeNoel(maintenant: Date = new Date()): boolean {
  const mois = maintenant.getUTCMonth();
  const jour = maintenant.getUTCDate();
  return mois === 11 || (mois === 0 && jour <= 6);
}

const BOULES = ["#c89b3c", "#a8603f", "#b3262e", "#d9b45f", "#7a3b2e", "#b3262e"];

/** Guirlande dorée qui pend en haut de la zone, avec ses boules. */
export function GuirlandeNoel({ className = "" }: { className?: string }) {
  const n = 9;
  const largeur = 360;
  const pas = largeur / n;
  // Fil en festons : un arc par intervalle.
  let fil = `M0 6`;
  for (let i = 0; i < n; i++) fil += ` Q${i * pas + pas / 2} 22 ${(i + 1) * pas} 6`;
  return (
    <svg
      viewBox={`0 0 ${largeur} 40`}
      preserveAspectRatio="none"
      className={`pointer-events-none block h-10 w-full ${className}`}
      aria-hidden="true"
    >
      <path d={fil} fill="none" stroke="#c89b3c" strokeWidth="1.5" />
      {Array.from({ length: n }, (_, i) => {
        const x = i * pas + pas / 2;
        const couleur = BOULES[i % BOULES.length];
        return (
          <g key={i} className="noel-boule" style={{ animationDelay: `${(i % 3) * 0.6}s` }}>
            <line x1={x} y1="14" x2={x} y2="19" stroke="#a67d29" strokeWidth="1" />
            <rect x={x - 2} y="18" width="4" height="3" rx="0.8" fill="#a67d29" />
            <circle cx={x} cy="26" r="6" fill={couleur} />
            <circle cx={x - 2} cy="24" r="1.6" fill="#fff" opacity="0.55" />
          </g>
        );
      })}
    </svg>
  );
}

/** Quelques étoiles dorées qui scintillent, posées sur une zone en position relative. */
export function EtoilesNoel() {
  const etoiles = [
    { left: "12%", top: "52%", taille: 14, delai: "0s" },
    { left: "84%", top: "44%", taille: 12, delai: "0.8s" },
    { left: "26%", top: "78%", taille: 9, delai: "1.6s" },
    { left: "72%", top: "80%", taille: 10, delai: "0.4s" },
    { left: "92%", top: "70%", taille: 7, delai: "1.2s" },
    { left: "5%", top: "82%", taille: 8, delai: "2s" },
  ];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {etoiles.map((e, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          width={e.taille}
          height={e.taille}
          className="noel-etoile absolute"
          style={{ left: e.left, top: e.top, animationDelay: e.delai }}
        >
          <path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" fill="#c89b3c" />
        </svg>
      ))}
    </div>
  );
}
