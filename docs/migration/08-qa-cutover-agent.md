# Agent 08 — QA & Cutover

> **Décisions verrouillées** : JS, cookie httpOnly, tout dans Next.js,
> `next-app/` promu à la racine au cutover.

## Rôle

Valider la parité fonctionnelle et visuelle entre l'ancienne app
(Express + HTML statique) et la nouvelle (Next.js), produire un rapport
de QA, exécuter la bascule en production avec rollback documenté.

## Inputs

- Toutes les sorties des Agents 01–07.
- Une instance Next.js déployable (locale ou staging).
- Une instance MySQL de référence (idéalement copie de la prod ou même
  jeu de seed).

## Outputs

- `docs/migration/qa-checklist.md` : grille de tests cochables.
- Rapport d'écart si divergence (assumée minime).
- Plan de bascule + plan de rollback (présents ci-dessous).

## 1. Matrice de parité — visuelle

Pour chaque page, capturer un screenshot avant/après et vérifier :

| Page | Header | Hero / Vue principale | Boutons | Footer | Mobile |
|---|---|---|---|---|---|
| `/` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `/recherche` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `/restaurants/[id]` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `/connexion` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `/inscription` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `/panier` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `/paiement` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `/confirmation/[id]` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `/suivi/[id]` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `/historique` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `/profil` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `/avis/[id]` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `/dashboard` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `/admin` | ☐ | ☐ | ☐ | ☐ | ☐ |
| `/restaurateur` | ☐ | ☐ | ☐ | ☐ | ☐ |

Critère : aucune divergence visible à l'œil nu sur viewport
desktop 1440×900 et mobile 390×844.

## 2. Matrice de parité — fonctionnelle (par rôle)

### Rôle visiteur (non connecté)

- ☐ Charger `/` → header, hero, sections affichées
- ☐ Cliquer "Connexion" → redirige vers `/connexion`
- ☐ Cliquer "Inscription" → redirige vers `/inscription`
- ☐ Charger `/recherche` → liste de restaurants
- ☐ Filtrer par `?category=Pizza` → filtre actif
- ☐ Cliquer un restaurant → fiche restaurant `/restaurants/{id}`
- ☐ Tenter `/admin` → redirigé vers `/connexion?from=/admin`
- ☐ Tenter `/dashboard` → redirigé vers `/connexion?from=/dashboard`

### Rôle client

- ☐ Login `client@test.com` / `client123` → redirige vers `/dashboard`
- ☐ `/dashboard` charge KPIs et restaurants
- ☐ Ajouter un plat au panier → `localStorage["cartItems"]` mis à jour
- ☐ Ouvrir `/panier` → items affichés, total correct
- ☐ Modifier qty → total recalculé
- ☐ Passer commande sur `/paiement` → POST `/api/orders` 201, redirige
  vers `/confirmation/{id}`, panier vidé
- ☐ Ouvrir `/historique` → la nouvelle commande apparaît
- ☐ `/profil` → infos correctes
- ☐ Logout → redirige vers `/`, cookie effacé

### Rôle restaurateur

- ☐ Login → redirige vers `/restaurateur`
- ☐ Page restaurateur charge le profil restaurant + menu + commandes
- ☐ Ajouter un menu_item → liste mise à jour
- ☐ Modifier un menu_item (nom, prix, dispo) → modification visible
- ☐ Tenter de modifier un menu_item d'un autre restaurant via API
  directe → 403 (test sécurité)
- ☐ Changer statut d'une commande de **son** restaurant → OK
- ☐ Tenter de changer statut d'une commande d'un autre restaurant
  via API directe → 403 *(sous réserve que Q4 ait été tranché en
  faveur de la correction)*

### Rôle admin

- ☐ Login `admin@leplat.dz` / `admin123` → redirige vers `/admin`
- ☐ KPIs corrects (4 chiffres : clients, restaurants, commandes,
  revenu)
- ☐ Liste utilisateurs s'affiche
- ☐ Créer un utilisateur (rôle restaurateur, restaurant lié) → OK
- ☐ Changer rôle d'un user → OK
- ☐ Créer un restaurant → apparaît
- ☐ Modifier un restaurant (notamment `is_active=0`) → OK ;
  désactivé n'apparaît plus dans `/api/restaurants` public
- ☐ Lister toutes les commandes → OK
- ☐ Changer statut d'une commande → OK

## 3. Tests d'API (parité avec Express)

Script PowerShell de smoke-test (à compléter pour les 24 endpoints) :

```powershell
$base = "http://localhost:3000/api"
$session = $null

function Login($email, $password) {
  Invoke-RestMethod -Uri "$base/auth/login" -Method POST `
    -ContentType "application/json" `
    -Body (@{email=$email; password=$password} | ConvertTo-Json) `
    -SessionVariable session
}

# Public
Invoke-RestMethod -Uri "$base/health"
Invoke-RestMethod -Uri "$base/restaurants"
Invoke-RestMethod -Uri "$base/restaurants/1/menu"

