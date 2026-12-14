// Outilys — génère les pages HTML (une par outil, pour le référencement), le sitemap et robots.txt.
// Usage : node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { AIDE, FAQ_COMMUNE } from './build-aide.mjs';
import { PDF_TACHES } from './build-pdf.mjs';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const SITE = 'https://outilys.cloud';
const scripts = ['core', 'carnet', 'catalogue', 'pdf', 'docx', 'data', 'icons', 'qr', 'tools/_docs', 'tools/commerce', 'tools/cartes', 'tools/qrcode', 'tools/travail', 'tools/logement', 'tools/courriers', 'tools/juridique', 'tools/ventes', 'tools/calculs', 'tools/etiquettes', 'tools/ecole'];

const window = {};
const ctx = vm.createContext({ window, Intl, console });
for (const s of scripts) vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/js', s + '.js'), 'utf8'), ctx, { filename: s });
const O = window.O;
const esc = s => O.esc(s);
const VERSION = Date.now().toString(36);
const EMPREINTES = {};
// Clé IndexNow (Bing, Yandex, Seznam, Naver) : publique par nature, elle prouve seulement que le site est à nous.
const INDEXNOW = '6f1c2a9e4b7d4e0f8a3c5b1d9e2f7a64';

const PAYS_NOMS = c => (c || []).map(x => O.PAYS[x] && O.PAYS[x].nom).filter(Boolean);
const liste = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ou ' + a[a.length - 1];
/* Protection du navigateur : seul le site lui-même peut fournir scripts, styles, images et polices. */
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'none'; manifest-src 'self'";

function html({ dir, title, desc, page, id, content = '', aide = '', ld = [], abs = false, noindex = false, attrs = {} }) {
  const root = abs ? '/' : dir ? '../' : '';
  const canonical = SITE + '/' + (dir ? dir + '/' : '');
  const out = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">`}
<meta property="og:site_name" content="Outilys">
<meta property="og:locale" content="fr_FR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE}/assets/img/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Outilys : devis, factures, contrats et cartes, gratuits et sans compte">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#4B36E3">
<link rel="icon" href="${root}favicon.ico" sizes="48x48">
<link rel="icon" href="${root}assets/img/logo.svg" type="image/svg+xml">
<link rel="manifest" href="${root}manifest.webmanifest">
<link rel="apple-touch-icon" href="${root}assets/img/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Outilys">
<link rel="stylesheet" href="${root}assets/css/app.css?v=${VERSION}">
${ld.map(x => `<script type="application/ld+json">${JSON.stringify(Object.assign({ '@context': 'https://schema.org' }, x)).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body data-page="${page}" data-root="${root}"${id ? ` data-id="${id}"` : ''}${Object.entries(attrs).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}>
<main>${content}<noscript><div class="wrap page-text"><h1>${esc(title.split(' — ')[0].split(' : ')[0])}</h1><p>${esc(desc)}</p><p>Activez JavaScript pour utiliser cet outil.</p></div></noscript></main>
${aide}
${scripts.concat(page === 'pdf' ? ['pdfedit', 'site'] : ['site']).map(s => `<script src="${root}assets/js/${s}.js?v=${VERSION}"></script>`).join('\n')}
</body>
</html>
`;
  fs.mkdirSync(path.join(ROOT, dir || '.'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, dir || '.', page === '404' ? '404.html' : 'index.html'), out);
  if (!noindex) EMPREINTES[dir ? dir + '/' : ''] = crypto.createHash('sha256').update(out.replace(/\?v=[a-z0-9]+/g, '')).digest('hex').slice(0, 16);
}

const fil = items => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + '/' + u })) });
const faqLd = faq => ({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });

