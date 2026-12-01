// Référentiel métier de Vice City RepORT : services, catégories, criticités, statuts, quartiers et règles de gestion.
// Toutes les valeurs numériques des règles de gestion (RG) du cahier des charges sont centralisées ici.

export const SERVICES = [
    { code: 'PROPRETE', libelle: 'Propreté urbaine' },
    { code: 'ECLAIRAGE', libelle: 'Éclairage public' },
    { code: 'ESPACES_VERTS', libelle: 'Espaces verts' },
    { code: 'VOIRIE', libelle: 'Voirie et signalisation' },
    { code: 'EQUIPEMENTS', libelle: 'Équipements publics' },
];

// Délai de traitement attendu selon la criticité (RG-SIG-07)
export const CRITICITES = [
    { code: 'BASSE', libelle: 'Basse', rang: 1, delaiHeures: 30 * 24 },
    { code: 'NORMALE', libelle: 'Normale', rang: 2, delaiHeures: 7 * 24 },
    { code: 'HAUTE', libelle: 'Haute', rang: 3, delaiHeures: 72 },
    { code: 'CRITIQUE', libelle: 'Critique', rang: 4, delaiHeures: 24 },
];

// saison : période (MM-JJ, bornes incluses) pendant laquelle la sous-catégorie peut être signalée.
// Une saison peut chevaucher deux années (début > fin), ex. 10-01 → 01-15.
export const CATEGORIES = [
    {
        code: 'PROPRETE', libelle: 'Propreté et salubrité', service: 'PROPRETE', sousCategories: [
            { code: 'POUBELLE_PLEINE', libelle: 'Poubelle pleine', criticite: 'NORMALE' },
            { code: 'POUBELLE_MANQUANTE', libelle: 'Poubelle manquante', criticite: 'BASSE' },
            { code: 'POUBELLE_ENDOMMAGEE', libelle: 'Poubelle endommagée', criticite: 'BASSE' },
            { code: 'DEPOT_SAUVAGE', libelle: 'Dépôt sauvage', criticite: 'NORMALE', photoObligatoire: true },
            { code: 'TAG', libelle: 'Tag ou graffiti', criticite: 'BASSE', photoObligatoire: true },
            { code: 'DEJECTIONS', libelle: 'Déjections canines', criticite: 'BASSE' },
            { code: 'DECHETS_DANGEREUX', libelle: 'Déchets dangereux (seringues, verre…)', criticite: 'CRITIQUE' },
            { code: 'NUISIBLES', libelle: 'Rats ou animal mort', criticite: 'NORMALE' },
        ],
    },
    {
        code: 'ECLAIRAGE', libelle: 'Éclairage public', service: 'ECLAIRAGE', sousCategories: [
            { code: 'LAMPADAIRE_EN_PANNE', libelle: 'Lampadaire en panne', criticite: 'NORMALE' },
            { code: 'ECLAIRAGE_INSUFFISANT', libelle: 'Éclairage insuffisant', criticite: 'BASSE' },
            { code: 'ECLAIRAGE_INEXISTANT', libelle: 'Absence d\'éclairage', criticite: 'BASSE' },
            { code: 'ECLAIRAGE_DIURNE', libelle: 'Éclairage allumé en journée', criticite: 'BASSE' },
        ],
    },
    {
        code: 'NATURE', libelle: 'Nature et espaces verts', service: 'ESPACES_VERTS', sousCategories: [
            { code: 'FEUILLES_MORTES', libelle: 'Accumulation de feuilles', criticite: 'NORMALE', saison: { debut: '10-01', fin: '01-15' } },
            { code: 'AMBROISIE', libelle: 'Présence d\'ambroisie', criticite: 'HAUTE', photoObligatoire: true, saison: { debut: '04-01', fin: '10-31' } },
            { code: 'FRELONS_ASIATIQUES', libelle: 'Nid de frelons asiatiques', criticite: 'HAUTE', photoObligatoire: true, saison: { debut: '06-01', fin: '10-31' } },
            { code: 'CHENILLES_PROCESSIONNAIRES', libelle: 'Chenilles processionnaires', criticite: 'HAUTE', saison: { debut: '01-15', fin: '05-31' } },
            { code: 'VEGETATION_A_COUPER', libelle: 'Végétation à couper', criticite: 'BASSE' },
            { code: 'ARBRE_BRISE', libelle: 'Arbre brisé ou menaçant', criticite: 'CRITIQUE' },
            { code: 'BRANCHES_AU_SOL', libelle: 'Branches au sol', criticite: 'NORMALE' },
        ],
    },
    {
        code: 'SIGNALISATION', libelle: 'Signalisation', service: 'VOIRIE', sousCategories: [
            { code: 'FEU_EN_PANNE', libelle: 'Feu tricolore en panne', criticite: 'CRITIQUE' },
            { code: 'FEU_ENDOMMAGE', libelle: 'Feu tordu ou cassé', criticite: 'HAUTE' },
            { code: 'PANNEAU_ENDOMMAGE', libelle: 'Panneau tordu ou cassé', criticite: 'NORMALE' },
            { code: 'PANNEAU_MANQUANT', libelle: 'Panneau manquant ou illisible', criticite: 'NORMALE' },
        ],
    },
    {
        code: 'VOIRIE', libelle: 'Voirie et mobilité', service: 'VOIRIE', sousCategories: [
            { code: 'NID_DE_POULE', libelle: 'Nid-de-poule', criticite: 'NORMALE' },
            { code: 'TROTTOIR_DEGRADE', libelle: 'Trottoir dégradé', criticite: 'BASSE' },
            { code: 'PLAQUE_EGOUT', libelle: 'Plaque d\'égout descellée ou manquante', criticite: 'CRITIQUE' },
            { code: 'AVALOIR_BOUCHE', libelle: 'Avaloir bouché ou inondation', criticite: 'NORMALE' },
            { code: 'DEBRIS_TEMPETE', libelle: 'Débris après une tempête', criticite: 'HAUTE', saison: { debut: '06-01', fin: '11-30' } },
            { code: 'OBSTACLE_PMR', libelle: 'Obstacle sur un cheminement PMR', criticite: 'HAUTE' },
            { code: 'TROTTINETTE_ABANDONNEE', libelle: 'Trottinette ou vélo abandonné', criticite: 'BASSE' },
        ],
    },
    {
        code: 'EQUIPEMENTS', libelle: 'Équipements publics', service: 'EQUIPEMENTS', sousCategories: [
            { code: 'MOBILIER_DEGRADE', libelle: 'Banc ou mobilier urbain dégradé', criticite: 'BASSE' },
            { code: 'AIRE_DE_JEUX', libelle: 'Aire de jeux dégradée', criticite: 'HAUTE' },
            { code: 'ABRIBUS', libelle: 'Abribus endommagé', criticite: 'NORMALE' },
            { code: 'FONTAINE', libelle: 'Fontaine à eau en panne', criticite: 'BASSE' },
            { code: 'TOILETTES', libelle: 'Toilettes publiques hors service', criticite: 'NORMALE' },
            { code: 'ARCEAU_VELO', libelle: 'Arceau vélo cassé', criticite: 'BASSE' },
            { code: 'BORNE_RECHARGE', libelle: 'Borne de recharge en panne', criticite: 'NORMALE' },
        ],
    },
];

