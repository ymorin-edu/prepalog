// Cdiscount — ENT-2.1 « Le stock raconte ». Guidage, C1.6.
//
// Première séance de l'environnement Cdiscount. L'élève ne touche pas au stock : il le LIT.
// Ce matin, la commande CMD-731602 d'une cliente a été annulée : le site affichait les écouteurs
// en stock, le préparateur a trouvé l'emplacement vide. Le système dit encore qu'il en reste un.
//
// SIMPLIFIÉE LE 30/11/2026 (décision de Tristan : la séance « n'a pas fonctionné avec les élèves » ; ils se
// perdaient dans les dernières étapes et le mot « document » était trop vague). Ce qui a changé :
//   - un seul article bouge (les écouteurs) : plus rien à trier ;
//   - six papiers au lieu de douze, chacun appelé par son vrai nom (bon de réception, bon de préparation,
//     bon de retour client, constat de casse) et montré tel quel à gauche de la fiche ;
//   - plus de réponse de sept lignes à taper : une FICHE D'ENQUÊTE à cases (`core/types/fiche.js`). Pour chaque
//     papier, « quantité écrite sur le papier » et « quantité entrée ou sortie du stock » (onglet Mouvements) :
//     la ligne du constat de casse dit 2 et 1, l'erreur se voit sans qu'on la cherche ;
//   - plus de calcul à l'envers, plus d'envoi en deux temps (le retour et la casse sont là dès l'ouverture) ;
//   - la commande annulée reste pour l'histoire de la cliente, ce n'est plus un piège ;
//   - Nadia tutoie (règle du site ; ENT-2.2 à 2.6 non touchées).
// La version d'avant (12 documents, 7 lignes à Nadia, six jalons) est dans l'historique git (avant le 30/11/2026).
//
// Ce que la séance installe, et que les suivantes supposent :
//   - un mouvement de stock a toujours un PAPIER d'origine, dont le numéro est dans la colonne « Origine » ;
//   - toutes les sorties ne sont pas des ventes (casse), toutes les entrées ne sont pas des achats (retour) ;
//   - un papier et son mouvement peuvent ne pas dire la même chose : c'est là que le stock du système décroche
//     du stock réel (et que le site vend ce qu'on n'a plus).
//
// Deux stocks se suivent : le stock SYSTÈME (les mouvements) et le stock RÉEL (le même, où la casse compte pour
// `CASSE.constatee`). Le « Stock trouvé » des bons de préparation est lu sur le stock réel.
//
// Niveau de l'élève (`db.aisance`, figé par le moteur à la première ouverture, jamais montré) : un confirmé a un
// bon de préparation de plus (BP-731515, 3 écouteurs) et une réception plus grosse (9 au lieu de 6) : stock
// actuel, casse et écart ne changent pas.
//
// Base d'AVANT le 30/11/2026 (volet `mouvements-1` déjà semé) : à sa prochaine ouverture, elle repart de zéro sur
// la nouvelle version (voir `VOLET.semer`) ; sa note rangée ne bouge pas tant que l'élève ne rouvre pas la séance.
//
// Tout est CONSTRUIT (voir l'en-tête de `contenus/cdiscount.js`) : la cliente, sa commande, sa réclamation, les
// quantités, l'équipe, les papiers (reconstitués, mention en pied).

import { CUSTOMERS, EQUIPE, SUP_BY_ID, mailBienvenue, sousCatalogue } from './cdiscount.js';
import { ligne, nombres } from '../core/declencheurs.js';
import { ponderer } from './ponderation.js';

// Lues aussi par ENT-2.4 (`cdiscount-regularise.js`), qui les importe d'ici.
export { ligne, nombres };

/* ------------------------------------------------------------------ périmètre */

// Les cinq références de l'allée : celles de la zone A que l'élève retrouvera en ENT-2.3. Seuls les écouteurs bougent.
export const MODELES = ['CAB-USBC-1M', 'CHG-20W', 'ECO-BT-01', 'BAT-10K', 'COQ-UNI-01'];
export const CATALOGUE = sousCatalogue(MODELES);

const [CAB, CHG, ECO, BAT, COQ] = MODELES;

