/* Outilys — logement : quittance, attestation, mandat, affiches immobilières, énergie, boîte aux lettres. */
(function (g) {
  'use strict';
  const O = g.O, F = O.F, D = O.D, V = O.val, E = O.esc, T = O.tool;

  T({
    id: 'quittance-loyer', cat: 'logement', icon: '🏠', title: 'Quittance de loyer', desc: 'Montants en lettres automatiques, et une année entière en un clic.',
    countries: O.TOUS, word: true,
    form: (v, c) => [
      { t: 'Bailleur', fields: [F.sel('bail_civ', 'Civilité (si c’est une personne)', [['', '—'], ['Madame', 'Madame'], ['Monsieur', 'Monsieur']], { w: 1 }), F.text('me_nom_bail', 'Nom du bailleur'), F.text('bail_adr', 'Adresse'), F.text('bail_cpville', 'Code postal et ville')] },
      { t: 'Locataire', fields: [F.sel('loc_civ', 'Civilité', [['', '—'], ['Madame', 'Madame'], ['Monsieur', 'Monsieur'], ['Madame et Monsieur', 'Madame et Monsieur']], { w: 1 }), F.text('loc_nom', 'Nom', { w: 2 }), F.text('bien_adr', 'Adresse du logement loué'), F.text('bien_cpville', 'Code postal et ville')] },
      { t: 'Loyer et période', fields: [
        F.num('loyer', 'Loyer hors charges', { w: 1 }), F.num('charges', 'Charges', { w: 1 }),
        F.month('mois', 'Premier mois', { d: () => O.today().slice(0, 7), w: 1 }),
        F.sel('nb', 'Nombre de quittances', [['1', '1 mois'], ['3', '3 mois'], ['6', '6 mois'], ['12', '12 mois']], { w: 1 }),
        F.date('paye', 'Date du paiement', { d: () => O.today(), w: 1 }),
        F.check('duplicata', 'Duplicata')
      ] },
      { t: 'Signature et présentation', fields: [F.text('lieu', 'Fait à'), F.image('signature', 'Signature (image)')].concat(D.styleFields()) }
    ],
    render: v => {
      const c = v.pays, loyer = O.num(v.loyer), ch = O.num(v.charges), tot = O.round(loyer + ch);
      const [y, m] = (v.mois || O.today().slice(0, 7)).split('-').map(Number);
      const pages = [];
      for (let i = 0; i < +v.nb; i++) {
        const deb = new Date(y, m - 1 + i, 1, 12), fin = new Date(y, m + i, 0, 12), iso = d => d.toISOString().slice(0, 10);
        const nomMois = deb.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
        const paid = +v.nb === 1 ? v.paye : iso(deb);
        pages.push(`<div class="quitt">
          <div class="qhead"><div><h1>Quittance de loyer</h1><p class="sub">${nomMois}${v.duplicata ? ' — DUPLICATA' : ''}</p></div></div>
          <div class="cols parties"><div><p class="lab">Bailleur</p><p><strong>${V(v.me_nom_bail, 20)}</strong><br>${V(v.bail_adr, 22)}<br>${V(v.bail_cpville, 18)}</p></div><div><p class="lab">Locataire</p><p><strong>${E(v.loc_civ)} ${V(v.loc_nom, 20)}</strong><br>${V(v.bien_adr, 22)}<br>${V(v.bien_cpville, 18)}</p></div></div>
          <p class="j">${D.je(v.bail_civ, V(v.me_nom_bail, 20))} ${v.bail_civ === 'Madame' ? 'bailleresse' : 'bailleur'} du logement situé ${V(v.bien_adr, 22)}, ${V(v.bien_cpville, 16)}, déclare avoir reçu de ${E(v.loc_civ)} ${V(v.loc_nom, 20)} la somme de <strong>${O.money(tot, c)}</strong> (${E(O.words(tot, c))}) au titre du loyer et des charges pour la période du ${E(O.date(iso(deb)))} au ${E(O.date(iso(fin)))}, et lui en donne quittance, sous réserve de tous mes droits.</p>
          <table class="simple"><tr><td>Loyer hors charges</td><td class="r">${O.money(loyer, c)}</td></tr><tr><td>Charges</td><td class="r">${O.money(ch, c)}</td></tr><tr class="strong"><td>Total réglé</td><td class="r">${O.money(tot, c)}</td></tr></table>
          <p>Date du paiement : ${O.dv(paid)}</p>
          <p class="fait">Fait à ${V(v.lieu, 18)}, le ${O.dv(paid)}.</p>
          <div class="signature"><p>Signature du bailleur</p>${v.signature ? `<img class="sigimg" src="${O.safeImg(v.signature)}" alt="">` : '<div class="signbox"></div>'}</div>
          <p class="small muted">Cette quittance annule tous les reçus donnés pour acompte versé sur la période. Elle ne présume pas du paiement des périodes antérieures.</p></div>`);
      }
      return { paper: { m: 20 }, cls: 'fixed ' + D.cls(v), pages };
    },
    docTitle: v => `Quittance ${v.loc_nom || ''} ${v.mois || ''}`,
    ex: () => ({ me_nom_bail: 'Dominique Roux', bail_adr: '5 avenue des Tilleuls', bail_cpville: '69006 Lyon', bail_civ: 'Monsieur', loc_civ: 'Madame', loc_nom: 'Sarah Benali', bien_adr: '12 rue Sainte-Claire, 2e étage', bien_cpville: '69002 Lyon', loyer: '720', charges: '60', lieu: 'Lyon' }),
    legal: c => ({
      points: ({
        fr: ['Le bailleur remet gratuitement une quittance au locataire qui la demande ; elle détaille le loyer et les charges (art. 21 de la loi du 6 juillet 1989). Si le paiement est partiel, délivrez un reçu et non une quittance.'],
        be: ['La loi belge n’impose pas de « quittance de loyer » au format français ; elle reste une preuve de paiement utile. Les règles du bail dépendent de la Région (Wallonie, Bruxelles, Flandre).'],
        ch: ['Art. 88 CO : le débiteur qui paie a le droit d’exiger une quittance.'],
        lu: ['La quittance sert de preuve de paiement. Vérifiez les règles de la loi sur le bail à usage d’habitation.'],
        qc: ['Au Québec, le locataire peut exiger un reçu du loyer payé.']
      })[c],
      src: ({ fr: ['frQuittance'], be: [], ch: ['chCO'], lu: [], qc: [] })[c]
    })
  });

  T({
    id: 'attestation-hebergement', cat: 'logement', icon: '🛏️', title: 'Attestation d’hébergement', desc: 'Attester sur l’honneur qu’une personne habite chez vous.',
    countries: ['fr', 'be', 'ch', 'lu'], word: true,
    form: () => [
      D.moi('Vous (l’hébergeant)'),
      { t: 'Vos précisions', fields: [F.date('moi_naiss', 'Votre date de naissance', { w: 1 }), F.text('moi_lieunaiss', 'Lieu de naissance', { w: 2 })] },
      { t: 'La personne hébergée', fields: [F.sel('inv_civ', 'Civilité', [['', '—'], ['Madame', 'Madame'], ['Monsieur', 'Monsieur']], { w: 1 }), F.text('inv_nom', 'Prénom et nom', { w: 2 }), F.date('inv_naiss', 'Date de naissance', { w: 1 }), F.text('inv_lieu', 'Lieu de naissance', { w: 2 }), F.date('depuis', 'Hébergée depuis le')] },
      { t: 'Signature et présentation', fields: D.signatureFields().concat(D.styleFields()) }
    ],
    render: v => {
      const c = v.pays;
      const flow = [
        D.title('Attestation d’hébergement', 'sur l’honneur'),
        D.p(`${D.je(v.moi_civ, `<strong>${E(v.moi_civ)} ${V(v.moi_nom, 24)}</strong>`)} ${D.ne(v.moi_civ, O.dv(v.moi_naiss, 14), V(v.moi_lieunaiss, 18))}, demeurant ${V(v.moi_adr, 28)}, ${V(v.moi_cpville, 18)},`),
        D.p(`atteste sur l’honneur héberger à mon domicile <strong>${E(v.inv_civ)} ${V(v.inv_nom, 24)}</strong>, ${D.ne(v.inv_civ, O.dv(v.inv_naiss, 14), V(v.inv_lieu, 18))}, depuis le ${O.dv(v.depuis, 14)}.`),
        D.p('J’établis cette attestation pour servir et valoir ce que de droit. Je joins la copie d’une pièce d’identité et d’un justificatif de domicile.'),
        D.p({ fr: 'J’ai connaissance qu’une attestation inexacte m’expose à des sanctions pénales (article 441-7 du Code pénal).', be: 'Cette attestation ne remplace pas l’inscription aux registres de la population auprès de la commune.', ch: 'Cette attestation ne remplace pas l’annonce d’arrivée auprès du contrôle des habitants.', lu: 'Cette attestation ne remplace pas la déclaration d’arrivée auprès de la commune.' }[c]),
        D.fait(v),
        `<div class="signature"><p>Signature de l’hébergeant</p><div class="signbox"></div></div>`
      ];
      return { paper: { m: 25 }, cls: D.cls(v), flow };
    },
    docTitle: v => 'Attestation hébergement ' + (v.inv_nom || ''),
    ex: () => ({ moi_civ: 'Monsieur', moi_nom: 'Marc Petit', moi_adr: '3 rue Victor Hugo', moi_cpville: '37000 Tours', moi_naiss: '1975-06-02', moi_lieunaiss: 'Blois', inv_civ: 'Madame', inv_nom: 'Léa Petit', inv_naiss: '2003-09-19', inv_lieu: 'Tours', depuis: '2026-09-01', lieu: 'Tours' }),
    legal: c => ({ points: ({ fr: ['L’administration demande souvent en plus la pièce d’identité de l’hébergeant et un justificatif de domicile récent.'], be: ['La résidence officielle s’établit par l’inscription à la commune, contrôlée par la police locale.'], ch: ['L’annonce au contrôle des habitants est obligatoire.'], lu: ['La déclaration d’arrivée à la commune est obligatoire.'] })[c], src: [] })
  });

  T({
    id: 'mandat-vente', cat: 'logement', icon: '🔑', title: 'Mandat de vente', desc: 'Mandat simple ou exclusif entre un propriétaire et un intermédiaire.',
    countries: ['fr', 'be', 'ch', 'lu'], word: true,
    form: () => [
      { t: 'Le mandant (vendeur)', fields: [F.text('v_nom', 'Nom et prénom'), F.text('v_adr', 'Adresse complète')] },
      D.entreprise('Le mandataire (agence)', [F.text('me_carte', 'Carte professionnelle ou agrément (n°)')]),
      { t: 'Le bien', fields: [F.area('bien', 'Désignation et adresse du bien'), F.num('prix', 'Prix de vente demandé'), F.num('hono', 'Honoraires (%)', { d: 4, w: 1 }), F.seg('charge', 'À la charge du', [['vendeur', 'Vendeur'], ['acquéreur', 'Acquéreur']])] },
      { t: 'Le mandat', fields: [F.seg('type', 'Type', [['simple', 'Simple'], ['exclusif', 'Exclusif']]), F.num('duree', 'Durée (mois)', { d: 3, w: 1 }), F.text('numero', 'N° de mandat', { w: 1 }), F.area('actions', 'Engagements de l’agence', { d: 'Estimation argumentée, photographies, diffusion des annonces, organisation des visites et compte rendu régulier.' })] },
      { t: 'Signature et présentation', fields: D.signatureFields().concat(D.styleFields()) }
    ],
    render: v => {
      const c = v.pays, M = n => O.money(n, c), prix = O.num(v.prix), hon = O.round(prix * O.num(v.hono) / 100);
      let n = 0; const art = (t, h) => D.art(++n, t, h);
      const flow = [
        D.title(`Mandat de vente ${v.type}`, v.numero ? 'N° ' + E(v.numero) : ''),
        D.p(`<strong>Entre</strong> ${V(v.v_nom, 26)}, demeurant ${V(v.v_adr, 34)}, ci-après « le mandant »,`),
        D.p(`<strong>et</strong> ${V(v.me_nom, 24)}, ${V(v.me_adr, 24)}, ${V(v.me_cpville, 16)}, identifiant ${V(v.me_id, 14)}, titulaire de la carte ou de l’agrément n° ${V(v.me_carte, 14)}, représenté par ${V(v.me_rep, 18)}, ci-après « le mandataire ».`),
        ...art('Objet', [`Le mandant charge le mandataire de rechercher un acquéreur pour le bien suivant : ${v.bien ? O.nl(v.bien) : V('', 60)}`]),
        ...art('Prix et honoraires', [`Le prix de vente demandé est de <strong>${v.prix ? M(prix) : V('', 12)}</strong>. Les honoraires du mandataire sont fixés à ${V(v.hono, 3)} % du prix, soit ${M(hon)}, à la charge du ${E(v.charge)}. Ils ne sont dus qu’une fois la vente effectivement conclue.`]),
        ...art('Durée', [`Le mandat est consenti pour ${V(v.duree, 3)} mois à compter de sa signature. Il ne se renouvelle pas tacitement sans clause expresse conforme à la loi.`]),
        ...art('Exclusivité', [v.type === 'exclusif' ? 'Pendant la durée du mandat, le mandant s’interdit de vendre le bien directement ou par un autre intermédiaire, et transmet au mandataire toute demande reçue.' : 'Le mandat n’est pas exclusif : le mandant conserve la faculté de vendre par lui-même ou par un autre intermédiaire, et en informe sans délai le mandataire.']),
        ...art('Engagements du mandataire', [O.nl(v.actions)]),
        ...art('Obligations du mandant', ['Le mandant garantit être propriétaire du bien ou habilité à le vendre, et fournit les titres et les diagnostics, certificats ou attestations exigés pour la vente.']),
        ...art('Résiliation et rétractation', ['Le mandat peut être résilié dans les conditions et délais prévus par la loi applicable. Lorsqu’il est conclu à distance ou hors établissement avec un consommateur, le droit de rétractation légal s’applique, et le formulaire correspondant doit être remis.']),
        D.fait(v),
        D.sign([['Le mandant', '« Lu et approuvé, bon pour mandat »'], ['Le mandataire', '« Mandat accepté »']])
      ];
      return { paper: { m: 20 }, cls: D.cls(v), flow, foot: 'Mandat de vente — Paraphes :' };
    },
    docTitle: v => 'Mandat ' + (v.v_nom || ''),
    ex: () => ({ v_nom: 'Jean Moreau', v_adr: '4 rue du Moulin, 35000 Rennes', me_nom: 'Agence des Deux Rives', me_adr: '1 quai Duguay', me_cpville: '35000 Rennes', me_id: '123 456 789 00012', me_rep: 'Claude Martin', me_carte: 'CPI 0000 0000', bien: 'Appartement de 68 m², 3 pièces, 2e étage avec balcon et cave, 4 rue du Moulin, 35000 Rennes.', prix: '245000', numero: '2026-041', lieu: 'Rennes' }),
    legal: c => ({ points: ({ fr: ['En France, un mandat d’agent immobilier est réglementé (loi Hoguet) : écrit obligatoire, numéro inscrit au registre des mandats, carte professionnelle, et rétractation de 14 jours hors établissement. Les agences doivent afficher leurs honoraires.'], be: ['Le contrat d’intermédiation immobilière avec un consommateur est encadré par arrêté royal (mentions et clauses obligatoires, courtier agréé IPI). Ce modèle doit être complété en conséquence.'], ch: ['Le contrat de courtage relève des art. 412 et suivants CO.'], lu: ['L’activité d’agent immobilier est soumise à autorisation d’établissement.'] })[c], src: c === 'ch' ? ['chCO'] : [] })
  });

  T({
    id: 'affiche-immobiliere', cat: 'logement', icon: '🏡', title: 'Affiche immobilière', desc: 'Vitrine ou panneau « À vendre / À louer », avec photos et classe énergie.',
    countries: O.TOUS,
    form: () => [
      { t: 'L’annonce', fields: [
        F.seg('transaction', 'Transaction', [['À vendre', 'À vendre'], ['À louer', 'À louer'], ['Location saisonnière', 'Saisonnière']]),
        F.seg('modele', 'Affiche', [['fiche', 'Fiche vitrine'], ['panneau', 'Panneau']]),
        F.text('titre', 'Titre', { ph: 'Maison 4 pièces avec jardin' }), F.text('ville', 'Ville ou quartier'),
        F.num('prix', 'Prix', { w: 1 }), F.sel('per', 'Période', ['', '/ mois', '/ semaine', '/ trimestre'], { w: 1 }),
        F.text('mention', 'Mention sur le prix', { ph: 'Honoraires inclus, charge vendeur' }),
        F.area('points', 'Points forts (un par ligne)', { rows: 5 }),
        F.image('photo1', 'Photo principale'), F.image('photo2', 'Photo 2'), F.image('photo3', 'Photo 3'),
        F.sel('dpe', 'Classe énergie', ['', 'A', 'B', 'C', 'D', 'E', 'F', 'G'], { w: 1 }), F.sel('ges', 'Classe climat', ['', 'A', 'B', 'C', 'D', 'E', 'F', 'G'], { w: 1 }),
        F.text('me_tel', 'Téléphone'), F.text('me_nom', 'Agence ou particulier'), F.image('me_logo', 'Logo')
      ] },
      { t: 'Style', fields: [F.color('accent', 'Couleur', { d: '#0E9F6E' }), F.seg('orient', 'Orientation', [['portrait', 'Portrait'], ['paysage', 'Paysage']])] }
    ],
    render: v => {
      const a = v.accent, land = v.orient === 'paysage';
      const prix = v.prix ? O.money(O.num(v.prix), v.pays).replace(/[,.]00(?=\D*$)/, '') + (v.per ? ' ' + E(v.per) : '') : '';
      const badge = (l, k, kind) => k ? `<div class="eb"><span>${l}</span><b style="background:${O.ENERGY_COLORS[kind]['ABCDEFG'.indexOf(k)]};color:${O.ENERGY_TEXT[kind]['ABCDEFG'.indexOf(k)]}">${k}</b></div>` : '';
      const paper = { w: land ? 297 : 210, h: land ? 210 : 297 };
      if (v.modele === 'panneau') return { paper, cls: 'poster', pages: [`<div class="pf panneau${land ? ' land' : ''}" style="background:${a}"><div class="big">${E(v.transaction)}</div><div class="mid">${E(v.titre)}</div><div class="tel">${V(v.me_tel, 14)}</div><div class="who">${E(v.me_nom)}</div></div>`] };
      return { paper, cls: 'poster', pages: [`<div class="pf immo${land ? ' land' : ''}">
        <div class="band" style="background:${a}"><div class="huge">${E(v.transaction)}</div><div class="kicker">${E(v.ville)}</div></div>
        <div class="ph">${v.photo1 ? `<img class="main" src="${O.safeImg(v.photo1)}" alt="">` : '<div class="main vide-ph">Photo principale</div>'}${v.photo2 || v.photo3 ? `<div class="thumbs">${v.photo2 ? `<img src="${O.safeImg(v.photo2)}" alt="">` : ''}${v.photo3 ? `<img src="${O.safeImg(v.photo3)}" alt="">` : ''}</div>` : ''}</div>
        <div class="row1"><div class="ttl">${V(v.titre, 18)}</div><div class="price" style="color:${a}">${prix}${v.mention ? `<div class="small muted">${E(v.mention)}</div>` : ''}</div></div>
        <div class="row2"><div class="points">${String(v.points || '').split('\n').filter(x => x.trim()).map(x => `<div class="li"><span class="dot" style="background:${a}"></span><span>${E(x)}</span></div>`).join('')}</div><div class="ebs">${badge('Énergie', v.dpe, 'dpe')}${badge('Climat', v.ges, 'ges')}</div></div>
        <div class="pfoot">${D.logo(v.me_logo)}<div><div class="lab">${E(v.me_nom)}</div><div class="contact" style="color:${a}">${V(v.me_tel, 14)}</div></div></div></div>`] };
    },
    docTitle: v => `${v.transaction} ${v.titre || ''}`,
    ex: () => ({ titre: 'Maison 4 pièces avec jardin', ville: 'Angers — La Doutre', prix: '289000', mention: 'Honoraires inclus, à la charge du vendeur', points: '92 m² habitables\nJardin de 180 m² exposé sud\nTrois chambres\nGarage et cave\nProche tramway et écoles', dpe: 'C', ges: 'B', me_nom: 'Agence des Deux Rives', me_tel: '02 41 00 00 00' }),
    legal: c => ({ points: ({ fr: ['Une annonce de vente ou location affiche en général la classe énergie et climat, le prix avec les honoraires et leur charge, et pour la location les charges.'], be: ['La publicité doit mentionner les indicateurs du certificat PEB, dont les règles varient selon la Région.'], ch: ['Le certificat énergétique (CECB) dépend des cantons.'], lu: ['Les annonces indiquent les classes du passeport énergétique.'], qc: ['Les obligations diffèrent : pas d’étiquette énergie obligatoire comme en Europe.'] })[c], src: [] })
  });

  /* ---------- Étiquettes énergie ---------- */
  O.ENERGY_COLORS = { dpe: ['#009c6d', '#52b153', '#a5cc74', '#f4e70f', '#f0b50f', '#eb8235', '#d7221f'], ges: ['#a4dbf8', '#8cb4d3', '#7792b1', '#606f8f', '#4d5271', '#393551', '#281b35'] };
  O.ENERGY_TEXT = { dpe: ['#fff', '#fff', '#12351f', '#3a3600', '#3d2b00', '#fff', '#fff'], ges: ['#10303f', '#10303f', '#fff', '#fff', '#fff', '#fff', '#fff'] };
  const ECH = {
    fr: { e: [70, 110, 180, 250, 330, 420], g: [6, 11, 30, 50, 70, 100], L: 'ABCDEFG' },
    wal: { e: [0, 45, 85, 170, 255, 340, 425, 510], L: ['A++', 'A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G'] },
    bxl: { e: [45, 95, 150, 210, 275, 345], L: 'ABCDEFG' }
  };
  const klass = (x, t) => { let i = 0; while (i < t.length && x > t[i]) i++; return i; };
  T({
    id: 'etiquette-energie', cat: 'logement', icon: '⚡', title: 'Étiquettes énergie (DPE, PEB)', desc: 'DPE et GES français, PEB wallon ou bruxellois, à imprimer à la taille voulue.',
    countries: ['fr', 'be'],
    form: (v, c) => [
      { t: 'Valeurs du certificat', fields: [
        F.seg('region', 'Région', [['wal', 'Wallonie'], ['bxl', 'Bruxelles']], { if: () => c === 'be' }),
        F.num('energie', 'Consommation (kWh/m²/an)', { h: 'Reprenez la valeur de votre diagnostic ou certificat.' }),
        F.num('climat', 'Émissions (kg CO₂/m²/an)', { if: () => c === 'fr' }),
        F.sel('taille', 'Taille', [['1', 'Grande'], ['0.7', 'Moyenne'], ['0.45', 'Petite']])
      ] }
    ],
    render: v => {
      const fr = v.pays === 'fr', E_ = fr ? ECH.fr : ECH[v.region], k = +v.taille;
      const bars = (val, seuils, L, cols, txt, unit, titre) => {
        const has = val !== '' && val !== undefined, idx = has ? klass(O.num(val), seuils) : -1, n = L.length;
        return `<div class="energy" style="width:${170 * k}mm"><div class="etitle" style="font-size:${15 * k}pt">${titre}</div>` + [...L].map((l, i) => {
          const ci = n === 7 ? i : Math.round(i * 6 / (n - 1));
          return `<div class="erow" style="height:${9.5 * k}mm"><div class="ebar" style="width:${(36 + i * (60 / n)) * k}mm;background:${cols[ci]};color:${txt[ci]};font-size:${14 * k}pt">${l}</div>${i === idx ? `<div class="eval" style="font-size:${14 * k}pt">${O.fmt(O.num(val), 0)} ${unit}</div>` : ''}</div>`;
        }).join('') + '</div>';
      };
      let html = bars(v.energie, E_.e, E_.L, O.ENERGY_COLORS.dpe, O.ENERGY_TEXT.dpe, 'kWh/m²/an', fr ? 'Consommation énergétique' : 'Performance énergétique (PEB)');
      if (fr) html += bars(v.climat, E_.g, E_.L, O.ENERGY_COLORS.ges, O.ENERGY_TEXT.ges, 'kg CO2/m²/an', 'Émissions de gaz à effet de serre');
      return { paper: { m: 16 }, cls: 'doc', pages: [`<div class="energies">${html}</div>`] };
    },
    docTitle: () => 'Etiquettes energie',
    ex: () => ({ energie: '165', climat: '12' }),
    legal: c => ({ points: ({ fr: ['Seuils du DPE pour les logements (énergie primaire et émissions). En France, la classe finale d’un DPE est la moins bonne des deux ; les très petites surfaces ont des seuils adaptés.', 'Cet outil illustre une étiquette : il ne remplace pas un diagnostic réalisé par un diagnostiqueur certifié.'], be: ['Les échelles PEB diffèrent entre Wallonie et Bruxelles. Seul le certificat établi par un certificateur agréé fait foi.'] })[c], src: [] })
  });

  T({
    id: 'etiquette-boite-lettres', cat: 'logement', icon: '📮', title: 'Étiquette de boîte aux lettres', desc: 'Des étiquettes nettes à découper, avec ou sans « Stop pub ».',
    form: () => [
      { t: 'Étiquettes', fields: [F.area('noms', 'Noms (un par ligne)', { rows: 4 }), F.text('complement', 'Complément', { ph: 'Appartement 12 · 2e étage' }), F.seg('pub', 'Publicité', [['', 'Aucune mention'], ['stop', 'Stop pub']]), F.num('copies', 'Exemplaires', { d: 6, w: 1 })] },
      { t: 'Style', fields: [F.seg('style', 'Style', [['moderne', 'Moderne'], ['elegant', 'Élégant'], ['laiton', 'Laiton']]), F.color('accent', 'Couleur', { d: '#161233' }), F.num('larg', 'Largeur (mm)', { d: 90, w: 1 }), F.num('haut', 'Hauteur (mm)', { d: 35, w: 1 })] },
      { t: 'Découpe', fields: [O.cutField()] }
    ],
    render: v => {
      const w = Math.min(180, Math.max(40, O.num(v.larg))), h = Math.min(120, Math.max(15, O.num(v.haut)));
      const noms = String(v.noms || 'Votre nom').split('\n').filter(x => x.trim());
      const one = `<div class="bal ${v.style}" data-ajuste style="width:${w}mm;height:${h}mm;${v.style === 'laiton' ? '' : 'border-color:' + v.accent + ';color:' + v.accent}"><div>${noms.map(n => `<div class="n" style="font-size:${Math.min(18, h * 1.5 / (noms.length + 1))}pt">${E(n)}</div>`).join('')}${v.complement ? `<div class="c">${E(v.complement)}</div>` : ''}${v.pub ? '<div class="stop">STOP PUB</div>' : ''}</div></div>`;
      const copies = Math.max(1, Math.min(200, Math.round(O.num(v.copies)) || 1));
      return O.grid({ pays: v.pays, w, h, gap: 4, items: Array(copies).fill(one), traits: v.traits });
    },
    docTitle: () => 'Etiquettes boite aux lettres',
    ex: () => ({ noms: 'Sarah BENALI\nThomas ROUX', complement: 'Appartement 12', pub: 'stop' })
  });
})(window);
