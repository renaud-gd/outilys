/* Outilys — démarches et actes entre particuliers, état des lieux, frais, congés, photos en PDF. */
(function (g) {
  'use strict';
  const O = g.O, F = O.F, D = O.D, V = O.val, E = O.esc, T = O.tool;

  const sig = () => ({ t: 'Signature et présentation', fields: D.signatureFields().concat(D.styleFields()) });
  const A4 = (v, flow, m) => ({ paper: { w: 210, h: 297, m: m || 20 }, cls: D.cls(v), flow });
  const num = s => O.num(s);

  /* Personne : civilité, identité, naissance, adresse. */
  const personne = (p, titre) => ({
    t: titre, fields: [
      F.sel(p + 'civ', 'Civilité', [['', '—'], ['Madame', 'Madame'], ['Monsieur', 'Monsieur']], { w: 1 }),
      F.text(p + 'nom', 'Prénom et nom', { w: 2 }),
      F.date(p + 'naiss', 'Date de naissance', { w: 1 }),
      F.text(p + 'lieu', 'Lieu de naissance', { w: 2 }),
      F.text(p + 'adr', 'Adresse'),
      F.text(p + 'cpville', 'Code postal et ville')
    ]
  });
  const identite = (v, p) => `${E(v[p + 'civ'] || '')} <strong>${V(v[p + 'nom'], 24)}</strong>, ${D.ne(v[p + 'civ'], O.dv(v[p + 'naiss'], 14), V(v[p + 'lieu'], 14))}, demeurant ${V(v[p + 'adr'], 24)}, ${V(v[p + 'cpville'], 16)}`;
  const exPers = (p, civ, nom, naiss, lieu, adr, cp) => ({ [p + 'civ']: civ, [p + 'nom']: nom, [p + 'naiss']: naiss, [p + 'lieu']: lieu, [p + 'adr']: adr, [p + 'cpville']: cp });
  const EX_A = () => exPers('a_', 'Madame', 'Camille Durand', '1988-04-12', 'Nantes', '21 rue des Lilas', '44000 Nantes');
  const EX_B = () => exPers('b_', 'Monsieur', 'Hugo Martin', '1992-09-03', 'Rennes', '8 rue du Verger', '35000 Rennes');

  /* ---------- Reconnaissance de dette ---------- */
  T({
    id: 'reconnaissance-dette', cat: 'juridique', icon: '🤝', title: 'Reconnaissance de dette', desc: 'Prêt entre particuliers : montant en chiffres et en lettres, échéances et intérêts.',
    countries: O.TOUS, word: true,
    form: () => [
      personne('b_', 'Le débiteur (celui qui emprunte)'), personne('a_', 'Le créancier (celui qui prête)'),
      { t: 'La somme et le remboursement', fields: [
        F.num('montant', 'Montant prêté', { w: 1 }), F.date('verse', 'Versé le', { w: 1 }),
        F.sel('moyen', 'Versé par', ['virement bancaire', 'chèque', 'espèces'], { w: 1, autre: true }),
        F.seg('mode', 'Remboursement', [['une', 'En une fois'], ['mensuel', 'Par mensualités']]),
        F.date('echeance', 'Au plus tard le', { if: v => v.mode === 'une' }),
        F.num('nb', 'Nombre de mensualités', { d: '12', w: 1, if: v => v.mode === 'mensuel' }),
        F.date('debut', 'Première mensualité', { w: 2, if: v => v.mode === 'mensuel' }),
        F.num('taux', 'Intérêts annuels en % (facultatif)', { h: 'Laissez vide pour un prêt sans intérêt. Le taux ne doit pas dépasser le taux d’usure.' })
      ] },
      sig()
    ],
    render: v => {
      const c = v.pays, m = num(v.montant), nb = Math.max(1, Math.round(num(v.nb)) || 1), taux = num(v.taux);
      const cur = m ? `<strong>${O.money(m, c)}</strong> (${E(O.words(m, c))})` : V('', 30) + ' (en chiffres et en lettres)';
      const mens = m && !taux ? m / nb : m && taux ? m * (taux / 1200) / (1 - Math.pow(1 + taux / 1200, -nb)) : 0;
      const flow = [
        D.title('Reconnaissance de dette'),
        `<p class="j">${D.je(v.b_civ, identite(v, 'b_'))} ci-après « ${v.b_civ === 'Madame' ? 'la débitrice' : 'le débiteur'} »,</p>`,
        `<p class="j">reconnais devoir à ${identite(v, 'a_')}, ci-après « le créancier »,</p>`,
        `<p class="j">la somme de ${cur}, qui m’a été remise à titre de prêt le ${O.dv(v.verse)} par ${E(v.moyen)}.</p>`,
        { h: '<h2>Remboursement</h2>', cls: 'keep' },
        v.mode === 'une'
          ? `<p class="j">Je m’engage à rembourser la totalité de cette somme au plus tard le ${O.dv(v.echeance)}.</p>`
          : `<p class="j">Je m’engage à rembourser cette somme en ${nb} mensualités${mens ? ' de ' + O.money(mens, c) + (taux ? '' : ' (la dernière ajustée au centime)') : ''}, à compter du ${O.dv(v.debut)}.</p>`,
        `<p class="j">${taux ? `Le prêt produit des intérêts au taux annuel de ${E(String(v.taux).replace('.', ','))} %.` : 'Le prêt est consenti sans intérêt.'}</p>`,
        `<p class="j">Fait en deux exemplaires originaux, un pour chacune des parties.</p>`,
        D.fait(v),
        `<p class="small">Avant de signer, le débiteur inscrit de sa main : « Bon pour reconnaissance de dette de la somme de … (en chiffres) … (en toutes lettres) ».</p>`,
        D.sign([['Le débiteur', 'Mention manuscrite et signature'], ['Le créancier', 'Signature']])
      ];
      return A4(v, flow);
    },
    docTitle: v => 'Reconnaissance de dette ' + (v.b_nom || ''),
    ex: () => Object.assign(EX_A(), EX_B(), { montant: '2400', verse: O.today(), mode: 'mensuel', nb: '12', debut: O.addDays(O.today(), 30), lieu: 'Nantes' }),
    legal: c => ({
      points: ({
        fr: ['Mentions indiquées par Justice.fr : date, identité complète des deux parties (avec date et lieu de naissance), somme en chiffres et en lettres, date d’exigibilité, taux s’il y en a un, signature du débiteur. En cas d’écart, la somme en lettres l’emporte.', 'La créance se prescrit par 5 ans après la date d’exigibilité. Selon le montant, le prêt doit être déclaré aux impôts.'],
        be: ['La preuve des actes est régie par le livre 8 du Code civil. Écrivez la somme en chiffres et en lettres et faites précéder la signature de la mention manuscrite ; faites vérifier la formule exigée.'],
        ch: ['Art. 17 CO : la reconnaissance de dette est valable même sans énoncer sa cause. Signature manuscrite requise en pratique pour la preuve.'],
        lu: ['Écrivez la somme en chiffres et en lettres de la main du débiteur ; vérifiez la règle applicable avant un montant important.'],
        qc: ['Pour un montant important, faites relire le document ou passez devant notaire.']
      })[c],
      src: ({ fr: ['frDette'], be: [], ch: ['chCO'], lu: [], qc: [] })[c]
    })
  });

  /* ---------- Attestation sur l'honneur ---------- */
  T({
    id: 'attestation-honneur', cat: 'juridique', icon: '🖊️', title: 'Attestation sur l’honneur', desc: 'Déclaration libre, avec vos informations d’identité et la formule d’usage.',
    countries: O.TOUS, word: true,
    form: () => [personne('a_', 'Vous'), { t: 'Ce que vous attestez', fields: [F.area('texte', 'J’atteste sur l’honneur que…', { rows: 5, ph: 'je n’exerce aucune activité professionnelle depuis le…' }), F.text('usage', 'Destinée à (facultatif)')] }, sig()],
    render: v => A4(v, [
      D.title('Attestation sur l’honneur'),
      `<p class="j">${D.je(v.a_civ, identite(v, 'a_'))}</p>`,
      `<p class="j">atteste sur l’honneur que ${v.texte ? O.nl(v.texte.replace(/^que\s+/i, '')) : V('', 70)}</p>`,
      v.usage ? `<p class="j">Cette attestation est établie pour être remise à ${E(v.usage)}.</p>` : `<p class="j">Cette attestation est établie pour servir et valoir ce que de droit.</p>`,
      v.pays === 'fr' ? '<p class="small">J’ai connaissance des sanctions prévues par le code pénal en cas d’établissement d’une attestation faisant état de faits matériellement inexacts (art. 441-7).</p>' : '<p class="small">Je certifie que ces informations sont exactes et j’ai connaissance des sanctions prévues en cas de fausse déclaration.</p>',
      D.fait(v), D.sign([['Signature', 'précédée de la mention « lu et approuvé »']])
    ]),
    docTitle: v => 'Attestation sur l’honneur ' + (v.a_nom || ''),
    ex: () => Object.assign(EX_A(), { texte: 'je réside à l’adresse indiquée ci-dessus depuis le 1er mars 2024.', usage: 'la mairie de Nantes', lieu: 'Nantes' }),
    legal: c => ({ points: ['Une attestation sur l’honneur n’a pas de forme imposée. Certains organismes fournissent leur propre formulaire : utilisez-le dans ce cas.'].concat(c === 'fr' ? ['Établir une attestation contenant des faits inexacts est puni pénalement (art. 441-7 du code pénal).'] : []), src: [] })
  });

  /* ---------- Procuration ---------- */
  T({
    id: 'procuration', cat: 'juridique', icon: '📨', title: 'Procuration', desc: 'Donner pouvoir à quelqu’un : colis, démarche, réunion, administration.',
    countries: O.TOUS, word: true,
    form: () => [
      personne('a_', 'Vous (le mandant)'), personne('b_', 'La personne mandatée (le mandataire)'),
      { t: 'Le pouvoir donné', fields: [
        F.sel('type', 'Objet', [['colis', 'Retirer un colis ou un recommandé'], ['admin', 'Effectuer une démarche administrative'], ['reunion', 'Me représenter à une assemblée ou réunion'], ['libre', 'Autre (texte libre)']]),
        F.area('detail', 'Précisez', { rows: 3 }),
        F.date('jusque', 'Valable jusqu’au', { h: 'Une procuration précise et limitée dans le temps vous protège.' })
      ] }, sig()
    ],
    render: v => {
      const acte = { colis: 'retirer en mon nom le colis ou le courrier recommandé qui m’est adressé', admin: 'effectuer en mon nom la démarche administrative précisée ci-dessous', reunion: 'me représenter, prendre part aux débats et voter en mon nom à la réunion précisée ci-dessous', libre: 'accomplir en mon nom les actes précisés ci-dessous' }[v.type];
      return A4(v, [
        D.title('Procuration'),
        `<p class="j">${D.je(v.a_civ, identite(v, 'a_'))}</p>`,
        `<p class="j">donne pouvoir à ${identite(v, 'b_')},</p>`,
        `<p class="j">à l’effet de ${acte}.</p>`,
        `<p class="j">${v.detail ? O.nl(v.detail) : V('', 90)}</p>`,
        v.jusque ? `<p class="j">La présente procuration est valable jusqu’au ${O.dv(v.jusque)} inclus et ne permet aucun autre acte.</p>` : '<p class="j">La présente procuration est limitée à l’acte décrit ci-dessus.</p>',
        '<p class="small">Joindre une copie de la pièce d’identité du mandant ; le mandataire présente la sienne.</p>',
        D.fait(v), D.sign([['Le mandant', '« Bon pour pouvoir » et signature'], ['Le mandataire', '« Bon pour acceptation » et signature']])
      ]);
    },
    docTitle: v => 'Procuration ' + (v.b_nom || ''),
    ex: () => Object.assign(EX_A(), EX_B(), { type: 'colis', detail: 'Colis en attente au bureau de poste de la rue Crébillon, avis de passage n° 6X 123 456.', jusque: O.addDays(O.today(), 15), lieu: 'Nantes' }),
    legal: c => ({ points: ['Ce modèle sert aux actes courants. Une vente immobilière, une donation ou certains actes bancaires exigent une forme particulière (notaire, formulaire de la banque).'].concat(c === 'fr' ? ['Vote : la procuration électorale se fait avec la démarche officielle, pas avec ce modèle.'] : []), src: c === 'fr' ? ['frProcVote'] : [] })
  });

  /* ---------- Vente entre particuliers ---------- */

  /* ---------- Reçu de paiement ---------- */
  T({
    id: 'recu-paiement', cat: 'juridique', icon: '🧾', title: 'Reçu de paiement', desc: 'Acompte, solde, caution, espèces : un reçu clair avec la somme en lettres.',
    countries: O.TOUS, word: true,
    form: () => [
      D.moi('Vous (qui recevez l’argent)'),
      { t: 'Le paiement', fields: [F.text('payeur', 'Reçu de'), F.num('montant', 'Montant', { w: 1 }), F.sel('moyen', 'Moyen', ['espèces', 'virement bancaire', 'chèque', 'carte bancaire'], { w: 1, autre: true }), F.date('paye', 'Payé le', { d: () => O.today(), w: 1 }), F.text('motif', 'Pour'), F.seg('nature', 'Nature', [['solde', 'Paiement complet'], ['acompte', 'Acompte'], ['caution', 'Caution']]), F.num('reste', 'Reste dû', { if: v => v.nature === 'acompte' })] },
      sig()
    ],
    render: v => {
      const m = num(v.montant), c = v.pays;
      return A4(v, [
        `<div class="expediteur"><strong>${V(v.moi_nom, 18)}</strong><br>${V(v.moi_adr, 24)}<br>${V(v.moi_cpville, 18)}</div>`,
        D.title('Reçu', 'N’est pas une facture'),
        `<p class="j">${D.je(v.moi_civ, V(v.moi_nom, 20))} reconnais avoir reçu de ${V(v.payeur, 22)} la somme de ${m ? '<strong>' + O.money(m, c) + '</strong> (' + E(O.words(m, c)) + ')' : V('', 30)}, le ${O.dv(v.paye)}, par ${E(v.moyen)}.</p>`,
        `<p class="j">Ce paiement correspond ${v.nature === 'acompte' ? 'à un acompte sur' : v.nature === 'caution' ? 'à une caution (dépôt de garantie) pour' : 'au règlement complet de'} : ${V(v.motif, 40)}.</p>`,
        v.nature === 'acompte' && v.reste ? `<p>Reste dû : <strong>${O.money(num(v.reste), c)}</strong>.</p>` : '',
        v.moyen === 'chèque' ? '<p class="small">Sous réserve d’encaissement du chèque.</p>' : '',
        D.fait(v), D.sign([['Signature', 'de la personne qui reçoit']])
      ]);
    },
    docTitle: v => 'Reçu ' + (v.payeur || ''),
    ex: () => ({ moi_civ: 'Madame', moi_nom: 'Camille Durand', moi_adr: '21 rue des Lilas', moi_cpville: '44000 Nantes', payeur: 'M. Hugo Martin', montant: '150', motif: 'la vente d’un vélo de ville', nature: 'acompte', reste: '30', lieu: 'Nantes' }),
    legal: () => ({ points: ['Un professionnel qui vend ou preste un service établit une facture ou un ticket : ce reçu ne les remplace pas.'], src: [] })
  });

  /* ---------- Mise en demeure ---------- */
  T({
    id: 'mise-en-demeure', cat: 'courriers', icon: '⚠️', title: 'Mise en demeure', desc: 'Réclamer un paiement ou une prestation, avec un délai clair, avant d’agir.',
    countries: O.TOUS, word: true,
    form: () => [
      D.moi(),
      { t: 'Destinataire', fields: [F.text('dest_nom', 'Nom ou société'), F.text('dest_adr', 'Adresse'), F.text('dest_cpville', 'Code postal et ville')] },
      { t: 'Ce que vous réclamez', fields: [F.seg('genre', 'Nature', [['somme', 'Une somme'], ['action', 'Une exécution']]), F.num('montant', 'Somme due', { if: v => v.genre === 'somme' }), F.area('origine', 'Origine de la créance ou de l’obligation', { rows: 3, ph: 'facture n°… du…, prêt du…, devis accepté le…' }), F.area('demande', 'Ce qui doit être fait', { rows: 2, if: v => v.genre === 'action' }), F.num('delai', 'Délai accordé (jours)', { d: '8' }), F.area('relances', 'Relances déjà faites (facultatif)', { rows: 2 })] },
      sig()
    ],
    render: v => {
      const c = v.pays, m = num(v.montant), j = Math.max(1, Math.round(num(v.delai)) || 8);
      const body = [
        v.origine ? `Je vous rappelle les faits suivants : ${O.nl(v.origine)}` : 'Je vous rappelle les faits suivants : ' + V('', 50),
        v.relances ? O.nl(v.relances) : '',
        v.genre === 'somme'
          ? `Par la présente, je vous <strong>mets en demeure</strong> de me payer la somme de ${m ? '<strong>' + O.money(m, c) + '</strong>' : V('', 20)} dans un délai de ${j} jours à compter de la réception de ce courrier.`
          : `Par la présente, je vous <strong>mets en demeure</strong> d’exécuter ce qui suit dans un délai de ${j} jours à compter de la réception de ce courrier : ${v.demande ? O.nl(v.demande) : V('', 50)}`,
        'À défaut, je me réserve le droit de saisir la juridiction compétente, sans autre avis, et de demander les intérêts et dommages auxquels j’ai droit' + (c === 'fr' && v.genre === 'somme' ? ', les intérêts au taux légal courant à compter de la présente mise en demeure' : '') + '.',
        'Une solution amiable reste possible si vous me contactez dans ce délai.'
      ];
      return D.letter(v, { to: [`<strong>${V(v.dest_nom, 22)}</strong>`, V(v.dest_adr, 22), V(v.dest_cpville, 18)], mode: c === 'qc' ? 'Courrier recommandé' : 'Lettre recommandée avec accusé de réception', objet: 'Mise en demeure', body });
    },
    docTitle: v => 'Mise en demeure ' + (v.dest_nom || ''),
    ex: () => ({ moi_nom: 'Camille Durand', moi_adr: '21 rue des Lilas', moi_cpville: '44000 Nantes', dest_nom: 'Société Rénov’Ouest', dest_adr: '4 rue des Ateliers', dest_cpville: '44800 Saint-Herblain', genre: 'somme', montant: '850', origine: 'Acompte versé le 3 septembre 2026 pour des travaux qui n’ont jamais commencé.', delai: '8', relances: 'Mes messages des 2 et 17 octobre sont restés sans réponse.', lieu: 'Nantes' }),
    legal: c => ({ points: ({ fr: ['Art. 1344 du Code civil : le débiteur est mis en demeure par une sommation ou un acte contenant une interpellation suffisante. Envoyez en recommandé avec accusé de réception et gardez une copie.', 'Pour une somme d’argent, les intérêts au taux légal courent à compter de la mise en demeure (art. 1344-1).'], be: ['Envoyez en recommandé et conservez la preuve. Entre professionnel et consommateur, des règles spécifiques encadrent le recouvrement de dettes.'], ch: ['La mise en demeure (interpellation, art. 102 CO) fait courir la demeure du débiteur.'], lu: ['Envoyez en recommandé et conservez la preuve de l’envoi.'], qc: ['La mise en demeure écrite précède généralement un recours aux petites créances.'] })[c], src: [] })
  });

  /* ---------- État des lieux ---------- */
  const PIECES = ['Entrée', 'Séjour', 'Cuisine', 'Chambre', 'Salle de bains', 'WC'];
  const ETATS = ['', 'Neuf', 'Très bon', 'Bon', 'Usage', 'Mauvais'];
  T({
    id: 'etat-des-lieux', cat: 'logement', icon: '🔍', title: 'État des lieux', desc: 'Entrée ou sortie, pièce par pièce, avec compteurs, clés et signatures.',
    countries: ['fr', 'be', 'ch', 'lu', 'qc'], word: true,
    form: () => [
      { t: 'Le logement', fields: [F.seg('type', 'État des lieux', [['entree', 'D’entrée'], ['sortie', 'De sortie']]), F.date('jour', 'Date de l’état des lieux', { d: () => O.today() }), F.text('bien', 'Adresse du logement'), F.date('date_entree', 'Date de l’état des lieux d’entrée', { if: v => v.type === 'sortie' }), F.text('nouvelle_adr', 'Nouvelle adresse du locataire', { if: v => v.type === 'sortie' })] },
      { t: 'Les parties', fields: [F.text('bail_nom', 'Bailleur'), F.text('bail_adr', 'Adresse du bailleur'), F.text('loc_nom', 'Locataire(s)'), F.text('mandataire', 'Mandataire éventuel (nom et adresse)')] },
      { t: 'Compteurs', fields: [F.text('elec', 'Électricité', { w: 1 }), F.text('gaz', 'Gaz', { w: 1 }), F.text('eau', 'Eau', { w: 1 }), F.text('chauffage', 'Chauffage et eau chaude')] },
      { t: 'Clés remises', fields: [F.list('cles', 'Clés et badges', [F.text('quoi', 'Porte ou usage', { w: 2 }), F.num('nb', 'Nombre', { w: 1 })], { add: 'Ajouter une clé', d: () => [{ quoi: 'Porte d’entrée', nb: '' }, { quoi: 'Immeuble', nb: '' }, { quoi: 'Boîte aux lettres', nb: '' }] })] },
      { t: 'Pièce par pièce', fields: [F.list('pieces', 'Pièces', [F.text('nom', 'Pièce', { w: 3 }), F.sel('sols', 'Sols', ETATS, { w: 1 }), F.sel('murs', 'Murs', ETATS, { w: 1 }), F.sel('plafond', 'Plafond', ETATS, { w: 1 }), F.area('obs', 'Équipements et observations', { rows: 2 })], { add: 'Ajouter une pièce', d: () => PIECES.map(nom => ({ nom })) }), F.area('general', 'Observations générales', { rows: 3 })] },
      sig()
    ],
    render: v => {
      const out = v.type === 'sortie', cell = s => s ? E(s) : '';
      const flow = [
        D.title('État des lieux ' + (out ? 'de sortie' : 'd’entrée'), 'Établi le ' + O.dv(v.jour)),
        `<table class="simple"><tr><td>Logement</td><td>${V(v.bien, 40)}</td></tr><tr><td>Bailleur</td><td>${V(v.bail_nom, 24)} — ${V(v.bail_adr, 30)}</td></tr><tr><td>Locataire(s)</td><td>${V(v.loc_nom, 30)}</td></tr>${v.mandataire ? `<tr><td>Mandataire</td><td>${E(v.mandataire)}</td></tr>` : ''}${out ? `<tr><td>Entrée dans les lieux</td><td>${O.dv(v.date_entree)}</td></tr><tr><td>Nouvelle adresse du locataire</td><td>${V(v.nouvelle_adr, 30)}</td></tr>` : ''}</table>`,
        { h: '<h2>Relevés des compteurs</h2>', cls: 'keep' },
        `<table class="grille"><tr><th>Électricité</th><th>Gaz</th><th>Eau</th><th>Chauffage / eau chaude</th></tr><tr><td>${cell(v.elec) || '&nbsp;'}</td><td>${cell(v.gaz)}</td><td>${cell(v.eau)}</td><td>${cell(v.chauffage)}</td></tr></table>`,
        { h: '<h2>Clés et moyens d’accès remis</h2>', cls: 'keep' },
        `<table class="grille"><tr><th>Porte ou usage</th><th>Nombre</th></tr>${(v.cles || []).map(k => `<tr><td>${cell(k.quoi) || '&nbsp;'}</td><td>${cell(k.nb)}</td></tr>`).join('')}</table>`,
        { h: '<h2>État du logement, pièce par pièce</h2>', cls: 'keep' },
        ...(v.pieces || []).map(p => `<table class="grille piece"><tr><th colspan="3">${cell(p.nom) || 'Pièce'}</th></tr><tr><td>Sols : ${cell(p.sols)}</td><td>Murs : ${cell(p.murs)}</td><td>Plafond : ${cell(p.plafond)}</td></tr><tr><td colspan="3" class="obs">Équipements et observations : ${O.nl(p.obs || '')}</td></tr></table>`),
        v.general ? `<p><strong>Observations générales :</strong> ${O.nl(v.general)}</p>` : '',
        '<p class="small">Établi contradictoirement, en autant d’exemplaires que de parties. Chaque partie en reçoit un à la signature.</p>',
        D.fait(v), D.sign([['Le bailleur', 'ou son mandataire'], ['Le(s) locataire(s)', '']])
      ];
      return A4(v, flow, 16);
    },
    docTitle: v => `État des lieux ${v.type === 'sortie' ? 'sortie' : 'entrée'} ${v.loc_nom || ''}`,
    ex: () => ({ type: 'entree', bien: '12 rue Sainte-Claire, 2e étage, 69002 Lyon', bail_nom: 'Dominique Roux', bail_adr: '5 avenue des Tilleuls, 69006 Lyon', loc_nom: 'Sarah Benali', elec: '12 458 kWh', gaz: '3 207 m³', eau: '845 m³', cles: [{ quoi: 'Porte d’entrée', nb: '3' }, { quoi: 'Immeuble (badge)', nb: '2' }, { quoi: 'Boîte aux lettres', nb: '2' }], pieces: [{ nom: 'Entrée', sols: 'Bon', murs: 'Très bon', plafond: 'Très bon', obs: 'Placard avec deux portes coulissantes.' }, { nom: 'Séjour', sols: 'Bon', murs: 'Bon', plafond: 'Très bon', obs: 'Parquet rayé près de la fenêtre. Deux radiateurs.' }, { nom: 'Cuisine', sols: 'Très bon', murs: 'Bon', plafond: 'Bon', obs: 'Plaques et hotte en état de marche.' }, { nom: 'Chambre', sols: 'Bon', murs: 'Usage', plafond: 'Bon', obs: 'Traces de fixation sur un mur.' }, { nom: 'Salle de bains', sols: 'Bon', murs: 'Bon', plafond: 'Usage', obs: 'Joint de douche à surveiller.' }], lieu: 'Lyon' }),
    legal: c => ({ points: ({ fr: ['Décret n° 2016-382 : type d’état des lieux, date, adresse, noms et domiciles des parties (et mandataires), relevés des compteurs individuels, détail et destination des clés, description et état de chaque pièce, signatures. À la sortie : nouvelle adresse du locataire et date de l’état des lieux d’entrée.'], be: ['L’état des lieux d’entrée détaillé est encadré par le droit régional du bail ; vérifiez les règles de votre Région (délais, enregistrement).'], ch: ['Aucune forme fédérale imposée ; certains cantons ont leurs usages. Les défauts doivent être signalés rapidement.'], lu: ['Vérifiez les obligations prévues par la loi sur le bail à usage d’habitation et par votre contrat.'], qc: ['Vérifiez les règles du Tribunal administratif du logement ; un constat signé reste une preuve utile.'] })[c], src: c === 'fr' ? ['frEDL'] : [] })
  });

  /* ---------- Note de frais ---------- */
  T({
    id: 'note-de-frais', cat: 'commerce', icon: '💳', title: 'Note de frais', desc: 'Repas, trajets, kilomètres, achats : totaux calculés, prête à signer.',
    countries: O.TOUS, word: true,
    form: () => [
      D.moi('Vous'),
      { t: 'La note', fields: [F.text('entreprise', 'Entreprise'), F.text('periode', 'Période ou mission', { ph: 'Novembre 2026, salon de Lyon…' }), F.num('avance', 'Avance déjà reçue')] },
      { t: 'Dépenses', fields: [F.list('frais', 'Dépenses', [F.date('jour', 'Date', { w: 1 }), F.text('desc', 'Objet', { w: 2 }), F.num('montant', 'Montant', { w: 1 })], { add: 'Ajouter une dépense', min: 1 })] },
      { t: 'Kilomètres', fields: [F.num('km', 'Kilomètres parcourus', { w: 1 }), F.num('taux_km', 'Indemnité par km', { w: 1, h: 'Selon le barème appliqué dans votre entreprise.' })] },
      sig()
    ],
    render: v => {
      const c = v.pays, rows = (v.frais || []).filter(r => r.desc || r.montant), km = num(v.km) * num(v.taux_km);
      const tot = O.round(rows.reduce((s, r) => s + num(r.montant), 0) + km), av = num(v.avance);
      return A4(v, [
        D.title('Note de frais', E(v.periode || '')),
        `<table class="simple"><tr><td>Demandeur</td><td>${V(v.moi_nom, 24)}</td></tr><tr><td>Entreprise</td><td>${V(v.entreprise, 24)}</td></tr></table>`,
        `<table class="grille"><tr><th>Date</th><th>Objet</th><th class="r">Montant</th></tr>${rows.map(r => `<tr><td>${r.jour ? E(O.date(r.jour, false)) : ''}</td><td>${E(r.desc || '')}</td><td class="r">${O.money(num(r.montant), c)}</td></tr>`).join('')}${km ? `<tr><td></td><td>Indemnité kilométrique : ${E(v.km)} km × ${E(String(v.taux_km).replace('.', ','))}</td><td class="r">${O.money(km, c)}</td></tr>` : ''}</table>`,
        `<table class="simple tot"><tr><td>Total des dépenses</td><td class="r">${O.money(tot, c)}</td></tr>${av ? `<tr><td>Avance déduite</td><td class="r">− ${O.money(av, c)}</td></tr>` : ''}<tr class="strong"><td>${tot - av < 0 ? 'À restituer' : 'À rembourser'}</td><td class="r">${O.money(Math.abs(tot - av), c)}</td></tr></table>`,
        '<p class="small">Les justificatifs sont joints. Je certifie avoir engagé ces dépenses à titre professionnel.</p>',
        D.fait(v), D.sign([['Le demandeur', ''], ['Validation', 'Nom, date et signature']])
      ], 16);
    },
    docTitle: v => 'Note de frais ' + (v.periode || ''),
    total: v => O.money((v.frais || []).reduce((s, r) => s + num(r.montant), 0) + num(v.km) * num(v.taux_km), v.pays),
    ex: () => ({ moi_nom: 'Camille Durand', entreprise: 'Atelier Lumen', periode: 'Salon de Lyon, novembre 2026', frais: [{ jour: '2026-11-18', desc: 'Train aller-retour', montant: '124' }, { jour: '2026-11-18', desc: 'Hôtel, une nuit', montant: '96' }, { jour: '2026-11-19', desc: 'Repas', montant: '23,50' }], km: '42', taux_km: '0,50', avance: '100', lieu: 'Nantes' }),
    legal: () => ({ points: ['Les barèmes kilométriques et les règles de remboursement diffèrent selon le pays et l’entreprise : saisissez le taux applicable. Conservez les justificatifs.'], src: [] })
  });

  /* ---------- Demande de congés ---------- */
  T({
    id: 'demande-conges', cat: 'travail', icon: '🌴', title: 'Demande de congés', desc: 'Courrier clair à l’employeur, avec dates et cases de réponse.',
    countries: O.TOUS, word: true,
    form: () => [
      D.moi(),
      { t: 'L’employeur', fields: [F.text('dest_nom', 'Entreprise ou responsable'), F.text('dest_adr', 'Adresse'), F.text('dest_cpville', 'Code postal et ville')] },
      { t: 'Le congé', fields: [F.sel('genre', 'Type', ['congés payés', 'congé sans solde', 'jours de récupération', 'congé pour événement familial'], { autre: true }), F.date('du', 'Du', { w: 1 }), F.date('au', 'Au (inclus)', { w: 1 }), F.date('reprise', 'Reprise le', { w: 1 }), F.text('motif', 'Précision (facultatif)')] },
      sig()
    ],
    render: v => D.letter(v, {
      to: [`<strong>${V(v.dest_nom, 22)}</strong>`, V(v.dest_adr, 22), V(v.dest_cpville, 18)], objet: 'Demande de ' + E(v.genre),
      body: [
        `Je souhaite bénéficier de ${v.genre === 'jours de récupération' ? 'jours de récupération' : v.genre === 'congés payés' ? 'congés payés' : 'un ' + E(v.genre)} du ${O.dv(v.du)} au ${O.dv(v.au)} inclus${v.motif ? ' (' + E(v.motif) + ')' : ''}.`,
        v.reprise ? `Je reprendrai mon poste le ${O.dv(v.reprise)}.` : '',
        'Je vous remercie de me faire part de votre réponse et reste disponible pour organiser la transmission de mes dossiers.',
        `<strong>Réponse de l’employeur :</strong> ${O.box()} accordé &nbsp; ${O.box()} refusé &nbsp; Date et signature :`
      ]
    }),
    docTitle: v => 'Demande de congés ' + (v.moi_nom || ''),
    ex: () => ({ moi_nom: 'Camille Durand', moi_adr: '21 rue des Lilas', moi_cpville: '44000 Nantes', dest_nom: 'Atelier Lumen, service du personnel', dest_adr: '14 rue des Tisserands', dest_cpville: '59000 Lille', du: '2027-02-15', au: '2027-02-19', reprise: '2027-02-22', lieu: 'Nantes' }),
    legal: () => ({ points: ['Les délais de demande, les règles de prise des congés et les jours accordés pour événements familiaux dépendent de la loi, de la convention applicable et de l’entreprise.'], src: [] })
  });

  /* ---------- Autorisation parentale ---------- */
  T({
    id: 'autorisation-parentale', cat: 'juridique', icon: '🧒', title: 'Autorisation parentale', desc: 'Sortie, activité, séjour ou personne autorisée à venir chercher l’enfant.',
    countries: O.TOUS, word: true,
    form: () => [
      D.moi('Le parent ou responsable légal'),
      { t: 'L’enfant et l’autorisation', fields: [F.text('enfant', 'Prénom et nom de l’enfant', { w: 2 }), F.date('naiss', 'Date de naissance', { w: 1 }), F.sel('enfant_civ', 'L’enfant est', [['', '—'], ['Madame', 'une fille'], ['Monsieur', 'un garçon']], { w: 1 }), F.sel('type', 'J’autorise', [['activite', 'à participer à une activité ou une sortie'], ['chercher', 'une personne à venir chercher l’enfant'], ['sejour', 'à participer à un séjour']], { autre: 'à…' }), F.text('quoi', 'Activité, lieu ou séjour', { if: v => v.type !== 'chercher' }), F.text('tiers', 'Personne autorisée et son lien', { if: v => v.type === 'chercher' }), F.date('du', 'Du', { w: 1 }), F.date('au', 'Au', { w: 1 }), F.check('soins', 'J’autorise les soins médicaux d’urgence', { d: true }), F.text('sante', 'Allergies ou traitement à signaler')] },
      sig()
    ],
    render: v => A4(v, [
      D.title('Autorisation parentale'),
      `<p class="j">${D.je(v.moi_civ, `<strong>${V(v.moi_nom, 22)}</strong>`)} demeurant ${V(v.moi_adr, 24)}, ${V(v.moi_cpville, 16)}, responsable ${v.moi_civ === 'Madame' ? 'légale' : 'légal'} de l’enfant <strong>${V(v.enfant, 22)}</strong>, ${D.ne(v.enfant_civ, O.dv(v.naiss, 14))},</p>`,
      `<p class="j">${!['activite', 'chercher', 'sejour'].includes(v.type) ? `autorise mon enfant ${V(v.type, 30)}${v.quoi ? ' : ' + E(v.quoi) : ''}` : v.type === 'chercher' ? `autorise ${V(v.tiers, 30)} à venir chercher mon enfant et à ${v.enfant_civ === 'Madame' ? 'la' : 'le'} raccompagner` : `autorise mon enfant à participer ${v.type === 'sejour' ? 'au séjour' : 'à l’activité'} suivant${v.type === 'sejour' ? '' : 'e'} : ${V(v.quoi, 40)}`}${v.du ? ', du ' + O.dv(v.du) : ''}${v.au ? ' au ' + O.dv(v.au) : ''}.</p>`,
      v.soins ? '<p class="j">J’autorise les responsables à prendre, en cas d’urgence, les mesures médicales nécessaires, et je demande qu’on me prévienne sans délai.</p>' : '',
      v.sante ? `<p><strong>À signaler :</strong> ${E(v.sante)}</p>` : '',
      `<p>Téléphone en cas d’urgence : <strong>${V(v.moi_tel, 18)}</strong></p>`,
      D.fait(v), D.sign([['Signature', 'du responsable légal']])
    ]),
    docTitle: v => 'Autorisation parentale ' + (v.enfant || ''),
    ex: () => ({ moi_civ: 'Madame', enfant_civ: 'Madame', moi_nom: 'Camille Durand', moi_adr: '21 rue des Lilas', moi_cpville: '44000 Nantes', moi_tel: '06 00 00 00 00', enfant: 'Lina Durand', naiss: '2018-06-02', type: 'activite', quoi: 'sortie à la ferme pédagogique avec le centre de loisirs', du: '2027-04-07', sante: 'Allergie aux arachides', lieu: 'Nantes' }),
    legal: c => ({ points: ['<strong>Ce modèle ne permet pas de voyager à l’étranger.</strong>'].concat(({ fr: ['Un mineur qui quitte la France sans ses parents a besoin du formulaire officiel AST (cerfa 15646) et d’une copie de la pièce d’identité du parent signataire.'], be: ['Il n’existe pas de formulaire belge imposé ; le SPF Affaires étrangères recommande une autorisation écrite si l’enfant voyage sans ses parents.'], lu: ['Voyage : l’autorisation parentale est établie à la commune, en personne.'], ch: ['Voyage : une lettre signée des parents avec leurs coordonnées est conseillée.'], qc: ['Voyage : utilisez la lettre de consentement recommandée par le gouvernement du Canada.'] })[c]), src: ({ fr: ['frAST'], be: ['beVoyage'], lu: ['luParent'], ch: [], qc: [] })[c] })
  });

  /* ---------- Photos en PDF ---------- */
  function addPhotos(v, api) {
    const input = document.createElement('input');
    input.type = 'file'; input.multiple = true; input.accept = 'image/png,image/jpeg,image/webp';
    input.onchange = async () => {
      let bad = 0;
      for (const f of input.files) {
        try { (v.photos = v.photos || []).push(await O.resizeImage(f, 2000)); } catch (e) { bad++; }
      }
      if (bad) O.toast(bad + ' image(s) illisible(s).');
      api.redraw();
    };
    input.click();
  }
  T({
    id: 'photos-pdf', cat: 'courriers', icon: '🖼️', title: 'Photos et scans en PDF', desc: 'Réunissez vos photos de documents en un seul PDF, sans rien envoyer en ligne.',
    save: false, volatile: ['photos'],
    form: () => [{ t: 'Mise en page', fields: [F.note('Cliquez sur « Ajouter des images » au-dessus de l’aperçu. Vos images restent sur cet appareil et ne sont pas conservées après fermeture.'), F.seg('par', 'Images par page', [['1', '1'], ['2', '2'], ['4', '4']]), F.seg('sens', 'Orientation', [['p', 'Portrait'], ['l', 'Paysage']]), F.seg('marge', 'Marges', [['10', 'Normales'], ['0', 'Sans']])] }],
    render: v => {
      const par = +v.par, land = v.sens === 'l', m = +v.marge, photos = v.photos || [];
      const W = land ? 297 : 210, H = land ? 210 : 297;
      const cols = par === 4 ? 2 : par === 2 && land ? 2 : 1, lignes = par / cols, gap = m ? 6 : 0;
      const cw = (W - 2 * m - gap * (cols - 1)) / cols, ch = (H - 2 * m - gap * (lignes - 1)) / lignes;
      const pages = [];
      for (let i = 0; i < Math.max(1, photos.length); i += par) {
        const cells = photos.slice(i, i + par).map((src, k) => `<div style="position:absolute;left:${m + (k % cols) * (cw + gap)}mm;top:${m + Math.floor(k / cols) * (ch + gap)}mm;width:${cw}mm;height:${ch}mm;display:flex;align-items:center;justify-content:center"><img src="${O.safeImg(src)}" alt="" style="max-width:${cw}mm;max-height:${ch}mm"></div>`).join('');
        pages.push(cells || '<p class="vide" style="padding:30mm;text-align:center">Ajoutez des images pour composer votre PDF.</p>');
      }
      return { paper: { w: W, h: H, m: 0 }, cls: 'doc photos', pages };
    },
    docTitle: () => 'Images réunies',
    tools: [{ label: 'Ajouter des images', run: addPhotos }, { label: 'Retirer la dernière', run(v, api) { (v.photos || []).pop(); api.redraw(); } }],
    ex: () => ({})
  });
})(window);
