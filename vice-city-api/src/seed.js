// Jeu de données initial : comptes des agents et ~50 signalements répartis dans les 9 quartiers de Vice City.
// Les dates sont relatives au moment de la génération, pour que les délais restent parlants.
import { hacherMotDePasse } from './auth.js';
import { calculerCriticite, calculerEcheance, trouverSousCategorie } from './referentiel.js';

export const MOT_DE_PASSE_DEMO = 'ViceCity#2027';

const LIEUX = [
    { q: 'OCEAN_BEACH', adresse: 'Ocean Drive', x: 790, y: 200 },
    { q: 'OCEAN_BEACH', adresse: 'Plage d\'Ocean Beach', x: 700, y: 250 },
    { q: 'OCEAN_BEACH', adresse: 'Phare d\'Ocean Beach', x: 740, y: 150 },
    { q: 'LITTLE_HAVANA', adresse: 'Calle Ocho', x: 500, y: 220 },
    { q: 'LITTLE_HAVANA', adresse: 'Café Robina, Little Havana', x: 440, y: 160 },
    { q: 'VICEPORT', adresse: 'Port de Viceport, quai 3', x: 200, y: 200 },
    { q: 'VICEPORT', adresse: 'Route des docks', x: 120, y: 280 },
    { q: 'WASHINGTON_BEACH', adresse: 'Washington Mall', x: 790, y: 430 },
    { q: 'WASHINGTON_BEACH', adresse: 'Boulevard de Washington Beach', x: 700, y: 480 },
    { q: 'WASHINGTON_BEACH', adresse: 'Plage de Washington Beach', x: 810, y: 380 },
    { q: 'DOWNTOWN', adresse: 'Place de l\'Hôtel de ville', x: 490, y: 440 },
    { q: 'DOWNTOWN', adresse: 'Tours de Downtown', x: 530, y: 400 },
    { q: 'DOWNTOWN', adresse: 'Gare centrale de Downtown', x: 440, y: 500 },
    { q: 'LITTLE_HAITI', adresse: 'Marché de Little Haiti', x: 200, y: 450 },
    { q: 'LITTLE_HAITI', adresse: 'Parc de Little Haiti', x: 120, y: 400 },
    { q: 'VICE_POINT', adresse: 'North Point Mall', x: 750, y: 680 },
    { q: 'VICE_POINT', adresse: 'Avenue de Vice Point', x: 700, y: 620 },
    { q: 'PRAWN_ISLAND', adresse: 'Studios de Prawn Island', x: 500, y: 660 },
    { q: 'PRAWN_ISLAND', adresse: 'Pont de Prawn Island', x: 460, y: 740 },
    { q: 'PRAWN_ISLAND', adresse: 'Quai des studios', x: 550, y: 620 },
    { q: 'STARFISH_ISLAND', adresse: 'Pont de Starfish Island', x: 200, y: 660 },
    { q: 'STARFISH_ISLAND', adresse: 'Marina de Starfish Island', x: 140, y: 720 },
    { q: 'STARFISH_ISLAND', adresse: 'Allée des villas', x: 280, y: 620 },
    { q: 'VICE_POINT', adresse: 'Golf de Leaf Links', x: 800, y: 740 },
    { q: 'LITTLE_HAITI', adresse: 'Pont de Little Haiti', x: 280, y: 500 },
];

