# API Vice City RepORT

API REST fournie pour le **projet 31**. Elle applique les règles de gestion du cahier des charges : votre front les **anticipe** (contrôles avant envoi, boutons masqués), l'API les **garantit**.

- **Front citoyen** : aucune connexion, aucun jeton. Le citoyen reçoit un **code de suivi** quand il crée un signalement.
- **Back-office et app mobile** : connexion d'un agent, puis un **jeton JWT** à envoyer à chaque requête.

## 1. Lancer l'API

Dézippez l'archive de votre système, puis double-cliquez sur `demarrer.bat` (Windows) ou `demarrer.command` (macOS ; sous Linux : `./demarrer.command`). Node.js est inclus, rien à installer.

Une fenêtre affiche `API Vice City RepORT prête sur http://localhost:3000/api`. **Laissez-la ouverte** : la fermer arrête l'API.

- Windows : si SmartScreen s'affiche, « Informations complémentaires », puis « Exécuter quand même ».
- macOS : la première fois, clic droit sur `demarrer.command`, puis « Ouvrir ».

**Réglages** : ouvrez `config.env` avec un éditeur de texte, puis relancez l'API.

| Réglage | Défaut | Rôle |
|---|---|---|
| `PORT` | `3000` | À changer si le port est déjà pris. |
| `LATENCE_MS` | `300` | Délai ajouté à chaque réponse, pour voir vos indicateurs de chargement. `0` pour le couper. |
| `DATE_SIMULEE` | *(vide)* | Pour tester les saisons, par exemple `2027-05-15`. Vide : la date du jour. |

**Données** : tout est dans `data/vice-city.db`, sur votre ordinateur. Pour repartir des données de démonstration, arrêtez l'API et lancez `reinitialiser` (ou supprimez ce fichier).

## 2. Ce qu'il faut savoir avant de commencer

- Toutes les adresses commencent par `http://localhost:3000/api`. Les données sont en **JSON**.
- L'API renvoie des **codes** (`NOUVEAU`, `NATURE`, `DOWNTOWN`…). Les **libellés** à afficher sont dans `GET /referentiel` : chargez-le une fois au démarrage.
- Une **position** est un point `x`, `y` sur le **plan de la ville** (pas de latitude ni de longitude). Le quartier est déduit par l'API.
- Une **erreur** a toujours la même forme :

```json
{ "erreur": "VALIDATION", "message": "Certains champs sont invalides.", "details": { "description": "La description doit faire entre 20 et 1000 caractères." } }
```

`details` n'existe que pour les erreurs de saisie (422) : une entrée par champ, à afficher à côté du champ.

| Code HTTP | Quand |
|---|---|
| 400 | Paramètre d'URL invalide. |
| 401 | Pas connecté, ou jeton expiré (au bout de 8 h) : retour à la connexion. |
| 403 | Action interdite pour ce compte. |
| 404 | Signalement, code de suivi ou adresse inconnus. |
| 409 | Action impossible dans l'état actuel du signalement. |
| 422 | Saisie invalide : voir `details`. |

## 3. Front citoyen (sans compte)

### Version initiale

| Requête | Sert à |
|---|---|
| `GET /referentiel` | Catégories, sous-catégories, statuts, quartiers, plan. |
| `GET /signalements?categorie=NATURE` | La liste publique, filtrée. |
| `GET /signalements/{id}` | Le détail d'un signalement, avec son historique. |
| `POST /signalements` | Créer un signalement. |

**Le référentiel**, en résumé :

```json
{
  "categories": [
    { "code": "NATURE", "libelle": "Nature et espaces verts", "sousCategories": [
      { "code": "AMBROISIE", "libelle": "Présence d'ambroisie", "criticite": "HAUTE",
        "photoObligatoire": true, "enSaison": false, "saison": "Du 1er avril au 31 octobre" }
    ] }
  ],
  "statuts": [ { "code": "NOUVEAU", "libelle": "Nouveau" } ],
  "quartiers": [ { "code": "DOWNTOWN", "libelle": "Downtown" } ],
  "plan": { "largeur": 1000, "hauteur": 800, "image": "http://localhost:3000/api/plan.svg" }
}
```

`enSaison` vaut `false` quand la sous-catégorie ne peut pas être signalée aujourd'hui : affichez-la désactivée, avec `saison`.

