// API Vice City RepORT — API REST fournie aux étudiants pour le projet 31 (front-end).
// Node.js ≥ 22.13, aucune dépendance. Documentation : ../README.md
import './config.js'; // en premier : lit config.env avant que les autres modules lisent la configuration
import { randomInt, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { signerJeton, verifierJeton, verifierMotDePasse } from './auth.js';
import { charger, enregistrerPhotoEnBase, FICHIER_BASE, lirePhotoEnBase, sauvegarder } from './db.js';
import { genererPlanSvg } from './plan.js';
import {
    calculerCriticite, calculerEcheance, CATEGORIES, CRITICITES, distanceMetres, estEnSaison, libelleSaison, moisJour, PLAN,
    QUARTIERS, quartierDe, REGLES, SERVICES, STATUTS, STATUTS_OUVERTS, STATUTS_PUBLICS, TRANSITIONS_AGENT, trouverCategorie,
    trouverSousCategorie,
} from './referentiel.js';

const PORT = Number(process.env.PORT || 3000);
const LATENCE_MS = Number(process.env.LATENCE_MS ?? 300);
const JWT_SECRET = process.env.JWT_SECRET ?? 'vice-city-report-secret-de-developpement-a-ne-pas-utiliser-en-production';
const DUREE_JETON = 8 * 3600;
const TAILLE_MAX_CORPS = 4 * 1024 * 1024;

const db = charger({ reinitialiser: process.env.REINITIALISER === '1' });

// Date de référence pour la saisonnalité, simulable avec DATE_SIMULEE=AAAA-MM-JJ dans config.env
const dateReference = () => (process.env.DATE_SIMULEE ? new Date(`${process.env.DATE_SIMULEE}T12:00:00`) : new Date());
const maintenant = () => new Date().toISOString();
const TYPES_PHOTO = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

class ErreurApi extends Error {
    constructor(statut, code, message, details = undefined) {
        super(message);
        Object.assign(this, { statut, code, details });
    }
}
const erreurValidation = (details) => new ErreurApi(422, 'VALIDATION', 'Certains champs sont invalides.', details);
const introuvable = () => new ErreurApi(404, 'INTROUVABLE', 'Signalement introuvable.');

// ---------------------------------------------------------------------------------------------------------------------
// Routage
// ---------------------------------------------------------------------------------------------------------------------

const routes = [];
function route(methode, motif, gestionnaire) {
    const cles = [];
    const regex = new RegExp(`^${motif.replace(/:(\w+)/g, (_, cle) => { cles.push(cle); return '([^/]+)'; })}/?$`);
    routes.push({ methode, regex, cles, gestionnaire });
}

function lireCorps(req) {
    return new Promise((resoudre, rejeter) => {
        const morceaux = [];
        let taille = 0;
        req.on('data', (morceau) => {
            taille += morceau.length;
            if (taille > TAILLE_MAX_CORPS) {
                rejeter(new ErreurApi(413, 'CORPS_TROP_VOLUMINEUX', 'La requête dépasse 4 Mo.'));
                req.destroy();
            } else {
                morceaux.push(morceau);
            }
        });
        req.on('end', () => resoudre(Buffer.concat(morceaux).toString('utf8')));
        req.on('error', rejeter);
    });
}

function envoyer(res, statut, donnees) {
    if (statut === 204) return res.writeHead(204).end();
    res.writeHead(statut, { 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(donnees));
}

const serveur = createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    if (req.method === 'OPTIONS') return envoyer(res, 204);

    const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);
    const debut = Date.now();
    try {
        const candidates = routes.filter((r) => r.regex.test(url.pathname));
        if (candidates.length === 0) throw new ErreurApi(404, 'ROUTE_INCONNUE', `Aucune route ne correspond à ${url.pathname}.`);
        const trouvee = candidates.find((r) => r.methode === req.method);
        if (!trouvee) throw new ErreurApi(405, 'METHODE_NON_AUTORISEE', `Méthode ${req.method} non autorisée sur ${url.pathname}.`);

        let corps = {};
        if (['POST', 'PATCH'].includes(req.method)) {
            const brut = await lireCorps(req);
            if (brut.trim() !== '') {
                try {
                    corps = JSON.parse(brut);
                } catch {
                    throw new ErreurApi(400, 'JSON_INVALIDE', 'Le corps de la requête n\'est pas un JSON valide.');
                }
                if (corps === null || typeof corps !== 'object' || Array.isArray(corps)) {
                    throw new ErreurApi(400, 'JSON_INVALIDE', 'Le corps de la requête doit être un objet JSON.');
                }
            }
        }

        const ctx = {
            req, res, url, corps,
            base: url.origin,
            query: url.searchParams,
            params: Object.fromEntries(trouvee.cles.map((cle, i) => [cle, decodeURIComponent(url.pathname.match(trouvee.regex)[i + 1])])),
            utilisateur: authentifier(req),
        };

        // Latence simulée : rend visibles les états de chargement côté front
        if (LATENCE_MS > 0 && !url.pathname.startsWith('/api/photos/') && url.pathname !== '/api/plan.svg') await new Promise((r) => setTimeout(r, LATENCE_MS));

        const resultat = await trouvee.gestionnaire(ctx);
        if (resultat !== undefined) envoyer(res, resultat.statut ?? 200, resultat.donnees);
    } catch (e) {
        if (e instanceof ErreurApi) {
            envoyer(res, e.statut, { erreur: e.code, message: e.message, ...(e.details ? { details: e.details } : {}) });
        } else {
            console.error(e);
            envoyer(res, 500, { erreur: 'ERREUR_SERVEUR', message: 'Erreur interne du serveur.' });
        }
    } finally {
        console.log(`${new Date().toLocaleTimeString('fr-FR')} ${req.method} ${url.pathname}${url.search} → ${res.statusCode} (${Date.now() - debut} ms)`);
    }
});