const DESCRIPTIONS = {
    POUBELLE_PLEINE: 'La corbeille déborde depuis plusieurs jours, les déchets s\'envolent sur le trottoir.',
    POUBELLE_MANQUANTE: 'Aucune poubelle sur toute la longueur de la place, les gens déposent leurs déchets au pied des bancs.',
    POUBELLE_ENDOMMAGEE: 'La corbeille a été arrachée de son support et gît au sol, couvercle cassé.',
    DEPOT_SAUVAGE: 'Un matelas, des cartons et un vieux frigo ont été abandonnés contre le mur.',
    TAG: 'Un grand tag recouvre toute la façade de l\'école depuis ce week-end.',
    DEJECTIONS: 'Le trottoir devant l\'aire de jeux est couvert de déjections canines.',
    DECHETS_DANGEREUX: 'Plusieurs seringues traînent dans le bac à sable, à côté du toboggan.',
    NUISIBLES: 'Des rats sortent en plein jour des buissons près des conteneurs du marché.',
    LAMPADAIRE_EN_PANNE: 'Le lampadaire devant le numéro 12 ne s\'allume plus le soir, la rue est très sombre.',
    ECLAIRAGE_INSUFFISANT: 'Un seul lampadaire pour tout le passage piéton, on ne voit pas les personnes qui traversent.',
    ECLAIRAGE_INEXISTANT: 'Le chemin piéton qui longe le parc n\'a aucun éclairage, il est inquiétant à la tombée de la nuit.',
    ECLAIRAGE_DIURNE: 'Les trois lampadaires de la rue restent allumés en plein après-midi depuis une semaine.',
    FEUILLES_MORTES: 'Une épaisse couche de feuilles mouillées recouvre le trottoir, c\'est très glissant.',
    AMBROISIE: 'Plusieurs pieds d\'ambroisie poussent sur le terre-plein, à côté de l\'arrêt de bus.',
    FRELONS_ASIATIQUES: 'Un gros nid de frelons asiatiques est accroché dans le platane au-dessus du banc.',
    CHENILLES_PROCESSIONNAIRES: 'Des files de chenilles processionnaires descendent des pins près du terrain de jeux.',
    VEGETATION_A_COUPER: 'La haie déborde sur le trottoir et oblige les poussettes à passer sur la chaussée.',
    ARBRE_BRISE: 'Une grosse branche est fendue et pend au-dessus de l\'allée, elle risque de tomber.',
    BRANCHES_AU_SOL: 'Des branches tombées après le coup de vent bloquent une partie de la piste cyclable.',
    FEU_EN_PANNE: 'Le feu tricolore du carrefour clignote orange en permanence, les voitures passent sans ralentir.',
    FEU_ENDOMMAGE: 'Le mât du feu piéton a été percuté et penche fortement vers la chaussée.',
    PANNEAU_ENDOMMAGE: 'Le panneau stop est plié et n\'est plus visible depuis la rue qui arrive.',
    PANNEAU_MANQUANT: 'Le panneau de sens interdit a disparu, des voitures prennent la rue à contresens.',
    NID_DE_POULE: 'Un nid-de-poule profond s\'est formé sur la voie de droite, dangereux pour les deux-roues.',
    TROTTOIR_DEGRADE: 'Les pavés du trottoir sont descellés sur plusieurs mètres, risque de chute.',
    PLAQUE_EGOUT: 'La plaque d\'égout a disparu au milieu du passage piéton, le trou est béant.',
    AVALOIR_BOUCHE: 'L\'avaloir est bouché par des déchets, la rue est inondée à chaque averse.',
    DEBRIS_TEMPETE: 'Après la tempête de la nuit, des tôles et des palmes arrachées bloquent toute la promenade.',
    OBSTACLE_PMR: 'Des panneaux de chantier bloquent la rampe, impossible de passer en fauteuil roulant.',
    TROTTINETTE_ABANDONNEE: 'Trois trottinettes sont couchées en travers du trottoir depuis plusieurs jours.',
    MOBILIER_DEGRADE: 'Le banc a deux lattes cassées et une vis dépasse dangereusement.',
    AIRE_DE_JEUX: 'La chaîne de la balançoire est cassée et le siège pend à quelques centimètres du sol.',
    ABRIBUS: 'La vitre de l\'abribus a été brisée, des éclats de verre jonchent le sol.',
    FONTAINE: 'La fontaine à eau du parc ne coule plus depuis le début de la semaine.',
    TOILETTES: 'Les toilettes publiques sont fermées, la porte est bloquée.',
    ARCEAU_VELO: 'Deux arceaux vélo ont été arrachés, il ne reste que les tiges métalliques.',
    BORNE_RECHARGE: 'La borne de recharge affiche une erreur et ne délivre plus de courant.',
};