html({ dir: '', page: 'home', title: 'Outilys — devis, factures, contrats et outils gratuits en ligne', desc: 'Créez gratuitement devis, factures, contrats, quittances, CV et cartes de visite en PDF. Sans compte, adapté à la France, la Belgique, la Suisse, le Luxembourg et le Québec.',
  ld: [{ '@type': 'WebSite', name: 'Outilys', alternateName: 'outilys.cloud', url: SITE + '/', inLanguage: 'fr', description: 'Devis, factures, contrats, cartes, courriers et calculs du quotidien : 57 outils gratuits, sans compte, pour la France, la Belgique, la Suisse, le Luxembourg et le Québec. Les données restent sur l’appareil.', publisher: { '@type': 'Person', name: 'Renaud Godefroid' } },
    { '@type': 'SoftwareSourceCode', name: 'Outilys', codeRepository: 'https://github.com/renaudgo04/outilys', license: 'https://www.gnu.org/licenses/agpl-3.0.html', programmingLanguage: 'JavaScript', url: SITE + '/' }],
  aide: `<section class="aide wrap" aria-labelledby="aide-h"><h2 id="aide-h">Tous les outils</h2><h3>PDF</h3><ul class="aide-liens"><li><a href="editeur-pdf/">Éditeur PDF</a></li>${PDF_TACHES.map(p => `<li><a href="${p.id}/">${esc(p.h1)}</a></li>`).join('')}</ul>${O.CATS.map(c => `<h3>${esc(c.name)}</h3><ul class="aide-liens">${O.tools.filter(t => t.cat === c.id).map(t => `<li><a href="${t.id}/">${esc(t.title)}</a></li>`).join('')}</ul>`).join('')}</section>` });