// ---------------------------------------------------------------------------------------------------------------------
// Authentification (agents et responsable uniquement : le citoyen n'a pas de compte)
// ---------------------------------------------------------------------------------------------------------------------

function authentifier(req) {
    const entete = req.headers.authorization;
    if (!entete) return null;
    const [schema, jeton] = entete.split(' ');
    const charge = schema === 'Bearer' && jeton ? verifierJeton(jeton, JWT_SECRET) : null;
    const utilisateur = charge && db.utilisateurs.find((u) => u.id === charge.sub);
    if (!utilisateur) throw new ErreurApi(401, 'JETON_INVALIDE', 'Jeton absent, invalide ou expiré : reconnectez-vous.');
    return utilisateur;
}

function exigerConnexion(ctx) {
    if (!ctx.utilisateur) throw new ErreurApi(401, 'NON_CONNECTE', 'Vous devez être connecté.');
    return ctx.utilisateur;
}

function exigerResponsable(ctx) {
    const u = exigerConnexion(ctx);
    if (u.role !== 'RESPONSABLE') throw new ErreurApi(403, 'ACCES_INTERDIT', 'Action réservée au responsable.');
    return u;
}

const serviceDe = (s) => trouverCategorie(s.categorie).service;
// Un agent ne voit que les signalements de son service, le responsable voit tout (RG-VIS-03)
const estDuPerimetre = (u, s) => u.role === 'RESPONSABLE' || u.service === serviceDe(s);
// Sans connexion : uniquement les statuts publics (RG-VIS-01)
const peutVoir = (u, s) => (u ? estDuPerimetre(u, s) : STATUTS_PUBLICS.includes(s.statut));

function chargerSignalement(ctx) {
    const s = db.signalements.find((x) => String(x.id) === ctx.params.id);
    if (!s || !peutVoir(ctx.utilisateur, s)) throw introuvable();
    return s;
}

function chargerParCode(ctx) {
    const code = ctx.params.code.trim().toUpperCase();
    const s = db.signalements.find((x) => x.codeSuivi === code);
    if (!s) throw new ErreurApi(404, 'CODE_INCONNU', 'Aucun signalement ne correspond à ce code de suivi.');
    return s;
}

// ---------------------------------------------------------------------------------------------------------------------
// Ce que renvoie l'API pour un signalement
// ---------------------------------------------------------------------------------------------------------------------

const nomDe = (id) => {
    const u = db.utilisateurs.find((x) => x.id === id);
    return u ? `${u.prenom} ${u.nom}` : null;
};
const roleDe = (id) => db.utilisateurs.find((x) => x.id === id)?.role ?? 'CITOYEN';
const enRetard = (s) => STATUTS_OUVERTS.includes(s.statut) && s.echeance < maintenant();