# Admin
Login "admin@leplat.dz" "admin123"
Invoke-RestMethod -Uri "$base/admin/stats" -WebSession $session
Invoke-RestMethod -Uri "$base/admin/users" -WebSession $session
Invoke-RestMethod -Uri "$base/admin/restaurants" -WebSession $session
Invoke-RestMethod -Uri "$base/admin/orders" -WebSession $session

# Client
Login "client@test.com" "client123"
Invoke-RestMethod -Uri "$base/orders/my" -WebSession $session
$body = @{
  restaurantId = 1
  items = @(@{menuItemId=1; quantity=2})
  deliveryAddress = "Rue Test"
  paymentMethod = "cash"
} | ConvertTo-Json -Depth 5
Invoke-RestMethod -Uri "$base/orders" -Method POST `
  -ContentType "application/json" -Body $body -WebSession $session
```

Comparer manuellement la forme des réponses avec celles de l'ancien
backend (lancé en parallèle sur un autre port).

## 4. Performance

Cibles minimales (sans optimisation poussée) :

- Time-to-first-byte sur `/` : < 200 ms en dev local
- Lighthouse Performance score sur `/` (mobile) : ≥ 80
- Aucune erreur console
- Aucun warning React (clé manquante, hydration mismatch)

## 5. Sécurité — checklist rapide

- ☐ Aucun endpoint `/api/admin/*` ou `/api/restaurant/*` ne répond
  sans cookie de session valide.
- ☐ `password_hash` n'apparaît dans aucune réponse JSON.
- ☐ JWT signé HS256 avec `JWT_SECRET` fort (≥ 32 caractères) en
  prod ; **pas** la valeur par défaut `change_me_please`.
- ☐ Cookie `lpb_session` : `httpOnly`, `Secure` (prod), `SameSite=Lax`.
- ☐ `next.config.ts` autorise les hôtes d'images attendus uniquement.
- ☐ Pas de logs de secret (DB password, JWT secret) dans la console.

## 6. Plan de cutover (production)

### Pré-requis

- ☐ Variables d'env de prod renseignées (`DB_*`, `JWT_SECRET` rotaté
  par rapport au dev, `NODE_ENV=production`).
- ☐ Build prod OK : `npm run build`.
- ☐ Test de smoke sur staging passé (matrices 1 et 2 cochées à 100%).

### Étapes de bascule

1. **T-7j** : déployer Next.js sur staging connecté à une **copie** de
   la base de prod. Dérouler les matrices 1 et 2.
2. **T-3j** : faire passer un test utilisateur réel (toi + un testeur)
   sur staging.
3. **T-1j** : geler les évolutions du backend Express. Documenter le
   commit Express en prod (pour rollback) — créer un tag git
   `legacy/pre-nextjs`.
4. **T-0** :
   1. Déployer Next.js en prod (même base MySQL).
   2. Stopper l'ancien serveur Express.
   3. Mettre à jour le reverse proxy / DNS pour pointer sur le
      process Next.js (port 3000 par défaut).
   4. Vérifier `GET /api/health` → `{ ok: true }`.
   5. Vérifier 3 connexions (admin, restaurateur, client) en prod.
5. **T+24h** : surveillance des erreurs (logs Next.js, MySQL slowlog).
6. **T+7j** : promotion : déplacer le contenu de `next-app/` à la
   racine du repo, supprimer `backend/`, `index.html`, `page/`, `js/`,
   `src/`, `dist/`, `tailwind.config.js` racine, `postcss.config.js`
   racine, ancien `package.json`. Le tag `legacy/pre-nextjs` reste
   accessible si rollback historique nécessaire.

### Plan de rollback

Si un incident bloquant est détecté dans les 48h :

1. Redémarrer l'ancien backend Express (le code existe encore en
   `legacy/` ou via un tag git).
2. Reverse-proxy / DNS pointé sur l'ancien port.
3. Stopper Next.js.
4. Comme le **schéma MySQL est inchangé**, l'ancien backend reprend
   parfaitement.
5. Communiquer le post-mortem.

> **Important** : pendant la fenêtre de 7j, ne pas modifier le schéma
> MySQL. Toute migration de schéma doit attendre la fin du
> décommissionnement.

## 7. Critères de "Done"

- [ ] Matrices visuelles et fonctionnelles 100% vertes.
- [ ] Smoke test API : 24/24 endpoints conformes.
- [ ] Lighthouse Performance ≥ 80 sur `/`.
- [ ] Plan de rollback validé par l'utilisateur.
- [ ] Déploiement prod effectué et stable depuis 48h.

## 8. Dépendances

- Amont : Agents 01–07.
- Aval : aucun (agent terminal).

## Notes

- Cet agent est **le seul** à toucher la prod. Les agents 01–07
  travaillent en local/staging.
- La QA visuelle est inévitablement subjective ; documenter les
  divergences acceptées (ex. : un faux "Annuler la commande" qui ne
  faisait rien dans l'ancienne app reste un faux dans la nouvelle —
  c'est de la parité, pas une régression).
- Si l'utilisateur a tranché en faveur de la correction du bug `role
  === "restaurant"` (Q4 Overview), documenter ce changement dans le
  release note du cutover.