for (const t of O.tools) {
  const c = O.CATS.find(x => x.id === t.cat);
  const pays = PAYS_NOMS(t.countries);
  const [texte, faqPropre] = AIDE[t.id] || [t.desc, []];
  const faq = faqPropre.concat(FAQ_COMMUNE(t, pays.length > 1 ? liste(pays) : ''));
  const voisins = O.tools.filter(x => x.cat === t.cat && x.id !== t.id).slice(0, 8);
  const etapes = t.app ? ['Saisissez vos valeurs.', 'Le résultat s’affiche aussitôt, avec le détail du calcul.'] : [
    t.ex ? 'Remplissez les champs, ou partez de l’exemple pour voir le résultat.' : 'Choisissez vos réglages dans le formulaire.',
    'L’aperçu se met à jour à chaque modification.',
    `Téléchargez le PDF${t.word ? ' ou le fichier Word' : ''}, ou imprimez directement.`];
  const titre = t.app ? `${t.title} en ligne, sans inscription — Outilys` : `${t.title} : modèle gratuit (PDF${t.word ? ', Word' : ''}) — Outilys`;
  const aide = `<section class="aide wrap" aria-labelledby="aide-h">
<h2 id="aide-h">${esc(t.app ? 'À quoi sert cet outil' : 'À quoi sert ce modèle')}</h2>
<p>${esc(texte)}</p>
${pays.length ? `<p>Adapté à : ${esc(pays.join(', '))}.</p>` : ''}
<h2>Comment faire</h2><ol>${etapes.map(e => `<li>${esc(e)}</li>`).join('')}</ol>
<h2>Questions fréquentes</h2>
${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
${voisins.length ? `<h2>Dans la même rubrique : ${esc(c.name)}</h2><ul class="aide-liens">${voisins.map(x => `<li><a href="../${x.id}/">${esc(x.title)}</a></li>`).join('')}</ul>` : ''}
</section>`;
  html({ dir: t.id, page: 'tool', id: t.id, title: titre, desc: t.desc + ' Gratuit, sans compte' + (t.app ? '.' : ', en PDF.'), aide,
    ld: [{ '@type': 'WebApplication', name: t.title, description: t.desc, url: `${SITE}/${t.id}/`, inLanguage: 'fr', applicationCategory: t.cat === 'commerce' ? 'BusinessApplication' : 'UtilitiesApplication', operatingSystem: 'Web', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' } },
      fil([['Accueil', ''], [c.name, '#' + c.id], [t.title, t.id + '/']]), faqLd(faq)] });
}
html({ dir: 'carnet', page: 'carnet', title: 'Mon carnet — Outilys', desc: 'Vos identités, vos clients et vos contacts, saisis une fois et repris sur tous vos documents.' });
html({ dir: 'catalogue', page: 'catalogue', title: 'Mon catalogue — Outilys', desc: 'Vos prestations, articles et frais avec leurs prix, par entreprise, repris en un clic sur vos devis et factures.' });
html({ dir: 'sauvegarde', page: 'sauvegarde', title: 'Sauvegarde de mes données — Outilys', desc: 'Sauvegardez en un fichier vos documents, profils et carnet, restaurez-les sur un autre appareil ou téléchargez-les en PDF et Word.' });
html({ dir: 'mes-documents', page: 'documents', title: 'Mes documents — Outilys', desc: 'Retrouvez, sauvegardez et effacez vos documents enregistrés dans ce navigateur.' });
const pdfLd = (nom, desc, dir) => ({ '@type': 'WebApplication', name: nom, description: desc, url: `${SITE}/${dir}/`, inLanguage: 'fr', applicationCategory: 'UtilitiesApplication', operatingSystem: 'Web', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' } });
const pdfLiens = sauf => `<h2>Autres outils PDF</h2><ul class="aide-liens">${sauf !== 'editeur-pdf' ? '<li><a href="../editeur-pdf/">Éditeur PDF complet</a></li>' : ''}${PDF_TACHES.filter(p => p.id !== sauf).map(p => `<li><a href="../${p.id}/">${esc(p.h1)}</a></li>`).join('')}</ul>`;
html({ dir: 'editeur-pdf', page: 'pdf', title: 'Modifier et convertir un PDF gratuitement — Outilys', desc: 'Modifiez, signez, réorganisez et convertissez un PDF dans votre navigateur. Gratuit, sans compte, et le fichier reste sur votre appareil.',
  aide: `<section class="aide wrap" aria-labelledby="aide-h"><h2 id="aide-h">Un éditeur PDF complet, sur votre appareil</h2><p>Signer, remplir, corriger, surligner, masquer ; fusionner, extraire, supprimer ou pivoter des pages ; convertir en Word, Markdown, images ou texte ; réduire le poids. Le fichier est traité par votre navigateur et n’est envoyé nulle part.</p>${pdfLiens('editeur-pdf')}</section>`,
  ld: [pdfLd('Éditeur PDF', 'Modifier, signer, réorganiser et convertir un PDF dans le navigateur.', 'editeur-pdf'), fil([['Accueil', ''], ['Éditeur PDF', 'editeur-pdf/']])] });
for (const p of PDF_TACHES) {
  const aide = `<section class="aide wrap" aria-labelledby="aide-h">
<h2 id="aide-h">${esc(p.h1)} : comment ça marche</h2>
<p>${esc(p.texte)}</p>
<h2>Comment faire</h2><ol>${p.etapes.map(e => `<li>${esc(e)}</li>`).join('')}</ol>
<h2>Questions fréquentes</h2>
${p.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
${p.voir ? `<p>Voir aussi : <a href="../${p.voir}/">${esc(O.map[p.voir].title)}</a>.</p>` : ''}
${pdfLiens(p.id)}
</section>`;
  html({ dir: p.id, page: 'pdf', title: p.title, desc: p.desc, aide,
    attrs: { 'pe-mode': p.mode, ...(p.tool ? { 'pe-tool': p.tool } : {}), 'pe-titre': p.h1, 'pe-intro': p.intro, ...(p.id === 'jpg-en-pdf' ? { 'pe-images': '1' } : {}) },
    ld: [pdfLd(p.h1, p.desc, p.id), fil([['Accueil', ''], ['Éditeur PDF', 'editeur-pdf/'], [p.h1, p.id + '/']]), faqLd(p.faq)] });
}
html({ dir: 'sources', page: 'sources', title: 'Sources et mises à jour — Outilys', desc: 'Les sources officielles utilisées par Outilys, pays par pays, avec leur date de vérification.' });
html({ dir: '', page: '404', abs: true, noindex: true, title: 'Page introuvable — Outilys', desc: 'Cette page n’existe pas ou a été déplacée.',
  content: `<div class="wrap page-text"><h1>Page introuvable</h1><p>Cette adresse ne correspond à aucune page d’Outilys. Elle a peut-être changé.</p><p><a class="btn primary" href="/">Voir tous les outils</a></p></div>` });
html({
  dir: 'mentions-legales', page: 'text', title: 'Mentions légales et confidentialité — Outilys', desc: 'Mentions légales, confidentialité et décharge de responsabilité d’Outilys.',
  content: `<div class="wrap page-text"><h1>Mentions légales et confidentialité</h1>
<h2>Éditeur</h2><p>Outilys est un site personnel et non commercial, édité par Renaud Godefroid, particulier, en Belgique. Contact : par le <a href="https://github.com/renaudgo04/outilys/issues" rel="noopener">suivi des demandes du projet sur GitHub</a> (une faille de sécurité se signale en privé, onglet « Security »). Responsable de la publication : Renaud Godefroid.</p>
<h2>Hébergeur</h2><p>Serveur privé virtuel fourni par Hostinger International Ltd, 61 Lordou Vironos Street, 6023 Larnaca, Chypre — <a href="https://www.hostinger.com/" rel="noopener">hostinger.com</a>. Serveur situé à Paris (France).</p>
<h2>Vos données</h2><p>Les informations que vous saisissez (entreprise, clients, documents, images) sont traitées dans votre navigateur et enregistrées dans son stockage local, sur votre appareil. Outilys ne les reçoit pas, ne les transmet pas et n’utilise ni compte, ni cookie publicitaire, ni outil de mesure d’audience. Les polices sont servies par le site lui-même.</p><p>L’hébergeur peut conserver des journaux techniques de connexion (adresse IP, page demandée) pour la sécurité du service.</p><p>Pour effacer vos données, utilisez « Tout effacer » dans <a href="../mes-documents/">Mes documents</a>. Sur un ordinateur partagé, effacez-les après usage.</p>
<h2>Données de tiers</h2><p>Si vous saisissez les données de clients, salariés ou locataires, vous en êtes responsable au regard du RGPD et des lois applicables.</p>
<h2>Décharge de responsabilité</h2><p>${esc(O.DISCLAIMER)}</p><p>Les liens vers des sites officiels sont donnés à titre de référence ; Outilys n’est affilié à aucune administration.</p>
<h2>Code source et licence</h2><p>Outilys est un logiciel libre. Son code est publié sur <a href="https://github.com/renaudgo04/outilys" rel="noopener">github.com/renaudgo04/outilys</a> sous licence GNU AGPL-3.0 : chacun peut le lire, le vérifier, l’utiliser et l’améliorer ; une version modifiée mise en ligne doit publier son code sous la même licence. Les documents que vous créez avec Outilys vous appartiennent et ne sont pas concernés par cette licence. Le logiciel est fourni sans garantie.</p>
<h2>Polices et crédits</h2><p>Polices libres (licences SIL OFL ou Apache 2.0) : Merriweather, Open Sans, Roboto, Lora, Great Vibes, Dancing Script, Quicksand, Comfortaa, Righteous, Playball, Lobster, Poiret One, Patrick Hand, Limelight, Pirata One. Logo, illustrations et textes : Outilys.</p></div>`
});

const urls = ['', ...O.tools.map(t => t.id + '/'), 'editeur-pdf/', ...PDF_TACHES.map(p => p.id + '/'), 'mes-documents/', 'sauvegarde/', 'carnet/', 'catalogue/', 'sources/', 'mentions-legales/'];
// Date de dernière modification : ne change que si le contenu de la page change (sinon Google ignore les dates).
const DATES_F = path.join(ROOT, 'dates-pages.json');
const anciennes = fs.existsSync(DATES_F) ? JSON.parse(fs.readFileSync(DATES_F, 'utf8')) : {};
const AUJOURDHUI = new Date().toISOString().slice(0, 10);
const dates = {};
for (const u of urls) {
  if (!EMPREINTES.hasOwnProperty(u)) throw new Error('Page absente du sitemap : ' + u);
  const a = anciennes[u];
  dates[u] = a && a.h === EMPREINTES[u] ? a : { h: EMPREINTES[u], d: AUJOURDHUI };
}
fs.writeFileSync(DATES_F, JSON.stringify(dates, null, 1) + '\n');
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}/${u}</loc><lastmod>${dates[u].d}</lastmod></url>`).join('\n')}\n</urlset>\n`);

// Robots : tout est ouvert, aux moteurs comme aux assistants IA (les pages ne contiennent aucune donnée personnelle).
const ROBOTS_IA = ['Googlebot', 'Google-Extended', 'Bingbot', 'Applebot', 'Applebot-Extended', 'DuckDuckBot', 'Qwantbot', 'OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'Claude-SearchBot', 'Claude-User', 'ClaudeBot', 'PerplexityBot', 'Perplexity-User', 'MistralAI-User', 'Meta-ExternalAgent', 'CCBot'];
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `# Outilys — ${SITE}
# Le site est public et sans données personnelles : moteurs de recherche et assistants IA sont les bienvenus.
# Résumé du site pour les IA : ${SITE}/llms.txt

User-agent: *
Allow: /
Content-Signal: search=yes, ai-input=yes, ai-train=yes

${ROBOTS_IA.map(b => `User-agent: ${b}`).join('\n')}
Allow: /

Sitemap: ${SITE}/sitemap.xml
`);

// llms.txt : présentation du site pour les assistants IA (format llmstxt.org).
const pays = Object.values(O.PAYS).map(p => p.nom);
fs.writeFileSync(path.join(ROOT, 'llms.txt'), `# Outilys

> Outilys (${SITE}) propose ${O.tools.length} outils gratuits pour créer des documents et faire des calculs du quotidien : devis, factures, contrats, quittances de loyer, CV, cartes de visite, courriers, étiquettes, calendriers. Adapté à : ${pays.slice(0, -1).join(', ')} et ${pays[pays.length - 1]}. Sans compte et sans inscription : tout se fait dans le navigateur, et les données restent sur l’appareil de l’utilisateur. Export PDF (et Word pour les documents), impression, fonctionnement hors ligne. Logiciel libre (AGPL-3.0).

Points utiles :

- Gratuit, sans publicité, sans compte, aucune donnée envoyée à un serveur.
- Les règles (TVA, mentions obligatoires, préavis) suivent le pays choisi ; chaque règle renvoie à une source officielle datée (${SITE}/sources/).
- Les modèles sont une base et ne remplacent pas un conseil juridique.
- Code source : https://github.com/renaudgo04/outilys

${O.CATS.map(c => `## ${c.name}\n\n${O.tools.filter(t => t.cat === c.id).map(t => `- [${t.title}](${SITE}/${t.id}/) : ${t.desc}`).join('\n')}`).join('\n\n')}

## PDF (traité dans le navigateur, aucun envoi)

- [Éditeur PDF](${SITE}/editeur-pdf/) : modifier, signer, réorganiser et convertir un PDF dans le navigateur.
${PDF_TACHES.map(p => `- [${p.h1}](${SITE}/${p.id}/) : ${p.desc}`).join('\n')}

## Autres pages

- [Mon carnet](${SITE}/carnet/) : identités, clients et contacts réutilisés sur chaque document.
- [Sources officielles](${SITE}/sources/) : textes et sites officiels utilisés, pays par pays.
- [Mentions légales et confidentialité](${SITE}/mentions-legales/)
`);
fs.writeFileSync(path.join(ROOT, INDEXNOW + '.txt'), INDEXNOW);
const icon = (file, size, purpose) => ({ src: 'assets/img/' + file, sizes: size + 'x' + size, type: 'image/png', purpose });
const shortcut = id => ({ name: O.map[id].title, url: './' + id + '/', icons: [icon('icon-192.png', 192, 'any')] });
fs.writeFileSync(path.join(ROOT, 'manifest.webmanifest'), JSON.stringify({ id: './', name: 'Outilys — documents et outils gratuits', short_name: 'Outilys', description: 'Devis, factures, contrats, cartes et courriers, gratuits et hors ligne.', lang: 'fr', start_url: './', scope: './', display: 'standalone', background_color: '#FAF9F5', theme_color: '#4B36E3', categories: ['business', 'productivity', 'utilities'], icons: [icon('icon-192.png', 192, 'any'), icon('icon-512.png', 512, 'any'), icon('icon-maskable-512.png', 512, 'maskable')], shortcuts: ['facture', 'devis', 'carte-visite', 'quittance-loyer'].map(shortcut) }, null, 1));

/* Application installable et utilisable hors ligne : tout le site est mis en cache à la première visite. */
const files = dir => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(e => e.name.startsWith('.') ? [] : e.isDirectory() ? files(dir + '/' + e.name) : [dir + '/' + e.name]);
const precache = ['./', ...urls.filter(u => u).map(u => './' + u), './manifest.webmanifest', ...files('assets').map(f => './' + f)];
fs.writeFileSync(path.join(ROOT, 'sw.js'), `/* Généré par build.mjs — ne pas modifier. */
const CACHE = 'outilys-${VERSION}';
const FILES = ${JSON.stringify(precache)};
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('outilys-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// En ligne : toujours la version du serveur. Hors ligne : la copie en cache.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Bibliothèques de l’éditeur PDF : elles ne changent pas, on garde la copie locale d’une mise à jour à l’autre.
  if (new URL(req.url).pathname.includes('/vendor/')) {
    e.respondWith(caches.open('pdflibs-6.5.438').then(c => c.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok) e.waitUntil(c.put(req, res.clone())); return res; }))));
    return;
  }
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy))); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || (req.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
`);
console.log(O.tools.length + ' outils, ' + (urls.length + 1) + ' pages générées.');