/** Un signalement tel que le voit le front. `detail` ajoute l'historique et les commentaires. */
function vue(ctx, s, { detail = false } = {}) {
    const agentConnecte = Boolean(ctx.utilisateur);
    const v = {
        id: s.id,
        reference: s.reference,
        categorie: s.categorie,
        sousCategorie: s.sousCategorie,
        description: s.description,
        danger: s.danger,
        criticite: s.criticite,
        statut: s.statut,
        x: s.x,
        y: s.y,
        quartier: s.quartier,
        adresse: s.adresse,
        photoUrl: s.photo ? `${ctx.base}/api/photos/${s.photo}` : null,
        photoApresUrl: s.photoApres ? `${ctx.base}/api/photos/${s.photoApres}` : null,
        nbSoutiens: s.nbSoutiens,
        creeLe: s.creeLe,
        echeance: s.echeance,
        enRetard: enRetard(s),
        resoluLe: s.resoluLe,
        reouvert: s.reouvert,
        doublonDe: s.doublonDe,
    };
    // Le nom de l'agent n'est jamais montré au citoyen (RG-VIS-02)
    if (agentConnecte) v.agent = s.agentId ? { id: s.agentId, nom: nomDe(s.agentId) } : null;
    if (detail) {
        v.historique = s.historique.map((h) => ({
            date: h.date, statut: h.statut, motif: h.motif, par: roleDe(h.parId), surPlace: h.surPlace,
            ...(agentConnecte && h.parId ? { parNom: nomDe(h.parId) } : {}),
        }));
        v.commentaires = s.commentaires
            .filter((c) => agentConnecte || !c.interne)
            .map((c) => ({
                id: c.id, date: c.date, texte: c.texte, interne: c.interne, par: roleDe(c.auteurId),
                ...(agentConnecte && c.auteurId ? { parNom: nomDe(c.auteurId) } : {}),
            }));
    }
    return v;
}

// ---------------------------------------------------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------------------------------------------------

const texte = (v) => (typeof v === 'string' ? v.trim() : '');
const longueurOk = (t, min, max) => t.length >= min && t.length <= max;

const SIGNATURES_IMAGE = {
    'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
    'image/png': (b) => b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])),
    'image/webp': (b) => b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP',
};

/** Photo en data URL base64 → nom du fichier enregistré, ou null avec l'erreur dans `details.photo`. */
function enregistrerPhoto(valeur, details) {
    const correspondance = typeof valeur === 'string' && valeur.match(/^data:([\w/+-]+);base64,([A-Za-z0-9+/=\s]+)$/);
    if (!correspondance) {
        details.photo = 'La photo doit être une data URL en base64 (data:image/jpeg;base64,...).';
        return null;
    }
    const [, type, base64] = correspondance;
    const octets = Buffer.from(base64, 'base64');
    if (!REGLES.photoTypes.includes(type)) details.photo = 'Formats acceptés : JPEG, PNG, WebP.';
    else if (octets.length > REGLES.photoMaxOctets) details.photo = 'La photo ne doit pas dépasser 2 Mo.';
    else if (!SIGNATURES_IMAGE[type](octets)) details.photo = 'Le contenu du fichier ne correspond pas au format annoncé.';
    if (details.photo) return null;
    const extension = Object.keys(TYPES_PHOTO).find((e) => TYPES_PHOTO[e] === type);
    const nom = `${randomUUID()}.${extension}`;
    enregistrerPhotoEnBase(nom, type, octets);
    return nom;
}

function lireListe(query, nom, valeursAutorisees) {
    const brut = query.get(nom);
    if (!brut) return null;
    const valeurs = brut.split(',').map((v) => v.trim()).filter(Boolean);
    const inconnues = valeurs.filter((v) => !valeursAutorisees.includes(v));
    if (inconnues.length) throw new ErreurApi(400, 'PARAMETRE_INVALIDE', `Valeur(s) inconnue(s) pour « ${nom} » : ${inconnues.join(', ')}.`);
    return valeurs;
}

function lireEntier(query, nom, { min, max, defaut }) {
    if (!query.has(nom)) return defaut;
    const n = Number(query.get(nom));
    if (!Number.isInteger(n) || n < min || n > max) {
        throw new ErreurApi(400, 'PARAMETRE_INVALIDE', `« ${nom} » doit être un entier entre ${min} et ${max}.`);
    }
    return n;
}

const estNombre = (v) => typeof v === 'number' && Number.isFinite(v);

function enregistrer(s, statut, parId, motif = null, surPlace = false) {
    s.statut = statut;
    s.historique.push({ date: maintenant(), statut, motif, parId, surPlace });
}

