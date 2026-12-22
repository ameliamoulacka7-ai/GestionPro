# GESTIONPRO

Application web de gestion commerciale en français, devise XAF.

## Modules inclus dans cette base de travail
- Tableau de bord et indicateurs
- Catalogue produits et stocks, alertes et export CSV
- Enregistrement de ventes de démonstration et décrément de stock local
- Dépenses, clients, fournisseurs, employés, boutiques et commandes
- Rapports synthétiques

## Démarrer en local

```bash
npm install
npm run dev
```

## Connexion Supabase
1. Créer un projet Supabase.
2. Copier `.env.example` vers `.env.local`.
3. Renseigner `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`.
4. Examiner puis appliquer `supabase/schema.sql` dans l'éditeur SQL Supabase.

**Important :** l'interface actuelle est un socle de démonstration. Les données sont stockées dans le navigateur (`localStorage`) et ne sont pas partagées entre appareils. La présence des variables Supabase ne suffit pas à activer l'authentification ni la persistance distante. Ne pas utiliser avec de vraies données clients avant l'implémentation et les tests de l'authentification, des opérations transactionnelles, des règles RLS et des autorisations par rôle. Ne pas publier de clé `service_role`.

## Publication GitHub Pages
Le workflow de déploiement est fourni dans `.github/workflows/deploy.yml` (à ajouter avant activation). Pour une configuration Pages plus simple, utiliser une action de build Vite et définir `base` selon le nom du dépôt si le site est publié sous `/<repo>/`.
