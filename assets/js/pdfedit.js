/* Outilys — éditeur PDF : pages, écriture et signature, correction, conversions.
   Affichage : pdf.js (Mozilla, Apache 2.0). Écriture : pdf-lib (MIT). Tout reste dans le navigateur. */
(function (g) {
  'use strict';
  const O = g.O, E = O.esc, S = O.store;
  const root = document.body.dataset.root || '';
  const abs = p => new URL(root + p, location.href).href;
  const $ = (s, el) => (el || document).querySelector(s);
  const BASE = 0.92, LINE = 1.15; // position de la ligne de base et interligne du texte ajouté
  const COLORS = ['#111111', '#0B3D91', '#C1121F', '#0F766E', '#FFFFFF'];

  let lib = null, st = null;

  /* ---------- Chargement des bibliothèques, à la première utilisation ---------- */
  function script(src) {
    return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
  }
  async function libs() {
    if (lib) return lib;
    const pdfjs = await import(abs('vendor/pdfjs/pdf.min.js'));
    pdfjs.GlobalWorkerOptions.workerSrc = abs('vendor/pdfjs/pdf.worker.min.js');
    if (!g.PDFLib) await script(abs('vendor/pdf-lib/pdf-lib.min.js'));
    return (lib = { pdfjs, PL: g.PDFLib });
  }
  const openDoc = bytes => lib.pdfjs.getDocument({
    data: bytes.slice(), isEvalSupported: false,
    standardFontDataUrl: abs('vendor/pdfjs/standard_fonts/'), cMapUrl: abs('vendor/pdfjs/cmaps/'), cMapPacked: true, wasmUrl: abs('vendor/pdfjs/wasm/')
  }).promise;

  /* Les fichiers produits indiquent dans leurs propriétés qu'ils ont été faits avec Outilys (rien n'est imprimé sur la page). */
  const signer = doc => { doc.setProducer('Outilys - https://outilys.cloud'); doc.setCreator('Outilys - outilys.cloud'); return doc; };
  /* ---------- Petits outils ---------- */
  const uid = () => Math.random().toString(36).slice(2, 9);
  const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const toBlob = (c, type, q) => new Promise(ok => c.toBlob(ok, type, q));
  const bytesOf = async blob => new Uint8Array(await blob.arrayBuffer());
  const loadImage = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
  const readURL = file => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(file); });
  const human = n => n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' Mo' : Math.max(1, Math.round(n / 1024)) + ' Ko';
  const baseName = () => O.slug(st.name.replace(/\.[a-z0-9]+$/i, '')) || 'document';

  function busy(text) {
    let b = $('.pe-busy');
    if (!text) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.className = 'pe-busy'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
    b.innerHTML = `<div><i></i>${E(text)}</div>`;
  }

  /* ---------- Fichiers ---------- */
  async function imageSource(file) {
    const img = await loadImage(await readURL(file));
    const s = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = canvasOf(img.naturalWidth * s, img.naturalHeight * s), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    const sheet = O.sheet(O.country()), land = c.width > c.height, PT = 72 / 25.4;
    const w = (land ? sheet.h : sheet.w) * PT, h = (land ? sheet.w : sheet.h) * PT;
    const k = Math.min(w / c.width, h / c.height);
    return { id: uid(), kind: 'img', canvas: c, bytes: await bytesOf(await toBlob(c, 'image/jpeg', .9)), w, h, box: { w: c.width * k, h: c.height * k, x: (w - c.width * k) / 2, y: (h - c.height * k) / 2 } };
  }

  async function addFiles(files) {
    const list = [...files].filter(f => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name) || /^image\//.test(f.type));
    if (!list.length) return O.toast('Choisissez un fichier PDF ou une image.');
    busy('Ouverture…');
    try {
      await libs();
      const fresh = !st;
      const next = st || { name: list[0].name, sources: {}, pages: [], values: {}, mode: 'edit', tool: 'select', sel: null, undo: [], redo: [], flatten: true, dirty: false, color: COLORS[0], size: 12 };
      const added = [];
      for (const f of list) {
        if (/^image\//.test(f.type)) {
          const src = await imageSource(f); next.sources[src.id] = src;
          added.push({ uid: uid(), src: src.id, idx: 0, rot: 0, w: src.w, h: src.h, items: [] });
          continue;
        }
        const bytes = new Uint8Array(await f.arrayBuffer());
        try { await lib.PL.PDFDocument.load(bytes, { updateMetadata: false }); }
        catch (e) {
          O.toast(/encrypt/i.test(e.message) ? `« ${f.name} » est protégé : retirez d’abord sa protection.` : `« ${f.name} » est illisible ou abîmé.`);
          continue;
        }
        const doc = await openDoc(bytes);
        const src = { id: uid(), kind: 'pdf', bytes, doc, name: f.name };
        next.sources[src.id] = src;
        for (let i = 0; i < doc.numPages; i++) {
          const vp = (await doc.getPage(i + 1)).getViewport({ scale: 1 });
          added.push({ uid: uid(), src: src.id, idx: i, rot: 0, w: vp.width, h: vp.height, items: [] });
        }
      }
      if (!added.length) return;
      if (!fresh) snapshot();
      st = next;
      st.pages.push(...added);
      const signer = fresh && pendingTool === 'sign';
      if (fresh) { st.mode = pendingMode || (added.length > 1 && list.length > 1 ? 'pages' : 'edit'); st.tool = signer ? 'select' : pendingTool || 'select'; shell(); }
      else { st.dirty = true; }
      render();
      if (signer) signatureDialog();
    } catch (e) {
      console.error(e);
      O.toast('Impossible d’ouvrir ce fichier sur ce navigateur.');
    } finally { busy(); }
  }

  /* ---------- Annuler / rétablir ---------- */
  const state = () => JSON.stringify({ pages: st.pages, values: st.values });
  function snapshot() { st.undo.push(state()); if (st.undo.length > 60) st.undo.shift(); st.redo.length = 0; st.dirty = true; history(); }
  function restore(from, to) {
    if (!st[from].length) return;
    st[to].push(state());
    const s = JSON.parse(st[from].pop());
    st.pages = s.pages; st.values = s.values; st.sel = null; render();
  }
  function history() { const u = $('#peUndo'), r = $('#peRedo'); if (u) u.disabled = !st.undo.length; if (r) r.disabled = !st.redo.length; }

  /* ---------- Dessin d'une page (dans son orientation d'origine) ---------- */
  async function renderPage(page, scale, forms) {
    const src = st.sources[page.src];
    if (src.kind === 'img') {
      const c = canvasOf(page.w * scale, page.h * scale), x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      x.drawImage(src.canvas, src.box.x * scale, src.box.y * scale, src.box.w * scale, src.box.h * scale);
      return c;
    }
    const p = await src.doc.getPage(page.idx + 1), vp = p.getViewport({ scale });
    const c = canvasOf(vp.width, vp.height);
    await p.render({ canvas: c, viewport: vp, annotationMode: forms ? lib.pdfjs.AnnotationMode.ENABLE_FORMS : lib.pdfjs.AnnotationMode.ENABLE }).promise;
    return c;
  }

  /* ---------- Lignes de texte d'une page, pour la correction et la conversion ---------- */
  async function textLines(pdfPage, vp, hidden) {
    const tc = await pdfPage.getTextContent();
    let items = tc.items.filter(i => i.str && i.str.trim());
    if (hidden && hidden.rects.length) {
      // Nos ajouts sont écrits en dernier : tout ce qui précède et se trouve sous un cache est l’ancien texte.
      const own = items.length - hidden.added;
      items = items.filter((i, n) => {
        const x = i.transform[4] + i.width / 2, y = i.transform[5] + Math.hypot(i.transform[2], i.transform[3]) * .3;
        return n >= own || !hidden.rects.some(r => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]);
      });
    }
    const parts = items.map(i => {
      const t = lib.pdfjs.Util.transform(vp.transform, i.transform);
      const style = tc.styles[i.fontName] || {};
      let bold = false;
      try { const f = pdfPage.commonObjs.get(i.fontName); bold = !!(f.bold || f.black) || /bold|black|heavy/i.test(f.name || ''); } catch (e) { }
      return { str: i.str, x: t[4], base: t[5], size: Math.hypot(t[2], t[3]), w: i.width * vp.scale, flat: Math.abs(t[1]) < .01 && t[0] > 0, serif: style.fontFamily === 'serif', bold };
    }).filter(p => p.flat && p.size > 2);
    parts.sort((a, b) => a.base - b.base || a.x - b.x);
    const rows = [];
    parts.forEach(p => {
      const r = rows.find(r => Math.abs(r.base - p.base) < p.size * .3 && p.x - (r.x + r.w) < p.size * 1.4 && p.x >= r.x - 1);
      if (!r) return rows.push(Object.assign({}, p));
      const gap = p.x - (r.x + r.w);
      r.str += (gap > p.size * .15 && !/\s$/.test(r.str) && !/^\s/.test(p.str) ? ' ' : '') + p.str;
      r.w = Math.max(r.w, p.x + p.w - r.x); r.size = Math.max(r.size, p.size);
    });
    return rows.sort((a, b) => a.base - b.base || a.x - b.x);
  }

  /* Couleurs du fond et du texte relevées sur la page affichée. */
  function colorsAt(canvas, k, box) {
    const x = Math.max(0, Math.floor(box.x * k)), y = Math.max(0, Math.floor(box.y * k));
    const w = Math.max(1, Math.min(canvas.width - x, Math.ceil(box.w * k))), h = Math.max(1, Math.min(canvas.height - y, Math.ceil(box.h * k)));
    const d = canvas.getContext('2d').getImageData(x, y, w, h).data;
    const hex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
    const seen = new Map();
    for (let i = 0; i < w; i++) for (const j of [0, h - 1]) {
      const o = (j * w + i) * 4, key = (d[o] >> 4) + ',' + (d[o + 1] >> 4) + ',' + (d[o + 2] >> 4);
      const e = seen.get(key) || { n: 0, c: [d[o], d[o + 1], d[o + 2]] }; e.n++; seen.set(key, e);
    }
    const bg = [...seen.values()].sort((a, b) => b.n - a.n)[0].c;
    let fg = [0, 0, 0], far = -1;
    for (let o = 0; o < d.length; o += 4) {
      const dist = Math.abs(d[o] - bg[0]) + Math.abs(d[o + 1] - bg[1]) + Math.abs(d[o + 2] - bg[2]);
      if (dist > far) { far = dist; fg = [d[o], d[o + 1], d[o + 2]]; }
    }
    return { bg: hex(bg), fg: far < 40 ? '#111111' : hex(fg) };
  }

  /* ---------- Fabrication du PDF final ---------- */
  const winAnsi = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ');
  let replaced = false, covered = [];
  const clean = s => String(s).replace(/[    ]/g, ' ').replace(/[‐‑−]/g, '-').replace(/\t/g, '  ')
    .replace(/[^\n]/g, c => { const n = c.codePointAt(0); if ((n >= 32 && n < 127) || (n >= 160 && n < 256) || winAnsi.has(c)) return c; replaced = true; return '?'; });

  function applyValues(doc, values) {
    const PL = lib.PL;
    let form; try { form = doc.getForm(); } catch (e) { return null; }
    Object.entries(values || {}).forEach(([name, val]) => {
      try {
        const f = form.getField(name);
        if (f instanceof PL.PDFTextField) { f.setMaxLength(undefined); f.setText(clean(val)); }
        else if (f instanceof PL.PDFCheckBox) val ? f.check() : f.uncheck();
        else if (f instanceof PL.PDFRadioGroup) {
          const opts = f.getOptions();
          if (val) f.select(opts.includes(val) ? val : opts[+val] !== undefined ? opts[+val] : val);
        } else if (f instanceof PL.PDFDropdown || f instanceof PL.PDFOptionList) { if (val) f.select(val); }
      } catch (e) { console.warn('Champ non rempli', name, e); }
    });
    return form;
  }
  function flatten(form) {
    if (!form) return;
    try { if (form.getFields().length) form.flatten(); }
    catch (e) { console.warn(e); O.toast('Certains champs du formulaire n’ont pas pu être figés.'); }
  }

  const rgb = hex => lib.PL.rgb(...[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255));

  async function drawItems(out, target, page, fonts, images) {
    const hidden = { added: 0, rects: [] };
    if (!page.items.length) return hidden;
    const PL = lib.PL, src = st.sources[page.src];
    let conv = (x, y) => [x, page.h - y], r = 0;
    if (src.kind === 'pdf') {
      const vp = (await src.doc.getPage(page.idx + 1)).getViewport({ scale: 1 });
      conv = (x, y) => vp.convertToPdfPoint(x, y); r = vp.rotation;
    }
    const rect = (x, y, w, h, o) => {
      const a = conv(x, y), b = conv(x + w, y + h);
      target.drawRectangle(Object.assign({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), width: Math.abs(b[0] - a[0]), height: Math.abs(b[1] - a[1]) }, o));
    };
    const line = (x1, y1, x2, y2, color, t) => { const a = conv(x1, y1), b = conv(x2, y2); target.drawLine({ start: { x: a[0], y: a[1] }, end: { x: b[0], y: b[1] }, thickness: t, color, lineCap: PL.LineCapStyle.Round }); };
    for (const it of page.items) {
      if (it.type === 'cover') {
        rect(it.x, it.y, it.w, it.h, { color: rgb(it.color) });
        const a = conv(it.x, it.y), b = conv(it.x + it.w, it.y + it.h);
        hidden.rects.push([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]);
      }
      else if (it.type === 'mask') rect(it.x, it.y, it.w, it.h, { color: rgb(it.color) });
      else if (it.type === 'hl') rect(it.x, it.y, it.w, it.h, { color: rgb('#FFE14D'), opacity: .5, blendMode: PL.BlendMode.Multiply });
      else if (it.type === 'check' || it.type === 'cross') {
        const c = rgb(it.color), t = Math.max(1, it.w * .13);
        if (it.type === 'check') { line(it.x + it.w * .12, it.y + it.h * .55, it.x + it.w * .4, it.y + it.h * .82, c, t); line(it.x + it.w * .4, it.y + it.h * .82, it.x + it.w * .9, it.y + it.h * .18, c, t); }
        else { line(it.x + it.w * .18, it.y + it.h * .18, it.x + it.w * .82, it.y + it.h * .82, c, t); line(it.x + it.w * .82, it.y + it.h * .18, it.x + it.w * .18, it.y + it.h * .82, c, t); }
      } else if (it.type === 'img') {
        if (!images.has(it.data)) images.set(it.data, await out.embedPng(it.data));
        const p = conv(it.x, it.y + it.h);
        target.drawImage(images.get(it.data), { x: p[0], y: p[1], width: it.w, height: it.h, rotate: PL.degrees(r) });
      } else if (it.type === 'text') {
        const name = it.font === 'serif' ? (it.bold ? 'TimesRomanBold' : 'TimesRoman') : (it.bold ? 'HelveticaBold' : 'Helvetica');
        if (!fonts.has(name)) fonts.set(name, await out.embedFont(PL.StandardFonts[name]));
        clean(it.text).split('\n').forEach((s, i) => {
          if (!s.trim()) return;
          hidden.added++;
          const p = conv(it.x, it.y + it.size * (BASE + i * LINE));
          target.drawText(s, { x: p[0], y: p[1], size: it.size, font: fonts.get(name), color: rgb(it.color), rotate: PL.degrees(r) });
        });
      }
    }
    return hidden;
  }

  /* Remplace des pages par leur image : ce qui était masqué disparaît réellement du fichier. */
  async function rasterize(bytes, which, scale, quality) {
    const PL = lib.PL;
    const from = await PL.PDFDocument.load(bytes, { updateMetadata: false }), out = await PL.PDFDocument.create();
    const view = await openDoc(bytes);
    const keep = from.getPageIndices().filter(i => which && !which.has(i));
    const copies = keep.length ? await out.copyPages(from, keep) : [];
    for (let i = 0, j = 0; i < view.numPages; i++) {
      if (which && !which.has(i)) { out.addPage(copies[j++]); continue; }
      busy(`Page ${i + 1} sur ${view.numPages}…`);
      const p = await view.getPage(i + 1), one = p.getViewport({ scale: 1 }), vp = p.getViewport({ scale });
      const c = canvasOf(vp.width, vp.height);
      await p.render({ canvas: c, viewport: vp }).promise;
      const img = await out.embedJpg(await bytesOf(await toBlob(c, 'image/jpeg', quality)));
      out.addPage([one.width, one.height]).drawImage(img, { x: 0, y: 0, width: one.width, height: one.height });
    }
    view.destroy && view.destroy();
    return signer(out).save();
  }

  async function build(subset) {
    const PL = lib.PL, pages = subset || st.pages;
    replaced = false;
    covered = [];
    const masked = new Set(pages.map((p, i) => p.items.some(it => it.type === 'mask') ? i : -1).filter(i => i >= 0));
    const used = [...new Set(pages.map(p => p.src))].filter(id => st.sources[id].kind === 'pdf');
    const docs = {}, forms = {};
    for (const id of used) {
      docs[id] = await PL.PDFDocument.load(st.sources[id].bytes, { updateMetadata: false });
      forms[id] = applyValues(docs[id], st.values[id]);
    }
    const fonts = new Map(), images = new Map();
    // Un seul PDF dont les pages n'ont pas bougé : on le complète sur place (liens, signets et formulaire conservés).
    const inPlace = !subset && !masked.size && used.length === 1 && pages.length === docs[used[0]].getPageCount() && pages.every((p, i) => p.src === used[0] && p.idx === i);
    let out;
    if (inPlace) {
      out = docs[used[0]];
      if (st.flatten && Object.keys(st.values[used[0]] || {}).length) flatten(forms[used[0]]);
      for (let i = 0; i < pages.length; i++) {
        const target = out.getPage(i);
        covered.push(await drawItems(out, target, pages[i], fonts, images));
        if (pages[i].rot) target.setRotation(PL.degrees((target.getRotation().angle + pages[i].rot) % 360));
      }
    } else {
      out = await PL.PDFDocument.create();
      const copies = {};
      for (const id of used) {
        flatten(forms[id]);
        const list = pages.filter(p => p.src === id);
        const done = await out.copyPages(docs[id], list.map(p => p.idx));
        list.forEach((p, i) => copies[p.uid] = done[i]);
      }
      for (const page of pages) {
        const src = st.sources[page.src];
        let target;
        if (src.kind === 'img') {
          target = out.addPage([page.w, page.h]);
          const img = await out.embedJpg(src.bytes);
          target.drawImage(img, { x: src.box.x, y: page.h - src.box.y - src.box.h, width: src.box.w, height: src.box.h });
        } else target = out.addPage(copies[page.uid]);
        covered.push(await drawItems(out, target, page, fonts, images));
        if (page.rot) target.setRotation(PL.degrees((target.getRotation().angle + page.rot) % 360));
      }
    }
    let bytes = await signer(out).save();
    if (masked.size) bytes = await rasterize(bytes, masked, 2.2, .9);
    return bytes;
  }

  async function exporting(label, fn) {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    busy(label);
    try { await fn(); if (replaced) O.toast('Certains caractères spéciaux ont été remplacés par « ? ».'); }
    catch (e) { console.error(e); O.toast('L’opération a échoué sur ce fichier.'); }
    finally { busy(); }
  }
  const save = () => exporting('Création du PDF…', async () => {
    O.download(new Blob([await build()], { type: 'application/pdf' }), baseName() + '-modifie.pdf');
    st.dirty = false; O.toast('PDF téléchargé.');
  });

  /* ---------- Archive zip (sans compression), pour les images et le Word ---------- */
  const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  function zip(files, type) {
    const enc = new TextEncoder(), parts = [], central = [];
    let offset = 0;
    files.forEach(([name, data]) => {
      const d = typeof data === 'string' ? enc.encode(data) : data, n = enc.encode(name);
      let c = 0xFFFFFFFF; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8); c = (c ^ 0xFFFFFFFF) >>> 0;
      const head = (sig, extra) => { const b = new Uint8Array(extra ? 46 : 30), v = new DataView(b.buffer); v.setUint32(0, sig, true); let o = 4; if (extra) { v.setUint16(o, 20, true); o += 2; } v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint32(o + 4, 0, true); v.setUint32(o + 4, 0x00210000, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, d.length, true); v.setUint32(o + 18, d.length, true); v.setUint16(o + 22, n.length, true); if (extra) v.setUint32(42, offset, true); return b; };
      parts.push(head(0x04034b50), n, d);
      central.push(head(0x02014b50, true), n);
      offset += 30 + n.length + d.length;
    });
    const size = central.reduce((a, b) => a + b.length, 0);
    const end = new Uint8Array(22), v = new DataView(end.buffer);
    v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, offset, true);
    return new Blob([...parts, ...central, end], { type: type || 'application/zip' });
  }

  async function pageTexts(bytes) {
    const view = await openDoc(bytes), all = [];
    for (let i = 1; i <= view.numPages; i++) {
      const p = await view.getPage(i);
      // On lit la page dans le sens de la majorité de son texte, même si elle a été pivotée.
      const turns = {};
      (await p.getTextContent()).items.forEach(t => {
        if (!t.str.trim()) return;
        const r = ((Math.round(Math.atan2(t.transform[1], t.transform[0]) * 2 / Math.PI) % 4 + 4) % 4) * 90;
        turns[r] = (turns[r] || 0) + t.str.length;
      });
      await p.getOperatorList(); // charge les polices, pour reconnaître le gras
      const rotation = +(Object.keys(turns).sort((x, y) => turns[y] - turns[x])[0] || p.rotate);
      const vp = p.getViewport({ scale: 1, rotation });
      all.push({ vp: p.getViewport({ scale: 1 }), lines: await textLines(p, vp, covered[i - 1]) });
    }
    return all;
  }
  const xml = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function docx(texts) {
    const body = texts.map((pg, i) => {
      let prev = null;
      const ps = pg.lines.map(l => {
        const gap = prev === null ? 0 : Math.max(0, Math.min(36, (l.base - prev) - l.size * 1.35));
        prev = l.base;
        const indent = Math.max(0, Math.round((l.x - Math.min(...pg.lines.map(q => q.x))) * 20));
        return `<w:p><w:pPr><w:spacing w:before="${Math.round(gap * 20)}" w:after="0"/><w:ind w:left="${indent}"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="${l.serif ? 'Times New Roman' : 'Arial'}" w:hAnsi="${l.serif ? 'Times New Roman' : 'Arial'}"/>${l.bold ? '<w:b/>' : ''}<w:sz w:val="${Math.round(Math.max(6, l.size) * 2)}"/></w:rPr><w:t xml:space="preserve">${xml(l.str)}</w:t></w:r></w:p>`;
      }).join('');
      return (i ? '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' : '') + ps;
    }).join('');
    const vp = texts[0].vp, tw = n => Math.round(n * 20);
    return zip([
      ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
      ['word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="${tw(vp.width)}" w:h="${tw(vp.height)}"/><w:pgMar w:top="1000" w:right="1000" w:bottom="1000" w:left="1000"/></w:sectPr></w:body></w:document>`]
    ], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  }

  /* ---------- Markdown : titres, listes et tableaux retrouvés d'après la mise en page ---------- */
  const mdText = s => String(s).replace(/\s+/g, ' ').trim().replace(/[\\`*]/g, '\\$&').replace(/(^|\W)_|_(?=\W|$)/g, m => m.replace('_', '\\_')).replace(/<(?=[a-z\/!])/gi, '\\<').replace(/^([#>])/, '\\$1');
  function markdown(texts) {
    // La taille la plus répandue est celle du texte courant ; les plus grandes sont des titres.
    const count = {};
    texts.forEach(p => p.lines.forEach(l => { const k = Math.round(l.size * 2) / 2; count[k] = (count[k] || 0) + l.str.length; }));
    const body = +(Object.keys(count).sort((a, b) => count[b] - count[a])[0] || 11);
    const level = s => s >= body * 1.6 ? 1 : s >= body * 1.3 ? 2 : s >= body * 1.12 ? 3 : 0;
    return texts.map(pg => {
      const rows = [];
      pg.lines.forEach(l => {
        const r = rows[rows.length - 1];
        if (r && Math.abs(r[0].base - l.base) < l.size * .45) r.push(l); else rows.push([l]);
      });
      rows.forEach(r => r.sort((a, b) => a.x - b.x));
      const right = Math.max(1, ...pg.lines.map(l => l.x + l.w));
      const out = [];
      let prev = null;
      for (let i = 0; i < rows.length; i++) {
        // Un tableau : plusieurs rangées de suite faites de cases courtes, alignées en colonnes.
        let j = i; while (j < rows.length && rows[j].length > 1 && rows[j].every(c => c.str.length < 45)) j++;
        if (j - i > 1) {
          const cols = [];
          rows.slice(i, j).flat().sort((a, b) => a.x - b.x).forEach(c => {
            const col = cols[cols.length - 1];
            if (col && c.x <= col[1] + 2) col[1] = Math.max(col[1], c.x + c.w); else cols.push([c.x, c.x + c.w]);
          });
          if (cols.length > 1) {
            const line = r => '| ' + cols.map(col => r.filter(c => c.x + c.w / 2 >= col[0] && c.x + c.w / 2 <= col[1]).map(c => mdText(c.str).replace(/\|/g, '\\|')).join(' ')).join(' | ') + ' |';
            const table = rows.slice(i, j).map(line);
            table.splice(1, 0, '|' + ' --- |'.repeat(cols.length));
            out.push('', ...table, ''); prev = null; i = j - 1; continue;
          }
        }
        rows[i].forEach(l => {
          const h = l.str.length <= 120 ? level(l.size) : 0, raw = l.str.trim();
          const bullet = raw.match(/^[•▪◦‣·●■□➤►–—-]\s+(.*)$/), num = raw.match(/^(\d{1,3})[.)]\s+(.*)$/);
          const near = prev && l.base - prev.base > 0 && l.base - prev.base < l.size * 1.75 && Math.abs(prev.size - l.size) < 1;
          if (h) {
            // Un titre sur deux lignes reste un seul titre.
            if (near && prev.h === h) out[out.length - 1] += ' ' + mdText(raw);
            else out.push('', '#'.repeat(h) + ' ' + mdText(raw), '');
          } else if (bullet) out.push('- ' + mdText(bullet[1]));
          else if (num) out.push(num[1] + '. ' + mdText(num[2]));
          // Suite d'un paragraphe : la ligne précédente allait jusqu'au bout.
          else if (near && !prev.h && !l.bold === !prev.bold && !l.bold && prev.x + prev.w > right * .82) out[out.length - 1] += ' ' + mdText(raw);
          else {
            const t = l.bold ? '**' + mdText(raw) + '**' : mdText(raw);
            if (near && !prev.h && !prev.list) out[out.length - 1] += '  '; else out.push('');
            out.push(t);
          }
          prev = Object.assign({ h, list: !!(bullet || num) }, l);
        });
      }
      return out.join('\n');
    }).join('\n\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  const convert = {
    md: () => exporting('Conversion en Markdown…', async () => {
      const t = await pageTexts(await build());
      if (!t.some(p => p.lines.length)) return O.toast('Ce PDF ne contient pas de texte (document scanné) : rien à convertir.');
      O.download(new Blob([markdown(t)], { type: 'text/markdown;charset=utf-8' }), baseName() + '.md');
    }),
    word: () => exporting('Conversion en Word…', async () => {
      const t = await pageTexts(await build());
      if (!t.some(p => p.lines.length)) return O.toast('Ce PDF ne contient pas de texte (document scanné) : rien à convertir.');
      O.download(docx(t), baseName() + '.docx');
    }),
    txt: () => exporting('Extraction du texte…', async () => {
      const t = await pageTexts(await build());
      if (!t.some(p => p.lines.length)) return O.toast('Ce PDF ne contient pas de texte (document scanné) : rien à extraire.');
      O.download(new Blob(['﻿' + t.map(p => p.lines.map(l => l.str).join('\r\n')).join('\r\n\r\n')], { type: 'text/plain;charset=utf-8' }), baseName() + '.txt');
    }),
    images: type => exporting('Création des images…', async () => {
      const view = await openDoc(await build()), files = [];
      for (let i = 1; i <= view.numPages; i++) {
        busy(`Page ${i} sur ${view.numPages}…`);
        const p = await view.getPage(i), vp = p.getViewport({ scale: 2.2 }), c = canvasOf(vp.width, vp.height);
        await p.render({ canvas: c, viewport: vp }).promise;
        files.push([`${baseName()}-page-${i}.${type}`, await toBlob(c, type === 'png' ? 'image/png' : 'image/jpeg', .9)]);
      }
      if (files.length === 1) return O.download(files[0][1], files[0][0]);
      O.download(zip(await Promise.all(files.map(async f => [f[0], await bytesOf(f[1])]))), baseName() + '-images.zip');
    }),
    small: strong => exporting('Réduction du poids…', async () => {
      const full = await build();
      const small = await rasterize(full, null, strong ? 1.25 : 1.8, strong ? .55 : .75);
      if (small.length >= full.length * .95) return O.toast(`Ce PDF est déjà léger (${human(full.length)}) : le réduire ne ferait rien gagner.`);
      O.download(new Blob([small], { type: 'application/pdf' }), baseName() + '-leger.pdf');
      O.toast(`${human(full.length)} → ${human(small.length)}`);
    })
  };

  /* ---------- Signature ---------- */
  function signatureDialog() {
    const d = document.createElement('dialog');
    d.className = 'pe-sign';
    const saved = O.safeImg(S.get('signature', null)) || null;
    d.innerHTML = `<h2>Votre signature</h2>
      <div class="seg" role="radiogroup" aria-label="Façon de signer"><button type="button" role="radio" data-t="draw" aria-checked="true">Dessiner</button><button type="button" role="radio" data-t="type" aria-checked="false">Taper</button><button type="button" role="radio" data-t="file" aria-checked="false">Importer</button></div>
      ${saved ? `<button type="button" class="pe-saved" title="Utiliser ma signature mémorisée"><img src="${O.safeImg(saved)}" alt="Signature mémorisée"></button>` : ''}
      <div data-p="draw"><canvas width="900" height="330" aria-label="Signez ici"></canvas><p class="hint">Signez avec la souris ou le doigt.</p></div>
      <div data-p="type" hidden><input type="text" maxlength="60" placeholder="Prénom Nom" aria-label="Votre nom" value="${E((S.get('profil', {}).moi_nom) || '')}"><p class="pe-script"></p></div>
      <div data-p="file" hidden><input type="file" accept="image/*" aria-label="Image de votre signature"><p class="hint">Une photo sur papier blanc convient : le fond clair est retiré.</p></div>
      <label class="check"><input type="checkbox" id="peKeep"${saved ? ' checked' : ''}> Mémoriser sur cet appareil</label>
      <div class="pe-row"><button type="button" class="btn" data-a="clear">Effacer</button><span></span><button type="button" class="btn" data-a="no">Annuler</button><button type="button" class="btn primary" data-a="ok">Utiliser</button></div>`;
    document.body.appendChild(d);
    const cv = $('canvas', d), cx = cv.getContext('2d'), name = $('input[type=text]', d), script = $('.pe-script', d);
    let tab = 'draw', drawn = false, last = null, upload = null;
    cx.lineWidth = 6; cx.lineCap = cx.lineJoin = 'round'; cx.strokeStyle = '#101b4d';
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); last = at(e); cx.beginPath(); cx.moveTo(...last); cx.lineTo(last[0] + .1, last[1]); cx.stroke(); drawn = true; };
    cv.onpointermove = e => { if (!last) return; const p = at(e); cx.beginPath(); cx.moveTo(...last); cx.lineTo(...p); cx.stroke(); last = p; };
    cv.onpointerup = cv.onpointercancel = () => last = null;
    const preview = () => script.textContent = name.value; name.oninput = preview; preview();
    $('input[type=file]', d).onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      const img = await loadImage(await readURL(f)), k = Math.min(1, 900 / img.width), c = canvasOf(img.width * k, img.height * k), x = c.getContext('2d');
      x.drawImage(img, 0, 0, c.width, c.height);
      const px = x.getImageData(0, 0, c.width, c.height);
      for (let i = 0; i < px.data.length; i += 4) { const l = (px.data[i] + px.data[i + 1] + px.data[i + 2]) / 3; if (l > 170) px.data[i + 3] = 0; else if (l > 130) px.data[i + 3] = Math.min(px.data[i + 3], (170 - l) * 6); }
      x.putImageData(px, 0, 0); upload = c;
    };
    /* Recadre au plus juste autour du trait. */
    const trim = c => {
      const x = c.getContext('2d'), px = x.getImageData(0, 0, c.width, c.height).data;
      let a = c.width, b = c.height, r = 0, t = 0;
      for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) if (px[(j * c.width + i) * 4 + 3] > 20) { a = Math.min(a, i); b = Math.min(b, j); r = Math.max(r, i); t = Math.max(t, j); }
      if (r <= a || t <= b) return null;
      const o = canvasOf(r - a + 9, t - b + 9); o.getContext('2d').drawImage(c, a - 4, b - 4, o.width, o.height, 0, 0, o.width, o.height);
      return o;
    };
    const done = async data => {
      const img = await loadImage(data);
      if ($('#peKeep', d).checked) S.set('signature', data); else S.del('signature');
      st.stamp = { data, ratio: img.height / img.width, w: 160 }; setTool('stamp'); d.close();
      O.toast('Touchez la page à l’endroit où signer.');
    };
    d.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('pe-saved')) return done(saved);
      if (b.dataset.t) { tab = b.dataset.t; d.querySelectorAll('[data-t]').forEach(x => x.setAttribute('aria-checked', x === b)); d.querySelectorAll('[data-p]').forEach(p => p.hidden = p.dataset.p !== tab); return; }
      if (b.dataset.a === 'no') return d.close();
      if (b.dataset.a === 'clear') { cx.clearRect(0, 0, cv.width, cv.height); drawn = false; name.value = ''; preview(); upload = null; return; }
      if (b.dataset.a !== 'ok') return;
      let c = null;
      if (tab === 'draw' && drawn) c = trim(cv);
      else if (tab === 'type' && name.value.trim()) {
        await document.fonts.load('110px "O Vibes"');
        const t = canvasOf(1400, 260), x = t.getContext('2d');
        x.font = '130px "O Vibes", cursive'; x.fillStyle = '#101b4d'; x.textBaseline = 'middle'; x.fillText(name.value.trim(), 30, 130, 1340); c = trim(t);
      } else if (tab === 'file' && upload) c = trim(upload);
      if (!c) return O.toast('Ajoutez d’abord votre signature.');
      done(c.toDataURL('image/png'));
    });
    d.onclose = () => d.remove();
    d.showModal();
  }

  /* ---------- Interface ---------- */
  const ICON = {
    select: '<path d="M5 3l14 7-6 2-2 6z"/>', text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>', fix: '<path d="M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3M13 20h7"/>',
    check: '<path d="M4 13l5 5L20 6"/>', cross: '<path d="M6 6l12 12M18 6 6 18"/>', sign: '<path d="M3 17c3-1 5-11 7-11s0 10 2 10 2-4 4-4 1 4 5 2M3 21h18"/>',
    image: '<path d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9h.01"/>', date: '<path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5"/>',
    hl: '<path d="M9 14l-3 3v3h4l2-2M9 14l7-9 4 4-8 9zM14 21h7"/>', mask: '<path d="M4 6h16v12H4zM7 10h10M7 14h6"/>'
  };
  const icon = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
  const TOOLS = [
    ['select', 'Déplacer', 'Touchez un élément ajouté pour le déplacer, le redimensionner ou le supprimer.'],
    ['text', 'Texte', 'Touchez la page à l’endroit où écrire.'],
    ['fix', 'Corriger', 'Touchez une ligne encadrée pour la réécrire. La police est remplacée par une police proche ; l’ancien texte est recouvert mais reste dans le fichier.'],
    ['check', 'Coche', 'Touchez une case pour la cocher.'],
    ['cross', 'Croix', 'Touchez une case pour y mettre une croix.'],
    ['sign', 'Signature', ''],
    ['date', 'Date', 'Touchez la page pour poser la date du jour.'],
    ['image', 'Image', ''],
    ['hl', 'Surligner', 'Faites glisser sur le passage à surligner.'],
    ['mask', 'Masquer', 'Faites glisser sur la zone à cacher. À l’enregistrement, la page devient une image : le contenu masqué est réellement supprimé.']
  ];
  let host = null, seq = 0, pendingMode = null, pendingTool = null, defaut = null;

  function shell() {
    host.innerHTML = `<div class="pe">
      <div class="pe-top">
        <button type="button" class="btn sm" id="peClose">Fermer</button>
        <b class="pe-name">${E(st.name)}</b>
        <div class="pe-hist"><button type="button" class="icon" id="peUndo" aria-label="Annuler" title="Annuler">↶</button><button type="button" class="icon" id="peRedo" aria-label="Rétablir" title="Rétablir">↷</button></div>
        <button type="button" class="btn primary" id="peSave">Télécharger le PDF</button>
      </div>
      <div class="seg pe-modes" role="radiogroup" aria-label="Que faire">${[['edit', 'Écrire et signer'], ['pages', 'Pages'], ['convert', 'Convertir']].map(([id, n]) => `<button type="button" role="radio" data-mode="${id}" aria-checked="false">${n}</button>`).join('')}</div>
      <div class="pe-bar"></div>
      <div class="pe-body"></div>
      <input type="file" id="peAdd" accept="application/pdf,.pdf,image/*" multiple hidden>
      <input type="file" id="peImg" accept="image/*" hidden>
    </div>`;
    document.body.classList.add('pe-open');
    $('#peSave').onclick = save;
    $('#peUndo').onclick = () => restore('undo', 'redo');
    $('#peRedo').onclick = () => restore('redo', 'undo');
    $('#peClose').onclick = () => { if (st.dirty && !confirm('Fermer sans télécharger ? Vos modifications seront perdues.')) return; close(); };
    $('#peAdd').onchange = e => { const f = [...e.target.files]; e.target.value = ''; addFiles(f); };
    $('#peImg').onchange = async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      const img = await loadImage(await readURL(f)), k = Math.min(1, 1400 / Math.max(img.width, img.height)), c = canvasOf(img.width * k, img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      st.stamp = { data: c.toDataURL('image/png'), ratio: c.height / c.width, w: 200 }; setTool('stamp');
      O.toast('Touchez la page à l’endroit voulu.');
    };
    host.querySelector('.pe-modes').onclick = e => { const b = e.target.closest('[data-mode]'); if (!b) return; st.mode = b.dataset.mode; st.sel = null; render(); };
  }

  function close() {
    seq++; st = null; pendingMode = pendingTool = null;
    document.body.classList.remove('pe-open');
    start(host);
  }

  function setTool(t) {
    st.tool = t; st.sel = null;
    drawBar();
    host.querySelectorAll('.pe-page').forEach(el => { el.dataset.tool = t; drawItemsDom(el); if (t === 'fix') drawLines(el); else { const l = $('.pe-lines', el); if (l) l.innerHTML = ''; } });
  }

  function drawBar() {
    const bar = $('.pe-bar', host);
    if (st.mode === 'edit') {
      const sel = selected();
      const current = TOOLS.find(t => t[0] === st.tool);
      const hasFields = Object.values(st.sources).some(s => s.hasFields);
      bar.innerHTML = `<div class="pe-tools" role="toolbar" aria-label="Outils">${TOOLS.map(([id, n]) => `<button type="button" data-tool="${id}" aria-pressed="${st.tool === id || (id === 'sign' && st.tool === 'stamp')}">${icon(id)}<span>${n}</span></button>`).join('')}</div>
        <div class="pe-opts">
          <span class="swatches">${COLORS.map(c => `<button type="button" data-color="${c}" aria-label="Couleur ${c}" aria-pressed="${(sel && sel.color || st.color) === c}" style="background:${c}"></button>`).join('')}</span>
          <span class="pe-size"><button type="button" class="icon" data-size="-1" aria-label="Plus petit">A−</button><b>${Math.round(sel && sel.size || st.size)}</b><button type="button" class="icon" data-size="1" aria-label="Plus grand">A+</button></span>
          ${sel ? '<button type="button" class="btn sm" data-del>Supprimer l’élément</button>' : ''}
          ${hasFields ? `<label class="check"><input type="checkbox" id="peFlat"${st.flatten ? ' checked' : ''}> Figer le formulaire rempli</label>` : ''}
        </div>
        <p class="hint">${current ? current[2] : 'Touchez la page à l’endroit voulu.'}</p>`;
    } else if (st.mode === 'pages') {
      const n = st.pages.filter(p => p.picked).length;
      bar.innerHTML = `<div class="pe-opts"><button type="button" class="btn primary sm" data-add>Ajouter des PDF ou des images</button>
        <button type="button" class="btn sm" data-extract ${n ? '' : 'disabled'}>Extraire la sélection${n ? ' (' + n + ')' : ''}</button>
        <button type="button" class="btn sm" data-remove ${n && n < st.pages.length ? '' : 'disabled'}>Supprimer la sélection</button></div>
        <p class="hint">Faites glisser les pages, ou utilisez les flèches. Cochez-en pour les extraire ou les supprimer.</p>`;
    } else bar.innerHTML = '';
    bar.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tool) {
        if (b.dataset.tool === 'sign') return signatureDialog();
        if (b.dataset.tool === 'image') return $('#peImg').click();
        return setTool(b.dataset.tool);
      }
      if (b.dataset.color) { const it = selected(); st.color = b.dataset.color; if (it && 'color' in it) { snapshot(); it.color = b.dataset.color; refresh(); } return drawBar(); }
      if (b.dataset.size) {
        const it = selected(), d = +b.dataset.size;
        if (it) { snapshot(); if (it.type === 'text') it.size = Math.max(5, Math.min(96, Math.round(it.size) + d)); else { const k = d > 0 ? 1.12 : .89; it.w *= k; it.h *= k; } refresh(); }
        else st.size = Math.max(5, Math.min(96, st.size + d));
        return drawBar();
      }
      if (b.hasAttribute('data-del')) return removeItem(st.sel);
      if (b.hasAttribute('data-add')) return $('#peAdd').click();
      if (b.hasAttribute('data-remove')) { snapshot(); st.pages = st.pages.filter(p => !p.picked); return render(); }
      if (b.hasAttribute('data-extract')) return exporting('Extraction…', async () => {
        O.download(new Blob([await build(st.pages.filter(p => p.picked))], { type: 'application/pdf' }), baseName() + '-extrait.pdf');
      });
    };
    const flat = $('#peFlat', bar); if (flat) flat.onchange = () => st.flatten = flat.checked;
    history();
  }

  function render() {
    if (!st || !$('.pe', host)) return;
    host.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-checked', b.dataset.mode === st.mode));
    drawBar();
    const body = $('.pe-body', host), top = window.scrollY;
    const run = ++seq;
    body.className = 'pe-body pe-' + st.mode;
    if (st.mode === 'edit') viewEdit(body, run);
    else if (st.mode === 'pages') viewPages(body, run);
    else viewConvert(body);
    window.scrollTo(0, top);
  }

  function viewConvert(body) {
    const card = (k, ic, t, d) => `<button type="button" class="tool" data-conv="${k}" style="--c:#4B36E3"><span class="ico">${O.icon(ic)}</span><span><b>${t}</b><small>${d}</small></span></button>`;
    body.innerHTML = `<div class="tools">
      ${card('word', 'lettre-motivation', 'Word (.docx)', 'Le texte, avec tailles et gras. La mise en page complexe et les images ne sont pas reprises.')}
      ${card('md', 'contrat-vente', 'Markdown (.md)', 'Pour les IA et la prise de notes : titres, listes et tableaux retrouvés.')}
      ${card('jpg', 'affiche-menu', 'Images JPG', 'Une image par page, dans un zip s’il y en a plusieurs.')}
      ${card('png', 'photos-pdf', 'Images PNG', 'Plus nettes, plus lourdes.')}
      ${card('txt', 'contrat-travail', 'Texte seul (.txt)', 'Pour copier le contenu ailleurs.')}
      ${card('small', 'recu-paiement', 'PDF plus léger', 'Pour l’e-mail. Les pages deviennent des images : le texte n’est plus sélectionnable.')}
      ${card('tiny', 'recu-paiement', 'PDF très léger', 'Compression plus forte, image moins nette.')}
    </div>`;
    body.onclick = e => {
      const b = e.target.closest('[data-conv]'); if (!b) return;
      const k = b.dataset.conv;
      if (k === 'word' || k === 'md' || k === 'txt') convert[k]();
      else if (k === 'jpg' || k === 'png') convert.images(k);
      else convert.small(k === 'tiny');
    };
  }

  function viewPages(body, run) {
    body.onclick = null;
    body.innerHTML = `<ol class="pe-grid">${st.pages.map((p, i) => `<li draggable="true" data-uid="${p.uid}" class="${p.picked ? 'on' : ''}">
      <div class="pe-thumb"></div>
      <label><input type="checkbox" ${p.picked ? 'checked' : ''}> Page ${i + 1}</label>
      <div><button type="button" data-a="left" aria-label="Avancer la page" ${i ? '' : 'disabled'}>◀</button><button type="button" data-a="rot" aria-label="Pivoter la page">⟳</button><button type="button" data-a="del" aria-label="Supprimer la page" ${st.pages.length > 1 ? '' : 'disabled'}>✕</button><button type="button" data-a="right" aria-label="Reculer la page" ${i < st.pages.length - 1 ? '' : 'disabled'}>▶</button></div></li>`).join('')}</ol>`;
    const grid = $('.pe-grid', body);
    const move = (from, to) => { if (to < 0 || to >= st.pages.length || from === to) return; snapshot(); st.pages.splice(to, 0, st.pages.splice(from, 1)[0]); render(); };
    const indexOf = el => st.pages.findIndex(p => p.uid === el.closest('li').dataset.uid);
    grid.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const i = indexOf(b), a = b.dataset.a;
      if (a === 'left') move(i, i - 1);
      else if (a === 'right') move(i, i + 1);
      else if (a === 'rot') { snapshot(); st.pages[i].rot = (st.pages[i].rot + 90) % 360; render(); }
      else if (a === 'del') { snapshot(); st.pages.splice(i, 1); render(); }
    };
    grid.onchange = e => { const i = indexOf(e.target); st.pages[i].picked = e.target.checked; e.target.closest('li').classList.toggle('on', e.target.checked); drawBar(); };
    let drag = null;
    grid.ondragstart = e => { const li = e.target.closest('li'); if (!li) return; drag = indexOf(li); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', li.dataset.uid); };
    grid.ondragover = e => { if (drag !== null && e.target.closest('li')) e.preventDefault(); };
    grid.ondrop = e => { const li = e.target.closest('li'); if (drag === null || !li) return; e.preventDefault(); e.stopPropagation(); const to = indexOf(li); const from = drag; drag = null; move(from, to); };
    grid.ondragend = () => drag = null;
    (async () => {
      for (const p of st.pages.slice()) {
        if (run !== seq) return;
        const c = await renderPage(p, 190 / Math.max(p.w, p.h));
        const slot = grid.querySelector(`li[data-uid="${p.uid}"] .pe-thumb`);
        if (run !== seq || !slot) return;
        c.style.transform = `rotate(${p.rot}deg)`; slot.appendChild(c);
      }
    })();
  }

  /* --- Mode écriture --- */
  const pageOf = el => st.pages.find(p => p.uid === el.dataset.uid);
  const selected = () => { if (!st.sel) return null; for (const p of st.pages) { const it = p.items.find(i => i.id === st.sel); if (it) return it; } return null; };
  const refresh = () => host.querySelectorAll('.pe-page').forEach(drawItemsDom);

  function removeItem(id) {
    snapshot();
    st.pages.forEach(p => { const it = p.items.find(i => i.id === id); if (it) p.items = p.items.filter(i => i.id !== id && i.id !== it.cover); });
    st.sel = null; refresh(); drawBar();
  }

  function viewEdit(body, run) {
    body.onclick = null;
    const avail = Math.min(900, body.clientWidth || host.clientWidth) - 4;
    body.innerHTML = '';
    const io = new IntersectionObserver(entries => entries.forEach(en => { if (en.isIntersecting) { io.unobserve(en.target); paint(en.target, run); } }), { rootMargin: '600px' });
    st.pages.forEach((p, i) => {
      const side = p.rot % 180 !== 0, vw = side ? p.h : p.w, vh = side ? p.w : p.h;
      const k = Math.min(1.6, avail / vw);
      const el = document.createElement('div');
      el.className = 'pe-page'; el.dataset.uid = p.uid; el.dataset.k = k; el.dataset.tool = st.tool;
      el.style.width = vw * k + 'px'; el.style.height = vh * k + 'px';
      el.setAttribute('aria-label', 'Page ' + (i + 1));
      const W = p.w * k, H = p.h * k;
      const turn = { 0: '', 90: `translate(${H}px,0) rotate(90deg)`, 180: `translate(${W}px,${H}px) rotate(180deg)`, 270: `translate(0,${W}px) rotate(270deg)` }[p.rot];
      el.innerHTML = `<div class="pe-sheet" style="width:${W}px;height:${H}px;transform:${turn}"><div class="pe-lines"></div><div class="pe-fields"></div><div class="pe-items"></div></div>`;
      body.appendChild(el);
      drawItemsDom(el);
      wire(el);
      io.observe(el);
    });
  }

  async function paint(el, run) {
    const p = pageOf(el); if (!p) return;
    const k = +el.dataset.k, dpr = Math.min(2, g.devicePixelRatio || 1);
    const src = st.sources[p.src];
    let annots = [];
    if (src.kind === 'pdf') annots = (await (await src.doc.getPage(p.idx + 1)).getAnnotations()).filter(a => a.subtype === 'Widget' && a.fieldName && !a.pushButton && a.fieldType !== 'Sig');
    const c = await renderPage(p, k * dpr, annots.length > 0);
    if (run !== seq) return;
    c.className = 'pe-canvas'; c.style.width = p.w * k + 'px'; c.style.height = p.h * k + 'px';
    el.firstElementChild.prepend(c);
    if (annots.length) { if (!src.hasFields) { src.hasFields = true; drawBar(); } await drawFields(el, p, annots); }
    if (st && st.tool === 'fix') drawLines(el);
  }

  async function drawFields(el, p, annots) {
    const src = st.sources[p.src], k = +el.dataset.k;
    const vp = (await src.doc.getPage(p.idx + 1)).getViewport({ scale: 1 });
    const values = () => st.values[p.src] || {};
    const layer = $('.pe-fields', el);
    annots.forEach(a => {
      const r = [...vp.convertToViewportPoint(a.rect[0], a.rect[1]), ...vp.convertToViewportPoint(a.rect[2], a.rect[3])];
      const x = Math.min(r[0], r[2]) * k, y = Math.min(r[1], r[3]) * k, w = Math.abs(r[2] - r[0]) * k, h = Math.abs(r[3] - r[1]) * k;
      const name = a.fieldName, cur = name in values() ? values()[name] : a.fieldValue;
      let f;
      if (a.fieldType === 'Btn') {
        f = document.createElement('input'); f.type = a.radioButton ? 'radio' : 'checkbox'; f.name = p.src + name;
        if (a.radioButton) { f.value = a.buttonValue; f.checked = String(cur) === String(a.buttonValue); }
        else f.checked = name in values() ? !!values()[name] : !!cur && cur !== 'Off';
      } else if (a.fieldType === 'Ch') {
        f = document.createElement('select');
        f.innerHTML = '<option value=""></option>' + (a.options || []).map(o => `<option value="${E(o.exportValue)}">${E(o.displayValue)}</option>`).join('');
        f.value = Array.isArray(cur) ? cur[0] || '' : cur || '';
      } else {
        f = document.createElement(a.multiLine ? 'textarea' : 'input');
        f.value = cur || ''; if (a.maxLen) f.maxLength = a.maxLen;
      }
      f.setAttribute('aria-label', a.alternativeText || name);
      f.disabled = !!a.readOnly;
      f.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;font-size:${Math.max(7, Math.min(a.multiLine ? 11 : 13, h / k * .65)) * k}px`;
      let touched = false;
      const store = () => {
        if (!touched) { snapshot(); touched = true; }
        (st.values[p.src] = st.values[p.src] || {})[name] = f.type === 'checkbox' ? f.checked : f.value;
      };
      f.oninput = f.onchange = store;
      f.onblur = () => touched = false;
      layer.appendChild(f);
    });
  }

  async function drawLines(el) {
    const p = pageOf(el), layer = $('.pe-lines', el);
    if (!p || !layer || !$('.pe-canvas', el)) return;
    const src = st.sources[p.src];
    layer.innerHTML = '';
    if (src.kind !== 'pdf') return;
    const k = +el.dataset.k;
    const pg = await src.doc.getPage(p.idx + 1);
    const lines = await textLines(pg, pg.getViewport({ scale: 1 }));
    if (!st || st.tool !== 'fix' || !el.isConnected) return;
    if (!lines.length) { layer.innerHTML = '<p class="pe-none">Aucun texte à corriger sur cette page (document scanné). Utilisez « Masquer » puis « Texte ».</p>'; return; }
    lines.forEach(l => {
      const box = { x: l.x - 1, y: l.base - l.size * .95, w: l.w + 2, h: l.size * 1.25 };
      if (p.items.some(i => i.type === 'cover' && Math.abs(i.x - box.x) < 1 && Math.abs(i.y - box.y) < 1)) return;
      const b = document.createElement('button');
      b.type = 'button'; b.title = 'Corriger : ' + l.str; b.setAttribute('aria-label', 'Corriger la ligne : ' + l.str);
      b.style.cssText = `left:${box.x * k}px;top:${box.y * k}px;width:${box.w * k}px;height:${box.h * k}px`;
      b.onclick = e => {
        e.stopPropagation();
        const canvas = $('.pe-canvas', el), col = colorsAt(canvas, canvas.width / p.w, box);
        snapshot();
        const cover = Object.assign({ id: uid(), type: 'cover', color: col.bg }, box);
        const text = { id: uid(), type: 'text', x: l.x, y: l.base - l.size * BASE, size: Math.round(l.size * 10) / 10, font: l.serif ? 'serif' : 'sans', bold: l.bold, color: col.fg, text: l.str, cover: cover.id };
        p.items.push(cover, text);
        st.sel = text.id; b.remove(); drawItemsDom(el); drawBar(); focusText(el, text.id);
      };
      layer.appendChild(b);
    });
  }

  function focusText(el, id) {
    const t = el.querySelector(`[data-id="${id}"] .pe-txt`);
    if (!t) return;
    t.focus();
    const r = document.createRange(); r.selectNodeContents(t); r.collapse(false);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  }

  function drawItemsDom(el) {
    const p = pageOf(el), layer = $('.pe-items', el); if (!p) return;
    const k = +el.dataset.k;
    layer.innerHTML = '';
    p.items.forEach(it => {
      const d = document.createElement('div');
      d.className = 'pe-it pe-' + it.type + (st.sel === it.id ? ' on' : '');
      d.dataset.id = it.id;
      d.style.left = it.x * k + 'px'; d.style.top = it.y * k + 'px';
      if (it.type === 'text') {
        const t = document.createElement('div');
        t.className = 'pe-txt'; t.setAttribute('contenteditable', 'plaintext-only'); if (t.contentEditable !== 'plaintext-only') t.setAttribute('contenteditable', 'true');
        t.setAttribute('role', 'textbox'); t.setAttribute('aria-label', 'Texte ajouté'); t.spellcheck = false;
        t.style.cssText = `font:${it.bold ? 700 : 400} ${it.size * k}px/${LINE} ${it.font === 'serif' ? "'Times New Roman',Times,serif" : 'Helvetica,Arial,sans-serif'};color:${it.color}`;
        t.textContent = it.text;
        let before = null;
        t.onfocus = () => { before = state(); if (st.sel !== it.id) { st.sel = it.id; layer.querySelectorAll('.pe-it').forEach(x => x.classList.toggle('on', x === d)); drawBar(); } };
        t.oninput = () => { if (before) { st.undo.push(before); st.redo.length = 0; before = null; history(); } it.text = t.innerText.replace(/\n$/, ''); st.dirty = true; };
        t.onblur = () => { if (!it.text && !it.cover && st && p.items.includes(it)) { p.items = p.items.filter(x => x !== it); d.remove(); if (st.sel === it.id) { st.sel = null; drawBar(); } } };
        d.appendChild(t);
      } else {
        d.style.width = it.w * k + 'px'; d.style.height = it.h * k + 'px';
        if (it.type === 'img') d.innerHTML = `<img src="${O.safeImg(it.data)}" alt="">`;
        else if (it.type === 'check' || it.type === 'cross') d.innerHTML = `<svg viewBox="0 0 24 24" style="color:${it.color}"><path d="${it.type === 'check' ? 'M3 13l7 7L22 4' : 'M4 4l16 16M20 4 4 20'}" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg>`;
        else if (it.type === 'cover' || it.type === 'mask') d.style.background = it.color;
      }
      if (st.sel === it.id && it.type !== 'cover') {
        d.insertAdjacentHTML('beforeend', `<span class="pe-move" title="Déplacer">✥</span><button type="button" class="pe-x" aria-label="Supprimer">✕</button>${it.type === 'text' ? '' : '<span class="pe-grow" title="Redimensionner"></span>'}`);
      }
      layer.appendChild(d);
    });
  }

  function wire(el) {
    const point = e => {
      const p = pageOf(el), r = el.getBoundingClientRect(), k = +el.dataset.k;
      const X = (e.clientX - r.left) / k, Y = (e.clientY - r.top) / k;
      return { 0: [X, Y], 90: [Y, p.h - X], 180: [p.w - X, p.h - Y], 270: [p.w - Y, X] }[p.rot];
    };
    el.addEventListener('pointerdown', e => {
      if (e.button > 0 || e.target.closest('.pe-fields, .pe-lines')) return;
      const p = pageOf(el), k = +el.dataset.k, [x, y] = point(e);
      if (e.target.closest('.pe-x')) { e.preventDefault(); return removeItem(st.sel); }
      const node = e.target.closest('.pe-it');
      let it = node && p.items.find(i => i.id === node.dataset.id);
      // Glisser un élément existant (déplacement ou redimensionnement).
      const grow = e.target.closest('.pe-grow'), mover = e.target.closest('.pe-move');
      if (it && it.type !== 'cover') {
        if (it.type === 'text' && !mover && st.tool !== 'select') return; // édition du texte
        e.preventDefault();
        if (st.sel !== it.id) { st.sel = it.id; refresh(); drawBar(); }
        return drag(e, it, grow ? 'grow' : 'move', [x, y]);
      }
      const t = st.tool;
      if (t === 'hl' || t === 'mask') {
        e.preventDefault(); snapshot();
        it = { id: uid(), type: t, x, y, w: 1, h: 1, color: t === 'mask' ? (st.color === '#111111' || st.color === '#FFFFFF' ? st.color : '#111111') : '#FFE14D' };
        p.items.push(it);
        return drag(e, it, 'draw', [x, y]);
      }
      if (t === 'select' || t === 'fix') { if (st.sel) { st.sel = null; refresh(); drawBar(); } return; }
      // Poser un nouvel élément : on attend le relâchement, pour laisser défiler la page au doigt.
      const sx = e.clientX, sy = e.clientY;
      const up = u => {
        el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', cancel);
        if (Math.hypot(u.clientX - sx, u.clientY - sy) > 8) return;
        place(el, p, x, y);
      };
      const cancel = () => { el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', cancel); };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', cancel);
    });

    function drag(e, it, kind, from) {
      const start = Object.assign({}, it), id = e.pointerId;
      let moved = false;
      el.setPointerCapture(id);
      const move = m => {
        const [x, y] = point(m), dx = x - from[0], dy = y - from[1];
        if (!moved && Math.hypot(dx, dy) < 1.5) return;
        if (!moved && kind !== 'draw') snapshot();
        moved = true;
        if (kind === 'move') { it.x = start.x + dx; it.y = start.y + dy; }
        else if (kind === 'grow') { it.w = Math.max(8, start.w + dx); it.h = it.type === 'mask' || it.type === 'hl' ? Math.max(6, start.h + dy) : it.w * start.h / start.w; }
        else { it.x = Math.min(from[0], x); it.y = Math.min(from[1], y); it.w = Math.abs(dx); it.h = Math.abs(dy); }
        drawItemsDom(el);
      };
      const up = () => {
        el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
        if (kind === 'draw') {
          const p = pageOf(el);
          if (it.w < 4 || it.h < 4) p.items = p.items.filter(i => i !== it);
          else st.sel = it.id;
          drawItemsDom(el); drawBar();
        }
      };
      el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    }
  }

  function place(el, p, x, y) {
    const t = st.tool;
    let it = null;
    if (t === 'text' || t === 'date') {
      const now = new Date();
      it = { id: uid(), type: 'text', x, y: y - st.size * .6, size: st.size, font: 'sans', bold: false, color: st.color === '#FFFFFF' ? '#111111' : st.color, text: t === 'date' ? now.toLocaleDateString('fr-FR') : '' };
    } else if (t === 'check' || t === 'cross') {
      const s = st.size * 1.1;
      it = { id: uid(), type: t, x: x - s / 2, y: y - s / 2, w: s, h: s, color: st.color === '#FFFFFF' ? '#111111' : st.color };
    } else if (t === 'stamp' && st.stamp) {
      const w = Math.min(st.stamp.w, p.w * .6), h = w * st.stamp.ratio;
      it = { id: uid(), type: 'img', x: x - w / 2, y: y - h / 2, w, h, data: st.stamp.data };
    }
    if (!it) return;
    snapshot(); p.items.push(it); st.sel = it.id;
    if (t === 'stamp') { st.tool = 'select'; host.querySelectorAll('.pe-page').forEach(x => x.dataset.tool = 'select'); }
    refresh(); drawBar();
    if (t === 'text') focusText(el, it.id);
  }

  /* ---------- Écran d'accueil de l'éditeur ---------- */
  const TASKS = [
    { ic: 'procuration', t: 'Remplir et signer', d: 'Formulaire, contrat à signer, cases à cocher.', mode: 'edit', tool: 'text' },
    { ic: 'contrat-travail', t: 'Corriger un texte', d: 'Réécrire une ligne, masquer un passage.', mode: 'edit', tool: 'fix' },
    { ic: 'etat-des-lieux', t: 'Organiser et réunir', d: 'Déplacer, pivoter, supprimer, assembler.', mode: 'pages' },
    { ic: 'lettre-motivation', t: 'Convertir', d: 'En Word, Markdown, images ou texte, ou réduire le poids.', mode: 'convert' }
  ];
  function start(main) {
    host = main;
    // Page dédiée (compresser-pdf, signer-pdf…) : titre, texte et fonction ouverte par défaut viennent de la page.
    const d = document.body.dataset, tache = d.peMode ? { mode: d.peMode, tool: d.peTool || null } : null;
    const images = d.peImages === '1', plusieurs = d.peMode === 'pages';
    main.innerHTML = `<div class="wrap page-text pe-start"><h1>${O.esc(d.peTitre || 'Modifier et convertir un PDF')}</h1>
      <p>${O.esc(d.peIntro || 'Signez, remplissez, corrigez, réorganisez.')} Tout se passe sur votre appareil : <strong>votre fichier n’est envoyé nulle part</strong>.</p>
      <div class="pe-drop" tabindex="0" role="button" aria-label="${images ? 'Choisir des images' : 'Choisir un PDF ou des images'}">${O.icon('editeur-pdf')}<b>${images ? 'Déposez vos images ici' : plusieurs ? 'Déposez vos PDF ici' : 'Déposez un PDF ici'}</b><span>ou touchez pour choisir un fichier (PDF ou images)</span></div>
      ${tache ? '<h2 class="pe-autres">Autres actions sur un PDF</h2>' : ''}<div class="tools">${TASKS.map((k, i) => `<button type="button" class="tool" data-task="${i}" style="--c:#4B36E3"><span class="ico">${O.icon(k.ic)}</span><span><b>${k.t}</b><small>${k.d}</small></span></button>`).join('')}</div>
      <input type="file" id="peOpen" accept="application/pdf,.pdf,image/*" multiple hidden aria-label="Choisir des fichiers PDF ou des images">
      <p class="hint">Les PDF protégés par mot de passe ne sont pas pris en charge. Un nom tapé ou dessiné n’est pas une signature électronique certifiée. Vérifiez toujours le fichier obtenu.</p>
      <p class="hint">Affichage par <a href="${root}vendor/pdfjs/LICENSE">pdf.js</a> (Mozilla, Apache 2.0), écriture par <a href="${root}vendor/pdf-lib/LICENSE.md">pdf-lib</a> (MIT), hébergés par ce site.</p></div>`;
    const input = $('#peOpen', main), drop = $('.pe-drop', main);
    const pick = (mode, tool) => {
      if (location.protocol === 'file:') return O.toast('L’éditeur PDF fonctionne une fois le site mis en ligne, ou avec le serveur local.');
      pendingMode = mode || null; pendingTool = tool || null; input.click();
    };
    defaut = tache;
    input.onchange = () => { const f = [...input.files]; input.value = ''; addFiles(f); };
    drop.onclick = () => tache ? pick(tache.mode, tache.tool) : pick();
    drop.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tache ? pick(tache.mode, tache.tool) : pick(); } };
    main.querySelectorAll('[data-task]').forEach(b => b.onclick = () => { const k = TASKS[b.dataset.task]; pick(k.mode, k.tool); });
  }

  /* Glisser-déposer des fichiers, et garde-fou avant de quitter. */
  addEventListener('dragover', e => { if (host && [...(e.dataTransfer.types || [])].includes('Files')) e.preventDefault(); });
  addEventListener('drop', e => { if (!host || !e.dataTransfer.files.length) return; e.preventDefault(); if (!st) { pendingMode = defaut ? defaut.mode : null; pendingTool = defaut ? defaut.tool : null; } addFiles(e.dataTransfer.files); });
  addEventListener('beforeunload', e => { if (st && st.dirty) { e.preventDefault(); e.returnValue = ''; } });
  addEventListener('keydown', e => {
    if (!st || e.target.matches('input, textarea, select, [contenteditable]')) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? restore('redo', 'undo') : restore('undo', 'redo'); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && st.sel && st.mode === 'edit') { e.preventDefault(); removeItem(st.sel); }
  });

  O.pdfEditor = start;
})(window);
