/* Outilys — briques communes aux documents (lettres, contrats). */
(function (g) {
  'use strict';
  const O = g.O, F = O.F;
  const D = O.D = {};

  /* Accords : on suit la civilité choisie ; sans elle, on tourne la phrase autrement. Jamais de « (e) ». */
  const accord = civ => civ === 'Madame' ? 'e' : civ === 'Monsieur' ? '' : null;
  D.je = (civ, qui) => accord(civ) === null ? `Je, ${qui},` : `Je soussigné${accord(civ)}, ${qui},`;
  D.ne = (civ, date, lieu) => accord(civ) === null
    ? `date de naissance : ${date}${lieu ? `, lieu de naissance : ${lieu}` : ''}`
    : `né${accord(civ)} le ${date}${lieu ? ` à ${lieu}` : ''}`;

  D.moi = (t) => ({
    t: t || 'Vos coordonnées', fields: [
      F.sel('moi_civ', 'Civilité', [['', '—'], ['Madame', 'Madame'], ['Monsieur', 'Monsieur']], { w: 1 }),
      F.text('moi_nom', 'Prénom et nom', { w: 2 }),
      F.text('moi_adr', 'Adresse'),
      F.text('moi_cpville', 'Code postal et ville'),
      F.tel('moi_tel', 'Téléphone'),
      F.email('moi_email', 'E-mail'),
      F.note('Ces coordonnées sont mémorisées et réutilisées dans les autres courriers.')
    ]
  });
  D.entreprise = (t, more) => ({
    t: t || 'L’entreprise', fields: [
      F.text('me_nom', 'Nom ou raison sociale'),
      F.text('me_forme', 'Forme juridique', { ph: 'SARL, SRL, Sàrl…', w: 1 }),
      F.text('me_id', 'Numéro d’identification', { ph: c => O.PAYS[c].idPh, w: 2, h: 'SIRET, BCE, IDE, RCS ou NEQ selon le pays' }),
      F.text('me_adr', 'Adresse'),
      F.text('me_cpville', 'Code postal et ville'),
      F.text('me_rep', 'Représentée par', { ph: 'Claude Martin' }),
      F.text('me_qualite', 'Qualité', { ph: 'Gérante', w: 1 }),
      F.image('me_logo', 'Logo')
    ].concat(more || [])
  });

  D.signatureFields = () => [
    F.text('lieu', 'Fait à', { w: 1 }),
    F.date('date', 'Le', { d: () => O.today(), w: 1 })
  ];

  D.styleFields = () => [
    F.seg('police', 'Police', [['sans', 'Moderne'], ['serif', 'Classique']])
  ];
  D.cls = v => 'doc ' + (v.police === 'serif' ? 'serif' : '');

  D.title = (t, sub) => `<h1>${t}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}`;
  D.p = h => `<p>${h}</p>`;
  D.art = (n, titre, html) => [{ h: `<h2>Article ${n} — ${titre}</h2>`, cls: 'keep' }, ...[].concat(html).map(x => `<p>${x}</p>`)];
  D.sign = (cols) => `<div class="cols sign">${cols.map(c => `<div><p><strong>${c[0]}</strong>${c[1] ? '<br><span class="small">' + c[1] + '</span>' : ''}</p><div class="signbox"></div></div>`).join('')}</div>`;
  D.fait = v => `<p class="fait">Fait à ${O.val(v.lieu, 20)}, le ${O.dv(v.date)}.</p>`;
  D.logo = src => O.safeImg(src) ? `<img class="logo" src="${O.safeImg(src)}" alt="">` : '';
  D.disclaimerFoot = 'Modèle à relire et à adapter à votre situation.';

  /* Lettre : expéditeur à gauche, destinataire à droite, objet, corps, signature. */
  D.letter = (v, o) => {
    const from = o.from || [
      `<strong>${O.val(v.moi_nom, 18)}</strong>`, O.val(v.moi_adr, 24), O.val(v.moi_cpville, 18),
      v.moi_tel && O.esc(v.moi_tel), v.moi_email && O.esc(v.moi_email)
    ];
    const flow = [
      `<div class="expediteur">${from.filter(Boolean).join('<br>')}</div>`,
      `<div class="destinataire">${o.to.filter(Boolean).join('<br>')}</div>`,
      `<p class="r">${v.lieu ? O.esc(v.lieu) + ', le ' : 'Le '}${O.dv(v.date)}</p>`,
      o.mode ? `<p><strong>${o.mode}</strong></p>` : '',
      `<p class="objet"><strong>Objet :</strong> ${o.objet}</p>`,
      o.refs ? `<p class="small">${o.refs}</p>` : '',
      `<p>${o.hello || 'Madame, Monsieur,'}</p>`,
      ...o.body.filter(Boolean).map(x => `<p class="j">${x}</p>`),
      `<p class="j">${o.bye || 'Je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.'}</p>`,
      `<div class="signature"><p>${O.val(v.moi_nom, 18)}</p><div class="signbox"></div></div>`
    ];
    return { paper: { w: 210, h: 297, m: 22 }, cls: 'letter ' + D.cls(v), flow };
  };
})(window);