export const STATUTS = [
    { code: 'NOUVEAU', libelle: 'Nouveau' },
    { code: 'PRIS_EN_CHARGE', libelle: 'Pris en charge' },
    { code: 'EN_COURS', libelle: 'Intervention en cours' },
    { code: 'RESOLU', libelle: 'Résolu' },
    { code: 'REJETE', libelle: 'Rejeté' },
    { code: 'DOUBLON', libelle: 'Doublon' },
    { code: 'ANNULE', libelle: 'Annulé' },
];

export const STATUTS_OUVERTS = ['NOUVEAU', 'PRIS_EN_CHARGE', 'EN_COURS'];
// Statuts visibles sur la carte publique (RG-VIS-01)
export const STATUTS_PUBLICS = [...STATUTS_OUVERTS, 'RESOLU'];

// Transitions autorisées aux agents et responsables (RG-STA-01)
export const TRANSITIONS_AGENT = {
    NOUVEAU: ['PRIS_EN_CHARGE', 'REJETE', 'DOUBLON'],
    PRIS_EN_CHARGE: ['EN_COURS', 'RESOLU', 'REJETE', 'DOUBLON'],
    EN_COURS: ['RESOLU', 'PRIS_EN_CHARGE'],
    RESOLU: [],
    REJETE: [],
    DOUBLON: [],
    ANNULE: [],
};

// Plan de la ville : repère x vers la droite, y vers le HAUT (comme Leaflet en CRS.Simple), origine en bas à gauche.
// 1 unité = 10 mètres. Tout ce qui est hors des quartiers est la mer, à l'est et au sud (RG-SIG-04).
export const PLAN = { largeur: 1000, hauteur: 800, metresParUnite: 10, image: '/api/plan.svg' };

