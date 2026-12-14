/* Outilys — calendriers, plannings, emploi du temps, exercices, papiers. */
(function (g) {
  'use strict';
  const O = g.O, F = O.F, D = O.D, E = O.esc, T = O.tool;
  const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
  const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  const lines = s => String(s || '').split('\n').filter(x => x.trim());
  const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);

  /* Jours fériés (Pâques : algorithme grégorien). */
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g2 = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g2 + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    return new Date(y, Math.floor(n / 31) - 1, n % 31 + 1, 12);
  }
  O.holidays = (y, c) => {
    const p = easter(y), out = {}, put = (m, d, n) => out[key(new Date(y, m - 1, d, 12))] = n, rel = (n, t) => out[key(add(p, n))] = t;
    put(1, 1, 'Jour de l’an'); put(12, 25, 'Noël');
    if (c === 'fr') { rel(1, 'Lundi de Pâques'); put(5, 1, 'Fête du travail'); put(5, 8, 'Victoire 1945'); rel(39, 'Ascension'); rel(50, 'Lundi de Pentecôte'); put(7, 14, 'Fête nationale'); put(8, 15, 'Assomption'); put(11, 1, 'Toussaint'); put(11, 11, 'Armistice'); }
    if (c === 'be') { rel(1, 'Lundi de Pâques'); put(5, 1, 'Fête du travail'); rel(39, 'Ascension'); rel(50, 'Lundi de Pentecôte'); put(7, 21, 'Fête nationale'); put(8, 15, 'Assomption'); put(11, 1, 'Toussaint'); put(11, 11, 'Armistice'); }
    if (c === 'lu') { rel(1, 'Lundi de Pâques'); put(5, 1, 'Fête du travail'); put(5, 9, 'Journée de l’Europe'); rel(39, 'Ascension'); rel(50, 'Lundi de Pentecôte'); put(6, 23, 'Fête nationale'); put(8, 15, 'Assomption'); put(11, 1, 'Toussaint'); put(12, 26, 'Saint-Étienne'); }
    if (c === 'ch') { rel(39, 'Ascension'); put(8, 1, 'Fête nationale'); }
    if (c === 'qc') { rel(-2, 'Vendredi saint'); const may = new Date(y, 4, 24, 12); out[key(add(may, -((may.getDay() + 6) % 7)))] = 'Journée des patriotes'; put(6, 24, 'Fête nationale'); put(7, 1, 'Fête du Canada'); const s = new Date(y, 8, 1, 12); out[key(add(s, (8 - s.getDay()) % 7))] = 'Fête du travail'; const o = new Date(y, 9, 1, 12); out[key(add(o, (8 - o.getDay()) % 7 + 7))] = 'Action de grâces'; }
    return out;
  };

  T({
    id: 'calendrier', cat: 'ecole', icon: '🗓️', title: 'Calendrier', desc: 'Année civile ou scolaire, jours fériés du pays et vos dates à vous.',
    countries: O.TOUS,
    form: () => [
      { t: 'Période', fields: [
        F.seg('vue', 'Présentation', [['an', 'Année sur une page'], ['mois', 'Un mois par page']]),
        F.seg('debut', 'Début', [['0', 'Janvier'], ['8', 'Septembre']]),
        F.num('annee', 'Année', { d: () => new Date().getFullYear() + (new Date().getMonth() > 8 ? 1 : 0) }),
        F.check('feries', 'Afficher les jours fériés', { d: true }),
        F.area('perso', 'Vos dates (une par ligne : JJ/MM Texte)', { rows: 4, ph: '14/03 Anniversaire de Noa' })
      ] },
      { t: 'Style', fields: [F.color('accent', 'Couleur', { d: '#4B36E3' }), F.text('titre', 'Titre'), F.image('photo', 'Image en tête')] }
    ],
    render: v => {
      const y = Math.max(1900, Math.min(2200, O.num(v.annee) || new Date().getFullYear())), start = +v.debut, a = v.accent;
      const fer = v.feries ? Object.assign({}, O.holidays(y, v.pays), O.holidays(y + 1, v.pays)) : {};
      const perso = {};
      lines(v.perso).forEach(l => { const m = /^\s*(\d{1,2})[\/.-](\d{1,2})\s+(.*)$/.exec(l); if (m) perso[String(m[2]).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0')] = m[3]; });
      const months = Array.from({ length: 12 }, (_, i) => { const m = (start + i) % 12; return { m, y: y + (start + i >= 12 ? 1 : 0) }; });
      const titre = v.titre || (start ? `${y} – ${y + 1}` : String(y));
      if (v.vue === 'an') {
        const one = ({ m, y }) => {
          const days = new Date(y, m + 1, 0).getDate();
          let h = `<div class="ym"><div class="ymh" style="background:${a}">${MOIS[m]}${start ? ' ' + y : ''}</div>`;
          for (let d = 1; d <= days; d++) {
            const dt = new Date(y, m, d, 12), w = dt.getDay(), k = key(dt);
            const txt = perso[k.slice(5)] || fer[k] || '';
            h += `<div class="yd${w === 0 || w === 6 ? ' we' : ''}${fer[k] ? ' fe' : ''}${perso[k.slice(5)] ? ' pe' : ''}"><b>${d}</b><i>${'DLMMJVS'[w]}</i><span>${E(txt)}</span></div>`;
          }
          return h + '</div>';
        };
        const pg = list => `<div class="cal-head"><h1>${E(titre)}</h1>${v.photo ? `<img src="${O.safeImg(v.photo)}" alt="">` : ''}</div><div class="yeargrid">${list.map(one).join('')}</div>`;
        return { paper: { w: 297, h: 210 }, cls: 'cal', pages: [pg(months.slice(0, 6)), pg(months.slice(6))] };
      }
      return { paper: { w: 297, h: 210 }, cls: 'cal', pages: months.map(({ m, y }) => {
        const first = (new Date(y, m, 1, 12).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
        const cells = Math.ceil((first + days) / 7) * 7, hgt = (v.photo ? 92 : 165) / (cells / 7);
        let h = '';
        for (let i = 0; i < cells; i++) {
          const d = i - first + 1;
          if (d < 1 || d > days) { h += `<div class="mc out" style="height:${hgt}mm"></div>`; continue; }
          const k = key(new Date(y, m, d, 12));
          h += `<div class="mc${i % 7 > 4 ? ' we' : ''}" style="height:${hgt}mm"><b${fer[k] ? ` style="color:${a}"` : ''}>${d}</b>${fer[k] ? `<span style="color:${a}">${E(fer[k])}</span>` : ''}${perso[k.slice(5)] ? `<span class="pe">${E(perso[k.slice(5)])}</span>` : ''}</div>`;
        }
        return `<div class="month">${v.photo ? `<img class="mphoto" src="${O.safeImg(v.photo)}" alt="">` : ''}<h1><span style="color:${a}">${MOIS[m]}</span> ${y}${v.titre ? ' · ' + E(v.titre) : ''}</h1><div class="mgrid head">${JOURS.map(j => `<div style="background:${a}">${j}</div>`).join('')}</div><div class="mgrid">${h}</div></div>`;
      }) };
    },
    docTitle: v => 'Calendrier ' + v.annee,
    ex: () => ({ perso: '14/03 Anniversaire de Noa\n02/09 Rentrée\n21/06 Fête de l’école' }),
    legal: c => ({ points: [c === 'ch' ? 'En Suisse, la plupart des jours fériés dépendent du canton : seuls les jours communs sont affichés.' : c === 'qc' ? 'Jours fériés, chômés et payés selon les normes du travail au Québec.' : 'Jours fériés légaux nationaux. Certaines régions ont des jours supplémentaires (Alsace-Moselle, communautés belges).'], src: [] })
  });

  T({
    id: 'planning', cat: 'ecole', icon: '📊', title: 'Planning', desc: 'Planning d’équipe ou vierge, à la semaine ou au mois, avec total des heures.',
    word: true,
    form: () => [
      { t: 'Planning', fields: [
        F.seg('vue', 'Période', [['semaine', 'Semaine'], ['mois', 'Mois']]),
        F.text('titre', 'Titre', { d: 'Planning de l’équipe' }),
        F.date('debut', 'Semaine du', { d: () => O.today(), if: v => v.vue === 'semaine' }),
        F.month('mois', 'Mois', { d: () => O.today().slice(0, 7), if: v => v.vue === 'mois' }),
        F.list('pers', 'Personnes ou lignes', [F.text('nom', 'Nom'), F.text('lun', 'Lun', { w: 1, ph: '9-17' }), F.text('mar', 'Mar', { w: 1 }), F.text('mer', 'Mer', { w: 1 }), F.text('jeu', 'Jeu', { w: 1 }), F.text('ven', 'Ven', { w: 1 }), F.text('sam', 'Sam', { w: 1 }), F.text('dim', 'Dim', { w: 1 })], { d: [{}, {}, {}, {}], add: 'Ajouter une personne' }),
        F.seg('totaux', 'Totaux', [['non', 'Aucun'], ['h', 'Heures']], { if: v => v.vue === 'semaine' }),
        F.note('Horaires : « 9-17 », « 9h30-12h30 14h-18h » ou un texte comme « Repos ».'),
        F.area('infos', 'Informations en bas de page'), F.color('accent', 'Couleur', { d: '#4B36E3' })
      ] }
    ],
    render: v => {
      const a = v.accent, pers = v.pers || [];
      const hours = s => { let t = 0; String(s || '').replace(/(\d{1,2})(?:[h:](\d{2})?)?\s*[-–à]\s*(\d{1,2})(?:[h:](\d{2})?)?/g, (m, a1, a2, b1, b2) => { let d = (+b1 + (+b2 || 0) / 60) - (+a1 + (+a2 || 0) / 60); if (d < 0) d += 24; t += d; return m; }); return t; };
      const fh = t => Math.floor(t) + ' h' + (Math.round(t % 1 * 60) ? ' ' + String(Math.round(t % 1 * 60)).padStart(2, '0') : '');
      /* Beaucoup de lignes : le planning continue sur d'autres pages, avec l'en-tête des jours répété. */
      const parPage = v.vue === 'mois' ? 17 : 12, paquets = [];
      for (let i = 0; i < Math.max(1, pers.length); i += parPage) paquets.push(pers.slice(i, i + parPage));
      let titre, grille;
      if (v.vue === 'mois') {
        const [y, m] = (v.mois || O.today().slice(0, 7)).split('-').map(Number), days = new Date(y, m, 0).getDate();
        const tpl = `40mm repeat(${days},1fr)`;
        titre = `<h1>${E(v.titre)}</h1><p class="sub">${MOIS[m - 1]} ${y}`;
        grille = lot => `<div class="plan month" style="grid-template-columns:${tpl}"><div class="h" style="background:${a}">Nom</div>${Array.from({ length: days }, (_, i) => { const w = new Date(y, m - 1, i + 1).getDay(); return `<div class="h" style="background:${a}">${'DLMMJVS'[w]}<br>${i + 1}</div>`; }).join('')}${lot.map(p => `<div class="nm">${E(p.nom)}</div>${Array.from({ length: days }, (_, i) => { const w = new Date(y, m - 1, i + 1).getDay(); return `<div class="${w === 0 || w === 6 ? 'we' : ''}"></div>`; }).join('')}`).join('')}</div>`;
      } else {
        const d0 = new Date((v.debut || O.today()) + 'T12:00'), mon = add(d0, -((d0.getDay() + 6) % 7));
        const ks = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'], tot = v.totaux === 'h';
        const tpl = `42mm repeat(7,1fr)${tot ? ' 22mm' : ''}`;
        titre = `<h1>${E(v.titre)}</h1><p class="sub">Semaine du ${E(O.date(key(mon)))} au ${E(O.date(key(add(mon, 6))))}`;
        grille = lot => `<div class="plan" style="grid-template-columns:${tpl}"><div class="h" style="background:${a}">Nom</div>${JOURS.map((j, i) => `<div class="h" style="background:${a}">${j}<br>${add(mon, i).getDate()}</div>`).join('')}${tot ? `<div class="h" style="background:${a}">Total</div>` : ''}${lot.map(p => `<div class="nm">${E(p.nom)}</div>${ks.map((k, i) => `<div class="${i > 4 ? 'we' : ''}">${E(p[k])}</div>`).join('')}${tot ? `<div class="tt">${fh(ks.reduce((s, k) => s + hours(p[k]), 0))}</div>` : ''}`).join('')}</div>`;
      }
      const n = paquets.length;
      return { paper: { w: 297, h: 210, m: 0 }, cls: 'doc land', pages: paquets.map((lot, i) => `<div class="pad">${titre}${n > 1 ? ` · page ${i + 1}/${n}` : ''}</p>${grille(lot)}${i === n - 1 && v.infos ? `<p class="notes">${O.nl(v.infos)}</p>` : ''}</div>`) };
    },
    docTitle: v => v.titre || 'Planning',
    ex: () => ({ titre: 'Planning de la boutique', pers: [{ nom: 'Inès', lun: '9-13 14-18', mar: '9-13 14-18', mer: 'Repos', jeu: '10-19', ven: '9-13 14-18', sam: '9-18' }, { nom: 'Hugo', lun: 'Repos', mar: '10-18', mer: '9-17', jeu: '9-17', ven: '10-19', sam: '10-19' }, { nom: 'Noa', mer: '14-19', sam: '9-19' }], totaux: 'h' })
  });

  T({
    id: 'emploi-du-temps', cat: 'ecole', icon: '⏰', title: 'Emploi du temps', desc: 'Une grille colorée par matière, pour la maison ou le cartable.',
    form: () => [
      { t: 'Emploi du temps', fields: [
        F.text('titre', 'Titre', { d: 'Mon emploi du temps' }), F.num('h1', 'Première heure', { d: 8, w: 1 }), F.num('h2', 'Dernière heure', { d: 17, w: 1 }),
        F.check('samedi', 'Inclure le samedi'),
        F.list('cours', 'Cours', [F.sel('jour', 'Jour', JOURS.slice(0, 6), { w: 1 }), F.time('de', 'De', { w: 1 }), F.time('a', 'À', { w: 1 }), F.text('nom', 'Activité'), F.text('salle', 'Salle ou détail', { w: 2 }), F.color('coul', 'Couleur', { d: '#4B36E3', w: 1 })], { min: 1, add: 'Ajouter un cours' }),
        F.seg('police', 'Écriture', [['O Quicksand', 'Ronde'], ['O Hand', 'Feutre'], ['O Sans', 'Simple']]), F.image('photo', 'Image ou photo')
      ] }
    ],
    render: v => {
      const h1 = Math.max(0, Math.min(22, O.num(v.h1))), h2 = Math.max(h1 + 1, Math.min(24, O.num(v.h2) || h1 + 9));
      const days = JOURS.slice(0, v.samedi ? 6 : 5), H = 160, pm = H / (h2 - h1);
      const toH = t => { const [a, b] = String(t || '').split(':').map(Number); return a + (b || 0) / 60; };
      const cols = days.map(j => `<div class="tcol"><div class="th">${j}</div><div class="tbody" style="height:${H}mm">${Array.from({ length: h2 - h1 }, (_, i) => `<div class="gl" style="top:${i * pm}mm;height:${pm}mm"></div>`).join('')}${(v.cours || []).filter(c => (c.jour || 'Lundi') === j && c.de && c.a && toH(c.a) > toH(c.de)).map(c => `<div class="ev" style="top:${(toH(c.de) - h1) * pm}mm;height:${(toH(c.a) - toH(c.de)) * pm - 1}mm;background:${c.coul || '#4B36E3'}"><b>${E(c.nom)}</b><span>${E(c.salle)}</span></div>`).join('')}</div></div>`).join('');
      return { paper: { w: 297, h: 210, m: 0 }, cls: 'doc land', pages: [`<div class="pad edt" style="font-family:'${v.police}'"><div class="cal-head"><h1>${E(v.titre)}</h1>${v.photo ? `<img src="${O.safeImg(v.photo)}" alt="">` : ''}</div><div class="tt-grid"><div class="tcol hours"><div class="th">&nbsp;</div><div class="tbody" style="height:${H}mm">${Array.from({ length: h2 - h1 }, (_, i) => `<div class="hl" style="top:${i * pm}mm">${h1 + i} h</div>`).join('')}</div></div>${cols}</div></div>`] };
    },
    docTitle: v => v.titre || 'Emploi du temps',
    ex: () => ({ titre: 'La semaine de Noa', cours: [['Lundi', '08:30', '10:00', 'Français', '#E8476F'], ['Lundi', '10:15', '11:45', 'Maths', '#4B36E3'], ['Mardi', '08:30', '10:00', 'Histoire', '#D97706'], ['Mardi', '14:00', '16:00', 'Sport', '#0E9F6E'], ['Mercredi', '09:00', '11:00', 'Musique', '#9333EA'], ['Jeudi', '08:30', '10:00', 'Maths', '#4B36E3'], ['Jeudi', '13:30', '15:00', 'Anglais', '#0284C7'], ['Vendredi', '10:15', '11:45', 'Sciences', '#0F8B8D']].map(x => ({ jour: x[0], de: x[1], a: x[2], nom: x[3], coul: x[4] })) })
  });

  /* ---------- Exercices ---------- */
  const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));

  T({
    id: 'tables-multiplication', cat: 'ecole', icon: '✖️', title: 'Tables de calcul', desc: 'Tables à afficher, exercices avec corrigé, table de Pythagore.',
    form: () => [
      { t: 'Fiche', fields: [
        F.seg('type', 'Fiche', [['tables', 'Tables'], ['exo', 'Exercices'], ['pyth', 'Pythagore']]),
        F.seg('op', 'Opération', [['×', '×'], ['+', '+'], ['−', '−'], ['÷', '÷']]),
        F.num('max', 'Tables jusqu’à', { d: 10, w: 1 }), F.num('nb', 'Nombre de calculs', { d: 60, w: 1, if: v => v.type === 'exo' }),
        F.check('trou', 'Calculs à trous', { if: v => v.type === 'exo' }), F.check('corrige', 'Ajouter le corrigé', { d: true, if: v => v.type === 'exo' }),
        F.check('vide', 'Laisser les résultats vides', { if: v => v.type !== 'exo' }), F.num('seed', 'Série n°', { d: 1, w: 1, if: v => v.type === 'exo' })
      ] }
    ],
    render: v => {
      const op = v.op, max = Math.max(2, Math.min(15, O.num(v.max) || 10));
      const calc = (a, b) => op === '×' ? a * b : op === '+' ? a + b : op === '−' ? a - b : a / b;
      const pair = (t, i) => op === '−' ? [t + i, t] : op === '÷' ? [t * i, t] : [t, i];
      const doc = h => ({ paper: { m: 14 }, cls: 'doc', pages: h });
      if (v.type === 'tables') return doc([`<h1>Tables : ${op}</h1><div class="tables">${Array.from({ length: max }, (_, k) => k + 1).map(t => `<div class="tb"><h2>Table de ${t}</h2>${Array.from({ length: 10 }, (_, i) => { const [a, b] = pair(t, i + 1); return `<div>${a} ${op} ${b} = <b>${v.vide ? '.....' : calc(a, b)}</b></div>`; }).join('')}</div>`).join('')}</div>`]);
      if (v.type === 'pyth') {
        const n = Math.min(12, max);
        return doc([`<h1>Table de Pythagore : ${op === '×' ? '×' : '+'}</h1><div class="pyth" style="grid-template-columns:repeat(${n + 1},1fr)">${Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => !i && !j ? `<div class="h">${op === '×' ? '×' : '+'}</div>` : !i || !j ? `<div class="h">${i + j}</div>` : `<div class="${i === j ? 'd' : ''}">${v.vide ? '' : op === '×' ? i * j : i + j}</div>`).join('')).join('')}</div>`]);
      }
      const r = rng(O.num(v.seed) * 977 + 13), n = Math.max(6, Math.min(90, O.num(v.nb) || 60));
      const items = Array.from({ length: n }, () => {
        const [a, b] = pair(int(r, 2, max), int(r, 1, 10)), res = calc(a, b), hole = v.trou ? int(r, 0, 1) : 2;
        const fmt = f => `${hole === 0 ? f(a) : a} ${op} ${hole === 1 ? f(b) : b} = ${hole === 2 ? f(res) : res}`;
        return [fmt(() => '.......'), fmt(x => `<b>${x}</b>`)];
      });
      const page = (i, t) => `<h1>${t}</h1><p class="sub">Série n° ${E(v.seed)} — Prénom : .............................. Date : ................</p><div class="exos">${items.map(x => `<div>${x[i]}</div>`).join('')}</div>`;
      return doc(v.corrige ? [page(0, 'Entraînement au calcul'), page(1, 'Corrigé')] : [page(0, 'Entraînement au calcul')]);
    },
    docTitle: () => 'Calcul',
    ex: () => ({ type: 'exo' })
  });

  T({
    id: 'alphabet', cat: 'ecole', icon: '🔤', title: 'Alphabet anglais', desc: 'Les 26 lettres, leur prononciation et un mot pour chacune.',
    form: () => [{ t: 'Affiche', fields: [F.check('phon', 'Afficher la prononciation', { d: true }), F.check('mots', 'Afficher un mot exemple', { d: true }), F.color('accent', 'Couleur', { d: '#4B36E3' })] }],
    render: v => {
      const P = 'ei bi si di i éf dji eitch aï djei kei èl èm èn ôou pi kiou ar èss ti you vi dabeul-you èks waï zèd'.split(' ');
      const W = 'apple boat cat dog egg fish goat house island juice kite lion moon nest orange pig queen rabbit sun tree umbrella violin window xylophone yellow zebra'.split(' ');
      return { paper: { m: 10 }, cls: 'doc', pages: [`<h1>The English alphabet</h1><div class="abc">${P.map((p, i) => { const L = String.fromCharCode(65 + i); return `<div class="l" style="border-color:${v.accent}"><div class="big" style="color:${v.accent}">${L}${L.toLowerCase()}</div>${v.phon ? `<div class="ph">[${p}]</div>` : ''}${v.mots ? `<div class="wd">${W[i]}</div>` : ''}</div>`; }).join('')}</div>`] };
    },
    docTitle: () => 'Alphabet anglais'
  });

  /* ---------- Bons points : animaux dessinés pour Outilys ---------- */
  const face = (kind, c) => {
    const eye = '<circle cx="-7" cy="-2" r="2.4" fill="#161233"/><circle cx="7" cy="-2" r="2.4" fill="#161233"/>';
    const mouth = '<path d="M-5 8q5 5 10 0" fill="none" stroke="#161233" stroke-width="1.6" stroke-linecap="round"/>';
    const ears = { ours: `<circle cx="-15" cy="-15" r="7" fill="${c}"/><circle cx="15" cy="-15" r="7" fill="${c}"/>`, chat: `<path d="M-19-6-17-23-4-17z M19-6 17-23 4-17z" fill="${c}"/>`, souris: `<circle cx="-16" cy="-14" r="10" fill="${c}"/><circle cx="16" cy="-14" r="10" fill="${c}"/>`, lapin: `<ellipse cx="-8" cy="-22" rx="5" ry="13" fill="${c}"/><ellipse cx="8" cy="-22" rx="5" ry="13" fill="${c}"/>`, chien: `<ellipse cx="-18" cy="0" rx="6" ry="13" fill="${c}"/><ellipse cx="18" cy="0" rx="6" ry="13" fill="${c}"/>`, etoile: '' }[kind];
    const head = kind === 'etoile' ? `<path d="M0-24 7-8 24-6 11 6 15 23 0 14-15 23-11 6-24-6-7-8z" fill="${c}"/>` : `<circle r="19" fill="${c}"/><ellipse cy="6" rx="10" ry="8" fill="#fff" opacity=".85"/><ellipse cy="3" rx="3" ry="2.2" fill="#161233"/>`;
    return `<svg class="bpface" xmlns="http://www.w3.org/2000/svg" viewBox="-30 -36 60 62">${ears}${head}${eye}${mouth}</svg>`;
  };
  T({
    id: 'bons-points', cat: 'ecole', icon: '⭐', title: 'Bons points', desc: 'Planches à découper avec nos petits animaux, et des images à gagner.',
    form: () => [{ t: 'Planche', fields: [
      F.sel('theme', 'Personnage', [['melange', 'Tous mélangés'], ['ours', 'Ours'], ['chat', 'Chat'], ['souris', 'Souris'], ['lapin', 'Lapin'], ['chien', 'Chien'], ['etoile', 'Étoile']]),
      F.text('texte', 'Texte', { d: 'Bon point' }), F.seg('valeur', 'Carte', [['1', 'Bon point'], ['10', 'Grande image']]),
      O.cutField()
    ] }],
    render: v => {
      const kinds = ['ours', 'chat', 'souris', 'lapin', 'chien', 'etoile'], cols = ['#D97706', '#E8476F', '#6B7280', '#9333EA', '#0F8B8D', '#FFB22E'];
      const big = v.valeur === '10', n = big ? 6 : 30;
      const items = Array.from({ length: n }, (_, i) => { const k = v.theme === 'melange' ? i % 6 : kinds.indexOf(v.theme); return `<div class="bp${big ? ' big' : ''}" style="border-color:${cols[k]}">${face(kinds[k], cols[k])}<div class="t">${big ? '10 bons points = 1 image ! Bravo !' : E(v.texte)}</div></div>`; });
      return O.grid({ pays: v.pays, w: big ? 94 : 36, h: big ? 85 : 41, gap: 3, items, traits: v.traits });
    },
    docTitle: () => 'Bons points'
  });

  /* ---------- Feuilles vierges ---------- */
  function paperSVG(type, color, margin) {
    const W = 210, H = 297;
    let thin = '', bold = '', extra = '';
    const h = (y, x1, x2) => `M${x1 || 0} ${y.toFixed(2)}H${x2 || W}`, vl = (x, y1, y2) => `M${x.toFixed(2)} ${y1 || 0}V${y2 || H}`;
    if (type === 'petit') { for (let y = 8; y < H; y += 5) thin += h(y); for (let x = 5; x < W; x += 5) thin += vl(x); }
    if (type === 'seyes') { for (let y = 16; y < H - 4; y += 2) (y - 16) % 8 ? thin += h(y) : bold += h(y); for (let x = 9; x < W; x += 8) bold += vl(x); }
    if (type === 'lignes') for (let y = 28; y < H - 8; y += 8) bold += h(y);
    if (type === 'mm') { for (let i = 0; i <= 180; i++) (i % 10 ? thin : bold, i % 10 ? thin += vl(15 + i, 18, 278) : bold += vl(15 + i, 18, 278)); for (let i = 0; i <= 260; i++) i % 10 ? thin += h(18 + i, 15, 195) : bold += h(18 + i, 15, 195); }
    if (type === 'points') for (let y = 10; y < H - 5; y += 5) for (let x = 10; x < W - 5; x += 5) extra += `<circle cx="${x}" cy="${y}" r=".32" fill="${color}"/>`;
    if (type === 'iso') { const s = 8, dy = s * Math.sqrt(3) / 2; for (let y = 8; y < H - 5; y += dy) thin += h(y); const t = Math.sqrt(3); for (let x0 = -H; x0 < W + H; x0 += s) thin += `M${x0.toFixed(2)} 0l${(H / t).toFixed(2)} ${H}M${x0.toFixed(2)} 0l${(-H / t).toFixed(2)} ${H}`; }
    if (type === 'ecriture') for (let y = 30; y < H - 16; y += 18) { bold += h(y + 8, 12, W - 12); for (const o of [0, 4, 12]) thin += h(y + o, 12, W - 12); }
    if (type === 'musique') for (let y = 25; y < H - 20; y += 22) for (let i = 0; i < 5; i++) bold += h(y + i * 2.2, 12, W - 12);
    if (margin) extra += `<path d="${vl(type === 'seyes' ? 41 : 35)}" stroke="#e8476f" stroke-width=".4"/>`;
    return `<svg class="bg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297"><path d="${thin}" stroke="${color}" stroke-width=".12" opacity=".75" fill="none"/><path d="${bold}" stroke="${color}" stroke-width=".28" fill="none"/>${extra}</svg>`;
  }
  T({
    id: 'feuilles', cat: 'ecole', icon: '📄', title: 'Feuilles à imprimer', desc: 'Seyès, petits carreaux, millimétré, pointillé, isométrique, portées.',
    form: () => [{ t: 'Feuille', fields: [
      F.sel('type', 'Réglure', [['seyes', 'Grands carreaux (Seyès)'], ['petit', 'Petits carreaux'], ['lignes', 'Lignée'], ['mm', 'Millimétrée'], ['points', 'Pointillée'], ['iso', 'Isométrique'], ['ecriture', 'Cahier d’écriture'], ['musique', 'Portées de musique']]),
      F.color('coul', 'Couleur', { d: '#6C7FD8' }), F.check('marge', 'Marge rouge', { if: v => ['seyes', 'petit', 'lignes'].includes(v.type) })
    ] }],
    render: v => ({ paper: { m: 0 }, cls: 'poster', pages: [paperSVG(v.type, v.coul, v.marge && ['seyes', 'petit', 'lignes'].includes(v.type))] }),
    docTitle: v => 'Feuille ' + v.type, save: false
  });

  /* ---------- Cahier de vacances : exercices générés, niveaux nommés comme dans chaque pays ---------- */
  const NIVEAUX = {
    fr: ['CP', 'CE1', 'CE2', 'CM1', 'CM2'],
    be: ['1re primaire', '2e primaire', '3e primaire', '4e primaire', '5e primaire', '6e primaire'],
    ch: ['3H', '4H', '5H', '6H', '7H', '8H'],
    lu: ['Cycle 2.1', 'Cycle 2.2', 'Cycle 3.1', 'Cycle 3.2', 'Cycle 4.1', 'Cycle 4.2'],
    qc: ['1re année', '2e année', '3e année', '4e année', '5e année', '6e année']
  };
  /* Année du primaire (1 à 6) ; les anciens brouillons disaient cp, ce1, ce2. La France n'a que cinq années. */
  const annee = v => Math.max(1, Math.min((NIVEAUX[v.pays] || NIVEAUX.fr).length, { cp: 1, ce1: 2, ce2: 3 }[v.niv] || O.num(v.niv) || 1));
  const nomNiveau = v => (NIVEAUX[v.pays] || NIVEAUX.fr)[annee(v) - 1];
  const MOTS = [
    ['chat', 'lune', 'vélo', 'maison', 'soleil', 'pomme', 'livre', 'table', 'sable', 'bateau', 'lapin', 'école'],
    ['jardin', 'bonjour', 'fenêtre', 'montagne', 'papillon', 'chocolat', 'écureuil', 'vacances', 'coquillage', 'parapluie'],
    ['bibliothèque', 'éléphant', 'printemps', 'attention', 'grenouille', 'maintenant', 'appartement', 'histoire', 'campagne', 'araignée'],
    ['dictionnaire', 'température', 'paysage', 'horizon', 'aventure', 'souterrain', 'musicien', 'orchestre', 'géographie', 'bouilloire'],
    ['environnement', 'atmosphère', 'développement', 'orthographe', 'curiosité', 'silencieux', 'chrysalide', 'archipel', 'phénomène', 'labyrinthe'],
    ['enthousiasme', 'photosynthèse', 'gouvernement', 'ecchymose', 'synonyme', 'hémisphère', 'sculpture', 'rythmique', 'accueillant', 'connaissance']
  ];
  const VERBES = ['chanter', 'jouer', 'danser', 'parler', 'sauter', 'regarder', 'marcher', 'dessiner', 'porter', 'trouver'];
  const PRONOMS = ['je', 'tu', 'elle', 'nous', 'vous', 'ils'];
  /* Verbes réguliers en -er uniquement. */
  const conjugue = (verbe, temps, i) => temps === 'futur' ? verbe + ['ai', 'as', 'a', 'ons', 'ez', 'ont'][i] : verbe.slice(0, -2) + (temps === 'imparfait' ? ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'] : ['e', 'es', 'e', 'ons', 'ez', 'ent'])[i];

  T({
    id: 'cahier-vacances', cat: 'ecole', icon: '🏖️', title: 'Cahier de vacances', desc: 'De la 1re à la 6e primaire (CP à CM2, 3H à 8H, cycles 2 à 4) : un cahier différent à chaque numéro, avec corrigé.',
    countries: O.TOUS,
    form: v => [{ t: 'Cahier', fields: [
      F.text('prenom', 'Prénom de l’enfant'),
      F.sel('niv', 'Année terminée ou à réviser', () => NIVEAUX[(v && v.pays) || O.country()].map((n, i) => [String(i + 1), n])),
      F.seg('jours', 'Durée', [['3', '3 jours'], ['6', '6 jours'], ['10', '10 jours']]), F.num('seed', 'Cahier n°', { d: 1 }), F.check('corrige', 'Ajouter le corrigé', { d: true })
    ] }],
    render: v => {
      const n = annee(v), c = v.pays, r = rng(O.num(v.seed) * 131 + 5 + n);
      const max = [20, 100, 1000, 10000, 100000, 1000000][n - 1];
      const monnaie = c === 'ch' ? 'francs' : c === 'qc' ? 'dollars' : 'euros';
      const lettres = x => O.words(x, c).replace(/\s*(d’|de )?(euros?|francs?|dollars?)$/, '');
      const nb = x => O.fmt(x, x % 1 ? 1 : 0);
      const shuffle = a => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = int(r, 0, i); [x[i], x[j]] = [x[j], x[i]]; } return x; };
      const un = a => a[int(r, 0, a.length - 1)];
      const mots = MOTS[n - 1], line = '<div class="writeline"></div>';
      const calculs = (k, make) => Array.from({ length: k }, make);
      const grille = list => `<div class="exos${n >= 5 ? '' : ' four'}">${list.map(x => `<div>${x[0]} = .......</div>`).join('')}</div>`;
      const bloc = (titre, html, sol) => ({ titre, html, sol });

      /* Les activités de chaque jour : deux de calcul fixes, puis quatre qui tournent. */
      const additions = () => { const l = calculs(8, () => { const d = n >= 5 ? 10 : 1, a = int(r, 1, n >= 5 ? 9999 : max) / d, b = int(r, 1, n >= 5 ? 9999 : max) / d; return [`${nb(a)} + ${nb(b)}`, Math.round((a + b) * 10) / 10]; }); return bloc('Additions', grille(l), l.map(x => nb(x[1])).join(' ; ')); };
      const soustractions = () => { const l = calculs(8, () => { const a = int(r, max / 4 | 0, max), b = int(r, 1, a); return [`${nb(a)} − ${nb(b)}`, a - b]; }); return bloc('Soustractions', grille(l), l.map(x => nb(x[1])).join(' ; ')); };
      const multiplications = () => { const l = calculs(8, () => { const a = n === 2 ? un([2, 5, 10]) : n === 3 ? int(r, 2, 10) : int(r, 12, n === 4 ? 99 : 999), b = n >= 5 ? int(r, 11, 49) : int(r, 2, 9); return [`${nb(a)} × ${b}`, a * b]; }); return bloc('Multiplications', grille(l), l.map(x => nb(x[1])).join(' ; ')); };
      const divisions = () => { const l = calculs(8, () => { const b = int(r, 2, n >= 5 ? 12 : 9), q = int(r, 2, n === 3 ? 10 : n === 4 ? 50 : 200); return [`${nb(b * q)} ÷ ${b}`, q]; }); return bloc('Divisions', grille(l), l.map(x => nb(x[1])).join(' ; ')); };
      const suite = () => { const pas = n === 1 ? int(r, 1, 2) : n === 2 ? un([2, 5, 10]) : n === 3 ? un([3, 25, 50, 100]) : un([9, 15, 250, 1000]), d = int(r, 0, max / 2 | 0), l = Array.from({ length: 7 }, (_, i) => d + i * pas); return bloc('Complète la suite', `<p class="suite">${l.map((x, i) => i < 3 ? nb(x) : '.....').join(' – ')}</p>`, l.map(nb).join(' – ')); };
      const enLettres = () => { const l = calculs(4, () => n === 1 ? int(r, 3, 20) : n === 2 ? (r() < .7 ? int(r, 61, 99) : int(r, 17, 60)) : int(r, Math.min(max / 10, 1000), Math.min(max, 99999))); return bloc('Écris en toutes lettres', l.map(x => `<p>${nb(x)} : ........................................................</p>`).join(''), l.map(lettres).join(' ; ')); };
      const probleme = () => {
        const nom = un(['Lina', 'Noé', 'Emma', 'Adam', 'Jade', 'Louis']);
        let t, s;
        if (n <= 2) { const a = int(r, 5, max / 2 | 0), b = int(r, 2, a - 1); t = `${nom} a ${a} billes et en donne ${b} à un ami. Combien de billes reste-t-il à ${nom} ?`; s = (a - b) + ' billes'; }
        else if (n <= 4) { const k = int(r, 3, 9), p = int(r, 2, n === 3 ? 9 : 25), billet = Math.ceil(k * p / 50) * 50; t = `${nom} achète ${k} livres à ${p} ${monnaie} chacun et paie avec ${billet} ${monnaie}. Combien ${nom} reçoit en retour ?`; s = (billet - k * p) + ' ' + monnaie; }
        else { const prix = int(r, 4, 30) * 10, pc = un([10, 20, 25, 50]); t = `Un vélo coûte ${prix} ${monnaie}. Pendant les soldes, son prix baisse de ${pc} %. Combien coûte-t-il alors ?`; s = nb(prix * (100 - pc) / 100) + ' ' + monnaie; }
        return bloc('Problème', `<p>${t}</p>${line}${line}`, s);
      };
      const lettresMelees = () => { const l = shuffle(mots).slice(0, 4).map(w => { let m = shuffle([...w]).join(' '); if (m === [...w].join(' ')) m = [...w].reverse().join(' '); return [m, w]; }); return bloc('Remets les lettres dans l’ordre', l.map(x => `<p>${x[0]} : ..................................</p>`).join(''), l.map(x => x[1]).join(', ')); };
      const alphabetique = () => { const l = shuffle(mots).slice(0, 6); return bloc('Range par ordre alphabétique', `<p>${l.join(' · ')}</p>${line}`, l.slice().sort((a, b) => a.localeCompare(b, 'fr')).join(', ')); };
      const conjugaison = () => { const verbe = un(VERBES), temps = n <= 2 ? 'présent' : un(n === 3 ? ['présent', 'futur'] : ['présent', 'imparfait', 'futur']); return bloc(`Conjugue « ${verbe} » au ${temps === 'futur' ? 'futur simple' : temps === 'imparfait' ? 'imparfait' : 'présent'}`, `<div class="exos conj">${PRONOMS.map(p => `<div>${p} ...........................</div>`).join('')}</div>`, PRONOMS.map((p, i) => p + ' ' + conjugue(verbe, temps, i)).join(', ')); };
      const copie = () => { const a = un(mots), b = un(mots.filter(x => x !== a)); return bloc('Recopie sans faute', `<p>Les mots du jour sont « ${a} » et « ${b} ». Je les lis, puis je les écris.</p>${line}${line}`, ''); };

      const tournent = [suite, lettresMelees, enLettres, probleme, alphabetique, copie].concat(n >= 2 ? [conjugaison] : []).concat(n >= 3 ? [divisions] : []);
      const pages = [], sols = [];
      for (let p = 0; p < +v.jours; p++) {
        const jour = [additions(), n >= 2 && p % 2 ? multiplications() : soustractions()]
          .concat(Array.from({ length: 4 }, (_, i) => tournent[(p * 4 + i) % tournent.length]()));
        pages.push(`<div class="cv-h"><h1>Jour ${p + 1}</h1><p>${E(v.prenom || 'Prénom : ................')} · ${E(nomNiveau(v))}</p></div>` + jour.map((x, i) => `<h2>${i + 1}. ${x.titre}</h2>${x.html}`).join(''));
        sols.push(`<p><strong>Jour ${p + 1}</strong><br>${jour.map((x, i) => x.sol ? `${i + 1}. ${x.sol}` : '').filter(Boolean).join('<br>')}</p>`);
      }
      if (v.corrige) for (let i = 0; i < sols.length; i += 5) pages.push(`<h1>Corrigé</h1><div class="corrige">${sols.slice(i, i + 5).join('')}</div>`);
      return { paper: { m: 15 }, cls: 'doc cahier', pages };
    },
    docTitle: v => `Cahier de vacances ${nomNiveau(v)} ${v.prenom || ''}`.trim(),
    ex: () => ({ niv: '2' })
  });

  /* ---------- Feuille de réponses (QCM) : contrôle, examen, concours, quiz, code de la route ---------- */
  const QCM = {
    controle: ['Contrôle ou examen', { titre: 'Contrôle — feuille de réponses', nb: 20, choix: '4', signes: 'lettres', entete: 'Nom, Prénom, Classe, Date', consigne: 'Cochez une seule case par question, au stylo noir ou bleu.' }],
    code: ['Code de la route', { titre: 'Code de la route — examen blanc', nb: 40, choix: '4', signes: 'lettres', entete: 'Nom, Date', consigne: 'Plusieurs réponses peuvent être justes.' }],
    concours: ['Concours ou recrutement', { titre: 'Épreuve à choix multiples', nb: 60, choix: '5', signes: 'lettres', entete: 'Nom, Prénom, N° de candidat, Date', consigne: 'Noircissez complètement la case de votre réponse.' }],
    quiz: ['Quiz entre amis', { titre: 'Grand quiz', nb: 30, choix: '4', signes: 'lettres', entete: 'Équipe, Manche', consigne: '' }],
    vraifaux: ['Vrai ou faux', { titre: 'Vrai ou faux ?', nb: 25, choix: '2', signes: 'vf', entete: 'Nom, Date', consigne: 'Cochez V pour vrai, F pour faux.' }]
  };
  const SIGNES = { lettres: 'ABCDEF', chiffres: '123456', vf: 'VF' };

  T({
    id: 'feuille-reponses', cat: 'ecole', icon: '📝', title: 'Feuille de réponses (QCM)', desc: 'Contrôle, examen, concours, quiz ou code de la route : la grille s’adapte, avec son corrigé.',
    form: () => [
      { t: 'L’épreuve', fields: [
        F.sel('genre', 'Partir d’un modèle', Object.entries(QCM).map(([k, x]) => [k, x[0]])),
        F.text('titre', 'Titre', { d: QCM.controle[1].titre }),
        F.text('consigne', 'Consigne', { d: QCM.controle[1].consigne }),
        F.text('entete', 'À remplir par la personne (séparé par des virgules)', { d: QCM.controle[1].entete }),
        F.num('nb', 'Nombre de questions', { d: 20, w: 1, h: 'De 1 à 200' }),
        F.sel('choix', 'Réponses par question', ['2', '3', '4', '5', '6'], { d: '4', w: 1, if: v => v.signes !== 'vf' }),
        F.seg('signes', 'Cases', [['lettres', 'A B C'], ['chiffres', '1 2 3'], ['vf', 'Vrai / Faux']]),
        F.check('score', 'Case pour la note', { d: true })
      ] },
      { t: 'Corrigé (facultatif)', fields: [
        F.area('cle', 'Bonnes réponses, dans l’ordre', { rows: 3, ph: 'A C B D AB …', h: 'Une réponse par question, séparées par des espaces. Une page de corrigé est ajoutée, cases noircies.' })
      ] }
    ],
    onChange: (k, v) => { if (k === 'genre') Object.assign(v, QCM[v.genre][1]); },
    render: v => {
      const n = Math.max(1, Math.min(200, Math.round(O.num(v.nb)) || 20)), vf = v.signes === 'vf';
      const signes = (SIGNES[v.signes] || SIGNES.lettres).slice(0, vf ? 2 : Math.max(2, +v.choix || 4)).split('');
      const cols = Math.min(4, Math.max(1, Math.floor(190 / (17 + signes.length * 7.4)))), rows = 29, parPage = cols * rows;
      const cle = String(v.cle || '').toUpperCase().split(/[\s;,.\/]+/).filter(Boolean);
      const champs = String(v.entete || '').split(',').map(x => x.trim()).filter(Boolean);
      const page = (debut, corrige) => {
        const nb = Math.min(parPage, n - debut), lignes = Math.min(rows, Math.max(Math.ceil(nb / cols), Math.min(nb, 10)));
        const col = c => Array.from({ length: Math.max(0, Math.min(lignes, nb - c * lignes)) }, (_, j) => {
          const i = debut + c * lignes + j;
          return `<div class="q"><b>${i + 1}</b>${signes.map(x => `<span class="${corrige && (cle[i] || '').includes(x) ? 'ok' : ''}">${x}</span>`).join('')}</div>`;
        }).join('');
        return `<h1>${E(v.titre)}${corrige ? ' — corrigé' : ''}</h1>
          ${debut === 0 && !corrige && champs.length ? `<div class="qcm-id">${champs.map(c => `<div><span>${E(c)}</span></div>`).join('')}</div>` : ''}
          <div class="qcm-haut"><p>${debut === 0 && !corrige ? E(v.consigne) : 'Questions ' + (debut + 1) + ' à ' + (debut + nb)}</p>${v.score && !corrige && debut + nb >= n ? `<div class="qcm-note">Note : <b>........ / ${n}</b></div>` : ''}</div>
          <div class="qcm" style="grid-template-columns:repeat(${Math.ceil(nb / lignes)},auto)">${Array.from({ length: Math.ceil(nb / lignes) }, (_, c) => `<div>${col(c)}</div>`).join('')}</div>`;
      };
      const pages = [];
      for (let d = 0; d < n; d += parPage) pages.push(page(d, false));
      const sujets = pages.length;
      if (cle.length) for (let d = 0; d < n; d += parPage) pages.push(page(d, true));
      return { paper: { m: 14 }, cls: 'doc', pages: pages.map((h, i) => h + (pages.length > 1 ? `<div class="qcm-pn">Page ${i + 1} / ${pages.length}</div>` : '')) };
    },
    docTitle: v => v.titre || 'Feuille de réponses',
    ex: () => ({ genre: 'controle', titre: 'Contrôle de géographie', consigne: QCM.controle[1].consigne, entete: QCM.controle[1].entete, nb: '20', choix: '4', signes: 'lettres', score: true, cle: 'A C B D A A B C D B C A D B A C B D A C' }),
    save: false
  });
})(window);