// L'article sur lequel porte l'enquête.
export const CIBLE = ECO;

// Le stock compté au dernier inventaire, il y a sept jours.
export const INVENTAIRE = { [CAB]: 30, [CHG]: 30, [ECO]: 2, [BAT]: 10, [COQ]: 40 };
export const JOURS_DEPUIS_INVENTAIRE = 7;

export const VOLUME = { references: 1, documents: 6, mouvements: 6 };

/* ------------------------------------------------------------------ la semaine */

// `j` = jours avant aujourd'hui, `h` = heure. `qtyConfirme` : la quantité pour un élève confirmé.
const RECEPTION = { no: 'REC-26-0415', supId: 'F02', j: 5, h: 10, bl: 'BL-SN-40517', lot: 'LOT-SN-2639',
  transporteur: 'Geodis, tournée 7', qty: 6, qtyConfirme: 9 };

const COMMANDES = [
  { no: 'CMD-731402', client: 'C0003', ship: 'COL', j: 6, h: 15.5, qty: 2 },
  { no: 'CMD-731530', client: 'C0005', ship: 'CHR', j: 3, h: 14, qty: 3 },
  { no: 'CMD-731578', client: 'C0007', ship: 'COL', j: 1, h: 9.6, qty: 2 },
];
// Confirmé : un bon de préparation de plus, compensé par une réception plus grosse (+3).
const COMMANDE_CONFIRME = { no: 'CMD-731515', client: 'C0017', ship: 'REL', j: 4, h: 13.5, qty: 3 };

// La commande de la cliente, ce matin : emplacement vide à la préparation → annulée. AUCUN mouvement de stock.
export const ANNULEE = { no: 'CMD-731602', client: 'C0019', ship: 'COL', j: 0, h: 7.4, lignes: [[ECO, 1]],
  motif: 'Rupture : emplacement A-02-1 vide à la préparation' };
export const RECLAMATION = "J'ai commandé des écouteurs affichés en stock sur le site, et ce matin on m'annonce que ma commande est annulée. C'était pour un cadeau. Ce n'est pas sérieux.";

// Le retour (juste) et la casse : le constat dit 2 boîtiers écrasés (`constatee`), le terminal n'en a sorti qu'un (`qty`).
export const RETOUR = { no: 'RET-26-0091', commande: 'CMD-731402', sku: ECO, qty: 1, j: 4, h: 16.75 };
export const CASSE = { no: 'DEM-26-0027', sku: ECO, qty: 1, constatee: 2, j: 3, h: 9.5 };

// Lus aussi par ENT-2.3 (`cdiscount-inventaire.js`).
export const TYPES = {
  reception: 'Entrée : réception',
  preparation: 'Sortie : préparation',
  retour: 'Entrée : retour client',
  casse: 'Sortie : casse',
};

/* ------------------------------------------------------------------ outils */

const JOUR = 3600e3 * 24;
const minuit = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const quand = (now, j, h) => minuit(now) - j * JOUR + Math.round(h * 3600e3);
const bp = (cmd) => 'BP-' + cmd.replace('CMD-', '');
const fdate = (t) => new Date(t).toLocaleDateString('fr-FR');
const fheure = (t) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const ech = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const confirme = (db) => !!db && db.aisance === 'confirme';
const CLIENTS = Object.fromEntries(CUSTOMERS.map((c) => [c.id, c]));
const cliente = () => `Mme ${CLIENTS[ANNULEE.client].nom}`;

export function dateInventaire(now = Date.now()) {
  return quand(now, JOURS_DEPUIS_INVENTAIRE, 7);
}

/* ------------------------------------------------------------------ les papiers */

