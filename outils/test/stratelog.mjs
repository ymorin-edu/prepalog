// Suite de tests de Prepalog — bloc « stratelog » : Avant l'Hiver (STR-1), une partie de classe jouée à plusieurs postes.
// `node outils/test.mjs stratelog` ne lance que ce bloc. Le moteur de règles a ses propres tests : `node --test stratelog/`.
//
// Une classe de démonstration (4 élèves, 1 enseignant) est posée dans le navigateur ; chaque élève a SON onglet, et
// l'enseignant le sien (le mode démonstration relaie les écritures d'un onglet à l'autre, comme le temps réel). Ce que
// ces cas gardent : le Seigneur forme les villes, les élèves choisissent le blason, le tour s'ouvre avec les présents,
// chacun prend un lot de rôles et ne remplit que SES cases, le dépôt de l'Argentier ferme le registre de la ville,
// « forcer le rendu », clore, résoudre, la chronique arrive chez l'élève, et le retour arrière défait le dernier geste.

import { forcerCatalogue } from './commun.mjs';

export default async function bloc({ v, nav, BASE }) {

const AID = 'stratelog-avant-l-hiver';
const GID = 'strat-2';
const ctxS = await nav.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
// La séance est encore en brouillon (`pret: false`) : ce navigateur de test la voit prête, ouverte au groupe.
await ctxS.route(`**/activites/${AID}.js*`, async (route) => {
  const r = await route.fetch();
  await route.fulfill({ response: r, body: (await r.text()).replace(/pret:\s*false,/, "pret: true, ouverture: 'prof',") });
});
await forcerCatalogue(ctxS, (entrees) => { const e = entrees.find((x) => x.meta.id === AID); e.meta.pret = true; e.meta.ouverture = 'prof'; });

const prof = await ctxS.newPage();
prof.setDefaultTimeout(6000);
const erreursS = [];
const surveiller = (p, qui) => {
  p.on('pageerror', (e) => erreursS.push(`${qui} PAGEERROR: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erreursS.push(`${qui} CONSOLE: ${m.text()}`); });
};
surveiller(prof, 'prof');
await prof.goto(BASE);
await prof.waitForSelector('#btnProf', { timeout: 8000 });

// La classe : un enseignant, quatre élèves de 2de.
const ELEVES = [['st01', 'Alice', 'Martin'], ['st02', 'Bilal', 'Durand'], ['st03', 'Chloé', 'Petit'], ['st04', 'Diego', 'Roux']];
await prof.evaluate(({ ELEVES, GID, AID }) => {
  const j = (k) => JSON.parse(localStorage.getItem(k) || 'null');
  const u = j('prepalog:users') || {}; const g = j('prepalog:groupes') || {};
  u.sprof = { role: 'prof', email: 'strat@prepalog.local', nom: 'Seigneur', prenom: 'Prof', groupes: [GID] };
  ELEVES.forEach(([m, p, n]) => { u[`s${m}`] = { role: 'eleve', matricule: m, code: '1234', prenom: p, nom: n, groupes: [GID] }; });
  g[GID] = { nom: 'STRAT 2', annee: '2026', niveau: '2de', profs: ['sprof'], code: 'STRA', ouverts: { [AID]: true }, equipes: {} };
  localStorage.setItem('prepalog:users', JSON.stringify(u));
  localStorage.setItem('prepalog:groupes', JSON.stringify(g));
  Object.keys(localStorage).filter((k) => k.startsWith(`prepalog:jeux/${GID}/`)).forEach((k) => localStorage.removeItem(k));
}, { ELEVES, GID, AID });

const ouvrirJeu = async (p) => {
  await p.click('[data-rub="stratelog"]');
  if (await p.$(`[data-act="${AID}"]`)) await p.click(`[data-act="${AID}"]`);
  await p.waitForSelector('.strat main');
};
await prof.fill('#mail', 'strat@prepalog.local');
await prof.click('#btnProf');
await prof.waitForSelector('#btnProfEspace');
await ouvrirJeu(prof);

const eleves = {};
const connecter = async (m) => {
  const p = await ctxS.newPage();
  p.setDefaultTimeout(6000);
  surveiller(p, m);
  await p.goto(BASE);
  // Les onglets d'un même navigateur partagent la session de démonstration : le nouvel onglet s'ouvre sur le compte
  // du dernier connecté. On s'en déconnecte (les autres onglets gardent le leur, en mémoire).
  await p.waitForSelector('#mat, #btnDeco', { timeout: 8000 });
  if (await p.$('#btnDeco')) await p.click('#btnDeco');
  await p.waitForSelector('#mat');
  await p.fill('#mat', m); await p.fill('#code', '1234');
  await p.click('#btnEleve');
  await p.waitForSelector('text=Bonjour');
  await ouvrirJeu(p);
  eleves[m] = p;
  return p;
};
const etat = (p = prof) => p.evaluate((k) => { const t = JSON.parse(localStorage.getItem(k) || '{}'); return t.etat ? JSON.parse(t.etat.json) : null; }, `prepalog:jeux/${GID}/${AID}/seigneur`);
const texte = (p) => p.textContent('.strat main');
const sansErreur = () => { if (erreursS.length) throw new Error(erreursS.splice(0).join(' | ')); };

await v('stratelog : la pastille Stratelog mène à Avant l’Hiver, le Seigneur prépare la partie (villes, noms, rôles)', async () => {
  await prof.waitForSelector('#hasard');
  const t = await texte(prof);
  if (!/4 élèves dans le groupe/.test(t)) throw new Error(`effectif lu : ${t.slice(0, 200)}`);
  const E = await etat();
  if (!E || E.phase !== 'preparation') throw new Error('état neuf absent');
  sansErreur();
});

let villes = null;
await v('stratelog : tirer les villes au hasard répartit les 4 élèves en 3 villes de 1 à 2, puis « les villes sont prêtes »', async () => {
  await prof.click('#hasard');
  await prof.waitForSelector('#pretes:not([disabled])');
  const E = await etat();
  const parVille = E.villes.map((x) => Object.values(E.membres).filter((id) => id === x.id).length).sort();
  if (JSON.stringify(parVille) !== '[1,1,2]') throw new Error(`répartition ${JSON.stringify(parVille)}`);
  await prof.click('#pretes');
  await prof.waitForSelector('text=Avant d’ouvrir le tour');
  villes = (await etat()).membres;
  sansErreur();
});

await v('stratelog : chaque élève arrive dans sa ville et choisit le blason ; le choix est reporté chez le Seigneur', async () => {
  for (const [m] of ELEVES) await connecter(m);
  const E = await etat();
  const premiers = new Set();
  for (const [m] of ELEVES) await eleves[m].waitForSelector('text=Votre ville');
  for (const [m] of ELEVES) {
    const p = eleves[m]; const id = E.membres[`s${m}`];
    if (premiers.has(id)) continue;
    premiers.add(id);
    await p.click('[data-fig="3"]');
    await p.click('[data-teinte="azur"]');
    await p.click('#validerville');
  }
  await prof.waitForFunction(() => !document.querySelector('.strat main').textContent.includes('il manque'));
  const E2 = await etat();
  if (!E2.villes.every((x) => x.blason && x.blason.fig === 3 && x.blason.teinte === 'azur')) throw new Error(JSON.stringify(E2.villes));
  // Les élèves voient leur ville, nommée et blasonnée.
  await eleves.st01.waitForSelector('.strat .plateau');
  sansErreur();
});

const villeDe = (m) => villes[`s${m}`];
const duo = () => ELEVES.map(([m]) => m).filter((m) => ELEVES.filter(([x]) => villeDe(x) === villeDe(m)).length === 2);
const seuls = () => ELEVES.map(([m]) => m).filter((m) => !duo().includes(m));

await v('stratelog : à l’ouverture du tour, la ville de deux élèves a deux lots de rôles ; le registre s’ouvre quand ils sont pris', async () => {
  await prof.click('#ouvrir');
  const [a, b] = duo();
  await eleves[a].waitForSelector('text=Qui fait quoi ce tour-ci');
  const lots = await eleves[a].$$eval('.lot .roles', (l) => l.map((x) => x.textContent));
  if (JSON.stringify(lots) !== JSON.stringify(['Marchand + Intendant des greniers', 'Maître d\'œuvre + Argentier'])) throw new Error(JSON.stringify(lots));
  await eleves[a].click('[data-prendre="0"]');
  await eleves[b].waitForSelector('text=Pris par Alice M.', { timeout: 3000 }).catch(() => {});
  await eleves[b].click('[data-prendre="1"]');
  await eleves[a].waitForSelector('.onglets');
  await eleves[b].waitForSelector('.onglets');
  // Chacun arrive sur l'onglet de son premier rôle, et ne remplit que ses cases.
  const selA = await eleves[a].$eval('.onglets [aria-selected="true"]', (x) => x.dataset.onglet);
  if (selA !== 'M') throw new Error(`onglet de ${a} : ${selA}`);
  await eleves[b].click('[data-onglet="I"]');
  await eleves[b].waitForSelector('#besoin');
  if (!(await eleves[b].$('#besoin[disabled]'))) throw new Error('le Maître d’œuvre peut remplir une case de l’Intendant');
  await eleves[a].click('[data-onglet="I"]');
  await eleves[a].waitForSelector('#besoin:not([disabled])');
  sansErreur();
});

await v('stratelog : une case remplie par l’Intendant arrive chez son camarade ; l’Argentier dépose, le registre est fermé', async () => {
  const [a, b] = duo();
  await eleves[a].click('[data-onglet="I"]');
  await eleves[a].fill('#besoin', '30');
  await eleves[a].press('#besoin', 'Tab');
  await eleves[b].waitForFunction(() => document.querySelector('#besoin') && document.querySelector('#besoin').value === '30');
  // Le Maître d'œuvre + Argentier dépose depuis l'onglet Registre.
  await eleves[b].click('[data-onglet="R"]');
  await eleves[b].click('#deposer');
  await eleves[a].waitForSelector('text=Registre déposé');
  await prof.waitForSelector('text=registre déposé ✓');
  sansErreur();
});

await v('stratelog : forcer le rendu ramasse les deux autres villes, clore tire la carte, résoudre écrit la chronique chez l’élève', async () => {
  // Seul dans sa ville, l'élève tient les quatre rôles sans avoir à cliquer « Je prends ».
  for (const m of seuls()) await eleves[m].waitForSelector('.onglets');
  await prof.click('#forcer');
  await prof.waitForSelector('#clore:not([disabled])');
  await prof.click('#clore');
  await prof.waitForSelector('#resoudre');
  await prof.click('#resoudre');
  await prof.waitForSelector('#suivant');
  const [a] = duo();
  await eleves[a].waitForFunction(() => /Chronique|chronique/.test(document.querySelector('.strat main').textContent));
  const E = await etat();
  if (E.phase !== 'resolu' || !E.journal) throw new Error(`phase ${E.phase}`);
  sansErreur();
});

await v('stratelog : le retour arrière défait le dernier geste (la saison revient « registres clos »)', async () => {
  const lib = await prof.textContent('#annuler');
  if (!/saison résolue/.test(lib)) throw new Error(`bouton : ${lib}`);
  await prof.click('#annuler');
  await prof.waitForSelector('#resoudre');
  const E = await etat();
  if (E.phase !== 'carte') throw new Error(`phase ${E.phase}`);
  await prof.click('#resoudre');
  await prof.waitForSelector('#suivant');
  sansErreur();
});

await v('stratelog : la saison suivante remet les villes à zéro après le tour d’essai ; le tableau projeté suit', async () => {
  await prof.click('#suivant');
  await prof.waitForSelector('#ouvrir');
  const E = await etat();
  if (E.phase !== 'avant-tour' || E.partie.tour !== 1) throw new Error(`phase ${E.phase}, tour ${E.partie.tour}`);
  await prof.click('[data-vue="tableau"]');
  await prof.waitForSelector('.pj-villes');
  const n = await prof.$$eval('.pj-ville', (l) => l.length);
  if (n !== 3) throw new Error(`${n} villes au tableau`);
  await prof.click('[data-vue="seigneur"]');
  sansErreur();
});

await ctxS.close();

// ---------------------------------------------------------------------------------------------------------------------
// Deux groupes jouent EN MÊME TEMPS (essai demandé par Tristan le 15/12/2026 : deux groupes à la séance du lendemain).
// Chaque groupe a sa partie (`jeux/{groupe}/…`) ; le même enseignant mène les deux, chacun dans son onglet. On joue une
// saison dans les deux (trois élèves par groupe : trois villes d'un élève, le minimum de la règle) en entrelaçant les gestes, et on vérifie qu'une partie ne déborde jamais sur l'autre.
const G = ['strat-A', 'strat-B'];
const FIG = [3, 5];
const eleves2 = { [G[0]]: [['sa1', 'Alice', 'Martin'], ['sa2', 'Bilal', 'Durand'], ['sa3', 'Inès', 'Lopez']], [G[1]]: [['sb1', 'Chloé', 'Petit'], ['sb2', 'Diego', 'Roux'], ['sb3', 'Hugo', 'Bernard']] };
const ctx2 = await nav.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
await ctx2.route(`**/activites/${AID}.js*`, async (route) => {
  const r = await route.fetch();
  await route.fulfill({ response: r, body: (await r.text()).replace(/pret:\s*false,/, "pret: true, ouverture: 'prof',") });
});
await forcerCatalogue(ctx2, (entrees) => { const e = entrees.find((x) => x.meta.id === AID); e.meta.pret = true; e.meta.ouverture = 'prof'; });
const init = await ctx2.newPage();
await init.goto(BASE);
await init.waitForSelector('#btnProf', { timeout: 8000 });
await init.evaluate(({ eleves2, G, AID }) => {
  const u = {}; const g = {};
  u.sprof = { role: 'prof', email: 'strat2@prepalog.local', nom: 'Seigneur', prenom: 'Prof', groupes: G };
  G.forEach((gid, i) => {
    eleves2[gid].forEach(([m, p, n]) => { u[`s${m}`] = { role: 'eleve', matricule: m, code: '1234', prenom: p, nom: n, groupes: [gid] }; });
    g[gid] = { nom: `STRAT ${gid}`, annee: '2026', niveau: '2de', profs: ['sprof'], code: `STR${i}`, ouverts: { [AID]: true }, equipes: {} };
  });
  localStorage.setItem('prepalog:users', JSON.stringify(u));
  localStorage.setItem('prepalog:groupes', JSON.stringify(g));
}, { eleves2, G, AID });
await init.close();

const surveiller2 = [];
const veille = (p, qui) => {
  p.on('pageerror', (e) => surveiller2.push(`${qui} PAGEERROR: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) surveiller2.push(`${qui} CONSOLE: ${m.text()}`); });
};
const sans2 = () => { if (surveiller2.length) throw new Error(surveiller2.splice(0).join(' | ')); };
const etat2 = (p, gid) => p.evaluate((k) => { const t = JSON.parse(localStorage.getItem(k) || '{}'); return t.etat ? JSON.parse(t.etat.json) : null; }, `prepalog:jeux/${gid}/${AID}/seigneur`);
const ouvrir2 = async (p) => {
  await p.click('[data-rub="stratelog"]');
  if (await p.$(`[data-act="${AID}"]`)) await p.click(`[data-act="${AID}"]`);
  await p.waitForSelector('.strat main');
};

