/* Outilys — cartes de visite et de rendez-vous : 8 modèles, QR contact, planches à découper ou fichier imprimeur. */
(function (g) {
  'use strict';
  const O = g.O, F = O.F, E = O.esc, T = O.tool;

  const MODELES = [['aucun', 'Toute blanche'], ['centre', 'Petit trait'], ['bande', 'Bande'], ['iris', 'Ronds'], ['arc', 'Vague'], ['coin', 'Coins'], ['lignes', 'Traits'], ['bloc', 'Bandeau'], ['nuit', 'Sombre']];
  /* Chaque décor se choisit sur une vraie miniature, dans vos couleurs. */
  const vignettes = v => MODELES.map(([id, nom]) => {
    const x = v || {};
    return [id, nom, `<i class="cardmini" style="background:${id === 'nuit' ? '#161233' : x.fond || '#ffffff'}">${deco(id, x.accent || '#4B36E3', x.accent2 || '#FFB22E', 85, 55)}</i>`];
  });
  const POLICES = [['O Sans', 'Moderne'], ['O Serif', 'Éditoriale'], ['O Lora', 'Livre'], ['O Quicksand', 'Ronde'], ['O Condensed', 'Condensée'], ['O Poiret', 'Art déco'], ['O Playball', 'Plume'], ['O Hand', 'Main']];

  const format = v => {
    const [w, h] = v.fmt === 'us' ? [89, 51] : v.fmt === 'eu' ? [85, 55] : v.fmt === 'moyen' ? [100, 70] : v.fmt === 'a6' ? [140, 99] : O.PAYS[v.pays].carte;
    return v.orient === 'v' ? [h, w] : [w, h];
  };

  function deco(m, a, b, w, h) {
    const s = x => `<svg class="deco" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${x}</svg>`;
    switch (m) {
      case 'iris': return s(`<circle cx="${w}" cy="0" r="${h * .42}" fill="${a}"/><circle cx="${w - h * .42}" cy="0" r="${h * .17}" fill="${b}"/>`);
      case 'bande': return s(`<rect x="0" y="0" width="${w * .045}" height="${h}" fill="${a}"/><rect x="${w * .045}" y="0" width="${w * .015}" height="${h}" fill="${b}"/>`);
      case 'arc': return s(`<path d="M0 ${h} L0 ${h * .7} Q${w * .5} ${h * .98} ${w} ${h * .6} L${w} ${h}Z" fill="${a}"/><path d="M0 ${h * .7} Q${w * .5} ${h * .98} ${w} ${h * .6}" fill="none" stroke="${b}" stroke-width="1.4"/>`);
      case 'lignes': return s([0, 1, 2].map(i => `<rect x="${w - 16 + i * 4}" y="0" width="1.6" height="${h}" fill="${i === 1 ? b : a}"/>`).join(''));
      case 'bloc': return s(`<rect x="0" y="0" width="${w}" height="${h * .36}" fill="${a}"/>`);
      case 'coin': return s(`<path d="M${w} ${h} L${w} ${h * .5} L${w - h * .5} ${h}Z" fill="${a}"/><path d="M0 0 L${h * .24} 0 L0 ${h * .24}Z" fill="${b}"/>`);
      case 'nuit': return s(`<circle cx="${w * .92}" cy="${h * 1.05}" r="${h * .55}" fill="${a}" opacity=".85"/><circle cx="${w * .72}" cy="${h * 1.12}" r="${h * .3}" fill="${b}" opacity=".9"/>`);
      case 'aucun': return '';
      default: return s(`<rect x="${w * .38}" y="${h - 3}" width="${w * .24}" height="3" fill="${a}"/>`);
    }
  }

  /* Marges (haut, droite, bas, gauche, en mm) qui tiennent le texte à l'écart de chaque décor. */
  function degagement(m, w, h) {
    const debout = h > w, c = Math.min(w, h);
    return {
      iris: debout ? [h * .43, 4, 4, 4] : [h * .34, h * .2, 4, 4.5],
      bande: [4, 4.5, 4, w * .06 + 3], arc: [3.5, 4, h * .35, 4], lignes: [4, 18, 4, 4.5], bloc: [h * .36 + 1.5, 4, 2.5, 4],
      coin: [4, c * .2, c * .27, 4], nuit: debout ? [4, 4, h * .36, 4] : [3.5, h * .38, h * .36, 4], aucun: [4, 4.5, 4, 4.5]
    }[m] || [4, 4.5, 6, 4.5];
  }

  /* Une carte, avec fond perdu facultatif (bleed) pour l'imprimeur. */
  function face(v, inner, bleed, decoKey, bgOverride, inkOverride) {
    const [w, h] = format(v);
    const bg = bgOverride || (v.modele === 'nuit' ? '#161233' : v.fond || '#ffffff');
    const ink = inkOverride || (v.modele === 'nuit' ? '#ffffff' : v.encre || '#161233');
    /* Le texte libre contourne le décor, sauf si l'on préfère qu'il passe dessus. */
    let marges = '';
    if (decoKey && !v.chevauche && inner.includes('class="lns')) {
      const m = degagement(decoKey, w, h);
      /* Carte verticale : le texte s'arrête au-dessus du QR code. */
      if (h > w && inner.includes('class="pqr"') && (v.qy ?? 84) >= 65) m[2] = Math.max(m[2], h - (v.qy ?? 84) / 100 * h + (v.qw ?? 17) / 2 + 1);
      marges = `;padding:${m.map(x => x.toFixed(1) + 'mm').join(' ')}`;
    }
    return `<div class="card" style="width:${w + 2 * bleed}mm;height:${h + 2 * bleed}mm;background:${bg};color:${ink};font-family:'${v.police}'">
      <div class="cdeco" style="left:0;top:0;width:${w + 2 * bleed}mm;height:${h + 2 * bleed}mm">${decoKey ? deco(decoKey, v.accent, v.accent2, w + 2 * bleed, h + 2 * bleed) : ''}</div>
      <div class="cin ${v.modele}" style="left:${bleed}mm;top:${bleed}mm;width:${w}mm;height:${h}mm${marges}">${inner}</div></div>`;
  }

  function sheets(v, faces) {
    const [w, h] = format(v);
    if (v.sortie === 'pro') return { exact: true, paper: { w: w + 6, h: h + 6 }, cls: 'cards bleed', pages: faces.map(f => f(3)) };
    const box = { pays: v.pays, w, h, mx: 5, my: 7 }, n = O.gridCount(box);
    const made = faces.map(f => O.grid(Object.assign({ items: Array(n).fill(f(0)), traits: v.traits, cls: 'cards' }, box)));
    return Object.assign(made[0], { pages: made.map(m => m.pages[0]) });
  }

  const decorFields = () => [
    F.gal('modele', 'Décor (facultatif)', vignettes),
    F.color('fond', 'Couleur du fond', { d: '#ffffff', w: 1, if: v => v.modele !== 'nuit' }), F.color('encre', 'Couleur du texte', { d: '#161233', w: 1, if: v => v.modele !== 'nuit' }),
    F.color('accent', 'Couleur du décor', { d: '#4B36E3', w: 1 }), F.color('accent2', 'Seconde couleur', { d: '#FFB22E', w: 1 })
  ];
  const chevaucher = () => F.check('chevauche', 'Laisser le texte passer sur le décor', { if: v => v.modele !== 'aucun' });
  const formatFields = () => [
    F.seg('orient', 'Orientation', [['h', 'Horizontale'], ['v', 'Verticale']]),
    F.seg('fmt', 'Format', [['pays', 'Selon le pays'], ['eu', '85 × 55 mm'], ['us', '89 × 51 mm']])
  ];
  const designSection = () => ({ t: 'Design', fields: [...decorFields(), F.sel('police', 'Police', POLICES), ...formatFields()] });
  const printSection = () => ({ t: 'Impression', fields: [
    F.seg('sortie', 'Fichier', [['planche', 'Planche à découper'], ['pro', 'Fichier imprimeur']]),
    Object.assign(O.cutField(), { if: v => v.sortie !== 'pro' }),
    F.note('Le fichier imprimeur fait une carte par page, avec 3 mm de fond perdu. Imprimez à 100 %, sans « ajuster à la page ».')
  ] });

  const shuffle = {
    label: 'Surprenez-moi',
    run(v, api) {
      const pal = [['#4B36E3', '#FFB22E'], ['#0E9F6E', '#FFD166'], ['#E8476F', '#161233'], ['#0284C7', '#F97316'], ['#9333EA', '#22D3EE'], ['#B45309', '#365314'], ['#111827', '#D4A853'], ['#BE123C', '#FDA4AF']];
      const p = pal[Math.floor(Math.random() * pal.length)];
      const others = MODELES.map(m => m[0]).filter(m => m !== v.modele && m !== 'aucun');
      v.modele = others[Math.floor(Math.random() * others.length)];
      v.accent = p[0]; v.accent2 = p[1]; v.fond = '#ffffff'; v.encre = '#161233';
      api.redraw();
    }
  };
  const logo = (v, cls) => v.c_logo ? `<img class="${cls || 'clogo'}" src="${O.safeImg(v.c_logo)}" alt="">` : '';

  /* ---------- Cartes de visite : chaque ligne se règle séparément ---------- */
  const ICONES = [['', 'Sans icône'], ['case', 'Case à cocher'], ['tel', 'Téléphone'], ['mail', 'E-mail'], ['web', 'Site web'], ['adr', 'Adresse'], ['heure', 'Horaires'], ['fax', 'Fax'], ['whatsapp', 'WhatsApp'], ['facebook', 'Facebook'], ['instagram', 'Instagram'], ['linkedin', 'LinkedIn']];
  const TRACE = {
    case: 'M4 4h16v16H4z',
    tel: 'M6 3h3l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z',
    mail: 'M3 5h18v14H3zM3 6l9 7 9-7', web: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18',
    adr: 'M12 21s-7-6.500-7-11.500a7 7 0 0 1 14 0c0 5-7 11.500-7 11.500zM12 7.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
    heure: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l4 2', fax: 'M7 8V3h10v5M4 8h16v9h-3M7 14h10v7H7zM4 17V8',
    whatsapp: 'M3 21l1.500-5A9 9 0 1 1 8 19.500zM8.500 8.500c0 4 3 7 7 7l1-2-2.500-1-1 1c-1.500-.5-2.500-1.500-3-3l1-1-1-2.500z',
    facebook: 'M15 3h-2a4 4 0 0 0-4 4v3H6v4h3v7h4v-7h3l1-4h-4V7.500c0-.8.5-1 1-1h2z',
    instagram: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17 7h.1',
    linkedin: 'M5 3.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM5 9.500V21M10 21V9.500M10 13c0-2 1.500-3.500 3.500-3.500S18 11 18 13v8'
  };
  const icone = (k, color) => TRACE[k] ? `<svg class="lic" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${TRACE[k]}"/></svg>` : '';
  const ink = v => v.modele === 'nuit' ? '#ffffff' : v.encre || '#161233';
  /* Texte sombre sur fond clair, blanc sur fond foncé. */
  const encreSur = fond => { const n = parseInt(String(fond || '#ffffff').slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) > 140 ? '#161233' : '#ffffff'; };
  const lignesDe = l => (l || []).filter(x => x && String(x.t || '').trim());

  function bloc(v, lignes, couleur, avecQR) {
    const [w, h] = format(v);
    const place = avecQR && !v.chevauche && v.qr === 'recto' && w > h && (v.qx ?? 83) >= 65 && contenuQR(v) ? Math.max(0, w - (v.qx ?? 83) / 100 * w + (v.qw ?? 17) / 2 - 3.5) : 0;
    return `<div class="lns ${v.vpos}" data-autofit>${(lignes || []).map(l => {
      const c = l.c || couleur, s = l.s || 8;
      /* « Intitulé : » sans réponse : de la place pour écrire. */
      return `<div class="ln${/:\s*$/.test(l.t || '') ? ' ecrire' : ''}" style="${place && l.al !== 'c' ? `padding-right:${place.toFixed(1)}mm;` : ''}text-align:${{ c: 'center', r: 'right' }[l.al] || 'left'};font-size:${s}pt;font-weight:${l.b ? 700 : 400};font-style:${l.i ? 'italic' : 'normal'};color:${c}${l.f ? `;font-family:'${l.f}'` : ''}">${String(l.t || '').trim() ? icone(l.ic, c) + E(l.t) : '&nbsp;'}</div>`;
    }).join('')}</div>`;
  }

  /* Ce que contient le QR code : la fiche contact est déduite des lignes de la carte. */
  function contenuQR(v) {
    if (v.qrtype === 'wifi') return wifi(v.lignes);
    if (v.qrtype === 'paiement') return v.pays === 'ch' || v.pays === 'qc' ? '' : epc(v.lignes);
    if (v.qrtype !== 'fiche') return String(v.qrtxt || '').trim();
    const L = lignesDe(v.lignes);
    if (!L.length) return '';
    const card = ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + L[0].t];
    const adr = [];
    L.slice(1).forEach(l => {
      const t = String(l.t).trim(), chiffres = t.replace(/\D/g, '');
      if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(t)) card.push('EMAIL:' + t.match(/[^\s@:]+@[^\s@]+/)[0]);
      else if (l.ic === 'adr' || /\b\d{4,5}\s+\p{L}|\b(rue|avenue|boulevard|chemin|place|route|impasse|allée|quai)\b/iu.test(t)) adr.push(t);
      else if (l.ic === 'web' || /^(https?:\/\/|www\.)|^[\w-]+(\.[\w-]+)*\.[a-z]{2,}(\/\S*)?$/i.test(t)) card.push('URL:' + t);
      else if (l.ic === 'tel' || l.ic === 'whatsapp' || (chiffres.length >= 8 && chiffres.length >= t.length / 2)) card.push((l.ic === 'fax' ? 'TEL;TYPE=FAX:' : 'TEL:') + t.replace(/^[^\d+]+/, ''));
    });
    if (adr.length) card.push('ADR:;;' + adr.join(' ').replace(/;/g, ' ') + ';;;;');
    return card.concat('END:VCARD').join('\n');
  }

  /* Logo et QR code : posés librement, en pourcentage de la carte. */
  function poses(v, cote) {
    const [w, h] = format(v);
    const place = (nom, x, y, t, html) => `<div class="pose" data-drag="${nom}" style="left:${(x / 100 * w - t / 2).toFixed(2)}mm;top:${(y / 100 * h - t / 2).toFixed(2)}mm;width:${t}mm;height:${t}mm">${html}</div>`;
    let s = '';
    if (v.c_logo && (cote === 'recto' || v.logo_verso)) s += place('logo', v.lx ?? 82, v.ly ?? 22, v.lw ?? 16, `<img src="${O.safeImg(v.c_logo)}" alt="">`);
    if (v.qr === cote) { const d = contenuQR(v); if (d) s += place('qr', v.qx ?? (h > w ? 50 : 83), v.qy ?? (h > w ? 84 : 74), v.qw ?? 17, O.qr(d, '#161233', 'pqr')); }
    return s;
  }

  const POSITION = { logo: ['lx', 'ly'], qr: ['qx', 'qy'] };
  function glisser(sheets, v, fini) {
    sheets._v = v; sheets._fini = fini;
    if (sheets._drag) return;
    sheets._drag = true;
    sheets.addEventListener('pointerdown', e => {
      const el = e.target.closest('[data-drag]'); if (!el) return;
      e.preventDefault();
      const nom = el.dataset.drag, carte = el.closest('.card').getBoundingClientRect(), r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const [kx, ky] = POSITION[nom], lim = n => Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;
      const move = m => {
        const x = lim((m.clientX - dx - carte.left) / carte.width * 100), y = lim((m.clientY - dy - carte.top) / carte.height * 100);
        sheets._v[kx] = x; sheets._v[ky] = y;
        // Toutes les cartes de la planche suivent en direct.
        sheets.querySelectorAll(`[data-drag="${nom}"]`).forEach(o => {
          const [w, h] = format(sheets._v), t = parseFloat(o.style.width);
          o.style.left = (x / 100 * w - t / 2) + 'mm'; o.style.top = (y / 100 * h - t / 2) + 'mm';
        });
      };
      const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); sheets._fini(); };
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
  }

  const INDICES = ['Nom de l’entreprise', 'Slogan ou fonction', 'Adresse ligne 1', 'Adresse ligne 2', 'Téléphone / autre', 'E-mail / autre'];
  const champLignes = (k, l, couleur) => F.lines(k, l, {
    fonts: POLICES, icons: ICONES, hints: INDICES, ink: couleur,
    d: (pays, v) => {
      if (k !== 'lignes') return [{ t: '', s: 13, b: true, al: 'c' }, { t: '', s: 8, al: 'c' }, { t: '', s: 7.5, al: 'c' }];
      // Les cartes commencées avec l'ancien formulaire sont reprises ligne par ligne, sur fond blanc.
      if (v.c_nom !== undefined) v.modele = 'aucun';
      return [{ t: v.c_nom || v.c_societe || '', s: 13, b: true }, { t: v.c_fonction || v.c_slogan || '', s: 8.5 }, { t: String(v.c_adr || '').split('\n')[0] || '', s: 7.5 }, { t: String(v.c_adr || '').split('\n')[1] || '', s: 7.5 }, { t: v.c_tel || '', s: 8 }, { t: v.c_email || '', s: 7.5 }].map(l => Object.assign(l, { al: 'c' }));
    }
  });

  T({
    id: 'carte-visite', cat: 'cartes', icon: '💼', title: 'Cartes de visite', desc: 'Chaque ligne à votre goût : police, gras, couleur, alignement. Logo et QR code à placer où vous voulez.',
    zoom: 1.6,
    form: () => [
      { t: 'Texte de la carte', fields: [
        champLignes('lignes', 'Recto', ink),
        F.seg('vpos', 'Placer le texte', [['milieu', 'Au milieu'], ['haut', 'En haut'], ['bas', 'En bas'], ['reparti', 'Réparti']]),
        F.sel('police', 'Police de la carte', POLICES)
      ] },
      { t: 'Logo et QR code', fields: [
        F.image('c_logo', 'Logo'), F.pad('Position et taille du logo', ['lx', 82], ['ly', 22], ['lw', 16], { if: v => v.c_logo }),
        F.check('logo_verso', 'Logo aussi au verso', { if: v => v.c_logo && v.verso }),
        F.seg('qr', 'QR code', [['non', 'Sans'], ['recto', 'Au recto'], ['verso', 'Au verso']]),
        F.seg('qrtype', 'Il contient', [['fiche', 'Fiche contact'], ['lien', 'Un lien'], ['texte', 'Un texte']], { if: v => v.qr !== 'non', h: 'La fiche contact est tirée des lignes du recto.' }),
        F.area('qrtxt', 'Lien ou texte du QR code', { rows: 2, if: v => v.qr !== 'non' && v.qrtype !== 'fiche' }),
        F.pad('Position et taille du QR code', ['qx', 83], ['qy', 74], ['qw', 17], { if: v => v.qr !== 'non' })
      ] },
      { t: 'Fond et décor', fields: [...decorFields(), chevaucher()] },
      { t: 'Verso', fields: [
        F.check('verso', 'Ajouter un verso'),
        Object.assign(champLignes('versoL', 'Verso', v => encreSur(v.fondv)), { if: v => v.verso }),
        F.color('fondv', 'Fond du verso', { d: '#ffffff', if: v => v.verso })
      ] },
      { t: 'Format et impression', fields: [...formatFields(), ...printSection().fields] }
    ],
    render: v => {
      const [w, h] = format(v);
      const vide = !lignesDe(v.lignes).length;
      const recto = vide ? [{ t: 'Nom de l’entreprise', s: 13, b: true, al: 'c' }, { t: 'Complétez les lignes à gauche', s: 8, al: 'c' }] : v.lignes;
      const front = b => face(v, bloc(v, recto, ink(v), true) + poses(v, 'recto'), b, v.modele);
      const fondv = v.fondv || '#ffffff', back = b => face(v, bloc(v, v.versoL, encreSur(fondv)) + poses(v, 'verso'), b, null, fondv, encreSur(fondv));
      return sheets(v, v.verso || v.qr === 'verso' ? [front, back] : [front]);
    },
    onStage: glisser,
    carnet: (v, e) => {
      v.lignes = [{ t: e.nom, s: 13, b: true }, { t: e.fonction || e.forme || '', s: 8.5 }, { t: e.adr || '', s: 7.5 }, { t: e.cpville || '', s: 7.5 }, { t: e.tel || '', s: 9, b: true }, { t: e.email || '', s: 7.5 }].filter(l => l.t).map(l => Object.assign(l, { al: 'c' }));
    },
    docTitle: v => 'Carte de visite ' + ((lignesDe(v.lignes)[0] || {}).t || ''),
    ex: () => ({
      modele: 'aucun', vpos: 'milieu', qr: 'non', verso: false, fond: '#ffffff', encre: '#161233',
      lignes: [{ t: 'Maison Pivoine', s: 14, b: true }, { t: 'Fleuriste créatrice', s: 8.5, i: true }, { t: '7 rue des Halles, 44000 Nantes', s: 7.5 }, { t: '06 00 00 00 00', s: 9, b: true }, { t: 'bonjour@pivoine.example', s: 7.5 }].map(l => Object.assign(l, { al: 'c' }))
    })
  });

  T({
    id: 'carte-rendez-vous', cat: 'cartes', icon: '📅', title: 'Cartes de rendez-vous', desc: 'Coiffure, soins, cabinet : lignes à remplir au stylo, ou rendez-vous déjà inscrit.',
    zoom: 1.6,
    form: () => [
      { t: 'Votre activité', fields: [F.text('c_societe', 'Nom'), F.text('c_fonction', 'Activité'), F.tel('c_tel', 'Téléphone'), F.area('c_adr', 'Adresse', { rows: 2 }), F.text('c_web', 'Site ou réservation en ligne'), F.image('c_logo', 'Logo')] },
      { t: 'Rendez-vous', fields: [
        F.seg('mode', 'Contenu', [['vierge', 'Lignes à remplir'], ['rempli', 'Un rendez-vous précis']]),
        F.sel('nbl', 'Nombre de lignes', ['1', '2', '3', '4', '5', '6'], { d: '3', if: v => v.mode === 'vierge' }),
        F.text('client', 'Client', { if: v => v.mode === 'rempli' }), F.date('rdvd', 'Date', { w: 1, if: v => v.mode === 'rempli' }), F.time('rdvh', 'Heure', { w: 1, if: v => v.mode === 'rempli' }),
        F.text('mention', 'Mention', { d: 'Merci de prévenir 24 h à l’avance en cas d’empêchement.' })
      ], extra: v => v.mode === 'rempli' ? '<button type="button" class="btn sm ghost full" data-act="ics">Fichier agenda (.ics) pour le client</button>' : '' },
      designSection(), printSection()
    ],
    render: v => {
      const front = b => face(v, `${logo(v)}<div class="who"><div class="cn">${E(v.c_societe || 'Votre établissement')}</div>${v.c_fonction ? `<div class="cf" style="color:${v.modele === 'nuit' ? v.accent2 : v.modele === 'bloc' ? v.encre : v.accent}">${E(v.c_fonction)}</div>` : ''}</div><div class="cc">${[v.c_tel, v.c_web].filter(Boolean).map(x => `<div>${E(x)}</div>`).join('')}${v.c_adr ? `<div>${O.nl(v.c_adr)}</div>` : ''}</div>`, b, v.modele);
      const back = b => {
        const accent = v.accent;
        const body = v.mode === 'rempli'
          ? `<div class="rdvbig"><div>${E(v.client)}</div><div class="d" style="color:${accent}">${v.rdvd ? new Date(v.rdvd + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Date à préciser'}</div><div>${v.rdvh ? 'à ' + v.rdvh.replace(':', ' h ') : ''}</div></div>`
          : Array.from({ length: +v.nbl }, () => `<div class="rl"><span>Le</span><i></i><span>à</span><i class="s"></i></div>`).join('');
        return face(v, `<div class="rdv"><div class="rt" style="color:${accent}">${v.mode === 'rempli' ? 'Votre rendez-vous' : 'Vos prochains rendez-vous'}</div>${body}<div class="rm">${E(v.mention)}</div></div>`, b, null, '#ffffff', '#161233');
      };
      return sheets(v, [front, back]);
    },
    carnet: (v, e) => Object.assign(v, { c_societe: e.nom, c_fonction: e.fonction || '', c_tel: e.tel || '', c_adr: [e.adr, e.cpville].filter(Boolean).join('\n') }),
    actions: {
      ics(v) {
        if (!v.rdvd || !v.rdvh) return O.toast('Indiquez la date et l’heure.');
        const start = v.rdvd.replace(/-/g, '') + 'T' + v.rdvh.replace(':', '') + '00';
        const [h, m] = v.rdvh.split(':').map(Number);
        const end = v.rdvd.replace(/-/g, '') + 'T' + String(Math.min(23, h + 1)).padStart(2, '0') + String(m).padStart(2, '0') + '00';
        const txt = s => String(s || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
        const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Outilys//FR', 'BEGIN:VEVENT', 'UID:' + Date.now() + '@outilys.cloud', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d{3}/g, ''), 'DTSTART:' + start, 'DTEND:' + end, 'SUMMARY:' + txt('Rendez-vous ' + (v.c_societe || '')), 'LOCATION:' + txt(v.c_adr), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
        O.download(new Blob([ics], { type: 'text/calendar' }), 'rendez-vous.ics');
      }
    },
    docTitle: v => 'Carte de rendez-vous ' + (v.c_societe || ''),
    tools: [shuffle],
    ex: () => ({ c_societe: 'Salon Mirabelle', c_fonction: 'Coiffure et soins', c_tel: '03 83 00 00 00', c_adr: '12 rue Stanislas, 54000 Nancy', c_web: 'mirabelle.example', modele: 'arc', accent: '#E8476F', accent2: '#161233' })
  });
  /* ---------- Cartes d'adresses : les coordonnées d'un spécialiste, d'un artisan, d'un partenaire ---------- */
  const tailleAdresse = v => v.taille === 'grande' ? [100, 70] : O.PAYS[v.pays].carte;
  const retenues = v => (v.adresses || []).filter(a => !a.hors && (a.nom || a.spec || a.adr || a.tel));

  function carteAdresse(v, a) {
    const tel = String(a.tel || '').trim();
    const fiche = v.qr && (a.nom || a.tel) ? O.qr(['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + (a.nom || a.spec || ''), a.spec && 'TITLE:' + a.spec, tel && 'TEL:' + tel, a.adr && 'ADR:;;' + String(a.adr).replace(/\n/g, ' ') + ';;;;', 'END:VCARD'].filter(Boolean).join('\n'), '#161233', 'adqr') : '';
    const pied = (v.lignes ? `<div class="adl"><span>Pour</span><i></i></div><div class="adl"><span>Motif</span><i></i></div>` : '')
      + (v.de || v.de_tel ? `<div class="adde">De la part de ${E([v.de, v.de_tel].filter(Boolean).join(' · '))}</div>` : '');
    return `<div class="adc${v.align === 'c' ? ' centre' : ''}" data-autofit>
      <div class="adtop"><div class="adtxt">
        ${a.spec ? `<div class="adspec" style="color:${v.accent}">${E(a.spec)}</div>` : ''}
        <div class="adnom">${E(a.nom || 'Nom du professionnel')}</div>
        ${a.adr ? `<div>${O.nl(a.adr)}</div>` : ''}
        ${tel ? `<div class="adtel">${E(tel)}</div>` : ''}
        ${a.rdv ? `<div>Rendez-vous : ${E(a.rdv)}</div>` : ''}
        ${a.info ? `<div class="adinfo">${O.nl(a.info)}</div>` : ''}
      </div>${fiche}</div>
      ${pied ? `<div class="adpied">${pied}</div>` : ''}</div>`;
  }

  T({
    id: 'cartes-adresses', cat: 'cartes', icon: '📍', title: 'Cartes d’adresses à remettre', desc: 'Les coordonnées d’un spécialiste, d’un artisan ou d’un partenaire, à donner à un patient ou un client.',
    zoom: 1.4,
    form: () => [
      { t: 'Adresses à imprimer', fields: [
        F.note('Votre liste reste enregistrée sur cet appareil. Cochez « Ne pas imprimer » pour garder une adresse sans la sortir cette fois.'),
        F.list('adresses', 'Adresses', [
          F.text('nom', 'Nom', { ph: 'Dr Martin, cabinet, entreprise…' }), F.text('spec', 'Spécialité ou métier', { ph: 'Cardiologue, kiné, plombier…' }),
          F.area('adr', 'Adresse', { rows: 2 }), F.tel('tel', 'Téléphone'), F.text('rdv', 'Prise de rendez-vous', { ph: 'Site, e-mail, horaires d’appel' }),
          F.area('info', 'Infos utiles', { rows: 2, ph: 'Étage, parking, documents à apporter…' }), F.check('hors', 'Ne pas imprimer')
        ], { add: 'Ajouter une adresse', min: 1 })
      ], extra: v => (v.adresses || []).length > 2 ? '<p class="full"><button type="button" class="lnk" data-act="tout">Tout imprimer</button> · <button type="button" class="lnk" data-act="rien">Ne rien imprimer</button></p>' : '' },
      { t: 'Qui remet la carte', fields: [
        F.text('de', 'De la part de', { ph: 'Cabinet du Dr Durand' }), F.tel('de_tel', 'Votre téléphone'),
        F.check('lignes', 'Lignes « Pour » et « Motif » à remplir au stylo'), F.check('qr', 'QR code pour ajouter le contact au téléphone')
      ] },
      { t: 'Mise en page', fields: [
        F.seg('taille', 'Taille', [['carte', 'Carte de visite'], ['grande', 'Grande (100 × 70 mm)']]),
        F.seg('repart', 'Sur la feuille', [['feuille', 'Une feuille par adresse'], ['melange', 'Plusieurs adresses ensemble']]),
        F.num('nb', 'Exemplaires de chaque adresse', { d: 2, if: v => v.repart === 'melange' }),
        F.seg('align', 'Texte', [['l', 'À gauche'], ['c', 'Centré']]),
        F.color('accent', 'Couleur', { d: '#4B36E3' }), O.cutField()
      ] }
    ],
    render: v => {
      const [w, h] = tailleAdresse(v), box = { pays: v.pays, w, h, mx: 5, my: 7 };
      const liste = retenues(v);
      if (!liste.length) liste.push({});
      const sheet = items => O.grid(Object.assign({ items, traits: v.traits, cls: 'cards' }, box));
      if (v.repart === 'melange') {
        const n = Math.max(1, Math.min(60, Math.round(O.num(v.nb)) || 1));
        return sheet(liste.flatMap(a => Array(n).fill(carteAdresse(v, a))));
      }
      const made = liste.map(a => sheet(Array(O.gridCount(box)).fill(carteAdresse(v, a))));
      return Object.assign(made[0], { pages: made.flatMap(m => m.pages) });
    },
    carnetMulti: true,
    carnet: (v, e) => {
      v.adresses = v.adresses.filter(a => a.nom || a.adr || a.tel).concat(O.carnet.adresse(e));
    },
    actions: {
      tout(v) { v.adresses.forEach(a => a.hors = false); },
      rien(v) { v.adresses.forEach(a => a.hors = true); }
    },
    docTitle: v => 'Adresses ' + (retenues(v).length === 1 ? retenues(v)[0].nom || '' : ''),
    ex: () => ({ de: 'Cabinet médical des Tilleuls', de_tel: '03 00 00 00 00', lignes: true, adresses: [
      { nom: 'Dr Alex Martin', spec: 'Cardiologie', adr: '4 rue de la Gare\n54000 Nancy', tel: '03 00 00 00 01', rdv: 'en ligne ou par téléphone, le matin' },
      { nom: 'Cabinet Rive Droite', spec: 'Kinésithérapie', adr: '18 quai des Arts\n54000 Nancy', tel: '03 00 00 00 02', info: 'Rez-de-chaussée, accès fauteuil.' }
    ] }),
    legal: () => ({ points: ['Vérifiez les coordonnées avant de les remettre : adresses et numéros changent.', 'Le nom d’un patient et le motif sont des données de santé : écrivez-les au stylo sur la carte plutôt que de les enregistrer ici.'], src: [] })
  });
  /* ---------- Petites cartes libres : on écrit ce qu'on veut, le reste reste blanc ---------- */
  const L = (t, x) => Object.assign({ t, s: 8.5, al: 'l' }, x || {});
  const TITRE = t => L(t, { s: 11.5, b: true, al: 'c' }), VIDE = () => L('', { s: 5 });
  const DEPARTS = {
    vide: ['Carte blanche', () => [TITRE(''), L('', { al: 'c' }), L('', { al: 'c' })]],
    paiement: ['Paiement', c => [TITRE('Informations de paiement'), VIDE(), L('Bénéficiaire :'), L(c === 'qc' ? 'Numéro de compte :' : 'IBAN :'), L('Montant :'), L(c === 'be' ? 'Communication :' : 'Référence :')]],
    apporter: ['À apporter', () => [TITRE('À apporter au rendez-vous'), VIDE(), L('Carte d’identité', { ic: 'case' }), L('Carte de mutuelle ou d’assurance', { ic: 'case' }), L('Ordonnance ou courrier', { ic: 'case' }), L('Résultats d’examens', { ic: 'case' })]],
    wifi: ['Wi-Fi', () => [TITRE('Accès Wi-Fi'), VIDE(), L('Réseau :'), L('Mot de passe :')]],
    message: ['Petit mot', () => [TITRE('Merci de votre visite'), L('À bientôt', { al: 'c' })]]
  };
  const reponse = (lignes, re) => (lignesDe(lignes).map(l => String(l.t).match(/^([^:]*):\s*(\S.*)$/)).find(m => m && re.test(m[1])) || [])[2] || '';
  /* QR code de virement (norme EPC) à partir de ce qui est écrit sur la carte. */
  function epc(lignes) {
    const nom = reponse(lignes, /b[ée]n[ée]ficiaire/i), iban = reponse(lignes, /iban|compte/i).replace(/\s/g, '').toUpperCase(), montant = O.num(reponse(lignes, /montant/i).replace(/[^\d,.]/g, ''));
    if (!nom || !/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) return '';
    return ['BCD', '002', '1', 'SCT', '', nom.slice(0, 70), iban, montant > 0 ? 'EUR' + montant.toFixed(2) : '', '', '', reponse(lignes, /communication|r[ée]f[ée]rence/i).slice(0, 140)].join('\n');
  }
  /* QR code Wi-Fi : le téléphone se connecte en le visant. */
  function wifi(lignes) {
    const ssid = reponse(lignes, /r[ée]seau|wi-?fi|ssid/i), pass = reponse(lignes, /mot de passe|code|cl[ée]/i), e = t => t.trim().replace(/([\\;,:"])/g, '\\$1');
    return ssid ? `WIFI:T:${pass ? 'WPA' : 'nopass'};S:${e(ssid)};${pass ? 'P:' + e(pass) + ';' : ''};` : '';
  }
  const grandeur = v => v.fmt === 'a6' ? 1.45 : v.fmt === 'moyen' ? 1.18 : 1;

  T({
    id: 'cartes-a-completer', cat: 'cartes', icon: '✍️', title: 'Petites cartes libres', desc: 'Paiement, petit mot, liste à apporter ou carte blanche : écrivez ce que vous voulez, complétez le reste à la main.',
    zoom: 1.4,
    form: (v, c) => [
      { t: 'Votre carte', fields: [
        F.sel('depart', 'Partir de', Object.entries(DEPARTS).map(([k, x]) => [k, x[0]])),
        F.note('Écrivez ce que vous voulez. Une ligne qui finit par « : » laisse la place pour écrire au stylo ; une ligne vide fait un espace.'),
        F.lines('lignes', 'Lignes de la carte', { fonts: POLICES, icons: ICONES, hints: ['Titre', '', ''], ink, d: pays => DEPARTS.vide[1](pays) })
      ] },
      { t: 'Logo et QR code', fields: [
        F.image('c_logo', 'Logo'), F.pad('Position et taille du logo', ['lx', 85], ['ly', 80], ['lw', 14], { if: v => v.c_logo }),
        F.seg('qr', 'QR code', [['non', 'Sans'], ['recto', 'Avec']]),
        F.seg('qrtype', 'Il sert à', [['paiement', 'Payer'], ['wifi', 'Wi-Fi'], ['lien', 'Ouvrir un lien'], ['texte', 'Lire un texte']], { if: v => v.qr !== 'non' }),
        F.note('Écrivez le nom du réseau après « Réseau : » et le code après « Mot de passe : » : le QR code apparaît. Le téléphone se connecte en le visant.', { if: v => v.qr !== 'non' && v.qrtype === 'wifi' }),
        F.note('Écrivez le bénéficiaire après « Bénéficiaire : » et le compte après « IBAN : » : le QR code apparaît. Testez-le avec votre banque.', { if: v => v.qr !== 'non' && v.qrtype === 'paiement' }),
        F.area('qrtxt', 'Lien ou texte', { rows: 2, if: v => v.qr !== 'non' && !['paiement', 'wifi'].includes(v.qrtype) }),
        F.pad('Position et taille du QR code', ['qx', 83], ['qy', 74], ['qw', 17], { if: v => v.qr !== 'non' })
      ] },
      { t: 'Style et format', fields: [
        F.seg('fmt', 'Taille', [['pays', 'Carte de visite'], ['moyen', '100 × 70 mm'], ['a6', 'Grande (A6)']]),
        F.seg('orient', 'Orientation', [['h', 'Horizontale'], ['v', 'Verticale']]),
        F.seg('vpos', 'Placer le texte', [['milieu', 'Au milieu'], ['haut', 'En haut'], ['bas', 'En bas'], ['reparti', 'Réparti']]),
        F.sel('police', 'Police', POLICES),
        ...decorFields().map(f => f.k === 'modele' ? Object.assign({}, f, { d: 'aucun' }) : f),
        chevaucher()
      ] },
      { t: 'Impression', fields: printSection().fields }
    ],
    render: v => {
      const k = grandeur(v), lignes = (v.lignes || []).map(l => Object.assign({}, l, { s: (l.s || 8.5) * k }));
      return sheets(v, [b => face(v, bloc(v, lignes, ink(v), true) + poses(v, 'recto'), b, v.modele)]);
    },
    onStage: glisser,
    onChange(k, v) {
      if (k !== 'depart') return;
      v.lignes = DEPARTS[v.depart][1](v.pays);
      /* Paiement et Wi-Fi : le QR code se crée dès que les réponses sont écrites. */
      v.qr = v.depart === 'wifi' || v.depart === 'paiement' && !['ch', 'qc'].includes(v.pays) ? 'recto' : 'non';
      if (v.qr === 'recto') v.qrtype = v.depart;
    },
    /* Depuis le carnet : le bénéficiaire et son compte, sinon les coordonnées à la suite. */
    carnet: (v, e) => {
      const paie = (v.lignes || []).some(l => /^\s*b[ée]n[ée]ficiaire\s*:/i.test(l.t || ''));
      if (paie) v.lignes = v.lignes.map(l => /^\s*b[ée]n[ée]ficiaire\s*:/i.test(l.t) ? Object.assign({}, l, { t: 'Bénéficiaire : ' + e.nom }) : /^\s*(iban|num[ée]ro de compte)\s*:/i.test(l.t) && e.iban ? Object.assign({}, l, { t: l.t.split(':')[0].trim() + ' : ' + e.iban }) : l);
      else v.lignes = lignesDe(v.lignes).concat([e.nom, [e.adr, e.cpville].filter(Boolean).join(', '), e.tel].filter(Boolean).map(t => L(t, { al: 'c' })));
    },
    docTitle: v => 'Cartes ' + ((lignesDe(v.lignes)[0] || {}).t || 'libres'),
    ex: c => ({ depart: 'paiement', modele: 'aucun', qr: 'recto', qrtype: 'paiement', lignes: DEPARTS.paiement[1](c).map(l => Object.assign(l, { t: l.t.replace(/^(Bénéficiaire :)$/, '$1 Cabinet des Tilleuls').replace(/^(IBAN :)$/, '$1 BE68 5390 0754 7034') })) }),
    legal: () => ({ points: ['Vérifiez le numéro de compte avant de distribuer les cartes.', 'N’imprimez pas d’informations de santé nominatives : laissez la place pour les écrire.'], src: [] })
  });
})(window);
