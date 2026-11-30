// ENT-2.1 — Cdiscount, séance « Le stock raconte ». Première séance de l'environnement
// Cdiscount (C1.6, suivi des stocks et inventaire, 1L).
//
// Guidage : une commande a été annulée ce matin (rayon vide, site « en stock »). L'élève relève le stock des
// écouteurs, compare chacun des six papiers de la semaine (bon de réception, bons de préparation, bon de retour
// client, constat de casse) à son mouvement dans l'onglet Mouvements, sur une fiche d'enquête à cases, et trouve le
// constat de casse mal saisi. Détail et données : `contenus/cdiscount-mouvements.js`.
//
// Simplifiée le 30/11/2026 (décision de Tristan : la séance n'avait pas fonctionné en classe) : six papiers au
// lieu de douze, fiche à cases au lieu d'une réponse de sept lignes, trois étapes. Recadrage précédent : brief
// `docs/briefs/ENT-2.1-recadrage.md` (03/10/2026).
//
// Trame élève et corrigé : `outils/trame-cdiscount-mouvements.py` (réécrite le 30/11/2026 pour la fiche).

import { seanceEntreprise } from '../core/types/seance-entreprise.js';
import * as CDISCOUNT from '../contenus/cdiscount.js';
import * as SEANCE from '../contenus/cdiscount-mouvements.js';
const s = seanceEntreprise(CDISCOUNT, SEANCE, {
  id: 'cdiscount-mouvements',
  code: 'ENT-2.1',
  titre: 'Cdiscount — le stock raconte',
  desc: "Une cliente n'a pas reçu ses écouteurs : remonter les mouvements de stock jusqu'à l'erreur.",
  // Compétences et temps pédagogique : voir core/competences.js.
  competences: ['C1.6'],
  temps: 'guidage',
  // Volume déclaré (`claude/prepalog-montee-en-competences.md`) : guidage = peu d'opérations (1 article, 6 papiers).
  volume: SEANCE.VOLUME,
  bareme: 20,           // jalons pondérés, somme des poids = 20 (règle du 10/10/2026)
  // Chaque séance Cdiscount a sa propre base (une journée différente à l'entrepôt) : l'élève
  // peut donc repartir de zéro sans rien perdre d'une autre séance.
  reinitialisable: true,
  trame: 'cdiscount-mouvements',
  pret: true,
  ouverture: 'prof',
}, SEANCE.OPTIONS);   // menu (Stock et Commandes), papiers à gauche de la fiche, fiche d'enquête
export const meta = s.meta;
export const rendre = s.rendre;