// Un onglet Seigneur par groupe : le groupe actif est lu au chargement de l'onglet.
const profs = {};
for (const gid of G) {
  const p = await ctx2.newPage();
  p.setDefaultTimeout(6000);
  veille(p, `prof ${gid}`);
  await p.goto(BASE);
  await p.waitForSelector('#btnProf, #btnDeco', { timeout: 8000 });
  if (await p.$('#btnDeco')) await p.click('#btnDeco');
  await p.evaluate((g) => localStorage.setItem('prepalog:groupe:sprof', g), gid);
  await p.waitForSelector('#btnProf');
  await p.fill('#mail', 'strat2@prepalog.local');
  await p.click('#btnProf');
  await p.waitForSelector('#btnProfEspace');
  await ouvrir2(p);
  profs[gid] = p;
}

await v('stratelog 2 groupes : chaque Seigneur prépare SA partie, avec les élèves de SON groupe seulement', async () => {
  for (const gid of G) {
    await profs[gid].waitForSelector('#hasard');
    const t = await profs[gid].textContent('.strat main');
    if (!/3 élèves dans le groupe/.test(t)) throw new Error(`${gid} effectif lu : ${t.slice(0, 160)}`);
  }
  for (const gid of G) { await profs[gid].click('#hasard'); await profs[gid].waitForSelector('#pretes:not([disabled])'); await profs[gid].click('#pretes'); }
  for (const gid of G) {
    await profs[gid].waitForSelector('text=Avant d’ouvrir le tour');
    const E = await etat2(profs[gid], gid);
    const noms = Object.keys(E.membres).sort().join();
    const attendu = eleves2[gid].map(([m]) => `s${m}`).sort().join();
    if (noms !== attendu) throw new Error(`${gid} : membres ${noms}, attendus ${attendu}`);
  }
  sans2();
});

