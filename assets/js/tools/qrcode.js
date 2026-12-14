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
    couleur: '#161233', fond: '#ffffff', transparent: false, forme: 'carre', ecl: 'auto', marge: '4', logo: '', legende: '', png: '1200', cm: '5'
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
  const lum = hex => { const m = /^#?([\da-f]{6})$/i.exec(hex || ''); if (!m) return 1; return [0, 2, 4].map(i => parseInt(m[1].substr(i, 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0); };
  const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

  function matrice(s, data) {
    const ecl = s.ecl === 'auto' ? (s.logo ? 'H' : 'M') : s.ecl;
    return O.qrMatrix(data, { ecl });
  }
  /* SVG du QR code seul (en unités de modules), avec le logo éventuel au centre. */
  function svgQR(s, M) {
    const n = M.length, fond = s.transparent ? 'none' : s.fond;
    let centre = '';
    if (s.logo) {
      const k = Math.round(n * .22), x = (n - k) / 2;
      centre = `<rect x="${x - 1}" y="${x - 1}" width="${k + 2}" height="${k + 2}" rx="1" fill="${s.transparent ? '#ffffff' : s.fond}"/><image href="${s.logo}" x="${x}" y="${x}" width="${k}" height="${k}" preserveAspectRatio="xMidYMid meet"/>`;
    }
    /* Points ronds et logo ensemble ne se relisent pas de façon sûre : avec un logo, les points sont arrondis. */
    return O.qrSvg(M, s.couleur, { fond, marge: +s.marge, forme: s.logo && s.forme === 'rond' ? 'arrondi' : s.forme, centre, cls: 'qrg-svg' });
  }
  /* Légende coupée en deux lignes au plus. */
  function lignesLegende(txt, max) {
    const mots = t(txt).split(/\s+/).filter(Boolean), L = [];
    mots.forEach(m => { if (L.length && (L[L.length - 1] + ' ' + m).length <= max) L[L.length - 1] += ' ' + m; else L.push(m); });
    return L.slice(0, 3);
  }

  /* Image PNG : le QR dessiné à la taille voulue, la légende écrite avec la police du site. */
  async function canvasDe(s, M, px) {
    const svg = svgQR(s, M).replace('<svg ', `<svg width="${px}" height="${px}" `);
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
    const L = lignesLegende(s.legende, 28), fs = Math.round(px * .075), capH = L.length ? Math.round(L.length * fs * 1.3 + fs * .5) : 0;
    const c = document.createElement('canvas'); c.width = px; c.height = px + capH;
    const x = c.getContext('2d');
    if (!s.transparent) { x.fillStyle = s.fond; x.fillRect(0, 0, c.width, c.height); }
    x.imageSmoothingEnabled = s.forme !== 'carre';
    x.drawImage(img, 0, 0, px, px);
    if (L.length) {
      await document.fonts.ready;
      x.fillStyle = s.couleur; x.textAlign = 'center'; x.textBaseline = 'top'; x.font = `600 ${fs}px "O Sans", Arial, sans-serif`;
      L.forEach((l, i) => x.fillText(l, px / 2, px - fs * .2 + i * fs * 1.3));
    }
    return c;
  }
  /* Fichier SVG autonome, légende comprise (police courante, pour s'ouvrir partout). */
  function svgFichier(s, M, cm) {
    const n = M.length, q = +s.marge, tt = n + 2 * q, L = lignesLegende(s.legende, 28), fs = tt * .075, capH = L.length ? L.length * fs * 1.3 + fs * .5 : 0;
    let svg = svgQR(s, M).replace(/ class="qrg-svg"/, '');
    svg = svg.replace(/viewBox="([^"]+)"/, `viewBox="${-q} ${-q} ${tt} ${tt + capH}" width="${cm * 10}mm" height="${+(cm * 10 * (tt + capH) / tt).toFixed(2)}mm"`);
    if (L.length) {
      const fondCap = s.transparent ? '' : `<rect x="${-q}" y="${n + q}" width="${tt}" height="${capH}" fill="${s.fond}"/>`;
      const txt = L.map((l, i) => `<text x="${n / 2}" y="${n + q - fs * .2 + fs + i * fs * 1.3}" font-size="${fs.toFixed(2)}" font-family="Arial, Helvetica, sans-serif" font-weight="600" text-anchor="middle" fill="${s.couleur}">${E(l)}</text>`).join('');
      svg = svg.replace('</svg>', fondCap + txt + '</svg>');
    }
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + svg;
  }

  /* Relecture par le navigateur (Chrome, Edge, Android) : le contenu lu doit être exactement celui voulu. */
  async function relire(s, M, data) {
    if (!('BarcodeDetector' in g)) return null;
    try {
      const c = await canvasDe(Object.assign({}, s, { legende: '' }), M, 640);
      const fondTest = document.createElement('canvas'); fondTest.width = c.width + 80; fondTest.height = c.height + 80;
      const x = fondTest.getContext('2d'); x.fillStyle = s.transparent ? '#ffffff' : s.fond; x.fillRect(0, 0, fondTest.width, fondTest.height); x.drawImage(c, 40, 40);
      const r = await new g.BarcodeDetector({ formats: ['qr_code'] }).detect(fondTest);
      return r.length ? r[0].rawValue === data : false;
    } catch (e) { return null; }
  }

  /* ---------- Formulaire ---------- */
  const champ = (s, k, l, o) => {
    o = o || {};
    const id = 'q_' + k, ph = o.ph ? ` placeholder="${E(o.ph)}"` : '', ex = o.attr || '';
    if (o.area) return `<div class="fld full"><label for="${id}">${l}</label><textarea id="${id}" data-k="${k}" rows="${o.area}"${ph}${ex}>${E(s[k])}</textarea>${o.h ? `<small class="hint">${o.h}</small>` : ''}</div>`;
    return `<div class="fld ${o.full === false ? '' : 'full'}"><label for="${id}">${l}</label><input id="${id}" data-k="${k}" type="${o.type || 'text'}" value="${E(s[k])}"${ph}${ex}>${o.h ? `<small class="hint">${o.h}</small>` : ''}</div>`;
  };
  const seg = (s, k, l, opts, h) => `<div class="fld full"><span class="lab">${l}</span><div class="seg" role="radiogroup" aria-label="${E(l)}">${opts.map(([v, x]) => `<button type="button" role="radio" aria-checked="${String(s[k]) === String(v)}" data-k="${k}" data-v="${v}">${x}</button>`).join('')}</div>${h ? `<small class="hint">${h}</small>` : ''}</div>`;
  const coche = (s, k, l) => `<label class="fld full chk"><input type="checkbox" data-k="${k}"${s[k] ? ' checked' : ''}><span>${l}</span></label>`;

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

  function champsStyle(s) {
    return `<div class="fld"><label for="q_couleur">Couleur</label><input id="q_couleur" type="color" data-k="couleur" value="${E(s.couleur)}"></div>
      <div class="fld"><label for="q_fond">Fond</label><input id="q_fond" type="color" data-k="fond" value="${E(s.fond)}"${s.transparent ? ' disabled' : ''}></div>
      ${coche(s, 'transparent', 'Fond transparent (PNG et SVG)')}
      ${seg(s, 'forme', 'Forme des points', [['carre', 'Carrés'], ['arrondi', 'Arrondis'], ['rond', 'Ronds']])}
      ${seg(s, 'marge', 'Marge blanche autour', [['0', 'Aucune'], ['2', 'Petite'], ['4', 'Normale'], ['6', 'Large']], 'La marge normale aide les téléphones à repérer le QR code.')}
      ${seg(s, 'ecl', 'Résistance aux taches et aux plis', [['auto', 'Auto'], ['L', 'Faible'], ['M', 'Moyenne'], ['Q', 'Forte'], ['H', 'Maximale']], 'Plus elle est forte, plus le QR code a de points. « Auto » choisit Moyenne, ou Maximale avec un logo.')}
      <div class="fld full"><span class="lab">Logo au centre (facultatif)</span><div class="qrg-logo">${s.logo ? `<img src="${s.logo}" alt="Logo choisi"><button type="button" class="btn sm ghost" data-sanslogo>Retirer</button>` : ''}<label class="btn sm">Choisir une image<input type="file" accept="image/*" data-logo hidden></label></div></div>
      ${champ(s, 'legende', 'Texte sous le QR code (facultatif)', { ph: 'Scannez-moi', attr: ' maxlength="80"' })}`;
  }

  T({
    id: 'qr-code', cat: 'cartes', icon: '🔳', title: 'Générateur de QR code',
    desc: 'Lien, Wi-Fi, contact, e-mail, SMS, appel, WhatsApp, virement, lieu ou événement : un QR code vérifié, à télécharger en PNG, SVG ou PDF.',
    app: root => {
      const s = Object.assign({}, INIT, { pays: O.country() }, O.store.get('qrcode', {}));
      Object.keys(s).forEach(k => { if (k in INIT && typeof s[k] !== typeof INIT[k]) s[k] = INIT[k]; });
      if (!TYPES.some(x => x[0] === s.type)) s.type = 'lien';
      root.innerHTML = `<div class="exbar"><p><b>Pour voir le résultat</b>, remplissez avec un exemple, puis remplacez par vos informations.</p><button type="button" class="btn exbtn" data-exemple>Remplir un exemple</button></div>
        <div class="qrg">
        <div class="card-ui qrg-form">
          <div class="qrg-types" role="tablist" aria-label="Ce que contient le QR code">${TYPES.map(([k, l]) => `<button type="button" role="tab" data-type="${k}">${l}</button>`).join('')}</div>
          <div class="qrg-champs" id="qrgChamps"></div>
          <details class="qrg-style"><summary>Apparence</summary><div class="qrg-champs" id="qrgStyle"></div></details>
        </div>
        <div class="card-ui qrg-out" aria-live="polite">
          <div class="qrg-prev" id="qrgPrev"></div>
          <div id="qrgEtat"></div>
          <div class="qrg-dl">
            <div class="fld"><label for="q_png">Taille de l’image</label><select id="q_png" data-k="png">${[['600', 'Petite (600 px)'], ['1200', 'Moyenne (1200 px)'], ['2400', 'Grande (2400 px)']].map(([v, l]) => `<option value="${v}"${s.png === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
            <div class="fld"><label for="q_cm">Taille imprimée (PDF, SVG)</label><select id="q_cm" data-k="cm">${['2', '3', '4', '5', '8', '10', '15', '20'].map(v => `<option value="${v}"${s.cm === v ? ' selected' : ''}>${v} cm</option>`).join('')}</select></div>
            <div class="qrg-btns"><button type="button" class="btn primary" data-dl="png">Télécharger en PNG</button><button type="button" class="btn" data-dl="svg">SVG</button><button type="button" class="btn" data-dl="pdf">PDF</button><button type="button" class="btn ghost" data-dl="copier" hidden>Copier l’image</button><button type="button" class="btn ghost" data-dl="partager" hidden>Partager</button></div>
          </div>
        </div>
      </div>`;
      const $ = q => root.querySelector(q);
      let courant = null, jeton = 0, minuteur;
      if (navigator.clipboard && g.ClipboardItem) $('[data-dl=copier]').hidden = false;
      if (navigator.canShare && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })) $('[data-dl=partager]').hidden = false;

      const garder = () => O.store.set('qrcode', s);
      const dessinerForm = () => {
        root.querySelectorAll('[data-type]').forEach(b => b.setAttribute('aria-selected', b.dataset.type === s.type));
        $('#qrgChamps').innerHTML = champsType(s);
        $('#qrgStyle').innerHTML = champsStyle(s);
      };
      const ligne = c => c.filter(x => x[1]).map(([a, b]) => `<li><span>${a}</span><b>${E(b)}</b></li>`).join('');
      function apercu() {
        const q = contenu(s), id = ++jeton;
        courant = null;
        root.querySelectorAll('[data-dl]').forEach(b => b.disabled = true);
        if (q.erreurs.length || !q.data) {
          $('#qrgPrev').innerHTML = '<div class="qrg-vide">Votre QR code apparaîtra ici.</div>';
          $('#qrgEtat').innerHTML = `<p class="qr-ko">Il manque ${E(q.erreurs.join(', ') || 'le contenu')}.</p>`;
          return;
        }
        const M = matrice(s, q.data);
        if (!M) { $('#qrgPrev').innerHTML = '<div class="qrg-vide">Trop de contenu.</div>'; $('#qrgEtat').innerHTML = '<p class="qr-ko">Il y a trop de contenu pour un QR code : raccourcissez le texte ou choisissez une résistance plus faible.</p>'; return; }
        courant = { q, M };
        const avis = q.avis.slice(), ct = contraste(s.couleur, s.transparent ? '#ffffff' : s.fond);
        if (ct < 3) avis.push('Les couleurs du QR code et du fond sont trop proches : beaucoup de téléphones ne le liront pas. Foncez les points ou éclaircissez le fond.');
        else if (!s.transparent && lum(s.couleur) > lum(s.fond)) avis.push('Points clairs sur fond foncé : certains lecteurs ne savent pas lire un QR code inversé. Testez-le sur plusieurs téléphones.');
        if (s.transparent && lum(s.couleur) > .4) avis.push('Avec un fond transparent, des points clairs ne se verront que sur un support foncé.');
        if (s.logo && s.forme === 'rond') avis.push('Avec un logo, les points sont arrondis plutôt que ronds : c’est plus sûr pour la lecture.');
        if (+s.marge < 2) avis.push('Sans marge, laissez un espace vide autour du QR code là où vous le placez.');
        const n = M.length + 2 * +s.marge, mini = Math.max(2, Math.ceil(n * .045 * 10) / 10);
        $('#qrgPrev').innerHTML = svgQR(s, M) + (t(s.legende) ? `<p class="qrg-leg" style="color:${E(s.couleur)}">${E(t(s.legende))}</p>` : '');
        $('#qrgPrev').classList.toggle('damier', !!s.transparent);
        $('#qrgPrev').style.background = s.transparent ? '' : s.fond;
        $('#qrgEtat').innerHTML = `<p class="qrg-verif" id="qrgVerif">Vérification de la lecture…</p>
          <ul class="qrg-contenu">${ligne(q.contenu)}</ul>
          ${avis.map(a => `<p class="qr-ko">${E(a)}</p>`).join('')}
          <p class="hint">Taille imprimée conseillée : <b>${O.fmt(mini, 1)} cm</b> au moins pour être lu de près ; comptez environ 1 cm de côté par 10 cm de distance de lecture (une affiche lue à 2 m : 20 cm).</p>`;
        root.querySelectorAll('[data-dl]').forEach(b => b.disabled = false);
        relire(s, M, q.data).then(ok => {
          if (id !== jeton) return;
          const v = $('#qrgVerif'); if (!v) return;
          v.className = ok === true ? 'qrg-verif qr-ok' : ok === false ? 'qrg-verif qr-ko' : 'qrg-verif hint';
          v.textContent = ok === true ? '✓ Vérifié : ce QR code se lit et donne exactement le contenu ci-dessous.'
            : ok === false ? 'Attention : ce QR code n’a pas pu être relu. Essayez des points carrés ou arrondis, des couleurs plus contrastées, ou retirez le logo.'
              : 'Testez-le avec l’appareil photo de votre téléphone avant de l’imprimer.';
        });
      }
      const plusTard = () => { clearTimeout(minuteur); minuteur = setTimeout(() => { garder(); apercu(); }, 220); };

      const nomFichier = ext => {
        const q = courant && courant.q, base = { lien: () => { try { return new URL(q.data).hostname; } catch (e) { return ''; } }, wifi: () => s.ssid, contact: () => [s.prenom, s.nom].join(' ') || s.org, paiement: () => s.benef, evenement: () => s.ev_titre }[s.type];
        return 'QR-code-' + (O.slug(((TYPES.find(x => x[0] === s.type) || [])[1] || '') + ' ' + ((base && base()) || '')) || 'outilys') + '.' + ext;
      };
      async function telecharger(kind) {
        if (!courant) return;
        const { M } = courant;
        if (kind === 'svg') return O.download(new Blob([svgFichier(s, M, +s.cm)], { type: 'image/svg+xml' }), nomFichier('svg'));
        if (kind === 'pdf') {
          const p = O.sheet(s.pays), cm = Math.min(+s.cm, (p.w - 30) / 10), page = document.createElement('div');
          page.className = 'qrg-page';
          page.style.cssText = `position:fixed;left:-20000px;top:0;width:${p.w}mm;height:${p.h}mm;background:#fff;font-family:'O Sans'`;
          page.innerHTML = `<div style="position:absolute;left:${(p.w - cm * 10) / 2}mm;top:25mm;width:${cm * 10}mm;${s.transparent ? '' : 'background:' + s.fond}">${svgQR(s, M).replace('<svg ', `<svg style="display:block;width:${cm * 10}mm;height:${cm * 10}mm" `)}${t(s.legende) ? `<div style="text-align:center;font-weight:600;font-size:${Math.max(8, cm * 2.2).toFixed(1)}pt;line-height:1.25;color:${E(s.couleur)};padding:0 2mm ${cm * .6}mm">${E(t(s.legende))}</div>` : ''}</div>`;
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

      root.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.type) { s.type = b.dataset.type; dessinerForm(); garder(); apercu(); return; }
        if (b.dataset.k && b.dataset.v != null) { s[b.dataset.k] = b.dataset.v; dessinerForm(); garder(); apercu(); return; }
        if (b.hasAttribute('data-exemple')) { Object.assign(s, EXEMPLE(s)); dessinerForm(); garder(); apercu(); return; }
        if (b.hasAttribute('data-sanslogo')) { s.logo = ''; dessinerForm(); garder(); apercu(); return; }
        if (b.dataset.dl) { telecharger(b.dataset.dl).catch(() => O.toast('Le fichier n’a pas pu être créé. Réessayez.')); return; }
        if (b.hasAttribute('data-carnet') && O.carnet) O.carnet.pick({ titre: 'Reprendre un contact', pref: 'contacts', onPick: f => {
          const pro = f.type === 'pro', cp = String(f.cpville || '').match(/^(\S*\d\S*)\s+(.+)$/);
          const pers = String((pro ? f.contact : f.nom) || '').trim().split(/\s+/);
          Object.assign(s, { org: pro ? f.nom || '' : '', prenom: pers.length > 1 ? pers.slice(0, -1).join(' ') : '', nom: pers.length > 1 ? pers.slice(-1)[0] : pers[0] || '', fonction: f.fonction || '',
            tel: '', mobile: f.tel || '', email: f.email || '', site: f.site || '', adr: f.adr || '', cp: cp ? cp[1] : '', ville: cp ? cp[2] : f.cpville || '', paysc: f.pays || '' });
          dessinerForm(); garder(); apercu();
        } });
      });
      root.addEventListener('input', e => {
        const k = e.target.dataset.k; if (!k) return;
        s[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
        if (e.target.type === 'checkbox') { dessinerForm(); garder(); apercu(); } else plusTard();
      });
      root.addEventListener('change', async e => {
        if (e.target.dataset.k && e.target.tagName === 'SELECT') { s[e.target.dataset.k] = e.target.value; garder(); return; }
        if (!e.target.hasAttribute('data-logo') || !e.target.files[0]) return;
        try { s.logo = await O.resizeImage(e.target.files[0], 360); } catch (x) { O.toast('Cette image n’a pas pu être lue.'); return; }
        if (s.ecl !== 'auto' && s.ecl !== 'H') { s.ecl = 'auto'; O.toast('Avec un logo, la résistance passe au maximum pour que le QR code reste lisible.'); }
        dessinerForm(); garder(); apercu();
      });
      dessinerForm(); apercu();
      return { redraw: c => { s.pays = c; garder(); apercu(); } };
    }
  });

  O.qrContenu = contenu;
})(window);
