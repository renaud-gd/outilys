/* Outilys — vrai fichier Word (.docx), fabriqué dans le navigateur à partir du document simplifié.
   Paragraphes, gras, italique, souligné, tailles, alignements, tableaux, images, sauts de page. */
(function (g) {
  'use strict';
  const O = g.O;
  const X = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const BLOCS = /^(P|DIV|H1|H2|H3|H4|TABLE|UL|OL|LI|SECTION|BLOCKQUOTE|HR|DETAILS)$/;
  const has = (el, c) => el.classList && el.classList.contains(c);
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';

  /* Mise en forme du texte, héritée des balises et classes. */
  function style(el, c) {
    const n = Object.assign({}, c), t = el.tagName;
    if (t === 'STRONG' || t === 'B' || t === 'TH') n.b = 1;
    if (t === 'EM' || t === 'I') n.i = 1;
    if (t === 'U') n.u = 1;
    if (t === 'H1') Object.assign(n, { b: 1, sz: 36 });
    if (t === 'H2') Object.assign(n, { b: 1, sz: 24 });
    if (t === 'H3' || t === 'H4') Object.assign(n, { b: 1, sz: 22 });
    if (has(el, 'small') || has(el, 'pied')) Object.assign(n, { sz: 17, color: '555555' });
    if (has(el, 'lab')) Object.assign(n, { b: 1, caps: 1, sz: 18 });
    if (has(el, 'doctitle')) Object.assign(n, { b: 1, sz: 40 });
    if (has(el, 'vide')) n.color = '9A97B0';
    const st = el.getAttribute && el.getAttribute('style') || '';
    if (/font-weight:\s*(bold|[6-9]00)/.test(st)) n.b = 1;
    return n;
  }
  /* Alignement d'un paragraphe. */
  function align(el, def) {
    const st = (el.getAttribute && el.getAttribute('style')) || '', a = el.getAttribute && el.getAttribute('align');
    const m = st.match(/text-align:\s*(left|right|center|justify)/);
    if (m) return { left: 'left', right: 'right', center: 'center', justify: 'both' }[m[1]];
    if (a) return a === 'right' ? 'right' : a === 'center' ? 'center' : 'left';
    if (has(el, 'r') || has(el, 'docid')) return 'right';
    if (has(el, 'c') || has(el, 'pied') || el.tagName === 'H1') return 'center';
    if (has(el, 'j')) return 'both';
    return def;
  }
    /* L'ordre des réglages suit la norme (Word la vérifie). */
  const rpr = c => `<w:rPr>${c.b ? '<w:b/>' : ''}${c.i ? '<w:i/>' : ''}${c.caps ? '<w:caps/>' : ''}${c.color ? `<w:color w:val="${c.color}"/>` : ''}${c.sz ? `<w:sz w:val="${c.sz}"/><w:szCs w:val="${c.sz}"/>` : ''}${c.u ? '<w:u w:val="single"/>' : ''}</w:rPr>`;

  function convertir(racine, images) {
    let id = 0;
    const image = el => {
      const im = images.get(el); if (!im) return '';
      const n = ++id, cx = im.cx, cy = im.cy;
      return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Image ${n}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="${im.name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${im.rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
    };
    /* Texte en ligne → suites de « runs ». */
    const runs = (node, c) => {
      if (node.nodeType === 3) {
        const t = node.nodeValue.replace(/\s+/g, ' ');
        return t ? `<w:r>${rpr(c)}<w:t xml:space="preserve">${X(t)}</w:t></w:r>` : '';
      }
      if (node.nodeType !== 1) return '';
      if (node.tagName === 'BR') return '<w:r><w:br/></w:r>';
      if (node.tagName === 'IMG') return image(node);
      const n = style(node, c);
      return [...node.childNodes].map(k => runs(k, n)).join('');
    };
    const para = (contenu, al, pp) => {
      const s = pp.after == null && pp.before == null ? '' : `<w:spacing${pp.before ? ` w:before="${pp.before}"` : ''}${pp.after == null ? '' : ` w:after="${pp.after}"`}/>`;
      const ind = pp.ind ? `<w:ind w:left="${pp.ind}" w:hanging="${pp.hang || 0}"/>` : '';
      return `<w:p><w:pPr>${pp.keep ? '<w:keepNext/>' : ''}${s}${ind}${al && al !== 'left' ? `<w:jc w:val="${al}"/>` : ''}</w:pPr>${contenu.replace(/^(<w:r><w:rPr>(?:(?!<\/w:rPr>)[^])*<\/w:rPr><w:t xml:space="preserve">) /, '$1')}</w:p>`;
    };
    const bloc = el => el.nodeType === 1 && (BLOCS.test(el.tagName) || (el.tagName === 'BR' && /page-break/.test(el.getAttribute('style') || '')));
    /* Un élément de bloc : ses enfants en ligne forment des paragraphes, ses blocs sont traités à part. */
    function blocs(el, c, al, pp) {
      const t = el.tagName;
      if (t === 'TABLE') return table(el, c);
      if (t === 'BR') return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      if (t === 'HR') return '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="4" w:space="1" w:color="C9C5DC"/></w:pBdr></w:pPr></w:p>';
      if (t === 'UL' || t === 'OL') return [...el.children].filter(li => li.tagName === 'LI').map((li, i) => {
        const puce = t === 'OL' ? (i + 1) + '.' : '•';
        return para(`<w:r>${rpr(c)}<w:t xml:space="preserve">${puce}\t</w:t></w:r>` + [...li.childNodes].map(k => runs(k, style(li, c))).join(''), align(li, al), Object.assign({}, pp, { ind: 300, hang: 300, after: 40 }));
      }).join('');
      const n = style(el, c), a = align(el, al);
      const p2 = Object.assign({}, pp, /^H[1-4]$/.test(t) ? { keep: 1, after: 100, before: t === 'H2' ? 280 : t === 'H1' ? 0 : 120 } : {});
      const enfants = [...el.childNodes];
      if (!enfants.some(bloc)) {
        const r = enfants.map(k => runs(k, n)).join('');
        if (!r.replace(/<w:t xml:space="preserve"> <\/w:t>/g, '').includes('<w:t') && !r.includes('<w:drawing') && !r.includes('<w:br')) return t === 'P' ? para('', a, p2) : '';
        return para(r, a, p2);
      }
      let out = '', ligne = [];
      const vider = () => { const r = ligne.map(k => runs(k, n)).join(''); if (r.replace(/<w:r><w:rPr>(?:(?!<\/w:rPr>)[^])*<\/w:rPr><w:t xml:space="preserve"> <\/w:t><\/w:r>/g, '')) out += para(r, a, p2); ligne = []; };
      enfants.forEach(k => { if (bloc(k)) { vider(); out += blocs(k, n, a, pp); } else ligne.push(k); });
      vider();
      return out;
    }
    function table(el, c) {
      const lignes = has(el, 'lines'), tot = has(el, 'tot');
      const bord = lignes ? '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="C9C5DC"/><w:left w:val="single" w:sz="4" w:color="C9C5DC"/><w:bottom w:val="single" w:sz="4" w:color="C9C5DC"/><w:right w:val="single" w:sz="4" w:color="C9C5DC"/><w:insideH w:val="single" w:sz="4" w:color="C9C5DC"/><w:insideV w:val="single" w:sz="4" w:color="C9C5DC"/></w:tblBorders>' : '<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>';
      const larg = tot ? 2600 : 5000;
      const ncol = Math.max(1, ...[...el.rows].map(tr => [...tr.cells].reduce((n, td) => n + (td.colSpan || 1), 0)));
      const grille = `<w:tblGrid>${`<w:gridCol w:w="${Math.round(9638 * larg / 5000 / ncol)}"/>`.repeat(ncol)}</w:tblGrid>`;
      const rows = [...el.rows].map(tr => {
        const fort = has(tr, 'strong');
        const cells = [...tr.cells].map(td => {
          const w = parseFloat(td.getAttribute('width')) || 0;
          const cc = fort ? Object.assign({}, c, { b: 1 }) : c;
          let contenu = blocs(td, cc, align(td, td.tagName === 'TH' ? 'left' : 'left'), { after: 0 });
          if (!contenu.includes('<w:p')) contenu += '<w:p/>';
          if (!contenu.trim().endsWith('</w:p>') && !contenu.trim().endsWith('<w:p/>')) contenu += '<w:p/>';
          const fond = td.tagName === 'TH' && lignes ? '<w:shd w:val="clear" w:color="auto" w:fill="EEECFA"/>' : '';
          const haut = fort ? '<w:tcBorders><w:top w:val="single" w:sz="8" w:color="000000"/></w:tcBorders>' : '';
          const span = td.colSpan > 1 ? `<w:gridSpan w:val="${td.colSpan}"/>` : '';
          return `<w:tc><w:tcPr>${w ? `<w:tcW w:w="${Math.round(w * 50)}" w:type="pct"/>` : '<w:tcW w:w="0" w:type="auto"/>'}${span}${haut}${fond}</w:tcPr>${contenu}</w:tc>`;
        }).join('');
        return `<w:tr>${tr.querySelector('th') && lignes ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${cells}</w:tr>`;
      }).join('');
      return `<w:tbl><w:tblPr><w:tblW w:w="${larg}" w:type="pct"/>${tot ? '<w:jc w:val="right"/>' : ''}${bord}<w:tblLayout w:type="autofit"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr>${grille}${rows}</w:tbl><w:p><w:pPr><w:spacing w:after="80"/></w:pPr></w:p>`;
    }
    return blocs(racine, {}, 'left', {});
  }

  const b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0));
  /* Images : PNG, JPEG et GIF gardés tels quels ; WebP et SVG convertis en PNG (Word ne les lit pas tous). */
  async function preparer(racine) {
    const map = new Map(), fichiers = [];
    let n = 0;
    for (const img of racine.querySelectorAll('img')) {
      const src = img.getAttribute('src') || '';
      const m = src.match(/^data:image\/(png|jpeg|gif|webp|svg\+xml)[;,]/);
      if (!m) continue;
      const el = new Image(); el.src = src;
      try { await el.decode(); } catch (e) { continue; }
      const nw = el.naturalWidth || 1, nh = el.naturalHeight || 1;
      let type = m[1], data;
      if (type === 'webp' || type === 'svg+xml') {
        const k = Math.min(1, 1600 / Math.max(nw, nh)) * (type === 'svg+xml' ? 4 : 1);
        const cv = document.createElement('canvas'); cv.width = Math.round(nw * k); cv.height = Math.round(nh * k);
        cv.getContext('2d').drawImage(el, 0, 0, cv.width, cv.height);
        data = b64(cv.toDataURL('image/png').split(',')[1]); type = 'png';
      } else data = b64(src.slice(src.indexOf(',') + 1));
      const ext = type === 'jpeg' ? 'jpg' : type;
      const larg = Math.min(600, parseFloat(img.getAttribute('width')) || nw);
      const name = `image${++n}.${ext}`;
      map.set(img, { rid: 'rImg' + n, name, cx: Math.round(larg * 9525), cy: Math.round(larg * nh / nw * 9525) });
      fichiers.push(['word/media/' + name, data]);
    }
    return { map, fichiers };
  }

  /* html : le document simplifié ; paper : {w, h} en mm ; titre : pour les propriétés du fichier. */
  O.docx = async (html, paper, titre) => {
    const racine = document.createElement('div'); racine.innerHTML = html;
    const { map, fichiers } = await preparer(racine);
    const corps = convertir(racine, map);
    const tw = mm => Math.round(mm * 56.693);
    const w = paper ? paper.w : 210, h = paper ? paper.h : 297;
    const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${corps}<w:sectPr><w:pgSz w:w="${tw(w)}" w:h="${tw(h)}"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
    const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="140" w:line="288" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>`;
    const maintenant = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    const core = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${X(titre || '')}</dc:title><dc:description>Créé avec Outilys — https://outilys.cloud</dc:description><cp:keywords>Outilys</cp:keywords><dcterms:created xsi:type="dcterms:W3CDTF">${maintenant}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${maintenant}</dcterms:modified></cp:coreProperties>`;
    const app = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Outilys — outilys.cloud</Application><Company>Créé avec Outilys (outilys.cloud)</Company></Properties>';
    const types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="gif" ContentType="image/gif"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`;
    const rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>';
    const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${[...map.values()].map(im => `<Relationship Id="${im.rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${im.name}"/>`).join('')}</Relationships>`;
    const z = O.zip([['[Content_Types].xml', types], ['_rels/.rels', rels], ['word/document.xml', doc], ['word/_rels/document.xml.rels', docRels], ['word/styles.xml', styles], ['docProps/core.xml', core], ['docProps/app.xml', app], ...fichiers]);
    return new Blob([z], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  };
})(window);
