/* Outilys — générateur de QR code (norme ISO 18004) : mode octet UTF-8, versions 1 à 40,
   quatre niveaux de correction (L, M, Q, H), choix automatique du meilleur masque. */
(function (g) {
  'use strict';
  const O = g.O;
  /* Par niveau : nombre de codes correcteurs par bloc, et nombre de blocs (index = version). */
  const ECC = {
    L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    Q: [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    H: [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]
  };
  const BLOCS = {
    L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
    Q: [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
    H: [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]
  };
  const FMT = { L: 1, M: 0, Q: 3, H: 2 };
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;

  function ecc(data, n) {
    let gen = [1];
    for (let i = 0; i < n; i++) {
      const nx = new Array(gen.length + 1).fill(0);
      gen.forEach((c, j) => { nx[j] ^= c; nx[j + 1] ^= mul(c, EXP[i]); });
      gen = nx;
    }
    const r = new Array(n).fill(0);
    data.forEach(d => { const f = d ^ r.shift(); r.push(0); for (let i = 0; i < n; i++) r[i] ^= mul(gen[i + 1], f); });
    return r;
  }
  const brutes = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
  const capacite = (v, l) => Math.floor(brutes(v) / 8) - ECC[l][v] * BLOCS[l][v];
  const alignements = v => {
    if (v === 1) return [];
    const n = Math.floor(v / 7) + 2, pas = Math.floor((v * 8 + n * 3 + 5) / (n * 4 - 4)) * 2, r = [6];
    for (let i = 0, p = v * 4 + 10; i < n - 1; i++, p -= pas) r.splice(1, 0, p);
    return r;
  };
  const MASQUES = [
    (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0,
    (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0
  ];
  /* Pénalités de la norme : on garde le masque le plus lisible. */
  function penalite(M) {
    const n = M.length; let p = 0, sombres = 0;
    const motif = (a, i, get) => { // 1011101 avec quatre clairs d'un côté
      const v = k => k < 0 || k >= n ? 0 : get(k);
      if (!(v(i) && !v(i + 1) && v(i + 2) && v(i + 3) && v(i + 4) && !v(i + 5) && v(i + 6))) return 0;
      const avant = [1, 2, 3, 4].every(k => !v(i - k)), apres = [7, 8, 9, 10].every(k => !v(i + k));
      return (avant ? 40 : 0) + (apres ? 40 : 0);
    };
    for (let a = 0; a < n; a++) {
      for (const get of [k => M[a][k], k => M[k][a]]) {
        let run = 1;
        for (let k = 1; k <= n; k++) {
          if (k < n && get(k) === get(k - 1)) run++;
          else { if (run >= 5) p += run - 2; run = 1; }
        }
        for (let k = 0; k < n - 6; k++) p += motif(a, k, get);
      }
      for (let b = 0; b < n; b++) {
        if (M[a][b]) sombres++;
        if (a < n - 1 && b < n - 1 && M[a][b] === M[a + 1][b] && M[a][b] === M[a][b + 1] && M[a][b] === M[a + 1][b + 1]) p += 3;
      }
    }
    return p + (Math.ceil(Math.abs(sombres * 20 - n * n * 10) / (n * n)) - 1) * 10;
  }

  /* Le texte en matrice (tableau de lignes de 0 et 1). opts.ecl : 'L', 'M' (défaut), 'Q' ou 'H' ; opts.max : version la plus grande admise. */
  O.qrMatrix = (text, opts) => {
    opts = opts || {};
    const ecl = ECC[opts.ecl] ? opts.ecl : 'M', bytes = [...new TextEncoder().encode(text)];
    let ver = 1;
    for (; ver <= (opts.max || 40); ver++) if (bytes.length + (ver < 10 ? 2 : 3) <= capacite(ver, ecl)) break;
    if (ver > (opts.max || 40)) return null;
    const cap = capacite(ver, ecl), bits = [];
    const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
    put(0, Math.min(4, cap * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let p = 0; data.length < cap; p++) data.push(p % 2 ? 17 : 236);

    /* Blocs courts puis longs, codes correcteurs, entrelacement. */
    const nb = BLOCS[ecl][ver], ne = ECC[ecl][ver], total = Math.floor(brutes(ver) / 8);
    const courts = nb - total % nb, lgCourt = Math.floor(total / nb) - ne, blocks = [];
    for (let i = 0, off = 0; i < nb; i++) { const len = lgCourt + (i < courts ? 0 : 1), d = data.slice(off, off + len); off += len; blocks.push([d, ecc(d, ne)]); }
    const stream = [];
    for (let i = 0; i <= lgCourt; i++) blocks.forEach(b => i < b[0].length && stream.push(b[0][i]));
    for (let i = 0; i < ne; i++) blocks.forEach(b => stream.push(b[1][i]));

    /* Motifs fixes : repères, alignements, synchronisation, zones de format et de version. */
    const size = ver * 4 + 17;
    const M = Array.from({ length: size }, () => new Array(size).fill(0)), F = Array.from({ length: size }, () => new Array(size).fill(false));
    const set = (r, c, v) => { if (r >= 0 && c >= 0 && r < size && c < size) { M[r][c] = v ? 1 : 0; F[r][c] = true; } };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[0, 0], [0, size - 7], [size - 7, 0]].forEach(([r, c]) => {
      for (let i = -1; i <= 7; i++) for (let j = -1; j <= 7; j++)
        set(r + i, c + j, i >= 0 && i <= 6 && j >= 0 && j <= 6 && (i === 0 || i === 6 || j === 0 || j === 6 || (i > 1 && i < 5 && j > 1 && j < 5)));
    });
    const al = alignements(ver), na = al.length;
    al.forEach((r, i) => al.forEach((c, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) return;
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) set(r + a, c + b, Math.max(Math.abs(a), Math.abs(b)) !== 1);
    }));
    const format = (mask) => {
      const d = FMT[ecl] << 3 | mask; let r = d;
      for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = (d << 10 | r) ^ 0x5412, bit = i => (b >>> i) & 1;
      for (let i = 0; i <= 5; i++) set(i, 8, bit(i));
      set(7, 8, bit(6)); set(8, 8, bit(7)); set(8, 7, bit(8));
      for (let i = 9; i < 15; i++) set(8, 14 - i, bit(i));
      for (let i = 0; i < 8; i++) set(8, size - 1 - i, bit(i));
      for (let i = 8; i < 15; i++) set(size - 15 + i, 8, bit(i));
      set(size - 8, 8, 1);
    };
    format(0);
    if (ver >= 7) {
      let r = ver;
      for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
      const b = ver << 12 | r;
      for (let i = 0; i < 18; i++) { const bit = (b >>> i) & 1, a = size - 11 + i % 3, c = Math.floor(i / 3); set(c, a, bit); set(a, c, bit); }
    }
    /* Données, en zigzag depuis le coin en bas à droite. */
    let n = 0;
    for (let droite = size - 1; droite >= 1; droite -= 2) {
      if (droite === 6) droite = 5;
      for (let k = 0; k < size; k++) for (let j = 0; j < 2; j++) {
        const x = droite - j, monte = ((droite + 1) & 2) === 0, y = monte ? size - 1 - k : k;
        if (F[y][x]) continue;
        M[y][x] = n < stream.length * 8 ? (stream[n >> 3] >> (7 - (n & 7))) & 1 : 0;
        n++;
      }
    }
    /* Les huit masques sont essayés ; le moins pénalisé est retenu. */
    let best = null, bestP = Infinity;
    const base = M.map(r => r.slice());
    for (let m = 0; m < 8; m++) {
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) M[y][x] = !F[y][x] && MASQUES[m](x, y) ? base[y][x] ^ 1 : base[y][x];
      format(m);
      const p = penalite(M);
      if (p < bestP) { bestP = p; best = M.map(r => r.slice()); }
    }
    best.version = ver; best.ecl = ecl;
    return best;
  };
  /* Combien de caractères (octets) tiennent au plus, pour un niveau donné. */
  O.qrMax = ecl => capacite(40, ECC[ecl] ? ecl : 'M') - 3;

  /* Dessin en SVG. opts : fond (couleur ou 'none'), marge (en modules, 4 par défaut), forme : 'carre', 'rond', 'arrondi'. */
  /* Centres des motifs d'alignement, d'après la taille de la matrice. */
  O.qrAlign = n => alignements((n - 17) / 4);
  O.qrSvg = (M, color, opts) => {
    opts = opts || {};
    const n = M.length, q = opts.marge == null ? 4 : opts.marge, fond = opts.fond || '#fff', forme = opts.forme || 'carre';
    /* Repères et motifs d'alignement restent carrés : les lecteurs s'en servent pour se caler. */
    const al = alignements((n - 17) / 4), na = al.length;
    const aligne = (r, c) => al.some((y, i) => al.some((x, j) => !((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) && Math.abs(r - y) <= 2 && Math.abs(c - x) <= 2));
    const repere = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7) || (forme !== 'carre' && aligne(r, c));
    let d = '';
    M.forEach((row, r) => {
      if (forme === 'carre') {
        for (let c = 0; c < n; c++) if (row[c]) { let k = c; while (k + 1 < n && row[k + 1]) k++; d += `M${c} ${r}h${k - c + 1}v1h-${k - c + 1}z`; c = k; }
      } else row.forEach((v, c) => {
        if (!v) return;
        if (repere(r, c)) d += `M${c} ${r}h1v1h-1z`;
        else if (forme === 'rond') d += `M${c + .5} ${r + .03}a.47 .47 0 1 1 0 .94a.47 .47 0 1 1 0-.94z`;
        else d += `M${c + .25} ${r}h.5a.25 .25 0 0 1 .25 .25v.5a.25 .25 0 0 1-.25 .25h-.5a.25 .25 0 0 1-.25-.25v-.5a.25 .25 0 0 1 .25-.25z`;
      });
    });
    const t = n + 2 * q;
    return `<svg class="${opts.cls || 'qr'}" xmlns="http://www.w3.org/2000/svg" viewBox="${-q} ${-q} ${t} ${t}"${forme === 'carre' ? ' shape-rendering="crispEdges"' : ''}>${fond === 'none' ? '' : `<rect x="${-q}" y="${-q}" width="${t}" height="${t}" fill="${fond}"/>`}<path d="${d}" fill="${color || '#111'}"/>${opts.centre || ''}</svg>`;
  };
  /* Compatibilité : O.qr(texte, couleur, classe, options) donne directement le SVG. */
  O.qr = (text, color, cls, opts) => {
    const M = O.qrMatrix(text, opts);
    return M ? O.qrSvg(M, color, Object.assign({ cls, marge: 2 }, opts)) : '';
  };

  /* ---------- Paiements : IBAN, références, QR de virement (EPC) et QR-facture suisse ---------- */
  const LONG = { AD: 24, AT: 20, BE: 16, BG: 22, CH: 21, CY: 28, CZ: 24, DE: 22, DK: 18, EE: 20, ES: 24, FI: 18, FR: 27, GB: 22, GI: 23, GR: 27, HR: 21, HU: 28, IE: 22, IS: 26, IT: 27, LI: 21, LT: 20, LU: 20, LV: 21, MC: 27, MT: 31, NL: 18, NO: 15, PL: 28, PT: 25, RO: 24, SE: 24, SI: 19, SK: 24, SM: 27, VA: 22 };
  const mod97 = s => { let r = 0; for (const ch of s) { const d = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch; for (const x of d) r = (r * 10 + +x) % 97; } return r; };
  const P = O.paie = {};
  P.iban = x => String(x || '').replace(/[\s.-]/g, '').toUpperCase();
  /* Un IBAN est juste si sa longueur correspond au pays et si sa clé de contrôle est bonne. */
  P.ibanValide = x => { const i = P.iban(x); return /^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(i) && (!LONG[i.slice(0, 2)] || LONG[i.slice(0, 2)] === i.length) && mod97(i.slice(4) + i.slice(0, 4)) === 1; };
  P.ibanFormat = x => P.iban(x).replace(/(.{4})(?=.)/g, '$1 ');
  P.bicValide = x => !x || /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(String(x).replace(/\s/g, '').toUpperCase());
  /* Référence internationale (ISO 11649) : « RF » + clé + jusqu'à 21 lettres ou chiffres, tirés du numéro de facture. */
  P.rf = x => { const b = String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(-21); if (!b) return ''; const k = 98 - mod97(b + 'RF00'); return 'RF' + String(k).padStart(2, '0') + b; };
  P.rfValide = x => { const r = String(x || '').replace(/\s/g, '').toUpperCase(); return /^RF\d{2}[A-Z0-9]{1,21}$/.test(r) && mod97(r.slice(4) + r.slice(0, 4)) === 1; };
  /* Communication structurée belge : 10 chiffres + clé modulo 97. */
  P.ogm = x => { const d = String(x || '').replace(/\D/g, '').slice(-10).padStart(10, '0'); if (/^0+$/.test(d)) return ''; const k = (+d % 97) || 97, t = d + String(k).padStart(2, '0'); return `+++${t.slice(0, 3)}/${t.slice(3, 7)}/${t.slice(7)}+++`; };
  /* Référence QR suisse (27 chiffres, clé modulo 10 récursive), pour les QR-IBAN. */
  const M10 = [0, 9, 4, 6, 8, 2, 7, 1, 3, 5];
  P.qrr = x => { const d = String(x || '').replace(/\D/g, '').slice(-26).padStart(26, '0'); if (/^0+$/.test(d)) return ''; let r = 0; for (const c of d) r = M10[(r + +c) % 10]; return d + (10 - r) % 10; };
  P.qrIban = x => { const i = P.iban(x); return /^(CH|LI)/.test(i) && +i.slice(4, 9) >= 30000 && +i.slice(4, 9) <= 31999; };
  const montant = m => Math.round(m * 100) / 100;

  /* QR de virement SEPA (norme EPC069-12, version 002). o : nom, iban, bic, montant, rf (référence structurée) ou texte (communication libre).
     Renvoie { data, erreurs } : data est vide s'il manque l'essentiel. */
  P.epc = o => {
    const err = [], iban = P.iban(o.iban), bic = String(o.bic || '').replace(/\s/g, '').toUpperCase(), nom = String(o.nom || '').trim();
    if (!nom) err.push('le nom du bénéficiaire');
    if (!iban) err.push('l’IBAN'); else if (!P.ibanValide(iban)) err.push('un IBAN correct (celui-ci contient une erreur)');
    if (bic && !P.bicValide(bic)) err.push('un BIC correct, ou aucun');
    const m = o.montant == null || o.montant === '' ? null : montant(+o.montant);
    if (m != null && !(m >= .01 && m <= 999999999.99)) err.push('un montant entre 0,01 et 999 999 999,99 €');
    if (err.length) return { data: '', erreurs: err };
    const rf = o.rf && P.rfValide(o.rf) ? o.rf.replace(/\s/g, '').toUpperCase() : '';
    const d = ['BCD', '002', '1', 'SCT', bic, nom.slice(0, 70), iban, m != null ? 'EUR' + m.toFixed(2) : '', '', rf, rf ? '' : String(o.texte || '').replace(/\s+/g, ' ').trim().slice(0, 140)];
    while (d.length > 7 && !d[d.length - 1]) d.pop();
    return { data: d.join('\n'), erreurs: [] };
  };

  /* QR-facture suisse (Swiss Implementation Guidelines 2.3, adresses structurées). */
  const latin = s => String(s || '').normalize('NFC').replace(/[^\x20-\x7E -ſȘ-ț€]/g, '').replace(/\s+/g, ' ').trim();
  /* « 1003 Lausanne » → code postal et localité ; « Rue du Lac 12 » → rue et numéro. */
  P.cpVille = s => { const m = latin(s).match(/^(?:([A-Z]{2})[- ])?(\d{4,5})\s+(.+)$/i); return m ? { cp: m[2], ville: m[3], pays: m[1] ? m[1].toUpperCase() : '' } : { cp: '', ville: latin(s), pays: '' }; };
  P.rue = s => { const t = latin(s), a = t.match(/^(.*\D)\s+(\d+\s?[a-zA-Z]?)$/), b = t.match(/^(\d+\s?[a-zA-Z]?),?\s+(.+)$/); return a ? { rue: a[1].replace(/,$/, ''), no: a[2] } : b ? { rue: b[2], no: b[1] } : { rue: t, no: '' }; };
  const adresse = (nom, adr, cpville, pays) => { const r = P.rue(adr), v = P.cpVille(cpville); return { nom: latin(nom).slice(0, 70), rue: r.rue.slice(0, 70), no: r.no.slice(0, 16), cp: v.cp.slice(0, 16), ville: v.ville.slice(0, 35), pays: (pays || v.pays || 'CH').toUpperCase().slice(0, 2) }; };
  P.suisse = o => {
    const err = [], iban = P.iban(o.iban), cr = adresse(o.nom, o.adr, o.cpville, o.pays);
    if (!iban) err.push('l’IBAN'); else if (!/^(CH|LI)/.test(iban) || !P.ibanValide(iban)) err.push('un IBAN suisse ou liechtensteinois correct');
    if (!cr.nom) err.push('le nom du bénéficiaire');
    if (!cr.cp || !cr.ville) err.push('le code postal et la localité du bénéficiaire');
    const m = o.montant == null || o.montant === '' ? null : montant(+o.montant);
    if (m != null && !(m >= .01 && m <= 999999999.99)) err.push('un montant entre 0,01 et 999 999 999,99');
    if (err.length) return { data: '', erreurs: err };
    const qr = P.qrIban(iban), ref = qr ? P.qrr(o.numero) : P.rf(o.numero), tp = qr ? 'QRR' : ref ? 'SCOR' : 'NON';
    if (qr && !ref) return { data: '', erreurs: ['un numéro de facture avec des chiffres (il faut une référence QR avec un QR-IBAN)'] };
    const db = o.debiteur && latin(o.debiteur.nom) ? adresse(o.debiteur.nom, o.debiteur.adr, o.debiteur.cpville, o.debiteur.pays) : null;
    const bloc = a => a ? ['S', a.nom, a.rue, a.no, a.cp, a.ville, a.pays] : ['', '', '', '', '', '', ''];
    /* Informations de facturation Swico (S1) : numéro et date de la facture, lues par les logiciels comptables. */
    const date = /^\d{4}-\d{2}-\d{2}/.test(o.date || '') ? o.date.slice(2, 4) + o.date.slice(5, 7) + o.date.slice(8, 10) : '';
    const s1 = o.numero ? '//S1/10/' + latin(o.numero).replace(/[\\/]/g, '\\$&') + (date ? '/11/' + date : '') : '';
    const msg = latin(o.texte).slice(0, Math.max(0, 140 - s1.length));
    const d = ['SPC', '0200', '1', iban, ...bloc(cr), '', '', '', '', '', '', '', m != null ? m.toFixed(2) : '', o.devise === 'EUR' ? 'EUR' : 'CHF', ...bloc(db), tp, tp === 'NON' ? '' : ref, msg, 'EPD', s1];
    while (!d[d.length - 1]) d.pop();
    return { data: d.join('\r\n'), erreurs: [], iban, ref, tp, cr, db, m, devise: o.devise === 'EUR' ? 'EUR' : 'CHF', msg };
  };
  /* Le volet de paiement suisse (récépissé + section paiement), 210 × 105 mm, à placer en bas de page. */
  P.volet = q => {
    const E = O.esc, grp = (s, n) => s.replace(new RegExp(`(.{${n}})(?=.)`, 'g'), '$1 ');
    const ref = q.tp === 'QRR' ? q.ref.slice(0, 2) + ' ' + grp(q.ref.slice(2), 5) : grp(q.ref || '', 4);
    const mt = q.m != null ? q.m.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : '';
    const adr = a => [a.nom, [a.rue, a.no].filter(Boolean).join(' '), [a.cp, a.ville].filter(Boolean).join(' ')].filter(Boolean).map(E).join('<br>');
    const coin = (w, h) => `<svg class="qb-coin" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}"><path d="M0 3V0h3M${w - 3} 0h3v3M${w} ${h - 3}v3h-3M3 ${h}H0v-3" fill="none" stroke="#000" stroke-width=".3"/></svg>`;
    const croix = '<rect x="-3.5" y="-3.5" width="7" height="7" fill="#fff"/><rect x="-3" y="-3" width="6" height="6" fill="#000"/><path d="M-.6-2h1.2v1.4H2V.6H.6V2h-1.2V.6H-2v-1.2h1.4z" fill="#fff"/>';
    const M = O.qrMatrix(q.data, { ecl: 'M', max: 25 }), n = M.length, k = 46 / n;
    const qr = O.qrSvg(M, '#000', { cls: 'qb-qr', marge: 0, centre: `<g transform="translate(${n / 2} ${n / 2}) scale(${1 / k})">${croix}</g>` });
    const bloc = (cls, t, html) => html ? `<p class="${cls}"><b>${t}</b><br>${html}</p>` : '';
    return `<div class="qbill">
      <div class="qb-recu"><h3>Récépissé</h3>
        ${bloc('qb-r', 'Compte / Payable à', E(P.ibanFormat(q.iban)) + '<br>' + adr(q.cr))}${q.tp !== 'NON' ? bloc('qb-r', 'Référence', E(ref)) : ''}
        ${q.db ? bloc('qb-r', 'Payable par', adr(q.db)) : `<p class="qb-r"><b>Payable par (nom/adresse)</b></p>${coin(52, 20)}`}
        <div class="qb-mt"><p><b>Monnaie</b><br>${q.devise}</p><p><b>Montant</b><br>${mt || coin(30, 10)}</p></div>
        <p class="qb-depot"><b>Point de dépôt</b></p></div>
      <div class="qb-paie"><h3>Section paiement</h3>${qr}
        <div class="qb-mt qb-mt2"><p><b>Monnaie</b><br>${q.devise}</p><p><b>Montant</b><br>${mt || coin(40, 15)}</p></div>
        <div class="qb-info">${bloc('qb-p', 'Compte / Payable à', E(P.ibanFormat(q.iban)) + '<br>' + adr(q.cr))}${q.tp !== 'NON' ? bloc('qb-p', 'Référence', E(ref)) : ''}${q.msg ? bloc('qb-p', 'Informations supplémentaires', E(q.msg)) : ''}
          ${q.db ? bloc('qb-p', 'Payable par', adr(q.db)) : `<p class="qb-p"><b>Payable par (nom/adresse)</b></p>${coin(65, 25)}`}</div></div></div>`;
  };
  /* Ce que contient un QR de paiement, en clair, pour le montrer avant d'imprimer. */
  P.resume = (q, devise) => [['Bénéficiaire', q.nom], ['IBAN', q.iban && P.ibanFormat(q.iban)], ['BIC', q.bic], ['Montant', q.montant != null && q.montant !== '' ? O.fmt(+q.montant, 2) + ' ' + (devise || '€') : 'laissé libre (à saisir par le payeur)'], ['Référence', q.ref], ['Communication', q.texte]].filter(x => x[1]).map(([a, b]) => `${a} : <b>${O.esc(b)}</b>`).join(' · ');
})(window);
