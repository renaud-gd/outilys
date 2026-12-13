// Outilys — pages dédiées de l'éditeur PDF (une par usage, pour le référencement).
// Chaque page ouvre le même éditeur, directement sur la bonne fonction. Textes vérifiés sur assets/js/pdfedit.js.

const PRIVE = ['Mon fichier est-il envoyé sur un serveur ?', 'Non. Le PDF est ouvert et traité par votre navigateur, sur votre appareil. Il n’est envoyé nulle part, ni conservé après fermeture de la page. Le code du site est public et vérifiable sur GitHub.'];
const GRATUIT = ['Faut-il créer un compte ou payer ?', 'Non. C’est gratuit, sans inscription, sans limite de nombre de fichiers et sans filigrane ajouté.'];
const PROTEGE = ['Et si mon PDF est protégé par un mot de passe ?', 'Les PDF protégés par mot de passe ne sont pas pris en charge : retirez d’abord la protection avec le logiciel qui l’a créée.'];

export const PDF_TACHES = [
  {
    id: 'compresser-pdf', mode: 'convert', h1: 'Compresser un PDF',
    title: 'Compresser un PDF gratuitement, sans l’envoyer en ligne — Outilys',
    desc: 'Réduisez le poids d’un PDF pour l’envoyer par e-mail. Gratuit, sans compte, et le fichier ne quitte pas votre appareil.',
    intro: 'Allégez un PDF trop lourd pour un e-mail ou un formulaire en ligne.',
    texte: 'Deux niveaux au choix : « PDF plus léger » garde une bonne netteté, « PDF très léger » réduit davantage le poids. Les pages sont transformées en images : le texte du fichier obtenu n’est plus sélectionnable.',
    etapes: ['Choisissez votre PDF.', 'Cliquez sur « PDF plus léger » ou « PDF très léger ».', 'Le fichier compressé se télécharge. Comparez sa taille et sa lisibilité avec l’original.'],
    faq: [['Le texte reste-t-il sélectionnable ?', 'Non : pour réduire le poids, les pages deviennent des images. Gardez l’original si vous avez besoin de copier le texte.'], PRIVE, GRATUIT]
  },
  {
    id: 'fusionner-pdf', mode: 'pages', h1: 'Fusionner des PDF',
    title: 'Fusionner des PDF en un seul fichier, gratuit — Outilys',
    desc: 'Assemblez plusieurs PDF et images en un seul PDF, dans l’ordre que vous voulez. Gratuit, sans compte, sans envoi en ligne.',
    intro: 'Réunissez plusieurs PDF, et même des photos, en un seul document.',
    texte: 'Sélectionnez plusieurs fichiers à la fois, ou ajoutez-en ensuite avec « Ajouter des PDF ou des images ». Les pages s’affichent en vignettes : faites-les glisser pour choisir l’ordre, pivotez ou supprimez celles qui ne servent pas.',
    etapes: ['Choisissez vos PDF (plusieurs à la fois si vous voulez).', 'Ajoutez d’autres fichiers et remettez les pages dans l’ordre.', 'Téléchargez le PDF assemblé.'],
    faq: [['Puis-je mélanger PDF et photos ?', 'Oui : les images JPG ou PNG ajoutées deviennent des pages du PDF.'], PRIVE, GRATUIT, PROTEGE]
  },
  {
    id: 'diviser-pdf', mode: 'pages', h1: 'Diviser un PDF ou extraire des pages',
    title: 'Diviser un PDF, extraire des pages gratuitement — Outilys',
    desc: 'Gardez seulement les pages utiles d’un PDF et enregistrez-les dans un nouveau fichier. Gratuit, sans compte, sans envoi en ligne.',
    intro: 'Séparez un long PDF et gardez seulement les pages dont vous avez besoin.',
    texte: 'Cochez les pages voulues, puis « Extraire la sélection » : elles sont enregistrées dans un nouveau PDF, l’original restant intact. Recommencez pour chaque partie à séparer.',
    etapes: ['Choisissez votre PDF.', 'Cochez les pages à garder.', 'Cliquez sur « Extraire la sélection » : le nouveau PDF se télécharge.'],
    faq: [['Le fichier d’origine est-il modifié ?', 'Non. L’extraction crée un nouveau fichier ; votre PDF d’origine n’est pas touché.'], PRIVE, GRATUIT, PROTEGE]
  },
  {
    id: 'supprimer-pages-pdf', mode: 'pages', h1: 'Supprimer des pages d’un PDF',
    title: 'Supprimer des pages d’un PDF en ligne, gratuit — Outilys',
    desc: 'Retirez les pages inutiles d’un PDF en quelques clics. Gratuit, sans compte, et le fichier reste sur votre appareil.',
    intro: 'Retirez une page blanche, une annexe ou un doublon.',
    texte: 'Chaque page a son bouton de suppression ; vous pouvez aussi en cocher plusieurs puis « Supprimer la sélection ». Une erreur se corrige avec « Annuler ».',
    etapes: ['Choisissez votre PDF.', 'Supprimez les pages inutiles.', 'Téléchargez le PDF corrigé.'],
    faq: [PRIVE, GRATUIT, PROTEGE]
  },
  {
    id: 'pivoter-pdf', mode: 'pages', h1: 'Faire pivoter un PDF',
    title: 'Faire pivoter les pages d’un PDF, gratuit — Outilys',
    desc: 'Remettez droites les pages d’un PDF scanné de travers, une par une. Gratuit, sans compte, sans envoi en ligne.',
    intro: 'Redressez les pages scannées à l’envers ou de côté.',
    texte: 'Le bouton ⟳ sous chaque vignette tourne la page d’un quart de tour. Seules les pages choisies pivotent.',
    etapes: ['Choisissez votre PDF.', 'Tournez chaque page avec ⟳ jusqu’au bon sens.', 'Téléchargez le PDF.'],
    faq: [PRIVE, GRATUIT, PROTEGE]
  },
  {
    id: 'signer-pdf', mode: 'edit', tool: 'sign', h1: 'Signer un PDF',
    title: 'Signer un PDF en ligne gratuitement, sans compte — Outilys',
    desc: 'Dessinez ou tapez votre signature et placez-la sur un PDF. Gratuit, sans inscription, et le document ne quitte pas votre appareil.',
    intro: 'Ajoutez votre signature sur un contrat ou un formulaire, sans l’imprimer.',
    texte: 'Dessinez votre signature au doigt ou à la souris, ou tapez votre nom, puis placez-la à l’endroit voulu et ajustez sa taille. Vous pouvez aussi ajouter du texte, la date ou cocher des cases.',
    etapes: ['Choisissez votre PDF.', 'Créez votre signature, puis touchez la page pour la placer.', 'Téléchargez le PDF signé.'],
    faq: [['Est-ce une signature électronique certifiée ?', 'Non. C’est l’image de votre signature posée sur le document, comme une signature scannée. Pour un acte exigeant une signature électronique qualifiée, utilisez un service certifié.'], PRIVE, GRATUIT]
  },
  {
    id: 'remplir-pdf', mode: 'edit', tool: 'text', h1: 'Remplir un formulaire PDF',
    title: 'Remplir un PDF en ligne, gratuit et sans compte — Outilys',
    desc: 'Écrivez dans un PDF, remplissez un formulaire, cochez des cases, ajoutez la date. Gratuit, sans inscription, sans envoi en ligne.',
    intro: 'Complétez un formulaire administratif sans l’imprimer.',
    texte: 'Les champs d’un formulaire PDF se remplissent directement. Sur un PDF sans champs, touchez la page pour écrire où vous voulez, puis réglez la taille et la couleur du texte.',
    etapes: ['Choisissez votre PDF.', 'Touchez la page pour écrire, ou remplissez les champs proposés.', 'Téléchargez le PDF rempli.'],
    faq: [['Le formulaire restera-t-il modifiable ?', 'Au choix : l’option « Figer le formulaire rempli » empêche les modifications ultérieures.'], PRIVE, GRATUIT, PROTEGE]
  },
  {
    id: 'modifier-texte-pdf', mode: 'edit', tool: 'fix', h1: 'Modifier le texte d’un PDF',
    title: 'Modifier le texte d’un PDF en ligne, gratuit — Outilys',
    desc: 'Corrigez une ligne, masquez un passage ou ajoutez du texte dans un PDF. Gratuit, sans compte, sans envoi en ligne.',
    intro: 'Corrigez une faute, une date ou une adresse dans un PDF.',
    texte: 'Touchez une ligne encadrée : elle est recouverte et vous la réécrivez dans une police proche. L’ancien texte reste présent dans le fichier sous la correction ; pour faire réellement disparaître une information, utilisez « Masquer ». Vérifiez toujours le rendu avant d’envoyer le document.',
    etapes: ['Choisissez votre PDF.', 'Touchez la ligne à réécrire.', 'Téléchargez le PDF corrigé.'],
    faq: [PRIVE, GRATUIT, PROTEGE]
  },
  {
    id: 'pdf-en-word', mode: 'convert', h1: 'Convertir un PDF en Word',
    title: 'PDF en Word (.docx) gratuit, sans envoi en ligne — Outilys',
    desc: 'Transformez un PDF en document Word modifiable, dans votre navigateur. Gratuit, sans compte, et le fichier reste sur votre appareil.',
    intro: 'Récupérez le texte d’un PDF dans un document Word à modifier.',
    texte: 'Le texte est repris avec ses tailles et le gras. Les mises en page complexes et les images ne sont pas reprises. Le même écran propose aussi Markdown, texte seul et images.',
    etapes: ['Choisissez votre PDF.', 'Cliquez sur « Word (.docx) ».', 'Ouvrez le fichier dans Word, LibreOffice ou Pages.'],
    faq: [['Et un PDF scanné ?', 'Un scan est une image sans texte : il n’y a rien à reprendre dans Word.'], PRIVE, GRATUIT, PROTEGE]
  },
  {
    id: 'pdf-en-jpg', mode: 'convert', h1: 'Convertir un PDF en JPG ou PNG',
    title: 'PDF en JPG ou PNG gratuit, sans envoi en ligne — Outilys',
    desc: 'Transformez chaque page d’un PDF en image JPG ou PNG. Gratuit, sans compte, et le fichier reste sur votre appareil.',
    intro: 'Obtenez une image par page, à partager ou à insérer ailleurs.',
    texte: 'JPG est plus léger, PNG plus net. S’il y a plusieurs pages, les images sont réunies dans un fichier zip.',
    etapes: ['Choisissez votre PDF.', 'Cliquez sur « Images JPG » ou « Images PNG ».', 'Récupérez l’image, ou le zip s’il y a plusieurs pages.'],
    faq: [PRIVE, GRATUIT, PROTEGE]
  },
  {
    id: 'jpg-en-pdf', mode: 'pages', h1: 'Convertir des images JPG en PDF',
    title: 'JPG en PDF : photos et images en PDF, gratuit — Outilys',
    desc: 'Transformez vos photos JPG ou PNG en un seul PDF, dans l’ordre voulu. Gratuit, sans compte, sans envoi en ligne.',
    intro: 'Rassemblez des photos ou des scans en un PDF propre.',
    texte: 'Sélectionnez une ou plusieurs images : chacune devient une page. Remettez-les dans l’ordre, pivotez-les si besoin, ajoutez un PDF existant. Pour une mise en page avec plusieurs photos par page, utilisez l’outil « Photos et scans en PDF ».',
    etapes: ['Choisissez vos images.', 'Remettez les pages dans l’ordre.', 'Téléchargez le PDF.'],
    faq: [['Quels formats d’image ?', 'Les images que votre navigateur sait ouvrir : JPG, PNG, et en général WebP et GIF.'], PRIVE, GRATUIT],
    voir: 'photos-pdf'
  }
];