**La liste** renvoie une page de 20 signalements :

```json
{
  "donnees": [
    { "id": 47, "reference": "VCR-2026-000047", "categorie": "NATURE", "sousCategorie": "FEUILLES_MORTES",
      "description": "…", "statut": "NOUVEAU", "criticite": "NORMALE", "quartier": "DOWNTOWN",
      "x": 487.6, "y": 447, "photoUrl": null, "nbSoutiens": 2, "creeLe": "2026-11-28T09:15:00.000Z" }
  ],
  "pagination": { "page": 1, "parPage": 20, "total": 46, "pages": 3 }
}
```

Le citoyen ne voit que les statuts `NOUVEAU`, `PRIS_EN_CHARGE`, `EN_COURS` et `RESOLU`.

**Créer un signalement** :

```json
{
  "categorie": "VOIRIE",
  "sousCategorie": "NID_DE_POULE",
  "description": "Gros nid-de-poule devant le café, dangereux pour les scooters.",
  "x": 487.6,
  "y": 447
}
```

Obligatoires : `categorie`, `sousCategorie` (en saison), `description` (20 à 1 000 caractères), `x` et `y` (dans un quartier, pas en mer). Facultatifs : `adresse`, `danger` (`true` monte la criticité d'un cran), `photo`.

Réponse `201` : le signalement, avec son **`codeSuivi`** (8 caractères). Il n'est donné **qu'une fois** : affichez-le et gardez-le (`localStorage`).

**Cliquer sur le plan** : affichez `plan.image` dans une balise `<img>` et convertissez le clic. L'origine du plan est **en bas à gauche** :

```js
image.addEventListener('click', (e) => {
    const x = (e.offsetX / image.clientWidth) * 1000;
    const y = 800 - (e.offsetY / image.clientHeight) * 800;
});
```

### Pour aller plus loin

| Requête | Sert à |
|---|---|
| `GET /signalements?statut=NOUVEAU,EN_COURS&quartier=DOWNTOWN&q=ocean&tri=soutiens&page=2` | Filtres combinés (valeurs séparées par des virgules), recherche, tri (`recent`, `echeance`, `criticite`, `soutiens`), pagination. |
| `GET /signalements/proximite?x=487&y=447&sousCategorie=NID_DE_POULE` | Signalements ouverts du même type à moins de 50 m, avec `distanceMetres` : à proposer avant de créer un doublon. |
| `POST /signalements/{id}/soutiens` | Soutenir un signalement ouvert → `{ "nbSoutiens": 3 }`. L'API ne sait pas qui soutient : c'est votre front qui empêche de soutenir deux fois. |
| `GET /suivi/{code}` | Retrouver son signalement, quel que soit son statut. |
| `GET /suivi?codes=K7M2QX9P,DEMO0003` | Plusieurs signalements en une requête (page « Mes signalements »). |
| `POST /suivi/{code}/annulation` | Annuler, tant qu'il est `NOUVEAU`. |
| `POST /suivi/{code}/reouverture` `{ "motif": "…" }` | Rouvrir un signalement `RESOLU`, dans les 7 jours, une seule fois (`reouvert` passe à `true`). Motif de 10 à 500 caractères. |
| `POST /suivi/{code}/commentaires` `{ "texte": "…" }` | Commenter. |

**Photo** : envoyez-la en texte, sous forme de *data URL* (`FileReader.readAsDataURL`), dans le champ `photo`. JPEG, PNG ou WebP, 2 Mo maximum. Obligatoire quand `photoObligatoire` vaut `true`.

**Plan avec Leaflet** :

```js
const carte = L.map('carte', { crs: L.CRS.Simple, minZoom: -1, maxZoom: 2 });
const limites = [[0, 0], [800, 1000]];
L.imageOverlay('http://localhost:3000/api/plan.svg', limites).addTo(carte);
carte.fitBounds(limites);
L.marker([signalement.y, signalement.x]).addTo(carte);     // Leaflet attend [y, x]
carte.on('click', (e) => console.log(e.latlng.lng, e.latlng.lat)); // x, y
```

Codes de suivi de démonstration : **`DEMO0001`** à **`DEMO0055`**.

## 4. Back-office et app mobile (agents connectés)

### Se connecter

`POST /connexion` avec `{ "email": "sophie.lambert@ville.example", "motDePasse": "ViceCity#2027" }` :

```json
{ "jeton": "eyJhbGciOi…", "utilisateur": { "id": 6, "prenom": "Sophie", "nom": "Lambert", "role": "AGENT", "service": "VOIRIE" } }
```

Ensuite, **chaque requête** envoie l'en-tête `Authorization: Bearer <jeton>`. Le jeton dure 8 heures ; après, l'API répond `401`.

| Rôle | E-mail | Service |
|---|---|---|
| Agent | `karim.haddad@ville.example`, `julie.morel@ville.example` | Propreté urbaine |
| Agent | `thomas.girard@ville.example` | Éclairage public |
| Agent | `lea.fontaine@ville.example`, `hugo.perrin@ville.example` | Espaces verts |
| Agent | `sophie.lambert@ville.example` | Voirie et signalisation |
| Agent | `malik.diallo@ville.example` | Équipements publics |
| Responsable | `nadia.benali@ville.example` | Tous les services |

Mot de passe de tous les comptes : **`ViceCity#2027`**.

### Version initiale

| Requête | Sert à |
|---|---|
| `GET /signalements?statut=NOUVEAU&categorie=VOIRIE&page=1` | Les signalements **de votre service**, tous statuts. Chacun indique `enRetard` (`true`/`false`) et `agent` (`{ "id", "nom" }` ou `null`). |
| `GET /signalements/{id}` | La fiche, avec `historique` et `commentaires` (internes compris). |
| `PATCH /signalements/{id}/statut` | Changer le statut. |

**Changer le statut** : `{ "statut": "PRIS_EN_CHARGE" }`, ou avec un motif : `{ "statut": "REJETE", "motif": "Terrain privé : la Ville ne peut pas intervenir." }`.

| Depuis | Vers |
|---|---|
| `NOUVEAU` | `PRIS_EN_CHARGE`, `REJETE`, `DOUBLON` |
| `PRIS_EN_CHARGE` | `EN_COURS`, `RESOLU`, `REJETE`, `DOUBLON` |
| `EN_COURS` | `RESOLU`, `PRIS_EN_CHARGE` |
| `RESOLU`, `REJETE`, `DOUBLON`, `ANNULE` | aucun |

- Une transition interdite renvoie `409`, avec `details.statutsAutorises`.
- `REJETE` exige un `motif` de 10 à 500 caractères.
- En prenant en charge un signalement sans agent, vous vous l'affectez. Un signalement affecté à un autre agent renvoie `403`.

### Pour aller plus loin

| Requête | Sert à |
|---|---|
| `GET /signalements?agent=moi`, `?enRetard=true`, `?tri=criticite` | Mes signalements, ceux en retard, tri par urgence. Mêmes filtres que la liste publique. |
| `GET /statistiques` | Tableau de bord : `ouverts`, `enRetard`, `resolusSur7Jours`, `delaiMoyenResolutionHeures`, `parStatut`, `parCategorie`, `parQuartier`. |
| `POST /signalements/{id}/commentaires` `{ "texte": "…", "interne": true }` | Commenter ; `interne: true` : invisible pour le citoyen. |
| `PATCH /signalements/{id}/statut` `{ "statut": "DOUBLON", "doublonDe": 12 }` | Doublon d'un autre signalement de la même catégorie. |
| `GET /agents` | Responsable : les agents, avec leur nombre de signalements ouverts. |
| `PATCH /signalements/{id}/affectation` `{ "agentId": 4 }` | Responsable : affecter à un agent du service concerné. |

**App mobile** : pour une action faite **sur place**, ajoutez la position de l'agent à `PATCH /signalements/{id}/statut`.

```json
{ "statut": "PRIS_EN_CHARGE", "position": { "x": 487.2, "y": 446.5 }, "motif": "Défaut constaté sur place." }
```

- L'agent doit être à **100 m** au plus, sinon `422 PAS_SUR_PLACE` avec `details.distanceMetres`. L'historique note `surPlace: true`.
- Confirmer sur place : `PRIS_EN_CHARGE`. Rien constaté : `REJETE` avec un motif.
- À la résolution, `photo` (même format que pour le citoyen) devient la photo « après intervention », `photoApresUrl`.
- Pas de GPS dans une ville fictive : l'app simule la position de l'agent sur le plan.
