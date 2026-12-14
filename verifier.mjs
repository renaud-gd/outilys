// Outilys — vérifications automatiques : syntaxe, construction, pages et référencement.
// Usage : node verifier.mjs   (sort en erreur au premier problème trouvé)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const erreurs = [];
const ko = m => erreurs.push(m);

/* 1. Syntaxe de chaque script. */
const scripts = dir => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(e => e.isDirectory() ? scripts(dir + '/' + e.name) : e.name.endsWith('.js') ? [dir + '/' + e.name] : []);
for (const f of scripts('assets/js')) {
  try { new vm.Script(fs.readFileSync(path.join(ROOT, f), 'utf8'), { filename: f }); } catch (e) { ko(`Syntaxe : ${f} — ${e.message}`); }
}

/* 2. Construction. */
execFileSync(process.execPath, [path.join(ROOT, 'build.mjs')], { stdio: 'inherit' });

/* 3. Chaque page : titre et description uniques, canonique, langue, pas de texte provisoire. */
const pages = ['index.html', ...fs.readdirSync(ROOT, { withFileTypes: true }).filter(e => e.isDirectory() && fs.existsSync(path.join(ROOT, e.name, 'index.html'))).map(e => e.name + '/index.html')];
const titres = new Map(), descs = new Map();
for (const p of pages) {
  const h = fs.readFileSync(path.join(ROOT, p), 'utf8');
  const titre = (h.match(/<title>([^<]*)<\/title>/) || [])[1], desc = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1];
  if (!titre) ko(`${p} : pas de titre`);
  if (!desc) ko(`${p} : pas de description`);
  if (!/<html lang="fr">/.test(h)) ko(`${p} : langue absente`);
  if (!/<link rel="canonical" href="https:\/\/outilys\.cloud\//.test(h)) ko(`${p} : adresse canonique absente`);
  if (/<meta name="robots" content="noindex/.test(h)) ko(`${p} : page cachée à Google`);
  if (/À COMPLÉTER|TODO|undefined|NaN/.test(h.replace(/<script[\s\S]*?<\/script>/g, ''))) ko(`${p} : texte provisoire ou valeur manquante`);
  if (titres.has(titre)) ko(`${p} : même titre que ${titres.get(titre)}`); else titres.set(titre, p);
  if (descs.has(desc)) ko(`${p} : même description que ${descs.get(desc)}`); else descs.set(desc, p);
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch (e) { ko(`${p} : données structurées illisibles`); } }
}

/* 4. Sitemap, robots, manifest. */
const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
for (const u of urls) {
  const p = u.replace('https://outilys.cloud/', '') + 'index.html';
  if (!fs.existsSync(path.join(ROOT, p))) ko(`Sitemap : ${u} ne correspond à aucune page`);
}
if (urls.length !== pages.length) ko(`Sitemap : ${urls.length} adresses pour ${pages.length} pages`);
if (!/Sitemap: https:\/\/outilys\.cloud\/sitemap\.xml/.test(fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8'))) ko('robots.txt : sitemap absent');
JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
if (/^Disallow:\s*\/\s*$/m.test(fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8'))) ko('robots.txt : le site est bloqué');
const llms = fs.readFileSync(path.join(ROOT, 'llms.txt'), 'utf8');
for (const u of urls) if (u !== 'https://outilys.cloud/' && !llms.includes(u) && !/mes-documents|sauvegarde|catalogue/.test(u)) ko(`llms.txt : ${u} absent`);
if (!fs.existsSync(path.join(ROOT, '404.html'))) ko('404.html absent');

if (erreurs.length) { console.error('\n' + erreurs.length + ' problème(s) :\n- ' + erreurs.join('\n- ')); process.exit(1); }
console.log(`Tout est bon : ${scripts('assets/js').length} scripts, ${pages.length} pages, ${urls.length} adresses dans le sitemap.`);