// Code de suivi remis au citoyen (RG-ANO-02) : 8 caractères, sans 0/O ni 1/I/L pour éviter les confusions
const ALPHABET_CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function nouveauCodeSuivi() {
    let code;
    do {
        code = Array.from({ length: 8 }, () => ALPHABET_CODE[randomInt(ALPHABET_CODE.length)]).join('');
    } while (db.signalements.some((s) => s.codeSuivi === code));
    return code;
}

// ---------------------------------------------------------------------------------------------------------------------
// Routes : informations, référentiel, plan, photos
// ---------------------------------------------------------------------------------------------------------------------

route('GET', '/', () => ({ donnees: { message: 'API Vice City RepORT : voir /api' } }));

route('GET', '/api', () => ({
    donnees: { nom: 'API Vice City RepORT', documentation: 'README.md', dateReference: dateReference().toISOString().slice(0, 10) },
}));

route('GET', '/api/referentiel', (ctx) => {
    const date = dateReference();
    return {
        donnees: {
            dateReference: `${date.getFullYear()}-${moisJour(date)}`,
            categories: CATEGORIES.map((c) => ({
                code: c.code,
                libelle: c.libelle,
                service: c.service,
                sousCategories: c.sousCategories.map((sc) => ({
                    code: sc.code,
                    libelle: sc.libelle,
                    criticite: sc.criticite,
                    photoObligatoire: Boolean(sc.photoObligatoire),
                    // L'API dit si la sous-catégorie est signalable aujourd'hui (RG-SAI-01 à 03)
                    enSaison: estEnSaison(sc.saison, date),
                    saison: sc.saison ? libelleSaison(sc.saison) : null,
                })),
            })),
            criticites: CRITICITES.map(({ code, libelle, delaiHeures }) => ({ code, libelle, delaiHeures })),
            statuts: STATUTS,
            quartiers: QUARTIERS.map(({ code, libelle }) => ({ code, libelle })),
            services: SERVICES,
            plan: { largeur: PLAN.largeur, hauteur: PLAN.hauteur, metresParUnite: PLAN.metresParUnite, image: `${ctx.base}${PLAN.image}` },
            regles: REGLES,
        },
    };
});

const PLAN_SVG = genererPlanSvg();
route('GET', '/api/plan.svg', ({ res }) => {
    res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' }).end(PLAN_SVG);
});

route('GET', '/api/photos/:fichier', ({ params, res }) => {
    const photo = /^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(params.fichier) && lirePhotoEnBase(params.fichier);
    if (!photo) throw new ErreurApi(404, 'PHOTO_INTROUVABLE', 'Photo introuvable.');
    res.writeHead(200, { 'Content-Type': photo.type, 'Cache-Control': 'public, max-age=86400' }).end(Buffer.from(photo.contenu));
});

// ---------------------------------------------------------------------------------------------------------------------
// Routes : signalements (lecture)
// ---------------------------------------------------------------------------------------------------------------------

const RANG_CRITICITE = Object.fromEntries(CRITICITES.map((c) => [c.code, c.rang]));
const TRIS = {
    recent: (a, b) => b.creeLe.localeCompare(a.creeLe),
    echeance: (a, b) => a.echeance.localeCompare(b.echeance),
    criticite: (a, b) => RANG_CRITICITE[b.criticite] - RANG_CRITICITE[a.criticite] || a.echeance.localeCompare(b.echeance),
    soutiens: (a, b) => b.nbSoutiens - a.nbSoutiens || b.creeLe.localeCompare(a.creeLe),
};

route('GET', '/api/signalements', (ctx) => {
    const { query } = ctx;
    const u = ctx.utilisateur;
    const statuts = lireListe(query, 'statut', STATUTS.map((s) => s.code));
    const categories = lireListe(query, 'categorie', CATEGORIES.map((c) => c.code));
    const criticites = lireListe(query, 'criticite', CRITICITES.map((c) => c.code));
    const quartiers = lireListe(query, 'quartier', QUARTIERS.map((q) => q.code));
    const recherche = texte(query.get('q')).toLowerCase();
    const tri = query.get('tri') ?? 'recent';
    if (!TRIS[tri]) throw new ErreurApi(400, 'PARAMETRE_INVALIDE', `« tri » doit valoir : ${Object.keys(TRIS).join(', ')}.`);
    const page = lireEntier(query, 'page', { min: 1, max: 100000, defaut: 1 });
    const parPage = lireEntier(query, 'parPage', { min: 1, max: REGLES.parPageMax, defaut: REGLES.parPageDefaut });
    const mesSignalements = query.get('agent') === 'moi';
    const seulementEnRetard = query.get('enRetard') === 'true';
    if (mesSignalements || seulementEnRetard) exigerConnexion(ctx);

    const resultats = db.signalements.filter((s) => peutVoir(u, s)
        && (!statuts || statuts.includes(s.statut))
        && (!categories || categories.includes(s.categorie))
        && (!criticites || criticites.includes(s.criticite))
        && (!quartiers || quartiers.includes(s.quartier))
        && (!mesSignalements || s.agentId === u.id)
        && (!seulementEnRetard || enRetard(s))
        && (!recherche || [s.reference, s.description, s.adresse ?? ''].some((champ) => champ.toLowerCase().includes(recherche))))
        .sort(TRIS[tri]);

    return {
        donnees: {
            donnees: resultats.slice((page - 1) * parPage, page * parPage).map((s) => vue(ctx, s)),
            pagination: { page, parPage, total: resultats.length, pages: Math.ceil(resultats.length / parPage) },
        },
    };
});

