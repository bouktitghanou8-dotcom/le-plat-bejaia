# Bugs ouverts — à traiter par le prochain agent

> Identifiés lors du sweep QA du 2026-05-04 (post Agent 08). Stack : Next.js 16.2.4 + React 19 + Tailwind v3 + MySQL 8.4. Tous les ports d'endpoint API sont conformes à Express d'origine ; les bugs ci-dessous sont **soit nouveaux** (régressions liées au portage), **soit hérités** d'Express mais désormais facilement exploitables via curl direct.

---

## Bug #1 — `/restaurants/[id]` crash en 500 sur id non numérique

**Sévérité : HAUTE** — UX cassée, easy crash via URL forgée.

### Reproduction
```powershell
Invoke-WebRequest "http://localhost:3000/restaurants/abc" -UseBasicParsing
# → 500 (Next.js error page)

Invoke-WebRequest "http://localhost:3000/api/restaurants/abc/menu" -UseBasicParsing
# → 500
```

### Cause
- [next-app/app/(public)/restaurants/[id]/page.jsx:9](next-app/app/(public)/restaurants/[id]/page.jsx#L9) : `const rid = Number(id);` retourne `NaN` quand `id` n'est pas numérique.
- Même pattern dans [next-app/app/api/restaurants/[id]/menu/route.js:6](next-app/app/api/restaurants/[id]/menu/route.js#L6).
- `mysql2` rejette `NaN` comme paramètre de requête → throw → Next renvoie 500.

### Fix proposé
Valider que `id` est un entier positif dès l'entrée du Server Component / Route Handler. Si invalide, renvoyer la page "Restaurant introuvable" (200) ou un 404 propre, pas un 500.

```js
const rid = Number(id);
if (!Number.isInteger(rid) || rid <= 0) {
  // page : return <FallbackUI />
  // route : return NextResponse.json([], { status: 200 });
  //   ou   return NextResponse.json({ message: "Restaurant introuvable." }, { status: 404 });
}
```

À appliquer aussi aux autres routes dynamiques `[id]` qui font `Number(id)` directement :
- `app/(client)/confirmation/[id]/page.jsx`
- `app/(client)/suivi/[id]/page.jsx`
- `app/api/admin/restaurants/[id]/route.js`
- `app/api/admin/orders/[id]/status/route.js`
- `app/api/admin/users/[id]/role/route.js`
- `app/api/restaurant/menu-items/[id]/route.js`

---

## Bug #2 — `/paiement` envoie une commande "cross-restaurant" si le panier mélange plusieurs restos

**Sévérité : HAUTE** — vrai bug logique, données incohérentes en base.

### Reproduction
1. Aller sur `/restaurants/1` → ajouter un plat au panier.
2. Aller sur `/restaurants/2` → ajouter un autre plat au panier.
3. Aller sur `/paiement` → soumettre.
4. La ligne créée dans `orders` aura `restaurant_id = 1` (le 1er du panier), mais ses `order_items` contiendront le `menu_item` du resto 2.

### Cause
[next-app/app/(client)/paiement/page.jsx:34](next-app/app/(client)/paiement/page.jsx#L34) :
```js
const restaurantId = items[0].restaurantId;
```
Aucun check que tous les items partagent le même `restaurantId`.

### Fix proposé
**Option A (recommandée — UX)** : à la sortie du panier, refuser le checkout si les items viennent de plusieurs restos.
```js
const restoIds = new Set(items.map(x => x.restaurantId));
if (restoIds.size > 1) {
  setError("Votre panier contient des articles de plusieurs restaurants. Videz le panier pour passer une commande.");
  return;
}
```

**Option B (côté API, défense en profondeur)** : voir Bug #4 — l'API doit vérifier que chaque `menuItemId` appartient bien au `restaurantId` du body.

Idéalement, faire les deux.

---

## Bug #3 — `POST /api/orders` accepte un menu_item dont `is_available=0`

**Sévérité : MOYENNE** — UX bloque côté browser (bouton "Ajouter" disabled), mais l'API ne valide pas → exploitable via curl.

### Reproduction
1. Restaurateur désactive un plat (PATCH `/api/restaurant/menu-items/:id` avec `is_available:false`).
2. Client envoie directement `POST /api/orders` avec ce `menuItemId` → **201 created**.

### Cause
[next-app/app/api/orders/route.js:39-50](next-app/app/api/orders/route.js#L39-L50) : la requête `SELECT id, price FROM menu_items WHERE id = ?` ne filtre pas par `is_available = 1`.

### Fix proposé
```sql
SELECT id, price FROM menu_items WHERE id = ? AND is_available = 1
```
Si `r` est `null` → throw `"Article indisponible."` (au lieu de `"Article introuvable."`).

> Parité Express : Express ne validait pas non plus, mais c'est un correctif de robustesse à appliquer maintenant qu'on a la transaction.

---

## Bug #4 — `POST /api/orders` accepte un menu_item d'un AUTRE restaurant que celui de `restaurantId`

**Sévérité : MOYENNE** — données incohérentes possibles, lié au Bug #2.

### Reproduction
```json
POST /api/orders
{
  "restaurantId": 1,
  "items": [{ "menuItemId": <id d'un plat du resto 8>, "quantity": 1 }]
}
```
→ **201 created** ; commande créée avec `restaurant_id=1` mais `order_items.menu_item_id` pointe sur un plat du resto 8.

### Cause
[next-app/app/api/orders/route.js:39-46](next-app/app/api/orders/route.js#L39-L46) : aucun check `WHERE restaurant_id = ?`.

### Fix proposé
```sql
SELECT id, price FROM menu_items WHERE id = ? AND restaurant_id = ? AND is_available = 1
```
Avec params `[it.menuItemId, parsed.data.restaurantId]`. Si `null`, throw `"Article introuvable dans ce restaurant."`.

Combine ce fix avec le Bug #3 — une seule requête couvre les deux cas.

---

## Bug #5 — `CartProvider.add()` merge par `name` uniquement

**Sévérité : MINEURE** — surface étroite mais incorrect par construction.

### Reproduction
1. Ajouter "Pizza Margherita" du resto 1 (prix 800).
2. Ajouter "Pizza Margherita" du resto 5 (prix 1200, `menuItemId` différent).
3. Le panier n'a qu'**une seule ligne** : qty=2, `menuItemId` du 1er ajouté.

### Cause
[next-app/components/cart/CartProvider.jsx:25-47](next-app/components/cart/CartProvider.jsx#L25-L47) :
```js
const i = prev.findIndex((x) => x.name === item.name);
```

### Fix proposé
Merge par `(menuItemId, restaurantId)` plutôt que `name` :
```js
const i = prev.findIndex(
  (x) => x.menuItemId === item.menuItemId && x.restaurantId === item.restaurantId
);
```

Si après le fix du Bug #2 on impose un seul resto par panier, `restaurantId` devient redondant — mais le check sur `menuItemId` reste préférable à `name`.

⚠️ Vérifier la rétrocompatibilité : les paniers existants en `localStorage["cartItems"]` n'ont pas forcément `menuItemId` rempli (ajouts antérieurs au portage). Garder un fallback sur `name` ou clear le panier au déploiement.

---

## Bug #6 — Validation longueur mot de passe : UI exige 6 chars, API accepte 1

**Sévérité : MINEURE** — sécurité faible, contournable via curl direct.

### Reproduction
- Via UI `/inscription` : le bouton refuse `password.length < 6` (validation côté client dans la page).
- Via curl : `POST /api/auth/register {"name":"x","email":"a@b.c","password":"x"}` → **201 créé** avec un mot de passe de 1 caractère.

### Cause
[next-app/app/api/auth/register/route.js:9](next-app/app/api/auth/register/route.js#L9) :
```js
password: z.string().min(1),
```
La spec d'origine d'Agent 04 utilise `min(1)` pour ne pas casser la parité Express. Mais l'UI client est plus stricte.

### Fix proposé
Aligner le serveur sur l'UI :
```js
password: z.string().min(6, "Mot de passe minimum 6 caractères."),
```
Et renvoyer le message d'erreur français du zod result :
```js
if (!parsed.success) {
  return NextResponse.json(
    { message: parsed.error.issues[0]?.message || "Nom, email et mot de passe requis." },
    { status: 400 }
  );
}
```

Idem pour `POST /api/admin/users` qui a le même schéma.

---

## Observations de parité (PAS des bugs — confirmer avant tout fix)

Ces comportements sont volontairement préservés depuis Express. Les modifier = changer le comportement utilisateur — exige confirmation produit.

| # | Zone | Comportement actuel | Décision spec |
|---|---|---|---|
| P1 | `/historique` | Bouton "Annuler la commande" = feedback visuel pur, aucune API. Statut DB inchangé. | Parité avec `acc.js` legacy. |
| P2 | `/avis/[id]` | Form ne persiste pas. | API `/api/reviews` hors périmètre (Q10 Overview). |
| P3 | `/profil` | Champs nom/téléphone readOnly. | Pas d'endpoint `PATCH /api/users/me` dans cette migration. |
| P4 | `PATCH /api/admin/orders/[id]/status` | Aucune machine à états : `delivered → cancelled → pending` accepté. | Parité Express. |
| P5 | `GET /api/restaurants/[id]/menu` | Ne filtre pas par `is_active=1` ; un resto désactivé garde son menu accessible publiquement. | Parité Express. |

---

## Note technique — quirk Turbopack à surveiller

Lors du sweep QA, après une rotation du `JWT_SECRET` dans `.env.local`, **toutes les routes API à segment dynamique `[id]`** ont commencé à renvoyer 404 alors que le code source était correct. Un cold-restart de `npm run dev` a résolu le problème.

À mentionner dans le runbook ops : si quelqu'un édite `.env.local` ou modifie un fichier `route.js` dans une dynamic segment, **redémarrer `next dev`** (pas seulement HMR). Pas un bug à fixer côté code, mais à connaître.

---

## Tests passants à préserver lors des fix

Avant de toucher au code, vérifier que le test sweep complet passe encore après chaque correctif :

```powershell
cd next-app
npm run build  # doit rester clean (30 routes)
npm run lint   # 0 errors, ~7 warnings <img>/font expected
```

Et le sweep API live (voir [docs/migration/qa-checklist.md §3](docs/migration/qa-checklist.md)) doit rester à 24/24 ✅.

**Bug-fixes déjà appliqués en migration** (ne pas régresser) :
- `PATCH /api/admin/orders/[id]/status` : test `role === "restaurateur"` (corrigé du typo Express `"restaurant"`).
- `PATCH /api/admin/users/[id]/role` : enum `["admin","restaurateur","client"]` (corrigé du typo Express `"restaurant"`).

Voir [docs/migration/qa-checklist.md §9](docs/migration/qa-checklist.md) pour les release notes complètes.

---

*Généré le 2026-05-04 lors du sweep bug-hunt post-cutover-prep.*
