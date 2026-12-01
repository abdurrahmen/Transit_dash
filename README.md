# Transit DZ — Système de Gestion de Dédouanement Algérien

Transit DZ est une plateforme SaaS multi-tenant conçue spécifiquement pour les commissionnaires en douane et transitaires algériens. Elle assure la traçabilité complète des dossiers de dédouanement (maritime, aérien, terrestre), la conformité réglementaire (Code des Douanes Algérien, D10, BAD), la gestion documentaire sécurisée et le contrôle d'accès multi-rôles granulaire (RBAC).

---

## 🚀 Guide d'Installation Rapide (≤ 10 Étapes)

Suivez ces 9 étapes simples pour configurer et lancer le projet en environnement de développement ou de production :

### 1. Cloner le projet et installer les dépendances
```bash
git clone <repository-url> transit_dash
cd transit_dash
pnpm install
```

### 2. Configurer les variables d'environnement
Créez un fichier `.env.local` à la racine du projet :
```bash
cp .env.example .env.local
```
Renseignez vos clés de projet Supabase :
```ini
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. Exécuter les migrations de base de données
Ouvrez l'éditeur SQL de votre projet Supabase (**SQL Editor**) et exécutez le script consolidé :
- Copiez et exécutez l'intégralité du fichier [`queries/_all.sql`](file:///home/fuzz/Desktop/real_projects/full_stack/transit_dash/queries/_all.sql).
*(Alternativement, exécutez les fichiers `000_*.sql` à `015_*.sql` dans l'ordre numérique).*

### 4. (Optionnel) Charger les données de démonstration
Pour tester immédiatement l'application avec des données réalistes de dédouanement algérien (clients importateurs, dossiers sur les 9 étapes, conteneurs, autorisations et BAD) :
- Exécutez le script [`queries/090_demo_seed.sql`](file:///home/fuzz/Desktop/real_projects/full_stack/transit_dash/queries/090_demo_seed.sql) dans l'éditeur SQL Supabase.

### 5. Vérifier la conformité de la base de données
Vérifiez que toutes les politiques de sécurité (RLS) et fonctions RPC sont en place :
- Exécutez [`queries/098_verify.sql`](file:///home/fuzz/Desktop/real_projects/full_stack/transit_dash/queries/098_verify.sql) dans le SQL Editor. Toutes les assertions doivent correspondre aux résultats attendus (0 tables sans RLS, bucket documents privé, 6 rôles, 28 permissions).

### 6. Configurer l'authentification Supabase
Dans votre console Supabase (**Authentication -> Providers**) :
- Activez le fournisseur **Email**.
- *(Développement local)* Désactivez temporairement **Confirm email** pour une connexion immédiate sans envoi d'email SMTP.

### 7. Lancer le serveur de développement
```bash
pnpm dev
```
L'application est disponible sur [http://localhost:3000](http://localhost:3000).

### 8. Créer votre premier compte d'entreprise (Cabinet Transitaire)
- Rendez-vous sur `http://localhost:3000/register` et créez votre compte administrateur.
- Suivez le flux d'accueil (`/onboarding`) pour renseigner le nom du cabinet, NIF, NIS, RC et adresse à Alger, Oran, etc. Le créateur se voit automatiquement attribuer le rôle **Gérant / Direction (Owner)**.

### 9. Valider la suite de tests et de qualité
```bash
pnpm test          # 133 tests unitaires et d'intégration Vitest
pnpm typecheck     # Validation stricte TypeScript
pnpm eslint        # Audit ESLint (0 erreur, 0 avertissement)
pnpm build         # Compilation Next.js Turbopack pour production
```

---

## 🏗️ Architecture Technique

