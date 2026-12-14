/* Outilys — Mon carnet : mes deux profils et mes contacts, enregistrés dans ce navigateur et repris sur les documents. */
(function (g) {
  'use strict';
  const O = g.O, E = O.esc, S = O.store;

  /* ---------- Les fiches ----------
     type : « part » (une personne) ou « pro » (une entreprise ou organisation).
     moi : un de mes deux profils — « Moi » (part) et « Mon entreprise » (pro), un seul de chaque.
     cat : la catégorie d'un contact, au choix (Client, Fournisseur…). */
  const CONTACT = ['civ', 'nom', 'contact', 'naiss', 'lieu', 'adr', 'cpville', 'pays', 'tel', 'email', 'piece', 'forme', 'id', 'tva', 'iban', 'bic', 'logo'];
  const CATS = ['Client', 'Fournisseur', 'Spécialiste', 'Partenaire', 'Proche'];
  const PLURIEL = { Client: 'Clients', Fournisseur: 'Fournisseurs', 'Spécialiste': 'Spécialistes', Partenaire: 'Partenaires', Proche: 'Proches' };
  const plain = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const byName = (a, b) => String(a.nom).localeCompare(String(b.nom), 'fr', { sensitivity: 'base' });

  /* Recopie un profil dans les champs moi_ ou me_ des documents ; un champ vidé dans le profil l'est aussi là. */
  function syncProfile(type, entry) {
    const profile = S.get('profil', {}), p = type === 'pro' ? 'me_' : 'moi_';
    CONTACT.forEach(k => { if (entry && entry[k]) profile[p + k] = entry[k]; else delete profile[p + k]; });
    S.set('profil', profile);
  }
  const write = list => S.set('carnet', list);

  const C = O.carnet = {
    CONTACT, CATS,
    all() {
      let list = S.get('carnet', []), changed = false;
      /* Reprise des versions précédentes : clients des devis, case « client », profils en double. */
      const old = S.get('clients', []);
      if (old.length) {
        S.del('clients'); changed = true;
        old.forEach(c => { const e = { uid: uid(), type: c.cli_type || 'pro', cat: 'Client' }; CONTACT.forEach(k => { if (c['cli_' + k]) e[k] = c['cli_' + k]; }); if (e.nom) list.push(e); });
      }
      const seen = {};
      list.forEach(e => {
        if ('client' in e) { if (e.client && !e.cat) e.cat = 'Client'; delete e.client; changed = true; }
        if (!e.type) { e.type = e.forme || e.id || e.tva ? 'pro' : 'part'; changed = true; }
        if (e.moi) { if (seen[e.type]) { e.moi = false; changed = true; } seen[e.type] = true; }
      });
      if (changed) write(list);
      return list;
    },
    get: id => C.all().find(e => e.uid === id),
    type: e => e.type || 'part',
    profile: type => C.all().find(e => e.moi && e.type === type),
    contacts: () => C.all().filter(e => !e.moi),
    cats: () => [...new Set(C.contacts().map(e => e.cat).filter(Boolean))].sort((a, b) => (CATS.indexOf(a) + 1 || 99) - (CATS.indexOf(b) + 1 || 99) || a.localeCompare(b, 'fr')),
    pluriel: c => PLURIEL[c] || c,
    /* La seule étiquette d'une fiche : mon profil, ou la catégorie du contact. */
    tag: e => e.moi ? (e.type === 'pro' ? 'Mon entreprise' : 'Moi') : e.cat || '',
    line: e => [e.type === 'pro' && e.contact, e.fonction, [e.adr, e.cpville].filter(Boolean).join(', '), e.tel].filter(Boolean).join(' · '),
    /* Une fiche du même nom : mon profil de cette sorte, sinon un contact. */
    find(nom, type, moi) {
      const n = plain(nom); if (!n) return null;
      const list = C.all().filter(e => !e.moi === !moi && plain(e.nom) === n);
      return list.find(e => e.type === type) || (moi ? null : list[0]) || null;
    },
    save(entry) {
      const list = C.all();
      let i = entry.uid ? list.findIndex(x => x.uid === entry.uid) : -1;
      if (i < 0 && entry.moi) i = list.findIndex(x => x.moi && x.type === entry.type);
      else if (i < 0) { const same = C.find(entry.nom, entry.type, false); if (same) i = list.findIndex(x => x.uid === same.uid); }
      let saved;
      if (i >= 0) saved = list[i] = Object.assign({}, list[i], entry, { uid: list[i].uid });
      else list.push(saved = Object.assign({ type: 'part' }, entry, { uid: uid() }));
      write(list);
      if (saved.moi) syncProfile(saved.type, saved);
      return saved;
    },
    used(id) { const list = C.all(), e = list.find(x => x.uid === id); if (e) { e.used = Date.now(); write(list); } },
    remove(ids) {
      const gone = C.all().filter(x => [].concat(ids).includes(x.uid));
      write(C.all().filter(x => !gone.some(g2 => g2.uid === x.uid)));
      gone.filter(e => e.moi).forEach(e => syncProfile(e.type, null));
    },
    /* filtre : 'tous', 'profils' ou une catégorie. pref : ce qui convient au champ passe en premier. */
    search(q, filtre, pref) {
      const words = plain(q).split(/\s+/).filter(Boolean);
      const keep = !filtre || filtre === 'tous' ? () => true : filtre === 'profils' ? e => e.moi : e => !e.moi && e.cat === filtre;
      const rank = e => pref === 'entreprise' ? (e.moi && e.type === 'pro' ? 0 : 1) : pref === 'moi' ? (e.moi && e.type === 'part' ? 0 : 1) : pref === 'clients' ? (e.cat === 'Client' ? 0 : e.moi ? 2 : 1) : pref ? (e.moi ? 1 : 0) : 0;
      return C.all().filter(e => keep(e) && words.every(w => plain([e.nom, e.contact, e.fonction, e.adr, e.cpville, e.tel, e.email, e.tva, e.notes, C.tag(e)].join(' ')).includes(w)))
        .sort((a, b) => rank(a) - rank(b) || (pref ? (b.used || 0) - (a.used || 0) : 0) || byName(a, b));
    }
  };

  /* Pastille : ronde pour une personne, carrée pour une entreprise. */
  const avatar = e => O.safeImg(e.logo) ? `<span class="cn-av pro"><img src="${O.safeImg(e.logo)}" alt=""></span>`
    : `<span class="cn-av ${e.type === 'pro' ? 'pro' : 'part'}" title="${e.type === 'pro' ? 'Entreprise ou organisation' : 'Personne'}" style="--h:${[...plain(e.nom)].reduce((n, c) => n + c.charCodeAt(0), 0) * 47 % 360}">${E(String(e.nom).replace(/^(Dr|Dre|Me|Mme|M\.|Pr)\s+/i, '').split(/\s+/).slice(0, 2).map(w => w.charAt(0)).join('').toUpperCase())}</span>`;
  const tag = e => C.tag(e) ? `<span class="cn-tag${e.moi ? ' moi' : ''}">${E(C.tag(e))}</span>` : '';

  function dialog(cls, label, html) {
    const d = document.createElement('dialog');
    d.className = 'pal cn-d ' + cls; d.setAttribute('aria-label', label); d.innerHTML = html;
    document.body.appendChild(d);
    d.addEventListener('mousedown', e => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => d.remove());
    /* Retirée tout de suite : l'événement « close » peut attendre le prochain rendu. */
    const close = d.close.bind(d); d.close = () => { close(); d.remove(); };
    d.addEventListener('click', e => { if (e.target.closest('[data-x]')) d.close(); });
    d.showModal();
    return d;
  }
  const head = titre => `<div class="cn-head"><h2>${E(titre)}</h2><button type="button" class="del" data-x aria-label="Fermer">×</button></div>`;
  C.dialog = dialog; C.head = head;

  /* ---------- La fiche : la même fenêtre depuis le carnet et depuis un document ---------- */
  const champ = ([k, l, t, only], e) => `<div class="fld${only ? ' only-' + only : ''}"><label for="cn_${only || ''}${k}">${Array.isArray(l) ? `<span class="only-part">${l[0]}</span><span class="only-pro">${l[1]}</span>` : l}</label>${k === 'civ'
    ? `<select id="cn_${only || ''}civ" name="civ">${['', 'Madame', 'Monsieur'].map(o => `<option${(e.civ || '') === o ? ' selected' : ''}>${o}</option>`).join('')}</select>`
    : t === 'area' ? `<textarea id="cn_${only || ''}${k}" name="${k}" rows="2">${E(e[k] || '')}</textarea>`
    : `<input id="cn_${only || ''}${k}" name="${k}" type="${t || 'text'}" value="${E(e[k] || '')}" autocomplete="off">`}</div>`;
  const BASE = [
    ['civ', 'Civilité', '', 'part'], ['nom', ['Prénom et nom', 'Nom de l’entreprise ou de l’organisation']], ['contact', 'Personne de contact', '', 'pro'], ['fonction', ['Métier ou fonction', 'Activité']],
    ['adr', 'Adresse'], ['cpville', 'Code postal et ville'], ['tel', 'Téléphone', 'tel'], ['email', 'E-mail', 'email']
  ];
  const BANQUE = [['iban', 'IBAN'], ['bic', 'BIC']];
  const SECTIONS = [
    ['pro', 'Informations légales', [['forme', 'Forme juridique et capital'], ['id', 'N° d’entreprise (SIREN, BCE, IDE, RCS, NEQ)'], ['tva', 'N° de TVA ou de taxes']].concat(BANQUE)],
    ['part', 'État civil et banque', [['naiss', 'Né(e) le', 'date'], ['lieu', 'Lieu de naissance'], ['piece', 'N° de pièce d’identité']].concat(BANQUE)],
    ['', 'Pays, site web et infos pratiques', [['pays', 'Pays'], ['web', 'Site web'], ['rdv', 'Prise de rendez-vous'], ['info', 'Infos utiles (imprimées sur les cartes à remettre)', 'area']]]
  ];

  C.edit = (entry, done) => {
    const e = Object.assign({ type: 'part' }, entry), moi = !!e.moi, cat = e.cat || '';
    const titre = moi ? (e.type === 'pro' ? 'Mon entreprise' : 'Moi') : e.uid ? 'Modifier le contact' : 'Nouveau contact';
    const d = dialog('cn-fiche', titre, `<form data-type="${e.type === 'pro' ? 'pro' : 'part'}" novalidate>${head(titre)}<div class="cn-body">
      ${moi ? '' : `<div class="cn-radios" role="radiogroup" aria-label="Sorte de contact">${[['part', 'Une personne'], ['pro', 'Une entreprise ou organisation']].map(([k, l]) => `<label><input type="radio" name="type" value="${k}"${e.type === k ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>`}
      ${moi && e.type === 'pro' ? `<div class="cn-logo"><span class="cn-logov">${O.safeImg(e.logo) ? `<img src="${O.safeImg(e.logo)}" alt="Logo">` : 'Aucun logo'}</span><label class="btn sm">Choisir le logo<input type="file" accept="image/*" hidden></label><button type="button" class="lnk" data-nologo${e.logo ? '' : ' hidden'}>Retirer</button></div>` : ''}
      <div class="cn-grid">${BASE.map(c => champ(c, e)).join('')}</div>
      ${moi ? '' : `<fieldset class="cn-cats"><legend>Catégorie (facultatif)</legend>${[''].concat(CATS, C.cats().filter(c => !CATS.includes(c)), cat && !CATS.includes(cat) && !C.cats().includes(cat) ? [cat] : []).map(c => `<label><input type="radio" name="cat" value="${E(c)}"${c === cat ? ' checked' : ''}><span>${c ? E(c) : 'Aucune'}</span></label>`).join('')}<input type="text" name="catnew" placeholder="Autre catégorie…" aria-label="Autre catégorie"></fieldset>`}
      ${SECTIONS.map(([only, t, champs]) => `<details class="${only ? 'only-' + only : ''}"${champs.some(c => e[c[0]]) ? ' open' : ''}><summary>${t}</summary><div class="cn-grid">${champs.map(c => champ([c[0], c[1], c[2], only], e)).join('')}</div></details>`).join('')}
      <div class="fld"><label for="cn_notes">Notes personnelles (jamais imprimées)</label><textarea id="cn_notes" name="notes" rows="2">${E(e.notes || '')}</textarea></div>
      </div><div class="cn-foot"><button class="btn primary">Enregistrer</button><button type="button" class="btn" data-x>Annuler</button></div></form>`);
    const form = d.querySelector('form');
    let logo = e.logo || '';
    form.addEventListener('change', async ev => {
      const el = ev.target;
      if (el.name === 'type') form.dataset.type = el.value;
      else if (el.type === 'file' && el.files[0]) {
        try { logo = await O.resizeImage(el.files[0], 600); form.querySelector('.cn-logov').innerHTML = `<img src="${O.safeImg(logo)}" alt="Logo">`; form.querySelector('[data-nologo]').hidden = false; }
        catch (x) { O.toast('Cette image n’a pas pu être lue.'); }
      }
    });
    form.addEventListener('input', ev => { if (ev.target.name === 'catnew' && ev.target.value) form.querySelectorAll('[name=cat]').forEach(r => r.checked = false); });
    d.querySelector('[data-nologo]')?.addEventListener('click', ev => { logo = ''; form.querySelector('.cn-logov').textContent = 'Aucun logo'; ev.target.hidden = true; });
    form.onsubmit = ev => {
      ev.preventDefault();
      const type = form.dataset.type, data = { type, moi };
      /* Les champs de l'autre sorte (personne ou entreprise) sont vidés. */
      form.querySelectorAll('.cn-body input:not([type=radio]):not([type=file]),.cn-body select,.cn-body textarea').forEach(f => {
        if (f.name === 'catnew') return;
        const bloc = f.closest('.only-part,.only-pro');
        if (bloc && !bloc.classList.contains('only-' + type)) { if (!(f.name in data)) data[f.name] = ''; }
        else data[f.name] = f.value.trim();
      });
      if (!moi) data.cat = form.elements.catnew.value.trim() || (form.querySelector('[name=cat]:checked') || {}).value || '';
      if (moi && type === 'pro') data.logo = logo;
      if (!data.nom) { O.toast('Indiquez au moins le nom.'); return form.querySelector('[name=nom]').focus(); }
      if (e.uid) data.uid = e.uid;
      const saved = C.save(data);
      d.close(); O.toast('Fiche enregistrée.'); done && done(saved);
    };
    if (!e.uid) form.querySelector('[name=nom]').focus();
  };

  /* Mon profil : la fiche existante, sinon préremplie avec ce qui a déjà été saisi sur les documents. */
  C.editProfile = (type, done) => {
    const e = Object.assign({ type, moi: true }, C.profile(type)), profile = S.get('profil', {}), p = type === 'pro' ? 'me_' : 'moi_';
    CONTACT.forEach(k => { if (profile[p + k]) e[k] = profile[p + k]; });
    C.edit(e, done);
  };

  /* ---------- Choisir dans le carnet, depuis un document ---------- */
  /* o : { titre, pref : 'entreprise' | 'moi' | 'clients' | 'contacts', multi, onPick(fiche) } */
  C.pick = o => {
    const filtres = [['tous', 'Tous']].concat(C.all().some(e => e.moi) ? [['profils', 'Mes profils']] : [], C.cats().map(c => [c, C.pluriel(c)]));
    const d = dialog('cn-pick', o.titre || 'Choisir dans mon carnet', `${head(o.titre || 'Choisir dans mon carnet')}
      <input type="search" class="cn-q" placeholder="Nom, ville, métier, téléphone…" autocomplete="off" aria-label="Chercher dans mon carnet">
      ${filtres.length > 1 ? `<div class="cn-filtres" role="group" aria-label="Filtrer">${filtres.map(([k, l], i) => `<button type="button" data-f="${E(k)}" aria-pressed="${!i}">${E(l)}</button>`).join('')}</div>` : ''}
      <div class="pal-list" role="listbox"></div>
      <div class="cn-foot between"><button type="button" class="btn sm" data-new>+ Nouveau contact</button><a href="${document.body.dataset.root || ''}carnet/">Gérer mon carnet</a>${o.multi ? '<button type="button" class="btn sm primary" data-x>Terminé</button>' : ''}</div>`);
    const q = d.querySelector('.cn-q'), list = d.querySelector('.pal-list');
    let filtre = 'tous', sel = 0, found = [];
    const added = new Set();
    const draw = () => {
      found = C.search(q.value, filtre, o.pref || 'contacts');
      sel = Math.min(sel, Math.max(0, found.length - 1));
      list.innerHTML = found.map((e, i) => `<button type="button" role="option" aria-selected="${i === sel}" data-uid="${E(e.uid)}">${avatar(e)}<span class="cn-main"><b>${E(e.nom)}</b><small>${E(C.line(e))}</small></span>${added.has(e.uid) ? '<span class="cn-tag ok">Ajouté</span>' : tag(e)}</button>`).join('')
        || `<p class="hint">${C.all().length ? 'Personne ne correspond. Essayez un autre mot, ou ajoutez ce contact.' : 'Votre carnet est vide : ajoutez une première fiche, elle servira sur tous vos documents.'}</p>`;
    };
    const choose = e => {
      C.used(e.uid); o.onPick(e);
      if (!o.multi) return d.close();
      added.add(e.uid); draw();
    };
    q.oninput = () => { sel = 0; draw(); };
    q.onkeydown = ev => {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); sel = (sel + (ev.key === 'ArrowDown' ? 1 : -1) + found.length) % (found.length || 1); draw(); list.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }); }
      else if (ev.key === 'Enter' && found[sel]) { ev.preventDefault(); choose(found[sel]); }
    };
    d.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.f) { filtre = b.dataset.f; sel = 0; d.querySelectorAll('[data-f]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }
      else if (b.dataset.uid) choose(C.get(b.dataset.uid));
      else if (b.hasAttribute('data-new')) {
        if (o.pref === 'entreprise' || o.pref === 'moi') C.editProfile(o.pref === 'moi' ? 'part' : 'pro', choose);
        else C.edit({ type: o.pref === 'clients' ? 'pro' : 'part', cat: o.pref === 'clients' ? 'Client' : '' }, choose);
      }
    });
    draw(); q.focus();
  };

  /* ---------- Préparer un document à partir d'un contact ---------- */
  const go = id => location.href = document.body.dataset.root + id + '/';
  function prepare(kind, people) {
    const e = people[0];
    if (kind === 'cartes-adresses') {
      const draft = S.get('draft:cartes-adresses', {});
      draft.adresses = people.map(C.adresse);
      S.set('draft:cartes-adresses', draft);
    } else {
      const draft = S.get('draft:' + kind, {}), p = kind === 'contrat-vente' ? 'b_' : 'cli_';
      CONTACT.forEach(k => { if (k !== 'logo') draft[p + k] = e[k] || ''; });
      if (p === 'cli_') { draft.cli_type = e.type; draft.cli_contact = e.contact || ''; }
      S.set('draft:' + kind, draft);
    }
    people.forEach(x => C.used(x.uid));
    go(kind);
  }
  /* La forme d'une fiche sur les cartes d'adresses à remettre. */
  C.adresse = e => ({ nom: e.nom, spec: e.fonction || '', adr: [e.adr, e.cpville].filter(Boolean).join('\n'), tel: e.tel || '', rdv: e.rdv || '', info: [e.info, e.web].filter(Boolean).join('\n') });

  const docsDe = e => O.history().filter(doc => O.map[doc.tool] && Object.entries(doc.values).some(([k, v]) => /(^|_)nom$/.test(k) && !/^(me|moi)_/.test(k) && plain(v) === plain(e.nom)));

  /* La fiche en lecture : coordonnées, documents à préparer, documents déjà gardés. */
  function view(e, refresh) {
    const docs = docsDe(e);
    const info = [['Personne de contact', e.contact], ['Activité', e.fonction], ['Adresse', [e.adr, e.cpville, e.pays].filter(Boolean).join(', ')], ['Téléphone', e.tel], ['E-mail', e.email], ['Site web', e.web], ['Prise de rendez-vous', e.rdv], ['Infos utiles', e.info], ['N° d’entreprise', e.id], ['N° de TVA', e.tva], ['IBAN', e.iban], ['Notes', e.notes]].filter(x => x[1]);
    const d = dialog('cn-vue', e.nom, `<div class="cn-head">${avatar(e)}<h2>${E(e.nom)}</h2>${tag(e)}<button type="button" class="del" data-x aria-label="Fermer">×</button></div>
      <div class="cn-body">
        <p class="cn-actions">${e.tel ? `<a class="btn sm" href="tel:${E(e.tel.replace(/[^+\d]/g, ''))}">Appeler</a>` : ''}${e.email ? `<a class="btn sm" href="mailto:${E(encodeURIComponent(e.email).replace(/%40/g, '@'))}">Écrire</a>` : ''}<button type="button" class="btn sm" data-edit>Modifier</button></p>
        ${info.length ? `<dl>${info.map(([l, v]) => `<dt>${l}</dt><dd>${O.nl(v)}</dd>`).join('')}</dl>` : '<p class="hint">Pas encore de coordonnées : cliquez sur « Modifier ».</p>'}
        <h3>Préparer pour ce contact</h3>
        <p class="cn-actions">${[['devis', 'Devis'], ['facture', 'Facture'], ['contrat-vente', 'Contrat de vente'], ['cartes-adresses', 'Cartes à remettre']].map(([k, l]) => `<button type="button" class="btn sm" data-doc="${k}">${O.icon(k)} ${l}</button>`).join('')}</p>
        <h3>Documents gardés (${docs.length})</h3>
        ${docs.length ? `<div class="doclist">${docs.slice(0, 8).map(x => `<button type="button" class="docrow" data-open="${E(x.id)}"><span class="ico">${O.icon(x.tool)}</span><span class="cn-main"><b>${E(x.title)}</b><small>${E(O.date(String(x.date).slice(0, 10)))}${x.total ? ' · ' + E(x.total) : ''}</small></span></button>`).join('')}</div>` : '<p class="hint">Les documents gardés à son nom apparaîtront ici.</p>'}
      </div><div class="cn-foot"><button type="button" class="lnk danger" data-rm>Supprimer ce contact</button></div>`);
    d.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-edit')) { d.close(); C.edit(e, s => { refresh(); view(s, refresh); }); }
      else if (b.dataset.doc) prepare(b.dataset.doc, [e]);
      else if (b.dataset.open) { const x = docs.find(y => y.id === b.dataset.open); S.set('draft:' + x.tool, x.values); go(x.tool); }
      else if (b.hasAttribute('data-rm') && confirm('Supprimer « ' + e.nom + ' » du carnet ?')) { C.remove(e.uid); d.close(); refresh(); }
    });
  }

  /* ---------- Importer et exporter ---------- */
  /* [colonne du modèle, champ, autres noms reconnus (exports de tableur, Outlook, Google Contacts)] */
  const COLS = [
    ['Type', 'type', ''], ['Catégorie', 'cat', 'categorie|groupe|libelles|labels|categories'], ['Civilité', 'civ', 'civilite'],
    ['Prénom', 'prenom', 'first name|given name'], ['Nom', 'famille', 'last name|family name|surname|nom de famille|name|nom complet|prenom et nom'],
    ['Entreprise', 'entreprise', 'societe|raison sociale|organisation|organization|company|organization name|organization 1 name'],
    ['Personne de contact', 'contact', 'contact|a l attention de'], ['Métier ou activité', 'fonction', 'metier|fonction|activite|specialite|profession|job title|organization title|organization 1 title'],
    ['Adresse', 'adr', 'rue|address|street|business street|home street|address 1 street'], ['Code postal', 'cp', 'cp|npa|postal code|business postal code|home postal code|address 1 postal code'],
    ['Ville', 'ville', 'localite|city|business city|home city|address 1 city'], ['Pays', 'pays', 'country|business country region|address 1 country'],
    ['Téléphone', 'tel', 'tel|gsm|mobile|portable|phone|mobile phone|business phone|home phone|phone 1 value'],
    ['E-mail', 'email', 'email|courriel|mail|adresse e mail|e mail address|e mail 1 value'], ['Site web', 'web', 'site|web|website|web page|website 1 value'],
    ['Prise de rendez-vous', 'rdv', 'rendez vous|rdv'], ['Infos utiles', 'info', 'infos|informations'],
    ['Forme juridique', 'forme', 'forme'], ['N° d’entreprise', 'id', 'n entreprise|numero d entreprise|siret|siren|bce|ide|rcs|neq'], ['N° de TVA', 'tva', 'tva|numero de tva|n tva|vat'],
    ['IBAN', 'iban', ''], ['BIC', 'bic', 'swift'], ['Notes', 'notes', 'note|remarques|remarque|commentaire']
  ];
  const norm = s => plain(s).replace(/[^a-z0-9]+/g, ' ').trim();
  const champDe = entete => (COLS.find(([l, , alias]) => [norm(l)].concat(alias ? alias.split('|') : []).includes(norm(entete))) || [])[1];

  /* CSV : séparateur ; , ou tabulation reconnu sur la première ligne ; guillemets et retours à la ligne gérés. */
  C.parseCSV = text => {
    text = text.replace(/^﻿/, '');
    const first = text.split(/\r?\n/, 1)[0], sep = [';', '\t', ','].sort((a, b) => first.split(b).length - first.split(a).length)[0];
    const rows = [[]]; let cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else if (c === '"' && !cell) quoted = true;
      else if (c === sep) { rows[rows.length - 1].push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; rows[rows.length - 1].push(cell); cell = ''; rows.push([]); }
      else cell += c;
    }
    rows[rows.length - 1].push(cell);
    return rows.filter(r => r.some(x => x.trim()));
  };

  /* Une ligne lue devient une fiche. */
  function fiche(v) {
    const personne = [v.prenom, v.famille].filter(Boolean).join(' ');
    const t = norm(v.type);
    const type = /^(entreprise|organisation|societe|pro|professionnel)/.test(t) ? 'pro' : /^(personne|particulier|part)/.test(t) ? 'part' : (v.entreprise || v.forme || v.tva || v.id) ? 'pro' : 'part';
    const e = { type, nom: type === 'pro' ? v.entreprise || personne : personne || v.entreprise };
    if (type === 'pro' && v.entreprise && personne) e.contact = personne;
    ['contact', 'cat', 'civ', 'fonction', 'adr', 'pays', 'tel', 'email', 'web', 'rdv', 'info', 'forme', 'id', 'tva', 'iban', 'bic', 'notes'].forEach(k => { if (v[k]) e[k] = v[k]; });
    const cpville = v.cpville || [v.cp, v.ville].filter(Boolean).join(' ');
    if (cpville) e.cpville = cpville;
    if (e.civ) e.civ = /^(mme|madame|mrs|ms|f)/i.test(e.civ) ? 'Madame' : /^(m|monsieur|mr)\.?$/i.test(e.civ) || /^monsieur/i.test(e.civ) ? 'Monsieur' : '';
    if (e.cat) { const c = e.cat.split(/:::|,|;/)[0].replace(/^\*\s*/, '').trim(); e.cat = CATS.find(x => plain(x) === plain(c) || plain(C.pluriel(x)) === plain(c)) || c; }
    return e;
  }
  C.fromCSV = text => {
    const rows = C.parseCSV(text), heads = rows.shift() || [];
    const fields = heads.map(h => norm(h) === 'code postal et ville' ? 'cpville' : champDe(h));
    const list = [], ignored = heads.filter((h, i) => !fields[i] && h.trim());
    let vides = 0;
    rows.forEach(r => {
      const v = {};
      fields.forEach((f, i) => { const x = String(r[i] || '').trim().replace(/^'(?=[=+\-@])/, ''); if (f && x && !v[f]) v[f] = x; });
      const e = fiche(v);
      if (/^exemple\b/i.test(e.nom || '')) return;
      if (e.nom) list.push(e); else vides++;
    });
    return { list, ignored, vides, ok: fields.some(f => f === 'famille' || f === 'entreprise' || f === 'prenom') };
  };

  /* Fiches de contact du téléphone ou du logiciel de messagerie (.vcf). */
  C.fromVCF = text => {
    const lines = text.replace(/\r\n?/g, '\n').replace(/=\n/g, '').replace(/\n[ \t]/g, '').split('\n');
    const un = s => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1').trim();
    const list = []; let v = null, fn = '', n = null, vides = 0;
    lines.forEach(line => {
      const m = line.match(/^(?:[\w-]+\.)?([A-Za-z-]+)((?:;[^:]*)?):(.*)$/); if (!m) return;
      const key = m[1].toUpperCase(), params = m[2].toUpperCase(); let val = m[3];
      if (key === 'BEGIN') { v = {}; fn = ''; n = null; return; }
      if (!v) return;
      if (params.includes('QUOTED-PRINTABLE')) val = new TextDecoder(params.includes('8859') ? 'windows-1252' : 'utf-8').decode(Uint8Array.from(val.replace(/=([0-9A-F]{2})|([\s\S])/gi, (x, h, c) => h ? String.fromCharCode(parseInt(h, 16)) : c), c => c.charCodeAt(0)));
      const parts = val.split(/(?<!\\);/).map(un);
      if (key === 'FN') fn = un(val);
      else if (key === 'N') n = parts;
      else if (key === 'ORG') v.entreprise = parts[0];
      else if (key === 'TITLE') v.fonction = v.fonction || un(val);
      else if (key === 'TEL') v.tel = v.tel || un(val).replace(/^tel:/i, '');
      else if (key === 'EMAIL') v.email = v.email || un(val);
      else if (key === 'URL') v.web = v.web || un(val);
      else if (key === 'NOTE') v.notes = un(val);
      else if (key === 'CATEGORIES') v.cat = un(val);
      else if (key === 'ADR' && !v.adr) { v.adr = parts[2] || ''; v.ville = parts[3] || ''; v.cp = parts[5] || ''; v.pays = parts[6] || ''; }
      else if (key === 'END') {
        if (n && (n[0] || n[1])) { v.famille = n[0] || ''; v.prenom = n[1] || ''; if (n[3]) v.prenom = [n[3], v.prenom].filter(Boolean).join(' '); }
        else if (fn && fn !== v.entreprise) v.famille = fn;
        /* Une fiche de personne reste une personne, même avec un employeur. */
        if ([v.prenom, v.famille].some(Boolean)) { v.type = 'Personne'; if (v.entreprise && !v.fonction) v.fonction = v.entreprise; }
        const e = fiche(v);
        if (e.nom) list.push(e); else vides++;
        v = null;
      }
    });
    return { list, ignored: [], vides, ok: true };
  };

  const decode = buf => {
    const b = new Uint8Array(buf);
    if (b[0] === 0xFF && b[1] === 0xFE) return new TextDecoder('utf-16le').decode(buf);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (x) { return new TextDecoder('windows-1252').decode(buf); }
  };

  /* Une apostrophe devant = + - @ empêche le tableur d'y voir une formule. */
  const csv = rows => new Blob(['﻿' + rows.map(r => r.map(x => '"' + String(x || '').replace(/^[=+\-@\t\r]/, m => /^-?[\d\s]+([,.]\d+)?$/.test(String(x)) ? m : "'" + m).replace(/"/g, '""') + '"').join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const ligne = e => {
    const m = String(e.cpville || '').match(/^\s*((?:[A-Z]{1,2}-)?\d[\dA-Z]{2,4}(?:\s?\d[A-Z]\d)?)\s+(.*)$/i);
    const v = Object.assign({}, e, { type: e.type === 'pro' ? 'Entreprise' : 'Personne', cp: m ? m[1] : '', ville: m ? m[2] : e.cpville, famille: e.type === 'part' ? e.nom : '', entreprise: e.type === 'pro' ? e.nom : '' });
    return COLS.map(([, k]) => v[k]);
  };
  C.template = () => {
    const ex = o => COLS.map(([, k]) => o[k] || '');
    return csv([COLS.map(c => c[0]),
      ex({ type: 'Entreprise', cat: 'Client', entreprise: 'Exemple SRL (ligne à supprimer)', contact: 'Jeanne Martin', adr: '12 rue des Lilas', cp: '4000', ville: 'Liège', pays: 'Belgique', tel: '04 000 00 00', email: 'contact@exemple.test', tva: 'BE0000000000' }),
      ex({ type: 'Personne', cat: 'Spécialiste', civ: 'Madame', prenom: 'Exemple', famille: 'Dupont (ligne à supprimer)', fonction: 'Kinésithérapeute', adr: '3 quai des Arts', cp: '54000', ville: 'Nancy', tel: '03 00 00 00 00', rdv: 'par téléphone, le matin' })]);
  };
  C.toCSV = list => csv([COLS.map(c => c[0])].concat(list.map(ligne)));
  C.toVCF = list => {
    const s = x => String(x || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
    return new Blob([list.map(e => ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + s(e.nom), e.type === 'pro' ? 'ORG:' + s(e.nom) : 'N:' + s(e.nom.split(' ').slice(1).join(' ') || e.nom) + ';' + s(e.nom.includes(' ') ? e.nom.split(' ')[0] : '') + ';;;',
      e.fonction && 'TITLE:' + s(e.fonction), e.tel && 'TEL:' + s(e.tel), e.email && 'EMAIL:' + s(e.email), e.web && 'URL:' + s(e.web), (e.adr || e.cpville) && 'ADR:;;' + s(e.adr) + ';' + s(e.cpville) + ';;;' + s(e.pays), e.cat && 'CATEGORIES:' + s(e.cat), e.notes && 'NOTE:' + s(e.notes), 'END:VCARD'].filter(Boolean).join('\r\n')).join('\r\n')], { type: 'text/vcard;charset=utf-8' });
  };

  function importer(refresh) {
    const d = dialog('cn-import', 'Importer des contacts', `${head('Importer des contacts')}<div class="cn-body">
      <p><b>1.</b> Téléchargez le modèle, remplissez-le dans Excel, Numbers ou LibreOffice (une ligne par contact), puis enregistrez-le au format CSV.</p>
      <p class="cn-actions"><button type="button" class="btn sm" data-tpl>Télécharger le modèle CSV</button></p>
      <p><b>2.</b> Choisissez votre fichier. Un export d’Outlook ou de Google Contacts, des fiches de téléphone (.vcf) ou une sauvegarde Outilys (.json) conviennent aussi.</p>
      <p class="cn-actions"><label class="btn primary">Choisir un fichier<input type="file" accept=".csv,.txt,.tsv,.vcf,.json,text/csv,text/vcard,application/json" hidden></label></p>
      <div class="cn-apercu" aria-live="polite"></div></div>`);
    const out = d.querySelector('.cn-apercu');
    let lu = null;
    d.querySelector('[data-tpl]').onclick = () => O.download(C.template(), 'modele-contacts-outilys.csv');
    d.querySelector('input[type=file]').onchange = async ev => {
      const f = ev.target.files[0]; ev.target.value = '';
      if (!f) return;
      /* Une sauvegarde Outilys : reprise complète (profils, logos et toutes les fiches). */
      if (/\.json$/i.test(f.name) || f.type === 'application/json') { d.close(); return O.restaurer(f, refresh); }
      if (f.size > 4e6) return out.innerHTML = '<p class="cn-err">Ce fichier est trop gros (4 Mo au plus).</p>';
      const text = decode(await f.arrayBuffer());
      lu = /^\s*BEGIN:VCARD/i.test(text) ? C.fromVCF(text) : C.fromCSV(text);
      if (!lu.ok || !lu.list.length) return out.innerHTML = `<p class="cn-err">${lu.ok ? 'Aucun contact trouvé dans ce fichier.' : 'Colonnes non reconnues : il faut au moins une colonne « Nom » ou « Entreprise ». Partez du modèle.'}</p>`;
      /* Doublons : même nom et même sorte, dans le carnet ou plus haut dans le fichier. */
      const seen = new Set(C.contacts().map(e => e.type + plain(e.nom)));
      let doubles = 0;
      lu.list.forEach(e => { const k = e.type + plain(e.nom); e.double = seen.has(k); if (e.double) doubles++; seen.add(k); });
      const n = lu.list.length;
      out.innerHTML = `<p><b>${n} contact${n > 1 ? 's' : ''} reconnu${n > 1 ? 's' : ''}</b>${doubles ? `, dont ${doubles} déjà présent${doubles > 1 ? 's' : ''}` : ''}${lu.vides ? `. ${lu.vides} ligne(s) sans nom laissée(s) de côté` : ''}.</p>
        ${lu.ignored.length ? `<p class="hint">Colonnes non reprises : ${E(lu.ignored.slice(0, 8).join(', '))}${lu.ignored.length > 8 ? '…' : ''}</p>` : ''}
        <div class="cn-table"><table><tr><th>Nom</th><th>Catégorie</th><th>Ville</th><th>Téléphone</th></tr>${lu.list.slice(0, 6).map(e => `<tr><td>${E(e.nom)}</td><td>${E(e.cat)}</td><td>${E(e.cpville)}</td><td>${E(e.tel)}</td></tr>`).join('')}</table></div>
        ${n > 6 ? `<p class="hint">… et ${n - 6} autres.</p>` : ''}
        ${doubles ? '<div class="fld"><label for="cn_dbl">Contacts déjà présents</label><select id="cn_dbl"><option value="maj">Les compléter avec le fichier</option><option value="garder">Les laisser tels quels</option></select></div>' : ''}
        <div class="fld"><label for="cn_catimp">Catégorie pour ceux qui n’en ont pas</label><select id="cn_catimp"><option value="">Aucune</option>${CATS.map(c => `<option>${c}</option>`).join('')}</select></div>
        <p class="cn-actions"><button type="button" class="btn primary" data-go>Importer</button></p>`;
      out.querySelector('[data-go]').onclick = () => {
        const garder = (out.querySelector('#cn_dbl') || {}).value === 'garder', cat = out.querySelector('#cn_catimp').value;
        /* Écrit en une fois : des milliers de lignes restent rapides. */
        const list = C.all(), index = new Map(list.filter(x => !x.moi).map(x => [x.type + plain(x.nom), x]));
        let done = 0;
        lu.list.forEach(e => {
          const data = Object.assign({}, e); delete data.double;
          if (!data.cat && cat) data.cat = cat;
          const same = index.get(data.type + plain(data.nom));
          if (same) { if (!garder) { Object.assign(same, data); done++; } }
          else { data.uid = uid(); list.push(data); index.set(data.type + plain(data.nom), data); done++; }
        });
        if (!write(list) && C.contacts().length < index.size) return O.toast('Le navigateur n’a plus de place pour tout enregistrer.');
        d.close(); refresh(); O.toast(done + ' contact' + (done > 1 ? 's' : '') + ' importé' + (done > 1 ? 's' : '') + '.');
      };
    };
  }

  /* ---------- La page « Mon carnet » ---------- */
  C.page = main => {
    let q = '', filtre = 'tous';
    const chosen = new Set();
    main.innerHTML = `<div class="wrap page-text cn-page"><h1>Mon carnet</h1>
      <p>Saisissez une fois, reprenez partout : devis, factures, contrats, courriers et cartes. Tout reste dans ce navigateur.</p>
      <h2>Mes profils</h2><div class="cn-profils"></div>
      <div class="cn-titre"><h2>Mes contacts <span class="cn-n"></span></h2><div class="cn-actions"><button type="button" class="btn" data-import>Importer</button><button type="button" class="btn primary" data-add>+ Ajouter un contact</button></div></div>
      <input type="search" class="cn-q" placeholder="Chercher un nom, une ville, un métier…" aria-label="Chercher un contact">
      <div class="cn-filtres" role="group" aria-label="Filtrer par catégorie"></div>
      <div class="cn-barre" hidden></div>
      <div class="cn-liste"></div>
      <p class="cn-actions cn-export"><span class="hint">Exporter :</span><button type="button" class="lnk" data-export="json">tout le carnet (sauvegarde, réimportable)</button><button type="button" class="lnk" data-export="csv">tableur (CSV)</button><button type="button" class="lnk" data-export="vcf">téléphone (vCard)</button><a class="lnk" href="${document.body.dataset.root}sauvegarde/">sauvegarder toutes mes données</a></p></div>`;
    const $ = s => main.querySelector(s);
    const draw = () => {
      const contacts = C.contacts(), cats = C.cats();
      if (!cats.includes(filtre)) filtre = 'tous';
      chosen.forEach(id => { if (!contacts.some(e => e.uid === id)) chosen.delete(id); });
      $('.cn-profils').innerHTML = [['part', 'Moi', 'Pour vos courriers, contrats et attestations.'], ['pro', 'Mon entreprise', 'Logo, numéros et compte pour vos devis et factures.']].map(([type, titre, aide]) => {
        const e = C.profile(type);
        return e ? `<article class="cn-profil">${avatar(e)}<div class="cn-main"><span class="cn-k">${titre}</span><b>${E(e.nom)}</b><small>${E(C.line(e)) || 'À compléter'}</small></div><button type="button" class="btn sm" data-profil="${type}">Modifier</button><button type="button" class="del" data-rmp="${E(e.uid)}" aria-label="Effacer ce profil">×</button></article>`
          : `<button type="button" class="cn-profil vide" data-profil="${type}"><span class="cn-av ${type}">+</span><span class="cn-main"><b>${titre}</b><small>${aide}</small></span></button>`;
      }).join('');
      $('.cn-n').textContent = contacts.length ? contacts.length : '';
      $('.cn-q').hidden = contacts.length < 2; $('.cn-export').hidden = !contacts.length;
      $('.cn-filtres').innerHTML = cats.length ? [['tous', 'Tous', contacts.length]].concat(cats.map(c => [c, C.pluriel(c), contacts.filter(e => e.cat === c).length])).map(([k, l, n]) => `<button type="button" data-f="${E(k)}" aria-pressed="${k === filtre}">${E(l)} <i>${n}</i></button>`).join('') : '';
      const found = C.search(q, filtre).filter(e => !e.moi);
      let letter = '';
      $('.cn-liste').innerHTML = found.map(e => {
        const l = plain(e.nom.replace(/^(Dr|Dre|Me|Mme|M\.|Pr)\s+/i, '')).charAt(0).toUpperCase();
        const sep = found.length > 12 && l !== letter ? `<h3>${E(letter = l)}</h3>` : '';
        return sep + `<div class="cn-row${chosen.has(e.uid) ? ' on' : ''}"><input type="checkbox" data-sel="${E(e.uid)}"${chosen.has(e.uid) ? ' checked' : ''} aria-label="Sélectionner ${E(e.nom)}"><button type="button" data-voir="${E(e.uid)}">${avatar(e)}<span class="cn-main"><b>${E(e.nom)}</b><small>${E(C.line(e))}</small></span>${tag(e)}</button></div>`;
      }).join('') || (contacts.length ? '<p class="hint">Aucun contact ne correspond.</p>'
        : '<div class="cn-rien"><p><b>Aucun contact pour l’instant.</b><br>Ajoutez un client, un fournisseur, un spécialiste… ou importez toute votre liste d’un coup.</p><p class="cn-actions"><button type="button" class="btn primary" data-add>+ Ajouter un contact</button><button type="button" class="btn" data-import>Importer un fichier</button></p></div>');
      const n = chosen.size;
      $('.cn-barre').hidden = !n;
      $('.cn-barre').innerHTML = `<b>${n} sélectionné${n > 1 ? 's' : ''}</b><button type="button" class="btn sm" data-bulk="cartes">Imprimer en cartes à remettre</button><button type="button" class="btn sm" data-bulk="csv">Exporter</button><button type="button" class="btn sm" data-bulk="rm">Supprimer</button><button type="button" class="lnk" data-bulk="tous">Tout sélectionner</button><button type="button" class="lnk" data-bulk="rien">Annuler</button>`;
    };
    const choisis = () => C.contacts().filter(e => chosen.has(e.uid)).sort(byName);
    $('.cn-q').oninput = e => { q = e.target.value; draw(); };
    main.addEventListener('change', e => { const id = e.target.dataset && e.target.dataset.sel; if (id) { e.target.checked ? chosen.add(id) : chosen.delete(id); draw(); } });
    main.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      const d = b.dataset;
      if (b.hasAttribute('data-add')) C.edit({ type: 'part', cat: filtre === 'tous' ? '' : filtre }, draw);
      else if (b.hasAttribute('data-import')) importer(draw);
      else if (d.profil) C.editProfile(d.profil, draw);
      else if (d.rmp) { if (confirm('Effacer ce profil ? Il ne sera plus repris sur vos documents.')) { C.remove(d.rmp); draw(); } }
      else if (d.voir) view(C.get(d.voir), draw);
      else if (d.f) { filtre = d.f; draw(); }
      else if (d.export === 'json') O.telechargerCarnet();
      else if (d.export) { const list = C.contacts().sort(byName); O.download(d.export === 'csv' ? C.toCSV(list) : C.toVCF(list), 'mes-contacts-' + O.today() + '.' + d.export); }
      else if (d.bulk === 'cartes') prepare('cartes-adresses', choisis());
      else if (d.bulk === 'csv') O.download(C.toCSV(choisis()), 'mes-contacts-' + O.today() + '.csv');
      else if (d.bulk === 'rm') { if (confirm('Supprimer ' + chosen.size + ' contact(s) du carnet ?')) { C.remove([...chosen]); chosen.clear(); draw(); } }
      else if (d.bulk === 'tous') { C.search(q, filtre).filter(e => !e.moi).forEach(e => chosen.add(e.uid)); draw(); }
      else if (d.bulk === 'rien') { chosen.clear(); draw(); }
    });
    draw();
  };
})(window);
