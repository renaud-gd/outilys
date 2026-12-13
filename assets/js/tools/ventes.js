/* Outilys — le contrat de vente entre particuliers : un seul outil, qui s'adapte à ce que l'on vend. */
(function (g) {
  'use strict';
  const O = g.O, F = O.F, D = O.D, V = O.val, E = O.esc, T = O.tool;

  const personne = (p, titre) => ({
    t: titre, fields: [
      F.sel(p + 'civ', 'Civilité', [['', '—'], ['Madame', 'Madame'], ['Monsieur', 'Monsieur']], { w: 1 }), F.text(p + 'nom', 'Prénom et nom', { w: 2 }),
      F.date(p + 'naiss', 'Date de naissance', { w: 1 }), F.text(p + 'lieu', 'Lieu de naissance', { w: 2 }),
      F.text(p + 'adr', 'Adresse'), F.text(p + 'cpville', 'Code postal et ville'),
      F.tel(p + 'tel', 'Téléphone', { w: 1 }), F.text(p + 'piece', 'N° de pièce d’identité (facultatif)', { w: 2 })
    ]
  });
  const partie = (v, p, titre) => `<div><p class="lab">${titre}</p><p>${E(v[p + 'civ'])} <strong>${V(v[p + 'nom'], 20)}</strong><br>${v[p + 'naiss'] ? (v[p + 'civ'] ? 'Né' + (v[p + 'civ'] === 'Madame' ? 'e' : '') + ' le ' : 'Date de naissance : ') + O.dv(v[p + 'naiss']) + (v[p + 'lieu'] ? ' à ' + E(v[p + 'lieu']) : '') + '<br>' : ''}${V(v[p + 'adr'], 24)}<br>${V(v[p + 'cpville'], 18)}${v[p + 'tel'] ? '<br>' + E(v[p + 'tel']) : ''}${v[p + 'piece'] ? '<br>Pièce d’identité : ' + E(v[p + 'piece']) : ''}</p></div>`;

  const person = (p, civ, nom, adr, cp) => ({ [p + 'civ']: civ, [p + 'nom']: nom, [p + 'adr']: adr, [p + 'cpville']: cp });

  const PAIEMENTS = ['virement bancaire', 'paiement instantané', 'espèces', 'chèque de banque'];

  /* Chaque objet : champs d'identification [clé, libellé, type], cases à cocher et règles par pays. */
  const VEHICULE = {
    ch: ['L’immatriculation se règle auprès du service cantonal des automobiles. Ce contrat prouve l’accord des parties.'],
    fr: ['Le certificat de cession officiel (cerfa 15776) reste <strong>obligatoire</strong> : ce contrat le complète, il ne le remplace pas.', 'Avant la vente : contrôle technique de moins de 6 mois (si le véhicule y est soumis) et certificat de situation administrative. Déclarez ensuite la cession en ligne.'],
    be: ['Le vendeur remet notamment le Car-Pass (obligatoire), le certificat d’immatriculation, le certificat de conformité et, selon le cas, le certificat de contrôle technique. Les règles de contrôle dépendent de la Région.', 'Pour l’acheteur, la demande d’immatriculation passe par la DIV.'],
    lu: ['Le vendeur d’un véhicule immatriculé au Luxembourg informe la SNCA dans les 5 jours ouvrables.'],
    qc: ['Le transfert se fait auprès de la SAAQ, en ligne avec SAAQclic lorsque le véhicule est admissible. Ne laissez pas partir le véhicule avant que le transfert soit accepté.']
  };
  const VEHICULE_SRC = { fr: ['frVente', 'frCession'], be: ['beOccasion'], ch: [], lu: ['luVente'], qc: ['qcVente'] };

  const OBJETS = [
    {
      id: 'vente-voiture', court: 'Voiture', title: 'Vente d’une voiture', desc: 'Voiture d’occasion : identification complète, kilométrage, documents remis.', nom: 'Véhicule', vehicule: true,
      champs: [['marque', 'Marque'], ['modele', 'Modèle et version'], ['immat', 'Immatriculation'], ['vin', 'N° de châssis (VIN)'], ['mise', '1re mise en circulation', 'date'], ['km', 'Kilométrage au compteur'], ['energie', 'Énergie'], ['ct', 'Dernier contrôle technique', 'date'], ['cles', 'Nombre de clés remises']],
      cases: ['Certificat d’immatriculation', 'Procès-verbal de contrôle technique', 'Carnet d’entretien et factures', 'Certificat de conformité', 'Roue de secours ou kit', 'Aucun accident connu'],
      ex: { marque: 'Renault', modele: 'Clio 1.0 TCe', immat: 'AB-123-CD', vin: 'VF1RJA00000000000', mise: '2019-05-14', km: '68 400', energie: 'Essence', ct: '2026-11-02', cles: '2', etat: 'Rayure sur le pare-chocs arrière, éclat au pare-brise côté passager.', prix: '9200' }
    },
    {
      id: 'vente-moto', court: 'Moto, scooter', title: 'Vente d’une moto ou d’un scooter', desc: 'Deux-roues motorisé : châssis, kilométrage, équipement et documents.', nom: 'Deux-roues', vehicule: true,
      champs: [['marque', 'Marque'], ['modele', 'Modèle'], ['cyl', 'Cylindrée'], ['immat', 'Immatriculation'], ['vin', 'N° de châssis (VIN)'], ['mise', '1re mise en circulation', 'date'], ['km', 'Kilométrage'], ['cles', 'Nombre de clés']],
      cases: ['Certificat d’immatriculation', 'Carnet d’entretien et factures', 'Antivol', 'Casque ou équipement', 'Aucune chute ni accident connu'],
      ex: { marque: 'Yamaha', modele: 'MT-07', cyl: '689 cm³', immat: 'GH-456-JK', vin: 'JYARM000000000000', mise: '2021-04-02', km: '14 200', cles: '2', etat: 'Levier d’embrayage remplacé, micro-rayures sur le réservoir.', prix: '5400' }
    },
    {
      id: 'vente-velo', court: 'Vélo', title: 'Vente d’un vélo', desc: 'Vélo classique ou électrique : numéro de cadre, batterie, accessoires.', nom: 'Vélo',
      champs: [['marque', 'Marque'], ['modele', 'Modèle'], ['cadre', 'N° de cadre ou de marquage'], ['taille', 'Taille et couleur'], ['achat', 'Acheté le', 'date'], ['batterie', 'Batterie (vélo électrique)']],
      cases: ['Facture d’achat d’origine', 'Antivol et clés', 'Chargeur', 'Certificat de marquage'],
      ex: { marque: 'Decathlon', modele: 'Riverside 500', cadre: 'WTU123456', taille: 'M, noir', achat: '2023-06-10', etat: 'Bon état général, rayure sur le garde-boue arrière.', prix: '180' }
    },
    {
      id: 'vente-telephone', court: 'Téléphone, tablette', title: 'Vente d’un téléphone d’occasion', desc: 'Smartphone ou tablette : IMEI, comptes déconnectés, batterie, accessoires.', nom: 'Appareil',
      champs: [['marque', 'Marque'], ['modele', 'Modèle'], ['imei', 'IMEI (composez *#06#)'], ['capacite', 'Capacité et couleur'], ['batterie', 'État de la batterie'], ['achat', 'Acheté le', 'date']],
      cases: ['Comptes du vendeur déconnectés (verrouillage d’activation désactivé)', 'Appareil réinitialisé', 'Désimlocké (tous opérateurs)', 'Facture d’achat d’origine', 'Boîte et chargeur'],
      ex: { marque: 'Apple', modele: 'iPhone 13', imei: '35 000000 000000 0', capacite: '128 Go, minuit', batterie: '87 %', achat: '2023-01-20', etat: 'Micro-rayures sur l’écran, coins en bon état.', prix: '320' }
    },
    {
      id: 'vente-ordinateur', court: 'Ordinateur, console', title: 'Vente d’un ordinateur ou d’une console', desc: 'PC, Mac, console : numéro de série, configuration, données effacées.', nom: 'Matériel',
      champs: [['marque', 'Marque'], ['modele', 'Modèle'], ['serie', 'N° de série'], ['config', 'Configuration (mémoire, stockage…)'], ['achat', 'Acheté le', 'date']],
      cases: ['Données effacées et comptes déconnectés', 'Chargeur et câbles', 'Manettes ou accessoires', 'Facture d’achat d’origine', 'Testé devant l’acheteur'],
      ex: { marque: 'Lenovo', modele: 'ThinkPad T14', serie: 'PF-000000', config: '16 Go, SSD 512 Go', achat: '2022-09-05', etat: 'Fonctionne bien, une touche légèrement usée.', prix: '430' }
    },
    {
      id: 'vente-electromenager', court: 'Électroménager, TV', title: 'Vente d’électroménager', desc: 'Lave-linge, frigo, four, télévision : modèle, fonctionnement, enlèvement.', nom: 'Appareil',
      champs: [['type', 'Type d’appareil'], ['marque', 'Marque'], ['modele', 'Modèle'], ['serie', 'N° de série'], ['achat', 'Acheté le', 'date'], ['enlevement', 'Enlèvement et transport']],
      cases: ['Testé en fonctionnement devant l’acheteur', 'Notice', 'Facture d’achat d’origine', 'Garantie constructeur encore en cours', 'Tuyaux, câbles et accessoires'],
      ex: { type: 'Lave-linge 8 kg', marque: 'Bosch', modele: 'Série 4', serie: 'FD 9000 00000', achat: '2022-03-12', enlevement: 'À la charge de l’acheteur, au domicile du vendeur.', etat: 'Fonctionne parfaitement, léger éclat sur la façade.', prix: '150' }
    },
    {
      id: 'vente-meuble', court: 'Meuble', title: 'Vente d’un meuble', desc: 'Canapé, table, armoire : description, dimensions, état et enlèvement.', nom: 'Meuble',
      champs: [['type', 'Type de meuble'], ['marque', 'Marque ou fabricant'], ['dim', 'Dimensions'], ['matiere', 'Matière et couleur'], ['achat', 'Acheté le', 'date'], ['enlevement', 'Enlèvement et transport']],
      cases: ['Démontage à la charge de l’acheteur', 'Visserie et notice de montage', 'Facture d’achat d’origine', 'Logement sans animaux ni fumeur'],
      ex: { type: 'Canapé trois places', marque: 'Fabrication artisanale', dim: '210 × 90 × 85 cm', matiere: 'Tissu gris', enlevement: 'Par l’acheteur, 2e étage sans ascenseur.', etat: 'Une petite tache sur l’accoudoir droit.', prix: '220' }
    },
    {
      id: 'vente-autre', court: 'Autre objet', title: 'Vente d’un objet', nom: 'Objet',
      champs: [['type', 'Objet vendu'], ['marque', 'Marque ou fabricant'], ['modele', 'Modèle'], ['serie', 'N° de série ou signe distinctif'], ['achat', 'Acheté le', 'date'], ['enlevement', 'Enlèvement et transport']],
      cases: ['Accessoires d’origine', 'Notice', 'Facture d’achat d’origine', 'Essayé devant l’acheteur'],
      ex: { type: 'Violon 4/4 avec archet et étui', marque: 'Atelier artisanal', serie: 'Étiquette intérieure 1998', etat: 'Vernis usé sur l’éclisse, cordes récentes.', prix: '650' }
    }
  ];

  const typeDe = v => OBJETS.find(o => o.id === v.objet_type) || OBJETS[0];
  const libelle = l => l.replace(/ \(composez.*\)/, '');
  const somme = (n, c) => '<strong>' + O.money(n, c) + '</strong> (' + E(O.words(n, c)) + ')';

  T({
    id: 'contrat-vente', cat: 'juridique', icon: '🏷️', title: 'Contrat de vente entre particuliers', desc: 'Voiture, moto, vélo, téléphone, meuble ou tout autre objet : choisissez, le contrat s’adapte.', countries: O.TOUS, word: true,
    form: v => {
      const o = typeDe(v || {});
      return [
        { t: 'Que vendez-vous ?', fields: [F.gal('objet_type', 'Type de bien', () => OBJETS.map(x => [x.id, x.court, O.icon(x.id === 'vente-autre' ? 'contrat-vente' : x.id)]))] },
        personne('a_', 'Le vendeur'), personne('b_', 'L’acheteur'),
        { t: o.vehicule ? 'Le véhicule' : 'Le bien vendu', fields: o.champs.map(([k, l, t]) => (t === 'date' ? F.date : F.text)('o_' + k, l, { w: 2 })).concat(o.cases.map((l, i) => F.check(o.id + i, l))) },
        { t: 'État, prix et remise', fields: [
          F.area('etat', 'État et défauts connus', { rows: 3 }), F.check('enletat', 'Vendu en l’état, après essai et examen par l’acheteur', { d: true }),
          F.num('prix', 'Prix', { w: 1 }), F.sel('moyen', 'Payé par', PAIEMENTS, { w: 2, autre: true }),
          F.num('acompte', 'Acompte déjà versé', { w: 1 }), F.date('acompte_le', 'Versé le', { w: 2 }),
          F.date('remise', 'Remis le', { d: () => O.today(), w: 1 }), F.time('heure', 'À (heure)', { w: 1 }), F.text('remise_lieu', 'Lieu de la remise', { ph: 'Au domicile du vendeur' })
        ] },
        { t: 'Compléments', fields: [
          F.area('clause', 'Clause particulière (facultatif)', { rows: 2, ph: 'Livraison comprise, pièces offertes…' }),
          F.check('recu', 'Ajouter un reçu du paiement, signé par le vendeur'),
          F.image('ph1', 'Photo 1 du bien'), F.image('ph2', 'Photo 2'), F.image('ph3', 'Photo 3')
        ] },
        { t: 'Signature et présentation', fields: D.signatureFields().concat(D.styleFields()) }
      ];
    },
    render: v => {
      const o = typeDe(v), c = v.pays, prix = O.num(v.prix), acompte = Math.min(O.num(v.acompte), prix);
      const rows = o.champs.map(([k, l, t]) => `<tr><td>${libelle(l)}</td><td>${v['o_' + k] ? E(t === 'date' ? O.date(v['o_' + k], false) : v['o_' + k]) : ''}</td></tr>`).join('');
      const photos = [v.ph1, v.ph2, v.ph3].filter(Boolean);
      const paiement = `La vente est conclue au prix de ${prix ? somme(prix, c) : V('', 30)}.` + (acompte
        ? ` Un acompte de ${somme(acompte, c)} a été versé${v.acompte_le ? ' le ' + O.dv(v.acompte_le) : ''}. Le solde de ${somme(prix - acompte, c)} est réglé à la remise, par ${E(v.moyen)}.`
        : ` Il est réglé par ${E(v.moyen)}.`);
      const declare = ['être le propriétaire du bien et pouvoir en disposer librement, sans gage ni crédit en cours qui s’y oppose', 'avoir signalé à l’article 3 les défauts qu’il connaît']
        .concat(o.vehicule ? ['que le kilométrage indiqué est, à sa connaissance, le kilométrage réel'] : [])
        .concat(o.id === 'vente-telephone' || o.id === 'vente-ordinateur' ? ['remettre l’appareil sans compte ni code qui en empêcherait l’usage'] : []);
      const flow = [
        D.title('Contrat de vente', o.title.replace(/^Vente d/, 'D') + ' — entre particuliers'),
        `<div class="cols parties">${partie(v, 'a_', 'Le vendeur')}${partie(v, 'b_', 'L’acheteur')}</div>`,
        `<p class="j">Il a été convenu ce qui suit.</p>`,
        { h: `<h2>1. ${o.vehicule ? 'Le véhicule' : 'Le bien vendu'}</h2>`, cls: 'keep' },
        `<p class="j">Le vendeur vend à l’acheteur, qui accepte, le bien suivant :</p>`,
        `<table class="grille ident">${rows}</table>`,
        { h: '<h2>2. Éléments remis et constatations</h2>', cls: 'keep' },
        `<ul class="coches">${o.cases.map((l, i) => `<li>${O.box(v[o.id + i])} ${l}</li>`).join('')}</ul>`,
        ...D.art(3, 'État du bien', [v.etat ? 'État et défauts signalés : ' + O.nl(v.etat) : 'État et défauts signalés : ' + V('', 90)].concat(v.enletat ? ['L’acheteur a examiné et essayé le bien et l’acquiert en l’état, sous réserve des garanties que la loi impose.'] : [])),
        ...D.art(4, 'Prix et paiement', [paiement]),
        ...D.art(5, 'Remise et propriété', [`Le bien est remis à l’acheteur le ${O.dv(v.remise)}${v.heure ? ' à ' + E(v.heure.replace(':', ' h ')) : ''}${v.remise_lieu ? ', ' + E(v.remise_lieu) : ''}. La propriété est transférée après paiement complet du prix.`]),
        ...D.art(6, 'Déclarations du vendeur', ['Le vendeur déclare ' + declare.join(' ; ') + '.']),
        ...D.art(7, 'Garanties et désaccords', ['La vente entre particuliers reste soumise aux garanties prévues par la loi, notamment pour les défauts cachés que le vendeur connaissait. En cas de désaccord, les parties recherchent d’abord une solution amiable.']),
        ...(v.clause ? D.art(8, 'Clause particulière', [O.nl(v.clause)]) : []),
        o.vehicule && c === 'fr' ? '<p class="small">Ce contrat accompagne le certificat de cession officiel (cerfa 15776) et ne le remplace pas.</p>' : '',
        D.fait(v) + '<p class="small">En deux exemplaires, un pour chaque partie.</p>',
        D.sign([['Le vendeur', '« Lu et approuvé » et signature'], ['L’acheteur', '« Lu et approuvé » et signature']])
      ];
      if (v.recu) flow.push({ h: `<div class="vrecu"><h2>Reçu</h2><p class="j">Je, ${V(v.a_nom, 24)}, vendeur, reconnais avoir reçu de ${V(v.b_nom, 24)} la somme de ${prix ? somme(prix, c) : V('', 30)} pour la vente décrite ci-dessus${acompte ? ', acompte compris' : ''}.</p><p>Le ______________ &nbsp; Signature du vendeur :</p></div>`, cls: 'keep' });
      if (photos.length) flow.push({ h: `<div class="vphotos"><h2>Photos du bien</h2><div>${photos.map(p => `<img src="${O.safeImg(p)}" alt="">`).join('')}</div></div>`, cls: 'keep' });
      return { paper: { w: 210, h: 297, m: 16 }, cls: D.cls(v), flow };
    },
    docTitle: v => ['Vente', v.o_type, v.o_marque, v.o_modele].filter(Boolean).join(' '),
    ex: () => {
      const o = OBJETS[0];
      const x = Object.assign({ objet_type: o.id, moyen: 'virement bancaire', heure: '14:30', lieu: 'Nantes', remise_lieu: 'au domicile du vendeur', [o.id + 0]: true, [o.id + 1]: true, [o.id + 2]: true }, person('a_', 'Madame', 'Camille Durand', '21 rue des Lilas', '44000 Nantes'), person('b_', 'Monsieur', 'Hugo Martin', '8 rue du Verger', '35000 Rennes'));
      Object.entries(o.ex).forEach(([k, val]) => x[k === 'etat' || k === 'prix' ? k : 'o_' + k] = val);
      return x;
    },
    legal: c => ({ points: ['Un écrit signé des deux parties prouve la vente, le prix et l’état du bien au moment de la remise.', 'Le vendeur répond des défauts cachés qu’il connaissait ; décrivez-les tous.', 'Téléphone ou ordinateur : sauvegardez, déconnectez vos comptes et réinitialisez l’appareil avant la remise.', 'Véhicule : ce contrat ne remplace pas les documents officiels d’immatriculation.'].concat(VEHICULE[c] || []), src: VEHICULE_SRC[c] || [] })
  });
})(window);