const postes = {};
await v('stratelog 2 groupes : les élèves des deux groupes choisissent leur blason en même temps, chaque partie garde le sien', async () => {
  for (const gid of G) {
    for (const [m] of eleves2[gid]) {
      const p = await ctx2.newPage();
      p.setDefaultTimeout(6000);
      veille(p, m);
      await p.goto(BASE);
      await p.waitForSelector('#mat, #btnDeco', { timeout: 8000 });
      if (await p.$('#btnDeco')) await p.click('#btnDeco');
      await p.waitForSelector('#mat');
      await p.fill('#mat', m); await p.fill('#code', '1234');
      await p.click('#btnEleve');
      await p.waitForSelector('text=Bonjour');
      await ouvrir2(p);
      postes[m] = p;
    }
  }
  for (const [i, gid] of G.entries()) {
    const E = await etat2(profs[gid], gid);
    const vus = new Set();
    for (const [m] of eleves2[gid]) {
      const p = postes[m]; await p.waitForSelector('text=Votre ville');
      const id = E.membres[`s${m}`];
      if (vus.has(id)) continue;
      vus.add(id);
      await p.click(`[data-fig="${FIG[i]}"]`);
      await p.click(`[data-teinte="${i ? 'azur' : 'gueules'}"]`);
      await p.click('#validerville');
    }
  }
  for (const gid of G) await profs[gid].waitForFunction(() => !document.querySelector('.strat main').textContent.includes('il manque'));
  for (const [i, gid] of G.entries()) {
    const E = await etat2(profs[gid], gid);
    if (!E.villes.every((x) => x.blason && x.blason.fig === FIG[i])) throw new Error(`${gid} : ${JSON.stringify(E.villes.map((x) => x.blason))}`);
  }
  sans2();
});