// Les papiers de l'élève, dans l'ordre du temps. `id` : celui du document à gauche de la fiche ; `cle` : le préfixe
// des cases de sa ligne dans la fiche (`p_<cle>` sur le papier, `m_<cle>` dans le stock) ; `genre` : le jalon qui le juge.
export function papiers(db) {
  const cf = confirme(db);
  const liste = [
    ...COMMANDES.map((c) => ({ genre: 'preparations', no: bp(c.no), commande: c.no, nom: `Bon de préparation ${bp(c.no)}`, qty: c.qty, j: c.j, h: c.h, c })),
    ...(cf ? [{ genre: 'preparations', no: bp(COMMANDE_CONFIRME.no), commande: COMMANDE_CONFIRME.no, nom: `Bon de préparation ${bp(COMMANDE_CONFIRME.no)}`,
      qty: COMMANDE_CONFIRME.qty, j: COMMANDE_CONFIRME.j, h: COMMANDE_CONFIRME.h, c: COMMANDE_CONFIRME }] : []),
    { genre: 'reception', no: RECEPTION.no, nom: `Bon de réception ${RECEPTION.no}`, qty: cf ? RECEPTION.qtyConfirme : RECEPTION.qty, j: RECEPTION.j, h: RECEPTION.h },
    { genre: 'retour', no: RETOUR.no, nom: `Bon de retour client ${RETOUR.no}`, qty: RETOUR.qty, j: RETOUR.j, h: RETOUR.h },
    // Sur le papier : la quantité CONSTATÉE (2). Dans le stock : la quantité saisie (1).
    { genre: 'casse', no: CASSE.no, nom: `Constat de casse ${CASSE.no}`, qty: CASSE.constatee, j: CASSE.j, h: CASSE.h },
  ];
  return liste.sort((a, b) => (b.j - a.j) || (a.h - b.h))
    .map((p) => ({ ...p, id: 'papier-' + p.no, cle: p.no.replace(/-/g, '_') }));
}

// La date d'un papier : celle de son mouvement dans la base (posé à l'ouverture), sinon recalculée.
const tsPapier = (db, p) => {
  const m = ((db && db.moves) || []).find((x) => x.ref === p.no);
  return m ? m.ts : quand(Date.now(), p.j, p.h);
};