// [sousCategorie, indexLieu, ageJours, statut final, danger]
const SCENARIOS = [
    ['POUBELLE_PLEINE', 10, 0.2, 'NOUVEAU'], ['POUBELLE_PLEINE', 10, 0.5, 'NOUVEAU'], ['POUBELLE_PLEINE', 0, 3, 'PRIS_EN_CHARGE'],
    ['POUBELLE_PLEINE', 7, 9, 'EN_COURS'], ['POUBELLE_PLEINE', 17, 20, 'RESOLU'], ['POUBELLE_MANQUANTE', 13, 12, 'NOUVEAU'],
    ['POUBELLE_MANQUANTE', 22, 40, 'REJETE'], ['DEPOT_SAUVAGE', 5, 1, 'NOUVEAU'], ['DEPOT_SAUVAGE', 6, 15, 'RESOLU'],
    ['DEPOT_SAUVAGE', 4, 2, 'ANNULE'], ['TAG', 3, 4, 'NOUVEAU'], ['TAG', 12, 18, 'RESOLU'],
    ['DEJECTIONS', 1, 2, 'NOUVEAU'], ['DECHETS_DANGEREUX', 14, 0.1, 'NOUVEAU'], ['NUISIBLES', 2, 6, 'PRIS_EN_CHARGE'],
    ['LAMPADAIRE_EN_PANNE', 8, 2, 'NOUVEAU'], ['LAMPADAIRE_EN_PANNE', 8, 1.5, 'DOUBLON'], ['LAMPADAIRE_EN_PANNE', 16, 10, 'EN_COURS', true],
    ['LAMPADAIRE_EN_PANNE', 20, 25, 'RESOLU'], ['ECLAIRAGE_INSUFFISANT', 19, 6, 'NOUVEAU'], ['ECLAIRAGE_INEXISTANT', 24, 35, 'PRIS_EN_CHARGE'],
    ['ECLAIRAGE_DIURNE', 11, 4, 'RESOLU'],
    ['FEUILLES_MORTES', 17, 1, 'NOUVEAU'], ['FEUILLES_MORTES', 21, 3, 'NOUVEAU', true], ['FEUILLES_MORTES', 15, 8, 'PRIS_EN_CHARGE'],
    ['FEUILLES_MORTES', 13, 12, 'EN_COURS'], ['AMBROISIE', 6, 55, 'RESOLU'], ['FRELONS_ASIATIQUES', 21, 62, 'RESOLU'],
    ['FRELONS_ASIATIQUES', 14, 45, 'EN_COURS'], ['VEGETATION_A_COUPER', 23, 14, 'NOUVEAU'], ['ARBRE_BRISE', 18, 0.3, 'NOUVEAU'],
    ['ARBRE_BRISE', 16, 3, 'RESOLU'], ['BRANCHES_AU_SOL', 9, 2, 'PRIS_EN_CHARGE'],
    ['FEU_EN_PANNE', 11, 0.3, 'NOUVEAU'], ['FEU_EN_PANNE', 3, 2, 'EN_COURS'], ['FEU_EN_PANNE', 12, 6, 'RESOLU'],
    ['FEU_ENDOMMAGE', 24, 5, 'PRIS_EN_CHARGE'], ['PANNEAU_ENDOMMAGE', 4, 9, 'NOUVEAU'], ['PANNEAU_MANQUANT', 22, 4, 'NOUVEAU', true],
    ['NID_DE_POULE', 13, 11, 'NOUVEAU'], ['NID_DE_POULE', 13, 10.5, 'NOUVEAU'], ['NID_DE_POULE', 1, 16, 'EN_COURS', true],
    ['NID_DE_POULE', 15, 30, 'RESOLU'], ['PLAQUE_EGOUT', 12, 0.4, 'PRIS_EN_CHARGE'], ['AVALOIR_BOUCHE', 2, 7, 'NOUVEAU'],
    ['OBSTACLE_PMR', 10, 3, 'NOUVEAU'], ['TROTTINETTE_ABANDONNEE', 0, 22, 'NOUVEAU'], ['DEBRIS_TEMPETE', 0, 20, 'RESOLU'], ['DEBRIS_TEMPETE', 8, 1, 'NOUVEAU'],
    ['MOBILIER_DEGRADE', 19, 7, 'REJETE'], ['AIRE_DE_JEUX', 20, 2, 'PRIS_EN_CHARGE'], ['ABRIBUS', 7, 5, 'NOUVEAU'],
    ['FONTAINE', 21, 12, 'RESOLU'], ['TOILETTES', 9, 4, 'EN_COURS'], ['BORNE_RECHARGE', 5, 1, 'NOUVEAU'],
];

// Petit générateur pseudo-aléatoire déterministe : même jeu de données à chaque réinitialisation
function prng(graine) {
    let etat = graine;
    return () => {
        etat = (etat * 1664525 + 1013904223) % 4294967296;
        return etat / 4294967296;
    };
}