await v('stratelog 2 groupes : le tour s’ouvre dans les deux ; résoudre le groupe A ne touche pas le groupe B', async () => {
  for (const gid of G) await profs[gid].click('#ouvrir');
  for (const gid of G) await profs[gid].waitForSelector('#forcer');
  // Groupe A : forcer, clore, résoudre. Groupe B reste ouvert pendant ce temps.
  const [a, b] = G;
  await profs[a].click('#forcer');
  await profs[a].waitForSelector('#clore:not([disabled])');
  await profs[a].click('#clore');
  await profs[a].waitForSelector('#resoudre');
  await profs[a].click('#resoudre');
  await profs[a].waitForSelector('#suivant');
  const EA = await etat2(profs[a], a); const EB = await etat2(profs[b], b);
  if (EA.phase !== 'resolu' || !EA.journal) throw new Error(`A : phase ${EA.phase}`);
  if (EB.phase === 'resolu' || EB.journal) throw new Error(`B a suivi A : phase ${EB.phase}`);
  // Les élèves de B ne voient aucune chronique ; ceux de A, oui.
  for (const [m] of eleves2[a]) await postes[m].waitForFunction(() => /Chronique|chronique/.test(document.querySelector('.strat main').textContent));
  for (const [m] of eleves2[b]) {
    const t = await postes[m].textContent('.strat main');
    if (/Chronique|chronique/.test(t)) throw new Error(`${m} (groupe B) voit la chronique de A`);
  }
  // Groupe B : le bouton « forcer » est toujours là, sa partie n'a pas bougé ; on la résout à son tour.
  await profs[b].click('#forcer');
  await profs[b].waitForSelector('#clore:not([disabled])');
  await profs[b].click('#clore');
  await profs[b].waitForSelector('#resoudre');
  await profs[b].click('#resoudre');
  await profs[b].waitForSelector('#suivant');
  const EB2 = await etat2(profs[b], b); const EA2 = await etat2(profs[a], a);
  if (EB2.phase !== 'resolu') throw new Error(`B : phase ${EB2.phase}`);
  if (JSON.stringify(EA2) !== JSON.stringify(EA)) throw new Error('la partie A a changé quand B a été résolue');
  sans2();
});

