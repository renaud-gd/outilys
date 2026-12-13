/* Outilys — calculatrices (pages interactives, sans document). */
(function (g) {
  'use strict';
  const O = g.O, E = O.esc, T = O.tool;

  /* Une calculatrice : champs en haut, résultat calculé en direct. */
  function calc(def) {
    def.app = (root) => {
      const key = 'calc:' + def.id;
      const state = Object.assign({ pays: O.country() }, def.init, O.store.get(key, {}));
      if (def.countries) state.pays = def.countries.includes(O.country()) ? O.country() : def.countries[0];
      root.innerHTML = `<div class="calc"><div class="card-ui" id="cin"></div><div class="card-ui out" id="cout" aria-live="polite"></div></div>`;
      const cin = root.querySelector('#cin'), cout = root.querySelector('#cout');
      const run = () => {
        cout.innerHTML = def.out(state);
        O.store.set(key, state);
      };
      /* Un état enregistré abîmé ou ancien ne doit jamais bloquer la page : on revient aux valeurs de départ. */
      Object.keys(state).forEach(k => { if (k !== 'pays' && typeof state[k] !== 'string' && typeof state[k] !== 'number') state[k] = def.init && k in def.init ? def.init[k] : ''; });
      const champs = () => {
        for (let i = 0; i < 3; i++) {
          let ok = true, liste;
          try { liste = def.fields(state); } catch (e) { Object.assign(state, def.init); liste = def.fields(state); }
          liste.forEach(f => { if (f[0] === 'seg' && !f[3].some(o => String(o[0]) === String(state[f[1]]))) { state[f[1]] = def.init && def.init[f[1]] !== undefined && f[3].some(o => String(o[0]) === String(def.init[f[1]])) ? def.init[f[1]] : f[3][0][0]; ok = false; } });
          if (ok) break;
        }
        return def.fields(state);
      };
      const draw = () => {
        cin.innerHTML = champs().map(f => {
          if (f[0] === 'seg') return `<div class="fld full"><span class="lab">${f[2]}</span><div class="seg" role="radiogroup">${f[3].map(o => `<button type="button" role="radio" aria-checked="${String(state[f[1]]) === String(o[0])}" data-k="${f[1]}" data-v="${o[0]}">${o[1]}</button>`).join('')}</div></div>`;
          return `<div class="fld ${f[3] || ''}"><label for="c_${f[1]}">${f[2]}</label><input id="c_${f[1]}" data-k="${f[1]}" type="${f[0] === 'date' ? 'date' : 'text'}" inputmode="decimal" value="${E(state[f[1]])}"></div>`;
        }).join('');
        run();
      };
      cin.oninput = e => { if (e.target.dataset.k) { state[e.target.dataset.k] = e.target.value; run(); } };
      cin.onclick = e => { const b = e.target.closest('button[data-k]'); if (b) { state[b.dataset.k] = b.dataset.v; draw(); } };
      draw();
      return { redraw: c => { state.pays = c; draw(); } };
    };
    def.cat = 'calculs';
    T(def);
  }
  const big = (label, val) => `<div class="res-main"><span>${label}</span><strong>${val}</strong></div>`;
  const row = (a, b) => `<div class="res-row"><span>${a}</span><b>${b}</b></div>`;
  const has = x => x !== '' && x !== undefined;

  calc({
    id: 'calcul-tva', title: 'Calcul de TVA', icon: '🧾', desc: 'HT vers TTC et inversement, avec les taux de chaque pays.',
    countries: O.TOUS, init: { montant: '100', sens: 'ht', taux: '', libre: '' },
    fields: s => [['seg', 'sens', 'Je saisis', [['ht', 'Un montant HT'], ['ttc', 'Un montant TTC']]], ['text', 'montant', 'Montant', 'full'],
      ['seg', 'taux', 'Taux', O.PAYS[s.pays].tva.filter(x => x).map(x => [x, O.fmt(x, x % 1 ? (x === 14.975 ? 3 : 1) : 0) + ' %']).concat([['autre', 'Autre']])], ...(s.taux === 'autre' ? [['text', 'libre', 'Taux personnalisé (%)', 'full']] : [])],
    out: s => {
      const rates = O.PAYS[s.pays].tva;
      const t = s.taux === 'autre' ? O.num(s.libre) : rates.map(String).includes(String(s.taux)) ? +s.taux : rates[0];
      const x = O.num(s.montant), ht = s.sens === 'ht' ? x : O.round(x / (1 + t / 100)), ttc = s.sens === 'ht' ? O.round(x * (1 + t / 100)) : x;
      const M = n => O.money(n, s.pays);
      return big(s.sens === 'ht' ? 'Total TTC' : 'Total HT', M(s.sens === 'ht' ? ttc : ht)) + row('Hors taxes', M(ht)) + row(`Taxe (${O.fmt(t, t % 1 ? (t === 14.975 ? 3 : 1) : 0)} %)`, M(O.round(ttc - ht))) + (t === 14.975 ? row('dont TPS 5 %', M(ht * .05)) + row('dont TVQ 9,975 %', M(ht * .09975)) : '') + row('Toutes taxes comprises', M(ttc));
    },
    legal: c => ({ points: [`Taux utilisés : ${O.PAYS[c].tva.filter(x => x).map(x => O.fmt(x, x === 14.975 ? 3 : x % 1 ? 1 : 0) + ' %').join(', ')}. Le taux applicable dépend du bien ou du service.`].concat(c === 'qc' ? ['14,975 % = TPS fédérale 5 % + TVQ 9,975 %.'] : c === 'fr' ? ['8,5 % : taux normal en Guadeloupe, en Martinique et à La Réunion. 2,1 % : taux particulier (certains médicaments, presse…).'] : []), src: ({ fr: ['frFacture'], be: ['beFacture'], ch: ['chTVA'], lu: ['luFacture'], qc: ['qcTaxes'] })[c] })
  });

  calc({
    id: 'pourcentage', title: 'Calcul de pourcentage', icon: '％', desc: 'Remise, hausse, évolution, marge, part d’un total ou pente.',
    init: { type: 'de', a: '20', b: '150' },
    fields: s => {
      const L = { de: ['Pourcentage (%)', 'Du nombre'], part: ['Valeur', 'Sur un total de'], remise: ['Remise (%)', 'Prix de départ'], hausse: ['Hausse (%)', 'Valeur de départ'], evol: ['Valeur de départ', 'Valeur d’arrivée'], marge: ['Prix d’achat HT', 'Prix de vente HT'], pente: ['Dénivelé (m)', 'Distance horizontale (m)'] }[s.type];
      return [['seg', 'type', 'Calcul', [['de', 'x % de'], ['part', 'Part d’un total'], ['remise', 'Remise'], ['hausse', 'Augmentation'], ['evol', 'Évolution'], ['marge', 'Marge'], ['pente', 'Pente']]], ['text', 'a', L[0]], ['text', 'b', L[1]]];
    },
    out: s => {
      if (!has(s.a) || !has(s.b)) return big('Résultat', '—');
      const a = O.num(s.a), b = O.num(s.b), f = x => isFinite(x) ? O.fmt(x, Math.abs(x % 1) > 1e-9 ? 2 : 0) : '—';
      switch (s.type) {
        case 'de': return big(`${f(a)} % de ${f(b)}`, f(a * b / 100));
        case 'part': return big('Cela représente', f(a / b * 100) + ' %');
        case 'remise': return big('Prix après remise', f(b * (1 - a / 100))) + row('Vous économisez', f(b * a / 100));
        case 'hausse': return big('Après augmentation', f(b * (1 + a / 100))) + row('Différence', f(b * a / 100));
        case 'evol': return big('Évolution', (b >= a ? '+' : '') + f((b - a) / a * 100) + ' %') + row('Différence', f(b - a)) + row('Coefficient multiplicateur', f(b / a));
        case 'marge': return big('Marge', f(b - a)) + row('Taux de marge (sur l’achat)', f((b - a) / a * 100) + ' %') + row('Taux de marque (sur la vente)', f((b - a) / b * 100) + ' %');
        default: return big('Pente', f(a / b * 100) + ' %') + row('Angle', f(Math.atan(a / b) * 180 / Math.PI) + ' °');
      }
    }
  });

  /* Calculatrice : analyseur d'expression maison, sans eval. */
  function evaluate(str) {
    const s = str.replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\s/g, '');
    let i = 0;
    const term = () => { let a = unary(); while (s[i] === '*' || s[i] === '/') { const op = s[i++]; const b = unary(); a = { v_: op === '*' ? a.v_ * b.v_ : a.v_ / b.v_, pct: false }; } return a; };
    const unary = () => { if (s[i] === '-') { i++; const u = unary(); return { v_: -u.v_, pct: u.pct }; } if (s[i] === '+') { i++; return unary(); } return atom(); };
    const atom = () => {
      let v;
      if (s[i] === '(') { i++; v = sum(); if (s[i] === ')') i++; }
      else if (s[i] === '√') { i++; v = Math.sqrt(atom().v_); }
      else { const m = /^\d*\.?\d+(?:\.)?/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; v = parseFloat(m[0]); }
      let pct = false;
      if (s[i] === '²') { i++; v *= v; }
      if (s[i] === '%') { i++; v /= 100; pct = true; }
      return { v_: v, pct };
    };
    // « 200 + 10 % » ajoute 10 % de 200, comme sur une calculatrice de bureau.
    const sum = () => { let v = term().v_; while (s[i] === '+' || s[i] === '-') { const op = s[i++], t = term(); const x = t.pct ? v * t.v_ : t.v_; v = op === '+' ? v + x : v - x; } return v; };
    try { const r = sum(); return i === s.length && isFinite(r) ? +r.toPrecision(12) : null; } catch (e) { return null; }
  }
  O.evaluate = evaluate;

  T({
    id: 'calculatrice', cat: 'calculs', title: 'Calculatrice', icon: '🔢', desc: 'Avec parenthèses, pourcentages, historique et clavier.',
    app: root => {
      let cur = '', hist = O.store.get('calc:hist', []);
      const keys = ['(', ')', '%', 'C', '√', '²', '⌫', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '±', '0', ',', '='];
      root.innerHTML = `<div class="calc"><div class="card-ui pad-ui"><div class="screen"><div id="sx"></div><output id="sr"></output></div><div class="keys">${keys.map(k => `<button type="button" class="${k === '=' ? 'eq' : /[÷×−+]/.test(k) ? 'op' : /[C⌫]/.test(k) ? 'clr' : ''}" data-k="${k}">${k}</button>`).join('')}</div></div><div class="card-ui out"><div class="res-main"><span>Historique</span></div><div id="h"></div><button class="lnk" id="hc">Effacer l’historique</button></div></div>`;
      const $ = s => root.querySelector(s);
      const show = () => {
        $('#sx').textContent = cur || '0';
        const r = cur ? evaluate(cur) : null;
        $('#sr').textContent = r == null ? '' : '= ' + r.toLocaleString('fr-FR', { maximumFractionDigits: 10 });
        $('#h').innerHTML = hist.map((h, i) => `<button type="button" class="res-row" data-h="${i}"><span>${E(h[0])}</span><b>${E(h[1])}</b></button>`).join('') || '<p class="hint">Vos calculs apparaîtront ici.</p>';
      };
      const press = k => {
        if (k === 'C') cur = '';
        else if (k === '⌫') cur = cur.slice(0, -1);
        else if (k === '=') { const r = evaluate(cur); if (r != null && cur) { const out = String(r).replace('.', ','); hist.unshift([cur, out]); hist = hist.slice(0, 12); O.store.set('calc:hist', hist); cur = out; } }
        else if (k === '±') cur = cur.startsWith('−(') ? cur.slice(2, -1) : cur ? '−(' + cur + ')' : '−';
        else cur += k;
        show();
      };
      root.onclick = e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.k) press(b.dataset.k);
        else if (b.dataset.h) { cur = hist[+b.dataset.h][1]; show(); }
        else if (b.id === 'hc') { hist = []; O.store.set('calc:hist', hist); show(); }
      };
      O.keyHandler = e => {
        if (e.target.matches('input,textarea,select') || e.metaKey || e.ctrlKey) return;
        const m = { Enter: '=', Backspace: '⌫', Escape: 'C', '*': '×', '/': '÷', '-': '−', '.': ',' };
        const k = m[e.key] || (/^[0-9+(),%]$/.test(e.key) ? e.key : null);
        if (k) { e.preventDefault(); press(k); }
      };
      document.addEventListener('keydown', O.keyHandler);
      show();
    }
  });

  calc({
    id: 'salaire-brut-net', title: 'Salaire brut / net', icon: '💰', desc: 'Une estimation rapide, avec les hypothèses affichées.',
    countries: ['fr', 'be', 'ch', 'lu', 'qc'], init: { montant: '2500', sens: 'brut', periode: 'mois', statut: 'nc', taux: '', pas: '' },
    fields: s => [['seg', 'sens', 'Je saisis', [['brut', 'Le brut'], ['net', 'Le net']]], ['text', 'montant', 'Montant', 'full'], ['seg', 'periode', 'Période', [['heure', 'Heure'], ['mois', 'Mois'], ['an', 'Année']]],
      ...(s.pays === 'fr' ? [['seg', 'statut', 'Statut', [['nc', 'Non-cadre'], ['c', 'Cadre'], ['pub', 'Fonction publique'], ['lib', 'Indépendant']]], ['text', 'pas', 'Taux de prélèvement à la source (%)', 'full']] : []),
      ['text', 'taux', 'Taux de retenues personnalisé (%, facultatif)', 'full']],
    out: s => {
      const def = { fr: { nc: 22, c: 25, pub: 17, lib: 45 }[s.statut], be: 13.07, ch: 13, lu: 12.5, qc: 25 }[s.pays];
      const t = (has(s.taux) ? O.num(s.taux) : def) / 100;
      const x = O.num(s.montant), brut = s.sens === 'brut' ? x : (t < 1 ? x / (1 - t) : 0), net = brut * (1 - t);
      const toM = v => s.periode === 'mois' ? v : s.periode === 'an' ? v / 12 : v * 151.67;
      const mb = toM(brut), mn = toM(net), M = n => O.money(n, s.pays);
      const label = { fr: 'Net estimé avant impôt', be: 'Net après ONSS, AVANT précompte professionnel', ch: 'Net estimé après charges sociales', lu: 'Net après cotisations, AVANT impôt', qc: 'Net estimé après retenues et impôts' }[s.pays];
      const pas = s.pays === 'fr' && has(s.pas) ? O.num(s.pas) / 100 : 0;
      return big(s.sens === 'brut' ? label : 'Brut estimé', M(s.sens === 'brut' ? net : brut)) + row('Retenues appliquées', O.fmt(t * 100, 2) + ' %') + row('Brut par mois', M(mb)) + row('Net par mois', M(mn)) + (pas ? row('Net après prélèvement à la source', M(mn * (1 - pas))) : '') + row('Brut par an (12 mois)', M(mb * 12)) + row('Net par an (12 mois)', M(mn * 12)) + `<p class="hint">Estimation : le montant réel dépend de votre situation, de la convention et des seuils.</p>`;
    },
    legal: c => ({ points: ({ fr: ['Coefficients moyens usuels (non officiels) : environ 22 % de cotisations salariales pour un non-cadre, 25 % pour un cadre, 17 % dans la fonction publique, 45 % de charges pour un indépendant.', 'Pour un calcul précis, utilisez le simulateur officiel de l’URSSAF (mon-entreprise.urssaf.fr).'], be: ['Seule la cotisation ONSS de 13,07 % est retenue ici. Le précompte professionnel, souvent important, dépend du revenu et de la famille et n’est pas calculé.'], ch: ['Taux indicatif (AVS/AI/APG, chômage, LPP, accidents). La part LPP varie avec l’âge ; l’impôt à la source n’est pas compris.'], lu: ['Taux indicatif des cotisations salariales ; l’impôt dépend de la classe.'], qc: ['Taux très approximatif, qui varie fortement avec le revenu : utilisez le calculateur officiel des retenues.'] })[c], src: [] })
  });

  calc({
    id: 'imc', title: 'Calcul de l’IMC', icon: '⚖️', desc: 'Indice de masse corporelle, adulte et enfant.',
    init: { qui: 'a', poids: '70', taille: '172', age: '10' },
    fields: s => [['seg', 'qui', 'Pour', [['a', 'Adulte'], ['e', 'Enfant ou ado']]], ['text', 'poids', 'Poids (kg)'], ['text', 'taille', 'Taille (cm)']],
    out: s => {
      const h = O.num(s.taille) / 100, p = O.num(s.poids);
      if (h < .5 || h > 2.6 || p < 2 || p > 400) return big('IMC', '—') + '<p class="hint">Indiquez un poids en kg et une taille en cm.</p>';
      const imc = p / (h * h);
      if (s.qui === 'e') return big('IMC', O.fmt(imc, 1)) + '<p class="hint">Chez l’enfant, l’IMC s’interprète avec les courbes de croissance selon l’âge et le sexe (carnet de santé). Parlez-en au médecin.</p>';
      const cls = [[18.5, 'Insuffisance pondérale'], [25, 'Corpulence normale'], [30, 'Surpoids'], [35, 'Obésité modérée'], [40, 'Obésité sévère'], [999, 'Obésité massive']].find(x => imc < x[0])[1];
      const pos = Math.max(0, Math.min(100, (imc - 15) / 25 * 100));
      return big(cls, O.fmt(imc, 1)) + `<div class="gauge"><i style="left:${pos}%"></i></div>` + row('Poids pour un IMC entre 18,5 et 25', `${O.fmt(18.5 * h * h, 1)} – ${O.fmt(24.9 * h * h, 1)} kg`) + '<p class="hint">Repère statistique pour l’adulte (classes de l’OMS), qui ne remplace pas un avis médical. Non adapté aux femmes enceintes ni aux sportifs très musclés.</p>';
    }
  });
})(window);
