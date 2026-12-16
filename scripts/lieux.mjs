// Prépare les lieux d'Île-de-France (OpenStreetMap, extrait régional Geofabrik) en petites tuiles JSON.
// Usage :
//   node scripts/lieux.mjs --filtres               -> affiche les filtres pour « osmium tags-filter »
//   node scripts/lieux.mjs <sortie> <lieux.geojsonseq>  (sortie de « osmium export -f geojsonseq --add-unique-id=type_id »)
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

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

// Centre approximatif d'une géométrie GeoJSON (milieu de son emprise).
function centre(g) {
  if (g.type === 'Point') return [g.coordinates[1], g.coordinates[0]];
  let s = 90, w = 180, n = -90, e = -180;
  const visiter = c => { if (typeof c[0] === 'number') { w = Math.min(w, c[0]); e = Math.max(e, c[0]); s = Math.min(s, c[1]); n = Math.max(n, c[1]); } else c.forEach(visiter); };
  visiter(g.coordinates);
  return [(s + n) / 2, (w + e) / 2];
}
// osmium : n123 / w123 / r123, et pour les surfaces a<2×id> (chemin) ou a<2×id+1> (relation).
function idOsm(id) {
  if (id[0] !== 'a') return id;
  const k = Number(id.slice(1));
  return k % 2 ? 'r' + (k - 1) / 2 : 'w' + k / 2;
}

export function compacter(features) {
  const tuiles = {}, vus = new Set();
  let n = 0, bbox = [90, 180, -90, -180];
  for (const f of features) {
    const t = f.properties || {};
    let type = null;
    for (const [k, vs] of TAGS) if (vs.includes(t[k])) { type = t[k]; break; }
    if (!type || (NOMME.has(type) && !t.name)) continue;
    const id = idOsm(String(f.id));
    if (vus.has(id)) continue;
    vus.add(id);
    const [lat, lon] = centre(f.geometry);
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
    const ligne = [id, +lat.toFixed(6), +lon.toFixed(6), type, t.name || ''];
    if (Object.keys(x).length) ligne.push(x);
    (tuiles[tuile(lat, lon)] ||= []).push(ligne);
    bbox = [Math.min(bbox[0], lat), Math.min(bbox[1], lon), Math.max(bbox[2], lat), Math.max(bbox[3], lon)];
    n++;
  }
  return {tuiles, n, bbox: bbox.map(v => +v.toFixed(4))};
}

async function* lire(fichier) {
  const rl = readline.createInterface({input: fs.createReadStream(fichier), crlfDelay: Infinity});
  for await (const l of rl) { const j = l.replace(/^\x1e/, '').trim(); if (j) yield JSON.parse(j); }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.argv[2] === '--filtres') {
    console.log(TAGS.map(([k, vs]) => `nwr/${k}=${vs.join(',')}`).join(' '));
  } else {
    const [OUT, FICHIER] = process.argv.slice(2);
    const features = [];
    for await (const f of lire(FICHIER)) features.push(f);
    const {tuiles, n, bbox} = compacter(features);
    if (n < 10000 && !process.env.ALENTOUR_TEST) throw new Error('Trop peu de lieux : ' + n);
    fs.rmSync(path.join(OUT, 't'), {recursive: true, force: true});
    fs.mkdirSync(path.join(OUT, 't'), {recursive: true});
    for (const [k, l] of Object.entries(tuiles)) fs.writeFileSync(path.join(OUT, 't', k + '.json'), JSON.stringify(l));
    fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify({maj: new Date().toISOString(), n, bbox, tuiles: Object.keys(tuiles).length}));
    console.log(`${n} lieux, ${Object.keys(tuiles).length} tuiles dans ${OUT}`);
  }
}