const art = (s) => { const n = CATALOGUE.VM[s].model.name; return `${s}, ${n.charAt(0).toLowerCase()}${n.slice(1)}`; };
const pied = '<p class="cd21-pied">Document reconstitué pour l’exercice : pas un vrai document Cdiscount.</p>';
const dl = (lignes) => `<dl class="cd21-dl">${lignes.map(([k, v]) => `<dt>${ech(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
const tete = (titre, no) => `<p class="cd21-t">${ech(titre)}</p><p class="cd21-no">N° ${ech(no)}</p>`;

function htmlPapier(p, db) {
  const t = tsPapier(db, p);
  const date = `${fdate(t)} à ${fheure(t)}`;
  const loc = CATALOGUE.VM[ECO].loc;
  if (p.genre === 'reception') {
    const sup = SUP_BY_ID[RECEPTION.supId];
    return `<div class="cd21-doc">${tete('Bon de réception', p.no)}${dl([
      ['Date', date], ['Fournisseur', ech(sup.name)], ['Bon de livraison', ech(RECEPTION.bl)], ['Transporteur', ech(RECEPTION.transporteur)]])}
      <table class="cd21-table"><thead><tr><th>Article</th><th class="cd21-n">Quantité reçue</th></tr></thead>
      <tbody><tr><td>${ech(art(ECO))}</td><td class="cd21-n">${p.qty}</td></tr></tbody></table>
      <p class="cd21-note">Contrôlé et entré en stock par ${ech(EQUIPE.quai.nom)}.</p>${pied}</div>`;
  }
  if (p.genre === 'preparations') {
    const c = CLIENTS[p.c.client];
    return `<div class="cd21-doc">${tete('Bon de préparation', p.no)}${dl([
      ['Date', date], ['Commande', ech(p.commande)], ['Client', ech(`${c.prenom} ${c.nom}, ${c.ville}`)]])}
      <table class="cd21-table"><thead><tr><th>Article</th><th>Emplacement</th><th class="cd21-n">Quantité préparée</th></tr></thead>
      <tbody><tr><td>${ech(art(ECO))}</td><td>${ech(loc)}</td><td class="cd21-n">${p.qty}</td></tr></tbody></table>
      <p class="cd21-note">Préparé par l’équipe préparation.</p>${pied}</div>`;
  }
  if (p.genre === 'retour') {
    const c = CLIENTS[COMMANDES[0].client];
    return `<div class="cd21-doc">${tete('Bon de retour client', p.no)}${dl([
      ['Date', date], ['Commande d’origine', ech(`${RETOUR.commande} (${c.prenom} ${c.nom}, ${c.ville})`)],
      ['Article', ech(art(ECO))], ['Quantité', String(p.qty)], ['Motif du client', '« ne me convient pas »'],
      ['Contrôle', 'emballage d’origine intact, article neuf'], ['Décision', `remis en stock à l’emplacement ${ech(loc)}`]])}
      <p class="cd21-note">Service retours, Cestas.</p>${pied}</div>`;
  }
  return `<div class="cd21-doc">${tete('Constat de casse', p.no)}${dl([
    ['Date', date], ['Article', ech(art(ECO))], ['Quantité', String(p.qty)],
    ['Circonstance', `un carton est tombé du chariot en allée ${ech(loc.slice(0, 4))} ; deux boîtiers d’écouteurs sont écrasés, invendables.`],
    ['Décision', 'sortis du stock et mis au rebut. Saisi sur le terminal.']])}
    <p class="cd21-note">${ech(EQUIPE.quai.nom)}, ${ech(EQUIPE.quai.role)}.</p>${pied}</div>`;
}

// Tous les papiers possibles (standard et confirmé) : la fiche ne montre que ceux de l'élève.
const TOUS = papiers({ aisance: 'confirme' });
export const DOCUMENTS = TOUS.map((p) => ({ id: p.id, titre: p.nom, court: p.nom,
  html: (db) => htmlPapier(papiers(db).find((x) => x.no === p.no) || p, db) }));

export const STYLE_DOCUMENTS = `
.cd21-doc{padding:14px 18px 0}
.cd21-t{margin:0; font-size:1.05rem; font-weight:800; text-transform:uppercase; letter-spacing:.03em}
.cd21-no{margin:2px 0 10px; font-size:.95rem; font-weight:700}
.cd21-dl{display:grid; grid-template-columns:140px 1fr; gap:5px 12px; margin:6px 0 10px; font-size:.9rem}
.cd21-dl dt{color:#555047}
.cd21-dl dd{margin:0}
.cd21-table{border-collapse:collapse; width:100%; font-size:.9rem; margin-top:4px}
.cd21-table th, .cd21-table td{border-bottom:1px solid rgba(26,25,21,.25); padding:5px 6px; text-align:left}
.cd21-table th{color:#555047; font-weight:600}
.cd21-table .cd21-n{text-align:right}
.cd21-note{margin:10px 0 0; font-size:.86rem}
.cd21-pied{margin:14px 0 0; font-size:.78rem; color:#555047}
`;

/* ------------------------------------------------------------------ la fiche d'enquête */

export const ID_FICHE = 'enquete-ecouteurs';
const nombre = (id, lib, manque, o = {}) => ({ type: 'nombre', id, lib, unite: 'écouteurs', entier: true, manque, ...o });

export const FICHE = {
  id: ID_FICHE, libelle: 'Fiche d’enquête', titre: `Fiche d’enquête — écouteurs ${ECO}`,
  sousTitre: 'Les papiers de la semaine sont à gauche. Le stock et ses mouvements sont dans le menu Stock.',
  bouton: 'Ouvrir la fiche d’enquête',
  documents: (db) => papiers(db).map((p) => p.id),
  grille: true,
  blocs: (db) => [
    { type: 'cadre', titre: 'Comment faire', large: true, blocs: [{ type: 'encadre', texte: '\n1. Menu Stock : relève le stock actuel des écouteurs.\n'
      + '2. Pour chaque papier : lis la quantité écrite dessus (à gauche) et note-la dans « Sur le papier ».\n'
      + '3. Menu Stock, onglet Mouvements : cherche la ligne qui a le même numéro dans la colonne « Origine », et note sa quantité (colonne « Qté ») dans « Dans le stock ».\n'
      + '4. Un papier ne dit pas la même chose que le stock : c’est l’erreur.' }] },
    { type: 'cadre', titre: 'Le stock actuel', large: true, blocs: [
      nombre('actuel', `Stock actuel des écouteurs ${ECO} (menu Stock)`, 'le stock actuel', { min: 0 })] },
    ...papiers(db).map((p) => ({ type: 'cadre', titre: p.nom, blocs: [
      nombre(`p_${p.cle}`, 'Sur le papier', `la quantité du papier ${p.no}`, { min: 0 }),
      nombre(`m_${p.cle}`, 'Dans le stock (Mouvements)', `la quantité du mouvement ${p.no}`),
    ] })),
    { type: 'cadre', titre: 'Ta conclusion', large: true, blocs: [
      { type: 'liste', id: 'papier', lib: 'Le papier qui ne dit pas la même chose que le stock', vide: 'Choisir…',
        manque: 'le papier', choix: papiers(db).map((p) => ({ v: p.no, lib: p.nom })) },
      nombre('ecart', 'L’écart entre ce papier et le stock', 'l’écart', { min: 0 }),
    ] },
  ],
  pied: 'Fiche d’enquête — document pédagogique Prepalog',
  envoi: { bouton: 'Envoyer la fiche à Nadia Ferrand', a: 'Nadia Ferrand', suite: 'Nadia va te répondre dans la Messagerie.' },
};

/* ------------------------------------------------------------------ base, accueil, messages */

export const EXERCICE = 'Exercice 1 : lire le stock et ses mouvements';

export const ACCUEIL = {
  titre: 'L’enquête sur les écouteurs, en trois étapes',
  kpis: ['mail', 'stock'],
  etapes: [
    ['Lire le message de Nadia Ferrand', 'Messagerie. Elle te dit ce qui s’est passé ce matin et ce qu’elle attend.'],
    ['Remplir la fiche d’enquête', 'Menu Fiche d’enquête. Les papiers sont à gauche ; le stock et ses mouvements sont dans le menu Stock (code donné par ton enseignant).'],
    ['Envoyer la fiche à Nadia Ferrand', 'Le bouton en bas de la fiche. Une fois envoyée, elle ne se modifie plus.'],
  ],
};

// La base d'un élève qui n'a rien fait : le stock compté au dernier inventaire.
export function baseDeDepart() {
  return { v: 1, created: Date.now(), stock: { ...INVENTAIRE }, moves: [], mails: [], orders: [], seq: 1,
    customers: [], suppliers: [], _depart: [] };
}

function mailMission(prenom, now, db) {
  const inv = fdate(dateInventaire(now));
  const nbPrep = papiers(db).filter((p) => p.genre === 'preparations').length;
  return { folder: 'in', ts: now - 3600e3 * 2, from: `${EQUIPE.cheffe.nom}, ${EQUIPE.cheffe.role}`,
    fromMail: EQUIPE.cheffe.mail, to: prenom, ouvreFiche: ID_FICHE,
    subject: `Écouteurs ${ECO} : commande annulée, mène l'enquête`, kind: 'text',
    text: `Bonjour ${prenom},\n\nCe matin, la commande ${ANNULEE.no} de ${cliente()} a été annulée. Elle avait commandé une paire d'écouteurs sans fil (référence ${ECO}), affichés en stock sur le site. Au moment de préparer, le préparateur a trouvé l'emplacement ${CATALOGUE.VM[ECO].loc} vide.\n\nVoici ce qu'elle nous a écrit : « ${RECLAMATION} »\n\nLe système, lui, dit qu'il en reste. Tant qu'il le dit, le site continue de vendre des écouteurs que nous n'avons pas. Avant le Black Friday, je veux savoir quel papier a été mal saisi.\n\nDepuis l'inventaire du ${inv}, ${nbPrep + 3} papiers ont fait bouger le stock des écouteurs. Je les ai mis dans ta fiche d'enquête :\n- un bon de réception : des écouteurs sont arrivés du fournisseur ;\n- ${nbPrep} bons de préparation : des écouteurs sont partis chez des clients ;\n- un bon de retour client : un client a renvoyé une paire ;\n- un constat de casse : des écouteurs abîmés ont été jetés.\n\nChaque papier a un numéro. Le même numéro est écrit dans la colonne « Origine » de l'onglet Mouvements (menu Stock) : c'est ce que le papier a fait entrer ou sortir du stock.\n\n1. Relève le stock actuel des écouteurs.\n2. Pour chaque papier, note la quantité écrite dessus, puis la quantité de son mouvement.\n3. Un papier ne dit pas la même chose que le stock : dis-moi lequel, et l'écart.\n\nPuis envoie-moi la fiche.\n\nMerci,\n${EQUIPE.cheffe.nom}` };
}

export const VOLET = {
  id: 'mouvements-2',
  semer(prenom, db) {
    // Une base d'avant le 30/11/2026 (12 documents, réponse en 7 lignes) repart de zéro sur la nouvelle version : ses
    // mouvements ne correspondent plus aux papiers de la fiche. Le moteur range ce qui suit dans la base vidée ici.
    if (db && db.volets && db.volets['mouvements-1']) {
      db.stock = { ...INVENTAIRE };
      db.moves = []; db.receptions = []; db.orders = []; db.mails = [];
      delete db.fiches;
      Object.keys(db.volets).filter((k) => k.startsWith('mouvements-1')).forEach((k) => { delete db.volets[k]; });
    }
    const now = Date.now();
    const cf = confirme(db);
    const mouvements = [];
    const orders = [];

    const tRec = quand(now, RECEPTION.j, RECEPTION.h);
    const qRec = cf ? RECEPTION.qtyConfirme : RECEPTION.qty;
    mouvements.push({ sku: ECO, type: TYPES.reception, delta: qRec, ref: RECEPTION.no, lot: RECEPTION.lot, ts: tRec, by: EQUIPE.quai.nom });
    const receptions = [{ no: RECEPTION.no, supId: RECEPTION.supId, ts: tRec, transporteur: RECEPTION.transporteur,
      bl: { no: RECEPTION.bl, date: tRec - JOUR, lot: RECEPTION.lot, lines: [{ sku: ECO, qty: qRec }] },
      colis: [{ no: 1, sku: ECO, qty: qRec, etat: 'ok' }],
      ctrl: { lot: RECEPTION.lot, rows: { [ECO]: { annonce: qRec, compte: qRec, etat: 'ok', decision: 'accepte' } }, validated: true, at: tRec + 3600e3 * 0.5 } }];

    [...COMMANDES, ...(cf ? [COMMANDE_CONFIRME] : [])].forEach((c) => {
      const ts = quand(now, c.j, c.h);
      mouvements.push({ sku: ECO, type: TYPES.preparation, delta: -c.qty, ref: bp(c.no), ts, by: 'Équipe préparation' });
      orders.push({ no: c.no, date: ts - 3600e3 * 5, customerId: c.client, ship: c.ship, lines: [{ sku: ECO, qty: c.qty }],
        prep: { rows: { [ECO]: { seen: '', loc: CATALOGUE.VM[ECO].loc, qty: c.qty, status: 'ok' } }, doc: true, validated: true, complete: true, at: ts, par: 'Équipe préparation' } });
    });

    mouvements.push({ sku: ECO, type: TYPES.retour, delta: RETOUR.qty, ref: RETOUR.no, ts: quand(now, RETOUR.j, RETOUR.h), by: EQUIPE.retours.nom });
    mouvements.push({ sku: ECO, type: TYPES.casse, delta: -CASSE.qty, ref: CASSE.no, ts: quand(now, CASSE.j, CASSE.h), by: EQUIPE.quai.nom });
    mouvements.sort((a, b) => a.ts - b.ts);

    // Le « Stock trouvé » des bons de préparation : le stock RÉEL juste avant la sortie (la casse y compte pour 2).
    const reel = { ...((db && db.stock) || INVENTAIRE) };
    mouvements.forEach((m) => {
      if (m.type === TYPES.preparation) {
        const o = orders.find((x) => bp(x.no) === m.ref);
        if (o) o.prep.rows[m.sku].seen = reel[m.sku] || 0;
      }
      reel[m.sku] = (reel[m.sku] || 0) + (m.ref === CASSE.no ? -CASSE.constatee : m.delta);
    });
    orders.sort((a, b) => a.prep.at - b.prep.at);

    // La commande de la cliente, ce matin : passée la veille au soir, annulée à la préparation (jamais dans le futur).
    const tAnnul = Math.min(quand(now, ANNULEE.j, ANNULEE.h), now - 3600e3 * 0.25);
    orders.push({ no: ANNULEE.no, date: quand(now, 1, 20.6), customerId: ANNULEE.client, ship: ANNULEE.ship,
      lines: ANNULEE.lignes.map(([s, q]) => ({ sku: s, qty: q })),
      prep: { rows: { [ECO]: { seen: Math.max(0, reel[ECO] || 0), loc: CATALOGUE.VM[ECO].loc, qty: 0, status: 'crit' } },
        doc: true, validated: true, complete: false, at: tAnnul - 3600e3 * 0.1, par: 'Équipe préparation' },
      annulee: { motif: ANNULEE.motif, at: tAnnul } });

    const aDejaBienvenue = ((db && db.mails) || []).some((m) => /^Bienvenue à l’entrepôt/.test(m.subject || ''));
    const mails = [
      ...(aDejaBienvenue ? [] : [mailBienvenue(prenom, now - 3600e3 * 26, ['stock', 'commandes'])]),
      mailMission(prenom, now, db),
    ];
    return { receptions, orders, mouvements, mails };
  },
  // Le mot de clôture de Nadia, à l'envoi de la fiche, juste ou faux : NEUTRE, il annonce la séance suivante.
  declencheurs: [{
    id: 'cloture',
    quand: (db) => !!(db && db.fiches && db.fiches[ID_FICHE] && db.fiches[ID_FICHE].envoye),
    semer(prenom, db) {
      if (((db && db.mails) || []).some((m) => m.folder === 'in' && /^Ton enquête sur les écouteurs/.test(m.subject || ''))) return { mails: [] };
      return { mails: [{ folder: 'in', ts: Date.now() + 1000, from: `${EQUIPE.cheffe.nom}, ${EQUIPE.cheffe.role}`,
        fromMail: EQUIPE.cheffe.mail, to: prenom, subject: 'Ton enquête sur les écouteurs', kind: 'text',
        text: `Bonjour ${prenom},\n\nMerci, j'ai ta fiche. Une erreur sur un article, il y en a peut-être d'autres : la prochaine fois, on regarde toute l'allée.\n\n${EQUIPE.cheffe.nom}` }] };
    },
  }],
};

/* ============================ Suivi de l'exercice ============================
 * Sept jalons, lus dans la fiche envoyée (`db.fiches[ID_FICHE]`). Rien n'est jugé avant l'envoi : chaque jalon
 * rend « attente » tant que la fiche n'est pas partie (l'envoi est refusé s'il manque une case : l'inaction ne
 * rapporte rien). Chaque jalon est jugé à part. Les attendus se lisent dans la base de l'élève (stock, mouvements) ;
 * seule la quantité écrite sur les papiers vient d'ici (`papiers()`), puisqu'elle n'existe que sur le papier.
 * La quantité d'un mouvement s'accepte avec ou sans son signe (« −2 » ou « 2 »).
 */

// La fiche envoyée et les saisies, lues comme `ficheEnvoyee` et `lireNombre` (core/types/fiche.js) sans importer ce
// module : il tire `core/ui.js`, et le corrigé (qui lit ce fichier) est aussi chargé hors de l'écran.
function ficheEnvoyee(db, id) {
  const f = db && db.fiches && db.fiches[id];
  return { envoye: !!(f && f.envoye), valeurs: (f && f.valeurs) || {} };
}
export function lireNombre(s) {
  const t = String(s == null ? '' : s).replace(/[\s  ]/g, '').replace(',', '.').replace(/^[−–]/, '-');
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

const mouvementDe = (db, no) => ((db.moves || []).filter((m) => m.sku === CIBLE && m.ref === no)).reduce((n, m) => n + m.delta, 0);
const ECRAN = 'fiche';

// Les attendus de l'élève, lus dans sa base. Exportés pour le corrigé et les tests.
export function attendus(db) {
  const ps = papiers(db).map((p) => ({ ...p, mouvement: mouvementDe(db, p.no) }));
  const enCause = ps.find((p) => Math.abs(p.mouvement) !== p.qty);
  return { actuel: db.stock && db.stock[CIBLE] != null ? db.stock[CIBLE] : 0, papiers: ps,
    papier: enCause ? enCause.no : null, ecart: enCause ? Math.abs(enCause.qty - Math.abs(enCause.mouvement)) : 0 };
}

const juger = (db, test, detail) => {
  if (!(db.moves || []).some((m) => m.sku === CIBLE)) return { status: 'na' };
  const f = ficheEnvoyee(db, ID_FICHE);
  if (!f.envoye) return { status: 'attente' };
  const A = attendus(db);
  const ok = test(f.valeurs, A);
  return { status: ok ? 'ok' : 'ko', detail: detail(f.valeurs, A) };
};
const lu = (v) => (v == null || v === '' ? '(vide)' : String(v));

// Les lignes d'un genre de papier : les deux cases justes (le papier, et le mouvement avec ou sans signe).
const jalonPapiers = (id, titre, genre) => ({ id, titre, ecran: ECRAN,
  verifier: (db) => juger(db,
    (v, A) => A.papiers.filter((p) => p.genre === genre).every((p) =>
      lireNombre(v[`p_${p.cle}`]) === p.qty && Math.abs(lireNombre(v[`m_${p.cle}`])) === Math.abs(p.mouvement)),
    (v, A) => A.papiers.filter((p) => p.genre === genre).map((p) =>
      `${p.nom} : papier ${lu(v[`p_${p.cle}`])} (attendu ${p.qty}) ; stock ${lu(v[`m_${p.cle}`])} (attendu ${p.mouvement})`).join('\n')) });

const JALONS = [
  { id: 'actuel', titre: 'Stock actuel des écouteurs relevé', ecran: ECRAN,
    verifier: (db) => juger(db, (v, A) => lireNombre(v.actuel) === A.actuel, (v, A) => `Lu : ${lu(v.actuel)} — attendu ${A.actuel}.`) },
  jalonPapiers('reception', 'Bon de réception : les deux quantités relevées', 'reception'),
  jalonPapiers('preparations', 'Bons de préparation : les deux quantités relevées', 'preparations'),
  jalonPapiers('retour', 'Bon de retour client : les deux quantités relevées', 'retour'),
  jalonPapiers('casse', 'Constat de casse : les deux quantités relevées', 'casse'),
  { id: 'papier', titre: 'Le papier mal saisi trouvé', ecran: ECRAN,
    verifier: (db) => juger(db, (v, A) => v.papier === A.papier, (v, A) => `Choisi : ${lu(v.papier)} — attendu ${A.papier}.`) },
  { id: 'ecart', titre: 'L’écart entre ce papier et le stock', ecran: ECRAN,
    verifier: (db) => juger(db, (v, A) => lireNombre(v.ecart) === A.ecart,
      (v, A) => `Lu : ${lu(v.ecart)} — attendu ${A.ecart} (constat ${CASSE.constatee}, saisi ${CASSE.qty}).`) },
];

// NOTE PONDÉRÉE SUR 20 (validée par Tristan le 30/11/2026 : stock actuel 2, fiche 8, papier en cause 6, écart 4).
// Le cœur : comparer chaque papier à son mouvement et trouver celui qui a été mal saisi.
export const BAREME = {
  actuel: [2],
  reception: [2, 'Les papiers relevés'],
  preparations: [2, 'Les papiers relevés'],
  retour: [2, 'Les papiers relevés'],
  casse: [2, 'Les papiers relevés'],
  papier: [6],
  ecart: [4],
};
export const ETAPES = ponderer(JALONS, BAREME, 'ENT-2.1');

export const OPTIONS = {
  menu: ['stock', 'commandes'],
  exercice: EXERCICE,
  documents: DOCUMENTS,
  documentsStyle: STYLE_DOCUMENTS,
  fiche: FICHE,
};