// Signalements ouverts de la même sous-catégorie à moins de 50 m : à proposer avant de créer un doublon (RG-SIG-09)
route('GET', '/api/signalements/proximite', (ctx) => {
    const x = Number(ctx.query.get('x'));
    const y = Number(ctx.query.get('y'));
    const sousCategorie = ctx.query.get('sousCategorie');
    if (!ctx.query.has('x') || !ctx.query.has('y') || Number.isNaN(x) || Number.isNaN(y)) {
        throw new ErreurApi(400, 'PARAMETRE_INVALIDE', '« x » et « y » sont obligatoires et numériques.');
    }
    if (!trouverSousCategorie(sousCategorie)) throw new ErreurApi(400, 'PARAMETRE_INVALIDE', '« sousCategorie » est obligatoire et doit exister.');
    const proches = db.signalements
        .filter((s) => STATUTS_OUVERTS.includes(s.statut) && s.sousCategorie === sousCategorie)
        .map((s) => ({ s, distance: Math.round(distanceMetres(x, y, s.x, s.y)) }))
        .filter(({ distance }) => distance <= REGLES.rayonDoublonsMetres)
        .sort((a, b) => a.distance - b.distance)
        .map(({ s, distance }) => ({ ...vue(ctx, s), distanceMetres: distance }));
    return { donnees: proches };
});

route('GET', '/api/signalements/:id', (ctx) => ({ donnees: vue(ctx, chargerSignalement(ctx), { detail: true }) }));

// ---------------------------------------------------------------------------------------------------------------------
// Routes : le citoyen, sans compte
// ---------------------------------------------------------------------------------------------------------------------

route('POST', '/api/signalements', (ctx) => {
    if (ctx.utilisateur) throw new ErreurApi(403, 'ACCES_INTERDIT', 'Les signalements sont créés par les citoyens, sans connexion.');
    const { corps } = ctx;
    const details = {};

    const categorie = trouverCategorie(corps.categorie);
    const sousCategorie = trouverSousCategorie(corps.sousCategorie);
    if (!categorie) details.categorie = 'Catégorie inconnue.';
    if (!sousCategorie) details.sousCategorie = 'Sous-catégorie inconnue.';
    else if (categorie && sousCategorie.categorie !== categorie.code) details.sousCategorie = 'Cette sous-catégorie n\'appartient pas à la catégorie choisie.';
    else if (!estEnSaison(sousCategorie.saison, dateReference())) details.sousCategorie = `Hors saison : signalable ${libelleSaison(sousCategorie.saison).toLowerCase()}.`;

    const description = texte(corps.description);
    if (!longueurOk(description, REGLES.descriptionMin, REGLES.descriptionMax)) {
        details.description = `La description doit faire entre ${REGLES.descriptionMin} et ${REGLES.descriptionMax} caractères.`;
    }
    const quartier = estNombre(corps.x) && estNombre(corps.y) ? quartierDe(corps.x, corps.y) : undefined;
    if (!estNombre(corps.x) || !estNombre(corps.y)) details.position = 'Les coordonnées x et y sont obligatoires (nombres).';
    else if (!quartier) details.position = 'Le point doit se trouver dans un quartier de Vice City (pas en mer).';
    const adresse = texte(corps.adresse);
    if (adresse.length > REGLES.adresseMax) details.adresse = `L'adresse ne doit pas dépasser ${REGLES.adresseMax} caractères.`;
    if (sousCategorie?.photoObligatoire && !corps.photo) details.photo = 'Une photo est obligatoire pour ce type de signalement.';
    if (Object.keys(details).length) throw erreurValidation(details);

    const photo = corps.photo ? enregistrerPhoto(corps.photo, details) : null;
    if (details.photo) throw erreurValidation(details);

    const id = Math.max(0, ...db.signalements.map((x) => x.id)) + 1;
    const creeLe = maintenant();
    const criticite = calculerCriticite(sousCategorie, corps.danger === true);
    const s = {
        id,
        reference: `VCR-${new Date().getFullYear()}-${String(id).padStart(6, '0')}`,
        codeSuivi: nouveauCodeSuivi(),
        categorie: categorie.code,
        sousCategorie: sousCategorie.code,
        description,
        danger: corps.danger === true,
        criticite,
        statut: 'NOUVEAU',
        x: Math.round(corps.x * 10) / 10,
        y: Math.round(corps.y * 10) / 10,
        quartier: quartier.code,
        adresse: adresse || null,
        photo,
        photoApres: null,
        agentId: null,
        nbSoutiens: 0,
        doublonDe: null,
        reouvert: false,
        creeLe,
        echeance: calculerEcheance(creeLe, criticite),
        resoluLe: null,
        historique: [{ date: creeLe, statut: 'NOUVEAU', motif: null, parId: null, surPlace: false }],
        commentaires: [],
    };
    db.signalements.push(s);
    sauvegarder(db);
    // Le code de suivi n'est renvoyé qu'ici : le front doit l'afficher et le garder (RG-ANO-02)
    return { statut: 201, donnees: { ...vue(ctx, s, { detail: true }), codeSuivi: s.codeSuivi } };
});

