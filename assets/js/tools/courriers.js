/* Outilys — résiliations, listes à signer, questionnaire, menu, vente de voiture, parchemin. */
(function (g) {
  'use strict';
  const O = g.O, F = O.F, D = O.D, V = O.val, E = O.esc, T = O.tool;
  const lines = s => String(s || '').split('\n').filter(x => x.trim());

  const MOTIFS = {
    mutuelle: { nom: 'Mutuelle santé', c: ['fr', 'be', 'ch', 'lu'] },
    auto: { nom: 'Assurance auto', c: ['fr', 'be', 'ch', 'lu', 'qc'] },
    habitation: { nom: 'Assurance habitation', c: ['fr', 'be', 'ch', 'lu', 'qc'] },
    bail: { nom: 'Bail (logement)', c: ['fr', 'be', 'ch', 'lu', 'qc'] },
    sport: { nom: 'Salle de sport', c: ['fr', 'be', 'ch', 'lu', 'qc'] },
    abo: { nom: 'Téléphone, internet, abonnement', c: ['fr', 'be', 'ch', 'lu', 'qc'] },
    energie: { nom: 'Électricité ou gaz', c: ['fr', 'be', 'ch', 'lu', 'qc'] }
  };
  const FONDEMENT = {
    fr: { mutuelle: 'Mon contrat ayant plus d’un an, je le résilie au titre de la résiliation infra-annuelle ; la résiliation prend effet un mois après réception de la présente.', auto: 'Mon contrat ayant plus d’un an, je demande sa résiliation sans frais ni pénalité (loi dite Hamon) ; elle prend effet un mois après réception.', habitation: 'Mon contrat ayant plus d’un an, je demande sa résiliation sans frais ni pénalité (loi dite Hamon) ; elle prend effet un mois après réception.' },
    be: { mutuelle: 'Je vous prie de résilier ce contrat dans le respect du délai de préavis légal.', auto: 'Mon contrat ayant plus d’un an, je le résilie avec un préavis de deux mois.', habitation: 'Mon contrat ayant plus d’un an, je le résilie avec un préavis de deux mois.' },
    ch: {}, lu: {}, qc: {}
  };

  T({
    id: 'lettre-resiliation', cat: 'courriers', icon: '✂️', title: 'Lettre de résiliation', desc: 'Mutuelle, assurance, bail, salle de sport, abonnement : choisissez, c’est rédigé.',
    countries: O.TOUS, word: true,
    form: (v, c) => [
      { t: 'Que résiliez-vous ?', fields: [
        F.sel('motif', 'Contrat', Object.entries(MOTIFS).filter(([, m]) => m.c.includes(c)).map(([k, m]) => [k, m.nom]), { autre: 'Ex. : contrat d’entretien, presse, club…' }),
        F.text('contrat', 'N° de contrat ou d’adhérent', { if: v => v.motif !== 'bail' }),
        F.text('bien', 'Adresse du logement', { if: v => v.motif === 'bail' }),
        F.text('vehicule', 'Véhicule et immatriculation', { if: v => v.motif === 'auto' }),
        F.seg('meuble', 'Logement', [['vide', 'Vide'], ['meuble', 'Meublé']], { if: v => v.motif === 'bail' && c === 'fr' }),
        F.check('reduit', 'Préavis réduit à 1 mois (zone tendue, mutation, perte d’emploi…)', { if: v => v.motif === 'bail' && c === 'fr' && v.meuble === 'vide' }),
        F.text('raison_reduit', 'Motif du préavis réduit', { d: 'logement situé en zone tendue', if: v => v.motif === 'bail' && c === 'fr' && v.reduit }),
        F.date('effet', 'Date d’effet souhaitée', { h: 'Laissez vide pour « à l’échéance du préavis ».' }),
        F.area('raison', 'Motif à mentionner (facultatif)', { rows: 2 })
      ] },
      D.moi(),
      { t: 'Destinataire', fields: [F.text('dest_nom', 'Organisme ou bailleur'), F.text('dest_adr', 'Adresse'), F.text('dest_cpville', 'Code postal et ville')] },
      { t: 'Date et présentation', fields: D.signatureFields().concat(D.styleFields()) }
    ],
    render: v => {
      const c = v.pays, m = v.motif;
      /* « Autre » : le type de contrat écrit par la personne. */
      const libre = !MOTIFS[m], nom = libre ? V(m, 20) : MOTIFS[m].nom;
      const what = libre ? `mon contrat « ${nom} »` : { energie: 'mon contrat de fourniture d’énergie', mutuelle: 'mon contrat de complémentaire santé', auto: 'mon contrat d’assurance automobile', habitation: 'mon contrat d’assurance habitation', bail: 'le bail du logement', sport: 'mon abonnement à votre salle de sport', abo: 'mon abonnement' }[m];
      let body;
      if (m === 'bail') {
        const delai = c === 'fr' ? (v.meuble === 'meuble' || v.reduit ? 'un mois' : 'trois mois') : c === 'be' || c === 'ch' ? 'trois mois' : null;
        body = [
          `Par la présente, je vous donne congé pour le logement que j’occupe au ${V(v.bien, 30)}.`,
          delai ? `Le préavis applicable est de ${delai}${c === 'ch' ? ', pour le terme fixé par l’usage local ou, à défaut, pour la fin d’un trimestre de bail' : c === 'fr' ? ', à compter de la réception de cette lettre' : ''}.${c === 'fr' && v.reduit && v.meuble === 'vide' ? ` Je bénéficie du délai réduit à un mois pour le motif suivant : ${E(v.raison_reduit)}. Vous en trouverez le justificatif ci-joint.` : ''}` : 'Je respecterai le préavis prévu par mon bail et par la loi.',
          v.effet ? `Je souhaite libérer les lieux le ${O.dv(v.effet)}.` : '',
          'Je vous propose de convenir d’un rendez-vous pour l’état des lieux de sortie et la remise des clés, et vous demande de restituer le dépôt de garantie dans le délai légal.'
        ];
      } else {
        body = [
          `Par la présente, je vous informe de ma volonté de résilier ${what}${v.contrat ? ', référencé ' + E(v.contrat) : ''}${m === 'auto' ? ', concernant le véhicule ' + V(v.vehicule, 20) : ''}.`,
          (FONDEMENT[c] || {})[m] || 'Je vous demande de procéder à cette résiliation dans le respect des délais prévus au contrat et par la loi.',
          v.effet ? `Je souhaite que la résiliation prenne effet le ${O.dv(v.effet)}.` : '',
          v.raison ? O.nl(v.raison) : '',
          'Je vous remercie de me confirmer par écrit la date de prise d’effet, de cesser tout prélèvement après celle-ci et de me rembourser les sommes éventuellement perçues d’avance.'
        ];
      }
      if (m === 'bail' && v.raison) body.splice(2, 0, O.nl(v.raison));
      return D.letter(v, { to: [`<strong>${V(v.dest_nom, 22)}</strong>`, V(v.dest_adr, 22), V(v.dest_cpville, 18)], mode: c === 'qc' ? 'Courrier recommandé' : 'Lettre recommandée avec accusé de réception', objet: (m === 'bail' ? 'Congé du logement' : 'Résiliation — ' + nom) + (v.contrat && m !== 'bail' ? ' (' + E(v.contrat) + ')' : ''), body });
    },
    docTitle: v => 'Résiliation ' + (MOTIFS[v.motif] ? MOTIFS[v.motif].nom : v.motif || ''),
    ex: () => ({ motif: 'auto', contrat: 'AU-558-210', vehicule: 'Renault Clio, AB-123-CD', moi_nom: 'Camille Durand', moi_adr: '21 rue des Lilas', moi_cpville: '44000 Nantes', dest_nom: 'Assurances du Littoral', dest_adr: '10 boulevard Océan', dest_cpville: '17000 La Rochelle', lieu: 'Nantes' }),
    legal: c => ({
      points: ({
        fr: ['Assurance auto et habitation, mutuelle : après un an, résiliation à tout moment avec effet un mois après la demande. Pour l’auto et l’habitation obligatoire, c’est en pratique le nouvel assureur qui fait la démarche.', 'Bail : 3 mois pour un logement vide, 1 mois pour un meublé ou dans les cas prévus (zone tendue…). Indiquez le motif et joignez le justificatif.'],
        be: ['Assurance non-vie d’un particulier : depuis le 1er octobre 2024, résiliable à tout moment après la première année avec un préavis de deux mois.', 'Bail : les préavis dépendent de la Région et du type de bail ; vérifiez votre contrat.'],
        ch: ['Bail d’habitation : trois mois pour le terme d’usage local ou la fin d’un trimestre de bail (art. 266c CO). Utilisez la formule exigée par votre canton le cas échéant.', 'Assurances : les échéances et délais figurent dans vos conditions générales.'],
        lu: ['Vérifiez le préavis dans vos conditions générales ou votre bail.'],
        qc: ['Vérifiez le contrat ; le bail résidentiel est encadré par le Tribunal administratif du logement.']
      })[c],
      src: ({ fr: ['frBail'], be: ['beAssur'], ch: ['chCO'], lu: [], qc: [] })[c]
    })
  });

  /* Lettre libre : la disposition suit l'usage du pays et la fenêtre de l'enveloppe.
     Fenêtre à droite (France, Belgique, Luxembourg, Suisse) : adresse vers 110 mm du bord gauche et 50 mm du haut.
     Fenêtre à gauche (Québec, et certaines enveloppes suisses) : adresse alignée sur la marge gauche, même hauteur. */
  const USAGE = {
    fr: { fenetre: 'droite', date: 'droite', sign: 'droite', objet: 'Objet :', bye: 'Je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.' },
    be: { fenetre: 'droite', date: 'droite', sign: 'droite', objet: 'Objet :', bye: 'Je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.' },
    lu: { fenetre: 'droite', date: 'droite', sign: 'droite', objet: 'Objet :', bye: 'Je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.' },
    ch: { fenetre: 'droite', date: 'gauche', sign: 'gauche', objet: '', bye: 'Je vous prie d’agréer, Madame, Monsieur, mes salutations distinguées.' },
    qc: { fenetre: 'gauche', date: 'gauche', sign: 'gauche', objet: 'Objet :', bye: 'Veuillez agréer, Madame, Monsieur, mes salutations distinguées.' }
  };
  const BYES = [
    ['usage', 'Selon l’usage du pays'],
    ['Je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.', 'Salutations distinguées (formelle)'],
    ['Veuillez agréer, Madame, Monsieur, mes salutations distinguées.', 'Veuillez agréer… (formelle, courte)'],
    ['Je vous prie de recevoir, Madame, Monsieur, mes sincères salutations.', 'Sincères salutations'],
    ['Avec mes remerciements, je vous adresse mes meilleures salutations.', 'Remerciements et meilleures salutations'],
    ['Bien cordialement,', 'Bien cordialement (courante)']
  ];
  T({
    id: 'lettre', cat: 'courriers', icon: '✉️', title: 'Lettre', desc: 'Écrivez votre courrier : expéditeur, destinataire, date et signature sont placés selon les usages du pays et la fenêtre de l’enveloppe.',
    countries: O.TOUS, word: true,
    form: (v, c) => [
      { t: 'Votre lettre', fields: [
        F.text('objet', 'Objet', { ph: 'Demande de remboursement' }),
        F.sel('appel', 'Formule d’appel', [['Madame, Monsieur,', 'Madame, Monsieur,'], ['Madame,', 'Madame,'], ['Monsieur,', 'Monsieur,'], ['Maître,', 'Maître,'], ['Docteur,', 'Docteur,']], { autre: 'Ex. : Chère Madame,' }),
        F.area('corps', 'Texte', { rows: 10, h: 'Laissez une ligne vide entre deux paragraphes.' }),
        F.sel('bye', 'Formule de politesse', BYES, { autre: 'Votre propre formule' }),
        F.text('pj', 'Pièces jointes (facultatif)', { ph: 'Copie de la facture n° 1042' }),
        F.area('ps', 'Post-scriptum (facultatif)', { rows: 2 }),
        F.text('cc', 'Copie à (facultatif)', { ph: 'Mon avocat, Me Leroy' })
      ] },
      { t: 'Mise en forme du texte', fields: [
        F.seg('align', 'Alignement du texte', [['j', 'Justifié'], ['g', 'À gauche'], ['c', 'Centré'], ['d', 'À droite']]),
        F.seg('taille', 'Taille du texte', [['p', 'Petite'], ['n', 'Normale'], ['g', 'Grande']], { d: () => 'n' }),
        F.seg('interligne', 'Interligne', [['s', 'Serré'], ['n', 'Normal'], ['a', 'Aéré']], { d: () => 'n' }),
        F.seg('espace', 'Espace entre paragraphes', [['p', 'Petit'], ['n', 'Normal'], ['g', 'Grand']], { d: () => 'n' }),
        F.check('retrait', 'Retrait au début de chaque paragraphe'),
        F.seg('objet_pos', 'Objet', [['g', 'À gauche'], ['c', 'Centré']], { d: () => 'g' }),
        F.check('objet_sl', 'Objet souligné')
      ] },
      { t: 'Signature', fields: [
        F.seg('sign_pos', 'Position', [['usage', 'Selon le pays'], ['g', 'À gauche'], ['c', 'Centrée'], ['d', 'À droite']], { d: () => 'usage' }),
        F.image('sign_img', 'Image de votre signature (facultatif)'),
        F.check('sign_cadre', 'Cadre pour signer à la main', { d: () => true, if: v => !v.sign_img })
      ] },
      Object.assign(D.moi('Expéditeur'), { fields: [F.text('moi_org', 'Entreprise ou organisme (facultatif)')].concat(D.moi().fields, [F.text('moi_qualite', 'Fonction sous la signature (facultatif)', { ph: 'Gérante' }), F.image('me_logo', 'Logo (facultatif)')]) }),
      { t: 'Destinataire', fields: [
        F.text('dest_nom', 'Nom ou organisme'),
        F.text('dest_att', 'À l’attention de (facultatif)', { ph: 'Mme Martin, service clients' }),
        F.text('dest_adr', 'Adresse'),
        F.text('dest_cpville', 'Code postal et ville'),
        F.text('dest_pays', 'Pays (si envoi à l’étranger)', { w: 1 })
      ] },
      { t: 'Envoi et références', fields: [
        F.sel('mode', 'Mode d’envoi', [['', 'Courrier simple'], ['ar', c === 'qc' ? 'Courrier recommandé' : 'Lettre recommandée avec accusé de réception'], ['reco', 'Lettre recommandée'], ['mail', 'Envoyé aussi par courriel']]),
        F.text('vref', 'Vos références', { w: 1 }),
        F.text('nref', 'Nos références', { w: 1 })
      ] },
      { t: 'Date et présentation', fields: D.signatureFields().concat([
        F.seg('fenetre', 'Enveloppe', [['droite', 'Fenêtre à droite'], ['gauche', 'Fenêtre à gauche'], ['sans', 'Sans fenêtre']], { d: c => USAGE[c].fenetre, h: 'L’adresse du destinataire tombe dans la fenêtre une fois la feuille pliée en trois.' }),
        F.check('plis', 'Repères de pliage dans la marge', { d: () => true, if: v => v.fenetre !== 'sans' }),
        F.seg('date_pos', 'Lieu et date', [['usage', 'Selon le pays'], ['g', 'À gauche'], ['d', 'À droite']], { d: () => 'usage' }),
        F.seg('marges', 'Marges', [['e', 'Étroites'], ['n', 'Normales'], ['l', 'Larges']], { d: () => 'n', h: 'La fenêtre de l’enveloppe reste au même endroit, quelles que soient les marges.' })
      ], D.styleFields()) }
    ],
    render: v => {
      const u = USAGE[v.pays] || USAGE.fr, fen = v.fenetre || u.fenetre;
      const m = { e: 15, n: 22, l: 28 }[v.marges] || 22;
      const logo = D.logo(v.me_logo);
      const from = [v.moi_org && `<strong>${E(v.moi_org)}</strong>`, v.moi_org ? E(v.moi_nom || '') : `<strong>${V(v.moi_nom, 18)}</strong>`, V(v.moi_adr, 24), V(v.moi_cpville, 18), v.moi_tel && E(v.moi_tel), v.moi_email && E(v.moi_email)].filter(Boolean);
      const to = [`<strong>${V(v.dest_nom, 22)}</strong>`, v.dest_att && 'À l’attention de ' + E(v.dest_att), V(v.dest_adr, 22), V(v.dest_cpville, 18), v.dest_pays && E(String(v.dest_pays).toUpperCase())].filter(Boolean);
      /* Expéditeur en haut ; destinataire à 50 mm du haut de la feuille (28 mm sous la marge de 22 mm). */
      const exp = `<div class="lt-exp${fen === 'gauche' ? ' lt-d' : ''}">${logo}${from.join('<br>')}</div>`;
      /* Fenêtre : 110 mm du bord gauche (à droite) ou la marge (à gauche), 50 mm du haut de la feuille, quelle que soit la marge. */
      const dst = `<div class="lt-dst lt-${fen === 'gauche' ? 'g' : 'd'}" style="top:${50 - m}mm;left:${fen === 'gauche' ? Math.max(0, 22 - m) : 110 - m}mm">${to.join('<br>')}</div>`;
      const tete = fen === 'sans' ? `<div class="lt-libre">${exp}<div class="lt-dst-libre${v.pays === 'qc' ? '' : ' lt-droite'}">${to.join('<br>')}</div></div>` : `<div class="lt-tete" style="height:${84 - m}mm">${exp}${dst}</div>`;
      const dateD = v.date_pos === 'd' || (v.date_pos !== 'g' && u.date === 'droite');
      const date = `<p class="lt-date${dateD ? ' r' : ''}">${v.lieu ? E(v.lieu) + ', le ' : 'Le '}${O.dv(v.date)}</p>`;
      const mode = { ar: v.pays === 'qc' ? 'Courrier recommandé' : 'Lettre recommandée avec accusé de réception', reco: 'Lettre recommandée', mail: 'Envoyé également par courriel' }[v.mode];
      const refs = [v.vref && 'Vos réf. : ' + E(v.vref), v.nref && 'Nos réf. : ' + E(v.nref)].filter(Boolean).join(' · ');
      const al = { j: 'j', g: '', c: 'c', d: 'r' }[v.align || 'j'];
      const sp = v.sign_pos && v.sign_pos !== 'usage' ? v.sign_pos : u.sign === 'gauche' ? 'g' : 'd';
      const paras = String(v.corps || '').split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
      const bye = !v.bye || v.bye === 'usage' ? u.bye : v.bye;
      const flow = [
        tete, date,
        mode ? `<p class="lt-mode"><strong>${mode}</strong></p>` : '',
        refs ? `<p class="small">${refs}</p>` : '',
        `<p class="objet${v.objet_pos === 'c' ? ' c' : ''}"><strong>${u.objet ? u.objet + ' ' : ''}${v.objet_sl ? '<u>' + V(v.objet, 30) + '</u>' : V(v.objet, 30)}</strong></p>`,
        `<p class="lt-appel">${E(v.appel || 'Madame, Monsieur,')}</p>`,
        ...(paras.length ? paras.map(x => `<p class="${al} lt-corps">${O.nl(x)}</p>`) : [`<p class="${al}">${V('', 60)}</p>`]),
        `<p class="${al}">${E(bye)}</p>`,
        `<div class="signature lt-sign lt-s${sp}"><p>${V(v.moi_nom, 18)}${v.moi_qualite ? '<br><span class="small">' + E(v.moi_qualite) + '</span>' : ''}</p>${O.safeImg(v.sign_img) ? `<img class="lt-simg" src="${O.safeImg(v.sign_img)}" alt="">` : v.sign_cadre === false ? '<div class="lt-sblanc"></div>' : '<div class="signbox"></div>'}</div>`,
        v.ps ? `<p class="${al} lt-ps"><strong>P.-S. :</strong> ${O.nl(v.ps)}</p>` : '',
        v.pj ? `<p class="small lt-pj"><strong>Pièce${/,|;| et /.test(v.pj) ? 's' : ''} jointe${/,|;| et /.test(v.pj) ? 's' : ''} :</strong> ${E(v.pj)}</p>` : '',
        v.cc ? `<p class="small"><strong>Copie à :</strong> ${E(v.cc)}</p>` : ''
      ];
      /* Repères de pliage en trois (99 et 198 mm sur A4), dessinés dans la marge gauche de la première page. */
      const calque = v.plis === false || fen === 'sans' ? '' : '<i class="lt-pli" style="top:33.333%"></i><i class="lt-pli" style="top:66.667%"></i>';
      const mise = ` lt-t${v.taille || 'n'} lt-i${v.interligne || 'n'} lt-e${v.espace || 'n'}${v.retrait ? ' lt-retrait' : ''}`;
      return { paper: { w: 210, h: 297, m }, cls: 'letter lt ' + D.cls(v) + mise, flow, calque };
    },
    docTitle: v => ['Lettre', v.objet, v.dest_nom].filter(Boolean).join(' '),
    ex: () => ({ objet: 'Demande de remboursement d’un trop-perçu', appel: 'Madame, Monsieur,', corps: 'Le 3 novembre, j’ai réglé deux fois la facture n° 1042, d’un montant de 86,40 €, par virement.\n\nJe vous remercie de bien vouloir me rembourser le second paiement sur le compte d’où il provient, ou de le déduire de ma prochaine facture.\n\nJe reste à votre disposition pour tout renseignement complémentaire.', pj: 'Copie des deux virements', moi_nom: 'Camille Durand', moi_adr: '21 rue des Lilas', moi_cpville: '44000 Nantes', moi_tel: '06 12 34 56 78', dest_nom: 'Énergies de l’Ouest', dest_att: 'Mme Martin, service clients', dest_adr: '10 boulevard Océan', dest_cpville: '44100 Nantes', vref: 'Client 558 210', lieu: 'Nantes', mode: '' }),
    legal: c => ({
      points: ({
        fr: ['Disposition française courante : expéditeur en haut à gauche, destinataire à droite (fenêtre d’enveloppe), lieu et date à droite, signature à droite.', 'Pour une preuve d’envoi et de réception, choisissez la lettre recommandée avec accusé de réception.'],
        be: ['Disposition belge courante : expéditeur en haut à gauche, destinataire à droite dans la fenêtre de l’enveloppe, date à droite.', 'Pour une preuve d’envoi, préférez le recommandé.'],
        lu: ['Disposition courante : expéditeur en haut à gauche, destinataire à droite dans la fenêtre de l’enveloppe, date à droite.'],
        ch: ['Usage suisse : destinataire dans la fenêtre (à droite ou à gauche selon l’enveloppe), lieu et date alignés à gauche, objet en gras sans la mention « Objet », signature à gauche.', 'Pour une preuve de remise, choisissez l’envoi recommandé (« Recommandé »).'],
        qc: ['Usage québécois : présentation alignée à gauche (date, vedette, objet, signature). L’adresse du destinataire se place pour une enveloppe à fenêtre à gauche.']
      })[c],
      src: []
    })
  });

  T({
    id: 'feuille-signatures', cat: 'courriers', icon: '🖊️', title: 'Pétition et émargement', desc: 'Feuilles de signatures pour pétition, formation, réunion ou assemblée.',
    word: true,
    form: () => [
      { t: 'La feuille', fields: [
        F.sel('type', 'Type', ['Pétition', 'Émargement de formation', 'Émargement de réunion', 'Présence des salariés', 'Feuille de présence d’assemblée'], { autre: true }),
        F.text('titre', 'Titre ou intitulé'), F.area('texte', 'Texte (objet de la pétition, ordre du jour…)', { rows: 4 }),
        F.date('date', 'Date', { d: () => O.today(), w: 1 }), F.text('lieu', 'Lieu', { w: 2 }), F.text('anim', 'Organisateur ou formateur'),
        F.area('noms', 'Noms pré-remplis (un par ligne, facultatif)'), F.num('nb', 'Nombre de lignes', { d: 24, w: 1 }), F.image('me_logo', 'Logo')
      ] }
    ],
    render: v => {
      const pet = v.type === 'Pétition';
      const cols = pet ? ['Nom et prénom', 'Commune', 'E-mail (facultatif)', 'Signature'] : v.type === 'Émargement de formation' ? ['Nom et prénom', 'Entreprise', 'Matin', 'Après-midi'] : ['Nom et prénom', 'Fonction', 'Signature'];
      const tpl = pet ? '10mm 1.5fr 1fr 1.3fr 1fr' : cols.length === 4 ? '10mm 1.5fr 1.2fr 1fr 1fr' : '10mm 1.5fr 1.2fr 1.3fr';
      const row = (cells, cls) => `<div class="tr grid-table ${cls || ''}" style="grid-template-columns:${tpl}">${cells.map(c => `<div>${c}</div>`).join('')}</div>`;
      const noms = lines(v.noms), n = Math.max(noms.length, Math.min(400, O.num(v.nb) || 20));
      const flow = [
        `<div class="letterhead">${D.logo(v.me_logo)}<div><p class="small muted">${E(v.type)}</p></div></div>`,
        D.title(V(v.titre, 24)),
        v.texte ? `<p class="j">${O.nl(v.texte)}</p>` : '',
        D.p(`<strong>Date :</strong> ${O.dv(v.date)} &nbsp; <strong>Lieu :</strong> ${V(v.lieu, 18)}${v.anim ? ' &nbsp; <strong>Organisateur :</strong> ' + E(v.anim) : ''}`),
        { h: row(['N°'].concat(cols), 'th'), isHead: true, cls: 'keep' },
        ...Array.from({ length: n }, (_, i) => row([String(i + 1), E(noms[i] || '')].concat(cols.slice(1).map(() => '')))),
        { h: pet ? '<p class="small muted">Les informations recueillies servent uniquement à cette pétition. Chaque signataire peut demander leur rectification ou leur effacement à l’organisateur.</p>' : '', endHead: true }
      ];
      return { paper: { m: 14 }, cls: 'doc sheetlist', flow };
    },
    docTitle: v => `${v.type} ${v.titre || ''}`,
    ex: () => ({ type: 'Pétition', titre: 'Pour un passage piéton devant l’école', texte: 'Nous, parents et riverains, demandons à la commune la création d’un passage piéton sécurisé devant l’école des Tilleuls.', lieu: 'Vertou', anim: 'Collectif des parents' }),
    legal: () => ({ points: ['Une pétition collecte des données personnelles : précisez leur usage et ne demandez que le nécessaire (RGPD dans l’Union européenne).'], src: [] })
  });

  T({
    id: 'questionnaire', cat: 'courriers', icon: '📋', title: 'Questionnaire de sondage', desc: 'Des questions à cocher ou à réponse libre, proprement mises en page.',
    word: true,
    form: () => [
      { t: 'Le questionnaire', fields: [
        F.text('titre', 'Titre'), F.area('intro', 'Introduction'),
        F.list('questions', 'Questions', [F.text('q', 'Question'), F.sel('type', 'Réponse', [['choix', 'Une réponse'], ['multi', 'Plusieurs réponses'], ['oui', 'Oui / Non'], ['note', 'Note de 1 à 5'], ['libre', 'Texte libre']]), F.area('options', 'Choix (un par ligne)', { rows: 3, if: r => r.type === 'choix' || r.type === 'multi' || !r.type })], { min: 1, add: 'Ajouter une question' }),
        F.text('merci', 'Mot de fin', { d: 'Merci pour vos réponses.' }), F.image('me_logo', 'Logo')
      ] }
    ],
    render: v => {
      const box = (t, round) => `<span class="opt"><span class="box${round ? ' round' : ''}"></span>${t}</span>`;
      const flow = [`<div class="letterhead">${D.logo(v.me_logo)}<div></div></div>`, D.title(V(v.titre, 24)), v.intro ? `<p class="j">${O.nl(v.intro)}</p>` : '',
        ...(v.questions || []).map((q, i) => {
          const t = q.type || 'choix';
          const ans = t === 'libre' ? '<div class="writeline"></div><div class="writeline"></div><div class="writeline"></div>' : t === 'oui' ? box('Oui', true) + box('Non', true) : t === 'note' ? [1, 2, 3, 4, 5].map(n => box(n, true)).join('') : (lines(q.options).length ? lines(q.options) : ['', '', '']).map(o => `<div>${box(E(o) || '……………………', t === 'choix')}</div>`).join('');
          return `<div class="question"><p><strong>${i + 1}. ${V(q.q, 40)}</strong></p>${ans}</div>`;
        }), `<p class="c"><em>${E(v.merci)}</em></p>`];
      return { paper: { m: 18 }, cls: 'doc', flow };
    },
    docTitle: v => 'Questionnaire ' + (v.titre || ''),
    ex: () => ({ titre: 'Votre avis sur notre boutique', intro: 'Deux minutes suffisent. Vos réponses restent anonymes.', questions: [{ q: 'Comment nous avez-vous connus ?', type: 'choix', options: 'En passant devant\nPar un proche\nSur internet' }, { q: 'Quels rayons visitez-vous ?', type: 'multi', options: 'Luminaires\nDécoration\nCadeaux' }, { q: 'Votre note pour l’accueil', type: 'note' }, { q: 'Reviendrez-vous ?', type: 'oui' }, { q: 'Une suggestion ?', type: 'libre' }] })
  });

  const MENU_STYLES = { bistrot: ['Bistrot', 'O Playball', '#7A1E2C', '#FBF5EA'], ardoise: ['Ardoise', 'O Hand', '#FFF6DA', '#22302C'], chic: ['Prestige', 'O Vibes', '#8C6A2E', '#FFFDF8'], frais: ['Frais', 'O Quicksand', '#0E7C66', '#F2FBF7'], retro: ['Rétro', 'O Lobster', '#C2410C', '#FFF4E6'], asie: ['Asiatique', 'O Poiret', '#B91C1C', '#FFFAF5'], fete: ['Fête', 'O Limelight', '#6D28D9', '#FAF5FF'] };
  T({
    id: 'affiche-menu', cat: 'courriers', icon: '🍽️', title: 'Affiche menu du jour', desc: 'Sept ambiances pour le menu de votre restaurant.',
    form: () => [
      { t: 'Le menu', fields: [
        F.text('me_nom', 'Nom de l’établissement'), F.text('titre', 'Titre', { d: 'Menu du jour' }), F.date('date', 'Date', { d: () => O.today() }),
        F.list('sections', 'Parties du menu', [F.text('nom', 'Partie', { ph: 'Entrées' }), F.area('plats', 'Plats (un par ligne)', { rows: 3 })], { d: [{ nom: 'Entrées' }, { nom: 'Plats' }, { nom: 'Desserts' }], add: 'Ajouter une partie' }),
        F.area('formules', 'Formules et prix (un par ligne)', { rows: 3, ph: 'Entrée + plat : 16 €' }), F.text('pied', 'Bas de page', { ph: 'Allergènes : demandez la carte détaillée' })
      ] },
      { t: 'Ambiance', fields: [F.sel('style', 'Style', Object.entries(MENU_STYLES).map(([k, s]) => [k, s[0]])), F.seg('format', 'Format', [['a4', 'A4'], ['a5', 'A5']])] }
    ],
    render: v => {
      const [, font, ink, bg] = MENU_STYLES[v.style], s = v.format === 'a5' ? .707 : 1;
      return { paper: { w: 210 * s, h: 297 * s }, cls: 'poster', suite: .6, pages: [`<div data-autofit><div class="pf menu" style="background:${bg};color:${ink};font-size:${13 * s}pt"><div class="frame" data-col style="border-color:${ink}">
        <div class="resto" data-tete>${E(v.me_nom)}</div><div class="mtitle" data-tete style="font-family:'${font}'">${E(v.titre)}</div><div class="mdate" data-tete>${v.date ? new Date(v.date + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : ''}</div>
        ${(v.sections || []).filter(x => x.nom || x.plats).map(x => `<div class="msec"><div class="mh" style="font-family:'${font}'">${E(x.nom)}</div>${lines(x.plats).map(p => `<div>${E(p)}</div>`).join('')}</div>`).join('')}
        <div class="formules">${lines(v.formules).map(p => `<div>${E(p)}</div>`).join('')}</div><div class="mfoot">${E(v.pied)}</div></div></div></div>`] };
    },
    docTitle: v => 'Menu ' + (v.date || ''),
    ex: () => ({ me_nom: 'Le Petit Comptoir', sections: [{ nom: 'Entrées', plats: 'Velouté de potimarron\nŒuf mayonnaise maison' }, { nom: 'Plats', plats: 'Joue de bœuf braisée, purée\nRisotto aux champignons' }, { nom: 'Desserts', plats: 'Tarte fine aux pommes\nMousse au chocolat' }], formules: 'Entrée + plat : 17 €\nEntrée + plat + dessert : 21 €', pied: 'Fait maison · Liste des allergènes sur demande' }),
    legal: () => ({ points: ['Dans l’Union européenne, les allergènes doivent pouvoir être communiqués aux clients. En France, les plats « faits maison » et l’origine des viandes obéissent à des règles d’affichage.'], src: [] })
  });

  const VOITURE = v => v.genre !== 'objet';
  T({
    id: 'affiche-vente', cat: 'courriers', icon: '🏷️', title: 'Affiche « À vendre »', desc: 'Voiture, vélo, meuble, vide-maison, don : une affiche lisible à trois mètres.',
    countries: O.TOUS,
    form: () => [
      { t: 'L’annonce', fields: [
        F.sel('bandeau', 'Titre', ['À vendre', 'À donner', 'À louer', 'Vide-maison', 'Recherche'], { autre: 'Votre titre' }),
        F.seg('genre', 'Vous annoncez', [['voiture', 'Un véhicule'], ['objet', 'Autre chose']]),
        F.text('marque', 'Marque', { w: 1, if: VOITURE }), F.text('modele', 'Modèle et version', { w: 2, if: VOITURE }),
        F.text('objet', 'Ce que c’est', { ph: 'Canapé 3 places', if: v => !VOITURE(v) }),
        F.num('annee', 'Année', { w: 1, if: VOITURE }), F.num('km', 'Kilométrage', { w: 1, if: VOITURE }), F.sel('energie', 'Énergie', ['Essence', 'Diesel', 'Hybride', 'Électrique', 'GPL'], { w: 1, autre: true, if: VOITURE }),
        F.sel('boite', 'Boîte', ['Manuelle', 'Automatique'], { w: 1, if: VOITURE }), F.num('cv', 'Puissance (ch)', { w: 1, if: VOITURE }), F.text('ct', 'Contrôle technique', { w: 1, if: VOITURE }),
        F.list('infos', 'Caractéristiques', [F.text('l', 'Intitulé', { w: 1, ph: 'État' }), F.text('val', 'Valeur', { w: 2, ph: 'Très bon' })], { add: 'Ajouter une caractéristique', if: v => !VOITURE(v) }),
        F.num('prix', 'Prix', { w: 1, if: v => v.bandeau !== 'À donner' }), F.check('debattre', 'Prix à débattre', { if: v => v.bandeau !== 'À donner' }),
        F.area('equip', 'Détails et remarques (un par ligne)', { rows: 4 }), F.image('photo', 'Photo'), F.text('tel', 'Téléphone ou contact')
      ] },
      { t: 'Style', fields: [F.color('accent', 'Couleur', { d: '#E8476F' })] }
    ],
    render: v => {
      const car = VOITURE(v), don = v.bandeau === 'À donner';
      const spec = car ? [['Année', v.annee], ['Kilométrage', v.km && O.fmt(O.num(v.km), 0) + ' km'], ['Énergie', v.energie], ['Boîte', v.boite], ['Puissance', v.cv && v.cv + ' ch'], ['Contrôle technique', v.ct]].filter(x => x[1])
        : (v.infos || []).filter(x => x.l || x.val).map(x => [x.l, x.val]);
      return { paper: { w: 297, h: 210 }, cls: 'poster', suite: .6, pages: [`<div data-autofit><div class="pf car"><div class="band" data-tete style="background:${v.accent}"><div class="huge">${V(v.bandeau, 10)}</div><div class="price">${!don && v.prix ? O.money(O.num(v.prix), v.pays).replace(/[,.]00(?=\D*$)/, '') : ''}${!don && v.debattre ? '<span> à débattre</span>' : ''}</div></div>
        <div class="ttl" data-tete>${car ? `${V(v.marque, 8)} <span style="color:${v.accent}">${V(v.modele, 10)}</span>` : V(v.objet, 16)}</div>
        <div class="cbody">${v.photo ? `<img data-tete src="${O.safeImg(v.photo)}" alt="">` : ''}<div class="specs" data-col>${spec.map(([a, b]) => `<div class="sp"><span>${E(a)}</span><strong>${E(b)}</strong></div>`).join('')}</div><div class="points" data-col>${lines(v.equip).map(x => `<div class="li"><span class="dot" style="background:${v.accent}"></span><span>${E(x)}</span></div>`).join('')}</div></div>
        <div class="pfoot" style="border-color:${v.accent}"><div class="contact">${V(v.tel, 16)}</div></div></div></div>`] };
    },
    docTitle: v => `${v.bandeau || 'À vendre'} ${VOITURE(v) ? (v.marque || '') + ' ' + (v.modele || '') : v.objet || ''}`.trim(),
    ex: () => ({ bandeau: 'À vendre', genre: 'voiture', marque: 'Peugeot', modele: '208 Style 1.2', annee: '2020', km: '48500', cv: '100', ct: 'OK, mars 2026', prix: '11900', debattre: true, equip: 'Climatisation\nRadar de recul\nCarPlay\nEntretien suivi, carnet', tel: '06 00 00 00 00' }),
    legal: c => ({ points: ['Pour un véhicule :'].concat(({ fr: ['Entre particuliers, la vente exige notamment un certificat de cession, un certificat de situation administrative et, pour un véhicule de plus de 4 ans, un contrôle technique récent.'], be: ['La vente d’occasion requiert en particulier le certificat de contrôle technique pour vente et le Car-Pass.'], ch: ['Faites établir un contrat écrit et remettez le permis de circulation annulé.'], lu: ['Vérifiez les formalités d’immatriculation et de contrôle technique auprès de la SNCA.'], qc: ['Le transfert de propriété se fait auprès de la SAAQ.'] })[c]), src: [] })
  });

  /* ---------- Parchemin ---------- */
  function parchment(level) {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let s = `<svg class="bg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297" preserveAspectRatio="none"><defs><radialGradient id="pg" cx="50%" cy="48%" r="70%"><stop offset="0" stop-color="#f7ecd0"/><stop offset=".7" stop-color="#efdcae"/><stop offset="1" stop-color="${['#e2c78c', '#cfa96a', '#b4884a', '#8d6330'][level]}"/></radialGradient></defs><rect width="210" height="297" fill="url(#pg)"/>`;
    for (let i = 0; i < 25 + level * 90; i++) s += `<circle cx="${(rnd() * 210).toFixed(1)}" cy="${(rnd() * 297).toFixed(1)}" r="${(rnd() * rnd() * (1 + level * 1.6)).toFixed(2)}" fill="#7a5322" opacity="${(.04 + rnd() * .14).toFixed(2)}"/>`;
    for (let i = 0; i < level * 6; i++) { const e = i % 4, t = rnd(), x = e === 0 ? 0 : e === 1 ? 210 : t * 210, y = e === 2 ? 0 : e === 3 ? 297 : t * 297; s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(3 + rnd() * 5).toFixed(1)}" fill="#6b4318" opacity=".22"/>`; }
    return s + '</svg>';
  }
  T({
    id: 'parchemin', cat: 'courriers', icon: '🗺️', title: 'Parchemin', desc: 'Papier parchemin vierge ou écrit, pour invitations et chasses au trésor.',
    form: () => [
      { t: 'Parchemin', fields: [
        F.seg('usure', 'Usure', [['0', 'Intact'], ['1', 'Un peu'], ['2', 'Usé'], ['3', 'Très usé']]),
        F.sel('police', 'Écriture', [['O Vibes', 'Calligraphie'], ['O Dancing', 'Manuscrite'], ['O Pirata', 'Médiévale'], ['O Lora', 'Livre'], ['O Hand', 'Feutre']]),
        F.num('corps', 'Taille du texte', { d: 24, w: 1 }), F.color('encre', 'Encre', { d: '#3b2412', w: 1 }),
        F.text('titre', 'Titre'), F.area('texte', 'Texte', { rows: 8 })
      ] }
    ],
    render: v => ({ paper: { m: 0 }, cls: 'poster', pages: [parchment(+v.usure) + `<div class="parch" style="font-family:'${v.police}';color:${v.encre}"><div class="t" style="font-size:${(+v.corps || 24) * 1.7}pt">${E(v.titre)}</div><div style="font-size:${+v.corps || 24}pt">${O.nl(v.texte)}</div></div>`] }),
    docTitle: v => 'Parchemin ' + (v.titre || ''),
    ex: () => ({ titre: 'Avis aux aventuriers', texte: 'Oyez, oyez !\nVous êtes conviés à la grande chasse au trésor\nsamedi à quinze heures,\nau fond du jardin.\nVenez armés de courage et d’une loupe.', usure: '2' })
  });
})(window);
