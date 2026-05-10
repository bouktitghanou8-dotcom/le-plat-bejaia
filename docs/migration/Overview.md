# Overview — Migration de "Le Plat Béjaïa" vers Next.js

## 1. Verdict de faisabilité

**Migration possible et recommandée.** Le projet actuel est très bien
adapté à Next.js :

- Un frontend HTML statique multi-pages (12 pages) → mappable 1:1 vers
  l'App Router (`app/<route>/page.js`).
- Un backend Express monolithique avec ~25 endpoints REST → mappable
  vers les Route Handlers (`app/api/.../route.js`) sans refonte du
  domaine.
- Une base MySQL relationnelle stable, accédée via `mysql2/promise` →
  réutilisable telle quelle ; aucun changement de schéma requis.

Aucune fonctionnalité actuelle ne dépend de mécanismes incompatibles
avec Next.js (pas de WebSocket, pas de SSE, pas de processus long).

## 2. Risques et points d'attention

| # | Risque | Impact | Mitigation |
|---|--------|--------|-----------|
| R1 | Dual Tailwind (build local + CDN dans `page/`) avec tokens dupliqués | Divergence visuelle déjà présente | Unification dans un seul `tailwind.config.js` (Agent 02) |
| R2 | `acc.js` délègue les clics par **texte** des boutons | Casse silencieuse si on traduit ou renomme | Remplacer par handlers React + `<Link>` (Agent 06) |
| R3 | JWT stocké dans `localStorage` (vulnérable XSS, inutilisable côté SSR) | Sécurité + SSR | Cookie httpOnly (locké, voir §3) |
| R4 | Bug latent `role === "restaurant"` ([backend/server.js:370](../../backend/server.js#L370)) | Restaurateurs bypassent le check d'ownership | Corriger en `"restaurateur"` lors du portage, documenter dans le PR cutover |
| R5 | Connection pool MySQL × hot reload Next.js dev | Fuite de connexions | Pattern `globalThis` (Agent 03) |
| R6 | `restaurantId` (camelCase JWT) vs `restaurant_id` (DB/JSON) | Mismatch silencieux | Conserver les deux conventions, documenter (Agent 04) |
| R7 | Pas de tests existants | Régressions invisibles | Checklist de parité manuelle (Agent 08) |
| R8 | Seed data détruit la base à chaque run | Perte de données en prod | Documenter, ne pas déclencher hors dev (Agent 03) |

## 3. Décisions verrouillées

| # | Question | Décision finale | Conséquence |
|---|----------|-----------------|-------------|
| Q1 | TypeScript ou JavaScript ? | **JavaScript** (ES2022, pas de TS) | Pas de `tsconfig`, pas de `@types/*`, pas d'étape `typecheck`. JSX en `.jsx`, modules en `.js`. Plus rapide à produire pour les agents et aligné avec le repo existant. |
| Q2 | App Router ou Pages Router ? | **App Router** | RSC + layouts imbriqués + middleware Edge. |
| Q3 | Stockage du token (cookie httpOnly vs localStorage) | **Cookie httpOnly** (`SameSite=Lax`, `Secure` en prod) | Le cookie part automatiquement avec les `fetch` same-origin → l'ancien `js/api.js` n'a plus à attacher de Bearer. Compat SSR. |
| Q4 | Réutiliser le backend Express en parallèle ? | **Non — tout dans Next.js** | Un seul process, un seul déploiement. L'ancien `backend/` sera archivé puis supprimé au cutover. |
| Q5 | Rendu : SSR/RSC ou tout client-side ? | **Mix** : RSC pour les pages catalogue, client components pour les formulaires/panier/dashboards interactifs. | Optimal SEO + DX. |
| Q6 | Hébergement cible | À préciser (Node self-hosted **OU** Vercel) | Sans incidence sur le code ; juste sur les variables d'env et le pool MySQL (long-running vs serverless). |
| Q7 | Préserver les anciennes URLs `.html` ? | **Non par défaut** | Si bookmarks à préserver, ajouter `redirects()` dans `next.config.js` (Agent 06 §Notes). |
| Q8 | ORM ou SQL brut ? | **SQL brut via `mysql2`** | Parité avec l'existant, zéro magie. |
| Q9 | i18n ? | **Non** — UI 100 % française. | Pas de `next-intl`. |
| Q10 | Activer les routes `reviews` ? | **Hors périmètre** | Story séparée. |
| Q11 | Emplacement du nouveau projet | **`next-app/` pendant la migration**, racine au cutover | Cohabitation propre, aucun conflit avec l'ancien backend pendant le portage. |

## 4. Architecture cible

```
┌──────────────────────────────────────────────┐
│           Navigateur (React, Tailwind)       │
│   - Server Components (catalogue, listing)   │
│   - Client Components (panier, formulaires)  │
└────────────────┬─────────────────────────────┘
                 │ fetch / Server Actions
┌────────────────▼─────────────────────────────┐
│        Next.js (App Router) — un process     │
│   app/(public)/...        pages publiques    │
│   app/(auth)/...          login, register    │
│   app/(client)/...        dashboard client   │
│   app/(admin)/...         dashboard admin    │
│   app/(restaurateur)/...  dashboard resto    │
│   app/api/.../route.js    endpoints REST     │
│   middleware.js           gating par rôle    │
│   lib/db.js               pool mysql2        │
│   lib/auth.js             JWT + cookies      │
└────────────────┬─────────────────────────────┘
                 │ mysql2/promise pool
┌────────────────▼─────────────────────────────┐
│              MySQL (inchangée)               │
│   restaurants · users · menu_items · orders  │
│   order_items · reviews                      │
└──────────────────────────────────────────────┘
```

### Stack

- **Next.js** 15.x (App Router, Turbopack dev)
- **React** 19
- **JavaScript** (ES2022, ESM)
- **Tailwind CSS** 3.x (un seul build, plus de CDN)
- **mysql2/promise** 3.x (pool, prepared statements)
- **jose** (JWT compatible Edge runtime du middleware)
- **bcryptjs** (hashes existants compatibles)
- **zod** (validation des bodies)

### Arborescence cible

```
next-app/
  app/
    layout.jsx                 # racine : fonts, header, footer
    page.jsx                   # ex-index.html
    globals.css                # ex-src/input.css
    (public)/
      recherche/page.jsx
      restaurants/[id]/page.jsx
    (auth)/
      connexion/page.jsx
      inscription/page.jsx
    (client)/
      layout.jsx               # CartProvider
      panier/page.jsx
      paiement/page.jsx
      confirmation/[id]/page.jsx
      suivi/[id]/page.jsx
      historique/page.jsx
      profil/page.jsx
      avis/[restaurantId]/page.jsx
      dashboard/page.jsx       # ex-dashboard_clients.html
    (admin)/
      admin/page.jsx            # ex-dashboard_admin.html
    (restaurateur)/
      restaurateur/page.jsx     # ex-dashboard_restaurateur.html
    api/
      auth/login/route.js
      auth/register/route.js
      auth/logout/route.js
      auth/me/route.js
      health/route.js
      restaurants/route.js
      restaurants/[id]/menu/route.js
      orders/route.js
      orders/my/route.js
      admin/stats/route.js
      admin/users/route.js
      admin/users/[id]/role/route.js
      admin/restaurants/route.js
      admin/restaurants/[id]/route.js
      admin/orders/route.js
      admin/orders/[id]/status/route.js
      restaurant/me/route.js
      restaurant/menu-items/route.js
      restaurant/menu-items/[id]/route.js
      restaurant/orders/route.js
  components/
    layout/Header.jsx
    layout/Footer.jsx
    ui/BrandLink.jsx
    ui/OrderStatusBadge.jsx
    cart/CartProvider.jsx
  lib/
    db.js
    auth.js
    queries.js
    api-client.js              # côté navigateur (fetch /api/...)
  middleware.js                # gating /admin, /restaurateur, /client
  tailwind.config.js
  next.config.js
  jsconfig.json                # alias @/*
  postcss.config.js
  .env.local                   # DB_*, JWT_SECRET
```

## 5. Découpage en agents (8 agents)

L'optimum est **8 agents** : assez fin pour paralléliser, assez gros
pour qu'un agent ait un contexte cohérent.

| # | Agent | Fichier | Rôle |
|---|-------|---------|------|
| 01 | Scaffolding & Tooling | [01-scaffolding-agent.md](01-scaffolding-agent.md) | Init Next.js, dépendances, env, scripts |
| 02 | Design System | [02-design-system-agent.md](02-design-system-agent.md) | Tailwind unifié, layout racine, fonts, header/footer |
| 03 | Database | [03-database-agent.md](03-database-agent.md) | Pool MySQL, helpers SQL |
| 04 | Authentification | [04-auth-agent.md](04-auth-agent.md) | JWT cookie, middleware rôles, login/register |
| 05 | API Routes | [05-api-agent.md](05-api-agent.md) | 25 endpoints REST → Route Handlers |
| 06 | Pages publiques & client | [06-public-pages-agent.md](06-public-pages-agent.md) | Landing, recherche, détail, panier, paiement, profil, historique, avis |
| 07 | Dashboards | [07-dashboards-agent.md](07-dashboards-agent.md) | Dashboards admin / restaurateur / client |
| 08 | QA & Cutover | [08-qa-cutover-agent.md](08-qa-cutover-agent.md) | Checklist parité, smoke tests, déploiement |

## 6. Dépendances entre agents

```
                    ┌─────────────────┐
                    │ 01 Scaffolding  │
                    └────────┬────────┘
              ┌──────────────┼──────────────┐
              ▼              ▼              ▼
      ┌──────────────┐ ┌──────────┐  ┌──────────┐
      │ 02 Design    │ │ 03 DB    │  │ 04 Auth* │
      └──────┬───────┘ └─────┬────┘  └─────┬────┘
             │               │             │
             │               └──────┬──────┘
             │                      ▼
             │              ┌──────────────┐
             │              │  05 API      │
             │              └───────┬──────┘
             │                      │
             ▼                      ▼
      ┌─────────────────────────────────┐
      │ 06 Pages publiques  │ 07 Dashboards │
      └────────────┬────────────────────┘
                   ▼
            ┌──────────────┐
            │ 08 QA/Cutover│
            └──────────────┘
```

*04 Auth dépend de 03 DB pour `users` mais peut commencer en parallèle sur la partie cookie/JWT pure.

## 7. Stratégie d'exécution

### Phase A — Fondations (séquentiel court)
1. **Agent 01** termine seul (≈ 30 min). Tout le reste l'attend.

### Phase B — Couches transverses (parallélisable)
2. **Agents 02, 03, 04** en parallèle. Aucune dépendance croisée bloquante :
   - 02 Design ne touche que `app/layout.jsx`, `globals.css`, `tailwind.config.js`, `components/layout/`
   - 03 DB ne touche que `lib/db.js`
   - 04 Auth ne touche que `lib/auth.js`, `middleware.js`, et **stub** des routes auth (les vraies routes auth sont écrites en 05)

### Phase C — API (séquentiel après B)
3. **Agent 05** : nécessite 03 (DB) + 04 (auth helpers). Peut être sous-divisé en sous-tâches parallèles par domaine (auth, restaurants, orders, admin, restaurateur) si besoin de plus de débit.

### Phase D — Pages (parallélisable après B+C)
4. **Agents 06 et 07** en parallèle. Tous deux consomment 02 (design) + 05 (API) + 04 (auth).

### Phase E — Validation (séquentiel)
5. **Agent 08** : vérifie la parité totale, smoke tests par rôle, prépare la livraison.

### Checkpoints

- **CP1** (après Phase A) : `npm run dev` démarre, page d'accueil "Hello Next.js" sert.
- **CP2** (après Phase B) : `lib/db.js` répond `SELECT 1` ; `app/api/health/route.js` renvoie `{ ok: true }` ; `app/page.jsx` affiche un Header/Footer aux bons tokens.
- **CP3** (après Phase C) : tous les endpoints listés dans [05-api-agent.md](05-api-agent.md) répondent comme l'API Express d'origine. Tester via curl/Postman avec collection capturée depuis l'ancienne API.
- **CP4** (après Phase D) : chaque page de la matrice de parité (Agent 08) charge sans erreur console et affiche les bonnes données.
- **CP5** (après Phase E) : matrice de parité 100% verte, déploiement staging effectué.

### Tâches parallélisables — résumé

| Vague | Agents simultanés |
|-------|-------------------|
| 1 | 01 |
| 2 | 02, 03, 04 |
| 3 | 05 (peut être 5 sous-agents par domaine d'API) |
| 4 | 06, 07 |
| 5 | 08 |

## 8. Préservation du frontend (UI/UX)

Pour garantir que **rien de visible ne change** :

- Les classes Tailwind utilisées dans `index.html` et `page/*.html`
  doivent rester valides → on copie tous les tokens (couleurs, fonts,
  font-sizes, spacing, border-radius) de `DESIGN.md` dans le nouveau
  `tailwind.config.js`. Le glob `content` doit couvrir `app/**` et
  `components/**`.
- Les fonts (`Plus Jakarta Sans`, `Be Vietnam Pro`) et l'icon set
  (`Material Symbols Outlined`) sont rechargés via `next/font` dans le
  layout racine.
- Le HTML actuel des pages est converti en JSX : `class` → `className`,
  attributs auto-fermants, événements `onClick`, etc. Aucune
  réorganisation de la structure DOM ; les `class="..."` restent
  identiques pour ne pas casser le visuel.
- Les comportements de `acc.js` (navigation par texte de bouton) sont
  remplacés par des `<Link>` et `onClick` explicites — fonctionnellement
  identiques mais robustes au renommage.

## 9. Préservation de la base MySQL

- `backend/sql/schema.sql` reste la source de vérité du schéma.
- Aucune migration de données.
- Les utilisateurs seed (`admin@leplat.dz`, `client@test.com`) restent
  valides car bcryptjs vérifie les mêmes hashes.
- Pendant le développement, on peut pointer la nouvelle app sur la même
  instance MySQL que l'ancienne, en lecture/écriture, **sous réserve**
  que les deux apps ne tournent pas simultanément sur les mêmes données
  pour éviter les divergences de cache (sinon ce sont les mêmes lignes,
  même format).

## 10. Plan de bascule (cutover)

1. Déployer la version Next.js sur un domaine de staging.
2. Pointer staging sur une **copie** de la base de prod.
3. Dérouler la matrice de parité (Agent 08).
4. Validation utilisateur (vous + un testeur).
5. Bascule DNS / reverse proxy en prod ; ancien serveur Express en
   stand-by **lecture seule** pendant 48h pour rollback rapide.
6. Promotion : déplacer `next-app/` à la racine, archiver `backend/`,
   `index.html`, `page/`, `js/`, `src/`, `dist/` dans un tag git
   `legacy/pre-nextjs` puis suppression au bout de 7 jours.

## 11. Hors périmètre explicite

- Toute refonte UX/visuelle.
- Activation des routes `reviews` (table seule).
- Internationalisation.
- Paiement réel (le champ `payment_method` reste `cash`/`card` informatif).
- Notifications temps réel (WebSocket / push).

Ces points sont des **stories de suite**, pas de la migration.