// Soutien anonyme : l'API ne peut pas voir un double soutien, c'est au front de l'empêcher (RG-ANO-05)
route('POST', '/api/signalements/:id/soutiens', (ctx) => {
    const s = chargerSignalement(ctx);
    if (!STATUTS_OUVERTS.includes(s.statut)) throw new ErreurApi(409, 'SIGNALEMENT_CLOS', 'Ce signalement n\'est plus ouvert.');
    s.nbSoutiens += 1;
    sauvegarder(db);
    return { statut: 201, donnees: { nbSoutiens: s.nbSoutiens } };
});

// Suivi par le code remis à la création (RG-ANO-03)
route('GET', '/api/suivi/:code', (ctx) => ({ donnees: vue(ctx, chargerParCode(ctx), { detail: true }) }));

// Plusieurs codes en une seule requête, pour la page « Mes signalements » (RG-ANO-04)
route('GET', '/api/suivi', (ctx) => {
    const codes = texte(ctx.query.get('codes')).toUpperCase().split(',').map((c) => c.trim()).filter(Boolean);
    if (codes.length === 0 || codes.length > 100) throw new ErreurApi(400, 'PARAMETRE_INVALIDE', '« codes » : entre 1 et 100 codes séparés par des virgules.');
    return { donnees: db.signalements.filter((s) => codes.includes(s.codeSuivi)).map((s) => ({ ...vue(ctx, s), codeSuivi: s.codeSuivi })) };
});

route('POST', '/api/suivi/:code/annulation', (ctx) => {
    const s = chargerParCode(ctx);
    if (s.statut !== 'NOUVEAU') throw new ErreurApi(409, 'ACTION_IMPOSSIBLE', 'Seul un signalement au statut « Nouveau » peut être annulé.');
    enregistrer(s, 'ANNULE', null);
    sauvegarder(db);
    return { donnees: vue(ctx, s, { detail: true }) };
});

route('POST', '/api/suivi/:code/reouverture', (ctx) => {
    const s = chargerParCode(ctx);
    if (s.statut !== 'RESOLU') throw new ErreurApi(409, 'ACTION_IMPOSSIBLE', 'Seul un signalement résolu peut être rouvert.');
    if (s.reouvert) throw new ErreurApi(409, 'ACTION_IMPOSSIBLE', 'Ce signalement a déjà été rouvert une fois.');
    if (Date.now() - Date.parse(s.resoluLe) > REGLES.delaiReouvertureJours * 86400_000) {
        throw new ErreurApi(409, 'ACTION_IMPOSSIBLE', `La réouverture n'est possible que dans les ${REGLES.delaiReouvertureJours} jours qui suivent la résolution.`);
    }
    const motif = texte(ctx.corps.motif);
    if (!longueurOk(motif, REGLES.motifMin, REGLES.motifMax)) throw erreurValidation({ motif: `Le motif doit faire entre ${REGLES.motifMin} et ${REGLES.motifMax} caractères.` });
    s.reouvert = true;
    s.resoluLe = null;
    s.echeance = calculerEcheance(maintenant(), s.criticite);
    enregistrer(s, 'PRIS_EN_CHARGE', null, motif);
    sauvegarder(db);
    return { donnees: vue(ctx, s, { detail: true }) };
});