export function genererDonneesInitiales() {
    const alea = prng(2027);
    const maintenant = Date.now();
    const motDePasse = hacherMotDePasse(MOT_DE_PASSE_DEMO);
    const creeLe = new Date(maintenant - 90 * 86400_000).toISOString();

    const comptes = [
        ['AGENT', 'PROPRETE', 'Karim', 'Haddad', 'karim.haddad@ville.example'],
        ['AGENT', 'PROPRETE', 'Julie', 'Morel', 'julie.morel@ville.example'],
        ['AGENT', 'ECLAIRAGE', 'Thomas', 'Girard', 'thomas.girard@ville.example'],
        ['AGENT', 'ESPACES_VERTS', 'Léa', 'Fontaine', 'lea.fontaine@ville.example'],
        ['AGENT', 'ESPACES_VERTS', 'Hugo', 'Perrin', 'hugo.perrin@ville.example'],
        ['AGENT', 'VOIRIE', 'Sophie', 'Lambert', 'sophie.lambert@ville.example'],
        ['AGENT', 'EQUIPEMENTS', 'Malik', 'Diallo', 'malik.diallo@ville.example'],
        ['RESPONSABLE', null, 'Nadia', 'Benali', 'nadia.benali@ville.example'],
    ];
    const utilisateurs = comptes.map(([role, service, prenom, nom, email], i) => ({
        id: i + 1, email, motDePasseHash: motDePasse, prenom, nom, role, service, creeLe,
    }));
    const responsable = utilisateurs.find((u) => u.role === 'RESPONSABLE');
    const agentsDuService = (service) => utilisateurs.filter((u) => u.role === 'AGENT' && u.service === service);

    let commentaireId = 0;
    const signalements = SCENARIOS.map(([code, iLieu, ageJours, statutFinal, danger = false], i) => {
        const sc = trouverSousCategorie(code);
        const lieu = LIEUX[iLieu];
        const agent = agentsDuService(sc.service)[i % agentsDuService(sc.service).length];
        const debut = maintenant - ageJours * 86400_000;
        const date = (fraction) => new Date(debut + (maintenant - debut) * fraction).toISOString();
        const criticite = calculerCriticite(sc, danger);
        const id = i + 1;

        const s = {
            id,
            reference: `VCR-${new Date(debut).getFullYear()}-${String(id).padStart(6, '0')}`,
            categorie: sc.categorie,
            sousCategorie: code,
            description: DESCRIPTIONS[code],
            danger,
            criticite,
            statut: 'NOUVEAU',
            // Décalage de quelques mètres autour du lieu de référence (1 unité = 10 m)
            x: Number((lieu.x + (alea() - 0.5) * 4).toFixed(1)),
            y: Number((lieu.y + (alea() - 0.5) * 4).toFixed(1)),
            adresse: lieu.adresse,
            quartier: lieu.q,
            photo: null,
            photoApres: null,
            // Code de suivi d'un signalement de démonstration : DEMO0001, DEMO0002… (RG-ANO-02)
            codeSuivi: `DEMO${String(id).padStart(4, '0')}`,
            agentId: null,
            nbSoutiens: Math.floor(alea() * 5),
            doublonDe: null,
            reouvert: false,
            creeLe: date(0),
            resoluLe: null,
            echeance: calculerEcheance(date(0), criticite),
            // parId null = le citoyen, qui n'a pas de compte
            historique: [{ date: date(0), statut: 'NOUVEAU', motif: null, parId: null, surPlace: false }],
            commentaires: [],
        };
        const changer = (statut, fraction, parId, motif = null) => {
            s.statut = statut;
            s.historique.push({ date: date(fraction), statut, motif, parId, surPlace: false });
        };

        if (statutFinal === 'ANNULE') changer('ANNULE', 0.3, null);
        if (statutFinal === 'REJETE') {
            changer('REJETE', 0.2, responsable.id, 'L\'emplacement signalé est situé sur un terrain privé : la Ville ne peut pas intervenir.');
        }
        if (statutFinal === 'DOUBLON') {
            s.doublonDe = id - 1;
            changer('DOUBLON', 0.4, agent.id, `Déjà signalé sous la référence VCR-${new Date(debut).getFullYear()}-${String(id - 1).padStart(6, '0')}.`);
        }
        if (['PRIS_EN_CHARGE', 'EN_COURS', 'RESOLU'].includes(statutFinal)) {
            s.agentId = agent.id;
            changer('PRIS_EN_CHARGE', 0.15, agent.id);
        }
        if (['EN_COURS', 'RESOLU'].includes(statutFinal)) {
            changer('EN_COURS', 0.35, agent.id);
            s.commentaires.push({ id: ++commentaireId, date: date(0.36), auteurId: agent.id, texte: 'Intervention planifiée, une équipe passe dans la semaine.', interne: false });
            s.commentaires.push({ id: ++commentaireId, date: date(0.37), auteurId: agent.id, texte: 'Prévoir la nacelle, accès difficile.', interne: true });
        }
        if (statutFinal === 'RESOLU') {
            changer('RESOLU', 0.6, agent.id);
            s.resoluLe = date(0.6);
        }
        return s;
    });

    return {
        utilisateurs,
        signalements,
    };
}
