/* Outilys — export PDF vectoriel, écrit pour ce site : lit la mise en page affichée
   et la redessine dans un PDF (texte sélectionnable, polices incorporées). */
(function (g) {
  'use strict';
  const O = g.O;

  // famille CSS -> [normal, gras, italique, gras italique]
  const FONTS = {
    'O Sans': ['OpenSans_Regular', 'OpenSans_Bold', 'OpenSans_Italic', 'OpenSans_BoldItalic'],
    'O Serif': ['Merriweather_Regular', 'Merriweather_Bold', 'Merriweather_Italic', 'Merriweather_BoldItalic'],
    'O Mono': ['RobotoMono_Regular', 'RobotoMono_Bold'],
    'O Condensed': ['RobotoCondensed_Regular', 'RobotoCondensed_Bold'],
    'O Lora': ['Lora_Regular'],
    'O Vibes': ['GreatVibes_Regular'],
    'O Dancing': ['DancingScript_Regular'],
    'O Quicksand': ['Quicksand_Regular'],
    'O Comfortaa': ['Comfortaa_Regular', 'Comfortaa_Bold'],
    'O Righteous': ['Righteous_Regular'],
    'O Playball': ['Playball_Regular'],
    'O Lobster': ['Lobster_Regular'],
    'O Poiret': ['PoiretOne_Regular'],
    'O Hand': ['PatrickHand_Regular'],
    'O Limelight': ['Limelight_Regular'],
    'O Pirata': ['PirataOne_Regular']
  };
  O.FONTS = FONTS;

  O.fontCSS = base => Object.entries(FONTS).map(([fam, files]) => files.map((f, i) =>
    `@font-face{font-family:'${fam}';src:url('${base}assets/fonts/${f}.ttf') format('truetype');font-weight:${i % 2 ? 700 : 400};font-style:${i > 1 ? 'italic' : 'normal'};font-display:block}`).join('')).join('');

  const cache = {};
  async function loadFont(file) {
    if (cache[file]) return cache[file];
    const res = await fetch((document.body.dataset.root || '') + 'assets/fonts/' + file + '.ttf');
    if (!res.ok) throw new Error('Police introuvable : ' + file);
    const buf = await res.arrayBuffer();
    const d = new DataView(buf), tables = {};
    for (let i = 0, n = d.getUint16(4); i < n; i++) {
      const o = 12 + i * 16;
      tables[String.fromCharCode(...new Uint8Array(buf, o, 4))] = { off: d.getUint32(o + 8), len: d.getUint32(o + 12) };
    }
    const head = tables.head.off, hhea = tables.hhea.off, hmtx = tables.hmtx.off, cmap = tables.cmap.off;
    const upm = d.getUint16(head + 18), nH = d.getUint16(hhea + 34);
    let best = null, rank = -1;
    for (let i = 0, n = d.getUint16(cmap + 2); i < n; i++) {
      const pid = d.getUint16(cmap + 4 + i * 8), off = cmap + d.getUint32(cmap + 8 + i * 8), fmt = d.getUint16(off);
      const r = fmt === 12 ? 3 : fmt === 4 ? (pid === 3 ? 2 : 1) : -1;
      if (r > rank) { rank = r; best = { off, fmt }; }
    }
    const map = new Map();
    if (best.fmt === 12) {
      for (let i = 0, n = d.getUint32(best.off + 12); i < n; i++) {
        const o = best.off + 16 + i * 12, a = d.getUint32(o), b = d.getUint32(o + 4), gid = d.getUint32(o + 8);
        for (let c = a; c <= b; c++) map.set(c, gid + c - a);
      }
    } else {
      const o = best.off, seg = d.getUint16(o + 6) / 2;
      for (let i = 0; i < seg; i++) {
        const end = d.getUint16(o + 14 + i * 2), start = d.getUint16(o + 16 + seg * 2 + i * 2);
        const delta = d.getInt16(o + 16 + seg * 4 + i * 2), roPos = o + 16 + seg * 6 + i * 2, ro = d.getUint16(roPos);
        for (let c = start; c <= end && c !== 0xffff; c++) {
          let gid = ro ? d.getUint16(roPos + ro + (c - start) * 2) : c;
          if (!ro || gid) gid = (gid + delta) & 0xffff;
          if (gid) map.set(c, gid);
        }
      }
    }
    const width = gid => d.getUint16(hmtx + Math.min(gid, nH - 1) * 4) * 1000 / upm;
    return cache[file] = {
      file, buf, map, width,
      asc: d.getInt16(hhea + 4) / upm, desc: -d.getInt16(hhea + 6) / upm,
      bbox: [36, 38, 40, 42].map(o => Math.round(d.getInt16(head + o) * 1000 / upm))
    };
  }

  const ratios = {};
  function baselineRatio(fam, weight, style) {
    const key = fam + weight + style;
    if (ratios[key]) return ratios[key];
    const div = document.createElement('div');
    div.style.cssText = `position:absolute;left:-9999px;top:0;white-space:nowrap;line-height:normal;font:${style} ${weight} 100px '${fam}'`;
    div.innerHTML = '<span>Hg</span><i style="display:inline-block;width:1px;height:0;vertical-align:baseline"></i>';
    document.body.appendChild(div);
    const r = document.createRange(); r.selectNodeContents(div.firstChild);
    const tr = r.getBoundingClientRect(), base = div.lastChild.getBoundingClientRect().top;
    const out = (base - tr.top) / tr.height;
    div.remove();
    return ratios[key] = out;
  }

  const color = s => {
    const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null;
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    const a = p[3] === undefined ? 1 : p[3];
    return a > 0.004 ? { r: p[0] / 255, g: p[1] / 255, b: p[2] / 255, a } : null;
  };
  const f = n => (Math.round(n * 1000) / 1000).toString();

  async function deflate(data) {
    if (!g.CompressionStream) return { data, filter: '' };
    const s = new Blob([data]).stream().pipeThrough(new CompressionStream('deflate'));
    return { data: new Uint8Array(await new Response(s).arrayBuffer()), filter: '/Filter /FlateDecode ' };
  }
  const enc = s => new TextEncoder().encode(s);

  function svgImage(el, w, h) {
    const c = el.cloneNode(true);
    c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    c.setAttribute('width', w); c.setAttribute('height', h);
    c.removeAttribute('style');
    c.style.color = getComputedStyle(el).color;
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
    return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
  }

  O.pdf = async (pages, paper) => {
    await document.fonts.ready;
    const PT = 72 / 25.4, W = paper.w * PT, H = paper.h * PT;
    const objs = []; // {dict, stream}
    const add = (dict, stream) => { objs.push({ dict, stream }); return objs.length; };
    const catalog = add(''), tree = add('');
    const fonts = {}, gstates = {}, images = [], imgCache = new Map();

    async function fontFor(cs) {
      const fam = cs.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
      const files = FONTS[fam] || FONTS['O Sans'];
      const bold = parseInt(cs.fontWeight, 10) >= 600, ital = cs.fontStyle !== 'normal';
      let idx = (bold ? 1 : 0) + (ital ? 2 : 0), synthB = false, synthI = false;
      if (!files[idx]) {
        if (bold && files[1]) { idx = 1; synthI = ital; }
        else { idx = 0; synthB = bold; synthI = ital; }
      }
      const file = files[idx];
      if (!fonts[file]) fonts[file] = { font: await loadFont(file), name: 'F' + Object.keys(fonts).length, used: new Map() };
      return { rec: fonts[file], synthB, synthI, fam: FONTS[fam] ? fam : 'O Sans' };
    }
    function alpha(a) {
      const k = Math.round(a * 100) / 100;
      if (!gstates[k]) gstates[k] = { name: 'G' + Object.keys(gstates).length, a: k };
      return '/' + gstates[k].name + ' gs ';
    }
    async function image(source, sw, sh, key) {
      if (key && imgCache.has(key)) return imgCache.get(key);
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(sw)); c.height = Math.max(1, Math.round(sh));
      const x = c.getContext('2d'); x.drawImage(source, 0, 0, c.width, c.height);
      const px = x.getImageData(0, 0, c.width, c.height).data;
      const rgb = new Uint8Array(c.width * c.height * 3), al = new Uint8Array(c.width * c.height);
      let opaque = true;
      for (let i = 0, j = 0; i < al.length; i++, j += 4) {
        rgb[i * 3] = px[j]; rgb[i * 3 + 1] = px[j + 1]; rgb[i * 3 + 2] = px[j + 2]; al[i] = px[j + 3];
        if (al[i] !== 255) opaque = false;
      }
      const base = `/Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /BitsPerComponent 8 `;
      let mask = '';
      if (!opaque) { const m = await deflate(al); mask = `/SMask ${add(base + '/ColorSpace /DeviceGray ' + m.filter, m.data)} 0 R `; }
      const d = await deflate(rgb);
      const obj = { name: 'I' + images.length, id: add(base + '/ColorSpace /DeviceRGB ' + mask + d.filter, d.data) };
      images.push(obj);
      if (key) imgCache.set(key, obj);
      return obj;
    }

    const kids = [];
    for (const page of pages) {
      const pr = page.getBoundingClientRect();
      const k = W / pr.width;                       // px écran -> points
      let zoom = pr.width / page.offsetWidth;       // facteur d'aperçu
      const X = px => (px - pr.left) * k, Y = px => H - (px - pr.top) * k;
      let out = '';

      const path = (x, y, w, h, r) => {
        r = Math.max(0, Math.min(r, w / 2, h / 2));
        if (r < 0.05) return `${f(x)} ${f(y)} ${f(w)} ${f(h)} re `;
        const c = r * 0.5523, x2 = x + w, y2 = y + h;
        return `${f(x + r)} ${f(y)} m ${f(x2 - r)} ${f(y)} l ${f(x2 - r + c)} ${f(y)} ${f(x2)} ${f(y + r - c)} ${f(x2)} ${f(y + r)} c ` +
          `${f(x2)} ${f(y2 - r)} l ${f(x2)} ${f(y2 - r + c)} ${f(x2 - r + c)} ${f(y2)} ${f(x2 - r)} ${f(y2)} c ` +
          `${f(x + r)} ${f(y2)} l ${f(x + r - c)} ${f(y2)} ${f(x)} ${f(y2 - r + c)} ${f(x)} ${f(y2 - r)} c ` +
          `${f(x)} ${f(y + r)} l ${f(x)} ${f(y + r - c)} ${f(x + r - c)} ${f(y)} ${f(x + r)} ${f(y)} c h `;
      };
      const radius = (cs, rect) => {
        const s = cs.borderTopLeftRadius;
        const n = parseFloat(s) || 0;
        return (s.endsWith('%') ? n / 100 * rect.width : n * zoom) * k;
      };

      async function text(node, cs, opacity) {
        const str = node.nodeValue;
        if (!str.trim() || cs.visibility === 'hidden') return;
        const col = color(cs.color); if (!col) return;
        const fo = await fontFor(cs), font = fo.rec.font;
        const size = parseFloat(cs.fontSize) * zoom * k;
        const ls = (parseFloat(cs.letterSpacing) || 0) * zoom * k;
        const ratio = baselineRatio(fo.fam, fo.synthB ? 400 : cs.fontWeight, fo.synthI ? 'normal' : cs.fontStyle);
        const upper = cs.textTransform === 'uppercase';
        const range = document.createRange();
        const words = [];
        const re = /[^ \t\n\r]+/g; let m;
        while ((m = re.exec(str))) {
          range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
          const rects = range.getClientRects();
          if (rects.length === 1) words.push([m[0], rects[0]]);
          else for (let i = 0; i < m[0].length; i++) {
            range.setStart(node, m.index + i); range.setEnd(node, m.index + i + 1);
            const r = range.getClientRects(); if (r.length) words.push([m[0][i], r[r.length - 1]]);
          }
        }
        for (let [w, r] of words) {
          if (upper) w = w.toLocaleUpperCase('fr-FR');
          let hex = '', adv = 0;
          for (const ch of w) {
            let gid = font.map.get(ch.codePointAt(0));
            if (gid === undefined) gid = font.map.get((ch === '\u2011' ? '-' : ch.normalize('NFKD')).codePointAt(0)) || font.map.get(32) || 0;
            fo.rec.used.set(gid, ch);
            hex += gid.toString(16).padStart(4, '0');
            adv += font.width(gid) * size / 1000 + ls;
          }
          if (!hex) continue;
          const target = r.width * k;
          let tz = adv > 0 ? target / adv * 100 : 100;
          if (tz > 115 || tz < 85) tz = 100;
          const x = X(r.left), y = Y(r.top + r.height * ratio);
          out += `q ${alpha(col.a * opacity)}${f(col.r)} ${f(col.g)} ${f(col.b)} rg `;
          if (fo.synthB) out += `${f(col.r)} ${f(col.g)} ${f(col.b)} RG ${f(size * 0.025)} w 2 Tr `;
          out += `BT /${fo.rec.name} ${f(size)} Tf ${f(tz)} Tz ${f(ls)} Tc 1 0 ${fo.synthI ? '0.21' : '0'} 1 ${f(x)} ${f(y)} Tm <${hex}> Tj ET Q\n`;
        }
      }

      async function element(el, opacity) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none') return;
        const outer = zoom;
        if (el.dataset && el.dataset.scale) zoom *= parseFloat(el.dataset.scale);
        opacity *= parseFloat(cs.opacity);
        const rect = el.getBoundingClientRect();
        const x = X(rect.left), w = rect.width * k, h = rect.height * k, y = Y(rect.top) - h;
        const hidden = cs.visibility === 'hidden';
        const r = radius(cs, rect);
        if (!hidden && w > 0 && h > 0) {
          const bg = color(cs.backgroundColor);
          if (bg) out += `q ${alpha(bg.a * opacity)}${f(bg.r)} ${f(bg.g)} ${f(bg.b)} rg ${path(x, y, w, h, r)}f Q\n`;
          const sides = ['Top', 'Right', 'Bottom', 'Left'].map(s => {
            const bw = parseFloat(cs['border' + s + 'Width']) || 0, st = cs['border' + s + 'Style'];
            const c = color(cs['border' + s + 'Color']);
            return bw && st !== 'none' && c ? { w: bw * zoom * k, c, st } : null;
          });
          const [t, rt, b, l] = sides;
          const dash = s => s.st === 'dashed' ? `[${f(s.w * 3)} ${f(s.w * 2)}] 0 d ` : s.st === 'dotted' ? `[${f(s.w)} ${f(s.w * 1.6)}] 0 d ` : '';
          const stroke = s => `q ${alpha(s.c.a * opacity)}${f(s.c.r)} ${f(s.c.g)} ${f(s.c.b)} RG ${f(s.w)} w ${dash(s)}`;
          const same = t && rt && b && l && [rt, b, l].every(s => s.w === t.w && s.st === t.st && s.c.r === t.c.r && s.c.g === t.c.g && s.c.b === t.c.b);
          if (same) out += `${stroke(t)}${path(x + t.w / 2, y + t.w / 2, w - t.w, h - t.w, r - t.w / 2)}S Q\n`;
          else {
            if (t) out += `${stroke(t)}${f(x)} ${f(y + h - t.w / 2)} m ${f(x + w)} ${f(y + h - t.w / 2)} l S Q\n`;
            if (b) out += `${stroke(b)}${f(x)} ${f(y + b.w / 2)} m ${f(x + w)} ${f(y + b.w / 2)} l S Q\n`;
            if (l) out += `${stroke(l)}${f(x + l.w / 2)} ${f(y)} m ${f(x + l.w / 2)} ${f(y + h)} l S Q\n`;
            if (rt) out += `${stroke(rt)}${f(x + w - rt.w / 2)} ${f(y)} m ${f(x + w - rt.w / 2)} ${f(y + h)} l S Q\n`;
          }
        }
        const tag = el.tagName.toLowerCase();
        if ((tag === 'img' || tag === 'svg') && !hidden && w > 0 && h > 0) {
          let source = el, sw, sh, dx = x, dy = y, dw = w, dh = h, clip = r > 0.05, key = null;
          if (tag === 'svg') {
            const pw = Math.min(2400, w * 4.2), ph = pw * h / w;
            source = await svgImage(el, pw, ph); sw = pw; sh = ph;
            key = el.outerHTML.length < 40000 ? el.outerHTML + Math.round(pw) + cs.color : null;
          } else {
            await el.decode().catch(() => { });
            const nw = el.naturalWidth || 1, nh = el.naturalHeight || 1;
            const fit = cs.objectFit;
            if (fit === 'contain' || fit === 'cover') {
              const s = (fit === 'contain' ? Math.min : Math.max)(w / nw, h / nh);
              dw = nw * s; dh = nh * s; dx = x + (w - dw) / 2; dy = y + (h - dh) / 2;
              clip = clip || fit === 'cover';
            }
            const s = Math.min(1, 1800 / Math.max(nw, nh)); sw = nw * s; sh = nh * s; key = el.src;
          }
          const im = await image(source, sw, sh, key);
          out += `q ${alpha(opacity)}${clip ? path(x, y, w, h, r) + 'W n ' : ''}${f(dw)} 0 0 ${f(dh)} ${f(dx)} ${f(dy)} cm /${im.name} Do Q\n`;
          return;
        }
        const clipping = cs.overflow !== 'visible' && el !== page;
        if (clipping) out += `q ${path(x, y, w, h, r)}W n\n`;
        for (const child of el.childNodes) {
          if (child.nodeType === 3) await text(child, cs, opacity);
          else if (child.nodeType === 1) await element(child, opacity);
        }
        if (clipping) out += 'Q\n';
        zoom = outer;
      }

      await element(page, 1);
      const c = await deflate(enc(out));
      const content = add(c.filter, c.data);
      kids.push(add('', null));
      objs[kids[kids.length - 1] - 1].dict = `<</Type /Page /Parent ${tree} 0 R /MediaBox [0 0 ${f(W)} ${f(H)}] /Resources RES /Contents ${content} 0 R>>`;
    }

    let fontRes = '';
    for (const rec of Object.values(fonts)) {
      const font = rec.font, name = 'OUTLYS+' + font.file.replace('_', '-');
      const raw = new Uint8Array(font.buf), z = await deflate(raw);
      const file = add(z.filter + `/Length1 ${raw.length} `, z.data);
      const desc = add(`<</Type /FontDescriptor /FontName /${name} /Flags 32 /FontBBox [${font.bbox.join(' ')}] /ItalicAngle 0 /Ascent ${Math.round(font.asc * 1000)} /Descent ${-Math.round(font.desc * 1000)} /CapHeight 700 /StemV 80 /FontFile2 ${file} 0 R>>`);
      const gids = [...rec.used.keys()].sort((a, b) => a - b);
      const cid = add(`<</Type /Font /Subtype /CIDFontType2 /BaseFont /${name} /CIDSystemInfo <</Registry (Adobe) /Ordering (Identity) /Supplement 0>> /FontDescriptor ${desc} 0 R /CIDToGIDMap /Identity /W [${gids.map(i => i + ' [' + Math.round(font.width(i)) + ']').join(' ')}]>>`);
      const hex = n => n.toString(16).padStart(4, '0');
      const uni = gids.map(i => `<${hex(i)}> <${[...rec.used.get(i)].map(ch => { let s = ''; for (let j = 0; j < ch.length; j++) s += hex(ch.charCodeAt(j)); return s; }).join('')}>`);
      let cmap = '/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CIDSystemInfo <</Registry (Adobe) /Ordering (UCS) /Supplement 0>> def /CMapName /Adobe-Identity-UCS def /CMapType 2 def 1 begincodespacerange <0000> <ffff> endcodespacerange\n';
      for (let i = 0; i < uni.length; i += 100) { const part = uni.slice(i, i + 100); cmap += `${part.length} beginbfchar\n${part.join('\n')}\nendbfchar\n`; }
      cmap += 'endcmap CMapName currentdict /CMap defineresource pop end end';
      const to = add('', enc(cmap));
      fontRes += `/${rec.name} ${add(`<</Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${to} 0 R>>`)} 0 R `;
    }
    const res = `<</Font <<${fontRes}>> /XObject <<${images.map(i => `/${i.name} ${i.id} 0 R`).join(' ')}>> /ExtGState <<${Object.values(gstates).map(s => `/${s.name} <</ca ${s.a} /CA ${s.a}>>`).join(' ')}>>>>`;
    const resId = add(res);
    kids.forEach(id => objs[id - 1].dict = objs[id - 1].dict.replace('RES', resId + ' 0 R'));
    objs[catalog - 1].dict = `<</Type /Catalog /Pages ${tree} 0 R>>`;
    objs[tree - 1].dict = `<</Type /Pages /Count ${kids.length} /Kids [${kids.map(i => i + ' 0 R').join(' ')}]>>`;
    const info = add(`<</Producer (Outilys - https://outilys.cloud) /Creator (Outilys - outilys.cloud) /Subject (Cree avec Outilys - https://outilys.cloud)>>`);

    const parts = [enc('%PDF-1.7\n%âãÏÓ\n')];
    let len = parts[0].length;
    const offs = [];
    const push = u => { parts.push(u); len += u.length; };
    objs.forEach((o, i) => {
      offs.push(len);
      if (o.stream) {
        const dict = o.dict.replace(/^<<|>>$/g, '');
        push(enc(`${i + 1} 0 obj\n<<${dict}/Length ${o.stream.length}>>\nstream\n`)); push(o.stream); push(enc('\nendstream\nendobj\n'));
      } else push(enc(`${i + 1} 0 obj\n${o.dict}\nendobj\n`));
    });
    const xref = len;
    push(enc(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${objs.length + 1} /Root ${catalog} 0 R /Info ${info} 0 R>>\nstartxref\n${xref}\n%%EOF`));
    return new Blob(parts, { type: 'application/pdf' });
  };
})(window);