function commenter(ctx, s, auteurId, interne) {
    const contenu = texte(ctx.corps.texte);
    if (!longueurOk(contenu, REGLES.commentaireMin, REGLES.commentaireMax)) {
        throw erreurValidation({ texte: `Le commentaire doit faire entre ${REGLES.commentaireMin} et ${REGLES.commentaireMax} caractères.` });
    }
    const id = Math.max(0, ...db.signalements.flatMap((x) => x.commentaires.map((c) => c.id))) + 1;
    s.commentaires.push({ id, date: maintenant(), auteurId, texte: contenu, interne });
    sauvegarder(db);
    return { statut: 201, donnees: vue(ctx, s, { detail: true }) };
}

route('POST', '/api/suivi/:code/commentaires', (ctx) => commenter(ctx, chargerParCode(ctx), null, false));

// ---------------------------------------------------------------------------------------------------------------------
// Routes : agents et responsable (back-office et app mobile), avec un jeton JWT
// ---------------------------------------------------------------------------------------------------------------------

route('POST', '/api/connexion', ({ corps }) => {
    const email = texte(corps.email).toLowerCase();
    const u = db.utilisateurs.find((x) => x.email === email);
    if (!u || typeof corps.motDePasse !== 'string' || !verifierMotDePasse(corps.motDePasse, u.motDePasseHash)) {
        throw new ErreurApi(401, 'IDENTIFIANTS_INVALIDES', 'E-mail ou mot de passe incorrect.');
    }
    return {
        donnees: {
            jeton: signerJeton({ sub: u.id, role: u.role }, JWT_SECRET, DUREE_JETON),
            utilisateur: { id: u.id, prenom: u.prenom, nom: u.nom, role: u.role, service: u.service },
        },
    };
});

route('PATCH', '/api/signalements/:id/statut', (ctx) => {
    const u = exigerConnexion(ctx);
    const s = chargerSignalement(ctx);
    const { statut } = ctx.corps;
    const autorises = TRANSITIONS_AGENT[s.statut];
    if (!autorises.includes(statut)) {
        throw new ErreurApi(409, 'TRANSITION_INTERDITE', `Passage de « ${s.statut} » à « ${statut} » interdit.`, { statutsAutorises: autorises });
    }
    if (u.role === 'AGENT' && s.agentId && s.agentId !== u.id) throw new ErreurApi(403, 'NON_AFFECTE', 'Ce signalement est affecté à un autre agent.');

    const details = {};
    const motif = texte(ctx.corps.motif) || null;
    if (statut === 'REJETE' && !longueurOk(motif ?? '', REGLES.motifMin, REGLES.motifMax)) {
        details.motif = `Le motif est obligatoire : entre ${REGLES.motifMin} et ${REGLES.motifMax} caractères.`;
    } else if (motif && motif.length > REGLES.motifMax) {
        details.motif = `Le motif ne doit pas dépasser ${REGLES.motifMax} caractères.`;
    }
    let original;
    if (statut === 'DOUBLON') {
        original = db.signalements.find((x) => x.id === ctx.corps.doublonDe);
        if (!original || original.id === s.id || original.categorie !== s.categorie || ['ANNULE', 'REJETE', 'DOUBLON'].includes(original.statut)) {
            details.doublonDe = 'Indiquez l\'id d\'un autre signalement de la même catégorie, ni annulé, ni rejeté, ni doublon.';
        }
    }
    // App mobile : la position de l'agent prouve qu'il est sur place (RG-MOB-01, RG-MOB-02)
    const { position } = ctx.corps;
    if (position !== undefined && !(position && estNombre(position.x) && estNombre(position.y))) {
        details.position = 'La position doit être un objet { "x": nombre, "y": nombre }.';
    }
    if (ctx.corps.photo && statut !== 'RESOLU') details.photo = 'Une photo ne peut être jointe qu\'à la résolution.';
    if (Object.keys(details).length) throw erreurValidation(details);
    if (position) {
        const distance = Math.round(distanceMetres(position.x, position.y, s.x, s.y));
        if (distance > REGLES.rayonSurPlaceMetres) {
            throw new ErreurApi(422, 'PAS_SUR_PLACE', `Vous êtes à ${distance} m du signalement : rapprochez-vous à moins de ${REGLES.rayonSurPlaceMetres} m.`, { distanceMetres: distance });
        }
    }
    // Photo « après intervention » (RG-MOB-03)
    const photoApres = ctx.corps.photo ? enregistrerPhoto(ctx.corps.photo, details) : null;
    if (details.photo) throw erreurValidation(details);

    if (statut === 'PRIS_EN_CHARGE' && !s.agentId) s.agentId = u.id;
    if (statut === 'DOUBLON') s.doublonDe = original.id;
    if (statut === 'RESOLU') s.resoluLe = maintenant();
    if (photoApres) s.photoApres = photoApres;
    enregistrer(s, statut, u.id, motif ?? (original ? `Doublon de ${original.reference}.` : null), Boolean(position));
    sauvegarder(db);
    return { donnees: vue(ctx, s, { detail: true }) };
});

