/* Outilys — Mon catalogue : articles, prestations et frais, rattachés à une entreprise, repris sur les devis et factures.
   Tout reste dans ce navigateur (clé « articles »), et part dans la sauvegarde. */
(function (g) {
  'use strict';
  const O = g.O, E = O.esc, S = O.store;
  const GENRES = [['prestation', 'Prestation', 'Prestations'], ['article', 'Article', 'Articles'], ['frais', 'Frais', 'Frais']];
  const UNITES = ['u', 'h', 'jour', 'forfait', 'm²', 'm', 'km', 'kg', 'l', 'lot', 'mois'];
  const plain = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const txt = (x, n) => typeof x === 'string' ? x.trim().slice(0, n) : typeof x === 'number' ? String(x) : '';

  /* Une fiche propre : seuls les champs attendus, de longueur raisonnable. Sert aussi à vérifier une sauvegarde. */
  const propre = a => {
    a = a && typeof a === 'object' ? a : {};
    const f = { uid: typeof a.uid === 'string' && /^[\w-]{1,40}$/.test(a.uid) ? a.uid : uid(), desc: txt(a.desc, 500), ref: txt(a.ref, 60), genre: GENRES.some(x => x[0] === a.genre) ? a.genre : (/^(h|jour|forfait)$/i.test(txt(a.unite, 30)) ? 'prestation' : 'article'),
      rubrique: txt(a.rubrique, 60), unite: txt(a.unite, 30), pu: txt(a.pu, 30), tva: txt(a.tva, 10), ent: txt(a.ent, 200) };
    return f.desc ? f : null;
  };
  const K = O.catalogue = {
    GENRES, propre, plain,
    all() {
      const list = S.get('articles', []);
      if (!Array.isArray(list)) return [];
      /* Anciennes fiches (avant le catalogue) : on leur donne un identifiant une fois pour toutes. */
      if (list.some(a => a && !a.uid)) { const l = list.map(propre).filter(Boolean); S.set('articles', l); return l; }
      return list.filter(a => a && a.desc);
    },
    write: list => S.set('articles', list),
    save(a) {
      const f = propre(a); if (!f) return null;
      const list = K.all(), i = list.findIndex(x => x.uid === f.uid);
      if (i >= 0) list[i] = f; else list.push(f);
      K.write(list); return f;
    },
    del(ids) { const s = new Set([].concat(ids)); K.write(K.all().filter(a => !s.has(a.uid))); },
    /* Les fiches d'une entreprise : les siennes et celles valables pour toutes. */
    pour: nom => K.all().filter(a => !a.ent || !nom || plain(a.ent) === plain(nom)),
    /* Les entreprises connues : le profil « Mon entreprise » et celles déjà nommées dans le catalogue. */
    entreprises() {
      const p = O.carnet && O.carnet.profile('pro'), noms = [];
      if (p && p.nom) noms.push(p.nom);
      K.all().forEach(a => { if (a.ent && !noms.some(n => plain(n) === plain(a.ent))) noms.push(a.ent); });
      return noms;
    },
    /* Ajoute ou met à jour d'après la désignation (et l'entreprise) : c'est ce que fait « Ajouter ces lignes à mon catalogue ». */
    depuisLignes(lignes, ent) {
      const list = K.all(); let n = 0;
      (lignes || []).forEach(l => {
        if (!l || !String(l.desc || '').trim()) return;
        const i = list.findIndex(x => plain(x.desc) === plain(l.desc) && plain(x.ent) === plain(ent || ''));
        const f = propre(Object.assign({}, i >= 0 ? list[i] : { ent: ent || '' }, { desc: l.desc, unite: l.unite || '', pu: l.pu || '', tva: l.tva || '' }));
        if (!f) return;
        if (i >= 0) list[i] = f; else list.push(f);
        n++;
      });
      K.write(list); return n;
    },
    /* Fusion d'une sauvegarde : rien de ce qui a été créé depuis n'est perdu. */
    fusion(venues) {
      const list = K.all(), cle = a => a.uid;
      venues.map(propre).filter(Boolean).forEach(f => {
        const i = list.findIndex(x => cle(x) === cle(f) || (plain(x.desc) === plain(f.desc) && plain(x.ent) === plain(f.ent)));
        if (i >= 0) list[i] = f; else list.push(f);
      });
      return list;
    },
    prix: (a, pays) => a.pu === '' || a.pu == null ? '' : O.money(O.num(a.pu), pays || O.country())
  };

  /* ---------- Tableur ---------- */
  const COLS = [['Désignation', 'desc'], ['Référence', 'ref'], ['Type', 'genre'], ['Rubrique', 'rubrique'], ['Unité', 'unite'], ['Prix HT', 'pu'], ['TVA %', 'tva'], ['Entreprise', 'ent']];
  K.toCSV = list => {
    const cell = x => '"' + String(x || '').replace(/^[=+\-@\t\r]/, m => /^-?[\d\s]+([,.]\d+)?$/.test(String(x)) ? m : "'" + m).replace(/"/g, '""') + '"';
    const rows = [COLS.map(c => c[0])].concat(list.map(a => COLS.map(([, k]) => k === 'genre' ? (GENRES.find(x => x[0] === a.genre) || [, ''])[1] : k === 'pu' || k === 'tva' ? String(a[k] || '').replace('.', ',') : a[k])));
    return new Blob(['﻿' + rows.map(r => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  };
  K.fromCSV = text => {
    const rows = O.carnet.parseCSV(text), heads = (rows.shift() || []).map(plain);
    const idx = COLS.map(([l, k]) => [k, heads.findIndex(h => h === plain(l) || (k === 'desc' && /^(designation|nom|libelle|article|description)$/.test(h)) || (k === 'pu' && /^(prix|prix unitaire|pu|prix ht)/.test(h)) || (k === 'tva' && /^(tva|taxe)/.test(h)) || (k === 'ref' && /^(ref|code|sku)/.test(h)))]);
    if (!idx.some(([k, i]) => k === 'desc' && i >= 0)) return null;
    return rows.map(r => {
      const a = {}; idx.forEach(([k, i]) => { if (i >= 0) a[k] = String(r[i] || '').trim(); });
      if (a.genre) a.genre = (GENRES.find(x => plain(x[1]) === plain(a.genre) || plain(x[2]) === plain(a.genre) || x[0] === plain(a.genre)) || [''])[0];
      if (a.pu) { const n = O.num(a.pu.replace(/[^\d,.-]/g, '')); a.pu = isFinite(n) && /\d/.test(a.pu) ? String(n) : ''; }
      if (a.tva) a.tva = a.tva.replace(/[^\d,.]/g, '').replace(',', '.');
      return propre(a);
    }).filter(Boolean);
  };

  /* ---------- La fiche ---------- */
  const tauxDe = pays => O.PAYS[pays].tva.map(r => [String(r), r === 14.975 ? 'TPS + TVQ (14,975 %)' : O.fmt(r, r % 1 ? 1 : 0) + ' %']);
  function fiche(a, apres) {
    a = a || { genre: 'prestation', unite: '', ent: (K.entreprises()[0] || '') };
    const pays = O.country(), ents = K.entreprises(), rubs = [...new Set(K.all().map(x => x.rubrique).filter(Boolean))].sort((x, y) => x.localeCompare(y, 'fr'));
    const taux = tauxDe(pays); if (a.tva && !taux.some(t => t[0] === a.tva)) taux.push([a.tva, a.tva.replace('.', ',') + ' %']);
    const d = O.carnet.dialog('cn-fiche ct-d', a.uid ? 'Modifier' : 'Nouvel élément', `<form class="ct-form" autocomplete="off" novalidate>${O.carnet.head(a.uid ? 'Modifier' : 'Ajouter au catalogue')}<div class="cn-body"><div class="cn-grid">
        <div class="fld full"><span class="lab">C’est</span><div class="seg" role="radiogroup" aria-label="Type">${GENRES.map(([k, l]) => `<button type="button" role="radio" aria-checked="${a.genre === k}" data-g="${k}">${l}</button>`).join('')}</div></div>
        <div class="fld full"><label for="ct_desc">Désignation</label><input id="ct_desc" name="desc" required maxlength="500" value="${E(a.desc || '')}" placeholder="Ce qui apparaîtra sur la facture"></div>
        <div class="fld"><label for="ct_pu">Prix unitaire HT</label><input id="ct_pu" name="pu" inputmode="decimal" value="${E(String(a.pu || '').replace('.', ','))}" placeholder="0,00"></div>
        <div class="fld"><label for="ct_unite">Unité</label><input id="ct_unite" name="unite" list="ct_unites" value="${E(a.unite || '')}" placeholder="h, jour, u, m²…"><datalist id="ct_unites">${UNITES.map(u => `<option value="${u}">`).join('')}</datalist></div>
        <div class="fld"><label for="ct_tva">Taxe</label><select id="ct_tva" name="tva"><option value="">Selon le document</option>${taux.map(([v, l]) => `<option value="${v}"${String(a.tva) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="fld"><label for="ct_ref">Référence (facultatif)</label><input id="ct_ref" name="ref" maxlength="60" value="${E(a.ref || '')}" placeholder="Code, SKU…"></div>
        <div class="fld"><label for="ct_rub">Rubrique (facultatif)</label><input id="ct_rub" name="rubrique" list="ct_rubs" maxlength="60" value="${E(a.rubrique || '')}" placeholder="Pose, Fournitures…"><datalist id="ct_rubs">${rubs.map(r => `<option value="${E(r)}">`).join('')}</datalist></div>
        <div class="fld"><label for="ct_ent">Entreprise</label><select id="ct_ent" name="ent"><option value="">Toutes mes entreprises</option>${ents.map(n => `<option${plain(n) === plain(a.ent) ? ' selected' : ''}>${E(n)}</option>`).join('')}<option value="__autre">Une autre entreprise…</option></select></div>
        <div class="fld full" id="ct_autre" hidden><label for="ct_entn">Nom de l’autre entreprise</label><input id="ct_entn" maxlength="200"></div>
        <p class="hint full">Le prix est hors taxe : la taxe s’ajoute sur le document selon le pays. Laissez « Selon le document » pour garder le taux choisi sur la facture.</p>
      </div></div><div class="cn-foot between">${a.uid ? '<button type="button" class="btn ghost" data-suppr>Supprimer</button>' : '<span></span>'}<span><button type="button" class="btn" data-x>Annuler</button> <button type="submit" class="btn primary">Enregistrer</button></span></div>
      </form>`);
    let genre = a.genre;
    const f = d.querySelector('form');
    d.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { genre = b.dataset.g; d.querySelectorAll('[data-g]').forEach(x => x.setAttribute('aria-checked', x === b)); if (genre === 'prestation' && !f.unite.value) f.unite.value = 'h'; });
    f.ent.onchange = () => { d.querySelector('#ct_autre').hidden = f.ent.value !== '__autre'; if (f.ent.value === '__autre') d.querySelector('#ct_entn').focus(); };
    f.onsubmit = e => {
      e.preventDefault();
      const pu = f.pu.value.trim();
      if (pu && !(O.num(pu) >= 0 && /\d/.test(pu))) { O.toast('Le prix doit être un nombre, par exemple 45 ou 12,50.'); f.pu.focus(); return; }
      const ent = f.ent.value === '__autre' ? d.querySelector('#ct_entn').value.trim() : f.ent.value;
      const r = K.save({ uid: a.uid, desc: f.desc.value, ref: f.ref.value, genre, rubrique: f.rubrique.value, unite: f.unite.value, pu: pu ? String(O.num(pu)) : '', tva: f.tva.value, ent });
      if (!r) { O.toast('Indiquez au moins la désignation.'); f.desc.focus(); return; }
      d.close(); O.toast(a.uid ? 'Modifié.' : 'Ajouté à votre catalogue.'); apres && apres(r);
    };
    const sup = d.querySelector('[data-suppr]');
    if (sup) sup.onclick = () => { if (confirm(`Supprimer « ${a.desc} » du catalogue ?\n\nLes documents déjà faits ne changent pas.`)) { K.del(a.uid); d.close(); O.toast('Supprimé du catalogue.'); apres && apres(); } };
    setTimeout(() => f.desc.focus(), 30);
  }
  K.fiche = fiche;

  /* ---------- La page ---------- */
  K.page = main => {
    let q = '', genre = '', ent = '', tri = 'nom';
    const chosen = new Set();
    main.innerHTML = `<div class="wrap page-text cn-page ct-page">
      <div class="cn-titre"><div><h1>Mon catalogue</h1><p>Vos prestations, articles et frais, avec leur prix : choisissez-les en un clic sur vos devis et factures. Tout reste dans ce navigateur.</p></div>
        <div class="cn-actions"><button type="button" class="btn" data-import>Importer</button><button type="button" class="btn primary" data-add>+ Ajouter</button></div></div>
      <div class="ct-outils"><input type="search" class="cn-q" placeholder="Chercher une désignation, une référence, une rubrique…" aria-label="Chercher dans le catalogue">
        <select class="ct-ent" aria-label="Entreprise"></select><select class="ct-tri" aria-label="Trier"><option value="nom">Par nom</option><option value="rubrique">Par rubrique</option><option value="prix">Par prix</option></select></div>
      <div class="cn-filtres ct-genres" role="group" aria-label="Filtrer par type"></div>
      <div class="cn-barre" hidden></div>
      <div class="cn-liste ct-liste"></div>
      <p class="cn-actions cn-export"><span class="hint">Exporter :</span><button type="button" class="lnk" data-export>tableur (CSV)</button><a class="lnk" href="${document.body.dataset.root || '../'}sauvegarde/">sauvegarder toutes mes données</a></p>
      <p class="hint">Vos coordonnées sont dans <a href="${document.body.dataset.root || '../'}carnet/">Mon carnet</a>. Le catalogue est compris dans la <a href="${document.body.dataset.root || '../'}sauvegarde/">sauvegarde</a>.</p></div>`;
    const $ = s => main.querySelector(s);
    const draw = () => {
      const all = K.all(), ents = K.entreprises();
      chosen.forEach(id => { if (!all.some(a => a.uid === id)) chosen.delete(id); });
      if (ent && !ents.some(n => plain(n) === plain(ent))) ent = '';
      $('.ct-ent').hidden = ents.length < 2 && !all.some(a => a.ent && ents[0] && plain(a.ent) !== plain(ents[0]));
      $('.ct-ent').innerHTML = `<option value="">Toutes mes entreprises</option>${ents.map(n => `<option${plain(n) === plain(ent) ? ' selected' : ''}>${E(n)}</option>`).join('')}`;
      const deLEnt = ent ? all.filter(a => !a.ent || plain(a.ent) === plain(ent)) : all;
      const comptes = GENRES.map(([k, , l]) => [k, l, deLEnt.filter(a => a.genre === k).length]).filter(x => x[2]);
      if (genre && !comptes.some(x => x[0] === genre)) genre = '';
      $('.ct-genres').innerHTML = comptes.length > 1 ? [['', 'Tout', deLEnt.length]].concat(comptes).map(([k, l, n]) => `<button type="button" data-f="${k}" aria-pressed="${k === genre}">${l} <i>${n}</i></button>`).join('') : '';
      $('.ct-outils').hidden = all.length < 2; $('.cn-export').hidden = !all.length;
      const mots = plain(q).split(' ').filter(Boolean);
      let found = deLEnt.filter(a => (!genre || a.genre === genre) && mots.every(m => plain([a.desc, a.ref, a.rubrique, a.unite, a.ent].join(' ')).includes(m)));
      found.sort((x, y) => tri === 'prix' ? (O.num(y.pu) || 0) - (O.num(x.pu) || 0) : tri === 'rubrique' ? (x.rubrique || '~').localeCompare(y.rubrique || '~', 'fr') || x.desc.localeCompare(y.desc, 'fr') : x.desc.localeCompare(y.desc, 'fr'));
      let rub = null;
      $('.ct-liste').innerHTML = !all.length ? `<div class="ct-vide"><b>Votre catalogue est vide.</b><p>Ajoutez vos prestations et articles une fois : ils se choisissent ensuite dans la liste « Ajouter depuis mon catalogue » de vos devis et factures. Vous pouvez aussi importer un tableur, ou enregistrer les lignes d’une facture avec « Ajouter ces lignes à mon catalogue ».</p><div class="ct-vide-btns"><button type="button" class="btn primary" data-add>+ Ajouter une prestation ou un article</button><button type="button" class="btn exbtn" data-exemples>Remplir avec des exemples</button></div><p class="hint">Les exemples sont rangés dans la rubrique « Exemples » : supprimez-les quand vous aurez mis les vôtres.</p></div>`
        : !found.length ? '<p class="hint">Rien ne correspond. Essayez un autre mot.</p>'
          : found.map(a => {
            const sep = tri === 'rubrique' && (a.rubrique || '') !== rub ? `<h3>${E((rub = a.rubrique || '') || 'Sans rubrique')}</h3>` : '';
            const g = GENRES.find(x => x[0] === a.genre);
            return sep + `<div class="cn-row ct-row${chosen.has(a.uid) ? ' on' : ''}"><input type="checkbox" data-sel="${E(a.uid)}"${chosen.has(a.uid) ? ' checked' : ''} aria-label="Sélectionner ${E(a.desc)}"><button type="button" data-voir="${E(a.uid)}">
              <span class="ct-ico g-${a.genre}">${O.icon('_tag')}</span><span class="cn-main"><b>${E(a.desc)}</b><small>${E([g && g[1], a.ref, a.rubrique, ents.length > 1 || (a.ent && ents[0] && plain(a.ent) !== plain(ents[0])) ? a.ent || 'Toutes mes entreprises' : ''].filter(Boolean).join(' · '))}</small></span>
              <span class="ct-prix"><b>${a.pu !== '' ? E(K.prix(a)) : '—'}</b><small>${a.pu !== '' ? 'HT' + (a.unite ? ' / ' + E(a.unite) : '') : 'prix libre'}${a.tva !== '' ? ' · ' + E(String(a.tva).replace('.', ',')) + ' %' : ''}</small></span></button></div>`;
          }).join('');
      const b = $('.cn-barre'); b.hidden = !chosen.size;
      b.innerHTML = chosen.size ? `<span>${chosen.size} sélectionné${chosen.size > 1 ? 's' : ''}</span><button type="button" class="btn sm" data-tous>Tout sélectionner</button><button type="button" class="btn sm" data-aucun>Désélectionner</button><button type="button" class="btn sm" data-exsel>Exporter (CSV)</button><button type="button" class="btn sm ghost" data-delsel>Supprimer</button>` : '';
      return found;
    };
    let shown = draw();
    const redraw = () => { shown = draw(); };
    $('.cn-q').oninput = e => { q = e.target.value; redraw(); };
    $('.ct-ent').onchange = e => { ent = e.target.value; redraw(); };
    $('.ct-tri').onchange = e => { tri = e.target.value; redraw(); };
    main.addEventListener('change', e => { const id = e.target.dataset.sel; if (id) { e.target.checked ? chosen.add(id) : chosen.delete(id); redraw(); } });
    main.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      const ds = t.dataset;
      if ('add' in ds) fiche({ genre: genre || 'prestation', ent: ent || K.entreprises()[0] || '' }, redraw);
      else if (ds.voir) fiche(K.all().find(a => a.uid === ds.voir), redraw);
      else if ('exemples' in ds) {
        const e0 = ent || K.entreprises()[0] || '', tva = { fr: '20', be: '21', lu: '17' }[O.country()] || '';
        [['Heure de main-d’œuvre', 'MO-H', 'prestation', 'h', '55'], ['Déplacement', 'DEP', 'frais', 'forfait', '35'], ['Installation complète', 'INST', 'prestation', 'forfait', '320'], ['Câble électrique 2,5 mm²', 'CAB-25', 'article', 'm', '1.80']]
          .forEach(([desc, ref, g, unite, pu]) => K.save({ desc, ref, genre: g, rubrique: 'Exemples', unite, pu, tva, ent: e0 }));
        tri = 'rubrique'; redraw(); O.toast('4 exemples ajoutés à votre catalogue.');
      }
      else if ('f' in ds) { genre = ds.f; redraw(); }
      else if ('tous' in ds) { shown.forEach(a => chosen.add(a.uid)); redraw(); }
      else if ('aucun' in ds) { chosen.clear(); redraw(); }
      else if ('delsel' in ds) { if (confirm(`Supprimer ${chosen.size} élément${chosen.size > 1 ? 's' : ''} du catalogue ?\n\nLes documents déjà faits ne changent pas.`)) { K.del([...chosen]); chosen.clear(); redraw(); O.toast('Supprimé du catalogue.'); } }
      else if ('exsel' in ds) O.download(K.toCSV(K.all().filter(a => chosen.has(a.uid))), 'catalogue-' + O.today() + '.csv');
      else if ('export' in ds) O.download(K.toCSV(K.all()), 'catalogue-' + O.today() + '.csv');
      else if ('import' in ds) importer(redraw);
      else if ('modele' in ds) O.download(K.toCSV([{ desc: 'Pose et raccordement (exemple à supprimer)', ref: 'POSE-01', genre: 'prestation', rubrique: 'Pose', unite: 'h', pu: '55', tva: '20', ent: '' }]), 'modele-catalogue.csv');
    });
  };

  function importer(apres) {
    const d = O.carnet.dialog('cn-import ct-imp', 'Importer', `${O.carnet.head('Importer dans mon catalogue')}<div class="cn-body">
      <p><b>1.</b> Téléchargez le modèle et remplissez-le dans Excel, Numbers ou LibreOffice (une ligne par prestation ou article), puis enregistrez-le au format CSV.</p>
      <p><button type="button" class="btn sm" data-modele>Télécharger le modèle</button></p>
      <p><b>2.</b> Choisissez le fichier. Une désignation déjà présente pour la même entreprise est mise à jour, pas dupliquée.</p>
      <label class="btn primary">Choisir le fichier CSV<input type="file" accept=".csv,text/csv,text/plain" hidden></label></div>`);
    d.addEventListener('click', e => { if (e.target.closest('[data-modele]')) O.download(K.toCSV([{ desc: 'Pose et raccordement (exemple à supprimer)', ref: 'POSE-01', genre: 'prestation', rubrique: 'Pose', unite: 'h', pu: '55', tva: '20', ent: '' }]), 'modele-catalogue.csv'); });
    d.querySelector('input[type=file]').onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      const list = K.fromCSV(await file.text());
      if (!list) { O.toast('Ce fichier n’a pas de colonne « Désignation ». Partez du modèle.'); return; }
      if (!list.length) { O.toast('Aucune ligne à importer.'); return; }
      K.write(K.fusion(list)); d.close(); O.toast(list.length + ' élément' + (list.length > 1 ? 's' : '') + ' importé' + (list.length > 1 ? 's' : '') + '.'); apres && apres();
    };
  }
})(window);
