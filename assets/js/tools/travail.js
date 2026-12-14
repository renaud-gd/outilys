/* Outilys — travail : contrat, certificat, solde, démission, CV, lettre de motivation, recrutement. */
(function (g) {
  'use strict';
  const O = g.O, F = O.F, D = O.D, V = O.val, E = O.esc, T = O.tool;
  const full = c => ['fr', 'be', 'ch', 'lu', 'qc'].includes(c);

  const salarie = () => ({ t: 'Le salarié', fields: [
    F.sel('sal_civ', 'Civilité', [['', '—'], ['Madame', 'Madame'], ['Monsieur', 'Monsieur']], { w: 1 }), F.text('sal_nom', 'Prénom et nom', { w: 2 }),
    F.text('sal_adr', 'Adresse'), F.text('sal_cpville', 'Code postal et ville'),
    F.date('sal_naiss', 'Date de naissance', { w: 1 }), F.text('sal_lieu', 'Lieu de naissance', { w: 2 })
  ] });
  const empLine = v => `<strong>${V(v.me_nom, 24)}</strong>${v.me_forme ? ', ' + E(v.me_forme) : ''}, dont le siège est situé ${V(v.me_adr, 28)}, ${V(v.me_cpville, 16)}, identifiée sous le numéro ${V(v.me_id, 16)}, représentée par ${V(v.me_rep, 20)}${v.me_qualite ? ', en qualité de ' + E(v.me_qualite) : ''}`;
  const salLine = v => `<strong>${E(v.sal_civ)} ${V(v.sal_nom, 24)}</strong>${v.sal_naiss ? ', ' + D.ne(v.sal_civ, E(O.date(v.sal_naiss)), v.sal_lieu && E(v.sal_lieu)) : ''}, demeurant ${V(v.sal_adr, 28)}, ${V(v.sal_cpville, 16)}`;

  /* « le salarié » devient « la salariée » quand la civilité est Madame. */
  const accorder = (v, flow) => v.sal_civ !== 'Madame' ? flow : flow.map(x => {
    const f = t => t.replace(/Le salarié est engagé/g, 'La salariée est engagée').replace(/\bLe salarié/g, 'La salariée').replace(/\ble salarié/g, 'la salariée')
      .replace(/\bdu salarié/g, 'de la salariée').replace(/\bau salarié/g, 'à la salariée').replace(/\bIl (bénéficiera|accomplira)/g, 'Elle $1');
    return typeof x === 'string' ? f(x) : x && x.h ? Object.assign({}, x, { h: f(x.h) }) : x;
  });

  /* ---------- Contrat de travail ---------- */
  const LOI = { fr: 'au Code du travail français', be: 'à la loi belge du 3 juillet 1978 relative aux contrats de travail', ch: 'au Code des obligations suisse (art. 319 et suivants)', lu: 'au Code du travail luxembourgeois', qc: 'à la Loi sur les normes du travail et au Code civil du Québec' };
  T({
    id: 'contrat-travail', cat: 'travail', icon: '🤝', title: 'Contrat de travail', desc: 'CDI ou CDD, temps plein ou partiel, avec les clauses propres à chaque pays.',
    countries: O.TOUS, word: true,
    form: (v, c) => [
      D.entreprise('L’employeur'), salarie(),
      { t: 'Le poste', fields: [
        F.seg('type', 'Type de contrat', [['cdi', 'Durée indéterminée'], ['cdd', 'Durée déterminée']]),
        F.seg('temps', 'Temps de travail', [['plein', 'Temps plein'], ['partiel', 'Temps partiel']]),
        F.date('debut', 'Début', { d: () => O.today(), w: 1 }), F.date('fin', 'Fin', { w: 1, if: v => v.type === 'cdd' }),
        F.text('motif', 'Motif du recours au CDD', { ph: 'Accroissement temporaire d’activité', if: v => v.type === 'cdd' }),
        F.text('poste', 'Intitulé du poste'), F.sel('cat', 'Statut', ['Employé', 'Agent de maîtrise', 'Cadre', 'Ouvrier'], { autre: true }),
        F.area('missions', 'Missions principales'), F.text('lieutravail', 'Lieu de travail'),
        F.num('heures', 'Heures par semaine', { d: c => ({ fr: '35', be: '38', ch: '42', lu: '40', qc: '40' })[c], w: 1 }),
        F.area('horaires', 'Répartition des horaires', { ph: 'Lundi, mardi et jeudi de 9 h à 13 h', if: v => v.temps === 'partiel' })
      ] },
      { t: 'Rémunération et conditions', fields: [
        F.num('salaire', 'Salaire brut', { w: 1 }), F.seg('periode', 'Par', [['mois', 'mois'], ['heure', 'heure'], ['an', 'an']]),
        F.text('primes', 'Primes et avantages', { ph: 'Titres-restaurant, 13e mois…' }),
        F.text('essai', c === 'be' ? 'Période d’essai (supprimée en Belgique)' : 'Période d’essai', { d: (c, v) => ({ fr: '2 mois', ch: '1 mois', lu: '3 mois', qc: '3 mois', be: '' })[c], if: () => c !== 'be' }),
        F.check('renouv', 'Période d’essai renouvelable une fois (accord de branche étendu requis)', { if: () => c === 'fr' }),
        F.num('conges', 'Congés annuels (jours ouvrés)', { d: c => ({ fr: '25', be: '20', ch: '20', lu: '26', qc: '10' })[c], w: 1 }),
        F.text('convention', c === 'be' ? 'Commission paritaire' : 'Convention collective', { ph: c === 'be' ? 'CP 200' : 'IDCC 1486 — Syntec', if: () => c !== 'qc' }),
        F.check('confid', 'Clause de confidentialité', { d: true }), F.check('excl', 'Clause d’exclusivité'),
        F.area('clause', 'Clause particulière')
      ] },
      { t: 'Signature et présentation', fields: D.signatureFields().concat(D.styleFields()) }
    ],
    render: v => {
      const c = v.pays, M = O.money(O.num(v.salaire), c);
      let n = 0; const art = (t, h) => D.art(++n, t, h);
      const essai = c === 'be' ? null : v.essai ? `Le présent contrat ne deviendra définitif qu’à l’issue d’une période d’essai de ${E(v.essai)}${c === 'fr' && v.renouv ? ', renouvelable une fois dans les conditions prévues par l’accord de branche étendu et avec l’accord écrit du salarié' : ''}. Durant cette période, chaque partie pourra rompre le contrat en respectant les délais prévus par la loi et la convention applicable${c === 'ch' ? ' (sept jours pendant le temps d’essai, sauf accord écrit différent)' : ''}.` : null;
      const flow = [
        D.title(`Contrat de travail à durée ${v.type === 'cdd' ? 'déterminée' : 'indéterminée'}`, v.temps === 'partiel' ? 'à temps partiel' : 'à temps plein'),
        D.p('<strong>Entre les soussignés :</strong>'),
        D.p(empLine(v) + ', ci-après « l’employeur »,'), D.p('<strong>et</strong>'), D.p(salLine(v) + ', ci-après « le salarié ».'),
        D.p(`Il a été convenu ce qui suit, conformément ${LOI[c]}${v.convention && c !== 'qc' ? ' et ' + (c === 'be' ? 'aux dispositions de la commission paritaire ' : 'à la convention collective ') + E(v.convention) : ''}.`),
        ...art('Engagement', [`Le salarié est engagé à compter du ${O.dv(v.debut)} ${v.type === 'cdd' ? `jusqu’au ${O.dv(v.fin)}. Le recours à un contrat à durée déterminée est justifié par le motif suivant : ${V(v.motif, 40)}.` : 'pour une durée indéterminée.'}`]),
        ...art('Fonctions', [`Le salarié exercera les fonctions de <strong>${V(v.poste, 24)}</strong>, en qualité ${/^[AEO]/.test(v.cat) ? 'd’' : 'de '}${E(v.cat.toLowerCase())}.`, v.missions ? 'Ses missions principales sont : ' + O.nl(v.missions) : 'Il accomplira les tâches correspondant à sa qualification.']),
        ...art('Lieu de travail', [`Le travail s’exécute à titre principal à l’adresse suivante : ${V(v.lieutravail, 30)}.`]),
        ...art('Durée du travail', [`La durée hebdomadaire de travail est fixée à ${V(v.heures, 4)} heures.`, v.temps === 'partiel' ? `Répartition convenue : ${v.horaires ? O.nl(v.horaires) : V('', 40)}. Toute modification de cette répartition ou recours à des heures complémentaires s’effectue dans les limites et délais prévus par la loi.` : 'Les horaires sont ceux en vigueur dans l’entreprise. Les heures supplémentaires éventuelles sont traitées conformément aux règles applicables.']),
        ...art('Rémunération', [`Le salarié percevra une rémunération brute de <strong>${v.salaire ? M : V('', 10)}</strong> par ${v.periode}.${v.primes ? ' Il bénéficiera en outre des avantages suivants : ' + E(v.primes) + '.' : ''}`]),
        ...(essai ? art('Période d’essai', [essai]) : []),
        ...art('Congés', [`Le salarié bénéficie de ${V(v.conges, 4)} jours ouvrés de congés annuels payés pour une année complète, ou du minimum légal ou conventionnel s’il est plus favorable${c === 'qc' ? '. La durée légale dépend de l’ancienneté' : ''}.`]),
        ...art('Obligations du salarié', ['Le salarié s’engage à respecter les consignes de l’employeur, le règlement intérieur et les règles de sécurité, et à signaler tout changement de sa situation utile à la gestion de son contrat.']),
        ...(v.confid ? art('Confidentialité', ['Le salarié garde confidentielles les informations dont il a connaissance dans ses fonctions, pendant le contrat et après sa fin.']) : []),
        ...(v.excl ? art('Exclusivité', [`Pendant la durée du contrat, le salarié consacre son activité professionnelle à l’employeur et ne peut exercer une autre activité sans son accord écrit${c === 'fr' && v.temps === 'partiel' ? ' (clause à justifier particulièrement pour un temps partiel)' : ''}.`]) : []),
        ...(v.clause ? art('Clause particulière', [O.nl(v.clause)]) : []),
        ...art('Rupture du contrat', [v.type === 'cdd' ? 'Le contrat prend fin à son terme. Une rupture anticipée n’est possible que dans les cas prévus par la loi.' : ({ fr: 'Après la période d’essai, chaque partie peut rompre le contrat dans les conditions du Code du travail et de la convention collective, notamment quant au préavis.', be: 'Chaque partie peut mettre fin au contrat moyennant les délais de préavis fixés par la loi du 3 juillet 1978, ou pour motif grave.', ch: 'Après le temps d’essai, le contrat peut être résilié pour la fin d’un mois moyennant un délai de congé d’un mois la première année de service, deux mois de la deuxième à la neuvième année, puis trois mois.', lu: 'Chaque partie peut résilier le contrat en respectant les formes et les délais de préavis prévus par le Code du travail ; la démission requiert un préavis de 1, 2 ou 3 mois selon l’ancienneté.', qc: 'Chaque partie peut mettre fin au contrat en donnant à l’autre un avis d’une durée raisonnable, dans le respect des normes du travail.' })[c]]),
        { h: D.fait(v) + '<p>Établi en deux exemplaires originaux, dont un remis à chaque partie.</p>', cls: 'keep' },
        D.sign([['L’employeur', 'Signature et cachet'], ['Le salarié', 'Signature précédée de « lu et approuvé »']])
      ];
      return { paper: { m: 20 }, cls: D.cls(v), flow: accorder(v, flow), foot: `Contrat de travail — ${E(v.me_nom || '')} / ${E(v.sal_nom || '')} — Paraphes :` };
    },
    docTitle: v => 'Contrat ' + (v.sal_nom || ''),
    ex: c => ({ me_nom: 'Atelier Lumen', me_forme: 'SARL', me_adr: '14 rue des Tisserands', me_cpville: '59000 Lille', me_id: O.PAYS[c].idPh, me_rep: 'Claude Martin', me_qualite: 'gérant', sal_civ: 'Madame', sal_nom: 'Inès Perrin', sal_adr: '8 rue du Parc', sal_cpville: '59000 Lille', sal_naiss: '1997-04-12', sal_lieu: 'Douai', poste: 'Conseillère de vente', missions: 'Accueil des clients, conseil, encaissement et tenue de la boutique.', lieutravail: '14 rue des Tisserands', salaire: '2100', lieu: 'Lille' }),
    legal: c => ({
      points: ({
        fr: ['Période d’essai d’un CDI : 2 mois maximum (ouvriers et employés), 3 mois pour les agents de maîtrise et techniciens, 4 mois pour les cadres ; renouvellement possible une fois si un accord de branche étendu le prévoit.', 'Un CDD exige un motif précis et un écrit.'],
        be: ['La période d’essai n’existe plus dans la plupart des contrats. En revanche, les préavis des six premiers mois sont courts pour les contrats débutant à partir du 1er août 2026.', 'Un temps partiel ou un CDD doit être constaté par écrit au plus tard au début de l’exécution.'],
        ch: ['Temps d’essai : le premier mois ; il peut être porté à trois mois au maximum par écrit (art. 335b CO).', 'Délais de congé : 1, 2 puis 3 mois selon l’ancienneté (art. 335c CO).'],
        lu: ['Le contrat doit être écrit et mentionner la procédure de rupture et les préavis.', 'Durée de l’essai et mentions obligatoires : vérifiez sur Guichet.lu.'],
        qc: ['Le contrat doit au minimum respecter la Loi sur les normes du travail (salaire minimum, congés, jours fériés).']
      })[c],
      src: ({ fr: ['frEssai', 'frTravail'], be: ['beContrat', 'beDemission'], ch: ['chCO'], lu: ['luDemission'], qc: ['qcNormes'] })[c]
    })
  });

  /* ---------- Certificat de travail ---------- */
  T({
    id: 'certificat-travail', cat: 'travail', icon: '📜', title: 'Certificat de travail', desc: 'Le document à remettre à la fin d’un contrat, avec les mentions du pays.',
    countries: O.TOUS, word: true,
    form: (v, c) => [
      D.entreprise('L’employeur', [F.sel('rep_civ', 'Civilité de la personne qui représente', [['', '—'], ['Madame', 'Madame'], ['Monsieur', 'Monsieur']])]), salarie(),
      { t: 'L’emploi', fields: [
        F.date('entree', 'Entrée', { w: 1 }), F.date('sortie', 'Sortie', { w: 1 }),
        F.text('poste', 'Emploi occupé'), F.area('postes', 'Autres emplois successifs (avec périodes)', { rows: 2 }),
        F.check('qualite', 'Ajouter une appréciation (à la demande du salarié)', { if: () => c === 'be' || c === 'lu' }),
        F.check('qualite', 'Certificat complet avec appréciation du travail et de la conduite', { d: true, if: () => c === 'ch' }),
        F.area('appreciation', 'Appréciation', { d: 'Son travail a donné satisfaction et sa conduite a été irréprochable.', if: v => v.qualite && ['be', 'lu', 'ch'].includes(c) }),
        F.check('portab', 'Mention de portabilité santé et prévoyance', { d: true, if: () => c === 'fr' }),
        F.check('libre', 'Mention « libre de tout engagement »', { d: true, if: () => c === 'fr' })
      ] },
      { t: 'Signature et présentation', fields: D.signatureFields().concat(D.styleFields()) }
    ],
    render: v => {
      const c = v.pays, civ = v.sal_civ, fem = civ === 'Madame';
      const flow = [
        `<div class="letterhead">${D.logo(v.me_logo)}<p><strong>${V(v.me_nom, 22)}</strong><br>${V(v.me_adr, 24)}<br>${V(v.me_cpville, 18)}${v.me_id ? '<br>' + O.PAYS[c].idLabel + ' ' + E(v.me_id) : ''}</p></div>`,
        D.title('Certificat de travail'),
        D.p(`${D.je(v.rep_civ, V(v.me_rep, 22))}${v.me_qualite ? ' ' + E(v.me_qualite) + ',' : ''} agissant pour ${V(v.me_nom, 22)}, certifie que :`),
        D.p(salLine(v)),
        D.p(`${civ ? 'a été employé' + (fem ? 'e' : '') + ' au sein de' : 'a fait partie de'} notre entreprise du <strong>${O.dv(v.entree)}</strong> au <strong>${O.dv(v.sortie)}</strong>, en qualité de <strong>${V(v.poste, 24)}</strong>.`),
        v.postes ? D.p('Emplois successivement occupés :<br>' + O.nl(v.postes)) : '',
        v.qualite && ['be', 'lu', 'ch'].includes(c) ? D.p(O.nl(v.appreciation)) : '',
        c === 'fr' && v.libre ? D.p(`${fem ? 'Elle nous quitte libre' : civ ? 'Il nous quitte libre' : 'La personne concernée nous quitte libre'} de tout engagement.`) : '',
        c === 'fr' && v.portab ? D.p('Le salarié peut bénéficier du maintien à titre gratuit des garanties de santé et de prévoyance (portabilité, article L911-8 du Code de la sécurité sociale), sous réserve de remplir les conditions requises, notamment l’indemnisation par l’assurance chômage.') : '',
        D.p('Ce certificat est délivré pour servir et valoir ce que de droit.'),
        D.fait(v),
        `<div class="signature"><p>${V(v.me_rep, 18)}<br><span class="small">Signature et cachet</span></p><div class="signbox"></div></div>`
      ];
      return { paper: { m: 22 }, cls: D.cls(v), flow: accorder(v, flow) };
    },
    docTitle: v => 'Certificat de travail ' + (v.sal_nom || ''),
    ex: c => ({ me_nom: 'Atelier Lumen', me_adr: '14 rue des Tisserands', me_cpville: '59000 Lille', me_id: O.PAYS[c].idPh, me_rep: 'Claude Martin', me_qualite: 'gérant', rep_civ: 'Monsieur', sal_civ: 'Monsieur', sal_nom: 'Hugo Lambert', sal_adr: '2 rue Basse', sal_cpville: '59800 Lille', entree: '2022-03-01', sortie: '2026-11-30', poste: 'Menuisier', lieu: 'Lille' }),
    legal: c => ({
      points: ({
        fr: ['Mentions : identité des parties, dates d’entrée et de sortie, nature des emplois et périodes, portabilité santé et prévoyance.', 'Aucune appréciation défavorable ne doit y figurer. L’ancien « DIF » n’a plus à être mentionné : il a été remplacé par le compte personnel de formation.'],
        be: ['Le certificat se limite aux dates de début et de fin et à la nature du travail. Toute autre mention exige une demande expresse du travailleur (art. 21, loi du 3 juillet 1978).'],
        ch: ['Art. 330a CO : le travailleur peut demander en tout temps un certificat portant sur la nature et la durée du travail, sa qualité et sa conduite ; à sa demande expresse, il se limite à la nature et à la durée.'],
        lu: ['Le certificat indique au minimum les dates et la nature de l’emploi ; une appréciation n’est ajoutée que si elle est favorable et demandée.'],
        qc: ['Le salarié peut demander un certificat indiquant la nature et la durée de l’emploi, les dates et l’employeur ; il ne doit pas faire état de la qualité du travail ni de la conduite (art. 84 LNT).']
      })[c],
      src: ({ fr: ['frTravail'], be: ['beContrat'], ch: ['chCO'], lu: ['luDemission'], qc: ['qcNormes'] })[c]
    })
  });

  /* ---------- Solde de tout compte ---------- */
  T({
    id: 'solde-tout-compte', cat: 'travail', icon: '🧮', title: 'Solde de tout compte', desc: 'Inventaire des sommes versées au départ, montant en lettres automatique.',
    countries: ['fr', 'be', 'ch', 'lu'], word: true,
    form: () => [
      D.entreprise('L’employeur'), salarie(),
      { t: 'Sommes versées', fields: [
        F.date('sortie', 'Date de fin du contrat'),
        F.list('lignes', 'Détail des sommes', [F.text('nom', 'Nature'), F.num('montant', 'Montant', { w: 1 })], { min: 1, d: [{ nom: 'Salaire du dernier mois' }, { nom: 'Indemnité de congés payés' }, { nom: 'Prime' }] }),
        F.sel('moyen', 'Payé par', ['virement bancaire', 'chèque'], { autre: true })
      ] },
      { t: 'Signature et présentation', fields: D.signatureFields().concat(D.styleFields()) }
    ],
    render: v => {
      const c = v.pays, lignes = (v.lignes || []).filter(l => l.montant), total = O.round(lignes.reduce((a, l) => a + O.num(l.montant), 0));
      const fin = { fr: 'Je peux dénoncer le présent reçu dans les six mois suivant sa signature, par lettre recommandée. Au-delà, il devient libératoire pour l’employeur pour les sommes qui y sont mentionnées.', be: 'La signature de ce reçu atteste seulement le paiement des sommes mentionnées. Elle n’emporte aucune renonciation à mes droits.', ch: 'La signature de ce reçu atteste le paiement des sommes mentionnées et ne vaut pas renonciation à des créances impératives.', lu: '<strong>CONFORMÉMENT À L’ARTICLE L.125-5 (2) DU CODE DU TRAVAIL, LE PRÉSENT REÇU PEUT ÊTRE DÉNONCÉ PAR LETTRE RECOMMANDÉE DANS LES 3 MOIS DE LA SIGNATURE. LA DÉNONCIATION DOIT ÊTRE SOMMAIREMENT MOTIVÉE ET INDIQUER LES DROITS INVOQUÉS.</strong>' }[c];
      const flow = [
        D.title('Reçu pour solde de tout compte', c === 'be' ? 'Reçu des sommes versées à la fin du contrat' : ''),
        D.p(D.je(v.sal_civ, salLine(v))),
        D.p(`reconnais avoir reçu de ${empLine(v)}, à la suite de la fin de mon contrat de travail le ${O.dv(v.sortie)}, la somme totale de <strong>${O.money(total, c)}</strong> (${E(O.words(total, c))}), par ${E(v.moyen)}.`),
        D.p('Cette somme se décompose comme suit :'),
        `<table class="simple">${(lignes.length ? lignes : [{ nom: '', montant: 0 }]).map(l => `<tr><td>${V(l.nom, 30)}</td><td class="r">${l.montant ? O.money(O.num(l.montant), c) : ''}</td></tr>`).join('')}<tr class="strong"><td>Total</td><td class="r">${O.money(total, c)}</td></tr></table>`,
        D.p(fin),
        D.p('Le présent reçu est établi en double exemplaire, dont un m’a été remis.'),
        D.fait(v),
        D.sign([['L’employeur', 'Signature et cachet'], ['Le salarié', 'Signature précédée de « pour solde de tout compte »']])
      ];
      return { paper: { m: 22 }, cls: D.cls(v), flow: accorder(v, flow) };
    },
    docTitle: v => 'Solde de tout compte ' + (v.sal_nom || ''),
    ex: () => ({ me_nom: 'Atelier Lumen', me_adr: '14 rue des Tisserands', me_cpville: '59000 Lille', me_id: '123 456 789 00012', me_rep: 'Claude Martin', sal_nom: 'Hugo Lambert', sal_adr: '2 rue Basse', sal_cpville: '59800 Lille', sortie: '2026-11-30', lignes: [{ nom: 'Salaire de novembre', montant: '2150' }, { nom: 'Indemnité de congés payés', montant: '612,40' }, { nom: 'Prime de fin d’année', montant: '300' }], lieu: 'Lille' }),
    legal: c => ({
      points: ({
        fr: ['Le reçu devient libératoire pour l’employeur six mois après la signature, pour les seules sommes mentionnées. Le salarié peut le dénoncer par recommandé avec avis de réception pendant ce délai.'],
        be: ['Selon le SPF Emploi, la quittance pour solde de tout compte n’entraîne pas la renonciation du travailleur à ses droits, sauf s’il y renonce au même moment, expressément et distinctement. La formule française des six mois n’y a aucun effet.'],
        ch: ['Pendant le contrat et un mois après sa fin, le travailleur ne peut renoncer aux créances résultant de dispositions impératives (art. 341 CO).'],
        lu: ['Selon l’ITM, le reçu indique les sommes versées, qu’il est établi en deux exemplaires, le délai de forclusion de 3 mois en caractères très apparents, et porte la mention « pour solde de tout compte » entièrement écrite de la main du salarié, suivie de sa signature.', 'La dénonciation se fait par recommandé, sommairement motivée, avec une copie à l’Inspection du travail et des mines.']
      })[c],
      src: ({ fr: ['frSolde'], be: ['beSolde'], ch: ['chCO'], lu: ['luSolde'] })[c]
    })
  });

  /* ---------- Démission ---------- */
  const BE_SEM = (m, ancien) => m < 3 && ancien ? 1 : m < 6 ? (ancien ? 2 : 1) : m < 12 ? 3 : m < 18 ? 4 : m < 24 ? 5 : m < 48 ? 6 : m < 60 ? 7 : m < 72 ? 9 : m < 84 ? 10 : m < 96 ? 12 : 13;
  const months = (a, b) => { const x = new Date(a), y = new Date(b); let m = (y.getFullYear() - x.getFullYear()) * 12 + y.getMonth() - x.getMonth(); if (y.getDate() < x.getDate()) m--; return Math.max(0, m); };
  O.preavis = v => {
    if (!v.entree || !v.date) return null;
    const m = months(v.entree, v.date);
    if (v.pays === 'be') { const s = BE_SEM(m, v.entree < '2026-08-01'); return s + (s > 1 ? ' semaines' : ' semaine'); }
    if (v.pays === 'lu') return m < 60 ? '1 mois' : m < 120 ? '2 mois' : '3 mois';
    if (v.pays === 'ch') return m < 12 ? '1 mois' : m < 108 ? '2 mois' : '3 mois';
    return null;
  };
  T({
    id: 'lettre-demission', cat: 'travail', icon: '🚪', title: 'Lettre de démission', desc: 'Calcule le préavis en Belgique, en Suisse et au Luxembourg d’après votre ancienneté.',
    countries: O.TOUS, word: true,
    form: (v, c) => [
      D.moi(),
      { t: 'Votre employeur', fields: [F.text('emp_nom', 'Entreprise'), F.text('emp_contact', 'À l’attention de', { ph: 'Mme la Directrice des ressources humaines' }), F.text('emp_adr', 'Adresse'), F.text('emp_cpville', 'Code postal et ville')] },
      { t: 'Votre départ', fields: [
        F.text('poste', 'Votre poste'), F.date('entree', 'Date d’embauche'),
        F.seg('mode_p', 'Préavis', [['normal', 'Je l’effectue'], ['dispense', 'Je demande une dispense'], ['sans', 'Sans préavis']]),
        F.text('preavis', 'Durée du préavis', { ph: 'ex. 1 mois', h: c === 'fr' || c === 'qc' ? 'Selon votre contrat, la convention ou les usages.' : 'Laissez vide : calcul automatique d’après la date d’embauche.' }),
        F.text('motif_sans', 'Motif de l’absence de préavis', { if: v => v.mode_p === 'sans', ph: 'Accord de l’employeur, motif grave…' }),
        F.check('docs', 'Demander les documents de fin de contrat', { d: true })
      ] },
      { t: 'Date et présentation', fields: D.signatureFields().concat([F.seg('envoi', 'Envoi', [['rec', 'Recommandé'], ['main', 'Remise en main propre']])], D.styleFields()) }
    ],
    render: v => {
      const c = v.pays, p = v.preavis || O.preavis(v);
      const body = [
        `Par la présente, je vous informe de ma décision de démissionner de mon poste de ${V(v.poste, 24)}, que j’occupe au sein de votre entreprise${v.entree ? ' depuis le ' + E(O.date(v.entree)) : ''}.`,
        v.mode_p === 'sans' ? `Ma démission prend effet sans préavis, pour le motif suivant : ${V(v.motif_sans, 30)}.` :
          v.mode_p === 'dispense' ? `Mon préavis est d’une durée de ${V(p, 12)}. Je sollicite toutefois votre accord pour une dispense totale ou partielle, et vous remercie de me répondre par écrit.` :
            `J’effectuerai le préavis d’une durée de ${V(p, 12)}${c === 'be' ? ', qui prendra cours le lundi suivant la semaine de notification de la présente' : c === 'ch' ? ', pour la fin d’un mois' : ', à compter de la réception de la présente'}.`,
        v.docs ? ({ fr: 'Je vous remercie de tenir à ma disposition, à la fin du contrat, mon certificat de travail, mon reçu pour solde de tout compte et mon attestation France Travail.', be: 'Je vous remercie de me remettre, à la fin du contrat, le certificat de travail, le compte individuel, le formulaire C4 et les attestations de vacances.', ch: 'Je vous prie de me remettre un certificat de travail complet ainsi que les documents relatifs à ma prévoyance professionnelle.', lu: 'Je vous remercie de me remettre mon certificat de travail, ma dernière fiche de salaire et le décompte de mes congés.', qc: 'Je vous remercie de me remettre mon relevé d’emploi et un certificat de travail.' })[c] : ''
      ];
      return D.letter(v, { to: [`<strong>${V(v.emp_nom, 22)}</strong>`, v.emp_contact && E(v.emp_contact), V(v.emp_adr, 22), V(v.emp_cpville, 18)], mode: v.envoi === 'rec' ? (c === 'qc' ? 'Courrier recommandé' : 'Lettre recommandée avec accusé de réception') : 'Remise en main propre contre décharge', objet: 'Démission', body });
    },
    docTitle: v => 'Démission ' + (v.moi_nom || ''),
    ex: () => ({ moi_civ: 'Madame', moi_nom: 'Inès Perrin', moi_adr: '8 rue du Parc', moi_cpville: '59000 Lille', emp_nom: 'Atelier Lumen', emp_adr: '14 rue des Tisserands', emp_cpville: '59000 Lille', poste: 'conseillère de vente', entree: '2023-02-06', lieu: 'Lille' }),
    legal: c => ({
      points: ({
        fr: ['La loi ne fixe pas la durée du préavis de démission dans le cas général : elle dépend de la convention collective, du contrat ou des usages.', 'La démission doit être claire et non équivoque ; l’écrit recommandé sert de preuve.'],
        be: ['Préavis de démission en semaines selon l’ancienneté, 13 semaines au maximum.', 'Contrats débutés à partir du 1er août 2026 : 1 semaine sous 6 mois d’ancienneté. Contrats antérieurs : 1 semaine sous 3 mois, 2 semaines de 3 à 6 mois.', 'Le préavis prend cours le lundi suivant la semaine de notification ; un recommandé produit ses effets le troisième jour ouvrable après l’envoi.'],
        ch: ['Art. 335c CO : 1 mois la première année de service, 2 mois de la deuxième à la neuvième, 3 mois ensuite, pour la fin d’un mois. Le contrat ou la CCT peuvent prévoir d’autres délais.'],
        lu: ['Préavis du salarié : 1 mois sous 5 ans d’ancienneté, 2 mois de 5 à moins de 10 ans, 3 mois à partir de 10 ans.', 'Pendant l’essai, les règles sont différentes (pas de démission les 15 premiers jours).'],
        qc: ['Le Code civil demande un avis d’une durée raisonnable ; aucune durée fixe n’est imposée.']
      })[c],
      src: ({ fr: ['frDemission'], be: ['beDemission'], ch: ['chCO'], lu: ['luDemission'], qc: ['qcNormes'] })[c]
    })
  });

  /* ---------- CV ---------- */
  const xp = (k, l, a, b) => F.list(k, l, [F.text('titre', a), F.text('lieu', b, { w: 2 }), F.text('dates', 'Période', { w: 1 }), F.area('desc', 'Détails', { rows: 2 })], { min: 1, add: 'Ajouter' });
  T({
    id: 'cv', cat: 'travail', icon: '🧑‍💼', title: 'CV', desc: 'Sept modèles, photo, couleurs au choix, une page ajustée automatiquement, ou deux si le parcours est long.',
    word: true,
    form: () => [
      D.moi('Identité'),
      { t: 'Profil', fields: [F.text('titre', 'Titre du CV', { ph: 'Cheffe de projet digital' }), F.area('accroche', 'Accroche'), F.image('photo', 'Photo (facultatif)'), F.text('infos', 'Autres informations', { ph: 'Permis B · Disponible en janvier' })] },
      { t: 'Expériences', fields: [xp('exps', 'Expériences professionnelles', 'Poste', 'Entreprise et ville')] },
      { t: 'Formation', fields: [xp('formations', 'Formations', 'Diplôme', 'Établissement')] },
      { t: 'Compétences et centres d’intérêt', fields: [F.area('competences', 'Compétences (une par ligne)', { rows: 5 }), F.area('langues', 'Langues (une par ligne)'), F.area('interets', 'Centres d’intérêt')] },
      { t: 'Modèle et couleurs', fields: [F.gal('modele', 'Modèle', [['colonne', 'Colonne'], ['bandeau', 'Bandeau'], ['sobre', 'Sobre'], ['nuit', 'Contraste'], ['frise', 'Frise'], ['elegant', 'Élégant'], ['rubriques', 'Rubriques']]), F.color('accent', 'Couleur', { d: '#4B36E3' }), ...D.styleFields()] }
    ],
    render: v => {
      const a = v.accent || '#4B36E3';
      const h = t => `<h2 style="color:${a};border-color:${a}">${t}</h2>`;
      const list = (arr) => (arr || []).filter(x => x.titre || x.lieu).map(x => `<div class="xp"><div class="xph"><strong>${E(x.titre)}</strong> <span>${E(x.dates)}</span></div>${x.lieu ? `<div class="small muted">${E(x.lieu)}</div>` : ''}${x.desc ? `<div>${O.nl(x.desc)}</div>` : ''}</div>`).join('');
      const ul = s => String(s || '').split('\n').filter(x => x.trim()).map(x => `<div class="li"><span class="dot" style="background:${a}"></span><span>${E(x)}</span></div>`).join('');
      const contact = [v.moi_adr, v.moi_cpville, v.moi_tel, v.moi_email, v.infos].filter(Boolean).map(x => `<div>${E(x)}</div>`).join('');
      const photo = v.photo ? `<img class="photo" src="${O.safeImg(v.photo)}" alt="">` : '';
      const nom = `<div class="cv-nom" data-tete>${V(v.moi_nom, 18)}</div><div class="cv-titre" data-tete>${E(v.titre)}</div>`;
      const main = (v.accroche ? `<p class="accroche">${O.nl(v.accroche)}</p>` : '') + ((list(v.exps)) ? h('Expériences') + list(v.exps) : '') + (list(v.formations) ? h('Formation') + list(v.formations) : '');
      const side = h('Contact') + contact + (v.competences ? h('Compétences') + ul(v.competences) : '') + (v.langues ? h('Langues') + ul(v.langues) : '') + (v.interets ? h('Centres d’intérêt') + `<p>${O.nl(v.interets)}</p>` : '');
      const m = v.modele || 'colonne';
      const nomA = nom.replace('class="cv-nom"', `class="cv-nom" style="color:${a}"`);
      const ligne = [v.moi_adr, v.moi_cpville, v.moi_tel, v.moi_email, v.infos].filter(Boolean).map(E).join(' · ');
      const trois = `<div class="cv-three">${v.competences ? `<div>${h('Compétences')}${ul(v.competences)}</div>` : ''}${v.langues ? `<div>${h('Langues')}${ul(v.langues)}</div>` : ''}${v.interets ? `<div>${h('Intérêts')}<p>${O.nl(v.interets)}</p></div>` : ''}</div>`;
      const rub = (titre, html) => html ? `<div class="rub"><h2 style="color:${a}">${titre}</h2><div>${html}</div></div>` : '';
      const page = {
        colonne: () => `<div class="cv cv-colonne"><div class="cv-main" data-col>${nomA}${main}</div><div class="cv-side" data-col>${photo}${side}</div></div>`,
        nuit: () => `<div class="cv cv-colonne cv-nuit"><div class="cv-main" data-col>${nomA}<div class="cv-trait" data-tete style="background:${a}"></div>${main}</div><div class="cv-side" data-col>${photo}${side.replace(/color:[^;]+;border-color:[^"]+/g, 'color:#fff;border-color:' + a)}</div></div>`,
        bandeau: () => `<div class="cv cv-bandeau"><div class="cv-top" data-tete style="background:${a}">${photo}<div>${nom}</div></div><div class="cv-cols"><div class="cv-main" data-col>${main}</div><div class="cv-side2" data-col>${side}</div></div></div>`,
        sobre: () => `<div class="cv cv-sobre" data-col><div class="cv-top2" data-tete style="border-color:${a}"><div>${nom}<div class="small">${ligne}</div></div>${photo}</div>${main}${trois}</div>`,
        frise: () => `<div class="cv cv-sobre cv-frise" data-col style="--a:${a}"><div class="cv-top2" data-tete style="border-color:${a}"><div>${nomA}<div class="small">${ligne}</div></div>${photo}</div>${main}${trois}</div>`,
        elegant: () => `<div class="cv cv-sobre cv-elegant" data-col><div class="cv-centre" data-tete>${photo}${nomA}<div class="small">${ligne}</div><div class="cv-trait" style="background:${a}"></div></div>${main}${trois}</div>`,
        rubriques: () => `<div class="cv cv-sobre cv-rubriques" data-col><div class="cv-top2" data-tete style="border-color:${a}"><div>${nomA}<div class="small">${ligne}</div></div>${photo}</div>${v.accroche ? rub('Profil', `<p>${O.nl(v.accroche)}</p>`) : ''}${rub('Expériences', list(v.exps))}${rub('Formation', list(v.formations))}${rub('Compétences', ul(v.competences))}${rub('Langues', ul(v.langues))}${rub('Intérêts', v.interets ? `<p>${O.nl(v.interets)}</p>` : '')}</div>`
      }[m] || null;
      return { paper: { m: 0 }, cls: D.cls(v), suite: .8, pages: [`<div data-autofit>${(page || (() => ''))()}</div>`] };
    },
    docTitle: v => 'CV ' + (v.moi_nom || ''),
    /* Word : une seule colonne, dans l'ordre et avec les rubriques que lisent les logiciels de tri des candidatures (ATS). */
    wordHtml: v => {
      const p = s => String(s || '').split('\n').filter(x => x.trim()).map(x => `<p>${E(x)}</p>`).join('');
      const items = arr => (arr || []).filter(x => x.titre || x.lieu).map(x => `<h3>${E(x.titre)}${x.dates ? ' — ' + E(x.dates) : ''}</h3>${x.lieu ? `<p>${E(x.lieu)}</p>` : ''}${p(x.desc)}`).join('');
      const liste = s => { const l = String(s || '').split('\n').filter(x => x.trim()); return l.length ? `<ul>${l.map(x => `<li>${E(x)}</li>`).join('')}</ul>` : ''; };
      const bloc = (t, html) => html ? `<h2>${t}</h2>${html}` : '';
      const contact = [v.moi_adr, v.moi_cpville, v.moi_tel, v.moi_email, v.infos].filter(Boolean).map(E).join(' · ');
      return (v.photo ? `<p><img src="${O.safeImg(v.photo)}" width="90"></p>` : '') + `<h1 style="text-align:left">${E(v.moi_nom || '')}</h1>`
        + (v.titre ? `<p><strong>${E(v.titre)}</strong></p>` : '') + (contact ? `<p>${contact}</p>` : '')
        + bloc('Profil', p(v.accroche)) + bloc('Expérience professionnelle', items(v.exps)) + bloc('Formation', items(v.formations))
        + bloc('Compétences', liste(v.competences)) + bloc('Langues', liste(v.langues)) + bloc('Centres d’intérêt', p(v.interets));
    },
    ex: () => ({ moi_nom: 'Camille Durand', moi_adr: '21 rue des Lilas', moi_cpville: '44000 Nantes', moi_tel: '06 00 00 00 00', moi_email: 'camille.durand@example.org', titre: 'Cheffe de projet digital', accroche: 'Sept ans à transformer des idées en produits utiles, avec des équipes qui aiment travailler ensemble.', infos: 'Permis B', exps: [{ titre: 'Cheffe de projet', lieu: 'Studio Mirage, Nantes', dates: '2022 – 2026', desc: 'Pilotage de 14 projets web et mobiles, budgets jusqu’à 180 000 €.' }, { titre: 'Chargée de communication', lieu: 'Mairie de Rezé', dates: '2019 – 2022', desc: 'Refonte du site municipal et de la lettre d’information.' }], formations: [{ titre: 'Master Communication numérique', lieu: 'Université de Nantes', dates: '2017 – 2019' }], competences: 'Gestion de projet\nRecherche utilisateur\nRédaction web\nFigma', langues: 'Français — maternel\nAnglais — courant\nEspagnol — notions', interets: 'Escalade, céramique, radio associative.' }),
    legal: () => ({ points: ['Photo, âge et situation familiale sont facultatifs. Tenez le CV sur une page quand c’est possible.', 'Candidature en ligne : beaucoup d’entreprises font trier les CV par un logiciel. L’export Word (.docx) est prévu pour : une seule colonne, rubriques classiques. En PDF, les modèles sur une colonne (Sobre, Frise, Élégant, Rubriques) sont les plus sûrs.'], src: [] })
  });

  /* ---------- Lettre de motivation ---------- */
  T({
    id: 'lettre-motivation', cat: 'travail', icon: '✉️', title: 'Lettre de motivation', desc: 'Emploi, stage ou alternance : un texte de départ solide, entièrement modifiable.',
    word: true,
    form: () => [
      D.moi(),
      { t: 'Destinataire', fields: [F.text('emp_nom', 'Entreprise'), F.text('emp_contact', 'Contact'), F.text('emp_adr', 'Adresse'), F.text('emp_cpville', 'Code postal et ville')] },
      { t: 'Votre candidature', fields: [
        F.seg('type', 'Recherche', [['emploi', 'Emploi'], ['stage', 'Stage'], ['alt', 'Alternance'], ['spont', 'Spontanée']]),
        F.text('poste', 'Poste visé'), F.text('ref', 'Référence de l’annonce', { if: v => v.type !== 'spont' }),
        F.text('periode', 'Disponibilité ou durée', { ph: 'à partir de janvier, pour 6 mois' }),
        F.text('formation', 'Votre formation ou expérience', { ph: 'un BTS commerce et trois ans en boutique' }),
        F.text('atouts', 'Vos atouts', { ph: 'le sens du contact, la rigueur et l’autonomie' }),
        F.area('pourquoi', 'Pourquoi cette entreprise ?', { rows: 4 }),
        F.area('libre', 'Remplacer tout le corps de la lettre par votre texte', { rows: 6, h: 'Un paragraphe par ligne.' })
      ] },
      { t: 'Date et présentation', fields: D.signatureFields().concat(D.styleFields()) }
    ],
    render: v => {
      const quoi = { emploi: 'un poste de', stage: 'un stage de', alt: 'un contrat en alternance de', spont: 'un poste de' }[v.type];
      const body = v.libre ? v.libre.split('\n').filter(x => x.trim()).map(E) : [
        v.type === 'spont' ? `Votre entreprise retient mon attention, et je vous propose ma candidature spontanée pour ${quoi} ${V(v.poste, 20)}.` : `Votre annonce${v.ref ? ' (réf. ' + E(v.ref) + ')' : ''} a retenu toute mon attention, et je vous propose ma candidature pour ${quoi} ${V(v.poste, 20)}${v.periode ? ', ' + E(v.periode) : ''}.`,
        `Avec ${V(v.formation, 36)}, j’ai développé des compétences que je souhaite mettre au service de votre équipe. On me reconnaît notamment ${v.atouts ? E(v.atouts) : V('', 30)}.`,
        v.pourquoi ? O.nl(v.pourquoi) : `Rejoindre ${V(v.emp_nom, 18)} représente pour moi l’occasion de m’investir dans un projet concret et d’y apporter mon énergie.`,
        'C’est avec plaisir que je vous présenterai mon parcours et mes motivations lors d’un entretien, à la date qui vous conviendra.'
      ];
      return D.letter(v, { to: [`<strong>${V(v.emp_nom, 22)}</strong>`, v.emp_contact && E(v.emp_contact), v.emp_adr && E(v.emp_adr), v.emp_cpville && E(v.emp_cpville)], objet: 'Candidature — ' + V(v.poste, 20), body });
    },
    docTitle: v => 'Lettre de motivation ' + (v.moi_nom || ''),
    ex: () => ({ moi_nom: 'Camille Durand', moi_civ: 'Madame', moi_adr: '21 rue des Lilas', moi_cpville: '44000 Nantes', emp_nom: 'Maison Ferrand', emp_cpville: '44000 Nantes', poste: 'responsable de boutique', formation: 'un BTS commerce et cinq ans en magasin', atouts: 'le sens du contact, la rigueur et l’autonomie', lieu: 'Nantes' }),
    legal: () => ({ points: ['Personnalisez toujours le paragraphe sur l’entreprise : c’est celui que les recruteurs lisent le plus.'], src: [] })
  });

  /* ---------- Affiche de recrutement ---------- */
  T({
    id: 'affiche-recrutement', cat: 'travail', icon: '📣', title: 'Affiche de recrutement', desc: 'Une affiche vitrine qui se voit depuis le trottoir.',
    zoom: 1,
    form: () => [
      { t: 'Contenu', fields: [
        F.sel('accroche', 'Accroche', ['On recrute', 'On recherche', 'Urgent : on recrute', 'Rejoignez-nous'], { autre: true }),
        F.text('poste', 'Poste'), F.text('contrat', 'Contrat et horaires', { ph: 'CDI · 35 h' }),
        F.area('desc', 'Description (une ligne par point)', { rows: 4 }), F.text('contact', 'Comment postuler'),
        F.text('me_nom', 'Votre enseigne'), F.image('me_logo', 'Logo'),
        F.check('mixte', 'Ajouter « F/H/X »', { d: true })
      ] },
      { t: 'Modèle et couleurs', fields: [F.gal('modele', 'Modèle', [['affiche', 'Vitrine'], ['plein', 'Pleine couleur'], ['cadre', 'Encadré'], ['typo', 'Grand titre'], ['ardoise', 'Ardoise'], ['photo', 'Avec photo']]), F.image('photo', 'Photo', { if: v => v.modele === 'photo' }), F.color('accent', 'Couleur', { d: '#E8476F' }), F.seg('orient', 'Format', [['portrait', 'Portrait'], ['paysage', 'Paysage']])] }
    ],
    render: v => {
      const a = v.accent || '#E8476F', land = v.orient === 'paysage', m = v.modele || 'affiche';
      const plein = m === 'plein', ardoise = m === 'ardoise';
      const fort = plein ? '#ffffff' : ardoise ? '#FFD66B' : a;
      const points = String(v.desc || '').split('\n').filter(x => x.trim()).map(x => `<div class="li"><span class="dot" style="background:${fort}"></span><span>${E(x)}</span></div>`).join('');
      const tete = `<div class="kicker">${E(v.me_nom)}</div><div class="huge">${E(v.accroche)}</div>`;
      const band = m === 'affiche' ? `<div class="band" data-tete style="background:${a}">${tete}</div>`
        : m === 'photo' ? `${v.photo ? `<img class="hero-img" data-tete src="${O.safeImg(v.photo)}" alt="">` : '<div class="hero-img vide-img" data-tete>Ajoutez une photo</div>'}<div class="band" data-tete style="background:${a}">${tete}</div>`
          : `<div class="head" data-tete style="color:${m === 'typo' || m === 'cadre' ? a : fort}">${tete}</div>`;
      return { paper: { w: land ? 297 : 210, h: land ? 210 : 297 }, cls: 'poster', suite: .6, pages: [`
        <div data-autofit><div class="pf recrut m-${m}${land ? ' land' : ''}" style="${plein ? 'background:' + a + ';color:#fff' : ardoise ? 'background:#23302B;color:#F4F1E8' : ''}${m === 'cadre' ? ';border:9mm solid ' + a : ''}">
          ${band}
          <div class="pbody" data-col><div class="poste" style="color:${fort}">${V(v.poste, 14)}${v.mixte ? ' <span class="fhx">F/H/X</span>' : ''}</div>
          ${v.contrat ? `<div class="chipline"><span style="border-color:${fort};color:${fort}">${E(v.contrat)}</span></div>` : ''}
          <div class="points">${points}</div></div>
          <div class="pfoot" style="${plein || ardoise ? 'border-color:' + fort : ''}">${D.logo(v.me_logo)}<div><div class="lab" style="${plein || ardoise ? 'color:' + fort : ''}">Postulez</div><div class="contact">${V(v.contact, 20)}</div></div></div>
        </div></div>`] };
    },
    docTitle: v => 'Affiche recrutement ' + (v.poste || ''),
    ex: () => ({ me_nom: 'Boulangerie Delmas', poste: 'Vendeur en boulangerie', contrat: 'CDI · 30 h · dès janvier', desc: 'Accueil et conseil des clients\nMise en place de la vitrine\nDébutants acceptés, nous vous formons', contact: 'CV en boutique ou bonjour@delmas.example' }),
    legal: () => ({ points: ['Une offre d’emploi ne doit pas être discriminatoire (âge, sexe, origine…). La mention « F/H/X » le rappelle.'], src: [] })
  });
})(window);
