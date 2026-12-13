# Contribuer à Outilys

Merci de votre aide ! Quelques règles simples pour garder le site fiable.

## Signaler un problème

Ouvrez une *issue* en indiquant l'outil, le pays choisi, ce que vous attendiez et ce que vous obtenez. Une capture d'écran aide beaucoup. **N'y mettez jamais de vraies données personnelles** (noms de clients, IBAN, adresses) : remplacez-les par des exemples.

## Corriger une règle juridique ou un taux

C'est la contribution la plus précieuse. Joignez toujours **une source officielle** (administration, journal officiel, texte de loi) et sa date. Les sources sont déclarées dans `assets/js/data.js` ; les points affichés sous chaque outil sont dans la fonction `legal` de l'outil (`assets/js/tools/*.js`). Sans source officielle, la modification ne peut pas être acceptée.

## Proposer du code

1. Pas de framework, pas de dépendance externe, pas de requête vers un autre site : tout doit fonctionner hors ligne et rester dans le navigateur.
2. Tout texte saisi par l'utilisateur est affiché échappé (`O.esc`) ; toute image passe par `O.safeImg`.
3. Avant d'envoyer :

   ```bash
   node --check assets/js/core.js   # et chaque fichier modifié
   node build.mjs
   node serveur-local.mjs           # vérifiez à l'écran : aperçu, PDF, Word, mobile, thème sombre
   ```
4. Textes en français simple, sans « (e) » : l'accord suit la civilité choisie, ou la tournure reste neutre.

En proposant une contribution, vous acceptez qu'elle soit publiée sous la licence GNU AGPL-3.0 du projet.