// Nœuds de la grille des quartiers : N[ligne][colonne], ligne 0 = sud, colonne 0 = côte est (x miroir)
const N = [
    [[120, 100], [380, 100], [640, 100], [980, 100]],
    [[140, 330], [395, 320], [630, 345], [980, 340]],
    [[110, 560], [370, 575], [655, 550], [980, 560]],
    [[150, 790], [390, 790], [620, 790], [980, 790]],
].map((ligne) => ligne.map(([x, y]) => [PLAN.largeur - x, y]));
const zone = (l, c) => [N[l][c], N[l][c + 1], N[l + 1][c + 1], N[l + 1][c]];

export const QUARTIERS = [
    { code: 'OCEAN_BEACH', libelle: 'Ocean Beach', polygone: zone(0, 0) },
    { code: 'LITTLE_HAVANA', libelle: 'Little Havana', polygone: zone(0, 1) },
    { code: 'VICEPORT', libelle: 'Viceport', polygone: zone(0, 2) },
    { code: 'WASHINGTON_BEACH', libelle: 'Washington Beach', polygone: zone(1, 0) },
    { code: 'DOWNTOWN', libelle: 'Downtown', polygone: zone(1, 1) },
    { code: 'LITTLE_HAITI', libelle: 'Little Haiti', polygone: zone(1, 2) },
    { code: 'VICE_POINT', libelle: 'Vice Point', polygone: zone(2, 0) },
    { code: 'PRAWN_ISLAND', libelle: 'Prawn Island', polygone: zone(2, 1) },
    { code: 'STARFISH_ISLAND', libelle: 'Starfish Island', polygone: zone(2, 2) },
];

export const REGLES = {
    descriptionMin: 20,
    descriptionMax: 1000,
    adresseMax: 200,
    motifMin: 10,
    motifMax: 500,
    commentaireMin: 2,
    commentaireMax: 500,
    photoMaxOctets: 2 * 1024 * 1024,
    photoTypes: ['image/jpeg', 'image/png', 'image/webp'],
    delaiReouvertureJours: 7,
    rayonDoublonsMetres: 50,
    rayonSurPlaceMetres: 100,
    parPageDefaut: 20,
    parPageMax: 100,
};

const sousCategoriesParCode = new Map(
    CATEGORIES.flatMap((c) => c.sousCategories.map((sc) => [sc.code, { ...sc, categorie: c.code, service: c.service }])),
);

export const trouverCategorie = (code) => CATEGORIES.find((c) => c.code === code);
export const trouverSousCategorie = (code) => sousCategoriesParCode.get(code);
export const trouverCriticite = (code) => CRITICITES.find((c) => c.code === code);

// Le citoyen qui signale un danger fait monter la criticité d'un cran (RG-SIG-06)
export function calculerCriticite(sousCategorie, danger) {
    const base = trouverCriticite(sousCategorie.criticite);
    if (!danger) return base.code;
    return (CRITICITES.find((c) => c.rang === base.rang + 1) ?? base).code;
}

export function calculerEcheance(depuis, criticite) {
    return new Date(new Date(depuis).getTime() + trouverCriticite(criticite).delaiHeures * 3600_000).toISOString();
}

// Format MM-JJ en heure locale
export const moisJour = (date) => `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const jourEnClair = (mmjj) => {
    const [mois, jour] = mmjj.split('-').map(Number);
    return `${jour === 1 ? '1er' : jour} ${MOIS[mois - 1]}`;
};
/** « Du 1er avril au 31 octobre » : prêt à afficher (RG-SAI-02). */
export const libelleSaison = (saison) => `Du ${jourEnClair(saison.debut)} au ${jourEnClair(saison.fin)}`;

export function estEnSaison(saison, date) {
    if (!saison) return true;
    const md = moisJour(date);
    return saison.debut <= saison.fin
        ? md >= saison.debut && md <= saison.fin
        : md >= saison.debut || md <= saison.fin;
}

// Lancer de rayon : le point (x, y) est-il dans le polygone ?
function dansPolygone(x, y, polygone) {
    let dedans = false;
    for (let i = 0, j = polygone.length - 1; i < polygone.length; j = i++) {
        const [xi, yi] = polygone[i];
        const [xj, yj] = polygone[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans;
    }
    return dedans;
}

/** Quartier qui contient le point, ou undefined (en mer ou hors du plan). */
export const quartierDe = (x, y) => QUARTIERS.find((q) => dansPolygone(x, y, q.polygone));

/** Distance en mètres entre deux points du plan. */
export const distanceMetres = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1) * PLAN.metresParUnite;
