// Outilys — textes d'aide et questions fréquentes, insérés dans chaque page par build.mjs.
// Fichier de construction : il n'est pas à publier.
// Règle : ne rien affirmer de juridique ici. Les règles propres à chaque pays restent dans les outils, avec leurs sources.

export const AIDE = {
  devis: ['Pour un artisan, un indépendant, une association ou une petite entreprise qui veut chiffrer un travail avant de le faire. Vous ajoutez vos lignes, la TVA du pays se calcule, et le client peut signer « bon pour accord ». Une fois accepté, le devis se transforme en facture d’acompte, bon de commande ou facture sans tout ressaisir.', [
    ['Puis-je transformer mon devis en facture ?', 'Oui. Enregistrez le devis, puis choisissez « Convertir en facture » : les lignes, le client et les montants sont repris, et la facture reçoit son propre numéro.'],
    ['Comment sont numérotés mes devis ?', 'Le numéro suit le précédent devis enregistré sur cet appareil (par exemple DEV-2026-001, puis 002). Vous pouvez le modifier à la main.'],
    ['Je ne facture pas la TVA. Est-ce prévu ?', 'Oui. Choisissez « Franchise » dans le régime de TVA : la mention adaptée à votre pays est ajoutée et la TVA disparaît du document.'],
  ]],
  facture: ['Pour facturer un client, particulier ou professionnel, avec les mentions habituelles de votre pays, les totaux par taux de TVA, l’échéance et, si vous le souhaitez, un QR code de paiement. Votre catalogue d’articles et votre carnet de clients évitent de tout retaper.', [
    ['Le QR code de paiement fonctionne-t-il avec toutes les banques ?', 'Le QR code suit le format européen de virement (EPC) lu par de nombreuses applications bancaires en zone euro. Vérifiez-le une fois avec votre propre application avant de l’envoyer à vos clients.'],
    ['Une facture en PDF est-elle toujours suffisante ?', 'Pour un client particulier, en général oui. Entre entreprises, plusieurs pays imposent progressivement la facture électronique structurée : lisez l’encadré « Ce qu’il faut savoir » de votre pays sous l’outil.'],
    ['Comment suivre les factures payées ?', 'Dans « Mes documents », chaque facture a un état (à payer, payée, annulée) et vous pouvez noter une date de rappel.'],
  ]],
  'facture-acompte': ['Pour demander une partie du paiement avant de commencer : vous indiquez le pourcentage, et le montant de l’acompte est calculé. Partez directement d’un devis accepté pour ne rien ressaisir.', [
    ['Comment déduire l’acompte de la facture finale ?', 'Sur la facture finale, indiquez le montant dans « Acompte déjà versé » : il est déduit et le reste à payer s’affiche.'],
  ]],
  'facture-avoir': ['Pour annuler tout ou partie d’une facture déjà émise : erreur de prix, retour d’article, geste commercial. L’avoir (aussi appelé note de crédit) rappelle la facture d’origine et affiche des montants à rembourser ou à déduire.', [
    ['Puis-je simplement modifier une facture déjà envoyée ?', 'Une facture émise ne se corrige en principe pas : on établit un avoir qui l’annule en tout ou en partie, puis une nouvelle facture si besoin.'],
  ]],
  'bon-commande': ['Pour confirmer par écrit ce qu’un client commande, aux prix convenus, avec la signature des deux parties. Il peut naître d’un devis et devenir ensuite bon de livraison puis facture.', []],
  'bon-livraison': ['Pour accompagner une livraison : quantités commandées, quantités livrées et signature de réception. Il peut être converti en facture une fois la livraison acceptée.', []],
  'note-de-frais': ['Pour se faire rembourser des dépenses avancées pour son employeur, son association ou son entreprise : repas, trajets, kilomètres, achats. Les totaux sont calculés et le document est prêt à signer, avec les justificatifs à joindre.', [
    ['Les indemnités kilométriques sont-elles calculées ?', 'Vous indiquez les kilomètres et le taux à appliquer ; le montant se calcule. Le taux dépend de votre pays, de votre véhicule et de votre employeur : vérifiez-le avant de l’utiliser.'],
  ]],
  'qr-code': ['Pour créer un QR code qui ouvre un site, connecte au Wi-Fi, enregistre un contact, prépare un e-mail, un SMS, un appel ou un message WhatsApp, propose un virement, montre un lieu ou ajoute un événement à l’agenda. Le contenu exact est affiché, et le QR code est relu par le navigateur quand il en est capable. Vous le téléchargez en image PNG (fond transparent possible), en SVG pour l’imprimeur ou en PDF prêt à imprimer. Vous pouvez le personnaliser (couleurs, dégradé, forme des points et des coins, logo, cadre « Scannez-moi »), imprimer une planche de plusieurs exemplaires avec traits de découpe, en créer des dizaines d’un coup à partir d’une liste ou d’un tableur, et garder vos QR codes dans « Mes QR codes ».', [
    ['Le QR code expire-t-il ?', 'Non. Le contenu est écrit dans le QR code lui-même, sans passer par un site intermédiaire : il fonctionne tant que le lien, le réseau ou le numéro existent.'],
    ['Quelle taille choisir pour l’impression ?', 'Au moins 2 à 3 cm pour une carte lue de près. Comptez environ 1 cm de côté par 10 cm de distance : une affiche lue à 2 mètres demande un QR code de 20 cm.'],
    ['Puis-je mettre mon logo au centre ?', 'Oui. Le QR code passe alors en résistance maximale pour rester lisible malgré le logo, et la lecture est vérifiée.'],
    ['Puis-je créer beaucoup de QR codes d’un coup ?', 'Oui. Ouvrez « Plusieurs QR codes d’un coup », écrivez une ligne par QR code ou importez un tableur (CSV) : vous obtenez un fichier ZIP d’images ou une planche PDF, avec l’apparence choisie. Les lignes incomplètes sont signalées.'],
    ['Les couleurs et les formes gênent-elles la lecture ?', 'Elles peuvent, si les couleurs sont trop claires ou trop proches du fond. Chaque réglage est vérifié : le générateur relit le QR code et vous prévient s’il risque de ne pas être lu. Testez toujours avec un téléphone avant d’imprimer en nombre.'],
    ['Comment partager mon Wi-Fi sans donner le mot de passe à voix haute ?', 'Choisissez Wi-Fi, saisissez le nom du réseau et le mot de passe : vos invités visent le QR code avec l’appareil photo et se connectent directement.'],
  ]],
  'carte-visite': ['Pour des cartes de visite personnelles ou professionnelles à imprimer chez soi ou chez un imprimeur. Chaque ligne se règle séparément (police, taille, gras, alignement), la carte est blanche et centrée par défaut, et vous pouvez ajouter un logo, un décor discret et un QR code (site, coordonnées, Wi-Fi).', [
    ['Quel papier utiliser ?', 'Un papier épais (250 g/m² ou plus) donne de bonnes cartes. Des traits de coupe aident à découper droit ; vous pouvez aussi produire un fichier pour imprimeur.'],
    ['Le QR code peut-il ajouter mes coordonnées au téléphone ?', 'Oui : le QR code « carte de contact » enregistre votre nom, téléphone et e-mail dans les contacts de la personne qui le scanne. Testez-le avec votre téléphone avant d’imprimer en nombre.'],
  ]],
  'carte-rendez-vous': ['Pour les coiffeurs, soignants, cabinets et commerces qui remettent la date du prochain rendez-vous. Laissez des lignes à remplir au stylo, ou inscrivez directement le rendez-vous avant d’imprimer.', []],
  'cartes-adresses': ['Pour remettre à un patient ou à un client les coordonnées d’un spécialiste, d’un artisan ou d’un partenaire. Choisissez les fiches dans votre carnet : une carte par adresse, prête à découper.', []],
  'cartes-a-completer': ['Des petites cartes blanches où vous écrivez ce que vous voulez : un mot, une liste, des informations de paiement ou de Wi-Fi avec leur QR code. Le reste se complète à la main.', [
    ['Peut-on mettre un QR code Wi-Fi ?', 'Oui. Indiquez le nom du réseau et le mot de passe : vos invités scannent la carte pour se connecter. Le mot de passe reste dans votre navigateur et sur la carte imprimée.'],
  ]],
  'contrat-travail': ['Une base de contrat de travail à durée indéterminée ou déterminée, à temps plein ou partiel, avec les clauses habituelles du pays choisi. À relire et adapter à votre convention collective ou à votre situation.', [
    ['Ce contrat est-il prêt à signer tel quel ?', 'C’est une base de rédaction solide, mais chaque emploi a ses règles (convention collective, salaire minimum, durée du travail). Faites-le relire en cas de doute.'],
  ]],
  'certificat-travail': ['Le document que l’employeur remet au salarié à la fin du contrat, avec les dates d’emploi et le poste occupé, selon les mentions attendues dans le pays choisi.', []],
  'solde-tout-compte': ['Pour récapituler les sommes versées au salarié qui quitte l’entreprise : salaire, congés, indemnités. Le total s’écrit aussi en lettres, automatiquement.', []],
  'lettre-demission': ['Pour quitter son emploi avec une lettre claire et correcte. En Belgique, en Suisse et au Luxembourg, la durée du préavis est calculée d’après votre ancienneté ; en France et au Québec, le texte rappelle de vérifier votre contrat ou votre convention.', [
    ['Comment envoyer ma lettre ?', 'Remettez-la en main propre contre signature ou envoyez-la en recommandé : vous gardez ainsi la preuve de la date.'],
  ]],
  cv: ['Un CV d’une page, avec sept modèles, une photo si vous le souhaitez et la couleur de votre choix. La mise en page s’ajuste pour tout faire tenir sur une page.', [
    ['Puis-je l’obtenir en Word ?', 'Oui, le CV se télécharge en PDF pour l’envoyer et en Word pour le retravailler.'],
    ['Faut-il mettre une photo ?', 'Ce n’est pas obligatoire. La photo est facultative : laissez le champ vide et le modèle s’adapte.'],
  ]],
  'lettre-motivation': ['Pour un emploi, un stage ou une alternance : un texte de départ bien construit, que vous personnalisez entièrement.', []],
  'affiche-recrutement': ['Une affiche « On recrute » lisible depuis le trottoir, pour une vitrine, un restaurant ou un commerce : le poste, le contrat, les horaires et comment postuler.', []],
  'quittance-loyer': ['Pour le propriétaire qui atteste que le loyer et les charges ont été payés. Le montant s’écrit en lettres automatiquement, et vous pouvez générer les douze quittances d’une année en une fois.', [
    ['Peut-on faire toutes les quittances de l’année ?', 'Oui : choisissez la génération annuelle pour obtenir une quittance par mois dans un seul PDF.'],
  ]],
  'attestation-hebergement': ['Pour attester sur l’honneur qu’une personne habite chez vous, par exemple pour une démarche administrative, une ouverture de compte ou une inscription.', [
    ['Quels documents joindre ?', 'On joint généralement une copie de la pièce d’identité de l’hébergeant et un justificatif de domicile récent. L’organisme qui demande l’attestation peut en exiger d’autres.'],
  ]],
  'mandat-vente': ['Un mandat simple ou exclusif entre un propriétaire et un intermédiaire chargé de vendre un bien, avec le prix, la durée et la rémunération.', []],
  'affiche-immobiliere': ['Une affiche « À vendre » ou « À louer » pour une vitrine ou une fenêtre, avec photos, caractéristiques du bien et classe énergie.', []],
  'etiquette-energie': ['Les étiquettes énergie et climat à afficher sur une annonce : DPE et GES en France, PEB en Wallonie ou à Bruxelles, à imprimer à la taille voulue.', []],
  'etiquette-boite-lettres': ['Des étiquettes nettes pour la boîte aux lettres, avec ou sans « Stop pub », plusieurs par feuille, à découper.', []],
  'lettre': ['Pour tout courrier : réclamation, demande, réponse à une administration ou lettre personnelle. Vous écrivez le texte ; l’expéditeur, le destinataire, la date, l’objet et la signature sont placés selon les usages du pays choisi, et l’adresse tombe dans la fenêtre de l’enveloppe une fois la feuille pliée en trois.', [
    ['Comment plier la lettre pour l’enveloppe à fenêtre ?', 'En trois, le long des petits repères tracés dans la marge gauche (au tiers et aux deux tiers de la hauteur). L’adresse du destinataire apparaît alors dans la fenêtre. Choisissez « Fenêtre à droite » ou « Fenêtre à gauche » selon votre enveloppe.'],
    ['La présentation change-t-elle selon le pays ?', 'Oui. En France, en Belgique et au Luxembourg, la date et la signature sont à droite. En Suisse, le lieu, la date et la signature sont alignés à gauche, et l’objet est en gras sans la mention « Objet ». Au Québec, tout est aligné à gauche.'],
    ['Puis-je modifier la lettre dans Word ?', 'Oui : le bouton Word donne un fichier modifiable, avec l’expéditeur et le destinataire à la même place.']
  ]],
  'lettre-resiliation': ['Pour mettre fin à une mutuelle, une assurance, un bail, un abonnement ou une salle de sport. Choisissez le type de contrat, la lettre est rédigée ; il ne reste qu’à vérifier et signer.', [
    ['Faut-il envoyer la lettre en recommandé ?', 'Ce n’est pas toujours obligatoire, mais le recommandé ou un envoi avec preuve vous protège en cas de contestation sur la date.'],
  ]],
  'mise-en-demeure': ['Pour réclamer un paiement, une livraison ou une réparation avec un délai précis, avant d’engager une procédure. Le ton reste ferme et courtois.', []],
  'feuille-signatures': ['Des feuilles de signatures pour une pétition, une formation, une réunion ou une assemblée générale, avec le nombre de lignes et les colonnes voulues.', []],
  questionnaire: ['Un questionnaire propre à imprimer : questions à cocher, à échelle ou à réponse libre, pour une association, une classe ou un commerce.', []],
  'affiche-menu': ['Une affiche pour le menu du jour d’un restaurant, d’une cantine ou d’un événement, avec sept ambiances au choix.', []],
  'affiche-vente': ['Une affiche lisible à trois mètres pour vendre ou donner une voiture, un vélo, un meuble ou annoncer un vide-maison, avec photo, prix et contact.', []],
  parchemin: ['Un papier parchemin vierge ou écrit, pour une invitation, un diplôme pour rire ou une chasse au trésor.', []],
  'photos-pdf': ['Pour réunir des photos de documents (pièces, justificatifs, factures) dans un seul PDF, dans l’ordre voulu. Les images ne quittent pas votre appareil.', [
    ['Mes photos sont-elles envoyées sur internet ?', 'Non. Le PDF est fabriqué dans votre navigateur et les photos ne sont pas enregistrées une fois la page fermée.'],
  ]],
  'reconnaissance-dette': ['Pour un prêt d’argent entre particuliers : le montant s’écrit en chiffres et en lettres, avec les échéances, les éventuels intérêts et la signature de l’emprunteur.', [
    ['Faut-il déclarer le prêt ?', 'Selon le pays et le montant, un prêt entre particuliers peut devoir être déclaré à l’administration fiscale. Lisez l’encadré « Ce qu’il faut savoir » sous l’outil pour votre pays.'],
  ]],
  'attestation-honneur': ['Une déclaration libre sur l’honneur, avec vos informations d’identité, la date, le lieu et la formule d’usage.', []],
  procuration: ['Pour autoriser quelqu’un à agir à votre place : retirer un colis, faire une démarche, voter dans une réunion ou une assemblée. Indiquez ce qui est permis et pour combien de temps.', [
    ['La personne doit-elle présenter des papiers ?', 'En général, la personne présente la procuration, sa pièce d’identité et souvent une copie de la vôtre. Renseignez-vous auprès de l’organisme concerné.'],
  ]],
  'recu-paiement': ['Un reçu clair pour un acompte, un solde, une caution ou un paiement en espèces, avec la somme écrite en lettres et la signature de celui qui reçoit l’argent.', []],
  'autorisation-parentale': ['Pour autoriser un enfant mineur à une sortie, une activité, un séjour, ou désigner la personne qui peut venir le chercher.', []],
  'contrat-vente': ['Un seul contrat qui s’adapte à ce que vous vendez entre particuliers : voiture, moto, vélo, téléphone, meuble ou autre objet. Les rubriques utiles apparaissent selon l’objet (kilométrage, numéro de série, état…).', [
    ['Ce contrat remplace-t-il les papiers officiels d’un véhicule ?', 'Non. Pour une voiture ou une moto, les démarches officielles du pays (certificat de cession, immatriculation…) restent à faire. Ce contrat les complète.'],
  ]],
  'etat-des-lieux': ['Pour l’entrée ou la sortie d’un logement : pièce par pièce, l’état de chaque élément, les relevés de compteurs, les clés remises et les signatures.', [
    ['Peut-on comparer l’entrée et la sortie ?', 'Enregistrez l’état des lieux d’entrée, puis dupliquez-le dans « Mes documents » pour faire celui de sortie avec les mêmes pièces.'],
  ]],
  'demande-conges': ['Un courrier clair à l’employeur pour demander des congés, avec les dates et des cases de réponse à cocher et signer.', []],
  'calcul-tva': ['Pour passer d’un prix hors taxes à un prix toutes taxes et inversement, avec les taux de TVA (ou de TPS et TVQ au Québec) de chaque pays.', [
    ['Quels taux sont utilisés ?', 'Les taux en vigueur indiqués dans la page « Sources », avec leur date de vérification. Vous pouvez aussi saisir un taux libre.'],
  ]],
  pourcentage: ['Remise, hausse, évolution entre deux valeurs, marge, part d’un total ou pente : tapez les valeurs, le résultat s’affiche avec le détail du calcul.', []],
  calculatrice: ['Une calculatrice simple avec parenthèses, pourcentages, historique des calculs et utilisation au clavier.', []],
  'salaire-brut-net': ['Une estimation rapide du salaire net à partir du brut, ou l’inverse, selon le pays. Les hypothèses (taux de cotisations) sont affichées : le montant réel dépend de votre situation.', [
    ['Le résultat est-il exact au centime ?', 'Non, c’est une estimation. Les cotisations réelles dépendent du statut, de la convention, des avantages et de la situation familiale.'],
  ]],
  imc: ['Pour calculer l’indice de masse corporelle d’un adulte ou d’un enfant et le situer sur l’échelle de référence. Ce n’est pas un avis médical.', []],
  'etiquettes-maison': ['Des étiquettes pour vos confitures, conserves, bouteilles et bocaux faits maison, avec neuf motifs et des planches prêtes à imprimer.', []],
  'etiquettes-bagage': ['Des étiquettes de bagage en français ou en anglais, à plier et glisser dans un porte-étiquette.', []],
  'etiquettes-scolaires': ['Des étiquettes pour les cahiers, livres et fournitures : le nom de l’enfant, sa classe et la matière, toute la rentrée sur une planche.', []],
  calendrier: ['Un calendrier de l’année civile ou scolaire, avec les jours fériés du pays et vos propres dates (anniversaires, vacances, rendez-vous).', []],
  planning: ['Un planning d’équipe ou vierge, à la semaine ou au mois, avec le total des heures par personne.', []],
  'emploi-du-temps': ['Une grille d’emploi du temps colorée par matière, à afficher à la maison ou à glisser dans le cartable.', []],
  'tables-multiplication': ['Des tables de multiplication et d’addition à afficher, des fiches d’exercices avec leur corrigé et la table de Pythagore.', []],
  alphabet: ['Les 26 lettres de l’alphabet anglais avec leur prononciation et un mot exemple pour chacune, à afficher.', []],
  'bons-points': ['Des planches de bons points à découper avec de petits animaux, et des images à gagner pour récompenser les enfants.', []],
  feuilles: ['Des feuilles à imprimer : Seyès, petits carreaux, millimétré, pointillé, isométrique, portées de musique.', []],
  'cahier-vacances': ['Un cahier d’exercices pour l’été, de la 1re à la 6e primaire, adapté au système scolaire du pays, avec son corrigé. Chaque numéro donne un cahier différent.', []],
  'feuille-reponses': ['Une grille de réponses pour un contrôle, un examen, un quiz ou l’entraînement au code de la route, avec la feuille de corrigé.', []],
};

export const FAQ_COMMUNE = (t, pays) => [
  ['Est-ce vraiment gratuit ?', 'Oui. Pas de compte, pas d’abonnement, pas de filigrane sur vos documents.'],
  ['Mes informations sont-elles envoyées quelque part ?', 'Non. Ce que vous saisissez reste dans votre navigateur, sur votre appareil. Pour le garder ailleurs ou le retrouver sur un autre appareil, téléchargez une sauvegarde depuis « Mes documents ».'],
  ...(t.app ? [] : [['Dans quels formats puis-je l’obtenir ?', t.word ? 'En PDF, en Word (pour le retravailler) ou directement à l’impression.' : 'En PDF ou directement à l’impression.']]),
  ...(pays ? [['Est-ce adapté à mon pays ?', `Oui : choisissez ${pays} en haut de la page. Les montants, les mentions et le vocabulaire s’adaptent, et les sources officielles sont indiquées.`]] : []),
];
