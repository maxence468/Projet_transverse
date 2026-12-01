// Configuration : lit le fichier config.env à la racine de l'API (lignes CLE=valeur, # pour un commentaire).
// Une variable d'environnement déjà définie l'emporte sur le fichier (utile avec Docker).
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const FICHIER_CONFIG = fileURLToPath(new URL('../config.env', import.meta.url));

if (existsSync(FICHIER_CONFIG)) {
    for (const ligne of readFileSync(FICHIER_CONFIG, 'utf8').split(/\r?\n/)) {
        const correspondance = ligne.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
        if (correspondance && process.env[correspondance[1]] === undefined) process.env[correspondance[1]] = correspondance[2];
    }
}

// node:sqlite est encore marqué « expérimental » dans Node 22 : on masque cet avertissement, sans intérêt pour vous
const emettreAvertissement = process.emitWarning;
process.emitWarning = (avertissement, ...suite) => {
    if (String(avertissement).includes('SQLite')) return;
    emettreAvertissement.call(process, avertissement, ...suite);
};
