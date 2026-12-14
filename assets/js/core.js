/* Outilys — socle : registre des outils, stockage local, formulaires, aperçu, exports. */
(function (g) {
  'use strict';
  const O = g.O = { tools: [], map: {} };

  O.CATS = [
    { id: 'commerce', name: 'Devis & factures', lead: 'Vendre et encaisser proprement', color: '#4B36E3' },
    { id: 'cartes', name: 'Cartes', lead: 'Visite, rendez-vous, adresses à remettre', color: '#E8476F' },
    { id: 'travail', name: 'Travail', lead: 'Embauche, départ, candidature', color: '#D97706' },
    { id: 'juridique', name: 'Démarches entre particuliers', lead: 'Contrat de vente, dette, procuration, reçu, attestations', color: '#B4236C' },
    { id: 'logement', name: 'Logement', lead: 'Location, vente et attestations', color: '#0E9F6E' },
    { id: 'courriers', name: 'Courriers & affiches', lead: 'Résiliations, pétitions, menus, annonces', color: '#0284C7' },
    { id: 'calculs', name: 'Calculs', lead: 'TVA, salaire, pourcentages', color: '#0F8B8D' },
    { id: 'etiquettes', name: 'Étiquettes', lead: 'Bocaux, bouteilles, bagages, cahiers', color: '#9333EA' },
    { id: 'ecole', name: 'École & organisation', lead: 'Calendriers, plannings, exercices', color: '#C2410C' }
  ];

  O.tool = t => { O.tools.push(t); O.map[t.id] = t; return t; };

  /* ---------- Utilitaires ---------- */
  const esc = O.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  O.nl = s => esc(s).replace(/\n/g, '<br>');
  O.val = (s, n) => (s == null || String(s).trim() === '') ? '<span class="vide">' + '.'.repeat(n || 24) + '</span>' : O.nl(s);
  O.num = x => { const n = parseFloat(String(x == null ? '' : x).replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
  const spaces = s => s.replace(/[  ]/g, ' ');
  O.fmt = (n, d) => spaces(new Intl.NumberFormat('fr-FR', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d }).format(n || 0));
  O.money = (n, c) => {
    const k = O.PAYS[c || O.country()];
    return spaces(new Intl.NumberFormat(k.locale, { style: 'currency', currency: k.devise }).format(n || 0));
  };
  O.round = n => Math.round((n + Number.EPSILON) * 100) / 100;
  O.today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  O.addDays = (iso, n) => { const d = new Date((iso || O.today()) + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  O.date = (iso, long) => {
    if (!iso) return '';
    const d = new Date(iso + 'T12:00:00');
    return isNaN(d) ? iso : d.toLocaleDateString('fr-FR', long === false ? { day: '2-digit', month: '2-digit', year: 'numeric' } : { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, '1er ');
  };
  O.dv = (iso, n) => iso ? esc(O.date(iso)) : '<span class="vide">' + '.'.repeat(n || 20) + '</span>';

  /* Nombre en toutes lettres (septante et nonante en Belgique et en Suisse). */
  O.words = (n, c) => {
    const u = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
    const reg = c === 'be' || c === 'ch';
    const tens = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', reg ? 'septante' : 'soixante', 'quatre-vingt', reg ? 'nonante' : 'quatre-vingt'];
    const two = (x, fin) => {
      if (x < 20) return u[x];
      const t = Math.floor(x / 10); let r = x % 10;
      if (!reg && (t === 7 || t === 9)) r += 10;
      if (r === 0) return tens[t] + (t === 8 && fin ? 's' : '');
      if ((r === 1 || r === 11) && t !== 8 && !(t === 9 && !reg)) return tens[t] + ' et ' + u[r];
      return tens[t] + '-' + u[r];
    };
    const three = (x, fin) => {
      const h = Math.floor(x / 100), r = x % 100; let s = '';
      if (h) s = (h > 1 ? u[h] + ' ' : '') + 'cent' + (h > 1 && !r && fin ? 's' : '');
      if (r) s += (s ? ' ' : '') + two(r, fin);
      return s;
    };
    const int = x => {
      if (!x) return 'zéro';
      const out = [];
      const M = Math.floor(x / 1e9), m = Math.floor(x / 1e6) % 1000, k = Math.floor(x / 1000) % 1000, r = x % 1000;
      if (M) out.push(three(M, true) + ' milliard' + (M > 1 ? 's' : ''));
      if (m) out.push(three(m, true) + ' million' + (m > 1 ? 's' : ''));
      if (k) out.push(k === 1 ? 'mille' : three(k, false) + ' mille');
      if (r) out.push(three(r, true));
      return out.join(' ');
    };
    const cur = (c === 'ch') ? ['franc', 'centime'] : (c === 'qc') ? ['dollar', 'cent'] : ['euro', 'centime'];
    const total = Math.round(Math.abs(n) * 100), e = Math.floor(total / 100), ct = total % 100;
    const de = e >= 1e6 && e % 1e6 === 0 ? (cur[0] === 'euro' ? 'd’' : 'de ') : '';
    let s = int(e) + ' ' + de + cur[0] + (e > 1 ? 's' : '');
    if (ct) s += ' et ' + int(ct) + ' ' + cur[1] + (ct > 1 ? 's' : '');
    return s;
  };

  /* ---------- Stockage (dans ce navigateur uniquement) ---------- */
  const NS = 'outilys:';
  const mem = {};
  const S = O.store = {
    get(k, d) { try { const v = localStorage.getItem(NS + k); return v == null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } },
    set(k, v) {
      try { localStorage.setItem(NS + k, JSON.stringify(v)); delete mem[k]; return true; }
      catch (e) { mem[k] = v; O.toast && O.toast('Stockage du navigateur plein ou bloqué : pensez à exporter vos données.'); return false; }
    },
    del(k) { delete mem[k]; try { localStorage.removeItem(NS + k); } catch (e) { } },
    keys() { try { return Object.keys(localStorage).filter(k => k.startsWith(NS)).map(k => k.slice(NS.length)); } catch (e) { return Object.keys(mem); } }
  };
  O.country = () => { const c = S.get('pays', 'fr'); return O.PAYS[c] ? c : 'fr'; };

  /* Champs partagés entre tous les outils : « me_ » = mon entreprise, « moi_ » = moi. */
  const isShared = k => /^(me_|moi_)/.test(k);

  /* ---------- Fabrique de champs ---------- */
  const F = O.F = {};
  const mk = (t) => (k, l, x) => Object.assign({ k, l, t }, x || {});
  ['text', 'area', 'num', 'date', 'email', 'tel', 'color', 'image', 'check', 'time', 'month'].forEach(t => F[t] = mk(t));
  F.sel = (k, l, o, x) => Object.assign({ k, l, t: 'sel', o }, x || {});
  F.seg = (k, l, o, x) => Object.assign({ k, l, t: 'seg', o }, x || {});
  F.gal = (k, l, o, x) => Object.assign({ k, l, t: 'gal', o }, x || {});
  F.list = (k, l, cols, x) => Object.assign({ k, l, t: 'list', cols }, x || {});
  const NOTES = [];
  F.note = (html, x) => Object.assign({ t: 'note', html }, x || {});
  /* Lignes mises en forme une à une : police, taille, gras, italique, couleur, alignement, icône. */
  F.lines = (k, l, x) => Object.assign({ k, l, t: 'lines' }, x || {});
  /* Déplacer et redimensionner un élément posé sur la page. */
  F.pad = (l, x, y, size, x_) => Object.assign({ l, t: 'pad', px: x, py: y, ps: size }, x_ || {});

  const ALIGN = { l: ['Aligner à gauche', 'M4 6h16M4 12h10M4 18h13'], c: ['Centrer', 'M4 6h16M7 12h10M5.500 18h13'], r: ['Aligner à droite', 'M4 6h16M10 12h10M7 18h13'] };
  const alignBtn = (attr, k, on) => `<button type="button" ${attr}="${k}" title="${ALIGN[k][0]}" aria-label="${ALIGN[k][0]}"${on ? ' aria-pressed="true"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ALIGN[k][1]}"/></svg></button>`;

  /* ---------- Planches à découper ----------
     Cases alignées sur une grille, avec des traits qui traversent toute la feuille : un coup de ciseaux par trait. */
  O.cutField = () => F.seg('traits', 'Traits de découpe', [['entiers', 'Lignes entières'], ['reperes', 'Repères aux bords'], ['non', 'Aucun']], { h: 'Lignes entières : pour découper aux ciseaux. Repères : pour un massicot.' });
  O.grid = ({ pays, w, h, items, gap = 0, mx = 7, my = 7, traits = 'entiers', cls = 'doc' }) => {
    const S_ = O.sheet(pays);
    const cols = Math.max(1, Math.floor((S_.w - 2 * mx + gap) / (w + gap))), rows = Math.max(1, Math.floor((S_.h - 2 * my + gap) / (h + gap)));
    const page = list => {
      const nc = cols, nr = Math.ceil(list.length / cols);
      const ox = (S_.w - nc * w - (nc - 1) * gap) / 2, oy = (S_.h - rows * h - (rows - 1) * gap) / 2;
      const cells = list.map((html, i) => `<div class="cell" style="left:${ox + (i % nc) * (w + gap)}mm;top:${oy + Math.floor(i / nc) * (h + gap)}mm;width:${w}mm;height:${h}mm">${html}</div>`).join('');
      let marks = '';
      // Le trait passe au milieu de l'espace qui sépare deux cases.
      const xs = Array.from({ length: nc + 1 }, (_, i) => ox + i * (w + gap) - gap / 2), ys = Array.from({ length: nr + 1 }, (_, j) => oy + j * (h + gap) - gap / 2);
      const line = (dir, style) => `<i class="cut ${dir}" style="${style}"></i>`;
      if (traits === 'entiers') marks = xs.map(x => line('v', `left:${x - .1}mm`)).join('') + ys.map(y => line('h', `top:${y - .1}mm`)).join('');
      else if (traits === 'reperes') {
        const top = ys[0], bottom = ys[ys.length - 1], left = xs[0], right = xs[xs.length - 1];
        marks = xs.map(x => line('v solid', `left:${x - .1}mm;top:${top - 5}mm;height:4mm`) + line('v solid', `left:${x - .1}mm;top:${bottom + 1}mm;height:4mm`)).join('')
          + ys.map(y => line('h solid', `top:${y - .1}mm;left:${left - 5}mm;width:4mm`) + line('h solid', `top:${y - .1}mm;left:${right + 1}mm;width:4mm`)).join('');
      }
      return cells + marks;
    };
    const pages = [], n = cols * rows;
    for (let i = 0; i < items.length; i += n) pages.push(page(items.slice(i, i + n)));
    return { exact: true, paper: { w: S_.w, h: S_.h, m: 0 }, cls, pages: pages.length ? pages : [''] };
  };
  O.gridCount = ({ pays, w, h, gap = 0, mx = 7, my = 7 }) => { const S_ = O.sheet(pays); return Math.max(1, Math.floor((S_.w - 2 * mx + gap) / (w + gap))) * Math.max(1, Math.floor((S_.h - 2 * my + gap) / (h + gap))); };

  const opts = f => (typeof f.o === 'function' ? f.o() : f.o).map(o => Array.isArray(o) ? o : [o, o]);

  /* ---------- Reprise du carnet (voir carnet.js) ---------- */
  /* Repère les blocs « personne » d'une section : un champ …nom accompagné d'une adresse, d'un téléphone ou d'un e-mail. */
  function groupes(fields) {
    const keys = fields.map(f => f.k).filter(Boolean);
    return keys.map(k => (k.match(/^((?:[a-z]+_)?)nom$/) || [])[1]).filter(p => p !== undefined && ['adr', 'cpville', 'tel', 'email'].some(s => keys.includes(p + s)))
      .map(p => ({ p, keys: O.carnet.CONTACT.map(s => p + s).filter(k => keys.includes(k)) }));
  }
  /* La rangée au-dessus d'une personne : mes identités en un clic, sinon la recherche dans le carnet. */
  const titreChoix = p => p === 'cli_' ? 'Choisir un client' : p === 'me_' ? 'Choisir mon entreprise' : p === 'moi_' ? 'Choisir mes coordonnées' : 'Choisir dans mon carnet';
  const prefChoix = p => p === 'cli_' ? 'clients' : p === 'me_' ? 'entreprise' : p === 'moi_' ? 'moi' : 'contacts';
  function carnetRow(p, i) {
    const sec = i === undefined ? '' : ` data-sec="${i}"`;
    const wanted = p === 'me_' ? ['pro'] : p === 'moi_' ? ['part'] : p === 'cli_' || p === null ? [] : ['part', 'pro'];
    const quick = wanted.map(k => O.carnet.profile(k)).filter(Boolean)
      .map(e => `<button type="button" class="btn sm" data-carnetquick="${esc(e.uid)}" data-p="${p}"${sec}>${O.carnet.tag(e)}</button>`).join('');
    const label = p === 'cli_' ? 'Choisir un client' : p === null ? 'Ajouter depuis mon carnet' : 'Chercher';
    return `<div class="fld full carnet">${quick}<button type="button" class="btn sm pickb" data-carnetpick="${p === null ? '' : p}"${p === null ? ' data-tool' : sec}>${label}</button>${p === null ? '' : `<button type="button" class="btn sm ghost" data-carnetsave="${p}" title="Garder ces coordonnées dans mon carnet">${/^(me|moi)_$/.test(p) ? 'Enregistrer mon profil' : 'Ajouter au carnet'}</button>`}</div>`;
  }
  function sectionHTML(t, s, i, v) {
    const groups = groupes(s.fields), seen = [];
    let html = t.carnet && !i ? carnetRow(null) : '';
    s.fields.forEach(f => {
      const g = f.k && groups.find(x => x.keys.includes(f.k));
      if (g && !seen.includes(g)) { seen.push(g); html += carnetRow(g.p, i); }
      let h = fieldHTML(f, v);
      /* Le champ du nom propose les contacts du carnet pendant la saisie. */
      if (g && f.k === g.p + 'nom' && !/^(me|moi)_$/.test(g.p) && O.carnet.contacts().length) h = h.replace(`data-k="${f.k}"`, `data-k="${f.k}" list="dl_carnet" autocomplete="off" data-p="${g.p}" data-sec="${i}"`);
      html += h;
    });
    return html;
  }

  /* ---------- État d'un outil ---------- */
  function sections(t, v) { const s = t.form(v, v.pays); return s.filter(x => x && (!x.if || x.if(v))); }

  /* ---------- Contrôle des valeurs reprises (brouillon, document gardé, sauvegarde restaurée) ----------
     Une sauvegarde peut venir d'ailleurs : chaque valeur est vérifiée selon le champ qui l'accueille,
     pour qu'aucune ne puisse injecter du code dans la page. */
  const BAD_KEY = /^(__proto__|constructor|prototype)$/;
  const COLOR = /^#[0-9a-f]{6}$/i;
  O.safeImg = s => typeof s === 'string' && s.length < 8e6 && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(s) ? s : '';
  O.safeColor = (s, d) => typeof s === 'string' && COLOR.test(s) ? s : d;
  O.copy = o => { const c = {}; if (o && typeof o === 'object' && !Array.isArray(o)) Object.keys(o).forEach(k => { if (!BAD_KEY.test(k)) c[k] = o[k]; }); return c; };
  const token = s => typeof s === 'string' && /[<>"`]/.test(s) ? undefined : s;
  const FORMATS = { date: /^\d{4}-\d{2}-\d{2}$/, time: /^\d{2}:\d{2}$/, month: /^\d{4}-\d{2}$/ };
  const allFields = (t, v) => {
    const out = [];
    const walk = fs => (fs || []).forEach(f => { if (f && f.k) out.push(f); });
    try { (t.form(v, v.pays) || []).forEach(s => s && walk(s.fields)); } catch (e) { }
    return out;
  };
  function cleanValue(f, x, v) {
    if (x === undefined || x === null) return undefined;
    switch (f.t) {
      case 'check': return !!x;
      case 'color': return O.safeColor(x);
      case 'image': return O.safeImg(x);
      case 'date': case 'time': case 'month': return typeof x === 'string' && (x === '' || FORMATS[f.t].test(x)) ? x : '';
      case 'sel': case 'seg': case 'gal': {
        if (typeof x !== 'string' && typeof x !== 'number') return undefined;
        let list; try { list = (typeof f.o === 'function' ? f.o(v) : f.o).map(o => String(Array.isArray(o) ? o[0] : o)); } catch (e) { return undefined; }
        return list.includes(String(x)) ? x : f.autre && typeof x === 'string' ? x : undefined;
      }
      case 'list': return Array.isArray(x) ? x.filter(r => r && typeof r === 'object').map(r => {
        const row = O.copy(r), c = {}, cols = {};
        f.cols.forEach(col => { if (!col.k) return; cols[col.k] = true; if (row[col.k] !== undefined) { const y = cleanValue(col, row[col.k], v); if (y !== undefined) c[col.k] = y; } });
        /* Les colonnes d'un autre document (le prix sur un bon de livraison) suivent la ligne lors d'une conversion. */
        Object.keys(row).forEach(k => { const y = row[k]; if (!cols[k] && (typeof y === 'number' || typeof y === 'boolean' || token(y) !== undefined && typeof y === 'string')) c[k] = y; });
        return c;
      }) : undefined;
      case 'lines': return Array.isArray(x) ? x.filter(r => r && typeof r === 'object').map(r => {
        const l = { t: typeof r.t === 'string' || typeof r.t === 'number' ? String(r.t) : '' };
        if ((f.fonts || []).some(o => o[0] === r.f)) l.f = r.f;
        if (isFinite(+r.s) && r.s !== '' && r.s !== null) l.s = Math.min(40, Math.max(4, +r.s));
        if (r.b) l.b = true; if (r.i) l.i = true;
        if (COLOR.test(r.c || '')) l.c = r.c;
        if (['l', 'c', 'r'].includes(r.al)) l.al = r.al;
        if ((f.icons || []).some(o => o[0] === r.ic)) l.ic = r.ic;
        return l;
      }) : undefined;
      default: return typeof x === 'string' || typeof x === 'number' ? x : undefined;
    }
  }
  O.clean = (t, saved) => {
    const v = O.copy(saved);
    if (!O.PAYS[v.pays]) delete v.pays;
    const fields = allFields(t, Object.assign({ pays: v.pays || O.country() }, v)), known = {};
    fields.forEach(f => { known[f.k] = true; });
    fields.forEach(f => {
      if (!(f.k in v)) return;
      const y = cleanValue(f, v[f.k], v);
      if (y === undefined) delete v[f.k]; else v[f.k] = y;
    });
    /* Réglages posés hors des champs : positions, style, liens entre documents. */
    fields.filter(f => f.t === 'pad').forEach(f => [f.px, f.py, f.ps].forEach(([k]) => { known[k] = true; if (k in v && !isFinite(parseFloat(v[k]))) delete v[k]; else if (k in v) v[k] = parseFloat(v[k]); }));
    if ('tpl' in v && !O.STYLES.some(s => s[0] === v.tpl)) delete v.tpl;
    if ('acc' in v && !COLOR.test(v.acc)) delete v.acc;
    Object.keys(v).forEach(k => {
      if (known[k] || k === 'pays' || k === 'tpl' || k === 'acc') return;
      const x = v[k];
      if (typeof x === 'string') { if (token(x) === undefined) delete v[k]; }
      else if (x !== null && typeof x === 'object') { try { v[k] = JSON.parse(JSON.stringify(x), (kk, y) => BAD_KEY.test(kk) ? undefined : typeof y === 'string' ? token(y) : y); } catch (e) { delete v[k]; } }
      else if (typeof x !== 'number' && typeof x !== 'boolean') delete v[k];
    });
    return v;
  };

  function initial(t, saved) {
    const v = O.clean(t, saved || {});
    v.pays = v.pays || O.country();
    if (t.countries && !t.countries.includes(v.pays)) v.pays = t.countries[0];
    const profile = S.get('profil', {});
    /* Un document gardé que l'on rouvre garde ses propres coordonnées, même si le profil a changé depuis. */
    const own = !!v._id;
    for (let pass = 0; pass < 2; pass++) {
      sections(t, v).forEach(s => s.fields.forEach(f => {
        if (!f.k) return;
        if (isShared(f.k) && profile[f.k] !== undefined && !(own && v[f.k] !== undefined)) { v[f.k] = cleanValue(f, profile[f.k], v); if (v[f.k] === undefined) delete v[f.k]; else return; }
        if (v[f.k] !== undefined) return;
        let d = typeof f.d === 'function' ? f.d(v.pays, v) : f.d;
        if (d === undefined) d = f.t === 'list' ? (f.min ? Array.from({ length: f.min }, () => ({})) : []) : f.t === 'check' ? false : (f.t === 'sel' || f.t === 'seg' || f.t === 'gal') ? opts(f)[0][0] : f.t === 'color' ? '#4B36E3' : '';
        v[f.k] = d;
      }));
    }
    return v;
  }

  function fieldHTML(f, v, path) {
    if (f.if && !f.if(v)) return '';
    if (f.t === 'note') {
      if (typeof f.html !== 'function') return `<p class="hint full">${f.html}</p>`;
      /* Une note calculée (ex. contenu du QR code) se met à jour à chaque saisie. */
      if (NOTES.length > 300) NOTES.length = 0;
      return `<p class="hint full" data-vnote="${NOTES.push(f.html) - 1}">${f.html(v)}</p>`;
    }
    const val = v[f.k], id = 'f_' + (path || '') + f.k;
    const lab = `<label for="${id}">${esc(typeof f.l === 'function' ? f.l(v) : f.l)}</label>`;
    const hint = f.h ? `<small>${esc(f.h)}</small>` : '';
    const cls = 'fld' + (f.w ? ' w' + f.w : '') + (['area', 'list', 'image', 'seg', 'gal'].includes(f.t) ? ' full' : '');
    const ph = typeof f.ph === 'function' ? f.ph(v.pays) : f.ph;
    const a = `id="${id}" data-k="${f.k}"${ph ? ` placeholder="${esc(ph)}"` : ''}`;
    if (f.t === 'area') return `<div class="${cls}">${lab}<textarea ${a} rows="${f.rows || 3}">${esc(val)}</textarea>${hint}</div>`;
    if (f.t === 'sel') {
      /* f.autre : en plus de la liste, un choix « Autre » que l'on écrit soi-même. */
      const list = opts(f), libre = f.autre && !list.some(o => String(o[0]) === String(val));
      return `<div class="${cls}">${lab}<select ${a}>${list.map(o => `<option value="${esc(o[0])}"${String(o[0]) === String(val) ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}${f.autre ? `<option value="__autre"${libre ? ' selected' : ''}>Autre (à préciser)…</option>` : ''}</select>${libre ? `<input type="text" class="autre" id="${id}_autre" data-k="${f.k}" value="${esc(val)}" placeholder="${esc(typeof f.autre === 'string' ? f.autre : 'Précisez')}" aria-label="${esc(f.l)} : précisez">` : ''}${hint}</div>`;
    }
    if (f.t === 'seg') return `<div class="${cls}"><span class="lab">${esc(f.l)}</span><div class="seg" role="radiogroup" aria-label="${esc(f.l)}">${opts(f).map(o => `<button type="button" role="radio" aria-checked="${String(o[0]) === String(val)}" data-seg="${f.k}" data-v="${esc(o[0])}">${esc(o[1])}</button>`).join('')}</div>${hint}</div>`;
    if (f.t === 'gal') return `<div class="${cls}"><span class="lab">${esc(f.l)}</span><div class="gal" role="radiogroup" aria-label="${esc(f.l)}">${(typeof f.o === 'function' ? f.o(v) : f.o).map(o => `<button type="button" role="radio" aria-checked="${String(o[0]) === String(val)}" aria-pressed="${String(o[0]) === String(val)}" data-seg="${f.k}" data-v="${esc(o[0])}">${o[2] || `<i class="mini mini-${esc(o[0])}" style="--acc:${esc(v.accent || '#4B36E3')}"></i>`}${esc(o[1])}</button>`).join('')}</div>${hint}</div>`;
    if (f.t === 'check') return `<div class="fld full chk"><label><input type="checkbox" ${a}${val ? ' checked' : ''}><span>${esc(f.l)}</span></label>${hint}</div>`;
    if (f.t === 'image') return `<div class="${cls}"><span class="lab">${esc(f.l)}</span><div class="drop">${O.safeImg(val) ? `<img src="${O.safeImg(val)}" alt=""><button type="button" class="lnk" data-clear="${f.k}">Retirer</button>` : ''}<label class="btn sm">${val ? 'Changer' : 'Choisir une image'}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" data-img="${f.k}" hidden></label></div>${hint}</div>`;
    if (f.t === 'lines') {
      const rows = val || [], sel = (k, list, cur, label) => `<select data-k="${k}" aria-label="${label}">${list.map(o => `<option value="${esc(o[0])}"${String(o[0]) === String(cur || '') ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
      return `<div class="fld full lines" data-list="${f.k}"><div class="lnhead"><span class="lab">${esc(f.l)}</span><span class="lnbar">Tout ${['l', 'c', 'r'].map(a => alignBtn('data-all', a)).join('')}</span></div>${rows.map((r, i) =>
        `<div class="row ln" data-i="${i}"><input type="text" id="f_${f.k}${i}" data-k="t" value="${esc(r.t)}" placeholder="${esc((f.hints || [])[i] || 'Texte')}" aria-label="Texte de la ligne ${i + 1}">
        <div class="lnbar">
          ${sel('f', [['', 'Police de la carte']].concat(f.fonts), r.f, 'Police')}
          <span class="grp"><button type="button" data-step="s" data-d="-0.5" data-min="5" data-max="30" data-def="8" aria-label="Plus petit">A−</button><b>${String(r.s || 8).replace('.', ',')}</b><button type="button" data-step="s" data-d="0.5" data-min="5" data-max="30" data-def="8" aria-label="Plus grand">A+</button></span>
          <span class="grp"><button type="button" data-tog="b" aria-label="Gras" title="Gras" aria-pressed="${!!r.b}"><strong>G</strong></button><button type="button" data-tog="i" aria-label="Italique" title="Italique" aria-pressed="${!!r.i}"><em>I</em></button></span>
          <input type="color" data-k="c" value="${esc(r.c || f.ink(v))}" aria-label="Couleur du texte" title="Couleur du texte">
          <span class="grp">${['l', 'c', 'r'].map(a => alignBtn('data-al', a, (r.al || 'l') === a)).join('')}</span>
          ${sel('ic', f.icons, r.ic, 'Icône')}
          <span class="grp end"><button type="button" data-mv="-1" aria-label="Monter la ligne" title="Monter"${i ? '' : ' disabled'}>↑</button><button type="button" data-mv="1" aria-label="Descendre la ligne" title="Descendre"${i < rows.length - 1 ? '' : ' disabled'}>↓</button><button type="button" data-del="${f.k}" data-i="${i}" aria-label="Supprimer la ligne" title="Supprimer">×</button></span>
        </div></div>`).join('')}
        <button type="button" class="btn sm ghost" data-add="${f.k}">+ Ajouter une ligne</button></div>`;
    }
    if (f.t === 'pad') {
      const b = (k, d, min, max, def, label, txt) => `<button type="button" data-step="${k}" data-d="${d}" data-min="${min}" data-max="${max}" data-def="${def}" aria-label="${label}" title="${label}">${txt}</button>`;
      const [x, y, s] = [f.px, f.py, f.ps];
      return `<div class="fld full"><span class="lab">${esc(f.l)}</span><div class="lnbar"><span class="grp">${b(x[0], -3, 0, 100, x[1], 'Vers la gauche', '←')}${b(x[0], 3, 0, 100, x[1], 'Vers la droite', '→')}${b(y[0], -3, 0, 100, y[1], 'Vers le haut', '↑')}${b(y[0], 3, 0, 100, y[1], 'Vers le bas', '↓')}</span><span class="grp">${b(s[0], -2, 6, 60, s[1], 'Plus petit', '−')}${b(s[0], 2, 6, 60, s[1], 'Plus grand', '+')}</span></div><small>Vous pouvez aussi le faire glisser directement sur l’aperçu.</small></div>`;
    }
    if (f.t === 'list') {
      const rows = val || [];
      return `<div class="fld full list" data-list="${f.k}"><span class="lab">${esc(f.l)}</span>${rows.map((r, i) =>
        `<div class="row" data-i="${i}">${f.cols.map(c => fieldHTML(c, Object.assign({ pays: v.pays }, r), f.k + i + '_')).join('')}<button type="button" class="del" data-del="${f.k}" data-i="${i}" title="Supprimer la ligne" aria-label="Supprimer la ligne ${i + 1}">×</button></div>`).join('')}
        <button type="button" class="btn sm ghost" data-add="${f.k}">+ ${esc(f.add || 'Ajouter une ligne')}</button></div>`;
    }
    const type = { num: 'text', date: 'date', email: 'email', tel: 'tel', color: 'color', time: 'time', month: 'month' }[f.t] || 'text';
    return `<div class="${cls}">${lab}<input type="${type}" ${a} value="${esc(val)}"${f.t === 'num' ? ' inputmode="decimal"' : ''}>${hint}</div>`;
  }

  function resizeImage(file, max) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onerror = rej;
      r.onload = () => {
        const im = new Image();
        im.onerror = rej;
        im.onload = () => {
          const k = Math.min(1, (max || 900) / Math.max(im.width || max, im.height || max));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round((im.width || max) * k)); c.height = Math.max(1, Math.round((im.height || max) * k));
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          res(file.type === 'image/jpeg' ? c.toDataURL('image/jpeg', .88) : c.toDataURL('image/png'));
        };
        im.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }

  O.resizeImage = resizeImage;

  /* ---------- Mise en pages ---------- */
  const MM = 96 / 25.4;
  function newPage(holder, p, cls) {
    const el = document.createElement('div');
    el.className = 'page ' + (cls || '');
    el.style.width = p.w + 'mm'; el.style.height = p.h + 'mm';
    holder.appendChild(el);
    return el;
  }

  /* Typographie française : pas de « : ; ? ! » ni de guillemet seul en début de ligne. */
  function typo(el) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const s = n.nodeValue.replace(/ ([:;?!»€%])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
      if (s !== n.nodeValue) n.nodeValue = s;
    }
  }

  /* Format du papier : Lettre US au Canada, A4 ailleurs, ou choix de l’utilisateur. */
  const PAPIERS = { a4: { w: 210, h: 297, nom: 'A4', css: 'A4' }, letter: { w: 215.9, h: 279.4, nom: 'Lettre US', css: 'Letter' } };
  O.box = on => `<span class="cb${on ? ' on' : ''}">${on ? 'X' : ''}</span>`;
  O.sheet = c => { const p = S.get('papier', 'auto'); return PAPIERS[p] || PAPIERS[c === 'qc' ? 'letter' : 'a4']; };

  /* Styles de document, communs aux courriers et contrats. */
  O.look = (v, pref) => ({ tpl: [v.tpl, pref.tpl].find(x => O.STYLES.some(s => s[0] === x)) || 'epure', acc: O.safeColor(v.acc) || O.safeColor(pref.acc) || O.COULEURS[0] });
  O.STYLES = [['epure', 'Épuré'], ['classique', 'Classique'], ['moderne', 'Moderne'], ['bandeau', 'Bandeau'], ['elegant', 'Élégant'], ['compact', 'Compact']];
  O.COULEURS = ['#4B36E3', '#0B5FA5', '#0F766E', '#2F7D32', '#B45309', '#B4236C', '#A11D2D', '#1F2937'];
  const tint = hex => '#' + [1, 3, 5].map(i => Math.round(255 - (255 - parseInt(hex.slice(i, i + 2), 16)) * .1).toString(16).padStart(2, '0')).join('');

  /* Étiquette de taille fixe [data-ajuste] : son contenu (premier enfant) rapetisse jusqu'à tenir dedans. */
  function ajuster(holder) {
    const vu = new Map();
    holder.querySelectorAll('[data-ajuste]').forEach(box => {
      const c = box.firstElementChild; if (!c) return;
      const cle = box.style.cssText + '|' + box.className + '|' + c.innerHTML;
      if (vu.has(cle)) { if (vu.get(cle) < 1) c.style.zoom = vu.get(cle); return; }
      let k = 1;
      for (let i = 0; i < 14; i++) {
        const b = box.getBoundingClientRect(), r = c.getBoundingClientRect(), sx = box.offsetHeight ? b.height / box.offsetHeight : 1;
        const H = box.clientHeight * sx;
        if (r.height <= H + .5 || k <= .25) break;
        k = Math.max(.25, k * Math.max(.5, Math.min(.95, H / r.height)));
        c.style.zoom = k;
      }
      vu.set(cle, k);
    });
  }

  /* Contenu trop haut pour une page fixe : on le réduit juste ce qu’il faut. */
  function autofit(holder) {
    holder.querySelectorAll('[data-autofit]').forEach(el => {
      const parts = [el, ...el.querySelectorAll('[data-col]')];
      const over = () => Math.max(...parts.map(p => p.scrollHeight / Math.max(1, p.clientHeight)));
      let k = 1;
      for (let i = 0; i < 9 && over() > 1.005; i++) {
        k = Math.max(.55, k / Math.min(1.12, Math.sqrt(over()) + .02));
        el.style.width = el.style.height = (100 / k) + '%';
        el.style.flex = 'none'; // sinon « flex » ignore la hauteur agrandie, et la fin du texte est coupée
        el.style.transform = `scale(${k})`; el.style.transformOrigin = '0 0';
        el.dataset.scale = k;
      }
    });
  }

  /* Une page qui ne tient qu'en rapetissant trop (r.suite = échelle minimale lisible) continue sur les pages suivantes :
     chaque colonne [data-col] garde ce qui tient, le reste passe sur une page de suite au même décor, sans l'en-tête [data-tete]. */
  const poser = (el, k) => {
    el.style.width = el.style.height = (100 / k) + '%'; el.style.flex = 'none';
    el.style.transform = `scale(${k})`; el.style.transformOrigin = '0 0'; el.dataset.scale = k;
  };
  function suite(holder, p, r) {
    const minK = r.suite;
    const couper = (pg, n) => {
      const el = pg.querySelector('[data-autofit]'); if (!el || n > 8) return;
      const cols = [...el.querySelectorAll('[data-col]')]; if (!cols.length) return;
      const er = el.getBoundingClientRect(), k = +el.dataset.scale || 1, fond = el.firstElementChild;
      const basEl = er.bottom - (fond ? parseFloat(getComputedStyle(fond).paddingBottom) || 0 : 0) * k;
      const titre = x => /^H[1-6]$/.test(x.tagName) || x.classList.contains('keep');
      /* Ce qui dépasse de x passe dans une copie vide de x ; un gros bloc à cheval est coupé à l'intérieur. */
      const scinder = (x, limite, haut, racine) => {
        const kids = [...x.children].filter(z => !z.hasAttribute('data-tete'));
        let i = kids.findIndex(z => z.getBoundingClientRect().bottom > limite);
        if (i < 0) return null;
        const z = kids[i], zr = z.getBoundingClientRect(), shell = x.cloneNode(false);
        const seul = racine && kids.slice(0, i).every(titre);
        if ((z.children.length > 1 || (z.children.length === 1 && z.firstElementChild.children.length > 1)) && zr.top < limite - 12 && (zr.height > haut * .3 || seul)) {
          const inner = scinder(z, limite, haut, false);
          if (inner && inner.children.length) { shell.appendChild(inner); kids.slice(i + 1).forEach(y => shell.appendChild(y)); return shell; }
        }
        while (i > 0 && titre(kids[i - 1])) i--;
        if (racine && i === 0) return null;
        kids.slice(i).forEach(y => shell.appendChild(y));
        return shell;
      };
      const reste = cols.map(c => {
        const cr = c.getBoundingClientRect(), limite = Math.min(cr.bottom - (parseFloat(getComputedStyle(c).paddingBottom) || 0) * k, basEl) + 1;
        const sh = scinder(c, limite, limite - cr.top, true);
        return sh ? [...sh.children] : null;
      });
      if (!reste.some(x => x && x.length)) return;
      const pg2 = newPage(holder, p, r.cls); pg.after(pg2);
      pg2.style.padding = pg.style.padding;
      pg2.innerHTML = el.outerHTML;
      const el2 = pg2.querySelector('[data-autofit]');
      el2.removeAttribute('style'); poser(el2, k);
      el2.querySelectorAll('[data-tete]').forEach(x => x.remove());
      const cols2 = [...el2.querySelectorAll('[data-col]')];
      cols2.forEach((c, i) => { c.innerHTML = ''; (reste[i] || []).forEach(x => c.appendChild(x)); });
      pg2.classList.add('suite');
      couper(pg2, n + 1);
    };
    [...holder.children].forEach(pg => {
      const el = pg.querySelector('[data-autofit]');
      if (!el || (+el.dataset.scale || 1) >= minK - 1e-3) return;
      poser(el, minK);
      couper(pg, 1);
    });
  }

  /* result = {paper:{w,h,m}, cls, pages:[html]} ou {paper, cls, flow:[blocs], foot} */
  O.layout = (holder, r, sheet, style) => {
    holder.innerHTML = '';
    const p = Object.assign({ w: 210, h: 297, m: 16 }, r.paper);
    // Les documents au format A4 passent au format choisi (les cartes et formats sur mesure restent exacts).
    const a4 = !r.exact && ((p.w === 210 && p.h === 297) || (p.w === 297 && p.h === 210));
    let fit = null;
    const fluid = /\bposter\b/.test(r.cls || '') || (r.pages || []).some(h => h.includes('data-autofit'));
    if (sheet && sheet.w !== 210 && a4 && fluid) {
      const land = p.w > p.h;
      p.w = land ? sheet.h : sheet.w; p.h = land ? sheet.w : sheet.h;
    } else if (sheet && sheet.w !== 210 && a4) {
      const land = p.w > p.h, W = land ? sheet.h : sheet.w, H = land ? sheet.w : sheet.h;
      const k = Math.min(W / p.w, H / p.h);
      fit = { k, x: (W - p.w * k) / 2, y: (H - p.h * k) / 2, w: p.w, h: p.h };
      p.w = W; p.h = H;
    }
    if (r.pages) {
      r.pages.forEach(h => {
        const el = newPage(holder, p, r.cls);
        let into = el;
        if (fit) {
          into = document.createElement('div');
          into.className = 'fitbox'; into.dataset.scale = fit.k;
          into.style.cssText = `position:absolute;left:${fit.x}mm;top:${fit.y}mm;width:${fit.w}mm;height:${fit.h}mm;transform:scale(${fit.k});transform-origin:0 0`;
          el.appendChild(into);
          if (getComputedStyle(el).padding !== '0px') { into.style.padding = getComputedStyle(el).padding; el.style.padding = '0'; }
        }
        if (r.paper && r.paper.m) into.style.padding = r.paper.m + 'mm';
        into.innerHTML = h;
        /* Une affiche trop remplie rapetisse d'un bloc plutôt que de couper son texte. */
        const racine = into.firstElementChild;
        if (/\bposter\b/.test(r.cls || '') && racine && !racine.hasAttribute('data-autofit') && !racine.querySelector('[data-autofit]')) racine.setAttribute('data-autofit', '');
      });
      ajuster(holder); autofit(holder); if (r.suite) suite(holder, p, r); typo(holder); return p;
    }
    const styled = style && !/\binv\b/.test(r.cls || '');
    const cls = (r.cls || '') + (styled ? ' tpl tpl-' + style.tpl : '');
    const fill = () => paginate(holder, r, p, cls, styled && style, 1);
    let n = fill();
    /* Quelques lignes seules sur la dernière page : on resserre un peu pour les faire tenir sur la précédente. */
    if (n > 1 && lastFill(holder) < .35) {
      const ok = [.96, .93, .9, .87, .84, .81].some(k => paginate(holder, r, p, cls, styled && style, k) < n);
      if (!ok) fill();
    }
    /* Volet détachable (QR-facture suisse, 105 mm) : au bas de la dernière page s'il y a la place, sinon sur une page à lui. */
    if (r.volet) {
      let pg = holder.lastElementChild;
      const box = pg.getBoundingClientRect(), mm = p.h / (box.height || 1), body = pg.querySelector('.body') || pg;
      const bas = Math.max(0, ...[...body.children].map(e => (e.getBoundingClientRect().bottom - box.top) * mm));
      if (bas > p.h - 105 - (r.foot ? 12 : 4)) pg = newPage(holder, p, cls);
      const v = document.createElement('div'); v.className = 'volet'; v.innerHTML = r.volet;
      v.style.cssText = `position:absolute;left:${(p.w - 210) / 2}mm;bottom:0;width:210mm;height:105mm`;
      pg.appendChild(v);
    }
    n = holder.children.length;
    /* Calque de la première page (repères de pliage…), placé en coordonnées de la feuille, hors du texte. */
    if (r.calque && holder.firstElementChild) { const c = document.createElement('div'); c.className = 'calque'; c.innerHTML = r.calque; holder.firstElementChild.appendChild(c); }
    [...holder.children].forEach((pg, i) => {
      if (!r.foot && n < 2) return;
      const f = document.createElement('div'); f.className = 'foot' + (r.foot ? '' : ' seul');
      f.style.left = f.style.right = p.m + 'mm'; f.style.bottom = (pg.querySelector(':scope>.volet') ? 108 : r.foot ? p.m - 4 : 6) + 'mm';
      f.innerHTML = (r.foot ? `<div>${r.foot}</div>` : '') + (n > 1 ? `<div class="pn">Page ${i + 1} / ${n}</div>` : '');
      pg.appendChild(f);
    });
    return p;
  };

  const over = body => body.scrollHeight > body.clientHeight + 1;
  function lastFill(holder) {
    const body = holder.lastElementChild && holder.lastElementChild.querySelector(':scope>.body'), first = body && body.firstElementChild;
    return first ? (body.lastElementChild.offsetTop + body.lastElementChild.offsetHeight - first.offsetTop) / body.clientHeight : 1;
  }
  /* Réduit le contenu d'une page (k < 1) sans changer ses marges. */
  function shrink(body, k, hauteur) {
    body.style.width = (100 / k) + '%'; body.style.height = (hauteur / k) + 'mm';
    body.style.transform = `scale(${k})`; body.style.transformOrigin = '0 0';
    body.dataset.scale = k;
  }

  /* Coupe un long texte (ou un long tableau) à la fin de la page. Renvoie la suite, ou null si rien ne peut rester ici. */
  function split(w, body) {
    if (w.querySelector('.cols,.sign,.signature,.signbox,img,svg,.cell')) return null;
    const table = w.querySelector('table');
    if (table) {
      const rows = [...table.rows], head = rows[0] && rows[0].querySelector('th') ? rows[0] : null, moved = [];
      while (over(body) && table.rows.length > (head ? 2 : 1)) { const tr = table.rows[table.rows.length - 1]; moved.unshift(tr); tr.remove(); }
      if (!moved.length || over(body)) { moved.forEach(tr => (table.tBodies[0] || table).appendChild(tr)); return null; }
      const next = w.cloneNode(true), t2 = next.querySelector('table'), box = t2.tBodies[0] || t2;
      [...t2.rows].forEach(tr => { if (!head || tr.rowIndex) tr.remove(); });
      moved.forEach(tr => box.appendChild(tr));
      return next;
    }
    const src = w.cloneNode(true), cuts = [], walker = document.createTreeWalker(src, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeType === 1) { if (/^(BR|LI|P)$/.test(node.tagName)) cuts.push([node.parentNode, [...node.parentNode.childNodes].indexOf(node)]); }
      else for (const m of node.nodeValue.matchAll(/[ \n]+/g)) cuts.push([node, m.index]);
    }
    const range = document.createRange();
    const part = (from, to) => {
      const el = src.cloneNode(false);
      if (from) range.setStart(...from); else range.setStart(src, 0);
      if (to) range.setEnd(...to); else range.setEnd(src, src.childNodes.length);
      el.appendChild(range.cloneContents());
      return el;
    };
    let lo = 0, hi = cuts.length - 1, best = -1, probe = w;
    const put = el => { body.replaceChild(el, probe); probe = el; };
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      put(part(null, cuts[mid]));
      if (over(body)) hi = mid - 1; else { best = mid; lo = mid + 1; }
    }
    if (best >= 0) put(part(null, cuts[best]));
    /* Au moins deux lignes de chaque côté. */
    const rest = best >= 0 && part(cuts[best], null);
    if (!rest || probe.offsetHeight < 34 || rest.textContent.trim().length < 60) { put(w); return null; }
    probe.classList.add('coupe');
    return rest;
  }

  function paginate(holder, r, p, cls, style, k) {
    holder.innerHTML = '';
    let body, page, head = null, entete = null;
    const hauteur = p.h - 2 * p.m - (r.foot ? 12 : 0);
    const open = () => {
      page = newPage(holder, p, 'flow ' + cls);
      if (style) { page.style.setProperty('--acc', style.acc); page.style.setProperty('--tint', tint(style.acc)); }
      page.style.padding = p.m + 'mm';
      body = document.createElement('div'); body.className = 'body';
      body.style.height = hauteur + 'mm';
      page.appendChild(body);
      if (k < 1) shrink(body, k, hauteur);
    };
    const reopen = isHead => {
      open();
      if (head && !isHead) { const h = document.createElement('div'); h.className = 'blk'; h.innerHTML = head.h; body.appendChild(h); }
    };
    /* Pose un bloc ; s'il dépasse, le coupe ou le porte à la page suivante. */
    const place = (w, isHead, depth) => {
      body.appendChild(w);
      if (!over(body)) return;
      const signe = w.querySelector('.sign,.signature,.signbox,.totals');
      const alone = body.children.length === 1 || (head && body.children.length === 2 && !isHead);
      /* Un long texte commence sur la page en cours s'il y reste de la place. */
      const room = body.clientHeight - w.offsetTop + body.firstElementChild.offsetTop;
      if (!signe && depth < 40 && (alone || (room > body.clientHeight * .22 && w.offsetHeight > body.clientHeight * .25))) {
        const rest = split(w, body);
        if (rest) { reopen(isHead); return place(rest, isHead, depth + 1); }
      }
      if (alone) return shrink(body, Math.max(.5, k * body.clientHeight / body.scrollHeight), hauteur);
      /* Titres et lignes « à garder avec la suite » suivent le bloc ; une signature emmène le texte qui la précède. */
      const moved = [w];
      let prev = w.previousElementSibling, extra = signe ? 2 : 0;
      while (prev && prev !== body.firstElementChild && (prev.classList.contains('keep') || (extra > 0 && prev.offsetHeight < body.clientHeight * .25 && !prev.querySelector('.tr,.tend')))) {
        if (!prev.classList.contains('keep')) extra--;
        moved.unshift(prev); prev = prev.previousElementSibling;
      }
      /* Des totaux ne partent pas seuls : les deux dernières lignes du tableau les accompagnent. */
      const first = moved[0].previousElementSibling;
      let lignes = false;
      if (w.querySelector('.totals') && first && first.querySelector('.tend') && entete) {
        const rows = [first];
        let p2 = first.previousElementSibling;
        while (rows.length < 3 && p2 && p2.querySelector('.tr:not(.th)') && p2.previousElementSibling && !p2.previousElementSibling.querySelector('.th')) { rows.unshift(p2); p2 = p2.previousElementSibling; }
        if (rows.length > 1) { moved.unshift(...rows); lignes = true; }
      }
      moved.forEach(m => m.remove());
      reopen(isHead);
      if (lignes) { const h = document.createElement('div'); h.className = 'blk'; h.innerHTML = entete.h; body.appendChild(h); }
      moved.forEach(m => place(m, isHead, depth + 1));
    };
    open();
    r.flow.filter(Boolean).forEach(b => {
      const blk = typeof b === 'string' ? { h: b } : b;
      const w = document.createElement('div'); w.className = 'blk ' + (blk.cls || ''); w.innerHTML = blk.h; typo(w);
      if (blk.isHead) head = entete = blk;
      if (blk.endHead) head = null;
      if (blk.brk && body.children.length) open();
      place(w, blk.isHead, 0);
    });
    return holder.children.length;
  }

  /* ---------- Exports ---------- */
  O.download = (blob, name) => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  O.slug = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 60);
  /* Nom des fichiers téléchargés : le type de document, puis son numéro et le nom utile (client, personne, objet).
     Ex. « Facture-FAC-2026-001-Boulangerie-Delmas.pdf ». Sans accents ni signes, pour passer partout (e-mail, clé USB, Windows). */
  const TYPE_FICHIER = { 'cartes-adresses': 'Cartes adresses', 'contrat-travail': 'Contrat de travail', 'lettre-demission': 'Lettre de démission', 'mandat-vente': 'Mandat de vente',
    'recu-paiement': 'Reçu de paiement', 'contrat-vente': 'Contrat de vente', 'tables-multiplication': 'Tables de calcul', 'emploi-du-temps': 'Emploi du temps', 'feuille-reponses': 'QCM',
    'lettre-resiliation': 'Lettre de résiliation', 'affiche-immobiliere': 'Affiche', 'affiche-vente': 'Affiche', 'affiche-menu': 'Affiche', 'quittance-loyer': 'Quittance de loyer' };
  const morceaux = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\b(Monsieur|Madame|Mademoiselle|Mme|Mlle|Mr|M)\b\.?/g, ' ').split(/[^a-zA-Z0-9]+/).filter(Boolean);
  O.nomFichier = (t, titre) => {
    let mots = morceaux(titre || (t && t.title) || 'document');
    const type = t && TYPE_FICHIER[t.id] && morceaux(TYPE_FICHIER[t.id]);
    if (type) {
      const bas = w => w.toLowerCase().replace(/s$/, '');
      const base = mots.map(bas).join('-'), lib = type.map(bas).join('-');
      if (base.includes(lib)) { /* déjà nommé */ } else if (lib.includes(base)) mots = type;
      else { if (type.map(bas).includes(bas(mots[0]))) mots = mots.slice(1); mots = type.concat(mots); }
    }
    let nom = '';
    for (const m of mots) { if ((nom + '-' + m).length > 80) break; nom += (nom ? '-' : '') + m; }
    nom = nom || (t && t.id) || 'document';
    return nom[0].toUpperCase() + nom.slice(1);
  };

  O.print = (holder, p) => {
    let root = document.getElementById('print-root');
    if (!root) { root = document.createElement('div'); root.id = 'print-root'; document.body.appendChild(root); }
    root.innerHTML = holder.innerHTML;
    let st = document.getElementById('print-size');
    if (!st) { st = document.createElement('style'); st.id = 'print-size'; document.head.appendChild(st); }
    st.textContent = `@page{size:${p.w}mm ${p.h}mm;margin:0}`;
    setTimeout(() => window.print(), 80);
  };

  /* Export Word (.docx) : le document est simplifié (tableaux, paragraphes), puis converti par O.docx. */
  O.wordBlob = (holder, paper, titre) => {
    const tmp = holder.cloneNode(true);
    /* Le QR code de paiement devient une image (les autres dessins décoratifs sont retirés). */
    tmp.querySelectorAll('svg.qr').forEach(sv => {
      const im = document.createElement('img');
      im.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(new XMLSerializer().serializeToString(sv))));
      sv.replaceWith(im);
    });
    const table = (cls, width) => { const t = document.createElement('table'); t.className = cls; t.setAttribute('width', width || '100%'); return t; };
    tmp.querySelectorAll('.foot .pn, svg, .qcm-pn').forEach(e => e.remove());
    tmp.querySelectorAll('.calque, .volet').forEach(e => e.remove());
    /* Lettre : expéditeur et destinataire deviennent un tableau, que Word place comme sur la feuille. */
    tmp.querySelectorAll('.lt-tete,.lt-libre').forEach(box => {
      const exp = box.querySelector('.lt-exp'), dst = box.querySelector('.lt-dst,.lt-dst-libre');
      const t = table('lt'), droite = dst.matches('.lt-d,.lt-droite');
      const row = (a, b, alignB) => { const tr = t.insertRow(); const x = tr.insertCell(), y = tr.insertCell(); x.setAttribute('width', '52%'); x.setAttribute('valign', 'top'); y.setAttribute('valign', 'top'); x.innerHTML = a; y.innerHTML = b; if (alignB) y.setAttribute('align', alignB); };
      if (exp.classList.contains('lt-d')) row('', exp.innerHTML, 'right'); else row(exp.innerHTML, '');
      row('&nbsp;', '');
      if (droite) row('', dst.innerHTML); else row(dst.innerHTML, '');
      box.replaceWith(t);
    });
    tmp.querySelectorAll('.cb').forEach(e => e.replaceWith(e.classList.contains('on') ? '☒ ' : '☐ '));
    tmp.querySelectorAll('img').forEach(i => { i.setAttribute('width', '140'); i.removeAttribute('style'); });
    tmp.querySelectorAll('.signbox').forEach(e => { e.innerHTML = '<p>&nbsp;</p><p>&nbsp;</p><p>&nbsp;</p>'; });
    tmp.querySelectorAll('.pay .small').forEach(e => e.remove());
    /* Les totaux et les lignes d'articles deviennent de vrais tableaux. */
    tmp.querySelectorAll('.totals').forEach(box => {
      const t = table('tot');
      box.querySelectorAll('.tl').forEach(l => { const tr = t.insertRow(); if (/grand|strong/.test(l.className)) tr.className = 'strong'; [...l.children].forEach((c, i) => { const td = tr.insertCell(); td.innerHTML = c.innerHTML; if (i) td.setAttribute('align', 'right'); }); });
      box.replaceWith(t);
    });
    let lignes = null, entete = false;
    tmp.querySelectorAll('.blk').forEach(blk => {
      const row = blk.querySelector(':scope>.tr');
      if (!row) { if (!blk.querySelector('.tend')) return; lignes = null; entete = false; return; }
      const th = row.classList.contains('th');
      if (th && entete) return blk.remove();
      if (!lignes) { lignes = table('lines'); blk.before(lignes); }
      entete = entete || th;
      const tr = lignes.insertRow();
      [...row.children].forEach((c, i) => { const td = document.createElement(th ? 'th' : 'td'); td.innerHTML = c.innerHTML; if (i) td.setAttribute('align', 'right'); else td.setAttribute('width', '46%'); tr.appendChild(td); });
      blk.remove();
    });
    tmp.querySelectorAll('.cols').forEach(c => {
      const t = table('cols'), tr = t.insertRow();
      [...c.children].forEach(k => { const td = tr.insertCell(); td.setAttribute('valign', 'top'); td.setAttribute('width', Math.round(100 / c.children.length) + '%'); if (k.tagName === 'TABLE') td.appendChild(k.cloneNode(true)); else { td.innerHTML = k.innerHTML; td.className = k.className; } });
      c.replaceWith(t);
    });
    const feet = tmp.querySelectorAll('.foot');
    feet.forEach((f, i) => { if (i < feet.length - 1) f.remove(); });
    const body = [...tmp.querySelectorAll('.page')].map(pg => {
      const flux = pg.querySelector(':scope>.body');
      return flux ? [...flux.children].map(x => x.classList.contains('blk') ? x.innerHTML : x.outerHTML).join('\n') + [...pg.querySelectorAll(':scope>.foot')].map(f => '<div class="pied">' + f.innerHTML + '</div>').join('') : pg.innerHTML;
    }).join('<br style="page-break-before:always">');
    return O.docx(body, paper, titre);
  };

  O.toast = msg => {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(O.toast.h); O.toast.h = setTimeout(() => t.classList.remove('on'), 3200);
  };

  /* ---------- Historique, numéros et suites d'un document ---------- */
  O.history = () => S.get('docs', []);
  O.saveDoc = (t, v) => {
    const docs = O.history();
    const values = Object.assign({}, v);
    const title = (t.docTitle ? t.docTitle(v) : t.title) || t.title;
    const id = v._id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
    values._id = v._id = id;
    /* Le logo déjà dans mon profil n'est pas recopié dans chaque document (place du navigateur). */
    const profile = S.get('profil', {});
    if (values.me_logo && values.me_logo === profile.me_logo) delete values.me_logo;
    const entry = { id, tool: t.id, title, date: new Date().toISOString(), values, total: t.total ? t.total(v) : null, amount: t.amount ? t.amount(v) : null };
    const i = docs.findIndex(d => d.id === id);
    if (i >= 0) docs[i] = Object.assign({}, docs[i], entry); else docs.unshift(entry);
    if (docs.length > 1500) docs.length = 1500;
    S.set('docs', docs);
    if (t.num && v.numero && !v.proforma) S.set('num:' + t.id, v.numero);
  };
  /* Le numéro suivant : le plus grand déjà enregistré dans la même série, plus un. La série change avec l'année. */
  O.nextNumber = (id, prefix) => {
    const year = String(new Date().getFullYear()), parse = s => String(s || '').match(/^(.*?)(\d+)(\D*)$/);
    const used = O.history().filter(d => d.tool === id && !d.values.proforma).map(d => d.values.numero);
    const last = parse(S.get('num:' + id)) || parse(used[0]);
    if (!last) return prefix + '-' + year + '-001';
    let [, debut, n, fin] = last;
    const an = (debut.match(/(?:19|20)\d\d/) || [])[0];
    if (an && an !== year) { debut = debut.replace(an, year); n = '0'.repeat(n.length); }
    const max = used.map(parse).filter(m => m && m[1] === debut && m[3] === fin).reduce((a, m) => Math.max(a, +m[2]), +n);
    return debut + String(max + 1).padStart(n.length, '0') + fin;
  };

  /* Ce qu'un document peut devenir. */
  O.SUITES = {
    devis: [['facture', 'Convertir en facture', 'FAC'], ['facture-acompte', 'Facture d’acompte', 'ACO'], ['bon-commande', 'Bon de commande', 'CMD']],
    'bon-commande': [['bon-livraison', 'Bon de livraison', 'BL'], ['facture', 'Convertir en facture', 'FAC']],
    'bon-livraison': [['facture', 'Convertir en facture', 'FAC']],
    'facture-acompte': [['facture', 'Facture de solde', 'FAC'], ['facture-avoir', 'Créer un avoir', 'AV']],
    facture: [['facture-avoir', 'Créer un avoir', 'AV']]
  };
  /* Suivi : le premier état est celui d'un nouveau document. */
  O.ETATS = {
    devis: [['attente', 'En attente'], ['accepte', 'Accepté'], ['refuse', 'Refusé']],
    'bon-commande': [['encours', 'En cours'], ['livre', 'Livrée'], ['annule', 'Annulée']],
    'bon-livraison': [['encours', 'À livrer'], ['livre', 'Livré']],
    facture: [['apayer', 'À payer'], ['paye', 'Payée'], ['annule', 'Annulée']],
    'facture-acompte': [['apayer', 'À payer'], ['paye', 'Payée'], ['annule', 'Annulée']],
    'facture-avoir': [['encours', 'À rembourser ou déduire'], ['paye', 'Réglé']],
    'note-de-frais': [['encours', 'À rembourser'], ['paye', 'Remboursée']],
    'reconnaissance-dette': [['encours', 'En cours'], ['rembourse', 'Remboursée']]
  };
  /* Les courriers se suivent jusqu'à la réponse, les contrats jusqu'à la signature. */
  ['lettre-resiliation', 'mise-en-demeure', 'lettre-demission', 'lettre-motivation', 'demande-conges'].forEach(id => O.ETATS[id] = [['aenvoyer', 'À envoyer'], ['envoye', 'Envoyé'], ['repondu', 'Réponse reçue']]);
  ['contrat-travail', 'contrat-vente', 'mandat-vente', 'procuration', 'autorisation-parentale', 'etat-des-lieux'].forEach(id => O.ETATS[id] = [['asigner', 'À signer'], ['signe', 'Signé']]);
  O.status = d => { const e = O.ETATS[d.tool] || [[]]; return e.some(x => x[0] === d.status) ? d.status : e[0][0] || ''; };
  O.late = d => /^facture(-acompte)?$/.test(d.tool) && O.status(d) === 'apayer' && d.values.echeance && d.values.echeance < O.today();
  O.setStatus = (id, status) => { const docs = O.history(), d = docs.find(x => x.id === id); if (d) { d.status = status; d.statusDate = O.today(); d.tu = false; S.set('docs', docs); } };
  /* Ce qui mérite qu'on s'en occupe aujourd'hui, ou rien. */
  O.suivi = d => {
    const t = O.today(), v = d.values, depuis = x => Math.round((new Date(t) - new Date(x.slice(0, 10))) / 864e5);
    if (d.rappel && d.rappel <= t) return 'Rappel prévu le ' + O.date(d.rappel) + (d.note ? ' : ' + d.note : '');
    if (O.late(d)) return 'Paiement attendu depuis le ' + O.date(v.echeance);
    if (d.tu) return '';
    const s = O.status(d), n = d.statusDate ? depuis(d.statusDate) : 0;
    if (d.tool === 'devis' && s === 'attente' && depuis(v.date || d.date) >= 15) return 'Devis sans réponse depuis ' + depuis(v.date || d.date) + ' jours : relancer ?';
    if (d.tool === 'mise-en-demeure' && s === 'envoye' && n > (O.num(v.delai) || 8)) return 'Le délai accordé est écoulé';
    if (d.tool === 'lettre-resiliation' && s === 'envoye' && n >= 30) return 'Pas de réponse depuis ' + n + ' jours';
    if (d.tool === 'reconnaissance-dette' && s === 'encours' && v.mode === 'une' && v.echeance && v.echeance < t) return 'Remboursement attendu depuis le ' + O.date(v.echeance);
    return '';
  };
  /* Le document d'origine d'une suite de conversions. */
  const origin = (d, docs) => { for (let i = 0; i < 9 && d.values.from; i++) { const p = docs.find(x => x.id === d.values.from); if (!p) break; d = p; } return d; };

  O.go = id => location.href = (document.body.dataset.root || '') + id + '/' + (location.protocol === 'file:' ? 'index.html' : '');
  O.convert = (v, from, to) => {
    const prefix = (O.SUITES[from].find(x => x[0] === to) || [])[2] || 'DOC', docs = O.history();
    const copy = Object.assign({}, v, { from: v._id, origine: (v.numero || '') + (v.date ? ' du ' + O.date(v.date, false) : ''), numero: O.nextNumber(to, prefix), date: O.today(), echeance: O.addDays(O.today(), 30) });
    ['_id', 'proforma', 'duplicata', 'motif', 'acompte_verse', 'date_presta'].forEach(k => delete copy[k]);
    /* Vos coordonnées viennent de votre profil ; à défaut, de celles du document d'origine. */
    const profil = S.get('profil', {});
    Object.keys(copy).forEach(k => { if (isShared(k) && profil[k] !== undefined) delete copy[k]; });
    if (to === 'facture' || to === 'facture-acompte') delete copy.conditions;
    if (to === 'bon-livraison') copy.lignes = (v.lignes || []).map(l => Object.assign({}, l, { commande: l.qte }));
    const src = docs.find(d => d.id === v._id);
    /* Facture finale : les acomptes déjà facturés pour la même affaire sont déduits. */
    if (to === 'facture' && src) {
      const root = origin(src, docs).id;
      const paid = docs.filter(d => d.tool === 'facture-acompte' && O.status(d) !== 'annule' && origin(d, docs).id === root).reduce((a, d) => a + (d.amount || 0), 0);
      if (paid) copy.acompte_verse = String(Math.round(paid * 100) / 100).replace('.', ',');
    }
    if (src && src.tool === 'devis') O.setStatus(src.id, 'accepte');
    S.set('draft:' + to, copy);
    O.go(to);
  };

  /* Archive ZIP sans compression (les PDF le sont déjà). */
  const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  O.zip = files => {
    const enc = new TextEncoder(), parts = [], central = [];
    let offset = 0;
    files.forEach(([name, data]) => {
      const d = typeof data === 'string' ? enc.encode(data) : data, n = enc.encode(name);
      let c = 0xFFFFFFFF; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8); c = (c ^ 0xFFFFFFFF) >>> 0;
      const head = extra => {
        const b = new Uint8Array(extra ? 46 : 30), v = new DataView(b.buffer), o = extra ? 6 : 4;
        v.setUint32(0, extra ? 0x02014b50 : 0x04034b50, true); if (extra) v.setUint16(4, 20, true);
        v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint32(o + 6, 0x00210000 * 0, true); v.setUint16(o + 8, 0x0021, true);
        v.setUint32(o + 10, c, true); v.setUint32(o + 14, d.length, true); v.setUint32(o + 18, d.length, true); v.setUint16(o + 22, n.length, true);
        if (extra) v.setUint32(42, offset, true);
        return b;
      };
      parts.push(head(false), n, d);
      central.push(head(true), n);
      offset += 30 + n.length + d.length;
    });
    const size = central.reduce((a, b) => a + b.length, 0);
    const end = new Uint8Array(22), v = new DataView(end.buffer);
    v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, offset, true);
    return new Blob([...parts, ...central, end], { type: 'application/zip' });
  };

  /* Recompose un document hors écran. long : sans sauts de page (pour Word, qui fait sa propre mise en pages). */
  async function compose(t, v, long, use) {
    const pref = S.get('style', {}), look = O.look(v, pref);
    const holder = document.createElement('div'); holder.className = 'offscreen'; document.body.appendChild(holder);
    try {
      await document.fonts.ready;
      const sheet = O.sheet(v.pays);
      const paint = () => {
        const r = t.render(v, v.pays);
        return long && r.flow ? O.layout(holder, Object.assign({}, r, { exact: true, paper: Object.assign({ w: 210, h: 297 }, r.paper, { h: 4000 }) }), null, look) : O.layout(holder, r, sheet, look);
      };
      let paper = paint();
      await Promise.all([...holder.querySelectorAll('img')].map(i => i.decode().catch(() => { })));
      await document.fonts.ready;
      paper = paint();
      return await use(holder, long ? sheet : paper);
    } finally { holder.remove(); }
  }
  /* Les valeurs d'un document gardé, complétées par mon profil pour ce qui n'y est pas recopié (logo). */
  const saved = d => { const t = O.map[d.tool], c = O.clean(t, d.values); return [t, Object.assign(initial(t, c), c)]; };
  O.compose = compose;
  O.initial = initial;
  O.docPdf = d => compose(...saved(d), false, (h, paper) => O.pdf([...h.children], paper));
  const titreDoc = (t, v) => { try { return (t.docTitle && t.docTitle(v)) || t.title; } catch (e) { return t.title; } };
  /* Un outil peut fournir sa propre version Word (wordHtml), par exemple le CV en une seule colonne. */
  O.toolWord = (t, v) => t.wordHtml ? O.docx(t.wordHtml(v), O.sheet(v.pays), titreDoc(t, v)) : compose(t, v, true, (h, paper) => O.wordBlob(h, paper, titreDoc(t, v)));
  O.docWord = d => O.toolWord(...saved(d));

  /* ---------- Page d'un outil ---------- */
  O.mountTool = (t, root) => {
    let v = initial(t, S.get('draft:' + t.id));
    const prefix = t.num ? t.prefix || 'DOC' : '';
    /* Un brouillon jamais enregistré dont le numéro a servi entre-temps prend le suivant. */
    if (t.num && !v._id && O.history().some(d => d.tool === t.id && d.values.numero === v.numero)) v.numero = O.nextNumber(t.id, prefix);
    const openSet = new Set([0]);
    let paper, timer, seq = 0;

    root.innerHTML = `
    <div class="work${t.app ? ' app' : ''}">
      <aside class="panel">
        ${t.countries ? `<div class="paysbar"><label for="paysDoc">Règles du pays pour ce document</label><select id="paysDoc"></select><p class="hint" id="paysHint" hidden></p></div>` : ''}
        <details class="stylebar" id="stylebar" hidden><summary></summary><div class="stylebody"></div></details>
        ${t.ex ? `<div class="exbar"><p><b>Pour voir le résultat</b>, remplissez tout d’un coup avec un exemple, puis remplacez par vos informations.</p><button type="button" class="btn exbtn" id="bEx">Remplir un exemple</button></div>` : ''}
        <form id="form" autocomplete="on"></form>
        <div class="formfoot">${t.ex ? '<button class="lnk" id="bEx2">Remplir un exemple</button>' : '<span></span>'}<button class="lnk danger" id="bClr">Tout effacer</button></div>
        <p class="autosave">Enregistré automatiquement dans ce navigateur. Rien n’est envoyé sur un serveur.</p>
      </aside>
      <section class="stage">
        <div class="bar">
          <button class="btn primary" id="bPdf">Télécharger le PDF</button>
          <button class="btn" id="bPrint">Imprimer</button>
          <button class="btn" id="bShare" hidden>Partager</button>
          ${t.word ? '<button class="btn" id="bWord">Word (.docx)</button>' : ''}
          ${t.save === false ? '' : '<button class="btn" id="bSave">Garder dans Mes documents</button>'}
          <span class="extra" id="extra"></span>
          <span class="count" id="count"></span>
        </div>
        <div class="viewport" id="vp" role="region" aria-label="Aperçu du document"><div class="scaler" id="sc"><div class="sheets" id="sheets"></div></div></div>
      </section>
    </div>
    <div class="mtabs"><button type="button" data-m="form" class="on" aria-pressed="true">Remplir</button><button type="button" data-m="view" aria-pressed="false">Aperçu</button><button class="btn primary" id="bPdf2">PDF</button></div>`;

    const $ = s => root.querySelector(s);
    const form = $('#form'), sheets = $('#sheets'), vp = $('#vp'), sc = $('#sc');
    form.addEventListener('submit', e => e.preventDefault());

    function drawForm() {
      const act = document.activeElement && form.contains(document.activeElement) ? document.activeElement.id : null;
      form.innerHTML = sections(t, v).map((s, i) => `<details data-s="${i}"${openSet.has(i) ? ' open' : ''}><summary>${esc(s.t)}</summary><div class="grid">${sectionHTML(t, s, i, v)}${s.extra ? s.extra(v) : ''}</div></details>`).join('') + `<datalist id="dl_carnet">${O.carnet.contacts().map(e => `<option value="${esc(e.nom)}">${esc(e.cpville || e.fonction || '')}</option>`).join('')}</datalist>`;
      if (act) { const el = document.getElementById(act); el && el.focus({ preventScroll: true }); }
      form.querySelectorAll('details').forEach(d => d.addEventListener('toggle', () => d.open ? openSet.add(+d.dataset.s) : openSet.delete(+d.dataset.s)));
    }
    function drawPays() {
      const sel = $('#paysDoc'); if (!sel) return;
      sel.innerHTML = t.countries.map(c => `<option value="${c}"${c === v.pays ? ' selected' : ''}>${O.PAYS[c].nom}</option>`).join('');
      const def = O.country(), hint = $('#paysHint');
      hint.hidden = v.pays === def;
      hint.textContent = !t.countries.includes(def) ? `Outil non prévu pour votre pays (${O.PAYS[def].nom}) : règles appliquées, ${O.PAYS[v.pays].nom}.`
        : `Différent de votre pays par défaut (${O.PAYS[def].nom}, en haut de page).`;
      const n = document.getElementById('legal'); if (n) n.innerHTML = O.legalBox(t, v.pays);
    }
    function fit() {
      const first = sheets.firstElementChild; if (!first) return;
      const w = first.offsetWidth, avail = vp.clientWidth - 40;
      if (avail <= 0) return;
      const k = Math.min(t.zoom || 1, avail / w);
      sheets.style.transform = `scale(${k})`;
      sc.style.width = (w * k) + 'px'; sc.style.height = (sheets.offsetHeight * k) + 'px';
    }
    async function draw() {
      const mine = ++seq;
      await document.fonts.ready;
      if (mine !== seq) return;
      sheets.style.transform = 'none';
      const pref = S.get('style', {});
      const look = O.look(v, pref);
      const paint = () => { const r = t.render(v, v.pays); drawStyle(r, look); return O.layout(sheets, r, O.sheet(v.pays), look); };
      paper = paint();
      // Les polices et images tardives changent la hauteur des blocs : on remet en page une fois chargées.
      const pending = [...sheets.querySelectorAll('img')].filter(i => !i.complete);
      if (pending.length || document.fonts.status !== 'loaded') {
        await Promise.all(pending.map(i => i.decode().catch(() => { })));
        await document.fonts.ready;
        if (mine !== seq) return;
        paper = paint();
      }
      const n = sheets.children.length;
      $('#count').textContent = n + (n > 1 ? ' pages' : ' page');
      fit();
      if (t.onStage) t.onStage(sheets, v, () => changed(false));
    }
    /* Réglages de présentation : format du papier, style et couleur. */
    let styleKey = '';
    function drawStyle(r, look) {
      const bar = $('#stylebar');
      const styled = !!r.flow && !/\binv\b/.test(r.cls || '');
      const p = Object.assign({ w: 210, h: 297 }, r.paper);
      const sizable = !r.exact && ((p.w === 210 && p.h === 297) || (p.w === 297 && p.h === 210));
      const pref = S.get('papier', 'auto');
      const key = [styled, sizable, pref, v.pays, look.tpl, look.acc].join();
      if (key === styleKey) return;
      styleKey = key;
      bar.hidden = !styled && !sizable;
      bar.querySelector('summary').textContent = styled ? 'Style et format' : 'Format du papier';
      bar.querySelector('.stylebody').innerHTML =
        (styled ? `<span class="lab">Modèle</span><div class="gal">${O.STYLES.map(([id, nom]) => `<button type="button" data-tpl="${id}" aria-pressed="${id === look.tpl}"><i class="mini mini-${id}" style="--acc:${look.acc}"></i>${nom}</button>`).join('')}</div>
          <span class="lab">Couleur</span><div class="swatches">${O.COULEURS.map(c => `<button type="button" data-acc="${c}" aria-pressed="${c === look.acc}" aria-label="Couleur ${c}" style="background:${c}"></button>`).join('')}<input type="color" id="accPick" value="${look.acc}" aria-label="Autre couleur"></div>` : '') +
        (sizable ? `<span class="lab">Papier</span><div class="seg">${[['auto', 'Selon le pays (' + (v.pays === 'qc' ? 'Lettre' : 'A4') + ')'], ['a4', 'A4'], ['letter', 'Lettre US']].map(([id, nom]) => `<button type="button" data-papier="${id}" aria-checked="${id === pref}">${nom}</button>`).join('')}</div>` : '');
    }
    function setLook(o) {
      Object.assign(v, o);
      S.set('style', Object.assign(S.get('style', {}), o));
      changed(false);
    }
    $('#stylebar').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tpl) setLook({ tpl: b.dataset.tpl });
      else if (b.dataset.acc) setLook({ acc: b.dataset.acc });
      else if (b.dataset.papier) { S.set('papier', b.dataset.papier); changed(false); }
    });
    $('#stylebar').addEventListener('change', e => { if (e.target.id === 'accPick') setLook({ acc: e.target.value }); });

    function keep(k) {
      if (!isShared(k)) return;
      const profile = S.get('profil', {}); profile[k] = v[k]; S.set('profil', profile);
    }
    function persist() {
      const profile = S.get('profil', {});
      const own = {}; Object.keys(v).forEach(k => { if ((!isShared(k) || profile[k] === undefined || v._id) && !(t.volatile || []).includes(k)) own[k] = v[k]; });
      S.set('draft:' + t.id, own);
    }
    function changed(redrawForm) {
      if (redrawForm) drawForm();
      clearTimeout(timer);
      timer = setTimeout(() => { persist(); draw(); document.querySelectorAll('[data-vnote]').forEach(e => { const f = NOTES[e.dataset.vnote]; if (f) try { e.innerHTML = f(v); } catch (x) { } }); }, 180);
    }

    function target(el) {
      const list = el.closest('[data-list]'), row = el.closest('.row');
      return list && row ? v[list.dataset.list][+row.dataset.i] : v;
    }
    form.addEventListener('input', e => {
      const el = e.target; if (!el.dataset.k) return;
      target(el)[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value === '__autre' ? '' : el.value;
      keep(el.dataset.k);
      changed(false);
    });
    /* Recopie une fiche du carnet dans les champs d'une personne (p), ou dans une carte (p === null). */
    function reprendre(p, sec, entry) {
      if (!entry) return;
      if (p === null) t.carnet(v, entry);
      else {
        const g = groupes(sections(t, v)[sec].fields).find(x => x.p === p);
        g.keys.forEach(k => {
          const s = k.slice(g.p.length);
          let val = entry[s] || '';
          if (s === 'adr' && !g.keys.includes(g.p + 'cpville')) val = [entry.adr, entry.cpville].filter(Boolean).join(', ');
          /* Une fiche incomplète n'efface pas vos propres données, ni un champ isolé comme le lieu de signature. */
          if (!val && (!g.p || /^(me|moi)_$/.test(g.p) || ['forme', 'id', 'tva', 'iban', 'bic', 'logo'].includes(s))) return;
          if (s === 'pays' && !g.p) return;
          v[k] = val; keep(k);
        });
        if (g.p === 'cli_') v.cli_type = O.carnet.type(entry);
      }
      changed(true); O.toast(p === null && t.carnetMulti ? 'Ajouté.' : 'Coordonnées reprises.');
    }
    function retenir(p) {
      const entry = {}; O.carnet.CONTACT.forEach(s => { const x = v[p + s]; if (x && typeof x === 'string' && (p || s !== 'pays')) entry[s] = x.trim(); });
      if (!entry.nom) return O.toast('Indiquez d’abord le nom.');
      entry.type = p === 'cli_' ? v.cli_type || 'pro' : /^(me|emp)_$/.test(p) ? 'pro' : 'part';
      const mine = /^(me|moi)_$/.test(p);
      if (mine) entry.moi = true;
      else if (p === 'cli_' && !(O.carnet.find(entry.nom, entry.type) || {}).cat) entry.cat = 'Client';
      O.carnet.save(entry); changed(true); O.toast(mine ? 'Profil enregistré dans mon carnet.' : 'Ajouté à mon carnet.');
    }
    form.addEventListener('change', async e => {
      const el = e.target;
      if (el.dataset.img) {
        const file = el.files[0]; if (!file) return;
        try { v[el.dataset.img] = await resizeImage(file, 1000); keep(el.dataset.img); changed(true); }
        catch (x) { O.toast('Image illisible. Essayez un fichier PNG ou JPEG.'); }
        return;
      }
      if (el.getAttribute('list') === 'dl_carnet') {
        const e = O.carnet.contacts().find(x => x.nom === el.value);
        if (e) { O.carnet.used(e.uid); reprendre(el.dataset.p, +el.dataset.sec, e); }
        return;
      }
      if (el.tagName === 'SELECT' || el.type === 'checkbox') { keep(el.dataset.k); if (t.onChange) t.onChange(el.dataset.k, v); changed(true); }
    });
    form.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.seg) { target(b)[b.dataset.seg] = b.dataset.v; keep(b.dataset.seg); if (t.onChange) t.onChange(b.dataset.seg, v); changed(true); }
      else if (b.dataset.carnetsave !== undefined) retenir(b.dataset.carnetsave);
      else if (b.dataset.carnetquick) { O.carnet.used(b.dataset.carnetquick); reprendre(b.dataset.p, +b.dataset.sec, O.carnet.get(b.dataset.carnetquick)); }
      else if (b.dataset.carnetpick !== undefined) {
        const tool = b.hasAttribute('data-tool'), p = tool ? null : b.dataset.carnetpick, sec = +b.dataset.sec;
        O.carnet.pick({ titre: tool ? 'Ajouter depuis mon carnet' : titreChoix(p), pref: tool ? 'contacts' : prefChoix(p), multi: tool && t.carnetMulti, onPick: e => reprendre(p, sec, e) });
      }
      else if (b.dataset.al) { target(b).al = b.dataset.al; changed(true); }
      else if (b.dataset.all) { v[b.closest('[data-list]').dataset.list].forEach(r => r.al = b.dataset.all); changed(true); }
      else if (b.dataset.tog) { const o = target(b); o[b.dataset.tog] = !o[b.dataset.tog]; changed(true); }
      else if (b.dataset.step) { const o = target(b), k = b.dataset.step, cur = +(o[k] === undefined || o[k] === '' ? b.dataset.def : o[k]); o[k] = Math.min(+b.dataset.max, Math.max(+b.dataset.min, cur + +b.dataset.d)); changed(true); }
      else if (b.dataset.mv) { const list = v[b.closest('[data-list]').dataset.list], i = +b.closest('.row').dataset.i, j = i + +b.dataset.mv; if (list[j]) { list.splice(j, 0, list.splice(i, 1)[0]); changed(true); } }
      else if (b.dataset.add) {
        const list = v[b.dataset.add], last = list[list.length - 1];
        // Une nouvelle ligne reprend la mise en forme de la précédente.
        list.push(b.closest('.lines') && last ? Object.assign({}, last, { t: '', ic: '' }) : {}); changed(true);
      }
      else if (b.dataset.del) { v[b.dataset.del].splice(+b.dataset.i, 1); changed(true); }
      else if (b.dataset.clear) { v[b.dataset.clear] = ''; keep(b.dataset.clear); changed(true); }
      else if (b.dataset.act) { t.actions[b.dataset.act](v, b); changed(true); }
    });
    /* Le pays du document : changé ici (ce document seulement) ou depuis « Votre pays » en haut de page. */
    const setPays = c => {
      if (!t.countries || !t.countries.includes(c) || c === v.pays) return drawPays();
      const old = v.pays; v.pays = c;
      // Les valeurs par défaut propres à l'ancien pays sont recalculées.
      sections(t, v).forEach(s => s.fields.forEach(f => {
        if (f.k && typeof f.d === 'function' && !isShared(f.k) && JSON.stringify(v[f.k]) === JSON.stringify(f.d(old, v))) v[f.k] = f.d(c, v);
      }));
      v = initial(t, v); drawPays(); changed(true);
    };
    $('#paysDoc') && ($('#paysDoc').onchange = e => setPays(e.target.value));
    O.docPays = t.countries ? setPays : null;
    if ($('#bEx')) $('#bEx').onclick = $('#bEx2').onclick = () => { const ex = typeof t.ex === 'function' ? t.ex(v.pays) : t.ex; v = initial(t, Object.assign({ pays: v.pays }, ex)); Object.assign(v, ex);
      // Vos coordonnées déjà enregistrées restent prioritaires sur l'exemple.
      const mine = S.get('profil', {}); Object.keys(mine).forEach(k => { if (k in v && mine[k]) v[k] = mine[k]; });
      changed(true); };
    $('#bClr').onclick = () => {
      if (!confirm('Effacer ce formulaire ? Le profil « Mon entreprise » et les documents gardés restent.')) return;
      S.del('draft:' + t.id); v = initial(t, { pays: v.pays }); changed(true);
    };

    const fileName = () => O.nomFichier(t, t.docTitle ? t.docTitle(v) : t.title);
    /* Garde le document émis. Un numéro déjà utilisé pour quelqu'un d'autre n'est pas écrasé sans accord. */
    function archive() {
      if (t.save === false || !(t.num || t.word)) return true;
      if (!t.num) {
        /* Un autre destinataire ou un autre titre : c'est un nouveau document, pas une correction. */
        const prev = v._id && O.history().find(d => d.id === v._id);
        if (prev && prev.title !== ((t.docTitle ? t.docTitle(v) : t.title) || t.title)) { delete v._id; delete v.from; }
        O.saveDoc(t, v); persist(); return true;
      }
      const same = O.history().find(d => d.tool === t.id && d.values.numero === v.numero);
      if (same && v.numero && (same.values.cli_nom || '') !== (v.cli_nom || '')) {
        const next = O.nextNumber(t.id, prefix);
        if (!confirm(`Le numéro ${v.numero} a déjà servi pour « ${same.values.cli_nom || 'un autre document'} ».\n\nOK : donner le numéro ${next} à ce document.\nAnnuler : remplacer l’ancien.`)) { v._id = same.id; }
        else { delete v._id; delete v.from; v.numero = next; drawForm(); }
      } else if (same) v._id = same.id;
      O.saveDoc(t, v); persist();
      return true;
    }
    async function pdf(btn) {
      clearTimeout(timer); archive(); persist(); await draw();
      const label = btn.textContent; btn.disabled = true; btn.textContent = 'Création…';
      try {
        const blob = await O.pdf([...sheets.children], paper);
        O.download(blob, fileName() + '.pdf');
        O.toast(t.num && t.save !== false ? 'PDF téléchargé et gardé dans « Mes documents ».' : 'PDF téléchargé.');
      } catch (e) {
        console.error(e);
        O.toast('Export direct indisponible ici : choisissez « Enregistrer au format PDF » à l’impression.');
        O.print(sheets, paper);
      }
      btn.disabled = false; btn.textContent = label;
    }
    // Envoi direct par message ou e-mail, quand l'appareil sait partager un fichier.
    let canShare = false;
    try { canShare = !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] })); } catch (e) { }
    if (canShare) {
      $('#bShare').hidden = false;
      $('#bShare').onclick = async () => {
        clearTimeout(timer); persist(); await draw();
        try { await navigator.share({ files: [new File([await O.pdf([...sheets.children], paper)], fileName() + '.pdf', { type: 'application/pdf' })] }); }
        catch (e) { if (e.name !== 'AbortError') O.toast('Partage impossible : téléchargez le PDF.'); }
      };
    }
    $('#bPdf').onclick = e => pdf(e.currentTarget);
    $('#bPdf2').onclick = e => pdf(e.currentTarget);
    $('#bPrint').onclick = async () => { clearTimeout(timer); archive(); persist(); await draw(); O.print(sheets, paper); };
    if (t.num) {
      const b = document.createElement('button'); b.className = 'btn'; b.textContent = '+ Nouveau';
      b.title = 'Repartir d’un document vierge, avec le numéro suivant';
      b.onclick = () => {
        const garde = { pays: v.pays };
        ['style', 'accent', 'reglement', 'conditions', 'categorie', 'debits', 'qrpay', 'taux_retard', 'escompte'].forEach(k => { if (v[k] !== undefined) garde[k] = v[k]; });
        S.del('draft:' + t.id); v = initial(t, garde); changed(true);
        O.toast('Nouveau document n° ' + v.numero + '. Le précédent reste dans « Mes documents ».');
      };
      $('#extra').appendChild(b);
    }
    $('#bWord') && ($('#bWord').onclick = async () => { clearTimeout(timer); archive(); persist(); await draw(); O.download(await O.toolWord(t, v), fileName() + '.docx'); });
    $('#bSave') && ($('#bSave').onclick = () => { O.saveDoc(t, v); persist(); O.toast('Gardé dans « Mes documents ».'); });
    if (t.tools) t.tools.forEach(x => {
      const b = document.createElement('button'); b.className = 'btn'; b.textContent = x.label;
      b.onclick = () => x.run(v, { redraw: () => changed(true), sheets });
      $('#extra').appendChild(b);
    });
    root.querySelector('.mtabs').addEventListener('click', e => {
      const m = e.target.dataset.m; if (!m) return;
      root.querySelector('.work').classList.toggle('viewing', m === 'view');
      root.querySelectorAll('.mtabs [data-m]').forEach(b => { b.classList.toggle('on', b.dataset.m === m); b.setAttribute('aria-pressed', b.dataset.m === m); });
      if (m === 'view') fit();
    });
    g.addEventListener('resize', fit);
    O.current = { tool: t, values: () => v, draw, sheets, paper: () => paper };

    drawPays(); drawForm(); persist(); draw();
  };
})(window);