await ctx2.close();

// ---------------------------------------------------------------------------------------------------------------------
// Une classe, deux demi-groupes (2GATL1, 2GATL2) : une partie chacun (15/12/2026, demande de Tristan). Le Seigneur choisit
// le demi-groupe qu'il mène ; chaque élève joue dans la base de SON demi-groupe (`jeux/{classe}/{séance}~{demi}`).
const GC = 'strat-C';
const DEMIS = [{ id: 'dg1', nom: '2GATL1' }, { id: 'dg2', nom: '2GATL2' }];
const eleves3 = { dg1: ['sc1', 'sc2', 'sc3'], dg2: ['sc4', 'sc5', 'sc6'] };
const ctx3 = await nav.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
await ctx3.route(`**/activites/${AID}.js*`, async (route) => {
  const r = await route.fetch();
  await route.fulfill({ response: r, body: (await r.text()).replace(/pret:\s*false,/, "pret: true, ouverture: 'prof',") });
});
await forcerCatalogue(ctx3, (entrees) => { const e = entrees.find((x) => x.meta.id === AID); e.meta.pret = true; e.meta.ouverture = 'prof'; });
const init3 = await ctx3.newPage();
await init3.goto(BASE);
await init3.waitForSelector('#btnProf', { timeout: 8000 });
await init3.evaluate(({ eleves3, GC, AID, DEMIS }) => {
  const u = { sprof: { role: 'prof', email: 'strat3@prepalog.local', nom: 'Seigneur', prenom: 'Prof', groupes: [GC] } };
  const demiDe = {};
  Object.entries(eleves3).forEach(([d, l]) => l.forEach((m) => { u[`s${m}`] = { role: 'eleve', matricule: m, code: '1234', prenom: `El${m}`, nom: 'Test', groupes: [GC] }; demiDe[`s${m}`] = d; }));
  localStorage.setItem('prepalog:users', JSON.stringify(u));
  localStorage.setItem('prepalog:groupes', JSON.stringify({ [GC]: { nom: '2 GATL', annee: '2026', niveau: '2de', profs: ['sprof'], code: 'STRC', ouverts: { [AID]: true }, equipes: {}, demis: DEMIS, demiDe } }));
}, { eleves3, GC, AID, DEMIS });
await init3.close();