- **Framework Web**: [Next.js 16](https://nextjs.org/) (App Router, Server Components par défaut, Turbopack)
- **Interface Utilisateur**: [React 19](https://react.dev/), [Tailwind CSS v4](https://tailwindcss.com/), Radix UI / Shadcn UI
- **Base de Données & Sécurité**: [Supabase](https://supabase.com/) (PostgreSQL 15+, Row-Level Security stricte, RPCs SECURITY DEFINER, Storage chiffré privé)
- **Internationalisation (i18n)**: [next-intl](https://next-intl-docs.vercel.app/) avec support bilingue intégral **Français** / **Arabe (العربية)** et inversion bidirectionnelle RTL/LTR fluide.
- **Thèmes**: Mode Clair & Sombre adaptatif avec tokens CSS natifs sans flash de rendu (FOUC).
- **Validation & Formats**: Zod 4, date-fns (fuseau `Africa/Algiers`), libphonenumber-js (+213 Algérie).

---

## 📦 Matrice des Rôles et Permissions (RBAC)

La sécurité est régie au niveau base de données (PostgreSQL RLS) et appliquée dans les Server Components :

| Code Rôle | Intitulé | Description & Privilèges |
| :--- | :--- | :--- |
| **`owner`** | Gérant / Direction | Accès absolu : gestion du cabinet, facturation, délégations de signature, audit. |
| **`admin`** | Administrateur Système | Gestion des utilisateurs, rôles, configurations et règles métier du cabinet. |
| **`declarant`** | Déclarant en Douane | Dépôt de déclarations D10, gestion des circuits douaniers (Vert/Orange/Rouge). Exige la signature agréée pour le dépôt. |
| **`operations`** | Agent d'Opérations | Création et suivi des dossiers de dédouanement, téléversement de documents, gestion des conteneurs. |
| **`billing`** | Comptabilité / Facturation | Consultation financière, facturation, bons à délivrer (BAD) et clôture des dossiers. |
| **`viewer`** | Consultation | Accès en lecture seule aux dossiers et aux délais. |

---

## ⚖️ Conformité Réglementaire Algérienne

1. **Parcours des 9 Étapes du Dédouanement**:
   `pre_arrival` (Pré-arrivée) ➔ `arrived` (Arrivé au port) ➔ `documents_ready` (Dossier complet) ➔ `declaration_in_progress` (Saisie D10) ➔ `declaration_lodged` (Déclaration déposée) ➔ `customs_inspection` (Contrôle / Visite) ➔ `duties_paid` (Droits et taxes liquidés) ➔ `exit_voucher` (Bon à enlever - BAE) ➔ `delivery_invoicing` (Livraison & Facturation).
2. **Circuits Douaniers Algériens**:
   - 🟢 **Vert**: Admission pour conforme (dédouanement accéléré).
   - 🟠 **Orange**: Contrôle documentaire approfondi.
   - 🔴 **Rouge**: Visite physique des marchandises au port/magasin cale.
3. **Bon à Délivrer (BAD)**: Règle métier bloquante empêchant le dépôt de déclaration sans BAD consigné si la règle est activée.
4. **Délais Légaux**: Surveillance automatique des 21 jours de séjour portuaire (délai de franchise avant magasinage/dépôt d'office) et du délai légal de 8 jours pour la déclaration en détail.
5. **Identifiants Légaux Algériens**: Contrôle de validité des NIF (15 chiffres), NIS, RC et Agrément Douane.

---

## 🛠️ Commandes Utiles

```bash
pnpm dev           # Démarre le serveur de développement Turbopack
pnpm build         # Compile l'application pour la production
pnpm start         # Démarre le serveur de production
pnpm test          # Exécute la suite de tests Vitest (133 tests)
pnpm test:watch    # Exécute Vitest en mode interactif
pnpm typecheck     # Vérification des types TypeScript
pnpm eslint        # Linter de code
pnpm sql:bundle    # Re-génère queries/_all.sql à partir des scripts unitaires
```

---

## 🔒 Sécurité et En-têtes HTTP

L'application intègre en production les en-têtes HTTP de sécurité stricts configurés dans `next.config.ts` :
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- Stockage Supabase privé : fichiers téléchargeables uniquement via des URLs signées temporaires après vérification des permissions RLS.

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
