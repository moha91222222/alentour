// Prépare les lieux de Paris depuis OpenStreetMap (Overpass) en petites tuiles JSON.
// Usage : node scripts/lieux.mjs [dossier de sortie] [fichier overpass.json déjà téléchargé]
import fs from 'node:fs';
import path from 'node:path';

const OUT = process.argv[2] || 'data';
const BBOX = [48.8156, 2.2241, 48.9022, 2.4699]; // Paris intra-muros (+ bois) au sens large
const SERVEURS = ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
// Mêmes types que dans index.html (CATS)
const TAGS = [
  ['amenity', ['restaurant', 'fast_food', 'cafe', 'bar', 'pub', 'pharmacy', 'doctors', 'hospital', 'clinic', 'dentist', 'cinema', 'theatre', 'arts_centre', 'library', 'toilets', 'drinking_water', 'atm', 'bicycle_rental']],
  ['shop', ['bakery', 'pastry', 'supermarket', 'convenience', 'greengrocer', 'butcher', 'cheese',
    'clothes', 'shoes', 'bag', 'jewelry', 'books', 'stationery', 'newsagent', 'tobacco', 'florist', 'optician', 'electronics', 'mobile_phone', 'computer',
    'cosmetics', 'perfumery', 'beauty', 'hairdresser', 'chemist', 'hardware', 'doityourself', 'department_store', 'mall', 'gift', 'toys', 'sports',
    'furniture', 'interior_decoration', 'variety_store', 'second_hand', 'music', 'pet', 'bicycle', 'wine', 'chocolate', 'confectionery', 'tea', 'coffee', 'deli']],
  ['tourism', ['museum', 'gallery', 'attraction']],
  ['historic', ['monument']],
  ['leisure', ['park', 'garden']],
  ['railway', ['station']],
];
const NOMME = new Set(['park', 'garden', 'attraction', 'monument']); // sans nom : on ignore

export function tuile(lat, lon) { return `${Math.floor(lat * 100)}_${Math.floor(lon * 100)}`; }

export function compacter(elements) {
  const tuiles = {};
  let n = 0;
  for (const e of elements) {
    const t = e.tags || {};
    let type = null;
    for (const [k, vs] of TAGS) if (vs.includes(t[k])) { type = t[k]; break; }
    if (!type || (NOMME.has(type) && !t.name)) continue;
    const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    if (lat == null || lon == null) continue;
    const x = {};
    const adr = [[t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' '), t['addr:postcode']].filter(Boolean).join(', ');
    if (adr) x.a = adr;
    if (t.opening_hours) x.h = t.opening_hours;
    if (t.phone || t['contact:phone']) x.p = t.phone || t['contact:phone'];
    if (t.website || t['contact:website']) x.w = t.website || t['contact:website'];
    if (t.cuisine) x.c = t.cuisine;
    if (t.wheelchair === 'yes') x.r = 1;
    if (t.fee === 'no') x.g = 1;
    if (t.ref) x.f = t.ref;
    const photo = t.wikimedia_commons?.startsWith('File:') ? t.wikimedia_commons : t.image;
    if (photo) x.i = photo;
    if (t.wikidata) x.q = t.wikidata;
    const ligne = [e.type[0] + e.id, +lat.toFixed(6), +lon.toFixed(6), type, t.name || ''];
    if (Object.keys(x).length) ligne.push(x);
    (tuiles[tuile(lat, lon)] ||= []).push(ligne);
    n++;
  }
  return {tuiles, n};
}

// Une requête par groupe de types (plus petites = plus fiables), chaque groupe réessayé sur plusieurs serveurs.
async function telecharger() {
  const tous = [];
  for (const [k, vs] of TAGS) {
    const q = `[out:json][timeout:180];nwr["${k}"~"^(${vs.join('|')})$"](${BBOX.join(',')});out center tags;`;
    tous.push(...await requete(q, k));
  }
  if (tous.length < 10000) throw new Error('Trop peu de lieux : ' + tous.length);
  return tous;
}
async function requete(q, nom) {
  for (let essai = 0; essai < 4; essai++) {
    for (const url of SERVEURS) {
      try {
        const r = await fetch(url, {method: 'POST', body: 'data=' + encodeURIComponent(q), headers: {'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'alentour-build/1.0'}, signal: AbortSignal.timeout(240000)});
        if (!r.ok) { console.log(`  ${nom} : ${url} HTTP ${r.status}`); continue; }
        const j = JSON.parse(await r.text());
        if (j.remark && /error|timed out/i.test(j.remark)) { console.log(`  ${nom} : ${url} ${j.remark}`); continue; }
        console.log(`  ${nom} : ${j.elements.length} éléments (${url})`);
        return j.elements;
      } catch (e) { console.log(`  ${nom} : ${url} ${e.cause?.code || e.message}`); }
    }
    await new Promise(r => setTimeout(r, 20000 * (essai + 1)));
  }
  throw new Error(`Aucun serveur Overpass n'a répondu pour ${nom}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const elements = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8')).elements : await telecharger();
  const {tuiles, n} = compacter(elements);
  fs.rmSync(path.join(OUT, 't'), {recursive: true, force: true});
  fs.mkdirSync(path.join(OUT, 't'), {recursive: true});
  for (const [k, l] of Object.entries(tuiles)) fs.writeFileSync(path.join(OUT, 't', k + '.json'), JSON.stringify(l));
  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify({maj: new Date().toISOString(), n, bbox: BBOX, tuiles: Object.keys(tuiles).length}));
  console.log(`${n} lieux, ${Object.keys(tuiles).length} tuiles dans ${OUT}`);
}