const prof3 = await ctx3.newPage();
prof3.setDefaultTimeout(6000);
veille(prof3, 'prof demi');
await prof3.goto(BASE);
await prof3.waitForSelector('#btnProf, #btnDeco', { timeout: 8000 });
if (await prof3.$('#btnDeco')) await prof3.click('#btnDeco');
await prof3.waitForSelector('#btnProf');
await prof3.fill('#mail', 'strat3@prepalog.local');
await prof3.click('#btnProf');
await prof3.waitForSelector('#btnProfEspace');
await ouvrir2(prof3);

const etat3 = (p, d) => p.evaluate((k) => { const t = JSON.parse(localStorage.getItem(k) || '{}'); return t.etat ? JSON.parse(t.etat.json) : null; }, `prepalog:jeux/${GC}/${AID}~${d}/seigneur`);
const etatClasse = (p) => etat2(p, GC);
await v('stratelog demi-groupes : le Seigneur prépare 2GATL1 puis 2GATL2, chaque partie ne compte que ses 3 élèves', async () => {
  await prof3.waitForSelector('[data-demi-partie]');
  for (const d of ['dg1', 'dg2']) {
    await prof3.selectOption('[data-demi-partie]', d);
    await prof3.waitForSelector('#hasard');
    const t = await prof3.textContent('.strat main');
    if (!/3 élèves dans le groupe/.test(t)) throw new Error(`${d} : ${t.slice(0, 160)}`);
    await prof3.click('#hasard');
    await prof3.waitForSelector('#pretes:not([disabled])');
    await prof3.click('#pretes');
    await prof3.waitForSelector('text=Avant d’ouvrir le tour');
  }
  for (const d of ['dg1', 'dg2']) {
    const E = await etat3(prof3, d);
    const noms = Object.keys(E.membres).sort().join();
    const attendu = eleves3[d].map((m) => `s${m}`).sort().join();
    if (noms !== attendu) throw new Error(`${d} : membres ${noms}, attendus ${attendu}`);
  }
  if (await etatClasse(prof3)) throw new Error('une partie « classe entière » a été créée à tort');
  sans2();
});

