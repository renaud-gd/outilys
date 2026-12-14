/* Outilys — en-tête, pied de page, accueil et pages du site. */
(function (g) {
  'use strict';
  const O = g.O, E = O.esc, S = O.store;
  const body = document.body;
  const root = body.dataset.root || '';
  const file = location.protocol === 'file:' ? 'index.html' : '';
  const url = p => (root + (p ? p + '/' : '') + file) || './';
  O.url = url;

  const st = document.createElement('style'); st.textContent = O.fontCSS(root); document.head.appendChild(st);

  const logo = () => `<a class="brand" href="${url('')}" aria-label="Outilys, accueil"><img src="${root}assets/img/logo.svg" alt="" width="38" height="38"><span>outil<i>ys</i></span></a>`;
  const theme = () => S.get('theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const applyTheme = t => document.documentElement.dataset.theme = t;
  applyTheme(theme());

  function header() {
    const h = document.createElement('header');
    h.className = 'top';
    h.innerHTML = `${logo()}<nav><a href="${url('')}#outils">Outils</a><a href="${url('editeur-pdf')}">PDF</a><a href="${url('mes-documents')}">Mes documents</a><a href="${url('carnet')}">Mon carnet</a><a href="${url('catalogue')}">Mon catalogue</a><a href="${url('sauvegarde')}">Sauvegarde</a><a href="${url('sources')}">Sources</a></nav>
      <div class="topright"><button class="btn sm findbtn" id="findBtn" type="button" aria-label="Rechercher un outil">${O.icon('_find')}<span>Rechercher</span></button><button class="btn sm primary" id="installBtn" type="button" hidden>Installer</button><label class="sr" for="paysTop">Votre pays</label><select id="paysTop">${O.TOUS.map(c => `<option value="${c}"${c === O.country() ? ' selected' : ''}>${O.PAYS[c].nom}</option>`).join('')}</select>
      <button class="icon" id="themeBtn" type="button" aria-label="Changer de thème" title="Thème clair ou sombre">${O.icon('_theme')}</button></div>`;
    body.prepend(h);
    /* Accessibilité : lien pour passer directement au contenu, page en cours signalée dans le menu. */
    const main = document.querySelector('main');
    if (main) { main.id = main.id || 'contenu'; main.tabIndex = -1; const sk = document.createElement('a'); sk.className = 'skip'; sk.href = '#' + main.id; sk.textContent = 'Aller au contenu'; body.prepend(sk); }
    h.querySelectorAll('nav a').forEach(a => { if (a.pathname === location.pathname && !a.hash) a.setAttribute('aria-current', 'page'); });
    h.querySelector('#findBtn').onclick = palette;
    h.querySelector('#installBtn').onclick = install;
    showInstall();
    h.querySelector('#themeBtn').onclick = () => { const t = theme() === 'dark' ? 'light' : 'dark'; S.set('theme', t); applyTheme(t); };
    h.querySelector('#paysTop').onchange = e => {
      S.set('pays', e.target.value);
      if (O.docPays) O.docPays(e.target.value);
      else if (O.onCountry) O.onCountry(e.target.value);
    };
  }
  /* Clavier : dans un groupe de choix (boutons radio ou onglets), les flèches passent au choix voisin et le sélectionnent. */
  document.addEventListener('keydown', e => {
    if (!/^(ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Home|End)$/.test(e.key)) return;
    const b = e.target.closest && e.target.closest('[role=radio],[role=tab]'); if (!b) return;
    const grp = b.closest('[role=radiogroup],[role=tablist]'); if (!grp) return;
    const all = [...grp.querySelectorAll('[role=radio],[role=tab]')].filter(x => !x.disabled && x.offsetParent !== null), i = all.indexOf(b);
    if (i < 0) return;
    e.preventDefault();
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : (i + (/Left|Up/.test(e.key) ? -1 : 1) + all.length) % all.length;
    const k = all[j], id = x => JSON.stringify(Object.assign({}, x.dataset)), marque = id(k);
    k.click();
    /* Le groupe a pu être redessiné : on remet le focus sur le bouton équivalent. */
    requestAnimationFrame(() => { const n = k.isConnected ? k : [...document.querySelectorAll('[role=radio],[role=tab]')].find(x => id(x) === marque); n && n.focus(); });
  });
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const favs = () => S.get('favoris', []).filter(id => O.map[id]);

  /* ---------- Recherche : sans accents, sans pluriels, avec synonymes et petites fautes de frappe ---------- */
  const MOTS = {
    lettre: 'courrier lettre type modele correspondance reclamation demande ecrire envoyer administration enveloppe fenetre',
    devis: 'estimation chiffrage proposition offre prix soumission', facture: 'facturation honoraires invoice', 'facture-avoir': 'note credit remboursement annulation',
    'facture-acompte': 'avance arrhes', 'bon-commande': 'commande', 'bon-livraison': 'livraison bl', 'note-de-frais': 'remboursement depense frais kilometrique',
    'carte-visite': 'carte pro business', 'carte-rendez-vous': 'rdv coiffeur cabinet', 'cartes-adresses': 'adresse specialiste medecin patient', 'cartes-a-completer': 'wifi paiement mot carte blanche',
    'contrat-travail': 'cdi cdd embauche emploi salarie', 'certificat-travail': 'attestation employeur fin contrat', 'solde-tout-compte': 'stc depart licenciement',
    'lettre-demission': 'demission quitter emploi preavis', cv: 'curriculum vitae resume', 'lettre-motivation': 'candidature emploi stage', 'affiche-recrutement': 'recrute embauche offre emploi',
    'quittance-loyer': 'loyer locataire proprietaire bail', 'attestation-hebergement': 'hebergement domicile heberge', 'mandat-vente': 'agence immobilier', 'affiche-immobiliere': 'vendre louer maison appartement',
    'etiquette-energie': 'dpe ges peb classe energie', 'etiquette-boite-lettres': 'boite lettre stop pub', 'lettre-resiliation': 'resilier abonnement assurance mutuelle box internet telephone salle sport bail',
    'mise-en-demeure': 'relance impaye reclamation recouvrement', 'feuille-signatures': 'petition emargement presence signature', questionnaire: 'sondage enquete', 'affiche-menu': 'restaurant menu',
    'affiche-vente': 'vendre voiture velo annonce', 'reconnaissance-dette': 'pret argent dette emprunt', procuration: 'pouvoir mandat', 'recu-paiement': 'recu paiement espece',
    'autorisation-parentale': 'autorisation sortie enfant mineur', 'contrat-vente': 'vendre vente voiture vehicule moto cession', 'etat-des-lieux': 'edl location entree sortie', 'demande-conges': 'conge vacance absence',
    'calcul-tva': 'ht ttc taxe tps tvq', 'salaire-brut-net': 'salaire paie', imc: 'poids taille masse corporelle', calendrier: 'agenda annee ferie', planning: 'horaire equipe',
    'tables-multiplication': 'multiplication table addition', feuilles: 'papier seyes quadrille', 'feuille-reponses': 'qcm examen', 'photos-pdf': 'scan scanner image photo jpg convertir',
    'etiquettes-maison': 'confiture bocal', 'cahier-vacances': 'exercice ete', 'editeur-pdf': 'modifier editer convertir pdf signer remplir organiser page fusionner compresser word image'
  };
  const VIDES = new Set('a au aux d de des du en et l la le les ma mes mon pour un une sur avec faire creer modele gratuit en ligne'.split(' '));
  const racine = w => w.length > 3 ? w.replace(/(aux|s|x)$/, m => m === 'aux' ? 'al' : '') : w;
  const motsDe = s => plain(s).split(/[^a-z0-9]+/).filter(w => w && !VIDES.has(w)).map(racine);
  const ecart = (a, b, max) => {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  };
  let index = null;
  O.chercher = query => {
    index = index || O.tools.map(t => ({ id: t.id, title: t.title, titre: motsDe(t.title), mots: motsDe(t.title + ' ' + t.desc + ' ' + O.CATS.find(c => c.id === t.cat).name + ' ' + (MOTS[t.id] || '')) }))
      .concat({ id: 'editeur-pdf', title: 'Modifier et convertir un PDF', titre: motsDe('pdf'), mots: motsDe(MOTS['editeur-pdf']) });
    const q = motsDe(query);
    if (!q.length) return null;
    const note = (w, liste) => {
      let best = 0;
      for (const m of liste) {
        if (m === w) return 1;
        if (w.length >= 2 && m.startsWith(w)) best = Math.max(best, .9);
        else if (w.length >= 4 && ecart(w, m, w.length >= 8 ? 2 : 1) <= (w.length >= 8 ? 2 : 1)) best = Math.max(best, .6);
      }
      return best;
    };
    return index.map(t => {
      let score = 0, ok = 0;
      q.forEach(w => { const s = Math.max(note(w, t.titre) * 3, note(w, t.mots)); if (s) { ok++; score += s; } });
      return { id: t.id, title: t.title, score: ok === q.length ? score + 100 : score, ok };
    }).filter(t => t.ok === q.length || (q.length > 2 && t.ok >= q.length - 1)).sort((a, b) => b.score - a.score);
  };

  /* ---------- Recherche rapide : Ctrl/⌘ K ou « / » depuis n'importe quelle page ---------- */
  function palette() {
    if (document.querySelector('.pal')) return;
    const d = document.createElement('dialog');
    d.className = 'pal'; d.setAttribute('aria-label', 'Rechercher un outil');
    d.innerHTML = '<input type="search" placeholder="Facture, bail, procuration…" autocomplete="off" aria-label="Rechercher un outil"><div class="pal-list" role="listbox"></div><p class="pal-help">↑ ↓ pour choisir · Entrée pour ouvrir · Échap pour fermer</p>';
    body.appendChild(d);
    const q = d.querySelector('input'), list = d.querySelector('.pal-list');
    const all = O.tools.map(t => ({ id: t.id, title: t.title })).concat({ id: 'editeur-pdf', title: 'Modifier et convertir un PDF' });
    let sel = 0, found = [];
    const draw = () => {
      const res = O.chercher(q.value);
      if (res) found = res;
      else { found = all.slice(); const first = favs().concat(S.get('recents', [])); found.sort((a, b) => (first.indexOf(a.id) + 1 || 99) - (first.indexOf(b.id) + 1 || 99)); }
      found = found.slice(0, 8); sel = Math.min(sel, Math.max(0, found.length - 1));
      list.innerHTML = found.map((t, i) => `<a role="option" aria-selected="${i === sel}" href="${url(t.id)}">${O.icon(t.id)}<span>${t.title}</span></a>`).join('') || '<p class="hint">Aucun outil ne correspond.</p>';
    };
    q.oninput = () => { sel = 0; draw(); };
    q.onkeydown = e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % (found.length || 1); draw(); }
      else if (e.key === 'Enter' && found[sel]) { e.preventDefault(); location.href = url(found[sel].id); }
    };
    d.onclick = e => { if (e.target === d) d.close(); };
    d.onclose = () => d.remove();
    draw(); d.showModal(); q.focus();
  }
  document.addEventListener('keydown', e => {
    if ((e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !e.target.matches('input,textarea,select'))) { e.preventDefault(); palette(); }
  });

  /* ---------- Installation sur l'écran d'accueil ---------- */
  let prompt = null;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  function showInstall() { const b = document.getElementById('installBtn'); if (b) b.hidden = installed() || !(prompt || ios); }
  async function install() {
    if (prompt) { prompt.prompt(); await prompt.userChoice; prompt = null; showInstall(); }
    else O.toast('Sur iPhone et iPad : bouton Partager, puis « Sur l’écran d’accueil ».');
  }
  g.addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; showInstall(); });
  g.addEventListener('appinstalled', () => { prompt = null; showInstall(); });
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register(root + 'sw.js').catch(() => { });

  function footer() {
    const f = document.createElement('footer');
    f.className = 'bottom';
    f.innerHTML = `<div class="wrap"><div class="fgrid"><div>${logo()}<p>Vos documents et calculs du quotidien, gratuits, sans compte, et qui restent chez vous.</p></div>
      ${O.CATS.slice(0, 4).map(c => `<div><h3>${c.name}</h3>${O.tools.filter(t => t.cat === c.id).slice(0, 5).map(t => `<a href="${url(t.id)}">${t.title}</a>`).join('')}</div>`).join('')}</div>
      <p class="disc"><strong>Décharge de responsabilité.</strong> ${O.DISCLAIMER}</p>
      <p class="legalnav"><a href="${url('mentions-legales')}">Mentions légales et confidentialité</a> · <a href="${url('sources')}">Sources et mises à jour</a> · <a href="${url('mes-documents')}">Gérer mes données</a> · <a href="https://github.com/renaudgo04/outilys" rel="noopener">Code source libre (GitHub)</a><br>Outilys · outilys.cloud · Mise à jour : ${O.date(O.MAJ)}</p></div>`;
    body.appendChild(f);
  }

  const card = t => {
    const c = O.CATS.find(x => x.id === t.cat);
    return `<a class="tool" href="${url(t.id)}" style="--c:${c.color}" data-id="${t.id}"><span class="ico">${O.icon(t.id)}</span><span><b>${t.title}</b><small>${t.desc}</small></span></a>`;
  };

  function home(main) {
    const recents = S.get('recents', []).map(id => O.map[id]).filter(Boolean);
    main.innerHTML = `
    <section class="hero"><div class="wrap hero-in">
      <div>
        <p class="kicker">Gratuit · Sans compte · Aucun traceur · Code ouvert</p>
        <h1>Vos papiers,<br><em>prêts en deux minutes.</em></h1>
        <p class="lead">Devis, factures, contrats, quittances, cartes de visite… ${O.tools.length} outils clairs, adaptés à la France, à la Belgique, à la Suisse, au Luxembourg et au Québec.</p>
        <div class="search"><input id="q" type="search" placeholder="Que voulez-vous faire ? (facture, bail, calendrier…)" autocomplete="off" aria-label="Rechercher un outil"><kbd>/</kbd></div>
        <div class="quick">${['facture', 'devis', 'carte-visite', 'quittance-loyer', 'cv'].map(id => `<a href="${url(id)}">${O.icon(id)} ${O.map[id].title}</a>`).join('')}</div>
      </div>
      <div class="deco-docs" aria-hidden="true">
        <div class="dd dd1"><i class="dh"></i><i></i><i></i><i class="s"></i><div class="dt"><i></i><i></i><i></i></div><b>1 248,00 €</b></div>
        <div class="dd dd2"><img src="${root}assets/img/logo.svg" alt=""><span>Camille Durand</span><small>Fleuriste créatrice</small></div>
        <div class="dd dd3"><span>✓</span> PDF téléchargé</div>
      </div>
    </div></section>
    <div class="wrap" id="outils">
      ${favs().length ? `<section class="cat recents"><h2>Mes favoris</h2><div class="tools">${favs().map(id => O.map[id]).filter(Boolean).map(card).join('')}</div></section>` : ''}
      <a class="offic" href="${url('carnet')}">${O.icon('_user')}<span><b>Mon carnet</b><small>Vos identités, vos clients et vos contacts : saisis une fois, repris sur chaque document.</small></span></a>
      <a class="offic" href="${url('catalogue')}">${O.icon('_tag')}<span><b>Mon catalogue</b><small>Vos prestations et articles avec leurs prix : choisis en un clic sur vos devis et factures.</small></span></a>
      <a class="offic" href="${url('qr-code')}">${O.icon('qr-code')}<span><b>Générateur de QR code</b><small>Site, Wi-Fi, contact, virement… à vos couleurs, avec logo et cadre « Scannez-moi », vérifié avant téléchargement. En série depuis un tableur.</small></span></a>
      <a class="offic" href="${url('editeur-pdf')}">${O.icon('editeur-pdf')}<span><b>Modifier ou convertir un PDF</b><small>Corriger un texte, signer, réorganiser les pages, passer en Word ou en Markdown : le fichier reste sur votre appareil.</small></span></a>
      <ul class="aide-liens pdf-rapides" aria-label="Outils PDF">${[['compresser-pdf', 'Compresser'], ['fusionner-pdf', 'Fusionner'], ['diviser-pdf', 'Extraire des pages'], ['signer-pdf', 'Signer'], ['remplir-pdf', 'Remplir'], ['pdf-en-word', 'PDF en Word'], ['jpg-en-pdf', 'JPG en PDF'], ['pdf-en-jpg', 'PDF en JPG']].map(([id, n]) => `<li><a href="${url(id)}">${n}</a></li>`).join('')}</ul>
      ${recents.length ? `<section class="cat recents"><h2>Repris récemment</h2><div class="tools">${recents.map(card).join('')}</div></section>` : ''}
      <nav class="chips" aria-label="Catégories">${O.CATS.map(c => `<a href="#${c.id}" style="--c:${c.color}">${c.name}</a>`).join('')}</nav>
      ${O.CATS.map(c => `<section class="cat" id="${c.id}" style="--c:${c.color}"><h2>${c.name}</h2><p>${c.lead}</p><div class="tools">${O.tools.filter(t => t.cat === c.id).map(card).join('')}</div></section>`).join('')}
      <p id="none" class="none" hidden>Aucun outil ne correspond. Essayez un autre mot.</p>
      <section class="why">
        <div><h3>Tout reste chez vous</h3><p>Votre entreprise, vos clients et vos brouillons sont enregistrés dans votre navigateur. Aucun compte, aucun serveur.</p></div>
        <div><h3>Aucun traceur</h3><p>Pas de mesure d’audience, pas de publicité, pas de cookie : c’est pour ça qu’aucune bannière ne vous demande votre accord.</p></div>
        <div><h3>Code ouvert et vérifiable</h3><p>Le code d’Outilys est public : chacun peut vérifier qu’aucune donnée ne sort de votre appareil. <a href="https://github.com/renaudgo04/outilys" rel="noopener">Voir sur GitHub</a></p></div>
        <div><h3>Marche hors ligne</h3><p>Installez Outilys comme une application : vos outils restent disponibles même sans connexion.</p></div>
        <div><h3>Saisi une fois</h3><p>Vos coordonnées, vos clients et vos articles se réutilisent d’un document à l’autre. Un devis devient une facture en un clic.</p></div>
        <div><h3>Adapté à votre pays</h3><p>Taux, mentions, préavis et formulations changent avec le pays choisi, avec les sources et leur date.</p></div>
        <div><h3>De vrais PDF</h3><p>Un bouton, un fichier net au texte sélectionnable. Impression et export Word là où c’est utile.</p></div>
      </section>
    </div>`;
    const q = main.querySelector('#q');
    q.oninput = () => {
      const res = O.chercher(q.value), ids = res && new Map(res.map((r, i) => [r.id, i]));
      let total = 0;
      main.querySelectorAll('.cat:not(.recents)').forEach(sec => {
        let n = 0;
        const cards = [...sec.querySelectorAll('.tool')];
        cards.forEach(a => { const ok = !ids || ids.has(a.dataset.id); a.hidden = !ok; if (ok) n++; });
        /* Les meilleurs résultats d'abord dans chaque rubrique. */
        const rang = ids ? a => ids.get(a.dataset.id) : a => O.tools.findIndex(t => t.id === a.dataset.id);
        cards.sort((a, b) => (rang(a) ?? 999) - (rang(b) ?? 999)).forEach(a => a.parentNode.appendChild(a));
        sec.hidden = !n; total += n;
      });
      main.querySelectorAll('.recents,.offic,.pdf-rapides').forEach(r => r.hidden = !!ids);
      main.querySelector('#none').hidden = total > 0;
    };
    q.onkeydown = e => { if (e.key === 'Enter') { const r = O.chercher(q.value); if (r && r.length) location.href = url(r[0].id); } };
  }

  function toolPage(main, id) {
    const t = O.map[id];
    if (!t) { main.innerHTML = '<div class="wrap"><h1>Outil introuvable</h1></div>'; return; }
    const c = O.CATS.find(x => x.id === t.cat);
    S.set('recents', [id].concat(S.get('recents', []).filter(x => x !== id)).slice(0, 4));
    main.style.setProperty('--c', c.color);
    main.innerHTML = `<div class="toolhead wrap wide"><p class="crumb"><a href="${url('')}">Accueil</a> / <a href="${url('')}#${c.id}">${c.name}</a></p><h1><span class="ico">${O.icon(t.id)}</span>${t.title}<button type="button" class="fav" id="favBtn" title="Ajouter aux favoris" aria-label="Favori" aria-pressed="${favs().includes(id)}">${O.icon('_star')}</button></h1><p>${t.desc}</p></div>
      <div id="app" class="wrap wide"></div>
      <div class="wrap"><div id="legal"></div><section class="related"><h2>Dans la même famille</h2><div class="tools">${O.tools.filter(x => x.cat === t.cat && x.id !== t.id).slice(0, 6).map(card).join('')}</div></section></div>`;
    const app = main.querySelector('#app');
    main.querySelector('#favBtn').onclick = e => {
      const on = !favs().includes(id);
      S.set('favoris', on ? favs().concat(id) : favs().filter(x => x !== id));
      e.currentTarget.setAttribute('aria-pressed', on);
      O.toast(on ? 'Ajouté à vos favoris.' : 'Retiré des favoris.');
    };
    const legal = cc => main.querySelector('#legal').innerHTML = O.legalBox(t, t.countries && !t.countries.includes(cc) ? t.countries[0] : cc);
    if (t.app) {
      const api = t.app(app);
      O.onCountry = cc => { api && api.redraw(t.countries && !t.countries.includes(cc) ? t.countries[0] : cc); legal(cc); };
      legal(O.country());
    } else {
      O.mountTool(t, app);
      if (!t.countries) legal(O.country());
      O.onCountry = () => O.current && O.current.draw();
    }
  }

  /* Une sauvegarde peut avoir été modifiée ou venir de quelqu'un d'autre : on ne reprend que ce qui est attendu, vérifié champ par champ. */
  const ID = /^[\w-]{1,40}$/, DATE = /^\d{4}-\d{2}-\d{2}/;
  const txt = (x, n) => typeof x === 'string' ? x.slice(0, n || 2000) : typeof x === 'number' ? String(x) : '';
  const fiche = e => {
    const c = O.copy(e), out = { uid: typeof c.uid === 'string' && ID.test(c.uid) ? c.uid : Date.now().toString(36) + Math.random().toString(36).slice(2, 7), type: c.type === 'pro' ? 'pro' : 'part' };
    ['civ', 'nom', 'contact', 'fonction', 'naiss', 'lieu', 'adr', 'cpville', 'pays', 'tel', 'email', 'piece', 'forme', 'id', 'tva', 'iban', 'bic', 'web', 'rdv', 'info', 'notes', 'cat'].forEach(k => { if (c[k] != null && c[k] !== '') out[k] = txt(c[k]); });
    if (out.civ && !['Madame', 'Monsieur'].includes(out.civ)) delete out.civ;
    if (c.moi) out.moi = true;
    if (isFinite(c.used)) out.used = +c.used;
    const logo = O.safeImg(c.logo); if (logo) out.logo = logo;
    return out.nom ? out : null;
  };
  const verifier = data => {
    const d = O.copy(data), out = {};
    if (Array.isArray(d.docs)) out.docs = d.docs.map(O.copy).filter(x => typeof x.id === 'string' && ID.test(x.id) && O.map[x.tool] && x.values && typeof x.values === 'object').slice(0, 1500).map(x => {
      const y = { id: x.id, tool: x.tool, title: txt(x.title, 300) || O.map[x.tool].title, date: DATE.test(x.date) ? txt(x.date, 40) : new Date().toISOString(), values: Object.assign(O.clean(O.map[x.tool], x.values), { _id: x.id }) };
      if (typeof x.total === 'string') y.total = txt(x.total, 60);
      if (isFinite(x.amount) && x.amount !== null) y.amount = +x.amount;
      if ((O.ETATS[x.tool] || []).some(s => s[0] === x.status)) y.status = x.status;
      ['note', 'nom'].forEach(k => { if (typeof x[k] === 'string') y[k] = txt(x[k], k === 'nom' ? 90 : 2000); });
      ['rappel', 'statusDate'].forEach(k => { if (/^\d{4}-\d{2}-\d{2}$/.test(x[k])) y[k] = x[k]; });
      if (x.tu) y.tu = true;
      if (y.values.from && !ID.test(y.values.from)) delete y.values.from;
      return y;
    });
    if (Array.isArray(d.carnet)) out.carnet = d.carnet.map(fiche).filter(Boolean);
    if (d.profil && typeof d.profil === 'object') {
      const p = {}; Object.entries(O.copy(d.profil)).forEach(([k, x]) => { if (/^(me|moi)_[a-z]+$/.test(k)) p[k] = /logo$/.test(k) ? O.safeImg(x) : txt(x); });
      out.profil = p;
    }
    if (Array.isArray(d.articles)) out.articles = d.articles.map(O.copy).map(O.catalogue.propre).filter(Boolean).slice(0, 5000);
    if (O.qrcodes) { if (Array.isArray(d.qrcodes)) out.qrcodes = O.qrcodes.propreListe(d.qrcodes); if (d.qrcode && typeof d.qrcode === 'object') out.qrcode = O.qrcodes.propre(d.qrcode); }
    if (d.style && typeof d.style === 'object') { const s = {}; if (O.STYLES.some(x => x[0] === d.style.tpl)) s.tpl = d.style.tpl; const a = O.safeColor(d.style.acc); if (a) s.acc = a; out.style = s; }
    if (O.PAYS[d.pays]) out.pays = d.pays;
    if (['auto', 'a4', 'letter'].includes(d.papier)) out.papier = d.papier;
    if (['dark', 'light'].includes(d.theme)) out.theme = d.theme;
    ['favoris', 'recents'].forEach(k => { if (Array.isArray(d[k])) out[k] = d[k].filter(id => O.map[id]); });
    if (typeof d.signature === 'string' && O.safeImg(d.signature)) out.signature = d.signature;
    Object.keys(d).forEach(k => {
      const m = k.match(/^(draft|num|calc):(.+)$/);
      if (!m) return;
      if (m[1] === 'num' && O.map[m[2]] && typeof d[k] === 'string' && !/[<>"`]/.test(d[k])) out[k] = d[k].slice(0, 60);
      if (m[1] === 'draft' && O.map[m[2]] && d[k] && typeof d[k] === 'object') out[k] = O.clean(O.map[m[2]], d[k]);
      if (m[1] === 'calc' && d[k] && typeof d[k] === 'object') out[k] = JSON.parse(JSON.stringify(d[k]), (kk, y) => /^(__proto__|constructor|prototype)$/.test(kk) ? undefined : typeof y === 'string' ? y.replace(/[<>"`]/g, '').slice(0, 200) : y);
    });
    return out;
  };
  O.verifierSauvegarde = verifier;

  /* keys : seulement ces données (ex. le carnet seul) ; sinon tout. */
  const sauvegarde = keys => { const data = {}; (keys || S.keys()).forEach(k => { const v = S.get(k); if (v != null) data[k] = v; }); return JSON.stringify({ app: 'outilys', date: new Date().toISOString(), data }); };
  O.sauvegarde = sauvegarde;
  O.telechargerSauvegarde = () => { O.download(new Blob([sauvegarde()], { type: 'application/json' }), 'outilys-sauvegarde-' + O.today() + '.json'); S.set('sauvegarde', O.today()); };
  O.telechargerCarnet = () => O.download(new Blob([sauvegarde(['carnet', 'profil'])], { type: 'application/json' }), 'outilys-carnet-' + O.today() + '.json');
  /* Restaure un fichier de sauvegarde (complète, ou du carnet seul), après confirmation. Rien n'est effacé : tout s'ajoute. */
  O.restaurer = (file, done) => file.text().then(txt => {
    const j = JSON.parse(txt);
    if (j.app !== 'outilys' || !j.data) throw 0;
    const data = verifier(j.data), n = (data.docs || []).length, c = (data.carnet || []).length;
    const quoi = [n ? `${n} document${n > 1 ? 's' : ''}` : '', c ? `${c} fiche${c > 1 ? 's' : ''} du carnet` : '', (data.articles || []).length ? `${data.articles.length} élément${data.articles.length > 1 ? 's' : ''} du catalogue` : '', (data.qrcodes || []).length ? `${data.qrcodes.length} QR code${data.qrcodes.length > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ') || 'réglages seulement';
    if (!confirm(`Restaurer cette sauvegarde (${quoi}) ?\n\nElle s’ajoute à ce qui est déjà ici : un document ou une fiche présents des deux côtés sont remplacés par la version de la sauvegarde.`)) return;
    /* Fusion : rien de ce qui a été créé depuis la sauvegarde n'est perdu. */
    if (data.docs) { const ids = new Set(data.docs.map(d => d.id)); data.docs = data.docs.concat(O.history().filter(d => !ids.has(d.id))).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 1500); }
    if (data.carnet) { const ids = new Set(data.carnet.map(e => e.uid)), moi = new Set(data.carnet.filter(e => e.moi).map(e => e.type)); data.carnet = data.carnet.concat(O.carnet.all().filter(e => !ids.has(e.uid) && !(e.moi && moi.has(e.type)))); }
    if (data.profil) data.profil = Object.assign(S.get('profil', {}), data.profil);
    if (data.articles) data.articles = O.catalogue.fusion(data.articles);
    if (data.qrcodes) data.qrcodes = O.qrcodes.fusion(data.qrcodes);
    let ok = true;
    Object.entries(data).forEach(([k, v]) => { ok = S.set(k, v) && ok; });
    done && done(); O.toast(ok ? 'Sauvegarde restaurée.' : 'Restauration incomplète : le stockage du navigateur est plein.');
  }).catch(() => O.toast('Ce fichier n’est pas une sauvegarde Outilys.'));
  /* Tous les documents en fichiers (PDF, Word ou les deux), rangés par type. */
  O.fichiersDocs = async (list, fmt, progres) => {
    const files = [], seen = {}; let ko = 0;
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      progres && progres(i + 1, list.length);
      try {
        let name = O.map[d.tool].title.replace(/[\/\\:]/g, '-') + '/' + O.nomFichier(O.map[d.tool], (d.nom || d.title).trim());
        seen[name] = (seen[name] || 0) + 1;
        if (seen[name] > 1) name += '-' + seen[name];
        /* Affiches, cartes et planches n'existent qu'en PDF. */
        const word = fmt !== 'pdf' && O.map[d.tool].word;
        if (fmt !== 'doc' || !word) files.push([name + '.pdf', new Uint8Array(await (await O.docPdf(d)).arrayBuffer())]);
        if (word) files.push([name + '.docx', new Uint8Array(await (await O.docWord(d)).arrayBuffer())]);
      } catch (e) { console.error(e); ko++; }
    }
    return { files, ko };
  };

  function documents(main) {
    /* Une seule page pour tous : chaque bloc n'apparaît que s'il a quelque chose à montrer. */
    const FAMILLES = [['ventes', 'Devis & factures'], ['courriers', 'Courriers & démarches'], ['travail', 'Travail'], ['logement', 'Logement'], ['impressions', 'Cartes & affiches'], ['divers', 'École & autres']];
    const famille = t => /^(affiche|etiquette)|^(parchemin|photos-pdf)$/.test(t.id) || t.cat === 'cartes' ? 'impressions'
      : ({ commerce: 'ventes', juridique: 'courriers', courriers: 'courriers', travail: 'travail', logement: 'logement' })[t.cat] || 'divers';
    const facture = d => /^facture(-acompte)?$/.test(d.tool);
    let q = '', fam = '', genre = '', etat = '', annee = '', tri = S.get('doctri', 'recent'), fmt = S.get('zipfmt', 'pdf');
    const sel = new Set();
    let corbeille = [], timer;

    const all = () => O.history().filter(d => O.map[d.tool]);
    const nom = d => (d.nom || d.title).trim();
    const jour = d => String(d.values.date || d.date).slice(0, 10);
    const label = d => O.late(d) ? 'En retard' : ((O.ETATS[d.tool] || []).find(x => x[0] === O.status(d)) || [])[1] || '';
    const maj = (id, f) => { const docs = O.history(), d = docs.find(x => x.id === id); if (d) { f(d); S.set('docs', docs); } };
    const shown = () => {
      const mots = plainDoc(q).split(/\s+/).filter(Boolean);
      return all().filter(d => (!fam || famille(O.map[d.tool]) === fam) && (!genre || d.tool === genre) && (!annee || jour(d).startsWith(annee))
        && (!etat || (etat === 'retard' ? O.late(d) : etat === 'apayer' ? facture(d) && O.status(d) === 'apayer' : d.tool === 'devis' && O.status(d) === 'attente'))
        && mots.every(w => plainDoc([nom(d), d.title, O.map[d.tool].title, d.total, d.note, label(d), d.values.numero].join(' ')).includes(w)))
        .sort((a, b) => tri === 'nom' ? nom(a).localeCompare(nom(b), 'fr') : tri === 'montant' ? (b.amount || 0) - (a.amount || 0) : tri === 'ancien' ? jour(a).localeCompare(jour(b)) : jour(b).localeCompare(jour(a)) || b.date.localeCompare(a.date));
    };
    const plainDoc = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

    const csv = list => {
      const argent = list.some(d => d.amount != null);
      const rows = [['Type', 'Nom', 'Numéro', 'Date', 'Échéance'].concat(argent ? ['Montant dû'] : [], ['Suivi', 'Note'])].concat(list.map(d => [O.map[d.tool].title, nom(d), d.values.numero, O.date(jour(d), false), d.values.echeance && O.date(d.values.echeance, false)]
        .concat(argent ? [d.amount != null ? String(d.amount).replace('.', ',') : ''] : [], [label(d), d.note])));
      return '﻿' + rows.map(r => r.map(x => '"' + String(x || '').replace(/^[=+\-@\t\r]/, m => /^-?[\d\s]+([,.]\d+)?$/.test(String(x)) ? m : "'" + m).replace(/"/g, '""') + '"').join(';')).join('\r\n');
    };

    const row = (d, docs) => {
      const t = O.map[d.tool], from = d.values.from && docs.find(x => x.id === d.values.from), next = docs.filter(x => x.values.from === d.id);
      const etats = O.ETATS[d.tool], suites = O.SUITES[d.tool] || [], pret = suites[0] && ['accepte', 'livre'].includes(O.status(d)) && !next.length;
      const bouton = (a, l, cls) => `<button type="button" class="${cls || ''}" data-${a}="${E(d.id)}">${l}</button>`;
      const meta = [E(d.nom ? d.title : t.title), E(O.date(jour(d))), d.total && `<b>${E(d.total)}</b>`, O.late(d) && '<span class="retard">échéance dépassée</span>'].filter(Boolean);
      return `<article class="doc-r${sel.has(d.id) ? ' pris' : ''}">
        <input type="checkbox" data-sel="${E(d.id)}" aria-label="Sélectionner ${E(nom(d))}"${sel.has(d.id) ? ' checked' : ''}>
        <span class="ico">${O.icon(t.id)}</span>
        <div class="doc-i"><button type="button" class="doc-t" data-open="${E(d.id)}">${E(nom(d))}</button><small>${meta.join(' · ')}</small>
          ${d.note ? `<small class="doc-note">${E(d.note)}</small>` : ''}${d.rappel ? `<small>Rappel le ${E(O.date(d.rappel))}</small>` : ''}
          ${from ? `<small>Issu de ${bouton('open', E(nom(from)), 'lnk').replace(d.id, from.id)}</small>` : ''}${next.length ? `<small>Suite : ${next.map(x => `<button type="button" class="lnk" data-open="${E(x.id)}">${E(nom(x))}</button>`).join(', ')}</small>` : ''}</div>
        ${etats ? `<select class="etat e-${O.late(d) ? 'retard' : O.status(d)}" data-etat="${E(d.id)}" aria-label="Suivi de ${E(nom(d))}">${etats.map(([k, l]) => `<option value="${k}"${O.status(d) === k ? ' selected' : ''}>${l}</option>`).join('')}</select>` : '<span></span>'}
        <div class="doc-a">${pret ? `<button type="button" class="btn sm suite" data-suite="${E(d.id)}" data-to="${suites[0][0]}">${suites[0][1]}</button>` : ''}${bouton('pdf', 'PDF', 'btn sm')}${bouton('open', 'Ouvrir', 'btn sm')}
          <details class="doc-menu"><summary class="btn sm" aria-label="Autres actions pour ${E(nom(d))}">•••</summary><div>
            ${suites.map(([to, l]) => `<button type="button" data-suite="${E(d.id)}" data-to="${to}">${l}</button>`).join('')}
            ${t.word ? bouton('word', 'Télécharger en Word (.docx)') : ''}${bouton('dup', 'Dupliquer')}${bouton('info', 'Nom, note et rappel…')}${bouton('rm', 'Supprimer', 'danger')}
          </div></details></div></article>`;
    };

    const vide = () => `<p class="hint">Rien ici pour l’instant. Un document se range tout seul dès que vous le téléchargez ou l’imprimez ; les affiches et les cartes avec « Garder dans Mes documents ».</p>
      <div class="doc-debut">${[['Pour vous', ['lettre-resiliation', 'attestation-honneur', 'recu-paiement', 'contrat-vente', 'cv']], ['Pour votre activité', ['devis', 'facture', 'carte-visite', 'contrat-travail', 'affiche-menu']]].map(([titre, ids]) => `<div><h2>${titre}</h2>${ids.filter(i => O.map[i]).map(i => `<a href="${url(i)}">${O.icon(i)}<span>${O.map[i].title}</span></a>`).join('')}</div>`).join('')}</div>`;

    const drawList = () => {
      const docs = all(), list = shown();
      [...sel].forEach(id => { if (!list.some(d => d.id === id)) sel.delete(id); });
      let mois = '';
      main.querySelector('#dlist').innerHTML = !docs.length ? vide() : !list.length ? '<p class="hint">Aucun document ne correspond.</p>' : list.map(d => {
        const m = list.length > 6 && (tri === 'recent' || tri === 'ancien') ? new Date(jour(d) + 'T12:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : '';
        const titre = m && m !== mois ? `<h3 class="doc-mois">${mois = m}</h3>` : '';
        return titre + row(d, docs);
      }).join('');
      drawBarre(docs, list);
    };
    const drawBarre = (docs, list) => {
      const barre = main.querySelector('#dbarre');
      barre.hidden = !list.length;
      const n = sel.size;
      barre.innerHTML = `<label class="doc-tout"><input type="checkbox" id="tout"${n && n === list.length ? ' checked' : ''}> ${n ? n + ' sélectionné' + (n > 1 ? 's' : '') : 'Tout sélectionner'}</label>
        <label class="doc-fmt">Format <select id="fmt">${[['pdf', 'PDF'], ['doc', 'Word'], ['deux', 'PDF et Word']].map(([k, l]) => `<option value="${k}"${k === fmt ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
        ${list.some(d => famille(O.map[d.tool]) === 'ventes') ? '<button type="button" class="btn sm" id="tableau">Tableau (CSV)</button>' : ''}
        ${n ? '<button type="button" class="btn sm danger" id="rmsel">Supprimer</button>' : ''}
        <button type="button" class="btn sm primary" id="zip">${n ? 'Télécharger la sélection (ZIP)' : list.length === docs.length ? 'Tout télécharger (ZIP)' : `Télécharger ces ${list.length} (ZIP)`}</button>`;
    };

    const draw = () => {
      const docs = all(), articles = S.get('articles', []);
      const fams = FAMILLES.map(([k, l]) => [k, l, docs.filter(d => famille(O.map[d.tool]) === k).length]).filter(f => f[2]);
      if (!fams.some(f => f[0] === fam)) fam = '';
      const genres = fam ? [...new Set(docs.filter(d => famille(O.map[d.tool]) === fam).map(d => d.tool))] : [];
      if (!genres.includes(genre)) genre = '';
      const annees = [...new Set(docs.map(d => jour(d).slice(0, 4)))].sort().reverse();
      if (!annees.includes(annee)) annee = '';
      const somme = f => {
        const l = docs.filter(f), par = {};
        l.forEach(d => { const p = d.values.pays || O.country(), cle = O.money(0, p); par[cle] = par[cle] || [0, p]; par[cle][0] += d.amount || 0; });
        return [l.length, Object.values(par).map(([x, p]) => O.money(x, p)).join(' + ')];
      };
      const cartes = [['apayer', 'À encaisser', somme(d => facture(d) && O.status(d) === 'apayer')], ['retard', 'En retard', somme(O.late)], ['attente', 'Devis en attente', somme(d => d.tool === 'devis' && O.status(d) === 'attente')]].filter(x => x[2][0]);
      if (!cartes.some(c => c[0] === etat)) etat = '';
      const suivi = docs.map(d => [d, O.suivi(d)]).filter(x => x[1]);
      const sauve = S.get('sauvegarde', '');
      const chip = (a, k, l, on) => `<button type="button" data-${a}="${k}" aria-pressed="${on}">${l}</button>`;
      main.innerHTML = `<div class="wrap page-text docs-page">
        <div class="doc-tete"><div><h1>Mes documents</h1><p>Tout reste dans ce navigateur, sur cet appareil.</p></div><a class="btn primary" href="${url('')}#commerce">Créer un document</a></div>
        ${suivi.length ? `<section class="doc-suivi"><h2>À suivre</h2>${suivi.slice(0, 6).map(([d, why]) => `<div><span class="ico">${O.icon(d.tool)}</span><p><button type="button" class="doc-t" data-open="${E(d.id)}">${E(nom(d))}</button><small>${E(why)}</small></p><button type="button" class="btn sm" data-fait="${E(d.id)}">${facture(d) && O.late(d) ? 'Marquer payée' : 'C’est réglé'}</button></div>`).join('')}${suivi.length > 6 ? `<p class="hint">et ${suivi.length - 6} autre(s).</p>` : ''}</section>` : ''}
        ${cartes.length ? `<div class="doc-kpi">${cartes.map(([k, l, [n, total]]) => `<button type="button" data-kpi="${k}" aria-pressed="${etat === k}" class="k-${k}"><span>${l}</span><b>${total}</b><small>${n} document${n > 1 ? 's' : ''}</small></button>`).join('')}</div>` : ''}
        ${fams.length > 1 ? `<div class="cn-filtres doc-fams">${chip('fam', '', `Tous <i>${docs.length}</i>`, !fam)}${fams.map(([k, l, n]) => chip('fam', k, `${l} <i>${n}</i>`, fam === k)).join('')}</div>` : ''}
        ${genres.length > 1 ? `<div class="cn-filtres doc-genres">${chip('genre', '', 'Tous les types', !genre)}${genres.map(g => chip('genre', g, O.map[g].title, genre === g)).join('')}</div>` : ''}
        ${docs.length > 2 ? `<div class="doc-outils"><input type="search" class="cn-q" id="dq" placeholder="Chercher un nom, un numéro, une note…" value="${E(q)}" aria-label="Chercher un document">
          ${annees.length > 1 ? `<select id="annee" aria-label="Année"><option value="">Toutes les années</option>${annees.map(a => `<option${a === annee ? ' selected' : ''}>${a}</option>`).join('')}</select>` : ''}
          <select id="tri" aria-label="Trier">${[['recent', 'Les plus récents'], ['ancien', 'Les plus anciens'], ['nom', 'Par nom']].concat(docs.some(d => d.amount) ? [['montant', 'Par montant']] : []).map(([k, l]) => `<option value="${k}"${k === tri ? ' selected' : ''}>${l}</option>`).join('')}</select></div>` : ''}
        <div class="doc-barre" id="dbarre"></div>
        <div id="dlist" class="doc-list"></div>
        ${articles.length ? `<p class="doc-sauve">${O.icon('_tag')} ${articles.length} prestation${articles.length > 1 ? 's' : ''} ou article${articles.length > 1 ? 's' : ''} dans <a href="${url('catalogue')}">Mon catalogue</a>.</p>` : ''}
        <p class="doc-sauve${!sauve && docs.length ? ' alerte' : ''}">${sauve ? 'Dernière sauvegarde le ' + O.date(sauve) + '.' : docs.length ? 'Aucune sauvegarde faite : si le navigateur est vidé, ces documents seront perdus.' : ''} <a href="${url('sauvegarde')}">Sauvegarder ou restaurer mes données</a></p>
        <p>Vos coordonnées et vos contacts sont dans <a href="${url('carnet')}">Mon carnet</a>.</p></div>`;
      drawList();
    };

    async function zip(btn) {
      const list = sel.size ? shown().filter(d => sel.has(d.id)) : shown();
      btn.disabled = true;
      const { files, ko } = await O.fichiersDocs(list, fmt, (i, n) => { btn.textContent = `Préparation ${i} / ${n}…`; });
      if (files.length) {
        files.push(['recapitulatif.csv', csv(list)], ['sauvegarde-outilys.json', sauvegarde()]);
        O.download(O.zip(files), 'outilys-documents-' + O.today() + '.zip');
        S.set('sauvegarde', O.today());
      }
      draw();
      O.toast(ko ? ko + ' document(s) n’ont pas pu être créés.' : 'Archive prête : ' + list.length + ' document(s), un récapitulatif et une sauvegarde.');
    }
    function ouvrir(d, dup) {
      const values = Object.assign({}, d.values, { _id: d.id });
      /* Un double repart de vos coordonnées actuelles ; un document rouvert garde les siennes. */
      if (dup) { Object.keys(values).forEach(k => { if (/^(me_|moi_)/.test(k)) delete values[k]; }); delete values._id; delete values.from; if (O.map[d.tool].num) { values.numero = O.nextNumber(d.tool, O.map[d.tool].prefix || 'DOC'); values.date = O.today(); if (values.echeance) values.echeance = O.addDays(O.today(), 30); } }
      S.set('draft:' + d.tool, values); O.go(d.tool);
    }
    /* Supprimer sans question, mais avec de quoi revenir en arrière. */
    function supprimer(ids) {
      const docs = O.history();
      corbeille = docs.filter(d => ids.includes(d.id));
      S.set('docs', docs.filter(d => !ids.includes(d.id)));
      sel.clear(); draw();
      let bar = document.getElementById('annuler');
      if (!bar) { bar = document.createElement('div'); bar.id = 'annuler'; bar.setAttribute('role', 'status'); document.body.appendChild(bar); }
      bar.innerHTML = `<span>${corbeille.length > 1 ? corbeille.length + ' documents supprimés' : 'Document supprimé'}</span><button type="button">Annuler</button>`;
      bar.hidden = false;
      bar.querySelector('button').onclick = () => { S.set('docs', corbeille.concat(O.history()).sort((a, b) => b.date.localeCompare(a.date))); bar.hidden = true; draw(); };
      clearTimeout(timer); timer = setTimeout(() => bar.hidden = true, 9000);
    }
    function details(d) {
      const dlg = document.createElement('dialog');
      dlg.className = 'doc-d';
      dlg.innerHTML = `<form method="dialog"><h2>${E(O.map[d.tool].title)}</h2>
        <label>Nom dans la liste<input name="nom" value="${E(nom(d))}" maxlength="90"></label>
        <label>Note pour vous (jamais imprimée)<textarea name="note" rows="3">${E(d.note || '')}</textarea></label>
        <label>Me le rappeler le<input type="date" name="rappel" value="${E(d.rappel || '')}"></label>
        <p class="hint">Le rappel s’affiche en haut de cette page à partir de ce jour.</p>
        <div class="actions"><button class="btn primary" value="ok">Enregistrer</button><button class="btn" value="">Annuler</button></div></form>`;
      document.body.appendChild(dlg);
      dlg.onclose = () => {
        if (dlg.returnValue === 'ok') {
          const f = dlg.querySelector('form').elements, n = f.nom.value.trim();
          maj(d.id, x => { x.nom = n && n !== x.title.trim() ? n : ''; x.note = f.note.value.trim(); x.rappel = f.rappel.value; });
          draw();
        }
        dlg.remove();
      };
      dlg.showModal();
    }

    draw();
    main.addEventListener('input', e => { if (e.target.id === 'dq') { q = e.target.value; drawList(); } });
    document.addEventListener('click', e => main.querySelectorAll('.doc-menu[open]').forEach(m => { if (!m.contains(e.target)) m.open = false; }));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') main.querySelectorAll('.doc-menu[open]').forEach(m => m.open = false); });
    main.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      const docs = O.history(), find = id => docs.find(x => x.id === id), ds = b.dataset;
      if (ds.open || ds.dup) { const d = find(ds.open || ds.dup); if (d) ouvrir(d, !!ds.dup); }
      else if (ds.suite) { const d = find(ds.suite); if (d) O.convert(Object.assign({ _id: d.id }, d.values), d.tool, ds.to); }
      else if (ds.pdf) {
        const d = find(ds.pdf); b.disabled = true;
        try { O.download(await O.docPdf(d), O.nomFichier(O.map[d.tool], nom(d)) + '.pdf'); } catch (x) { console.error(x); O.toast('PDF impossible ici : ouvrez le document puis imprimez-le.'); }
        b.disabled = false;
      }
      else if (ds.word) { const d = find(ds.word); try { O.download(await O.docWord(d), O.nomFichier(O.map[d.tool], nom(d)) + '.docx'); } catch (x) { console.error(x); O.toast('Word impossible pour ce document.'); } }
      else if (ds.info) details(find(ds.info));
      else if (ds.rm) supprimer([ds.rm]);
      else if (b.id === 'rmsel') supprimer([...sel]);
      else if (ds.fait) {
        const d = find(ds.fait);
        if (O.late(d)) O.setStatus(d.id, 'paye');
        else maj(d.id, x => { if (x.rappel && x.rappel <= O.today()) x.rappel = ''; else x.tu = true; });
        draw();
      }
      else if (b.id === 'zip') zip(b);
      else if (b.id === 'tableau') { const l = sel.size ? shown().filter(d => sel.has(d.id)) : shown(); O.download(new Blob([csv(l)], { type: 'text/csv;charset=utf-8' }), 'outilys-tableau-' + O.today() + '.csv'); }
      else if (ds.kpi) { etat = etat === ds.kpi ? '' : ds.kpi; fam = genre = ''; draw(); }
      else if (ds.fam !== undefined) { fam = ds.fam; genre = etat = ''; draw(); }
      else if (ds.genre !== undefined) { genre = ds.genre; draw(); }
    });
    main.addEventListener('change', e => {
      const el = e.target;
      if (el.id === 'fmt') { fmt = el.value; S.set('zipfmt', fmt); return; }
      if (el.id === 'tri') { tri = el.value; S.set('doctri', tri); drawList(); return; }
      if (el.id === 'annee') { annee = el.value; drawList(); return; }
      if (el.id === 'tout') { sel.clear(); if (el.checked) shown().forEach(d => sel.add(d.id)); drawList(); return; }
      if (el.dataset.sel) { el.checked ? sel.add(el.dataset.sel) : sel.delete(el.dataset.sel); el.closest('.doc-r').classList.toggle('pris', el.checked); drawBarre(all(), shown()); return; }
      if (el.dataset.etat) { O.setStatus(el.dataset.etat, el.value); draw(); return; }
      if (el.id === 'imp' && el.files[0]) O.restaurer(el.files[0], draw);
    });
  }

  /* ---------- Page « Sauvegarde » : tout sauvegarder, tout restaurer, tout télécharger ---------- */
  function sauvegardePage(main) {
    let fmt = S.get('zipfmt', 'pdf');
    const draw = () => {
      const docs = O.history().filter(d => O.map[d.tool]), contacts = O.carnet.contacts().length, profils = O.carnet.all().filter(e => e.moi).length;
      const sauve = S.get('sauvegarde', ''), jours = sauve ? Math.round((Date.parse(O.today()) - Date.parse(sauve)) / 864e5) : null;
      const alerte = (docs.length || contacts) && (jours === null || jours > 30);
      const n = (x, un, plusieurs) => `${x} ${x > 1 ? plusieurs : un}`;
      main.innerHTML = `<div class="wrap page-text sv-page">
        <h1>Sauvegarde</h1>
        <p>Vos documents, vos profils et votre carnet sont enregistrés uniquement dans ce navigateur. Si vous le videz ou changez d’appareil, seule une sauvegarde permet de les retrouver.</p>
        <div class="sv-etat${alerte ? ' alerte' : ''}"><p><b>Dans ce navigateur :</b> ${n(docs.length, 'document', 'documents')} · ${n(contacts, 'contact', 'contacts')} · ${n(profils, 'profil', 'profils')}${S.get('qrcodes', []).length ? ' · ' + n(S.get('qrcodes', []).length, 'QR code', 'QR codes') : ''}</p>
          <p>${sauve ? `Dernière sauvegarde le ${O.date(sauve)}${jours > 30 ? ` : il y a ${jours} jours, pensez à en refaire une.` : '.'}` : 'Aucune sauvegarde faite pour l’instant.'}</p></div>
        <section class="sv-bloc"><h2>Tout sauvegarder</h2>
          <p>Un seul fichier avec tout : documents, profils, carnet, catalogue, QR codes et réglages. Gardez-le en lieu sûr (clé USB, disque, cloud).</p>
          <p class="actions"><button type="button" class="btn primary" id="svTout">Télécharger ma sauvegarde complète</button></p></section>
        <section class="sv-bloc"><h2>Tout restaurer</h2>
          <p>Choisissez un fichier de sauvegarde Outilys, complète ou du carnet seul. Rien n’est effacé : son contenu s’ajoute à ce qui est déjà ici.</p>
          <p class="actions"><label class="btn">Choisir un fichier de sauvegarde<input type="file" id="svImp" accept="application/json,.json" hidden></label></p></section>
        <section class="sv-bloc"><h2>Télécharger mes fichiers</h2>
          <p>Pour les ouvrir ailleurs ou les archiver. Ces fichiers ne se réimportent pas : pour cela, utilisez la sauvegarde ci-dessus.</p>
          <div class="sv-ligne"><b>Tous mes documents</b> <span class="hint">(ZIP, rangés par type, avec une sauvegarde incluse)</span>
            <div class="actions"><label class="doc-fmt">Format <select id="svFmt">${[['pdf', 'PDF'], ['doc', 'Word (.docx)'], ['deux', 'PDF et Word']].map(([k, l]) => `<option value="${k}"${k === fmt ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
            <button type="button" class="btn" id="svZip"${docs.length ? '' : ' disabled'}>Télécharger ${docs.length ? n(docs.length, 'document', 'documents') : '(aucun document)'}</button></div></div>
          <div class="sv-ligne"><b>Mon carnet</b> <span class="hint">(${n(contacts, 'contact', 'contacts')})</span>
            <div class="actions"><button type="button" class="btn" data-cn="json"${contacts || profils ? '' : ' disabled'}>Sauvegarde du carnet seul</button><button type="button" class="btn" data-cn="csv"${contacts ? '' : ' disabled'}>Tableur (CSV)</button><button type="button" class="btn" data-cn="vcf"${contacts ? '' : ' disabled'}>Téléphone (vCard)</button></div></div></section>
        <details class="sv-bloc sv-danger"><summary>Tout effacer de ce navigateur</summary>
          <p>Supprime définitivement documents, profils, carnet et réglages de ce navigateur. Faites d’abord une sauvegarde si vous voulez les garder.</p>
          <p class="actions"><button type="button" class="btn danger" id="svWipe">Tout effacer</button></p></details>
      </div>`;
    };
    main.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'svTout') { O.telechargerSauvegarde(); draw(); O.toast('Sauvegarde téléchargée.'); }
      else if (b.dataset.cn === 'json') O.telechargerCarnet();
      else if (b.dataset.cn) { const list = O.carnet.contacts().sort((x, y) => x.nom.localeCompare(y.nom, 'fr')); O.download(b.dataset.cn === 'csv' ? O.carnet.toCSV(list) : O.carnet.toVCF(list), 'mes-contacts-' + O.today() + '.' + b.dataset.cn); }
      else if (b.id === 'svZip') {
        b.disabled = true;
        const list = O.history().filter(d => O.map[d.tool]);
        const { files, ko } = await O.fichiersDocs(list, fmt, (i, n) => { b.textContent = `Préparation ${i} / ${n}…`; });
        if (files.length) { files.push(['sauvegarde-outilys.json', O.sauvegarde()]); O.download(O.zip(files), 'outilys-documents-' + O.today() + '.zip'); S.set('sauvegarde', O.today()); }
        draw(); O.toast(ko ? ko + ' document(s) n’ont pas pu être créés.' : 'Archive prête.');
      }
      else if (b.id === 'svWipe') { if (confirm('Effacer définitivement TOUTES vos données Outilys sur ce navigateur ?\n\nCela ne peut pas être annulé.')) { S.keys().forEach(k => S.del(k)); draw(); O.toast('Données effacées.'); } }
    });
    main.addEventListener('change', e => {
      if (e.target.id === 'svFmt') { fmt = e.target.value; S.set('zipfmt', fmt); }
      if (e.target.id === 'svImp' && e.target.files[0]) O.restaurer(e.target.files[0], draw);
    });
    draw();
  }

  function sources(main) {
    /* Quels outils s'appuient sur quelle source. */
    const used = {};
    O.tools.forEach(t => (t.countries || []).forEach(c => {
      const info = t.legal && t.legal(c);
      ((info && info.src) || []).forEach(k => (used[k] = used[k] || new Set()).add(t.id));
    }));
    const draw = () => {
      const c = O.country(), keys = Object.keys(O.SOURCES).filter(k => O.SOURCES[k].pays === c);
      main.innerHTML = `<div class="wrap page-text"><h1>Nos sources</h1>
        <p>Les règles, taux et mentions d’Outilys s’appuient sur des pages publiques, pour l’essentiel celles des administrations. Données revues le <strong>${O.date(O.MAJ)}</strong>.</p>
        <div class="seg srcpays" role="radiogroup" aria-label="Pays">${O.TOUS.map(x => `<button type="button" role="radio" aria-checked="${x === c}" data-src="${x}">${O.PAYS[x].nom}</button>`).join('')}</div>
        <p class="taux"><span>Taux de taxe proposés</span>${O.PAYS[c].tva.filter(x => x).map(x => `<b>${String(x).replace('.', ',')} %</b>`).join('')}</p>
        <div class="srccards">${keys.map(k => {
          const x = O.SOURCES[k], [org, ...rest] = x.label.split(' — '), tools = [...(used[k] || [])];
          return `<article class="srccard"><p class="org">${rest.length ? org : 'Texte de loi'}</p><h2><a href="${x.url}" target="_blank" rel="noopener">${rest.join(' — ') || org} <span aria-hidden="true">↗</span></a></h2><p class="meta">${O.sourceMeta(x)}</p>${tools.length ? `<p class="uses">${tools.slice(0, 5).map(id => `<a href="${url(id)}">${O.map[id].title}</a>`).join('')}${tools.length > 5 ? `<span>+ ${tools.length - 5}</span>` : ''}</p>` : ''}</article>`;
        }).join('')}</div>
        <p class="hint">« Consultée le » : la page a été lue à cette date. « Texte officiel » : lien direct vers la référence. Une règle peut changer entre deux mises à jour : la page officielle fait foi.</p>
        <div class="legal"><p class="disc"><strong>Décharge de responsabilité.</strong> ${O.DISCLAIMER}</p></div></div>`;
      main.querySelectorAll('[data-src]').forEach(b => b.onclick = () => {
        S.set('pays', b.dataset.src);
        const sel = document.getElementById('paysTop'); if (sel) sel.value = b.dataset.src;
        draw();
      });
    };
    draw(); O.onCountry = draw;
  }

  header();
  const main = document.querySelector('main');
  const page = body.dataset.page;
  if (page === 'home') home(main);
  else if (page === 'tool') toolPage(main, body.dataset.id);
  else if (page === 'documents') documents(main);
  else if (page === 'sources') sources(main);
  else if (page === 'sauvegarde') sauvegardePage(main);
  else if (page === 'pdf') O.pdfEditor(main);
  else if (page === 'carnet') O.carnet.page(main);
  else if (page === 'catalogue') O.catalogue.page(main);
  footer();
  if (location.hash && page === 'home') { const el = document.getElementById(location.hash.slice(1)); el && el.scrollIntoView(); }
})(window);
