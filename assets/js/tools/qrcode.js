/* Outilys — générateur de QR code : lien, Wi-Fi, contact, e-mail, SMS, appel, WhatsApp, virement, lieu, événement.
   Tout se calcule dans le navigateur. Chaque QR code est relu par le navigateur quand il en est capable. */
(function (g) {
  'use strict';
  const O = g.O, E = O.esc, T = O.tool;

  const TYPES = [
    ['lien', 'Lien / site'], ['wifi', 'Wi-Fi'], ['contact', 'Contact'], ['texte', 'Texte'], ['email', 'E-mail'], ['sms', 'SMS'],
    ['tel', 'Appel'], ['whatsapp', 'WhatsApp'], ['paiement', 'Virement'], ['lieu', 'Lieu'], ['evenement', 'Événement']
  ];
  /* Exemples fictifs, un par type, pour voir tout de suite le résultat. */
  const EXEMPLE = s => {
    const d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
    const jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return {
      lien: { url: 'https://outilys.cloud' },
      wifi: { ssid: 'Boutique-Invites', pass: 'Bienvenue2026', sec: 'WPA', cache: false },
      contact: { prenom: 'Camille', nom: 'Durand', org: 'Atelier Durand', fonction: 'Gérante', mobile: '06 12 34 56 78', email: 'camille@example.org', site: 'https://example.org', adr: '12 rue des Lilas', cp: '44000', ville: 'Nantes', paysc: 'France' },
      texte: { texte: 'Merci de votre visite ! Code de réduction : BIENVENUE10' },
      email: { dest: 'contact@example.org', sujet: 'Demande de rendez-vous', message: 'Bonjour, je souhaite prendre rendez-vous.' },
      sms: { numero: '06 12 34 56 78', message: 'Bonjour, je réserve une table pour 2 ce soir.' },
      tel: { numero: '06 12 34 56 78' },
      whatsapp: { numero: '06 12 34 56 78', message: 'Bonjour, je souhaite un renseignement.' },
      paiement: s.pays === 'be' ? { benef: 'Atelier Durand', iban: 'BE68 5390 0754 7034', bic: '', montant: '45,00', ref: 'Facture 2026-014' } : { benef: 'Atelier Durand', iban: 'FR76 3000 6000 0112 3456 7890 189', bic: '', montant: '45,00', ref: 'Facture 2026-014' },
      lieu: { lieu_mode: 'adresse', lieu_adr: 'Place Royale, 44000 Nantes', lieu_nom: 'Atelier Durand' },
      evenement: { ev_titre: 'Portes ouvertes de l’atelier', ev_debut: jour + 'T14:00', ev_fin: jour + 'T18:00', ev_jour: false, ev_lieu: '12 rue des Lilas, Nantes', ev_desc: 'Venez découvrir nos créations.' }
    }[s.type] || {};
  };
  const INDICATIF = { fr: '33', be: '32', ch: '41', lu: '352', qc: '1' };
  const INIT = {
    type: 'lien', url: '', texte: '', ssid: '', pass: '', sec: 'WPA', cache: false,
    prenom: '', nom: '', org: '', fonction: '', tel: '', mobile: '', email: '', site: '', adr: '', cp: '', ville: '', paysc: '', note: '',
    dest: '', sujet: '', message: '', numero: '',
    benef: '', iban: '', bic: '', montant: '', ref: '',
    lieu_mode: 'adresse', lieu_adr: '', lat: '', lon: '', lieu_nom: '', carte: 'google',
    ev_titre: '', ev_debut: '', ev_fin: '', ev_jour: false, ev_lieu: '', ev_desc: '',
    couleur: '#161233', fond: '#ffffff', transparent: false, forme: 'carre', ecl: 'auto', marge: '4', logo: '', legende: '', png: '1200', cm: '5',
    degrade: 'aucun', couleur2: '#4B36E3', coins: 'carre', coinsApart: false, couleurCoins: '#4B36E3', logoTaille: 'moyen',
    cadre: 'aucun', couleurCadre: '#161233', traits: true, lot: '', nomQR: ''
  };

  /* ---------- Contenu du QR code selon le type ---------- */
  const t = s => String(s == null ? '' : s).trim();
  const vc = s => t(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
  const wifiEsc = s => String(s).replace(/([\\;,:"])/g, '\\$1');
  const ical = s => t(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
  const emailOk = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
  /* Numéro de téléphone au format international (+33612345678), à partir d'un numéro national ou international. */
  function telIntl(s, pays) {
    let n = t(s).replace(/[^\d+]/g, '');
    if (!n) return '';
    if (n.startsWith('00')) n = '+' + n.slice(2);
    else if (!n.startsWith('+')) n = pays === 'qc' ? (n.length === 10 ? '+1' + n : '+' + n) : '+' + INDICATIF[pays] + n.replace(/^0/, '');
    return n;
  }
  const dateIcal = (d, jour) => jour ? d.slice(0, 10).replace(/-/g, '') : d.replace(/[-:]/g, '').slice(0, 13) + '00';
  const affDate = (d, jour) => { if (!d) return ''; const x = new Date(d); return isNaN(x) ? d : x.toLocaleString('fr-FR', jour ? { dateStyle: 'long' } : { dateStyle: 'long', timeStyle: 'short' }); };

  function contenu(s) {
    const out = { data: '', contenu: [], erreurs: [], avis: [] }, c = out.contenu;
    const err = m => out.erreurs.push(m);
    switch (s.type) {
      case 'lien': {
        let u = t(s.url);
        if (!u) { err('l’adresse du site ou du lien'); break; }
        if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
        let ok = false; try { const x = new URL(u); ok = /^https?:$/.test(x.protocol) ? /\./.test(x.hostname) || x.hostname === 'localhost' : true; } catch (e) { }
        if (!ok || /\s/.test(u)) { err('une adresse valable (par exemple outilys.cloud ou https://monsite.fr/page)'); break; }
        if (/^http:/i.test(u)) out.avis.push('Ce lien commence par « http:// » : s’il existe en « https:// », préférez-le, il est plus sûr.');
        out.data = u; c.push(['Lien', u]); break;
      }
      case 'texte':
        if (!t(s.texte)) { err('le texte'); break; }
        out.data = String(s.texte).replace(/\r\n/g, '\n'); c.push(['Texte', t(s.texte).length > 80 ? t(s.texte).slice(0, 80) + '…' : t(s.texte)]); break;
      case 'wifi': {
        const ssid = String(s.ssid || ''), pass = String(s.pass || ''), sec = s.sec;
        if (!t(ssid)) { err('le nom du réseau Wi-Fi'); break; }
        if (sec !== 'nopass' && !pass) { err('le mot de passe (ou choisissez « Aucun » si le réseau est ouvert)'); break; }
        if (sec === 'WPA' && pass.length < 8) out.avis.push('Un mot de passe WPA compte au moins 8 caractères : vérifiez qu’il est complet.');
        if (pass !== pass.trim()) out.avis.push('Le mot de passe commence ou finit par une espace : elle sera dans le QR code.');
        out.data = `WIFI:T:${sec};S:${wifiEsc(ssid)};${sec !== 'nopass' ? 'P:' + wifiEsc(pass) + ';' : ''}${s.cache ? 'H:true;' : ''};`;
        c.push(['Réseau', ssid], ['Mot de passe', sec === 'nopass' ? 'aucun' : pass], ['Sécurité', { WPA: 'WPA / WPA2 / WPA3', WEP: 'WEP', nopass: 'réseau ouvert' }[sec]]);
        if (s.cache) c.push(['Réseau masqué', 'oui']);
        break;
      }
      case 'contact': {
        const nomComplet = [t(s.prenom), t(s.nom)].filter(Boolean).join(' ');
        if (!nomComplet && !t(s.org)) { err('un nom ou une entreprise'); break; }
        if (t(s.email) && !emailOk(t(s.email))) { err('une adresse e-mail correcte'); break; }
        const L = ['BEGIN:VCARD', 'VERSION:3.0', `N:${vc(s.nom)};${vc(s.prenom)};;;`, 'FN:' + vc(nomComplet || s.org)];
        c.push(['Nom', nomComplet || t(s.org)]);
        if (t(s.org)) { L.push('ORG:' + vc(s.org)); if (nomComplet) c.push(['Entreprise', t(s.org)]); }
        if (t(s.fonction)) { L.push('TITLE:' + vc(s.fonction)); c.push(['Fonction', t(s.fonction)]); }
        if (t(s.mobile)) { L.push('TEL;TYPE=CELL:' + telIntl(s.mobile, s.pays)); c.push(['Mobile', t(s.mobile)]); }
        if (t(s.tel)) { L.push('TEL;TYPE=WORK,VOICE:' + telIntl(s.tel, s.pays)); c.push(['Téléphone', t(s.tel)]); }
        if (t(s.email)) { L.push('EMAIL;TYPE=INTERNET:' + t(s.email)); c.push(['E-mail', t(s.email)]); }
        if (t(s.site)) { const u = /^https?:/i.test(t(s.site)) ? t(s.site) : 'https://' + t(s.site); L.push('URL:' + u); c.push(['Site', t(s.site)]); }
        if (t(s.adr) || t(s.ville) || t(s.cp)) {
          L.push(`ADR;TYPE=WORK:;;${vc(s.adr)};${vc(s.ville)};;${vc(s.cp)};${vc(s.paysc)}`);
          c.push(['Adresse', [t(s.adr), [t(s.cp), t(s.ville)].filter(Boolean).join(' '), t(s.paysc)].filter(Boolean).join(', ')]);
        }
        if (t(s.note)) { L.push('NOTE:' + vc(s.note)); c.push(['Note', t(s.note)]); }
        out.data = L.concat('END:VCARD').join('\n'); break;
      }
      case 'email': {
        const d = t(s.dest);
        if (!d) { err('l’adresse du destinataire'); break; }
        if (!emailOk(d)) { err('une adresse e-mail correcte'); break; }
        const q = [t(s.sujet) && 'subject=' + encodeURIComponent(t(s.sujet)), t(s.message) && 'body=' + encodeURIComponent(String(s.message).trim())].filter(Boolean);
        out.data = 'mailto:' + d + (q.length ? '?' + q.join('&') : '');
        c.push(['À', d], ['Objet', t(s.sujet)], ['Message', t(s.message)]); break;
      }
      case 'sms': case 'tel': case 'whatsapp': {
        const n = telIntl(s.numero, s.pays);
        if (n.replace(/\D/g, '').length < 6) { err('un numéro de téléphone'); break; }
        if (s.type === 'tel') out.data = 'tel:' + n;
        else if (s.type === 'sms') out.data = 'SMSTO:' + n + ':' + String(s.message || '').trim();
        else out.data = 'https://wa.me/' + n.replace(/\D/g, '') + (t(s.message) ? '?text=' + encodeURIComponent(String(s.message).trim()) : '');
        c.push(['Numéro', n.replace(/^(\+\d{1,3})(\d)/, '$1 $2')]);
        if (s.type !== 'tel') c.push(['Message', t(s.message)]);
        if (t(s.numero).replace(/\D/g, '') && !/^(\+|00)/.test(t(s.numero))) out.avis.push(`Numéro complété avec l’indicatif ${O.PAYS[s.pays].nom} (+${INDICATIF[s.pays]}). Si ce n’est pas le bon pays, écrivez-le avec son indicatif, par exemple +32…`);
        break;
      }
      case 'paiement': {
        const montant = t(s.montant) ? O.num(s.montant) : null;
        if (t(s.montant) && !(montant > 0)) { err('un montant correct (ou laissez vide pour que le payeur le saisisse)'); break; }
        const ref = t(s.ref), rf = O.paie.rfValide(ref) ? ref.replace(/\s/g, '').toUpperCase() : '';
        const q = O.paie.epc({ nom: t(s.benef), iban: t(s.iban), bic: t(s.bic), montant, rf, texte: rf ? '' : ref });
        q.erreurs.forEach(err);
        if (!q.erreurs.length) out.data = q.data;
        c.push(['Bénéficiaire', t(s.benef)], ['IBAN', t(s.iban) && O.paie.ibanFormat(s.iban)], ['BIC', t(s.bic)], ['Montant', montant ? O.fmt(montant, 2) + ' €' : 'au choix du payeur'], [rf ? 'Référence' : 'Communication', ref]);
        if (s.pays === 'ch') out.avis.push('En Suisse, les banques lisent la QR-facture et non ce QR de virement européen : faites plutôt une facture avec Outilys, la QR-facture y est intégrée.');
        if (s.pays === 'qc') out.avis.push('Ce QR de virement est une norme européenne (en euros) : les banques canadiennes ne le lisent pas.');
        break;
      }
      case 'lieu': {
        let lat = t(s.lat).replace(',', '.'), lon = t(s.lon).replace(',', '.');
        const paire = t(s.lat).match(/^(-?\d+(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d+(?:[.,]\d+)?)$/);
        if (paire && !t(s.lon)) { lat = paire[1].replace(',', '.'); lon = paire[2].replace(',', '.'); }
        if (s.lieu_mode === 'adresse') {
          if (!t(s.lieu_adr)) { err('l’adresse du lieu'); break; }
          out.data = s.carte === 'geo' ? 'geo:0,0?q=' + encodeURIComponent(t(s.lieu_adr)) : s.carte === 'apple' ? 'https://maps.apple.com/?q=' + encodeURIComponent(t(s.lieu_adr)) : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(t(s.lieu_adr));
          c.push(['Adresse', t(s.lieu_adr)]);
        } else {
          if (!(Math.abs(+lat) <= 90 && Math.abs(+lon) <= 180 && lat !== '' && lon !== '' && !isNaN(+lat) && !isNaN(+lon))) { err('une latitude (entre -90 et 90) et une longitude (entre -180 et 180)'); break; }
          lat = String(+(+lat).toFixed(6)); lon = String(+(+lon).toFixed(6));
          out.data = s.carte === 'geo' ? `geo:${lat},${lon}` + (t(s.lieu_nom) ? '?q=' + lat + ',' + lon + '(' + encodeURIComponent(t(s.lieu_nom)) + ')' : '')
            : s.carte === 'apple' ? `https://maps.apple.com/?ll=${lat},${lon}` + (t(s.lieu_nom) ? '&q=' + encodeURIComponent(t(s.lieu_nom)) : '')
              : `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
          c.push(['Position', lat + ', ' + lon], ['Nom', t(s.lieu_nom)]);
        }
        c.push(['S’ouvre avec', { google: 'Google Maps (tous les téléphones)', apple: 'Plans d’Apple', geo: 'l’application de cartes du téléphone' }[s.carte]]);
        if (s.carte === 'geo') out.avis.push('Le format « geo: » est bien lu sur Android, moins bien sur iPhone. Pour tous les téléphones, choisissez Google Maps.');
        break;
      }
      case 'evenement': {
        if (!t(s.ev_titre)) { err('le titre de l’événement'); break; }
        if (!s.ev_debut) { err('la date de début'); break; }
        const jour = !!s.ev_jour, deb = s.ev_debut, fin = s.ev_fin;
        if (fin && fin < deb) { err('une fin après le début'); break; }
        let dfin = fin ? dateIcal(fin, jour) : '';
        if (jour) { const x = new Date((fin || deb).slice(0, 10) + 'T12:00:00'); x.setDate(x.getDate() + 1); dfin = x.toISOString().slice(0, 10).replace(/-/g, ''); }
        const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Outilys//QR//FR', 'BEGIN:VEVENT', 'SUMMARY:' + ical(s.ev_titre),
          (jour ? 'DTSTART;VALUE=DATE:' : 'DTSTART:') + dateIcal(deb, jour), dfin && (jour ? 'DTEND;VALUE=DATE:' : 'DTEND:') + dfin,
          t(s.ev_lieu) && 'LOCATION:' + ical(s.ev_lieu), t(s.ev_desc) && 'DESCRIPTION:' + ical(s.ev_desc), 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean);
        out.data = L.join('\n');
        c.push(['Événement', t(s.ev_titre)], ['Début', affDate(deb, jour)], ['Fin', affDate(fin, jour)], ['Lieu', t(s.ev_lieu)]);
        break;
      }
    }
    return out;
  }


  /* ---------- Dessin ---------- */
  const COULEUR = /^#[0-9a-f]{6}$/i;
  const lum = hex => { const m = /^#?([\da-f]{6})$/i.exec(hex || ''); if (!m) return 1; return [0, 2, 4].map(i => parseInt(m[1].substr(i, 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0); };
  const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const TAILLES_LOGO = { petit: .16, moyen: .22, grand: .28 };

  function matrice(s, data) {
    const ecl = s.ecl === 'auto' ? (s.logo ? 'H' : 'M') : s.ecl;
    return O.qrMatrix(data, { ecl });
  }
  const f = x => +x.toFixed(3);
  /* Rectangle aux coins arrondis, en chemin SVG. */
  const rr = (x, y, w, h, r) => r <= 0 ? `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z` : `M${f(x + r)} ${f(y)}h${f(w - 2 * r)}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(r)}v${f(h - 2 * r)}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(r)}h${f(2 * r - w)}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(-r)}v${f(2 * r - h)}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(-r)}z`;
  const rond = (cx, cy, r) => `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0z`;

  /* Les trois repères (coins) : anneau de 7 modules et carré central de 3, dans la forme choisie. */
  function reperes(n, forme) {
    return [[0, 0], [n - 7, 0], [0, n - 7]].map(([x, y]) => forme === 'rond' ? rond(x + 3.5, y + 3.5, 3.5) + rond(x + 3.5, y + 3.5, 2.5) + rond(x + 3.5, y + 3.5, 1.5)
      : forme === 'arrondi' ? rr(x, y, 7, 7, 2.2) + rr(x + 1, y + 1, 5, 5, 1.4) + rr(x + 2, y + 2, 3, 3, .9)
        : rr(x, y, 7, 7, 0) + rr(x + 1, y + 1, 5, 5, 0) + rr(x + 2, y + 2, 3, 3, 0)).join('');
  }
  /* Les points : tout sauf les repères (et la zone du logo, laissée vide). */
  function points(M, forme, vide) {
    const n = M.length, al = O.qrAlign(n), na = al.length;
    const repere = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
    /* Les motifs d'alignement restent carrés : les lecteurs s'en servent pour se caler. */
    const aligne = (r, c) => forme !== 'carre' && al.some((y, i) => al.some((x, j) => !((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) && Math.abs(r - y) <= 2 && Math.abs(c - x) <= 2));
    const on = (r, c) => r >= 0 && c >= 0 && r < n && c < n && M[r][c] && !repere(r, c) && !(vide && vide(r, c));
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (!on(r, c)) continue;
      if (forme === 'carre' || aligne(r, c)) {
        if (forme === 'carre') { let k = c; while (k + 1 < n && on(r, k + 1)) k++; d += `M${c} ${r}h${k - c + 1}v1h-${k - c + 1}z`; c = k; }
        else d += `M${c} ${r}h1v1h-1z`;
      } else if (forme === 'rond') d += rond(c + .5, r + .5, .47);
      else if (forme === 'losange') d += `M${c + .5} ${r}l.5 .5l-.5 .5l-.5-.5z`;
      else if (forme === 'lie') {
        /* Points liés : un coin s'arrondit seulement s'il n'a aucun voisin de ce côté. */
        const h = on(r - 1, c), b = on(r + 1, c), g2 = on(r, c - 1), dr = on(r, c + 1), q = .5;
        const tl = !h && !g2, tr = !h && !dr, br = !b && !dr, bl = !b && !g2;
        d += `M${c + (tl ? q : 0)} ${r}H${c + 1 - (tr ? q : 0)}${tr ? `a${q} ${q} 0 0 1 ${q} ${q}` : ''}V${r + 1 - (br ? q : 0)}${br ? `a${q} ${q} 0 0 1 ${-q} ${q}` : ''}H${c + (bl ? q : 0)}${bl ? `a${q} ${q} 0 0 1 ${-q} ${-q}` : ''}V${r + (tl ? q : 0)}${tl ? `a${q} ${q} 0 0 1 ${q} ${-q}` : ''}z`;
      } else d += rr(c, r, 1, 1, .25);
    }
    return d;
  }
  /* Légende coupée en lignes courtes. */
  function lignesLegende(txt, max) {
    const mots = t(txt).split(/\s+/).filter(Boolean), L = [];
    mots.forEach(m => { if (L.length && (L[L.length - 1] + ' ' + m).length <= max) L[L.length - 1] += ' ' + m; else L.push(m); });
    return L.slice(0, 3);
  }
  let numDessin = 0;
  /* Le QR code complet en SVG : points, repères, dégradé, logo, cadre et texte. Unités : les modules. */
  function dessin(s, M) {
    const n = M.length, q = +s.marge, T = n + 2 * q, id = 'qd' + (++numDessin), fond = s.transparent ? 'none' : s.fond;
    const k0 = s.logo ? Math.round(n * (TAILLES_LOGO[s.logoTaille] || .22)) : 0, k = k0 && (n - k0) % 2 ? k0 + 1 : k0;
    const lx = (n - k) / 2, vide = k ? (r, c) => r >= lx - 1 && r < lx + k + 1 && c >= lx - 1 && c < lx + k + 1 : null;
    let defs = '', remplir = s.couleur;
    if (s.degrade === 'lineaire') { defs += `<linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${n}" y2="${n}"><stop offset="0" stop-color="${s.couleur}"/><stop offset="1" stop-color="${s.couleur2}"/></linearGradient>`; remplir = `url(#${id}g)`; }
    if (s.degrade === 'radial') { defs += `<radialGradient id="${id}g" gradientUnits="userSpaceOnUse" cx="${n / 2}" cy="${n / 2}" r="${f(n * .72)}"><stop offset="0" stop-color="${s.couleur}"/><stop offset="1" stop-color="${s.couleur2}"/></radialGradient>`; remplir = `url(#${id}g)`; }
    const coin = s.coinsApart ? s.couleurCoins : remplir;
    /* Points ronds ou en losange et logo ensemble ne se relisent pas de façon sûre : avec un logo, ils sont arrondis. */
    const forme = k && (s.forme === 'rond' || s.forme === 'losange') ? 'arrondi' : s.forme;
    let qr = `<path d="${points(M, forme, vide)}" fill="${remplir}"/><path d="${reperes(n, s.coins)}" fill="${coin}" fill-rule="evenodd"/>`;
    if (k) qr += `<rect x="${lx - .5}" y="${lx - .5}" width="${k + 1}" height="${k + 1}" rx="1" fill="${s.transparent ? '#ffffff' : s.fond}"/><image href="${s.logo}" x="${lx}" y="${lx}" width="${k}" height="${k}" preserveAspectRatio="xMidYMid meet"/>`;
    const police = 'font-family="Arial, Helvetica, sans-serif" font-weight="700" text-anchor="middle"';
    let W = T, H = T, ox = 0, oy = 0, avant = '', apres = '';
    if (s.cadre === 'bas' || s.cadre === 'haut') {
      const b = f(T * .045), hb = f(T * .2), txt = t(s.legende) || 'Scannez-moi', cc = s.couleurCadre;
      W = f(T + 2 * b); H = f(T + 2 * b + hb);
      ox = b; oy = s.cadre === 'haut' ? f(b + hb) : b;
      const ty = s.cadre === 'haut' ? b + hb / 2 : T + b + hb / 2, fs = f(Math.min(hb * .5, W * .88 / Math.max(4, txt.length * .6)));
      const encre = contraste(cc, '#ffffff') >= contraste(cc, '#161233') ? '#ffffff' : '#161233';
      avant = `<path d="${rr(0, 0, W, H, T * .07)}${rr(ox, oy, T, T, T * .03)}" fill="${cc}" fill-rule="evenodd"/>`;
      apres = `<text x="${f(W / 2)}" y="${f(ty)}" dy=".35em" font-size="${fs}" ${police} fill="${encre}">${E(txt)}</text>`;
      if (fond !== 'none') avant += `<path d="${rr(ox, oy, T, T, T * .03)}" fill="${fond}"/>`;
    } else {
      const L = lignesLegende(s.legende, 28), fs = T * .075, capH = L.length ? L.length * fs * 1.3 + fs * .5 : 0;
      H = f(T + capH);
      if (fond !== 'none') avant = `<rect width="${W}" height="${H}" fill="${fond}"/>`;
      apres = L.map((l, i) => `<text x="${f(T / 2)}" y="${f(T - fs * .2 + fs + i * fs * 1.3)}" font-size="${f(fs)}" ${police} fill="${s.coinsApart ? s.couleurCoins : s.couleur}">${E(l)}</text>`).join('');
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"${s.forme === 'carre' && s.coins === 'carre' ? ' shape-rendering="crispEdges"' : ''}>${defs ? `<defs>${defs}</defs>` : ''}${avant}<g transform="translate(${f(ox + q)} ${f(oy + q)})">${qr}</g>${apres}</svg>`;
    return { svg, W, H };
  }
  /* SVG à une taille donnée (en px ou en mm). */
  const aTaille = (d, w, unite) => d.svg.replace('<svg ', `<svg width="${f(w)}${unite || ''}" height="${f(w * d.H / d.W)}${unite || ''}" `);

  /* Image PNG du dessin complet. */
  async function canvasDe(s, M, px) {
    const d = dessin(s, M), img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(aTaille(d, px));
    await img.decode();
    const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * d.H / d.W);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  const svgFichier = (s, M, cm) => '<?xml version="1.0" encoding="UTF-8"?>\n' + aTaille(dessin(s, M), cm * 10, 'mm');

  /* Relecture par le navigateur (Chrome, Edge, Android) : le contenu lu doit être exactement celui voulu. */
  async function relire(s, M, data) {
    if (!('BarcodeDetector' in g)) return null;
    try {
      const c = await canvasDe(s, M, 640);
      const fondTest = document.createElement('canvas'); fondTest.width = c.width + 80; fondTest.height = c.height + 80;
      const x = fondTest.getContext('2d'); x.fillStyle = s.transparent ? '#ffffff' : s.fond; x.fillRect(0, 0, fondTest.width, fondTest.height); x.drawImage(c, 40, 40);
      const r = await new g.BarcodeDetector({ formats: ['qr_code'] }).detect(fondTest);
      return r.length ? r.some(x => x.rawValue === data) : false;
    } catch (e) { return null; }
  }

  /* ---------- QR codes en série (liste ou tableur) ---------- */
  const plain = x => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  /* Champ principal de chaque type, et noms de colonnes reconnus dans un tableur. */
  const PRINCIPAL = { lien: 'url', texte: 'texte', wifi: 'ssid', contact: 'nom', email: 'dest', sms: 'numero', tel: 'numero', whatsapp: 'numero', paiement: 'iban', lieu: 'lieu_adr', evenement: 'ev_titre' };
  const COLONNES = {
    url: 'url,lien,adresse,site,link,adresse du site', texte: 'texte,text,contenu', ssid: 'ssid,reseau,wifi,nom du reseau', pass: 'mot de passe,password,cle', sec: 'securite',
    prenom: 'prenom,first name', nom: 'nom,name,last name,nom de famille', org: 'entreprise,societe,organisation,company', fonction: 'fonction,poste,job title', mobile: 'mobile,portable,gsm,telephone,tel', tel: 'telephone fixe,fixe,phone',
    email: 'e mail,email,courriel,mail,adresse e mail', site: 'site,site web,web', adr: 'rue,adresse', cp: 'code postal,cp,npa', ville: 'ville,localite,city', paysc: 'pays,country', note: 'note,remarque',
    dest: 'destinataire,e mail,email,mail,a', sujet: 'objet,sujet,subject', message: 'message', numero: 'numero,telephone,tel,phone,mobile,gsm',
    benef: 'beneficiaire,titulaire,nom', iban: 'iban,compte', bic: 'bic,swift', montant: 'montant,prix,somme,amount', ref: 'communication,reference,ref',
    lieu_adr: 'adresse,lieu', lieu_nom: 'nom du lieu,nom', ev_titre: 'titre,evenement,nom', ev_debut: 'debut,date', ev_fin: 'fin', ev_lieu: 'lieu,adresse', ev_desc: 'description',
    legende: 'texte sous le qr code,legende,texte sous,texte du cadre,etiquette', nomQR: 'nom du fichier,fichier'
  };
  const CHAMPS = {
    lien: ['url'], texte: ['texte'], wifi: ['ssid', 'pass', 'sec'], contact: ['prenom', 'nom', 'org', 'fonction', 'mobile', 'tel', 'email', 'site', 'adr', 'cp', 'ville', 'paysc', 'note'],
    email: ['dest', 'sujet', 'message'], sms: ['numero', 'message'], tel: ['numero'], whatsapp: ['numero', 'message'], paiement: ['benef', 'iban', 'bic', 'montant', 'ref'],
    lieu: ['lieu_adr', 'lieu_nom'], evenement: ['ev_titre', 'ev_debut', 'ev_fin', 'ev_lieu', 'ev_desc']
  };
  /* Une liste (une ligne par QR code : contenu ; texte sous le QR code) ou un tableur avec une ligne de titres. */
  function lireLot(txt, type) {
    const brut = String(txt || '').replace(/^\uFEFF/, '');
    if (!brut.trim()) return [];
    const rows = O.carnet.parseCSV(brut).filter(r => r.some(c => String(c).trim()));
    if (!rows.length) return [];
    const champs = CHAMPS[type].concat('legende', 'nomQR');
    const cle = h => { const x = plain(h); if (!x) return null; const prop = Object.keys(COLONNES).filter(k => COLONNES[k].split(',').includes(x)); return prop.find(k => champs.includes(k)) || null; };
    const cles = rows[0].map(cle), avecTete = cles.filter(Boolean).length >= 1 && rows[0].every(c => !String(c).trim() || cle(c) || !/[\d@\/.]/.test(c));
    return (avecTete ? rows.slice(1) : rows).map(r => {
      const o = {};
      /* Une colonne présente remplace le champ du formulaire, même vide : une case vide reste vide. */
      if (avecTete) r.forEach((v, i) => { if (cles[i]) o[cles[i]] = String(v == null ? '' : v).trim(); });
      else { o[PRINCIPAL[type]] = String(r[0] || '').trim(); if (r[1] && String(r[1]).trim()) o.legende = String(r[1]).trim(); }
      return o;
    }).filter(o => Object.values(o).some(Boolean)).slice(0, 500);
  }

  /* ---------- Mes QR codes : gardés dans le navigateur, compris dans la sauvegarde ---------- */
  const GARDE = Object.keys(INIT).filter(k => !['png', 'cm', 'lot', 'traits'].includes(k));
  /* Nettoie un réglage venu d'une sauvegarde : seulement les champs connus, du bon type. */
  const propre = x => {
    const c = O.copy(x), out = {};
    GARDE.forEach(k => {
      const v = c[k], d = INIT[k];
      if (typeof d === 'boolean') out[k] = v === true;
      else if (k === 'logo') out[k] = O.safeImg(v) || '';
      else if (/^couleur|^fond$/.test(k)) out[k] = typeof v === 'string' && COULEUR.test(v) ? v : d;
      else out[k] = typeof v === 'string' ? v.slice(0, k === 'texte' || k === 'note' || k === 'message' || k === 'ev_desc' ? 2000 : 300) : typeof v === 'number' ? String(v) : d;
    });
    if (!TYPES.some(([k]) => k === out.type)) out.type = 'lien';
    return out;
  };
  const propreListe = l => (Array.isArray(l) ? l : []).map(O.copy).filter(e => typeof e.id === 'string' && /^[\w-]{1,40}$/.test(e.id) && e.s && typeof e.s === 'object').slice(0, 300)
    .map(e => ({ id: e.id, nom: typeof e.nom === 'string' && e.nom.trim() ? e.nom.slice(0, 90) : 'QR code', date: /^\d{4}-\d{2}-\d{2}/.test(e.date) ? String(e.date).slice(0, 40) : new Date().toISOString(), s: propre(e.s) }));
  O.qrcodes = { propre, propreListe, fusion: l => { const ids = new Set(l.map(e => e.id)); return l.concat(O.store.get('qrcodes', []).filter(e => !ids.has(e.id))).slice(0, 300); } };

  /* ---------- Formulaire ---------- */
  const champ = (s, k, l, o) => {
    o = o || {};
    const id = 'q_' + k, ph = o.ph ? ` placeholder="${E(o.ph)}"` : '', ex = o.attr || '';
    if (o.area) return `<div class="fld full"><label for="${id}">${l}</label><textarea id="${id}" data-k="${k}" rows="${o.area}"${ph}${ex}>${E(s[k])}</textarea>${o.h ? `<small class="hint">${o.h}</small>` : ''}</div>`;
    return `<div class="fld ${o.full === false ? '' : 'full'}"><label for="${id}">${l}</label><input id="${id}" data-k="${k}" type="${o.type || 'text'}" value="${E(s[k])}"${ph}${ex}>${o.h ? `<small class="hint">${o.h}</small>` : ''}</div>`;
  };
  const seg = (s, k, l, opts, h) => `<div class="fld full"><span class="lab" id="lb_${k}">${l}</span><div class="seg" role="radiogroup" aria-labelledby="lb_${k}">${opts.map(([v, x]) => `<button type="button" role="radio" aria-checked="${String(s[k]) === String(v)}" data-k="${k}" data-v="${v}">${x}</button>`).join('')}</div>${h ? `<small class="hint">${h}</small>` : ''}</div>`;
  const coche = (s, k, l) => `<label class="fld full chk"><input type="checkbox" data-k="${k}"${s[k] ? ' checked' : ''}><span>${l}</span></label>`;
  const teinte = (s, k, l, full) => `<div class="fld${full ? ' full' : ''}"><label for="q_${k}">${l}</label><input id="q_${k}" type="color" data-k="${k}" value="${E(s[k])}"${k === 'fond' && s.transparent ? ' disabled' : ''}></div>`;

  function champsType(s) {
    switch (s.type) {
      case 'lien': return champ(s, 'url', 'Adresse du site ou du lien', { ph: 'monsite.fr ou https://…', type: 'url', attr: ' inputmode="url" autocomplete="url"' });
      case 'texte': return champ(s, 'texte', 'Texte', { area: 5, h: 'Le téléphone affiche ce texte tel quel.' });
      case 'wifi': return champ(s, 'ssid', 'Nom du réseau Wi-Fi', { ph: 'Livebox-1234', h: 'Écrit exactement comme il apparaît sur le téléphone (majuscules comprises).' })
        + champ(s, 'pass', 'Mot de passe', { ph: 'Indiqué sous la box', attr: ' autocomplete="off" spellcheck="false"', full: true })
        + seg(s, 'sec', 'Sécurité', [['WPA', 'WPA / WPA2 / WPA3'], ['WEP', 'WEP (ancien)'], ['nopass', 'Aucune']], 'Presque toutes les box récentes utilisent WPA.')
        + coche(s, 'cache', 'Réseau masqué (il n’apparaît pas dans la liste des réseaux)');
      case 'contact': return `<div class="fld full"><button type="button" class="btn sm" data-carnet>Reprendre depuis mon carnet</button><small class="hint">Ne remplissez que ce que vous voulez partager : les cases vides ne vont pas dans le QR code.</small></div>`
        + champ(s, 'prenom', 'Prénom', { full: false }) + champ(s, 'nom', 'Nom', { full: false })
        + champ(s, 'org', 'Entreprise', { full: false }) + champ(s, 'fonction', 'Fonction', { full: false })
        + champ(s, 'mobile', 'Mobile', { type: 'tel', full: false }) + champ(s, 'tel', 'Téléphone fixe', { type: 'tel', full: false })
        + champ(s, 'email', 'E-mail', { type: 'email', full: false }) + champ(s, 'site', 'Site web', { full: false, attr: ' inputmode="url"' })
        + champ(s, 'adr', 'Adresse (rue et numéro)')
        + champ(s, 'cp', 'Code postal', { full: false }) + champ(s, 'ville', 'Ville', { full: false })
        + champ(s, 'paysc', 'Pays', { full: false }) + champ(s, 'note', 'Note', { full: false });
      case 'email': return champ(s, 'dest', 'Envoyer à', { type: 'email', ph: 'contact@exemple.fr' }) + champ(s, 'sujet', 'Objet (facultatif)') + champ(s, 'message', 'Message (facultatif)', { area: 3 });
      case 'sms': return champ(s, 'numero', 'Numéro', { type: 'tel', ph: '06 12 34 56 78' }) + champ(s, 'message', 'Message préparé (facultatif)', { area: 3, h: 'Le téléphone ouvre un SMS déjà écrit ; la personne n’a plus qu’à l’envoyer.' });
      case 'tel': return champ(s, 'numero', 'Numéro à appeler', { type: 'tel', ph: '06 12 34 56 78', h: 'Le téléphone propose d’appeler ce numéro.' });
      case 'whatsapp': return champ(s, 'numero', 'Numéro WhatsApp', { type: 'tel', ph: '06 12 34 56 78' }) + champ(s, 'message', 'Message préparé (facultatif)', { area: 3 });
      case 'paiement': return champ(s, 'benef', 'Bénéficiaire (nom du titulaire du compte)')
        + champ(s, 'iban', 'IBAN', { ph: 'FR76 …', attr: ' autocomplete="off" spellcheck="false"' }) + champ(s, 'bic', 'BIC (facultatif)', { full: false })
        + champ(s, 'montant', 'Montant en € (facultatif)', { full: false, attr: ' inputmode="decimal"' })
        + champ(s, 'ref', 'Communication ou référence (facultatif)', { h: 'Une référence RF (RF18…) est reconnue et transmise comme telle ; sinon le texte est une communication libre.' });
      case 'lieu': return seg(s, 'lieu_mode', 'Indiquer le lieu par', [['adresse', 'Son adresse'], ['gps', 'Ses coordonnées GPS']])
        + (s.lieu_mode === 'adresse' ? champ(s, 'lieu_adr', 'Adresse', { ph: '12 rue de la Paix, 75002 Paris' })
          : champ(s, 'lat', 'Latitude', { full: false, ph: '48.8698', attr: ' inputmode="decimal"' }) + champ(s, 'lon', 'Longitude', { full: false, ph: '2.3312', attr: ' inputmode="decimal"' })
            + champ(s, 'lieu_nom', 'Nom du lieu (facultatif)', { h: 'Astuce : collez « 48.8698, 2.3312 » dans Latitude, les deux sont repris.' }))
        + seg(s, 'carte', 'Ouvrir avec', [['google', 'Google Maps'], ['apple', 'Plans (Apple)'], ['geo', 'Format geo:']]);
      case 'evenement': return champ(s, 'ev_titre', 'Titre')
        + coche(s, 'ev_jour', 'Toute la journée')
        + champ(s, 'ev_debut', 'Début', { type: s.ev_jour ? 'date' : 'datetime-local', full: false }) + champ(s, 'ev_fin', 'Fin (facultatif)', { type: s.ev_jour ? 'date' : 'datetime-local', full: false })
        + champ(s, 'ev_lieu', 'Lieu (facultatif)') + champ(s, 'ev_desc', 'Description (facultatif)', { area: 2, h: 'Le téléphone propose d’ajouter l’événement à l’agenda.' });
    }
    return '';
  }

  /* Modèles prêts à l'emploi : un clic règle couleurs, formes et cadre. */
  const MODELES = [
    ['Classique', { couleur: '#161233', fond: '#ffffff', degrade: 'aucun', forme: 'carre', coins: 'carre', coinsApart: false, cadre: 'aucun', transparent: false }],
    ['Doux', { couleur: '#161233', fond: '#ffffff', degrade: 'aucun', forme: 'arrondi', coins: 'arrondi', coinsApart: true, couleurCoins: '#4B36E3', cadre: 'aucun', transparent: false }],
    ['Iris', { couleur: '#4B36E3', couleur2: '#B0127A', fond: '#ffffff', degrade: 'lineaire', forme: 'lie', coins: 'arrondi', coinsApart: false, cadre: 'bas', couleurCadre: '#4B36E3', transparent: false }],
    ['Nature', { couleur: '#1F5D3A', couleur2: '#3E8E5A', fond: '#F7FBF3', degrade: 'radial', forme: 'rond', coins: 'rond', coinsApart: true, couleurCoins: '#1F5D3A', cadre: 'aucun', transparent: false }],
    ['Affiche', { couleur: '#161233', fond: '#ffffff', degrade: 'aucun', forme: 'carre', coins: 'arrondi', coinsApart: false, cadre: 'haut', couleurCadre: '#D6336C', transparent: false }]
  ];

  function champsStyle(s) {
    return `<div class="fld full"><span class="lab" id="lb_modele">Modèles prêts à l’emploi</span><div class="qrg-modeles" role="group" aria-labelledby="lb_modele">${MODELES.map(([nom], i) => `<button type="button" class="btn sm" data-modele="${i}">${nom}</button>`).join('')}</div></div>
      <h3 class="qrg-st">Couleurs</h3>
      ${seg(s, 'degrade', 'Couleur des points', [['aucun', 'Unie'], ['lineaire', 'Dégradé'], ['radial', 'Dégradé rond']])}
      ${teinte(s, 'couleur', s.degrade === 'aucun' ? 'Points' : 'Couleur de départ')}${s.degrade !== 'aucun' ? teinte(s, 'couleur2', 'Couleur d’arrivée') : teinte(s, 'fond', 'Fond')}
      ${s.degrade !== 'aucun' ? teinte(s, 'fond', 'Fond', true) : ''}
      ${coche(s, 'transparent', 'Fond transparent (PNG et SVG)')}
      ${coche(s, 'coinsApart', 'Coins d’une autre couleur')}
      ${s.coinsApart ? teinte(s, 'couleurCoins', 'Couleur des coins', true) : ''}
      <h3 class="qrg-st">Formes</h3>
      ${seg(s, 'forme', 'Forme des points', [['carre', 'Carrés'], ['arrondi', 'Arrondis'], ['rond', 'Ronds'], ['lie', 'Liés'], ['losange', 'Losanges']])}
      ${seg(s, 'coins', 'Forme des coins', [['carre', 'Carrés'], ['arrondi', 'Arrondis'], ['rond', 'Ronds']], 'Les trois grands carrés des coins servent de repères aux téléphones.')}
      <h3 class="qrg-st">Cadre et texte</h3>
      ${seg(s, 'cadre', 'Cadre', [['aucun', 'Aucun'], ['bas', 'Texte en bas'], ['haut', 'Texte en haut']])}
      ${champ(s, 'legende', s.cadre === 'aucun' ? 'Texte sous le QR code (facultatif)' : 'Texte du cadre', { ph: 'Scannez-moi', attr: ' maxlength="80"', full: s.cadre === 'aucun' })}
      ${s.cadre !== 'aucun' ? teinte(s, 'couleurCadre', 'Couleur du cadre') : ''}
      <h3 class="qrg-st">Logo</h3>
      <div class="fld full"><span class="lab">Logo au centre (facultatif)</span><div class="qrg-logo">${s.logo ? `<img src="${s.logo}" alt="Logo choisi"><button type="button" class="btn sm ghost" data-sanslogo>Retirer</button>` : ''}<label class="btn sm">Choisir une image<input type="file" accept="image/*" data-logo hidden></label></div></div>
      ${s.logo ? seg(s, 'logoTaille', 'Taille du logo', [['petit', 'Petit'], ['moyen', 'Moyen'], ['grand', 'Grand']]) : ''}
      <h3 class="qrg-st">Lecture</h3>
      ${seg(s, 'marge', 'Marge blanche autour', [['0', 'Aucune'], ['2', 'Petite'], ['4', 'Normale'], ['6', 'Large']], 'La marge normale aide les téléphones à repérer le QR code.')}
      ${seg(s, 'ecl', 'Résistance aux taches et aux plis', [['auto', 'Auto'], ['L', 'Faible'], ['M', 'Moyenne'], ['Q', 'Forte'], ['H', 'Maximale']], 'Plus elle est forte, plus le QR code a de points. « Auto » choisit Moyenne, ou Maximale avec un logo.')}`;
  }

  T({
    id: 'qr-code', cat: 'cartes', icon: '🔳', title: 'Générateur de QR code',
    desc: 'Lien, Wi-Fi, contact, virement, événement… Un QR code vérifié, à vos couleurs, avec logo et cadre, en PNG, SVG ou PDF, seul ou en série.',
    app: root => {
      const s = Object.assign({}, INIT, { pays: O.country() }, propre(O.store.get('qrcode', {})), { pays: O.country() });
      ['png', 'cm', 'lot', 'traits'].forEach(k => { const v = O.store.get('qrcode', {})[k]; if (typeof v === typeof INIT[k]) s[k] = v; });
      root.innerHTML = `<div class="exbar"><p><b>Pour voir le résultat</b>, remplissez avec un exemple, puis remplacez par vos informations.</p><button type="button" class="btn exbtn" data-exemple>Remplir un exemple</button></div>
        <div class="qrg">
        <div class="card-ui qrg-form">
          <span class="lab" id="lb_type">Ce que contient le QR code</span>
          <div class="qrg-types" role="radiogroup" aria-labelledby="lb_type">${TYPES.map(([k, l]) => `<button type="button" role="radio" data-type="${k}">${l}</button>`).join('')}</div>
          <div class="qrg-champs" id="qrgChamps"></div>
          <details class="qrg-style" open><summary>Apparence</summary><div class="qrg-champs" id="qrgStyle"></div></details>
          <details class="qrg-style" id="qrgLotBox"><summary>Plusieurs QR codes d’un coup</summary><div id="qrgLot"></div></details>
        </div>
        <div class="card-ui qrg-out">
          <div class="qrg-prev" id="qrgPrev"></div>
          <div id="qrgEtat"></div>
          <div class="qrg-dl">
            <div class="fld"><label for="q_png">Taille de l’image</label><select id="q_png" data-k="png">${[['600', 'Petite (600 px)'], ['1200', 'Moyenne (1200 px)'], ['2400', 'Grande (2400 px)']].map(([v, l]) => `<option value="${v}"${s.png === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
            <div class="fld"><label for="q_cm">Taille imprimée (PDF, SVG)</label><select id="q_cm" data-k="cm">${['2', '3', '4', '5', '8', '10', '15', '20'].map(v => `<option value="${v}"${s.cm === v ? ' selected' : ''}>${v} cm</option>`).join('')}</select></div>
            <div class="qrg-btns"><button type="button" class="btn primary" data-dl="png">Télécharger en PNG</button><button type="button" class="btn" data-dl="svg">SVG</button><button type="button" class="btn" data-dl="pdf">PDF</button><button type="button" class="btn ghost" data-dl="copier" hidden>Copier l’image</button><button type="button" class="btn ghost" data-dl="partager" hidden>Partager</button></div>
            <div class="qrg-btns qrg-plus"><button type="button" class="btn" data-dl="planche">Planche à imprimer (PDF)</button><button type="button" class="btn" data-garder>Garder dans Mes QR codes</button></div>
            <p class="hint qrg-plus-aide" id="qrgPlanche"></p>
          </div>
        </div>
      </div>
      <section class="card-ui qrg-mes" id="qrgMes" aria-labelledby="qrgMesT"></section>`;
      const $ = q => root.querySelector(q);
      let courant = null, jeton = 0, minuteur;
      if (navigator.clipboard && g.ClipboardItem) $('[data-dl=copier]').hidden = false;
      if (navigator.canShare && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })) $('[data-dl=partager]').hidden = false;

      const garder = () => O.store.set('qrcode', s);
      const lotAide = () => {
        const p = PRINCIPAL[s.type], nomType = (TYPES.find(x => x[0] === s.type) || [])[1];
        return `<p class="hint">Un QR code par ligne, avec l’apparence choisie ci-dessus. Pour « ${nomType} », écrivez sur chaque ligne ${{ url: 'le lien', texte: 'le texte', ssid: 'le nom du réseau', nom: 'le nom', dest: 'l’adresse e-mail', numero: 'le numéro', iban: 'l’IBAN', lieu_adr: 'l’adresse', ev_titre: 'le titre' }[p]}, puis, si vous voulez, « ; » et le texte à mettre sous le QR code. Les autres champs du formulaire s’appliquent à tous.</p>
          <p class="hint">Vous pouvez aussi importer un tableur (CSV) avec une ligne de titres : les colonnes reconnues (lien, nom, téléphone, e-mail, IBAN, montant, texte sous le QR code…) remplissent les champs du même nom.</p>`;
      };
      const dessinerLot = () => {
        $('#qrgLot').innerHTML = `${lotAide()}
          <div class="fld full"><label for="q_lot">Liste (500 lignes au plus)</label><textarea id="q_lot" data-k="lot" rows="6" placeholder="${s.type === 'lien' ? 'https://monsite.fr/table-1 ; Table 1\nhttps://monsite.fr/table-2 ; Table 2' : ''}">${E(s.lot)}</textarea></div>
          <div class="qrg-btns"><label class="btn sm">Importer un tableur (CSV)<input type="file" accept=".csv,text/csv,text/plain" data-csv hidden></label><button type="button" class="btn sm" data-lot="png">ZIP d’images PNG</button><button type="button" class="btn sm" data-lot="svg">ZIP de SVG</button><button type="button" class="btn sm" data-lot="pdf">Planche PDF</button></div>
          <p class="hint" id="qrgLotEtat" aria-live="polite"></p>`;
      };
      const dessinerForm = () => {
        root.querySelectorAll('[data-type]').forEach(b => b.setAttribute('aria-checked', b.dataset.type === s.type));
        $('#qrgChamps').innerHTML = champsType(s);
        $('#qrgStyle').innerHTML = champsStyle(s);
        dessinerLot();
      };
      const ligne = c => c.filter(x => x[1]).map(([a, b]) => `<li><span>${a}</span><b>${E(b)}</b></li>`).join('');
      function avisCouleurs() {
        const avis = [], fond = s.transparent ? '#ffffff' : s.fond, encres = [s.couleur].concat(s.degrade !== 'aucun' ? [s.couleur2] : [], s.coinsApart ? [s.couleurCoins] : []);
        if (Math.min(...encres.map(c => contraste(c, fond))) < 3) avis.push('Certaines couleurs du QR code sont trop proches du fond : beaucoup de téléphones ne le liront pas. Foncez les points ou éclaircissez le fond.');
        else if (!s.transparent && encres.some(c => lum(c) > lum(s.fond))) avis.push('Points clairs sur fond foncé : certains lecteurs ne savent pas lire un QR code inversé. Testez-le sur plusieurs téléphones.');
        if (s.transparent && encres.some(c => lum(c) > .4)) avis.push('Avec un fond transparent, des points clairs ne se verront que sur un support foncé.');
        if (+s.marge < 2) avis.push('Sans marge, laissez un espace vide autour du QR code là où vous le placez.');
        if (s.logo && (s.forme === 'rond' || s.forme === 'losange')) avis.push('Avec un logo, les points sont arrondis plutôt que ronds ou en losange : c’est plus sûr pour la lecture.');
        if (s.logo && s.logoTaille === 'grand' && s.ecl !== 'auto' && s.ecl !== 'H') avis.push('Un grand logo cache beaucoup de points : choisissez la résistance « Maximale ».');
        return avis;
      }
      const planche = () => {
        const cm = +s.cm, d = courant ? dessin(s, courant.M) : { W: 1, H: 1 }, w = cm * 10 + 8, h = cm * 10 * d.H / d.W + 8;
        return { w, h, n: O.gridCount({ pays: s.pays, w, h }) };
      };
      function apercu() {
        const q = contenu(s), id = ++jeton;
        courant = null;
        root.querySelectorAll('[data-dl],[data-garder]').forEach(b => b.disabled = true);
        if (q.erreurs.length || !q.data) {
          $('#qrgPrev').innerHTML = '<div class="qrg-vide">Votre QR code apparaîtra ici.</div>';
          $('#qrgEtat').innerHTML = `<p class="qr-ko" role="status">Il manque ${E(q.erreurs.join(', ') || 'le contenu')}.</p>`;
          $('#qrgPlanche').textContent = '';
          return;
        }
        const M = matrice(s, q.data);
        if (!M) { $('#qrgPrev').innerHTML = '<div class="qrg-vide">Trop de contenu.</div>'; $('#qrgEtat').innerHTML = '<p class="qr-ko" role="status">Il y a trop de contenu pour un QR code : raccourcissez le texte ou choisissez une résistance plus faible.</p>'; return; }
        courant = { q, M };
        const avis = q.avis.concat(avisCouleurs()), d = dessin(s, M);
        const n = M.length + 2 * +s.marge, mini = Math.max(2, Math.ceil(n * .045 * 10) / 10);
        $('#qrgPrev').innerHTML = d.svg.replace('<svg ', `<svg role="img" aria-label="Aperçu du QR code" `);
        $('#qrgPrev').classList.toggle('damier', !!s.transparent);
        $('#qrgPrev').style.background = s.transparent ? '' : s.fond;
        $('#qrgEtat').innerHTML = `<p class="qrg-verif" id="qrgVerif" role="status">Vérification de la lecture…</p>
          <ul class="qrg-contenu">${ligne(q.contenu)}</ul>
          ${avis.map(a => `<p class="qr-ko">${E(a)}</p>`).join('')}
          <p class="hint">Taille imprimée conseillée : <b>${O.fmt(mini, 1)} cm</b> au moins pour être lu de près ; comptez environ 1 cm de côté par 10 cm de distance de lecture (une affiche lue à 2 m : 20 cm).</p>`;
        const p = planche();
        $('#qrgPlanche').textContent = `Planche : ${p.n} exemplaire${p.n > 1 ? 's' : ''} de ${s.cm} cm par feuille ${O.sheet(s.pays).w === 210 ? 'A4' : 'Lettre'}, avec des traits de découpe.`;
        root.querySelectorAll('[data-dl],[data-garder]').forEach(b => b.disabled = false);
        relire(s, M, q.data).then(ok => {
          if (id !== jeton) return;
          const v = $('#qrgVerif'); if (!v) return;
          v.className = ok === true ? 'qrg-verif qr-ok' : ok === false ? 'qrg-verif qr-ko' : 'qrg-verif hint';
          v.textContent = ok === true ? '✓ Vérifié : ce QR code se lit et donne exactement le contenu ci-dessous.'
            : ok === false ? 'Attention : ce QR code n’a pas pu être relu. Essayez des points carrés ou arrondis, des couleurs plus contrastées, un logo plus petit ou une résistance plus forte.'
              : 'Testez-le avec l’appareil photo de votre téléphone avant de l’imprimer.';
        });
      }
      const plusTard = () => { clearTimeout(minuteur); minuteur = setTimeout(() => { garder(); apercu(); }, 220); };

      const nomDe = (st, data) => {
        const base = { lien: () => { try { return new URL(data).hostname; } catch (e) { return ''; } }, wifi: () => st.ssid, contact: () => [st.prenom, st.nom].join(' ').trim() || st.org, paiement: () => st.benef, evenement: () => st.ev_titre, lieu: () => st.lieu_nom || st.lieu_adr, email: () => st.dest, tel: () => st.numero, sms: () => st.numero, whatsapp: () => st.numero, texte: () => String(st.texte || '').slice(0, 30) }[st.type];
        return t(st.nomQR) || t(st.legende) || (base && t(base())) || (TYPES.find(x => x[0] === st.type) || [])[1] || 'QR code';
      };
      const nomFichier = (ext, st, data) => 'QR-code-' + (O.slug(nomDe(st || s, data || (courant && courant.q.data))) || 'outilys') + '.' + ext;
      /* Pages PDF à partir d'une liste de dessins : une planche avec traits de découpe. */
      async function pdfPlanche(dessins, nom) {
        const cm = +s.cm, k = dessins[0], w = cm * 10 + 8, h = Math.max(...dessins.map(d => cm * 10 * d.H / d.W)) + 8;
        const r = O.grid({ pays: s.pays, w, h, items: dessins.map(d => aTaille(d, cm * 10, 'mm').replace('<svg ', '<svg style="display:block" ')), traits: s.traits ? 'entiers' : 'reperes' });
        const els = r.pages.map(html => { const p = document.createElement('div'); p.className = 'page doc'; p.style.cssText = `position:fixed;left:-20000px;top:0;width:${r.paper.w}mm;height:${r.paper.h}mm`; p.innerHTML = html; document.body.appendChild(p); return p; });
        try { O.download(await O.pdf(els, r.paper), nom); } finally { els.forEach(p => p.remove()); }
        return k;
      }
      async function telecharger(kind) {
        if (!courant) return;
        const { M } = courant;
        if (kind === 'svg') return O.download(new Blob([svgFichier(s, M, +s.cm)], { type: 'image/svg+xml' }), nomFichier('svg'));
        if (kind === 'planche') { const p = planche(); return pdfPlanche(Array.from({ length: p.n }, () => dessin(s, M)), nomFichier('pdf').replace('QR-code-', 'Planche-QR-code-')); }
        if (kind === 'pdf') {
          const p = O.sheet(s.pays), cm = Math.min(+s.cm, (p.w - 30) / 10), d = dessin(s, M), page = document.createElement('div');
          page.className = 'page doc';
          page.style.cssText = `position:fixed;left:-20000px;top:0;width:${p.w}mm;height:${p.h}mm`;
          page.innerHTML = `<div style="position:absolute;left:${(p.w - cm * 10) / 2}mm;top:25mm;width:${cm * 10}mm">${aTaille(d, cm * 10, 'mm').replace('<svg ', '<svg style="display:block" ')}</div>`;
          document.body.appendChild(page);
          try { O.download(await O.pdf([page], p), nomFichier('pdf')); } finally { page.remove(); }
          return;
        }
        const c = await canvasDe(s, M, +s.png || 1200), blob = await new Promise(r => c.toBlob(r, 'image/png'));
        if (kind === 'png') return O.download(blob, nomFichier('png'));
        if (kind === 'copier') {
          try { await navigator.clipboard.write([new g.ClipboardItem({ 'image/png': blob })]); O.toast('Image copiée : collez-la où vous voulez.'); } catch (e) { O.toast('La copie n’est pas permise ici : téléchargez plutôt le PNG.'); }
        }
        if (kind === 'partager') { try { await navigator.share({ files: [new File([blob], nomFichier('png'), { type: 'image/png' })] }); } catch (e) { } }
      }
      /* Série : chaque ligne donne un QR code, avec l'apparence choisie. */
      async function serie(kind) {
        const etat = $('#qrgLotEtat'), lignes = lireLot(s.lot, s.type);
        if (!lignes.length) { etat.textContent = 'La liste est vide : écrivez une ligne par QR code, ou importez un tableur.'; return; }
        const ok = [], ko = [];
        lignes.forEach((o, i) => {
          const st = Object.assign({}, s, o.legende ? {} : { legende: s.cadre === 'aucun' ? '' : s.legende }, o), q = contenu(st);
          const M = q.data && !q.erreurs.length ? matrice(st, q.data) : null;
          if (M) ok.push({ st, q, M, nom: Object.assign({}, st, { legende: o.legende || '', nomQR: o.nomQR || '' }) }); else ko.push(`ligne ${i + 1} : ${q.erreurs.length ? 'il manque ' + q.erreurs.join(', ') : 'trop de contenu'}`);
        });
        if (!ok.length) { etat.textContent = 'Aucun QR code n’a pu être fait. ' + ko.slice(0, 5).join(' ; '); return; }
        etat.textContent = `Création de ${ok.length} QR code${ok.length > 1 ? 's' : ''}…`;
        if (kind === 'pdf') await pdfPlanche(ok.map(x => dessin(x.st, x.M)), 'QR-codes-' + O.today() + '.pdf');
        else {
          const files = [], vus = {};
          for (const x of ok) {
            let nom = nomFichier(kind, x.nom, x.q.data).replace(/\.\w+$/, '');
            vus[nom] = (vus[nom] || 0) + 1; if (vus[nom] > 1) nom += '-' + vus[nom];
            if (kind === 'svg') files.push([nom + '.svg', svgFichier(x.st, x.M, +s.cm)]);
            else { const c = await canvasDe(x.st, x.M, +s.png || 1200), b = await new Promise(r => c.toBlob(r, 'image/png')); files.push([nom + '.png', new Uint8Array(await b.arrayBuffer())]); }
          }
          O.download(O.zip(files), 'QR-codes-' + O.today() + '.zip');
        }
        etat.textContent = `${ok.length} QR code${ok.length > 1 ? 's' : ''} créé${ok.length > 1 ? 's' : ''}.` + (ko.length ? ` ${ko.length} ligne${ko.length > 1 ? 's' : ''} ignorée${ko.length > 1 ? 's' : ''} : ${ko.slice(0, 5).join(' ; ')}${ko.length > 5 ? '…' : ''}` : '');
      }

      /* ---------- Mes QR codes ---------- */
      const mes = () => propreListe(O.store.get('qrcodes', []));
      function dessinerMes() {
        const l = mes();
        $('#qrgMes').hidden = false;
        $('#qrgMes').innerHTML = `<h2 id="qrgMesT">Mes QR codes</h2>` + (l.length ? `<p class="hint">Gardés dans ce navigateur et compris dans la <a href="${document.body.dataset.root || '../'}sauvegarde/">sauvegarde</a>. Ouvrez-en un pour le modifier ou le télécharger à nouveau.</p><ul class="qrg-liste">${l.map(e => {
          const q = contenu(Object.assign({}, e.s, { pays: s.pays })), M = q.data && !q.erreurs.length ? matrice(e.s, q.data) : null;
          return `<li>${M ? dessin(Object.assign({}, e.s, { legende: '', cadre: 'aucun' }), M).svg.replace('<svg ', '<svg aria-hidden="true" ') : '<span class="qrg-mini-vide"></span>'}<span class="qrg-nom"><b>${E(e.nom)}</b><small>${E((TYPES.find(x => x[0] === e.s.type) || [])[1] || '')} · ${new Date(e.date).toLocaleDateString('fr-FR')}</small></span><button type="button" class="btn sm" data-ouvrir="${e.id}">Ouvrir</button><button type="button" class="btn sm ghost" data-renommer="${e.id}">Renommer</button><button type="button" class="lnk danger" data-suppr="${e.id}" aria-label="Supprimer ${E(e.nom)}">Supprimer</button></li>`;
        }).join('')}</ul>` : `<p class="hint">Aucun QR code gardé pour l’instant. Le bouton « Garder dans Mes QR codes » le range ici, avec son apparence, pour le retrouver plus tard.</p>`);
      }
      function garderQR() {
        if (!courant) return;
        const l = mes(), nom = prompt('Nom de ce QR code :', nomDe(s, courant.q.data));
        if (nom === null) return;
        const existant = l.find(e => e.nom === nom.trim());
        const e = { id: existant ? existant.id : Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nom: nom.trim().slice(0, 90) || 'QR code', date: new Date().toISOString(), s: propre(s) };
        const liste = [e].concat(l.filter(x => x.id !== e.id)).slice(0, 300);
        if (!O.store.set('qrcodes', liste)) { O.toast('Le stockage du navigateur est plein : supprimez d’anciens QR codes.'); return; }
        O.toast(existant ? 'QR code mis à jour dans Mes QR codes.' : 'QR code gardé dans Mes QR codes.');
        dessinerMes();
      }

      root.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.type) { s.type = b.dataset.type; dessinerForm(); garder(); apercu(); return; }
        if (b.dataset.k && b.dataset.v != null) {
          s[b.dataset.k] = b.dataset.v;
          if (b.dataset.k === 'cadre' && b.dataset.v !== 'aucun' && !t(s.legende)) s.legende = 'Scannez-moi';
          dessinerForm(); garder(); apercu(); return;
        }
        if (b.dataset.modele) { Object.assign(s, MODELES[+b.dataset.modele][1]); if (s.cadre !== 'aucun' && !t(s.legende)) s.legende = 'Scannez-moi'; dessinerForm(); garder(); apercu(); return; }
        if (b.hasAttribute('data-exemple')) { Object.assign(s, EXEMPLE(s)); dessinerForm(); garder(); apercu(); return; }
        if (b.hasAttribute('data-sanslogo')) { s.logo = ''; dessinerForm(); garder(); apercu(); return; }
        if (b.dataset.dl) { telecharger(b.dataset.dl).catch(() => O.toast('Le fichier n’a pas pu être créé. Réessayez.')); return; }
        if (b.dataset.lot) { serie(b.dataset.lot).catch(() => { $('#qrgLotEtat').textContent = 'Les fichiers n’ont pas pu être créés. Réessayez avec moins de lignes.'; }); return; }
        if (b.hasAttribute('data-garder')) { garderQR(); return; }
        if (b.dataset.ouvrir) {
          const x = mes().find(z => z.id === b.dataset.ouvrir); if (!x) return;
          Object.assign(s, INIT, x.s, { pays: s.pays, png: s.png, cm: s.cm, lot: s.lot, traits: s.traits, nomQR: x.nom });
          dessinerForm(); garder(); apercu(); $('.qrg').scrollIntoView({ behavior: 'smooth' }); O.toast('« ' + x.nom + ' » est ouvert.'); return;
        }
        if (b.dataset.renommer) {
          const l = mes(), x = l.find(z => z.id === b.dataset.renommer); if (!x) return;
          const nom = prompt('Nouveau nom :', x.nom); if (nom === null || !nom.trim()) return;
          x.nom = nom.trim().slice(0, 90); O.store.set('qrcodes', l); dessinerMes(); return;
        }
        if (b.dataset.suppr) {
          const l = mes(), x = l.find(z => z.id === b.dataset.suppr); if (!x) return;
          if (!confirm(`Supprimer « ${x.nom} » de Mes QR codes ?`)) return;
          O.store.set('qrcodes', l.filter(z => z.id !== x.id)); dessinerMes(); return;
        }
        if (b.hasAttribute('data-carnet') && O.carnet) O.carnet.pick({ titre: 'Reprendre un contact', pref: 'contacts', onPick: f => {
          const pro = f.type === 'pro', cp = String(f.cpville || '').match(/^(\S*\d\S*)\s+(.+)$/);
          const pers = String((pro ? f.contact : f.nom) || '').trim().split(/\s+/);
          Object.assign(s, { org: pro ? f.nom || '' : '', prenom: pers.length > 1 ? pers.slice(0, -1).join(' ') : '', nom: pers.length > 1 ? pers.slice(-1)[0] : pers[0] || '', fonction: f.fonction || '',
            tel: '', mobile: f.tel || '', email: f.email || '', site: f.site || f.web || '', adr: f.adr || '', cp: cp ? cp[1] : '', ville: cp ? cp[2] : f.cpville || '', paysc: f.pays || '' });
          dessinerForm(); garder(); apercu();
        } });
      });
      root.addEventListener('input', e => {
        const k = e.target.dataset.k; if (!k) return;
        s[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
        if (k === 'lot') { garder(); return; }
        if (e.target.type === 'checkbox') { dessinerForm(); garder(); apercu(); const n = root.querySelector(`[data-k="${k}"]`); n && n.focus(); } else plusTard();
      });
      root.addEventListener('change', async e => {
        if (e.target.dataset.k && e.target.tagName === 'SELECT') { s[e.target.dataset.k] = e.target.value; garder(); apercu(); return; }
        if (e.target.hasAttribute('data-csv') && e.target.files[0]) {
          const file = e.target.files[0]; e.target.value = '';
          if (file.size > 2e6) { O.toast('Ce fichier est trop gros (2 Mo au plus).'); return; }
          const buf = await file.arrayBuffer(), b = new Uint8Array(buf);
          let txt; if (b[0] === 0xFF && b[1] === 0xFE) txt = new TextDecoder('utf-16le').decode(buf); else try { txt = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (x) { txt = new TextDecoder('windows-1252').decode(buf); }
          s.lot = txt.replace(/^﻿/, '').slice(0, 200000); garder(); dessinerLot();
          const n = lireLot(s.lot, s.type).length;
          $('#qrgLotEtat').textContent = `${n} ligne${n > 1 ? 's' : ''} lue${n > 1 ? 's' : ''} dans le tableur. Choisissez maintenant le format.`;
          return;
        }
        if (!e.target.hasAttribute('data-logo') || !e.target.files[0]) return;
        try { s.logo = await O.resizeImage(e.target.files[0], 360); } catch (x) { O.toast('Cette image n’a pas pu être lue.'); return; }
        if (s.ecl !== 'auto' && s.ecl !== 'H') { s.ecl = 'auto'; O.toast('Avec un logo, la résistance passe au maximum pour que le QR code reste lisible.'); }
        dessinerForm(); garder(); apercu();
      });
      dessinerForm(); apercu(); dessinerMes();
      return { redraw: c => { s.pays = c; garder(); apercu(); } };
    }
  });

  O.qrContenu = contenu;
  O.qrDessin = (s, data) => { const st = Object.assign({}, INIT, s), M = matrice(st, data); return M ? dessin(st, M) : null; };
})(window);
