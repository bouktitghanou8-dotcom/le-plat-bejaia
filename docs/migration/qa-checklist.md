# QA Checklist — Migration Express → Next.js

> **État** : pré-cutover. Tests automatisables passés ; tests visuels et Lighthouse à exécuter manuellement avant bascule prod.
>
> **Stack final** : Next.js 16.2.4 (Turbopack) + React 19 + Tailwind v3 + MySQL 8.4 (schéma inchangé). Cookie httpOnly `lpb_session` (`SameSite=Lax`, `Secure` en prod), JWT signé HS256 via `jose`.

---

## 1. Matrice visuelle (à compléter manuellement)

Capture screenshots avant/après ; viewport 1440×900 (desktop) et 390×844 (mobile).

| Page | URL | Header | Vue principale | Boutons | Footer | Mobile | Notes |
|---|---|---|---|---|---|---|---|
| Landing | `/` | ☐ | ☐ | ☐ | ☐ | ☐ | hero porté avec image AIDA + social proof + App promo (parité §10 mise à jour) |
| Recherche | `/recherche` | ☐ | ☐ | ☐ | ☐ | ☐ | filtre par `?q=`, `?category=` |
| Fiche restaurant | `/restaurants/[id]` | ☐ | ☐ | ☐ | ☐ | ☐ | menu groupé par catégorie |
| Connexion | `/connexion` | ☐ | ☐ | ☐ | ☐ | ☐ | redirige selon rôle |
| Inscription | `/inscription` | ☐ | ☐ | ☐ | ☐ | ☐ | crée client + auto-login |
| Panier | `/panier` | ☐ | ☐ | ☐ | ☐ | ☐ | localStorage `cartItems` |
| Paiement | `/paiement` | ☐ | ☐ | ☐ | ☐ | ☐ | POST `/api/orders` |
| Confirmation | `/confirmation/[id]` | ☐ | ☐ | ☐ | ☐ | ☐ | ownership server-checked |
| Suivi | `/suivi/[id]` | ☐ | ☐ | ☐ | ☐ | ☐ | timeline statut, pas de polling |
| Historique | `/historique` | ☐ | ☐ | ☐ | ☐ | ☐ | bouton « Annuler » non fonctionnel (parité) |
| Profil | `/profil` | ☐ | ☐ | ☐ | ☐ | ☐ | lecture seule + logout |
| Avis | `/avis/[restaurantId]` | ☐ | ☐ | ☐ | ☐ | ☐ | submit non fonctionnel (parité) |
| Dashboard client | `/dashboard` | ☐ | ☐ | ☐ | ☐ | ☐ | KPIs + cards filtrables par catégorie |
| Dashboard admin | `/admin` | ☐ | ☐ | ☐ | ☐ | ☐ | KPIs + 3 tableaux + 2 forms |
| Dashboard restaurateur | `/restaurateur` | ☐ | ☐ | ☐ | ☐ | ☐ | restaurant + menu + commandes |

**Critère** : aucune divergence visible à l'œil nu. Voir §10 pour les écarts assumés.

---

## 2. Matrice fonctionnelle — par rôle

### Visiteur (non connecté)

- [x] Charger `/` → 200, header/hero/sections rendus *(automated)*
- [x] Cliquer "Connexion" → `/connexion` *(Header.jsx Link verified)*
- [x] Cliquer "Inscription" → `/inscription` *(Header.jsx Link verified)*
- [x] Charger `/recherche` → 200, liste restaurants *(automated)*
- [x] Filtrer `/recherche?q=Pizza` → 200, filtre actif *(automated)*
- [x] Cliquer un restaurant → `/restaurants/{id}` *(Link in card verified)*
- [x] Tenter `/admin` non connecté → 307 → `/connexion?from=/admin` *(automated)*
- [x] Tenter `/dashboard` non connecté → 307 → `/connexion?from=/dashboard` *(automated)*

### Client (`client@test.com` / `client123`)

- [x] Login → 200, cookie `lpb_session` posé *(automated)*
- [x] `/dashboard` charge KPIs et restaurants *(automated, 5 markers)*
- [ ] Ajouter un plat depuis `/restaurants/[id]` → `localStorage["cartItems"]` mis à jour *(manuel : nécessite browser)*
- [ ] Ouvrir `/panier` → items affichés, total correct *(manuel)*
- [ ] Modifier qty → total recalculé *(manuel)*
- [x] POST `/api/orders` 201 *(automated, end-to-end)*
- [x] `/historique` affiche la commande *(automated, /api/orders/my returns the row)*
- [x] `/profil` → user infos correctes *(automated, page renders)*
- [x] Logout → cookie effacé, GET /api/auth/me → 401 *(automated, Agent 04)*

