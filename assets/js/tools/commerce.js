/* Outilys — devis, factures, bons de commande et de livraison. */
(function (g) {
  'use strict';
  const O = g.O, F = O.F, D = O.D;
  const isB = v => v.cli_type !== 'part';
  const rates = v => v.me_regime === 'franchise' ? [['0', 'Sans TVA']] : O.PAYS[v.pays].tva.map(r => [String(r), r === 14.975 ? 'TPS + TVQ' : O.fmt(r, r % 1 ? 1 : 0) + ' %']);
  const CLI = ['cli_type', 'cli_nom', 'cli_contact', 'cli_adr', 'cli_cpville', 'cli_pays', 'cli_id', 'cli_tva'];

  function compute(v) {
    const fr = v.me_regime === 'franchise';
    const bases = {};
    let brut = 0;
    const lines = (v.lignes || []).filter(l => l.desc || l.pu || l.qte).map(l => {
      const q = l.qte === undefined || l.qte === '' ? 1 : O.num(l.qte);
      const ht = O.round(q * O.num(l.pu) * (1 - O.num(l.remise) / 100));
      const rate = fr ? 0 : O.num(l.tva === undefined || l.tva === '' ? O.PAYS[v.pays].tva[0] : l.tva);
      brut = O.round(brut + ht);
      bases[rate] = O.round((bases[rate] || 0) + ht);
      return { desc: l.desc || '', q, unite: l.unite || '', pu: O.num(l.pu), remise: O.num(l.remise), ht, rate };
    });
    const port = O.num(v.port);
    const coef = 1 - O.num(v.remise_glob) / 100;
    Object.keys(bases).forEach(r => bases[r] = O.round(bases[r] * coef));
    if (port) { const main = Object.keys(bases).sort((a, b) => bases[b] - bases[a])[0] || (fr ? 0 : O.PAYS[v.pays].tva[0]); bases[main] = O.round((bases[main] || 0) + port); }
    const ht = O.round(Object.values(bases).reduce((a, b) => a + b, 0));
    const taxes = [];
    Object.keys(bases).map(Number).sort((a, b) => b - a).forEach(r => {
      if (v.pays === 'qc' && r === 14.975) {
        taxes.push({ nom: 'TPS 5 %', base: bases[r], m: O.round(bases[r] * .05) });
        taxes.push({ nom: 'TVQ 9,975 %', base: bases[r], m: O.round(bases[r] * .09975) });
      } else if (!fr) taxes.push({ nom: (v.pays === 'qc' ? 'TPS ' : 'TVA ') + O.fmt(r, r % 1 ? 1 : 0) + ' %', base: bases[r], m: O.round(bases[r] * r / 100) });
    });
    const tva = O.round(taxes.reduce((a, t) => a + t.m, 0));
    const ttc = O.round(ht + tva);
    const acompte = O.num(v.acompte_verse);
    return { lines, brut, remise: O.round(brut - brut * coef), port, ht, taxes, tva, ttc, acompte, net: O.round(ttc - acompte), fr };
  }
  O.compute = compute;

  /* Montant dû sur le document (acompte compris), pour le QR de paiement. */
  function du(id, v) {
    const c = compute(v);
    if (id !== 'facture-acompte') return c.net;
    const k = O.num(v.pct) / 100, taxes = c.taxes.map(t => O.round(O.round(t.base * k) * (t.m / (t.base || 1))));
    return O.round(O.round(c.ht * k) + O.round(taxes.reduce((a, t) => a + t, 0)));
  }
  const PAYS_CODE = { suisse: 'CH', france: 'FR', belgique: 'BE', luxembourg: 'LU', allemagne: 'DE', italie: 'IT', autriche: 'AT', liechtenstein: 'LI', espagne: 'ES', 'pays-bas': 'NL', portugal: 'PT' };
  const codePays = s => { const t = String(s || '').trim().toLowerCase(); return /^[a-z]{2}$/.test(t) ? t.toUpperCase() : PAYS_CODE[t] || ''; };
  /* Le QR de paiement d'une facture : virement SEPA (France, Belgique, Luxembourg) ou QR-facture (Suisse). */
  const avecQR = (id, v) => v.qrpay && (id === 'facture' || id === 'facture-acompte') && !v.proforma && ['fr', 'be', 'lu', 'ch'].includes(v.pays);
  function paiement(id, v) {
    const m = v.qr_montant === false ? null : du(id, v), P = O.paie;
    if (v.pays === 'ch') {
      const q = P.suisse({ nom: v.me_nom, adr: v.me_adr, cpville: v.me_cpville, iban: v.me_iban, montant: m, numero: v.numero, date: v.date, devise: O.PAYS.ch.devise,
        texte: v.numero ? 'Facture ' + v.numero : '', debiteur: { nom: v.cli_nom, adr: v.cli_adr, cpville: v.cli_cpville, pays: codePays(v.cli_pays) } });
      return Object.assign(q, { suisse: true, ref: q.ref, montant: m });
    }
    const ref = v.qr_ref || (v.pays === 'be' ? 'ogm' : 'texte');
    const rf = ref === 'rf' ? P.rf(v.numero) : '', texte = ref === 'ogm' ? P.ogm(v.numero) : ref === 'texte' && v.numero ? 'Facture ' + v.numero : '';
    const q = P.epc({ nom: v.me_nom, iban: v.me_iban, bic: v.me_bic, montant: m, rf, texte });
    return Object.assign(q, { nom: v.me_nom, iban: v.me_iban, bic: v.me_bic, montant: m, ref: rf, texte });
  }
  /* Ce qu'il y a dans le QR code, ou ce qui manque, sous les cases à cocher. */
  function apercuQR(id, v) {
    const q = paiement(id, v);
    if (q.erreurs.length) return `<span class="qr-ko">Pas de QR code pour l’instant : il faut ${q.erreurs.join(', ')}.</span>`;
    const dev = v.pays === 'ch' ? q.devise : '€';
    return '<span class="qr-ok">✓ QR code prêt. Il contient : ' + (q.suisse
      ? O.paie.resume({ nom: q.cr.nom, iban: q.iban, montant: q.m, ref: q.tp === 'NON' ? '' : q.ref, texte: q.msg }, dev) + (q.db ? ' · Payeur : <b>' + O.esc(q.db.nom) + '</b>' : '')
      : O.paie.resume(q, dev)) + '</span>';
  }

  function penalites(v) {
    if (!isB(v)) return v.pays === 'fr' && v.kind_goods ? 'Vos biens bénéficient de la garantie légale de conformité de 2 ans.' : '';
    if (v.pays === 'fr') return `En cas de retard de paiement : pénalités au taux de ${O.esc(v.taux_retard || 'trois fois le taux d’intérêt légal')}, exigibles sans rappel, et indemnité forfaitaire de 40 € pour frais de recouvrement. ${v.escompte ? O.esc(v.escompte) : 'Pas d’escompte pour paiement anticipé.'}`;
    if (v.pays === 'be') return 'En cas de retard de paiement : intérêts au taux prévu par la loi du 2 août 2002 et indemnité forfaitaire de 40 €.';
    if (v.pays === 'lu') return 'En cas de retard de paiement : intérêts de retard au taux légal applicable aux transactions commerciales.';
    return v.taux_retard ? 'Intérêts de retard : ' + O.esc(v.taux_retard) + '.' : '';
  }

  const KINDS = {
    devis: { title: 'Devis', prefix: 'DEV', dateLab: 'Date du devis', price: true },
    facture: { title: 'Facture', prefix: 'FAC', dateLab: 'Date de la facture', price: true },
    'facture-acompte': { title: 'Facture d’acompte', prefix: 'ACO', dateLab: 'Date de la facture', price: true },
    'facture-avoir': { title: 'Facture d’avoir', prefix: 'AV', dateLab: 'Date de l’avoir', price: true },
    'bon-commande': { title: 'Bon de commande', prefix: 'CMD', dateLab: 'Date de commande', price: true },
    'bon-livraison': { title: 'Bon de livraison', prefix: 'BL', dateLab: 'Date de livraison', price: false }
  };
  const titleOf = (id, v) => id === 'facture-avoir' && v.pays !== 'fr' && v.pays !== 'lu' ? 'Note de crédit' : KINDS[id].title;

  function form(id) {
    const K = KINDS[id], isDevis = id === 'devis', isBL = id === 'bon-livraison', isFact = id.startsWith('facture'), price = K.price;
    return (v, c) => {
      const P = O.PAYS[c];
      return [
        { t: 'Votre entreprise', fields: [
          F.image('me_logo', 'Logo'),
          F.text('me_nom', 'Nom ou raison sociale'),
          F.seg('me_regime', 'Régime de TVA', [['tva', 'Assujetti à la TVA'], ['franchise', 'Franchise / auto-entrepreneur']]),
          F.text('me_forme', 'Forme juridique et capital', { ph: 'SARL au capital de 5 000 €' }),
          F.text('me_adr', 'Adresse'),
          F.text('me_cpville', 'Code postal et ville'),
          F.tel('me_tel', 'Téléphone', { w: 1 }), F.email('me_email', 'E-mail', { w: 2 }),
          F.text('me_id', P.idLabel, { ph: P.idPh }),
          F.text('me_reg', P.regLabel),
          F.text('me_tva', c === 'qc' ? 'Numéros de taxes' : 'N° de TVA', { ph: P.vatPh, if: v => v.me_regime !== 'franchise' }),
          F.text('me_iban', 'IBAN', { if: () => price }), F.text('me_bic', 'BIC', { w: 1, if: () => price })
        ] },
        { t: 'Client', fields: [
          F.seg('cli_type', 'Type de client', [['pro', 'Professionnel'], ['part', 'Particulier']]),
          F.text('cli_nom', 'Nom ou raison sociale'),
          F.text('cli_contact', 'À l’attention de', { if: isB }),
          F.text('cli_adr', 'Adresse'),
          F.text('cli_cpville', 'Code postal et ville'),
          F.text('cli_pays', 'Pays'),
          F.text('cli_id', c === 'fr' ? 'SIREN du client' : P.idLabel + ' du client', { if: isB }),
          F.text('cli_tva', 'N° de TVA du client', { if: isB }),
          F.area('livraison', 'Adresse de livraison (si différente)', { rows: 2 })
        ] },
        { t: 'Informations du document', fields: [
          F.text('numero', 'Numéro', { d: () => O.nextNumber(id, K.prefix), w: 1, h: 'Suit vos documents enregistrés.' }),
          F.date('date', K.dateLab, { d: () => O.today(), w: 1 }),
          F.date('echeance', isDevis ? 'Valable jusqu’au' : 'Échéance', { d: () => O.addDays(O.today(), 30), w: 1, if: () => isDevis || id === 'facture' || id === 'facture-acompte' }),
          F.date('date_presta', 'Date de la vente ou prestation', { w: 1, if: () => id === 'facture' }),
          F.text('origine', id === 'facture-avoir' ? 'Facture corrigée (numéro et date)' : 'Référence du devis ou de la commande'),
          F.text('motif', 'Motif de l’avoir', { ph: 'Retour de marchandise', if: () => id === 'facture-avoir' }),
          F.text('objet', 'Objet', { ph: 'Rénovation de la salle de bain' }),
          F.sel('categorie', 'Nature de l’opération', ['Prestation de services', 'Livraison de biens', 'Livraison de biens et prestation de services'], { if: v => c === 'fr' && isFact }),
          F.check('debits', 'Option pour le paiement de la TVA d’après les débits', { if: v => c === 'fr' && isFact && v.me_regime !== 'franchise' }),
          F.check('proforma', 'Facture proforma (sans valeur comptable)', { if: () => id === 'facture' }),
          F.check('duplicata', 'Duplicata', { if: () => isFact })
        ] },
        { t: isBL ? 'Articles livrés' : 'Lignes', fields: [
          F.sel('_article', 'Ajouter depuis mon catalogue', () => [['', '— Choisir une prestation ou un article —']].concat(O.catalogue.pour(v.me_nom).sort((a, b) => (a.rubrique || '').localeCompare(b.rubrique || '', 'fr') || a.desc.localeCompare(b.desc, 'fr')).map(x => [x.uid, (x.rubrique ? x.rubrique + ' · ' : '') + x.desc + (price && x.pu !== '' ? ' — ' + O.catalogue.prix(x, v.pays) + ' HT' + (x.unite ? ' / ' + x.unite : '') : '')])), { if: () => O.catalogue.pour(v.me_nom).length > 0 }),
          F.list('lignes', 'Détail', [
            F.text('desc', 'Désignation'),
            F.num('qte', 'Qté', { w: 1 }),
            F.text('unite', 'Unité', { w: 1, ph: 'h, m², u' }),
            ...(price ? [F.num('pu', 'Prix unitaire HT', { w: 1 }), F.sel('tva', 'Taxe', () => rates(v), { w: 1, if: () => v.me_regime !== 'franchise' }), F.num('remise', 'Remise %', { w: 1 })] : [F.num('commande', 'Qté commandée', { w: 1 })])
          ], { min: 1 })
        ], extra: () => (price ? '<button type="button" class="btn sm ghost full" data-act="saveArticles">Ajouter ces lignes à mon catalogue</button>' : '') + `<p class="hint full"><a href="${document.body.dataset.root || '../'}catalogue/">Gérer mon catalogue</a></p>` },
        { t: 'Totaux et paiement', if: () => price, fields: [
          F.num('pct', 'Acompte demandé (%)', { d: 30, w: 1, if: () => id === 'facture-acompte' }),
          F.num('remise_glob', 'Remise globale %', { w: 1, if: () => id !== 'facture-acompte' }),
          F.num('port', 'Frais de port HT', { w: 1, if: () => id !== 'facture-acompte' }),
          F.num('acompte_verse', 'Acompte déjà versé TTC', { w: 1, if: () => id === 'facture' }),
          F.sel('reglement', 'Moyen de paiement', ['Virement bancaire', 'Carte bancaire', 'Chèque', 'Espèces', 'Prélèvement', 'Virement Interac'], { autre: true }),
          F.text('conditions', 'Conditions de paiement', { d: () => isDevis ? 'Acompte de 30 % à la commande, solde à la livraison' : 'Paiement à 30 jours' }),
          F.text('taux_retard', 'Taux de pénalités de retard', { ph: 'trois fois le taux d’intérêt légal', if: v => !isDevis && (c === 'fr' || c === 'ch' || c === 'qc') }),
          F.text('escompte', 'Escompte pour paiement anticipé', { if: () => c === 'fr' && isFact }),
          F.check('kind_goods', 'Mention garantie légale (vente de biens à un particulier)', { if: v => c === 'fr' && !isB(v) && isFact }),
          F.check('qrpay', c === 'ch' ? 'QR-facture (section paiement suisse, au bas du document)' : 'QR code de virement : le client scanne avec l’app de sa banque', { d: true, if: v => ['fr', 'be', 'lu', 'ch'].includes(c) && (id === 'facture' || id === 'facture-acompte') && !v.proforma }),
          F.check('qr_montant', 'Mettre le montant à payer dans le QR code', { d: true, if: v => avecQR(id, v) }),
          F.seg('qr_ref', 'Référence du paiement', [['texte', 'N° de facture']].concat(c === 'be' ? [['ogm', 'Communication structurée']] : [], [['rf', 'Référence RF']]), { d: () => c === 'be' ? 'ogm' : 'texte', if: v => avecQR(id, v) && c !== 'ch', h: 'La référence RF et la communication structurée sont contrôlées par la banque : le paiement est rapproché sans erreur.' }),
          F.note(v => apercuQR(id, v), { if: v => avecQR(id, v) })
        ] },
        { t: 'Présentation et notes', fields: [
          F.seg('style', 'Modèle', [['bandeau', 'Bandeau'], ['epure', 'Épuré'], ['cadre', 'Classique']]),
          F.color('accent', 'Couleur', { d: '#4B36E3', w: 1 }),
          F.area('notes', 'Notes visibles sur le document')
        ] }
      ];
    };
  }

  function render(id) {
    const K = KINDS[id], price = K.price, isBL = id === 'bon-livraison';
    return v => {
      const P = O.PAYS[v.pays], M = n => O.money(n, v.pays), ac = v.accent || '#4B36E3';
      let c = compute(v);
      let pctInfo = null, volet = '';
      if (id === 'facture-acompte') {
        const k = O.num(v.pct) / 100;
        pctInfo = { total: c.ttc };
        c = Object.assign({}, c, { taxes: c.taxes.map(t => ({ nom: t.nom, base: O.round(t.base * k), m: O.round(O.round(t.base * k) * (t.m / (t.base || 1))) })) });
        c.ht = O.round(c.ht * k); c.tva = O.round(c.taxes.reduce((a, t) => a + t.m, 0)); c.ttc = c.net = O.round(c.ht + c.tva);
      }
      const titre = titleOf(id, v) + (v.proforma ? ' proforma' : '');
      const st = v.style || 'bandeau';
      const head = `<div class="cols inv-head">
        <div class="seller">${D.logo(v.me_logo)}<p><strong>${O.val(v.me_nom, 22)}</strong>${v.me_forme ? '<br>' + O.esc(v.me_forme) : ''}<br>${O.val(v.me_adr, 26)}<br>${O.val(v.me_cpville, 20)}${v.me_tel ? '<br>' + O.esc(v.me_tel) : ''}${v.me_email ? '<br>' + O.esc(v.me_email) : ''}</p></div>
        <div class="docid"><div class="doctitle" ${st === 'bandeau' ? `style="background:${ac}"` : `style="color:${ac};border-color:${ac}"`}>${titre}</div>
          ${v.duplicata ? '<div class="stamp">DUPLICATA</div>' : ''}
          <p>N° <strong>${O.val(v.numero, 10)}</strong><br>${K.dateLab} : ${O.dv(v.date)}
          ${v.echeance && (id === 'devis' || id === 'facture' || id === 'facture-acompte') ? `<br>${id === 'devis' ? 'Valable jusqu’au' : 'Échéance'} : ${O.dv(v.echeance)}` : ''}
          ${v.date_presta && id === 'facture' ? '<br>Vente / prestation : ' + O.dv(v.date_presta) : ''}
          ${v.origine ? `<br>${id === 'facture-avoir' ? 'Facture corrigée' : 'Référence'} : ${O.esc(v.origine)}` : ''}
          ${v.motif && id === 'facture-avoir' ? '<br>Motif : ' + O.esc(v.motif) : ''}</p></div></div>`;
      const client = `<div class="cols parties"><div>${v.livraison ? `<p class="lab">Livraison</p><p>${O.nl(v.livraison)}</p>` : ''}</div>
        <div class="client" style="border-color:${ac}"><p class="lab" style="color:${ac}">${isBL ? 'Destinataire' : 'Client'}</p><p><strong>${O.val(v.cli_nom, 22)}</strong>${v.cli_contact && isB(v) ? '<br>À l’attention de ' + O.esc(v.cli_contact) : ''}<br>${O.val(v.cli_adr, 26)}<br>${O.val(v.cli_cpville, 20)}${v.cli_pays ? '<br>' + O.esc(v.cli_pays) : ''}
        ${isB(v) && v.cli_id ? `<br>${v.pays === 'fr' ? 'SIREN' : P.idLabel} : ${O.esc(v.cli_id)}` : ''}${isB(v) && v.cli_tva ? '<br>TVA : ' + O.esc(v.cli_tva) : ''}</p></div></div>`;
      const cols = price ? (c.fr ? '1fr 14mm 14mm 27mm 27mm' : '1fr 13mm 13mm 25mm 17mm 27mm') : '1fr 26mm 18mm 26mm';
      const hd = price ? ['Désignation', 'Qté', 'Unité', 'PU HT'].concat(c.fr ? [] : ['Taxe'], ['Total HT']) : ['Désignation', 'Qté commandée', 'Unité', 'Qté livrée'];
      const row = (cells, cls, style) => `<div class="tr ${cls || ''}" style="grid-template-columns:${cols};${style || ''}">${cells.map((x, i) => `<div class="${i ? 'r' : ''}">${x}</div>`).join('')}</div>`;
      const thead = { h: row(hd, 'th', st === 'bandeau' ? `background:${ac}` : `color:${ac};border-color:${ac}`), isHead: true, cls: 'keep' };
      const lines = c.lines.length ? c.lines : [{ desc: '', q: '', unite: '', pu: null, ht: null, rate: null }];
      const srcLines = (v.lignes || []).filter(l => l.desc || l.pu || l.qte);
      const body = lines.map((l, i) => price
        ? row([O.nl(l.desc) + (l.remise ? `<br><span class="small">Remise ${O.fmt(l.remise, 0)} %</span>` : ''), l.q === '' ? '' : O.fmt(l.q, l.q % 1 ? 2 : 0), O.esc(l.unite), l.pu == null ? '' : M(l.pu)].concat(c.fr ? [] : [l.rate == null ? '' : l.rate === 14.975 ? 'TPS+TVQ' : O.fmt(l.rate, l.rate % 1 ? 1 : 0) + ' %'], [l.ht == null ? '' : M(l.ht)]))
        : row([O.nl(l.desc), O.esc((srcLines[i] || {}).commande || ''), O.esc(l.unite), l.q === '' ? '' : O.fmt(l.q, l.q % 1 ? 2 : 0)]));
      const flow = [head, client, v.objet ? `<p class="objet"><strong>Objet :</strong> ${O.esc(v.objet)}</p>` : '', thead, ...body, { h: '<div class="tend"></div>', endHead: true }];

      if (price) {
        const tl = (a, b, cls, sty) => `<div class="tl ${cls || ''}" ${sty ? `style="${sty}"` : ''}><span>${a}</span><span>${b}</span></div>`;
        const q = avecQR(id, v) ? paiement(id, v) : null, qr = q && !q.suisse ? q.data : '';
        if (q && q.suisse && q.data) volet = O.paie.volet(q);
        /* Une référence structurée doit aussi pouvoir être recopiée à la main. */
        const refPay = q && q.data && !q.suisse && (q.ref || /^\+\+\+/.test(q.texte)) ? `<strong>${q.ref ? 'Référence' : 'Communication'} :</strong> ${O.esc(q.ref ? q.ref.replace(/(.{4})(?=.)/g, '$1 ') : q.texte)}<br>` : '';
        const pay = `<div class="pay">${qr ? `<div class="qr-pay">${O.qr(qr, '#111', 'qr', { ecl: 'M' })}<span>Scannez pour payer</span></div>` : ''}<p>${refPay}${v.reglement ? '<strong>Règlement :</strong> ' + O.esc(v.reglement) + '<br>' : ''}${v.conditions ? O.esc(v.conditions) + '<br>' : ''}${v.me_iban ? 'IBAN ' + O.esc(v.me_iban) + (v.me_bic ? ' · BIC ' + O.esc(v.me_bic) : '') : ''}</p></div>`;
        const tot = `<div class="totals">
          ${c.remise && id !== 'facture-acompte' ? tl('Total avant remise', M(c.brut)) + tl('Remise ' + O.fmt(O.num(v.remise_glob), 0) + ' %', '− ' + M(c.remise)) : ''}
          ${c.port && id !== 'facture-acompte' ? tl('Frais de port HT', M(c.port)) : ''}
          ${pctInfo ? tl('Montant total TTC de la commande', M(pctInfo.total)) : ''}
          ${tl(pctInfo ? `Acompte ${O.fmt(O.num(v.pct), 0)} % HT` : 'Total HT', M(c.ht))}
          ${c.taxes.map(t => tl(t.nom + ' sur ' + M(t.base), M(t.m))).join('')}
          ${tl(c.fr ? 'Total à payer' : 'Total TTC', M(c.ttc), 'grand', `background:${ac}`)}
          ${c.acompte ? tl('Acompte déjà versé', '− ' + M(c.acompte)) + tl('Reste à payer', M(c.net), 'strong') : ''}</div>`;
        flow.push(`<div class="cols bottom">${pay}${tot}</div>`);
      }
      const mentions = [];
      if (c.fr && price) mentions.push(O.esc(P.franchise));
      if (v.pays === 'fr' && id.startsWith('facture')) mentions.push('Nature de l’opération : ' + O.esc((v.categorie || 'Prestation de services').toLowerCase()) + '.' + (v.debits && !c.fr ? ' Option pour le paiement de la taxe d’après les débits.' : ''));
      if (price && id !== 'facture-avoir' && id !== 'devis') mentions.push(penalites(v));
      if (id === 'facture-avoir') mentions.push('Le montant de ce document vient en déduction de la facture corrigée ou sera remboursé.');
      if (mentions.filter(Boolean).length) flow.push(`<div class="mentions">${mentions.filter(Boolean).map(m => `<p>${m}</p>`).join('')}</div>`);
      if (v.notes) flow.push(`<p class="notes">${O.nl(v.notes)}</p>`);
      if (id === 'devis') flow.push(`<div class="cols sign"><div><p class="small">Devis gratuit, valable jusqu’à la date indiquée.</p></div><div><p><strong>Bon pour accord</strong><br><span class="small">Date, nom et signature du client</span></p><div class="signbox"></div></div></div>`);
      if (id === 'bon-commande') flow.push(D.sign([['Le vendeur', 'Signature et cachet'], ['Le client', 'Date, signature, « bon pour commande »']]));
      if (isBL) flow.push(D.sign([['Le livreur', 'Nom et signature'], ['Le destinataire', 'Reçu en bon état — date et signature']]));

      const foot = [v.me_nom, v.me_forme, v.me_id && P.idLabel + ' ' + v.me_id, v.me_reg, v.pays === 'fr' || v.me_regime !== 'franchise' ? v.me_tva && v.me_regime !== 'franchise' && 'TVA ' + v.me_tva : ''].filter(Boolean).map(O.esc).join(' · ');
      return { paper: { w: 210, h: 297, m: 14 }, cls: 'doc inv inv-' + st, flow, foot, volet };
    };
  }

  const actions = {
    saveArticles(v) {
      const n = O.catalogue.depuisLignes((v.lignes || []).filter(l => l.desc), v.me_nom || '');
      O.toast(n ? n + (n > 1 ? ' lignes enregistrées' : ' ligne enregistrée') + ' dans votre catalogue.' : 'Aucune ligne à ajouter.');
    }
  };
  function onChange(k, v) {
    if (k === '_article' && v._article !== '') {
      const a = O.catalogue.all().find(x => x.uid === v._article);
      v._article = '';
      if (!a) return;
      v.lignes = (v.lignes || []).filter(l => l.desc || l.pu);
      /* Le taux du catalogue n'est repris que s'il existe pour ce pays et ce régime ; sinon la ligne garde le taux du document. */
      const tva = v.me_regime === 'franchise' ? '0' : O.PAYS[v.pays].tva.map(String).includes(String(a.tva)) ? String(a.tva) : undefined;
      v.lignes.push(Object.assign({ qte: '1', desc: a.desc, unite: a.unite, pu: String(a.pu || '').replace('.', ',') }, tva !== undefined ? { tva } : {}));
    }
  }
  const ex = c => ({
    me_nom: 'Atelier Lumen', me_forme: c === 'be' ? 'SRL' : c === 'ch' ? 'Sàrl' : 'SARL au capital de 8 000 €', me_adr: '14 rue des Tisserands', me_cpville: c === 'be' ? '4000 Liège' : c === 'ch' ? '1003 Lausanne' : c === 'qc' ? 'Québec (QC) G1K 3X2' : '59000 Lille', me_tel: '03 20 00 00 00', me_email: 'bonjour@atelier-lumen.example', me_id: O.PAYS[c].idPh, me_tva: O.PAYS[c].vatPh, me_iban: c === 'be' ? 'BE68 5390 0754 7034' : c === 'ch' ? 'CH93 0076 2011 6238 5295 7' : 'FR76 3000 6000 0112 3456 7890 189', me_regime: 'tva',
    cli_type: 'pro', cli_nom: 'Boulangerie Delmas', cli_contact: 'Mme Delmas', cli_adr: '3 place du Marché', cli_cpville: c === 'be' ? '5000 Namur' : '59800 Lille', objet: 'Éclairage de la boutique',
    lignes: [{ desc: 'Suspension en laiton, fabrication sur mesure', qte: '3', unite: 'u', pu: '240', commande: '3' }, { desc: 'Pose et raccordement', qte: '6', unite: 'h', pu: '55', commande: '6' }, { desc: 'Ampoules LED chaudes', qte: '9', unite: 'u', pu: '7,50', commande: '12' }]
  });

  const factureLegal = c => ({
    points: ({
      fr: ['Mentions habituelles : numéro, date, identité et adresses des deux parties, SIREN, détail des prix, taux et montants de TVA, échéance, pénalités de retard, escompte, et indemnité de 40 € entre professionnels.', 'Franchise en base : « TVA non applicable, art. 293 B du CGI ». La recodification de la TVA dans le CIBS, reportée au 1er janvier 2027, changera la référence de cette mention : vérifiez la formule en vigueur à cette date.', '<strong>Facturation électronique :</strong> depuis le 1er septembre 2026, les entreprises assujetties doivent pouvoir recevoir des factures électroniques ; l’obligation d’en émettre entre professionnels s’étend aux PME et micro-entreprises à partir du 1er septembre 2027. Un PDF ne suffira alors plus entre professionnels.'],
      be: ['<strong>Attention :</strong> depuis le 1er janvier 2026, les factures entre entreprises belges assujetties à la TVA doivent être électroniques et structurées (réseau Peppol). Ce PDF convient pour un particulier ou comme copie de travail, pas comme facture B2B belge.', 'La facture s’émet au plus tard le 15 du mois qui suit l’opération.', 'Franchise : « Régime particulier de franchise des petites entreprises ».'],
      ch: ['Taux en vigueur : 8,1 % (normal), 2,6 % (réduit) et 3,8 % (hébergement).', 'Les mentions de la facture relèvent de l’art. 26 de la loi sur la TVA. La QR-facture suisse n’est pas générée par cet outil.'],
      lu: ['Taux : 17 %, 14 %, 8 % et 3 %. Au-delà de 100 € TTC, détaillez la base et la TVA par taux.', 'La franchise des petites entreprises s’applique jusqu’à 50 000 € de chiffre d’affaires annuel depuis 2025. Vérifiez la mention exacte à porter.'],
      qc: ['TPS 5 % et TVQ 9,975 %, avec vos numéros d’inscription sur la facture.', 'Les petits fournisseurs non inscrits ne perçoivent pas ces taxes.']
    })[c],
    src: ({ fr: ['frFacture', 'frEfact'], be: ['beEfact', 'beFacture'], ch: ['chTVA'], lu: ['luFacture', 'luFranchise'], qc: ['qcTaxes'] })[c]
  });

  const META = {
    devis: ['Créer un devis gratuit en PDF, avec TVA du pays, bon pour accord et conversion en facture.', '🧾'],
    facture: ['Faire une facture avec mentions du pays, QR code de paiement et catalogue d’articles.', '💶'],
    'facture-acompte': ['Demander un acompte sur une commande, calculé automatiquement.', '⏳'],
    'facture-avoir': ['Corriger ou rembourser une facture avec un avoir (note de crédit).', '↩️'],
    'bon-commande': ['Formaliser une commande avec signatures.', '🛒'],
    'bon-livraison': ['Bon de livraison avec quantités commandées et livrées.', '📦']
  };
  Object.keys(KINDS).forEach(id => O.tool({
    id, cat: 'commerce', title: KINDS[id].title, desc: META[id][0], icon: META[id][1], countries: O.TOUS, num: true,
    form: form(id), render: render(id), ex, actions, onChange, legal: factureLegal,
    docTitle: v => `${titleOf(id, v)} ${v.numero || ''} ${v.cli_nom || ''}`.trim(),
    total: v => KINDS[id].price ? O.money(compute(v).ttc * (id === 'facture-acompte' ? O.num(v.pct) / 100 : 1), v.pays) : null,
    prefix: KINDS[id].prefix,
    word: true,
    /* Ce qui reste à encaisser : le seul acompte, ou le total moins l'acompte déjà versé. */
    amount: v => !KINDS[id].price ? null : id === 'facture-acompte' ? O.round(compute(v).ttc * O.num(v.pct) / 100) : compute(v).net,
    tools: (O.SUITES[id] || []).map(([to, label]) => ({ label, run(v) { O.saveDoc(O.map[id], v); O.convert(v, id, to); } }))
  }));
})(window);
