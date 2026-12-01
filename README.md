# Transit DZ — Plateforme de gestion pour commissionnaires en douane (Algérie)

Transit DZ est une application web multi-tenant destinée aux commissionnaires en douane et transitaires algériens. La **v1 couvre exclusivement le fret maritime à l'importation** : suivi des dossiers sur 9 étapes linéaires, gestion documentaire sécurisée, autorisations préalables, déclaration en détail (D10), circuits douaniers, délais réglementaires, débours, simulateur de droits/taxes et piste d'audit.

---

## Installation et démarrage rapide

### 1. Cloner le dépôt et installer les dépendances

Prérequis : Node.js 20+ et `pnpm` (`pnpm@12.22.0`, déclaré via `packageManager` dans `package.json`).

```bash
git clone <repository-url> transit_dash
cd transit_dash
pnpm install
```

### 2. Configurer les variables d'environnement

Copiez le modèle `.env.example` vers `.env.local` :

```bash
cp .env.example .env.local
```

Renseignez les **deux** variables Supabase dans `.env.local` :

```ini
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key-here
```

> **Sécurité :** l'application n'utilise **aucune clé `service_role`**. Tous les accès aux données passent par la clé publique (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`), les politiques PostgreSQL Row-Level Security (RLS) et des fonctions RPC `SECURITY DEFINER` exécutées sous la session de l'utilisateur authentifié.

### 3. Exécuter les migrations SQL dans Supabase

Dans le **SQL Editor** de votre projet Supabase :

- **Schéma de base (recommandé en production) :** exécutez dans l'ordre numérique les fichiers `queries/000_extensions_schemas.sql` à `queries/015_storage.sql`, puis `queries/092_file_debours.sql`.
- **Script consolidé :** le fichier `queries/_all.sql` regroupe tous les fichiers numérotés de `queries/` (généré par `pnpm sql:bundle`). Vous pouvez l'exécuter directement pour initialiser un environnement complet, en gardant à l'esprit qu'il inclut aussi les scripts `090_demo_seed.sql`, `091_seed_demurrage_containers.sql` et `098_verify.sql`.
- **Données de démonstration (optionnel, après création du premier cabinet) :** exécutez `queries/090_demo_seed.sql` puis `queries/091_seed_demurrage_containers.sql` pour peupler des clients, dossiers, conteneurs, autorisations et débours réalistes.
- **Vérification en lecture seule :** exécutez `queries/098_verify.sql` pour contrôler la couverture RLS, le bucket privé `documents`, les 6 rôles, les 28 permissions et le verrouillage `anon`.

### 4. Configurer Supabase Auth

Activez le fournisseur **Email** dans **Authentication → Providers**, définissez une longueur minimale de mot de passe de **10 caractères** dans **Authentication → Providers → Email / Password settings**, et appliquez la section [Supabase Auth setup](#supabase-auth-setup) ci-dessous.

### 5. Lancer l'application en développement

```bash
pnpm dev
```

L'application est accessible sur http://localhost:3000.

### 6. Créer le premier compte et le cabinet

1. Ouvrez `/register` et créez votre compte (mot de passe de 10 caractères minimum).
2. Confirmez votre adresse e-mail via le lien `/auth/confirm` (ou connectez-vous directement si la confirmation e-mail est désactivée en développement local).
3. Complétez l'assistant `/onboarding` (nom du cabinet, NIF, NIS, RC, adresse, wilaya). Le créateur reçoit automatiquement le rôle **`owner`** (Propriétaire).

### 7. Vérifier la qualité locale

```bash
pnpm typecheck   # Génération des types de routes Next.js + tsc --noEmit
pnpm lint        # ESLint (0 erreur, 0 avertissement)
pnpm test        # Suite Vitest (29 fichiers, 213 tests)
pnpm build       # Build de production Next.js
```

---

## Architecture technique

- **Framework :** Next.js 16 (`16.4.6`, App Router, Server Components par défaut, Turbopack, `proxy.ts`)
- **UI :** React 19 (`19.3.0`), Tailwind CSS v4 (`4.3.3`), Radix UI, Lucide Icons, Sonner
- **Base de données & Auth :** Supabase (`@supabase/ssr`, `@supabase/supabase-js`) avec RLS stricte, fonctions RPC PostgreSQL et stockage privé via URLs signées (60 s) avec journalisation obligatoire des téléchargements
- **Internationalisation :** `next-intl` bilingue **Français (`fr`, LTR)** / **Arabe (`ar`, RTL)** avec 1 593 clés synchronisées, pluriels arabes complets et propriétés CSS logiques uniquement
- **Validation & formats :** Zod 4, `date-fns`, `libphonenumber-js` (+213), fuseau horaire `Africa/Algiers` (`lib/format`)

---

## Rôles et permissions (RBAC)

Le code applicatif ne teste jamais le nom d'un rôle directement : chaque écran, widget et action vérifie l'une des **28 permissions** (`lib/domain/permissions.ts`) calculées par la base de données pour les **6 rôles** (`lib/domain/roles.ts`) :

| Clé du rôle | Intitulé (FR) | Responsabilités principales |
| :--- | :--- | :--- |
| `owner` | Propriétaire | Administration complète du cabinet, équipe, rôles, délégations de signature, règles métier, checklists, audit. |
| `chef_declarant` | Chef déclarant | Supervision de tous les dossiers, affectation, changement d'étapes, vérification documentaire, préparation et signature des déclarations, clôture. |
| `declarant` | Déclarant | Gestion des dossiers assignés, documents, autorisations, préparation et signature des déclarations (si habilité). |
| `documentation_clerk` | Agent de documentation | Suivi des clients, téléversement et contrôle des pièces documentaires, suivi des autorisations. |
| `port_agent` | Agent de port | Suivi opérationnel portuaire (arrivée navire, BAD, conteneurs, visites, enlèvement). |
| `accountant` | Comptable | Consultation des dossiers et clients, suivi des débours et facturation, clôture. |

---

## Workflow maritime (v1) et règles métier

La v1 gère exclusivement le **fret maritime à l'importation** à travers **9 étapes linéaires** (`lib/domain/stages.ts`) :

1. `pre_domiciliation` — Pré-domiciliation
2. `shipment` — Expédition
3. `arrival` — Arrivée
4. `delivery_order` — Bon à délivrer (BAD)
5. `declaration` — Déclaration en détail
6. `inspection` — Circuit et visites (Vert / Orange / Rouge)
7. `duties` — Droits et taxes
8. `release` — Mainlevée et enlèvement
9. `delivery_invoicing` — Livraison et facturation

**Règles métier configurables par cabinet** (valeurs par défaut dans `lib/domain/rules.ts`) :

- Fenêtre de dépôt de déclaration (`declaration_window_days`) : **21 jours**
- Séjour en dépôt temporaire (`temporary_storage_days`) : **21 jours**
- Enlèvement après mainlevée (`removal_after_release_days`) : **15 jours**
- Seuil d'alerte échéances (`deadline_warning_days`) : **3 jours**
- Seuil d'alerte autorisations (`authorisation_warning_days`) : **15 jours**
- Préavis notification douane annulation d'habilitation (`delegate_notice_days`) : **8 jours**
- Exigence du BAD avant dépôt (`bad_required_before_declaration`) : **activée** à partir du `2026-09-21` (`bad_required_from`)
- Préparation par un déclarant non signataire (`undeclared_may_prepare`) : **autorisée**
- Préfixe de numérotation des dossiers (`file_number_prefix`) : **`DT`**

---

## Scripts npm / pnpm

Définis dans `package.json` :

```bash
pnpm dev          # Démarre le serveur de développement Next.js
pnpm build        # Compile l'application pour la production
pnpm start        # Démarre le serveur de production
pnpm lint         # Exécute ESLint sur le projet
pnpm typecheck    # Exécute next typegen && tsc --noEmit
pnpm test         # Exécute la suite de tests Vitest
pnpm format       # Formate le dépôt avec Prettier
pnpm sql:bundle   # Regénère queries/_all.sql à partir des scripts numérotés de queries/
```

---

## Sécurité et en-têtes HTTP

Configurés dans `next.config.ts` et `lib/supabase/proxy.ts` :

- `poweredByHeader: false` (supprime l'en-tête `X-Powered-By`)
- `Strict-Transport-Security: max-age=63072000; includeSubDomains`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- Vérification des jetons via `getClaims()` dans le proxy (échec fermé si les variables Supabase manquent) et validation stricte des redirections internes (`safeNextPath`)
- Téléchargement des documents via URL signée valable 60 secondes avec échec fermé (`503`) si la journalisation d'accès échoue

---

## Supabase Auth setup

Configurez **Authentication → URL Configuration** et **Authentication → Email Templates** dans votre tableau de bord Supabase afin que les liens de confirmation et de réinitialisation passent par `/auth/confirm` :

### URL Configuration

- **Site URL** : votre domaine de production (ex. `https://app.votre-domaine.dz`).
- **Redirect URLs** (liste blanche) :
  - `http://localhost:3000/**`
  - `https://app.votre-domaine.dz/**`

### Email Templates

Utilisez la forme `token_hash` dans les modèles d'e-mails Supabase :

- **Confirm signup** :
  ```text
  {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup&next=/dashboard
  ```
- **Reset password** :
  ```text
  {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password
  ```