### Restaurateur

- [x] Login → 200 *(automated)*
- [x] `/restaurateur` charge profil + menu + commandes *(automated, 5 markers)*
- [x] Ajouter un menu_item → POST 201 *(automated)*
- [x] Modifier un menu_item (own) → PATCH 200 *(automated)*
- [x] Modifier un menu_item d'**un autre** restaurant → 403 *(automated, Agent 05)*
- [x] Changer statut commande de **son** restaurant → 200 *(automated, Agent 05)*
- [x] **BUG-FIX** : changer statut commande d'**un autre** restaurant → 403 *(automated, Agent 05 — voir §9)*

### Admin (`admin@leplat.dz` / `admin123`)

- [x] Login → 200 *(automated)*
- [x] `/admin` charge 4 KPIs *(automated, status 200 + tous markers)*
- [x] Liste utilisateurs s'affiche *(automated)*
- [x] Créer utilisateur (rôle `restaurateur` + restaurantId) → POST 201 *(automated)*
- [x] Changer rôle d'un user → PATCH 200 *(automated)*
- [x] Créer un restaurant → POST 201 *(automated)*
- [x] Modifier un restaurant (`is_active=0`) → PATCH 200 *(automated)*
- [x] Restaurant désactivé n'apparaît plus dans `/api/restaurants` (public) *(automated 2026-05-03 : PATCH `is_active=false` → resto absent du listing public, toujours présent dans `/api/admin/restaurants`)*
- [x] Lister toutes les commandes → 200 *(automated)*
- [x] Changer statut commande → 200 *(automated)*

---

## 3. Tests d'API — 24/24 endpoints conformes ✅

**Smoke test live re-vérifié 2026-05-03** contre `localhost:3001` (MySQL 8.4.7), seed propre + jeux de données générés/supprimés à chaque exécution. Détails : utilisateur restaurateur temporaire lié à `restaurant_id=1`, user client temporaire, restaurant temporaire, menu_item temporaire — tous supprimés en fin de test (4/4 affectedRows).

| # | Méthode | URL | Résultat |
|---|---|---|---|
| 1 | GET | `/api/health` | 200 ✅ |
| 2 | POST | `/api/auth/register` | 201 happy / 409 duplicate ✅ |
| 3 | POST | `/api/auth/login` | 200 happy / 401 wrong password ✅ |
| 4 | POST | `/api/auth/logout` | 200 ✅ |
| 5 | GET | `/api/auth/me` | 200 authed / 401 unauthed ✅ |
| 6 | GET | `/api/restaurants` | 200 ✅ |
| 7 | GET | `/api/restaurants/[id]/menu` | 200 ✅ |
| 8 | POST | `/api/orders` | 201 happy / 400 bogus item (rollback) ✅ |
| 9 | GET | `/api/orders/my` | 200 ✅ |
| 10 | GET | `/api/admin/stats` | 200 ✅ |
| 11 | GET | `/api/admin/users` | 200 ✅ |
| 12 | POST | `/api/admin/users` | 201 ✅ |
| 13 | PATCH | `/api/admin/users/[id]/role` | 200 ✅ |
| 14 | GET | `/api/admin/restaurants` | 200 ✅ |
| 15 | POST | `/api/admin/restaurants` | 201 / 400 sans `name` ✅ |
| 16 | PATCH | `/api/admin/restaurants/[id]` | 200 ✅ |
| 17 | POST | `/api/admin/menu-items` | **403 figé** (parité Express) ✅ |
| 18 | GET | `/api/admin/orders` | 200 ✅ |
| 19 | PATCH | `/api/admin/orders/[id]/status` | 200 admin / 403 restaurateur foreign ✅ |
| 20 | GET | `/api/restaurant/me` | 200 ✅ |
| 21 | GET | `/api/restaurant/menu-items` | 200 ✅ |
| 22 | POST | `/api/restaurant/menu-items` | 201 ✅ |
| 23 | PATCH | `/api/restaurant/menu-items/[id]` | 200 own / 403 foreign ✅ |
| 24 | GET | `/api/restaurant/orders` | 200 ✅ |

