// Persistance dans une base SQLite (data/vice-city.db), avec le module node:sqlite intégré à Node.js 22 : aucune dépendance.
// Les données sont gardées en mémoire et la base est réécrite à chaque modification (quelques centaines de lignes au plus).
// Pour réinitialiser : arrêter l'API, supprimer data/vice-city.db, relancer. La base est recréée avec le jeu de démonstration.
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { genererDonneesInitiales } from './seed.js';

// Import dynamique : il s'exécute après config.js, qui masque l'avertissement « expérimental » de node:sqlite
const { DatabaseSync } = await import('node:sqlite');

export const DATA_DIR = process.env.DATA_DIR ?? fileURLToPath(new URL('../data', import.meta.url));
export const FICHIER_BASE = join(DATA_DIR, 'vice-city.db');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS utilisateurs (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    mot_de_passe_hash TEXT NOT NULL,
    prenom TEXT NOT NULL,
    nom TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('AGENT', 'RESPONSABLE')),
    service TEXT,
    cree_le TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS signalements (
    id INTEGER PRIMARY KEY,
    reference TEXT NOT NULL UNIQUE,
    code_suivi TEXT NOT NULL UNIQUE,
    categorie TEXT NOT NULL,
    sous_categorie TEXT NOT NULL,
    description TEXT NOT NULL,
    danger INTEGER NOT NULL,
    criticite TEXT NOT NULL,
    statut TEXT NOT NULL,
    x REAL NOT NULL,
    y REAL NOT NULL,
    quartier TEXT NOT NULL,
    adresse TEXT,
    photo TEXT,
    photo_apres TEXT,
    agent_id INTEGER REFERENCES utilisateurs (id),
    nb_soutiens INTEGER NOT NULL DEFAULT 0,
    doublon_de INTEGER REFERENCES signalements (id),
    reouvert INTEGER NOT NULL DEFAULT 0,
    cree_le TEXT NOT NULL,
    echeance TEXT NOT NULL,
    resolu_le TEXT
);
CREATE TABLE IF NOT EXISTS historique (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    signalement_id INTEGER NOT NULL REFERENCES signalements (id),
    date TEXT NOT NULL,
    statut TEXT NOT NULL,
    motif TEXT,
    par_id INTEGER REFERENCES utilisateurs (id), -- NULL : le citoyen (sans compte)
    sur_place INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS commentaires (
    id INTEGER PRIMARY KEY,
    signalement_id INTEGER NOT NULL REFERENCES signalements (id),
    date TEXT NOT NULL,
    auteur_id INTEGER REFERENCES utilisateurs (id), -- NULL : le citoyen (sans compte)
    texte TEXT NOT NULL,
    interne INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS photos (
    nom TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    contenu BLOB NOT NULL
);
`;

let base;

export function charger({ reinitialiser = false } = {}) {
    mkdirSync(DATA_DIR, { recursive: true });
    if (reinitialiser) rmSync(FICHIER_BASE, { force: true });
    const nouvelle = !existsSync(FICHIER_BASE);
    base = new DatabaseSync(FICHIER_BASE);
    // Journal classique (pas de WAL) : toute la base tient dans un seul fichier, facile à copier ou remplacer
    base.exec('PRAGMA journal_mode = DELETE; PRAGMA foreign_keys = ON;');
    base.exec(SCHEMA);
    if (nouvelle) {
        const db = genererDonneesInitiales();
        sauvegarder(db);
        return db;
    }
    return lire();
}

const bool = (v) => (v ? 1 : 0);
const ouNull = (v) => v ?? null;

function lire() {
    const utilisateurs = base.prepare('SELECT * FROM utilisateurs ORDER BY id').all().map((u) => ({
        id: u.id, email: u.email, motDePasseHash: u.mot_de_passe_hash, prenom: u.prenom, nom: u.nom,
        role: u.role, service: u.service, creeLe: u.cree_le,
    }));
    const historique = base.prepare('SELECT * FROM historique ORDER BY id').all();
    const commentaires = base.prepare('SELECT * FROM commentaires ORDER BY id').all();
    const signalements = base.prepare('SELECT * FROM signalements ORDER BY id').all().map((s) => ({
        id: s.id,
        reference: s.reference,
        codeSuivi: s.code_suivi,
        categorie: s.categorie,
        sousCategorie: s.sous_categorie,
        description: s.description,
        danger: Boolean(s.danger),
        criticite: s.criticite,
        statut: s.statut,
        x: s.x,
        y: s.y,
        quartier: s.quartier,
        adresse: s.adresse,
        photo: s.photo,
        photoApres: s.photo_apres,
        agentId: s.agent_id,
        nbSoutiens: s.nb_soutiens,
        doublonDe: s.doublon_de,
        reouvert: Boolean(s.reouvert),
        creeLe: s.cree_le,
        echeance: s.echeance,
        resoluLe: s.resolu_le,
        historique: historique.filter((h) => h.signalement_id === s.id)
            .map((h) => ({ date: h.date, statut: h.statut, motif: h.motif, parId: h.par_id, surPlace: Boolean(h.sur_place) })),
        commentaires: commentaires.filter((c) => c.signalement_id === s.id)
            .map((c) => ({ id: c.id, date: c.date, auteurId: c.auteur_id, texte: c.texte, interne: Boolean(c.interne) })),
    }));
    return { utilisateurs, signalements };
}

export function sauvegarder(db) {
    base.exec('BEGIN');
    try {
        // Contraintes vérifiées au COMMIT : un doublon peut référencer un signalement inséré après lui
        base.exec('PRAGMA defer_foreign_keys = ON');
        base.exec('DELETE FROM commentaires; DELETE FROM historique; DELETE FROM signalements; DELETE FROM utilisateurs;');
        const insUtilisateur = base.prepare('INSERT INTO utilisateurs VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        for (const u of db.utilisateurs) {
            insUtilisateur.run(u.id, u.email, u.motDePasseHash, u.prenom, u.nom, u.role, ouNull(u.service), u.creeLe);
        }
        const insSignalement = base.prepare(`INSERT INTO signalements VALUES (${Array(22).fill('?').join(', ')})`);
        const insHistorique = base.prepare('INSERT INTO historique (signalement_id, date, statut, motif, par_id, sur_place) VALUES (?, ?, ?, ?, ?, ?)');
        const insCommentaire = base.prepare('INSERT INTO commentaires VALUES (?, ?, ?, ?, ?, ?)');
        for (const s of db.signalements) {
            insSignalement.run(
                s.id, s.reference, s.codeSuivi, s.categorie, s.sousCategorie, s.description, bool(s.danger), s.criticite, s.statut,
                s.x, s.y, s.quartier, ouNull(s.adresse), ouNull(s.photo), ouNull(s.photoApres), ouNull(s.agentId), s.nbSoutiens,
                ouNull(s.doublonDe), bool(s.reouvert), s.creeLe, s.echeance, ouNull(s.resoluLe),
            );
            for (const h of s.historique) insHistorique.run(s.id, h.date, h.statut, ouNull(h.motif), ouNull(h.parId), bool(h.surPlace));
            for (const c of s.commentaires) insCommentaire.run(c.id, s.id, c.date, ouNull(c.auteurId), c.texte, bool(c.interne));
        }
        base.exec('COMMIT');
    } catch (e) {
        base.exec('ROLLBACK');
        throw e;
    }
}

// Photos stockées dans la base elle-même : un seul fichier à sauvegarder ou à remplacer
export function enregistrerPhotoEnBase(nom, type, octets) {
    base.prepare('INSERT INTO photos (nom, type, contenu) VALUES (?, ?, ?)').run(nom, type, octets);
}

export function lirePhotoEnBase(nom) {
    return base.prepare('SELECT type, contenu FROM photos WHERE nom = ?').get(nom);
}