route('POST', '/api/signalements/:id/commentaires', (ctx) => {
    const u = exigerConnexion(ctx);
    return commenter(ctx, chargerSignalement(ctx), u.id, ctx.corps.interne === true);
});

route('GET', '/api/agents', (ctx) => {
    exigerResponsable(ctx);
    return {
        donnees: db.utilisateurs.filter((u) => u.role === 'AGENT').map((u) => ({
            id: u.id, prenom: u.prenom, nom: u.nom, service: u.service,
            nbOuverts: db.signalements.filter((s) => s.agentId === u.id && STATUTS_OUVERTS.includes(s.statut)).length,
        })),
    };
});

route('PATCH', '/api/signalements/:id/affectation', (ctx) => {
    const u = exigerResponsable(ctx);
    const s = chargerSignalement(ctx);
    if (!STATUTS_OUVERTS.includes(s.statut)) throw new ErreurApi(409, 'SIGNALEMENT_CLOS', 'Seul un signalement ouvert peut être affecté.');
    const agent = db.utilisateurs.find((x) => x.id === ctx.corps.agentId && x.role === 'AGENT');
    if (!agent || agent.service !== serviceDe(s)) throw erreurValidation({ agentId: 'Choisissez un agent du service concerné.' });
    s.agentId = agent.id;
    if (s.statut === 'NOUVEAU') enregistrer(s, 'PRIS_EN_CHARGE', u.id, `Affecté à ${agent.prenom} ${agent.nom}.`);
    sauvegarder(db);
    return { donnees: vue(ctx, s, { detail: true }) };
});

route('GET', '/api/statistiques', (ctx) => {
    const u = exigerConnexion(ctx);
    const perimetre = db.signalements.filter((s) => estDuPerimetre(u, s));
    const compter = (cle, valeurs) => Object.fromEntries(valeurs.map((v) => [v, perimetre.filter((s) => s[cle] === v).length]));
    const ilYa7j = new Date(Date.now() - 7 * 86400_000).toISOString();
    const resolus = perimetre.filter((s) => s.statut === 'RESOLU' && s.resoluLe);
    const delaiMoyen = resolus.length
        ? resolus.reduce((total, s) => total + Date.parse(s.resoluLe) - Date.parse(s.creeLe), 0) / resolus.length / 3600_000
        : null;
    return {
        donnees: {
            ouverts: perimetre.filter((s) => STATUTS_OUVERTS.includes(s.statut)).length,
            enRetard: perimetre.filter(enRetard).length,
            resolusSur7Jours: resolus.filter((s) => s.resoluLe > ilYa7j).length,
            delaiMoyenResolutionHeures: delaiMoyen === null ? null : Math.round(delaiMoyen),
            parStatut: compter('statut', STATUTS.map((s) => s.code)),
            parCategorie: compter('categorie', CATEGORIES.map((c) => c.code)),
            parQuartier: compter('quartier', QUARTIERS.map((q) => q.code)),
        },
    };
});

// ---------------------------------------------------------------------------------------------------------------------

serveur.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
        console.error(`Le port ${PORT} est déjà utilisé (l'API est peut-être déjà lancée). Changez PORT dans config.env, puis relancez.`);
    } else {
        console.error(e);
    }
    process.exit(1);
});

serveur.listen(PORT, () => {
    console.log(`API Vice City RepORT prête sur http://localhost:${PORT}/api`);
    console.log(`Latence simulée : ${LATENCE_MS} ms · date de référence : ${dateReference().toISOString().slice(0, 10)} · base : ${FICHIER_BASE}`);
    console.log('Pour arrêter l\'API : Ctrl+C (ou fermez cette fenêtre).');
});