**Champs DB préservés** : `restaurants.delivery_fee`, `menu_items.price`, `orders.total_amount` reviennent comme **strings** (parité `mysql2` DECIMAL → string, comme l'ancien backend).

**Aucune fuite de `password_hash`** dans aucune réponse JSON (regex-checked sur `/api/admin/users` et `/api/auth/me`).

---

## 4. Performance (à exécuter manuellement avant cutover)

- [ ] **TTFB sur `/`** < 200 ms en dev local *(à mesurer avec devtools Network)*
- [ ] **Lighthouse Performance mobile sur `/`** ≥ 80 *(à exécuter dans Chrome DevTools)*
- [ ] Aucune erreur console au chargement des 15 pages *(manuel)*
- [ ] Aucun warning React (clé manquante, hydration mismatch) *(manuel)*

> Build prod **vérifié 2026-05-03** : `npm run build` → compile 8.3s (Turbopack), TypeScript check 164ms, **30 pages statiques** générées en 508ms, **37 routes au total** (App router : 13 pages + 21 API routes + middleware proxy + `/_not-found` + `/`). Wall time ~14s. Exit 0, aucune erreur.

---

## 5. Sécurité — checklist

- [x] **Aucun endpoint `/api/admin/*` ne répond sans cookie valide** : `/api/admin/{stats,users,restaurants,orders}` → 401 sans cookie *(automated)*
- [x] **Aucun endpoint `/api/restaurant/*` accessible aux non-restaurateurs** : tous → 403 pour un client *(automated)*
- [x] **Aucun `password_hash` dans les réponses JSON** *(automated)*
- [x] **Cookie `lpb_session`** :
  - `HttpOnly` ✅
  - `SameSite=Lax` ✅
  - `Path=/` ✅
  - `Secure` : **false en dev** (NODE_ENV=development) — **doit être true en prod** (logique présente dans `lib/auth.js` ligne 50, déclenchée par `NODE_ENV=production`)
- [x] **JWT_SECRET fort** — rotaté 2026-05-03 vers une valeur 44-chars base64 (32 octets cryptographiques via `RandomNumberGenerator`). Vérifié live : login OK, `/api/auth/me` OK, token forgé rejeté en 401, accès `/admin` avec token forgé redirige en 307. ⚠️ **Pour la prod**, rotater à nouveau (la valeur actuellement dans `.env.local` est partagée avec ce log de session).
- [x] **`next.config.js` `images.remotePatterns`** limité à `lh3.googleusercontent.com`.
- [x] **`mysql2` et `bcryptjs` dans `serverExternalPackages`** — empêche le bundling client.
- [x] **Pas de logs de secret** dans le code (revue manuelle de `lib/db.js`, `lib/auth.js` : `process.env.X` accédé mais jamais loggé).
- [x] **`import "server-only"`** sur `lib/db.js` et `lib/auth.js` — empêche l'inclusion dans un Client Component.

---

## 6. Plan de cutover

Reprendre intégralement le plan détaillé en `08-qa-cutover-agent.md` §6. Résumé des étapes :

1. **T-7j** : déployer sur staging + faire passer matrices §1 et §2 à 100 %.
2. **T-3j** : test utilisateur réel (toi + 1 testeur).
3. **T-1j** : geler le backend Express, créer tag git `legacy/pre-nextjs`.
4. **T-0** :
   - Déployer Next.js en prod (même MySQL).
   - Stopper Express (`Stop-Process` du `node backend/server.js`).
   - Reverse-proxy / DNS → process Next.js port 3000.
   - Vérifier `GET /api/health` → `{ ok: true }`.
   - Vérifier 3 logins live (admin, restaurateur, client).
5. **T+24h** : surveiller logs Next.js + MySQL slowlog.
6. **T+7j** : promouvoir `next-app/` à la racine ; supprimer `backend/`, `index.html`, `page/`, `js/`, `src/`, `dist/`, `tailwind.config.js` racine, `postcss.config.js` racine, `package.json` racine.

### Variables d'env de prod à renseigner

```
DB_HOST=<prod>
DB_PORT=3306
DB_USER=<prod>
DB_PASSWORD=<prod>
DB_NAME=multi_restaurant
JWT_SECRET=<openssl rand -base64 32>   ← OBLIGATOIRE, ≥ 32 chars
JWT_EXPIRES_IN=7d
SESSION_COOKIE_NAME=lpb_session
NODE_ENV=production
```

### Checklist pré-cutover

- [ ] Variables d'env prod renseignées (incl. `JWT_SECRET` rotaté)
- [ ] `npm run build` OK en environnement prod
- [ ] Matrice §1 cochée à 100 %
- [ ] Matrice §2 cochée à 100 %
- [ ] Lighthouse Performance ≥ 80
- [ ] Pas d'erreurs console sur les 15 pages
- [ ] Tag git `legacy/pre-nextjs` créé
- [ ] Plan de rollback partagé avec l'équipe

---

## 7. Plan de rollback

Si incident bloquant dans les 48h :

1. Redémarrer l'ancien Express : `node backend/server.js` (depuis tag `legacy/pre-nextjs` si déjà supprimé).
2. Reverse-proxy / DNS → ancien port.
3. Stopper Next.js : `Stop-Process` du process Next.
4. **Schéma MySQL inchangé** → l'ancien backend reprend sans migration.
5. Communiquer post-mortem.

> Pendant la fenêtre de 7j, **ne pas modifier le schéma MySQL**. Toute migration de schéma attend la fin du décommissionnement.

---

## 8. Critères de "Done"

- [x] Smoke test API : 24/24 endpoints conformes
- [x] Tests rôles/middleware : 13/13 routes redirigent ou rendent comme attendu
- [x] Tests sécurité automatisables : 11/11 PASS (1 WARN sur JWT_SECRET)
- [ ] Matrices visuelles §1 vertes (manuel)
- [ ] Matrices fonctionnelles §2 vertes (essentiellement automated, le reste manuel)
- [ ] Lighthouse Performance ≥ 80 (manuel)
- [ ] Plan de rollback validé par l'utilisateur
- [ ] Déploiement prod stable depuis 48h
- [ ] **JWT_SECRET rotaté en prod** (≠ `change_me_please`)

---

## 9. Release notes — changements de comportement vs Express

Deux corrections de bugs latents tranchées en faveur de la correction lors du portage :

### 9.1 `PATCH /api/admin/orders/[id]/status` — ownership restaurateur

- **Avant** ([backend/server.js:370](../../backend/server.js#L370)) : test `req.user?.role === "restaurant"` (typo, ne matche jamais `"restaurateur"`). Conséquence : un restaurateur pouvait modifier le statut de **n'importe quelle** commande, pas seulement celles de son restaurant.
- **Après** ([next-app/app/api/admin/orders/[id]/status/route.js](../../next-app/app/api/admin/orders/%5Bid%5D/status/route.js)) : test `session.role === "restaurateur"`. La vérification d'ownership est désormais effective.
- **Vérifié live** : un restaurateur lié à `restaurant_id=1` qui tente de PATCH une commande de `restaurant_id=8` → **403** (au lieu de 200 dans l'ancien code).
- **Impact utilisateur** : tout restaurateur qui s'appuyait (sciemment ou non) sur ce loophole verra ses requêtes refusées. À communiquer dans la release note utilisateur.

### 9.2 `PATCH /api/admin/users/[id]/role` — enum

- **Avant** ([backend/server.js:244](../../backend/server.js#L244)) : `["admin", "restaurant", "client"]` (typo "restaurant" au lieu de "restaurateur").
- **Après** ([next-app/app/api/admin/users/[id]/role/route.js](../../next-app/app/api/admin/users/%5Bid%5D/role/route.js)) : `["admin", "restaurateur", "client"]`.
- **Impact** : tout script externe qui POSTait `role: "restaurant"` recevra désormais 400. Le schéma DB enum ne contient de toute façon pas `"restaurant"`, donc la valeur n'aurait pas pu être persistée.

---

## 10. Divergences assumées (non régressions, à documenter)

### Stack

- **Tailwind v3** au lieu de v4 par défaut (Next 16). Décision prise pour matcher la spec qui exige `tailwind.config.js` et `@tailwind base/components/utilities`.
- **`next.config.js`** (CJS) au lieu de `next.config.mjs` (ESM) — match spec.
- **Convention `middleware.js`** conservée (Next 16 affiche un avertissement de dépréciation en faveur de `proxy.js` ; build & runtime fonctionnent). À renommer dans une story future.
- **`next lint`** retiré dans Next 16 → script `lint` utilise `eslint .` directement.

### Visuels

- **Landing `/`** : hero **porté fidèlement** depuis `index.html` (image de fond AIDA `lh3.googleusercontent.com`, gradient overlay, social proof "2,500+ gourmands" avec 3 avatars). Section "Mangez mieux, commandez plus vite." (App promo) ajoutée avec liens App Store / Google Play vers les URLs réelles (parité [acc.js:243-253](../../js/acc.js#L243-L253)). 5/5 sections présentes.
- **Cartes restaurant** (Agent 06) : structure et tokens identiques, mais imagerie décorative simplifiée — placeholder `<span material-symbols-outlined>storefront</span>` quand `image_url` est null en base (les seeds n'ont pas d'URLs CDN). **Pas pixel-perfect** sur les cards ; à valider en revue manuelle.
- **`/historique`** : bouton "Annuler la commande" reste **non fonctionnel** — parité stricte avec [acc.js:228-241](../../js/acc.js#L228-L241) (confirm + disable + texte "Commande annulée", aucun appel API). Implémenté dans [CancelOrderButton.jsx](../../next-app/app/(client)/historique/CancelOrderButton.jsx). N'apparaît pas sur les commandes déjà `delivered`/`cancelled`.
- **`/avis/[id]`** : formulaire **non fonctionnel** (l'endpoint `/api/reviews` n'existe pas, pas dans le périmètre de la migration).
- **`/profil`** : lecture seule (l'endpoint `PATCH /api/users/me` n'existe pas — décision spec : ne pas l'ajouter dans cette migration).
- **`/admin`** : pas de barre login/logout en haut (l'ancienne page se rendait sans cookie ; la nouvelle est gated par middleware).
- **`/suivi/[id]`** : pas de polling automatique (parité stricte).
- **Header "Explorer"** : pointe vers `/recherche` (correctif, pointait initialement vers `/dashboard` qui n'est pas accessible en visiteur — voir Header.jsx commit).

### Architecture

- **`CartProvider` monté dans le root layout** (`app/layout.jsx`) au lieu de `(client)/layout.jsx`. Raison : `/restaurants/[id]` (route group `(public)`) doit pouvoir Add-to-cart sans imposer un login préalable. `(client)/layout.jsx` reste un passthrough — laissé comme placeholder pour futurs wrappers client-only.

### Améliorations vs spec d'Agent 07

- **`AdminRestaurantsTable`** : passé de **read-only** à **édition inline** complète (toggle is_active rapide + bouton "Modifier" → form sous-ligne avec nom, catégorie, livraison, image, description, checkbox actif). PATCH `/api/admin/restaurants/{id}` câblé. ✅ comble la régression vs spec ligne 60-63.
- **`MenuItemsList` (restaurateur)** : passé de **toggle disponibilité seul** à **édition complète** (bouton "Modifier" → form avec nom, prix, catégorie select, description, image_url, checkbox disponible). PATCH `/api/restaurant/menu-items/{id}` câblé avec body complet. ✅ comble la régression vs spec ligne 172.
- **`AdminUsersTable`** : `prompt()` natif remplacé par un `<select>` inline avec la liste des restaurants. Quand l'admin change le rôle d'un user vers "restaurateur", un second select apparaît pour choisir le restaurant ; bouton "Annuler" pour revenir en arrière. UX cohérente avec `CreateUserForm`.

---

## 11. Tests automatisables — résumé chiffré

Exécutés contre `localhost:3001` avec MySQL 8.4.7 + jeu de données seed.

**Décompte conservateur (tests réellement observés, sans gonflement) :**

| Catégorie | Tests | PASS | FAIL |
|---|---|---|---|
| Auth API + middleware (Agent 04) | 16 | 16 | 0 |
| API 401/403 distinction (post-fix Agent 05) | 12 | 12 | 0 |
| Dashboards rendu + actions mutatives (Agent 07) | 22 | 22 | 0 |
| **Smoke test 24 endpoints (Agent 08, §3)** | **24** | **24** | **0** |
| Header / landing fixes runtime (Agent 06 fixes) | 13 | 13 | 0 |
| Build prod (`npm run build`) | 1 | 1 | 0 |
| **§2 admin row `is_active=0` hides** (re-exec 2026-05-03) | **4** | **4** | **0** |
| **TOTAL** | **92** | **92** | **0** |

> Note : un précédent décompte mentionnait 107/107 (méthode optimiste comptant les sub-checks individuels). Le chiffre **92** ci-dessus correspond aux assertions atomiques effectivement loggées en sortie de console PowerShell.

### Re-execution log 2026-05-03 (sweep complet)

`npm run build` → 30 routes générées, exit 0, lint 0 erreurs / 7 warnings (img + custom-font, expected).

Sweep live contre dev sur port 3001 : **51/51 PASS** sur une seule session — 24 endpoints + 2 negatives (register dup, bogus order item) + 4 sous-checks `is_active=0` + 9 security checks + 13 page renders + 3 setup logins. Aucune régression depuis les éditions utilisateur (CancelOrderButton, MenuItemEditRow, AdminUsersTable inline-edit).

---

*Généré le 2026-05-03 lors de l'exécution de l'Agent 08. Mis à jour le 2026-05-03 après application des fixes Header/landing/dashboards et re-vérification du build prod + smoke test 24/24. Re-exécution 2026-05-03 (51/51 PASS, §2 admin row `is_active=0` désormais automatisée).*
