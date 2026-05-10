# Agent 01 — Scaffolding & Tooling

> **Décisions verrouillées** : projet en **JavaScript** (pas TypeScript), Next.js
> App Router, sous-dossier `next-app/` pendant la migration.

## Rôle

Initialiser le projet Next.js dans `next-app/`, installer les
dépendances, câbler les variables d'environnement et les scripts NPM.
Aucun code métier n'est écrit ici : c'est la fondation que les autres
agents consomment.

## Inputs

- Le repo existant à `c:\Users\GHANOUU\Desktop\multi-resataurent-project\`.
- Les variables d'env actuellement utilisées par le backend Express
  (DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, JWT_SECRET, PORT).

## Outputs

- Un dossier `next-app/` à la racine du repo, contenant un projet
  Next.js fonctionnel.
- `package.json` avec dépendances et scripts.
- `.env.local` (non commité) + `.env.example` (commité).
- `next.config.js`, `jsconfig.json`, `eslint.config.mjs`.

## Étapes

### 1. Initialisation

```powershell
# Depuis la racine du repo (multi-resataurent-project)
npx create-next-app@latest next-app `
  --js `
  --app `
  --tailwind `
  --eslint `
  --src-dir=false `
  --import-alias "@/*"
cd next-app
```

> Si la version stable récente embarque Turbopack par défaut, conserver
> Turbopack pour `next dev` mais utiliser le bundler stable pour `next
> build` jusqu'à validation.

### 2. Dépendances

```powershell
npm install mysql2 jsonwebtoken bcryptjs jose zod
```

Justifications :
- `mysql2` : driver MySQL avec `Promise` API (déjà utilisé par l'app).
- `jsonwebtoken` : disponible si besoin côté Node ; pour signer/vérifier
  on privilégie **`jose`** car compatible Edge runtime
  (`middleware.js`).
- `jose` : signature + vérification JWT en runtime Node **et** Edge.
- `bcryptjs` : compatibilité totale avec les hashes existants en base.
- `zod` : validation runtime des bodies POST/PATCH.

### 3. Variables d'environnement

Créer `next-app/.env.example` :

```
# MySQL — identique à l'ancien backend
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=multi_restaurant

# JWT
JWT_SECRET=change_me_please
JWT_EXPIRES_IN=7d

# Cookie de session
SESSION_COOKIE_NAME=lpb_session
NODE_ENV=development
```

Créer `next-app/.env.local` (non commité) avec les valeurs réelles.

`.env.local` est déjà inclus dans le `.gitignore` généré par
`create-next-app`.

### 4. Scripts NPM

Dans `next-app/package.json`, vérifier les scripts :

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start -p 3000",
    "lint": "next lint"
  }
}
```

(Pas de `typecheck` puisque le projet est en JS.)

### 5. Structure des dossiers

À la fin de cet agent, l'arborescence doit être :

```
next-app/
  app/
    layout.jsx          # généré par create-next-app, intact
    page.jsx            # page d'accueil par défaut, intacte
    globals.css
  public/
  next.config.js
  jsconfig.json
  eslint.config.mjs
  postcss.config.mjs
  tailwind.config.js
  package.json
  .env.example
  .env.local
```

Créer en plus, vides ou avec un placeholder, les dossiers que les autres
agents rempliront :

```
next-app/
  app/api/
  components/
  lib/
```

### 6. `next.config.js` — éléments à ajouter

```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Empêche `mysql2` et `bcryptjs` d'être bundlés pour le client
  serverExternalPackages: ["mysql2", "bcryptjs"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      // Ajouter d'autres CDN d'images selon les `image_url` en base
    ],
  },
};

module.exports = nextConfig;
```

### 7. `jsconfig.json` — alias

Si `create-next-app` ne le génère pas (en mode JS sans `--ts`), créer :

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": { "@/*": ["./*"] }
  }
}
```

Cela active l'autocomplétion VS Code pour les imports `@/lib/db`,
`@/components/layout/Header`, etc.

## Critères de "Done"

- [ ] `cd next-app && npm run dev` démarre sans erreur sur
      `http://localhost:3000`.
- [ ] `npm run build` aboutit sans erreur.
- [ ] `npm run lint` aboutit sans erreur (warnings tolérés).
- [ ] Les dossiers `app/api/`, `components/`, `lib/` existent.
- [ ] `.env.example` est présent et commité ; `.env.local` est ignoré.
- [ ] **Checkpoint 1 atteint** (cf. Overview §7).

## Dépendances en aval

Tous les autres agents (02–08) attendent que cet agent ait terminé.

## Notes

- Ne **pas** copier l'ancien `package.json` racine. Les anciennes
  dépendances (`express`, `cors`, `dotenv`) ne sont plus nécessaires :
  Next.js gère le serveur, le CORS (même origine), et les variables
  d'environnement.
- L'ancien `tailwind.config.js` et `src/input.css` seront repris par
  l'Agent 02, ne pas y toucher ici.
