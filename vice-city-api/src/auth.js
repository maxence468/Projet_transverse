// JWT HS256 et hachage des mots de passe, sans dépendance externe (node:crypto).
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const b64url = (valeur) => Buffer.from(valeur).toString('base64url');

export function signerJeton(charge, secret, dureeSecondes) {
    const maintenant = Math.floor(Date.now() / 1000);
    const entete = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const corps = b64url(JSON.stringify({ ...charge, iat: maintenant, exp: maintenant + dureeSecondes }));
    const signature = createHmac('sha256', secret).update(`${entete}.${corps}`).digest('base64url');
    return `${entete}.${corps}.${signature}`;
}

/** Retourne la charge utile si le jeton est valide et non expiré, sinon null. */
export function verifierJeton(jeton, secret) {
    const morceaux = jeton.split('.');
    if (morceaux.length !== 3) return null;
    const [entete, corps, signature] = morceaux;
    const attendue = Buffer.from(createHmac('sha256', secret).update(`${entete}.${corps}`).digest('base64url'));
    const recue = Buffer.from(signature);
    if (recue.length !== attendue.length || !timingSafeEqual(recue, attendue)) return null;
    try {
        if (JSON.parse(Buffer.from(entete, 'base64url')).alg !== 'HS256') return null;
        const charge = JSON.parse(Buffer.from(corps, 'base64url'));
        if (typeof charge.exp !== 'number' || charge.exp < Math.floor(Date.now() / 1000)) return null;
        return charge;
    } catch {
        return null;
    }
}

export function hacherMotDePasse(motDePasse) {
    const sel = randomBytes(16);
    return `scrypt$${sel.toString('hex')}$${scryptSync(motDePasse, sel, 32).toString('hex')}`;
}

export function verifierMotDePasse(motDePasse, stocke) {
    const [algo, sel, empreinte] = stocke.split('$');
    if (algo !== 'scrypt') return false;
    const calculee = scryptSync(motDePasse, Buffer.from(sel, 'hex'), 32);
    return timingSafeEqual(calculee, Buffer.from(empreinte, 'hex'));
}
