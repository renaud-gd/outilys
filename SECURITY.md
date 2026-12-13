# Sécurité

Outilys traite des données personnelles (clients, adresses, IBAN) directement dans le navigateur de chacun. La sécurité compte donc beaucoup.

## Signaler une faille

Merci de **ne pas** ouvrir d'issue publique. Utilisez le bouton **« Report a vulnerability »** de l'onglet *Security* de ce dépôt GitHub (signalement privé). Décrivez l'outil concerné et les étapes pour reproduire le problème.

Nous répondons dès que possible et publions la correction avec une mention de votre signalement si vous le souhaitez.

## Ce qui est en place

- Aucune donnée n'est envoyée à un serveur : pas de compte, pas de mesure d'audience, pas de ressource externe.
- Politique de sécurité du contenu stricte (scripts du site uniquement, pas de script en ligne).
- Toute valeur reprise du stockage, d'une sauvegarde ou d'un import (CSV, vCard) est contrôlée avant affichage ; les images n'acceptent que PNG, JPEG, WebP et GIF encodés.
- Exports CSV protégés contre les formules de tableur.
