// Plan SVG de Vice City, généré à partir des polygones des quartiers (même source que la validation des positions).
// Le SVG a son origine en haut à gauche : on retourne l'axe y (yPlan → hauteur - yPlan).
import { PLAN, QUARTIERS } from './referentiel.js';

const COULEURS = ['#FFD3E6', '#FFE2C2', '#E7D4FF', '#FFC9DA', '#D8C7F5', '#FFDDB8', '#F6CFFF', '#FFE9D1', '#E3D0FF'];

const versSvg = ([x, y]) => `${x},${PLAN.hauteur - y}`;

function centre(polygone) {
    const n = polygone.length;
    return polygone.reduce(([sx, sy], [x, y]) => [sx + x / n, sy + y / n], [0, 0]);
}

export function genererPlanSvg() {
    const { largeur: L, hauteur: H } = PLAN;
    const zones = QUARTIERS.map((q, i) => {
        const [cx, cy] = centre(q.polygone);
        return `  <g id="${q.code}">
    <polygon points="${q.polygone.map(versSvg).join(' ')}" fill="${COULEURS[i % COULEURS.length]}" stroke="#FFFFFF" stroke-width="8" stroke-linejoin="round"/>
    <text x="${cx}" y="${H - cy}" text-anchor="middle" dominant-baseline="middle" font-size="26" font-weight="700" fill="#3B1458">${q.libelle}</text>
  </g>`;
    }).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" font-family="Arial, Helvetica, sans-serif" role="img" aria-label="Plan des quartiers de Vice City">
  <title>Plan des quartiers de Vice City (fictif)</title>
  <rect width="${L}" height="${H}" fill="#3FD0D4"/>
  <text x="${L - 40}" y="${H / 2}" text-anchor="end" font-size="22" font-style="italic" fill="#0E5C66" transform="rotate(-90 ${L - 40} ${H / 2})">Océan Atlantique</text>
${zones}
  <g transform="translate(40 ${H - 40})">
    <rect x="-10" y="-30" width="190" height="50" rx="6" fill="#FFFFFF" fill-opacity="0.85"/>
    <line x1="0" y1="0" x2="50" y2="0" stroke="#3A3A4A" stroke-width="4"/>
    <line x1="0" y1="-8" x2="0" y2="8" stroke="#3A3A4A" stroke-width="3"/>
    <line x1="50" y1="-8" x2="50" y2="8" stroke="#3A3A4A" stroke-width="3"/>
    <text x="62" y="7" font-size="18" fill="#3A3A4A">500 m</text>
  </g>
  <g transform="translate(${L - 110} ${H - 50})">
    <polygon points="0,-30 12,10 0,2 -12,10" fill="#3A3A4A"/>
    <text x="0" y="32" text-anchor="middle" font-size="18" font-weight="700" fill="#3A3A4A">N</text>
  </g>
</svg>
`;
}
