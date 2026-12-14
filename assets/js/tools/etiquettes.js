/* Outilys — étiquettes : bocaux, bouteilles, conserves, bagages, cahiers. Décors dessinés pour Outilys. */
(function (g) {
  'use strict';
  const O = g.O, F = O.F, E = O.esc, T = O.tool;

  function motif(kind, a, w, h) {
    let s = '';
    const each = (dx, dy, fn) => { for (let y = 0, r = 0; y <= h + dy; y += dy, r++) for (let x = (r % 2) * dx / 2; x <= w + dx; x += dx) s += fn(x, y); };
    if (kind === 'vichy') { for (let x = 0; x < w; x += 8) s += `<rect x="${x}" width="4" height="${h}" fill="${a}" opacity=".22"/>`; for (let y = 0; y < h; y += 8) s += `<rect y="${y}" width="${w}" height="4" fill="${a}" opacity=".22"/>`; }
    else if (kind === 'bandes') { for (let x = 0; x < w; x += 7) s += `<rect x="${x}" width="3" height="${h}" fill="${a}" opacity=".3"/>`; }
    else if (kind === 'pois') each(8, 7, (x, y) => `<circle cx="${x}" cy="${y}" r="1.6" fill="${a}" opacity=".35"/>`);
    else if (kind === 'coeurs') each(11, 10, (x, y) => `<path transform="translate(${x} ${y}) scale(.28)" d="M0 6C-9 0-9-8-4-8c3 0 4 3 4 3s1-3 4-3c5 0 5 8-4 14z" fill="${a}" opacity=".4"/>`);
    else if (kind === 'fleurs') each(13, 11, (x, y) => `<g transform="translate(${x} ${y})" fill="${a}" opacity=".32">${[0, 72, 144, 216, 288].map(r => `<ellipse transform="rotate(${r})" cy="-2.1" rx="1.3" ry="2.1"/>`).join('')}<circle r="1" fill="#fff"/></g>`);
    else if (kind === 'alveoles') each(10, 8.7, (x, y) => `<path transform="translate(${x} ${y})" d="M0-5 4.3-2.5 4.3 2.5 0 5-4.3 2.5-4.3-2.5z" fill="none" stroke="${a}" stroke-width=".8" opacity=".45"/>`);
    else if (kind === 'kraft') { let n = 3; const r = () => (n = (n * 16807) % 2147483647) / 2147483647; s = `<rect width="${w}" height="${h}" fill="#c9a374"/>`; for (let i = 0; i < w * h / 12; i++) s += `<circle cx="${(r() * w).toFixed(1)}" cy="${(r() * h).toFixed(1)}" r="${(r() * .5).toFixed(2)}" fill="${r() > .5 ? '#8a6436' : '#e6cda4'}"/>`; }
    else if (kind === 'uni') s = `<rect width="${w}" height="${h}" fill="${a}" opacity=".18"/>`;
    return `<svg class="deco" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${s}</svg>`;
  }

  const MOTIFS = [['vichy', 'Vichy'], ['bandes', 'Rayures'], ['pois', 'Pois'], ['coeurs', 'Cœurs'], ['fleurs', 'Fleurs'], ['alveoles', 'Alvéoles (miel)'], ['kraft', 'Kraft'], ['uni', 'Teinte unie'], ['aucun', 'Blanc']];

  T({
    id: 'etiquettes-maison', cat: 'etiquettes', icon: '🍓', title: 'Étiquettes de cuisine', desc: 'Confitures, bouteilles et conserves maison, neuf motifs, planches prêtes.',
    form: () => [
      { t: 'Contenu', fields: [
        F.seg('usage', 'Pour', [['pot', 'Pot'], ['couvercle', 'Couvercle'], ['bouteille', 'Bouteille'], ['conserve', 'Conserve']]),
        F.text('nom', 'Produit', { ph: 'Confiture de mirabelles' }), F.text('sous', 'Précision', { ph: 'du jardin, peu sucrée' }),
        F.text('date', 'Année ou date', { ph: 'Été 2026' }), F.text('signature', 'Signature', { ph: 'Maison Durand' })
      ] },
      { t: 'Décor', fields: [
        F.sel('motif', 'Motif', MOTIFS), F.color('accent', 'Couleur', { d: '#C2410C' }),
        F.sel('police', 'Écriture', [['O Dancing', 'Manuscrite'], ['O Vibes', 'Calligraphie'], ['O Lobster', 'Rétro'], ['O Serif', 'Classique'], ['O Hand', 'Feutre']]),
        F.seg('forme', 'Forme', [['arrondi', 'Arrondie'], ['ovale', 'Ovale'], ['droit', 'Droite']], { if: v => v.usage !== 'couvercle' }),
        F.seg('taille', 'Taille', [['s', 'Petite'], ['m', 'Normale'], ['l', 'Grande']])
      ] },
      { t: 'Découpe', fields: [O.cutField()] }
    ],
    render: v => {
      const k = { s: .8, m: 1, l: 1.25 }[v.taille];
      let [w, h] = { pot: [70, 45], couvercle: [55, 55], bouteille: [80, 100], conserve: [120, 60] }[v.usage];
      w *= k; h *= k;
      const round = v.usage === 'couvercle' ? '50%' : v.forme === 'ovale' ? '50%' : v.forme === 'arrondi' ? '6mm' : '0';
      const one = `<div class="klabel" style="width:${w}mm;height:${h}mm;border-radius:${round};border-color:${v.accent}">${v.motif === 'aucun' ? '' : motif(v.motif, v.accent, w, h)}
        <div class="core" style="border-color:${v.accent};border-radius:${round};width:${w * (round === '50%' ? .74 : .8)}mm;height:${h * (round === '50%' ? .74 : .72)}mm">
        <div class="nm" style="font-family:'${v.police}';color:${v.accent};font-size:${Math.min(22, w * .26) * (v.police === 'O Serif' || v.police === 'O Lobster' ? .8 : 1)}pt">${E(v.nom || 'Confiture maison')}</div>
        ${v.sous ? `<div class="su">${E(v.sous)}</div>` : ''}${v.date ? `<div class="dt">${E(v.date)}</div>` : ''}${v.signature ? `<div class="sg">${E(v.signature)}</div>` : ''}</div></div>`;
      const box = { pays: v.pays, w, h, gap: 4 };
      return O.grid(Object.assign({ items: Array(O.gridCount(box)).fill(one), traits: v.traits }, box));
    },
    docTitle: v => 'Etiquettes ' + (v.nom || ''),
    ex: () => ({ nom: 'Mirabelles', sous: 'confiture du jardin', date: 'Été 2026', signature: 'Chez les Durand' }),
    legal: () => ({ points: ['Pour des produits vendus, l’étiquetage est réglementé (dénomination, ingrédients, allergènes, quantité, date, responsable). Ces étiquettes sont pensées pour un usage personnel.'], src: [] })
  });

  T({
    id: 'etiquettes-bagage', cat: 'etiquettes', icon: '🧳', title: 'Étiquettes de bagage', desc: 'En français ou en anglais, à plier et glisser dans un porte-étiquette.',
    form: () => [
      { t: 'Voyageur', fields: [F.seg('langue', 'Langue', [['fr', 'Français'], ['en', 'English'], ['2', 'Les deux']]), F.text('nom', 'Nom'), F.text('adr', 'Adresse'), F.tel('tel', 'Téléphone'), F.email('email', 'E-mail'), F.text('dest', 'Séjour à destination (facultatif)'), F.color('accent', 'Couleur', { d: '#E8476F' })] },
      { t: 'Découpe', fields: [O.cutField()] }
    ],
    render: v => {
      const L = k => ({ t: ['Si vous trouvez ce bagage', 'If found, please contact'], n: ['Nom', 'Name'], a: ['Adresse', 'Address'], p: ['Téléphone', 'Phone'], d: ['Séjour', 'Staying at'] })[k];
      const l = k => v.langue === 'fr' ? L(k)[0] : v.langue === 'en' ? L(k)[1] : L(k)[0] + ' / ' + L(k)[1];
      const one = `<div class="bag" style="border-color:${v.accent}"><div class="bh" style="background:${v.accent}">${l('t')}</div><div class="bb">${[['n', v.nom], ['a', v.adr], ['p', [v.tel, v.email].filter(Boolean).join(' · ')], ['d', v.dest]].map(([k, x]) => k === 'd' && !x ? '' : `<div class="f"><span>${l(k)}</span><b>${O.val(x, 28)}</b></div>`).join('')}</div></div>`;
      const box = { pays: v.pays, w: 92, h: 62, gap: 4 };
      return O.grid(Object.assign({ items: Array(O.gridCount(box)).fill(one), traits: v.traits }, box));
    },
    docTitle: () => 'Etiquettes bagage',
    ex: () => ({ nom: 'Camille Durand', adr: '21 rue des Lilas, 44000 Nantes', tel: '+33 6 00 00 00 00', email: 'camille@example.org' })
  });

  T({
    id: 'etiquettes-scolaires', cat: 'etiquettes', icon: '✏️', title: 'Étiquettes scolaires', desc: 'Cahiers, livres et fournitures : toute la rentrée en une planche.',
    form: () => [
      { t: 'L’élève', fields: [F.text('nom', 'Prénom et nom'), F.text('classe', 'Classe'), F.seg('usage', 'Pour', [['cahier', 'Cahiers'], ['fourniture', 'Fournitures'], ['stylo', 'Stylos']]), F.area('matieres', 'Matières (une par ligne)', { rows: 6, d: 'Français\nMathématiques\nHistoire\nGéographie\nSciences\nAnglais\nPoésie\nLecture', if: v => v.usage === 'cahier' })] },
      { t: 'Style', fields: [F.seg('theme', 'Couleurs', [['arc', 'Arc-en-ciel'], ['une', 'Une couleur']]), F.color('accent', 'Couleur', { d: '#4B36E3', if: v => v.theme === 'une' }), F.seg('police', 'Écriture', [['O Hand', 'Feutre'], ['O Quicksand', 'Ronde'], ['O Sans', 'Simple']])] },
      { t: 'Découpe', fields: [O.cutField()] }
    ],
    render: v => {
      const cols = ['#4B36E3', '#E8476F', '#0E9F6E', '#D97706', '#0284C7', '#9333EA', '#C2410C', '#0F8B8D'];
      const mats = String(v.matieres || '').split('\n').filter(x => x.trim());
      const conf = { cahier: [90, 35, Math.max(14, mats.length)], fourniture: [60, 22, 33], stylo: [45, 10, 100] }[v.usage];
      const [w, h, n] = conf;
      const box = { pays: v.pays, w, h, gap: 3 }, max = O.gridCount(box);
      const items = Array.from({ length: Math.min(n, max) }, (_, i) => {
        const c = v.theme === 'une' ? v.accent : cols[i % cols.length];
        const m = v.usage === 'cahier' ? mats[i % Math.max(1, mats.length)] || '' : '';
        return `<div class="school ${v.usage}" style="width:${w}mm;height:${h}mm;border-color:${c};font-family:'${v.police}'"><div class="tab" style="background:${c}"></div><div class="sc" data-ajuste><div>${m ? `<div class="m" style="color:${c}">${E(m)}</div>` : ''}<div class="n">${E(v.nom || 'Prénom Nom')}</div>${v.classe && v.usage !== 'stylo' ? `<div class="cl">${E(v.classe)}</div>` : ''}</div></div></div>`;
      });
      return O.grid(Object.assign({ items, traits: v.traits }, box));
    },
    docTitle: v => 'Etiquettes ' + (v.nom || ''),
    ex: () => ({ nom: 'Noa Lefèvre', classe: 'CE2 — Mme Girard' })
  });
})(window);
