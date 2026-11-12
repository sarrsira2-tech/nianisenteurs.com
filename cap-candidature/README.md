# Cap Candidature

Application SaaS d'accompagnement à la candidature (Canada, France, international), bilingue français / anglais, pensée pour un cabinet de conseil RH.

Le client importe son CV (PDF ou DOCX), colle une offre d'emploi et obtient une analyse structurée, exigence par exigence, avec des recommandations justifiées, téléchargeables en PDF et en Word.

## Ce que fait le MVP

| Fonction | État |
|---|---|
| Import de CV PDF / DOCX, extraction du texte | Fait |
| Analyse du CV au regard d'une offre : exigences démontrées, partielles, absentes | Fait |
| Recommandations priorisées, chacune avec justification et exemple | Fait |
| Indice d'adéquation explicable (formule affichée, **pas un score ATS**) | Fait |
| Téléchargement du rapport (PDF, DOCX) | Fait |
| CV optimisé, lettre de motivation, préparation d'entretien (PDF, DOCX) | Fait |
| Tableau de suivi des candidatures | Fait |
| Espace client : comptes, consentements, export JSON, suppression | Fait |
| Espace administrateur RH : activité, dossiers partagés, journal d'audit | Fait |
| Paiements, prise de rendez-vous, forfaits | Non fait — points d'extension prévus (voir plus bas) |
| Courriels (vérification d'adresse, mot de passe oublié) | Non fait — voir « Limites connues » |

## Principes de conception

**Aucune invention.** Les consignes données au modèle interdisent d'ajouter un diplôme, une expérience, une compétence ou un chiffre absent du CV ; ce qui manque devient un espace réservé `[À compléter : …]`. Deux contrôles automatiques, indépendants du modèle, complètent ces consignes :

- chaque citation du CV invoquée comme preuve est recherchée mot pour mot dans le texte du CV ; une exigence « démontrée » dont la citation est introuvable est signalée et plafonnée ;
- tout nombre présent dans un CV optimisé ou une lettre mais absent du CV d'origine est listé en tête du document, à vérifier.

Ces contrôles réduisent le risque ; ils ne l'éliminent pas. Un fait inventé sans chiffre (un intitulé de poste embelli, par exemple) peut passer. La relecture par le candidat reste obligatoire, et l'interface le dit.

**Indice explicable.** `indice = 100 × Σ(poids × crédit) ÷ Σ poids`, avec poids 3 / 2 / 1 (essentielle / importante / atout) et crédit 1 / 0,5 / 0 (démontrée / partielle / absente). Le modèle ne produit aucun score : il classe les exigences, l'application calcule (`src/lib/scoring.ts`). Le détail du calcul est affiché dans le rapport et dans les exports.

**Protection des renseignements personnels.**

- Le fichier importé est lu en mémoire et n'est jamais écrit sur disque ni en base ; seul le texte extrait est conservé.
- Texte des CV, offres, analyses, documents générés et notes sont chiffrés en AES-256-GCM avec une clé tenue hors de la base (`DATA_ENCRYPTION_KEY`).
- Isolation entre clients : toutes les lectures de contenu passent par `src/lib/data.ts`, et chaque requête est filtrée par `user_id`.
- Consentements explicites à l'inscription (traitement des données, transmission au fournisseur d'IA), horodatés et versionnés.
- Les conseillers RH ne voient le contenu d'un dossier que si le client a activé le partage ; l'accord est vérifié à chaque consultation, chaque consultation est journalisée, et le retrait coupe l'accès immédiatement.
- Suppression : par CV (emporte analyses et documents), de tous les documents, ou du compte entier, avec effet immédiat. Export JSON complet (droit d'accès et de portabilité).
- Conservation limitée : chaque CV expire après `RETENTION_DAYS` jours (180 par défaut).
- Mots de passe hachés (bcrypt, coût 12), sessions en cookie `HttpOnly` / `Secure` / `SameSite=Lax` dont seul le hachage est stocké, limitation des tentatives de connexion, en-têtes de sécurité (CSP, HSTS, `frame-ancestors 'none'`).

## Pile technique

Next.js 15 (App Router, actions serveur) · TypeScript · PostgreSQL · API Claude d'Anthropic (sorties structurées validées par schéma) · `unpdf` et `mammoth` pour l'extraction · `pdfkit` et `docx` pour les exports. Pas de framework CSS ni de service tiers autre que l'API d'IA.

```
cap-candidature/
├── db/migrations/        Schéma SQL versionné
├── scripts/              migrate · create-admin · purge
├── src/app/              Pages, actions serveur (actions.ts), routes d'export
├── src/components/       Vues du rapport et des documents
├── src/lib/ai/           Schémas, consignes, appel à l'API, moteur de démonstration
├── src/lib/              auth · crypto · data · scoring · extract · export · i18n
└── tests/                Tests unitaires (indice, citations, chiffrement, extraction)
```

## Installation locale

Prérequis : Node.js 22+, PostgreSQL 14+.

```bash
cd cap-candidature
npm install

# Base de données
createuser cap --pwprompt          # mot de passe : cap (en local)
createdb cap_candidature --owner cap

# Configuration
cp .env.example .env
# puis, dans .env :
#   DATA_ENCRYPTION_KEY=<résultat de : openssl rand -base64 32>
#   ANTHROPIC_API_KEY=<votre clé, depuis console.anthropic.com>

npm run db:migrate
npm run create-admin -- vous@exemple.com "Votre Nom" 'UnMotDePasseLong'
npm run dev                        # http://localhost:3000
```

Sans `ANTHROPIC_API_KEY`, l'application démarre en **mode démonstration** hors production : une comparaison de mots-clés remplace l'IA, et chaque écran comme chaque export le signale. Ce mode sert à tester le parcours, pas à juger la qualité de l'analyse. En production, l'absence de clé produit une erreur explicite plutôt qu'une bascule silencieuse.

Tests : `npm test` · Vérification des types : `npm run typecheck`.

## Déploiement

### Option A — Serveur avec Docker (recommandée)

Convient à un VPS (OVHcloud, Scaleway, DigitalOcean, AWS Lightsail…). Choisissez une région cohérente avec vos clients : Canada pour la Loi 25, Union européenne pour le RGPD.

```bash
git clone <dépôt> && cd <dépôt>/cap-candidature

# Secrets : générés une fois, jamais commités
{
  echo "POSTGRES_PASSWORD=$(openssl rand -hex 24)"
  echo "DATA_ENCRYPTION_KEY=$(openssl rand -base64 32)"
  echo "ANTHROPIC_API_KEY=sk-ant-..."      # votre clé
} > .env
chmod 600 .env

docker compose up -d --build       # les migrations s'appliquent au démarrage
docker compose exec app npm run create-admin -- vous@exemple.com "Votre Nom" 'UnMotDePasseLong'
```

L'application écoute sur `127.0.0.1:3000`. Placez un proxy inverse devant pour le HTTPS — indispensable : les cookies de session sont marqués `Secure`. Avec Caddy, le certificat est automatique :

```
cap-candidature.exemple.com {
    reverse_proxy 127.0.0.1:3000
}
```

Tâches planifiées (crontab du serveur) :

```
# Purge quotidienne des CV expirés et des sessions périmées
15 3 * * * cd /chemin/cap-candidature && docker compose exec -T app npm run purge
# Sauvegarde quotidienne de la base (à chiffrer et à sortir du serveur)
30 3 * * * cd /chemin/cap-candidature && docker compose exec -T db pg_dump -U cap cap_candidature | gzip > /sauvegardes/cap-$(date +\%F).sql.gz
```

Mise à jour : `git pull && docker compose up -d --build`.

### Option B — Plateforme managée (Render, Railway, Fly.io)

1. Créez une base PostgreSQL managée ; copiez son URL dans `DATABASE_URL` (avec `?sslmode=require` si exigé).
2. Créez un service web à partir du `Dockerfile` (répertoire racine : `cap-candidature`).
3. Définissez `DATA_ENCRYPTION_KEY` et `ANTHROPIC_API_KEY` dans les variables d'environnement du service.
4. Créez l'administrateur depuis la console du service : `npm run create-admin -- …`.
5. Planifiez `npm run purge` chaque jour (tâche cron de la plateforme).

Une analyse dure de 30 à 90 secondes : évitez les offres « serverless » dont les fonctions sont limitées à 10 ou 60 secondes. Sur Vercel, il faut une formule autorisant 300 secondes (`maxDuration` est déjà déclaré).

### Variables d'environnement

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Connexion PostgreSQL (obligatoire) |
| `DATA_ENCRYPTION_KEY` | Clé AES-256, 32 octets en base64 (obligatoire). **Sa perte rend les données illisibles** : conservez-en une copie dans un gestionnaire de secrets, séparément des sauvegardes de la base. |
| `ANTHROPIC_API_KEY` | Clé de l'API Claude (obligatoire en production) |
| `ANTHROPIC_MODEL` | Modèle utilisé (défaut : `claude-opus-5-5`) |
| `AI_PROVIDER` | `mock` force le moteur de démonstration |
| `RETENTION_DAYS` | Durée de conservation d'un CV (défaut : 180) |
| `MONTHLY_AI_QUOTA` | Analyses + documents par compte et par mois (défaut : 30) |

## Limites connues

À traiter avant une ouverture commerciale ; aucune n'est masquée par l'interface.

1. **Appel réel à l'IA non exécuté pendant le développement.** Aucune clé d'API n'était disponible : le code d'appel est vérifié par le compilateur contre les types du SDK officiel, et tout le reste du parcours a été testé avec le moteur de démonstration. La première analyse réelle est donc le premier test de cette intégration.
2. **Pas d'envoi de courriels.** Ni vérification de l'adresse à l'inscription, ni « mot de passe oublié ». Un client qui perd son mot de passe ne peut pas le récupérer seul. C'est le premier manque à combler (service SMTP ou API transactionnelle).
3. **PDF scannés.** Un CV sous forme d'image ne contient pas de texte : il est refusé avec un message explicite. Pas d'OCR.
4. **Mise en page du CV invisible.** L'analyse porte sur le texte extrait ; colonnes, tableaux et graphismes ne sont pas évalués, et un CV en deux colonnes peut être extrait dans un ordre imparfait.
5. **Limiteur de tentatives en mémoire.** Correct pour une instance unique ; à déplacer vers Redis ou PostgreSQL si l'application tourne sur plusieurs instances.
6. **Isolation applicative.** La séparation des clients repose sur le filtrage systématique par `user_id`. Le durcissement suivant est la sécurité au niveau des lignes de PostgreSQL (RLS).
7. **Exports PDF en jeu de caractères latin.** Français et anglais complets ; un nom en caractères non latins est translittéré ou remplacé dans le PDF (l'export Word n'a pas cette limite).
8. **Politique de confidentialité.** Le texte fourni est un modèle. Il doit être validé par un juriste, complété (identité du responsable, coordonnées, sous-traitants, transferts hors pays) et accompagné des démarches propres à chaque juridiction : évaluation des facteurs relatifs à la vie privée au Québec, registre des traitements et accord de sous-traitance avec le fournisseur d'IA en Europe.
9. **Qualité de l'analyse non mesurée.** Les consignes et les garde-fous sont en place, mais aucun jeu d'évaluation ne mesure la justesse des classements sur de vrais couples CV / offre. Avant de facturer, faites relire une trentaine d'analyses par un conseiller RH.
10. **Image Docker non construite pendant le développement** (pas de démon Docker dans l'environnement de travail). Le build Next.js de production, lui, a été exécuté et testé.

## Points d'extension

- **Forfaits et paiements** : la colonne `users.plan` et `src/lib/quota.ts` portent déjà un plafond par forfait. Il reste à brancher Stripe (Checkout + webhook qui met à jour `plan`).
- **Rendez-vous de coaching** : une table `appointments (user_id, advisor_id, starts_at, status)` et une page dédiée ; l'accès du conseiller au dossier s'appuie sur le consentement de partage existant.
- **Autres langues** : ajouter un dictionnaire dans `src/lib/i18n/` ; le typage signale toute clé manquante.