await v('stratelog demi-groupes : un élève de 2GATL2 joue dans la partie de 2GATL2 (son blason arrive dans cette partie seulement)', async () => {
  const p = await ctx3.newPage();
  p.setDefaultTimeout(6000);
  veille(p, 'sc4');
  await p.goto(BASE);
  await p.waitForSelector('#mat, #btnDeco', { timeout: 8000 });
  if (await p.$('#btnDeco')) await p.click('#btnDeco');
  await p.waitForSelector('#mat');
  await p.fill('#mat', 'sc4'); await p.fill('#code', '1234');
  await p.click('#btnEleve');
  await p.waitForSelector('text=Bonjour');
  await ouvrir2(p);
  await p.waitForSelector('text=Votre ville');
  await p.click('[data-fig="7"]'); await p.click('[data-teinte="azur"]'); await p.click('#validerville');
  await prof3.selectOption('[data-demi-partie]', 'dg2');
  await prof3.waitForFunction(() => !document.querySelector('.strat main').textContent.includes('il manque') || true);
  await prof3.waitForTimeout(800);
  const E2 = await etat3(prof3, 'dg2'); const E1 = await etat3(prof3, 'dg1');
  const mat2 = E2.villes.some((x) => x.blason && x.blason.fig === 7);
  const mat1 = E1.villes.some((x) => x.blason && x.blason.fig === 7);
  if (!mat2 || mat1) throw new Error(`blason 7 : dans 2GATL2 ${mat2}, dans 2GATL1 ${mat1}`);
  sans2();
});

await ctx3.close();
}
