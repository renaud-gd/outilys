# Outilys

**Devis, factures, contrats, cartes, courriers et calculs du quotidien — gratuits, sans compte, et qui restent chez vous.**

Site : [outilys.cloud](https://outilys.cloud)

Outilys réunit 57 outils pour particuliers et petites entreprises, adaptés à la France, la Belgique, la Suisse, le Luxembourg et le Québec : devis et factures (TVA du pays, QR code de paiement, conversion devis → acompte → facture), contrats et attestations, quittances de loyer, CV, cartes de visite, étiquettes, calendriers, feuilles d'école, et un éditeur PDF.

## Principes

- **Vos données restent sur votre appareil.** Tout est traité dans le navigateur et enregistré dans son stockage local. Aucun compte, aucun serveur applicatif, aucune mesure d'audience, aucune requête vers un autre site. Une sauvegarde complète (fichier) permet de tout exporter et de tout réimporter.
- **De vrais documents.** PDF au texte sélectionnable, export Word là où c'est utile, impression, sauts de page soignés et pages numérotées.
- **Des règles sourcées.** Chaque mention légale renvoie à une source officielle avec sa date de vérification (page « Sources »). Les modèles restent une base : ils ne remplacent pas un conseil juridique.
- **Hors ligne.** Le site s'installe comme une application et fonctionne sans connexion.

## Lancer le site sur son ordinateur

Il faut seulement [Node.js](https://nodejs.org) (version 20 ou plus). Aucune dépendance à installer.

```bash
node build.mjs          # fabrique les pages, le sitemap et le service worker
node serveur-local.mjs  # puis ouvrir http://127.0.0.1:4173
```

Avant de proposer une modification : `node verifier.mjs` (syntaxe, construction, pages et référencement). GitHub la relance à chaque envoi.

## Organisation

| Dossier ou fichier | Contenu |
| --- | --- |
| `assets/js/core.js` | Champs de formulaire, aperçu, stockage, contrôle des données, exports PDF/Word/ZIP |
| `assets/js/site.js` | Accueil, recherche, Mes documents, sauvegarde |
| `assets/js/carnet.js` | Mon carnet (contacts, import CSV et vCard) |
| `assets/js/pdf.js` | Écriture des PDF (polices intégrées) |
| `assets/js/pdfedit.js` | Éditeur PDF (pdf.js et pdf-lib, dans `vendor/`) |
| `assets/js/data.js` | Pays, taux, sources officielles |
| `assets/js/tools/*.js` | Les outils, par rubrique |
| `build.mjs`, `build-aide.mjs` | Pages par outil (titres, aide, questions fréquentes, données structurées), sitemap, manifest, service worker |
| `verifier.mjs` | Vérifications automatiques (syntaxe, pages, référencement) |
| `llms.txt` (généré) | Présentation du site pour les assistants IA |

Le code est volontairement simple : du JavaScript classique, sans framework ni étape de compilation.

## Contribuer

Les corrections sont les bienvenues, en particulier sur les règles propres à chaque pays. Voir [CONTRIBUTING.md](CONTRIBUTING.md). Pour une faille de sécurité, voir [SECURITY.md](SECURITY.md).

## Licence

Copyright © 2026 Renaud Godefroid.

Code sous licence [GNU AGPL-3.0](LICENSE) : vous pouvez l’utiliser, le modifier et le redistribuer librement ; si vous mettez en ligne une version modifiée, vous devez en publier le code sous la même licence. Les bibliothèques et polices incluses gardent leur propre licence : voir [LICENCES-TIERCES.md](LICENCES-TIERCES.md).
