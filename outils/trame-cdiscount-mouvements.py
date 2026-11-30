# -*- coding: utf-8 -*-
"""Trame élève Cdiscount — séance ENT-2.1 « Le stock raconte » (guidage, C1.6).

Réécrite le 30/11/2026 par Claude Code avec la séance simplifiée (décision de Tristan : la séance n'avait pas
fonctionné en classe ; « document » trop vague) : six papiers nommés (bon de réception, bons de préparation, bon de
retour client, constat de casse), une fiche d'enquête à l'écran, cinq étapes au lieu de huit, plus de calcul à
l'envers ni de réponse de sept lignes. Fonctions communes : `trame_commun.py`.
Libellés relevés sur la page d'essai (`outils/essai-cdiscount.html`), le 30/11/2026.

Les trois exigences :
  1. autonomie : chaque étape dit où cliquer et ce qu'on doit voir ; les mots du métier sont définis ;
  2. pas à pas : la trame ne cite ni le document en cause, ni le stock, ni les numéros à trouver (seule la
     commande de la cliente, qui est l'énoncé) ; la comparaison papier / mouvement vient à l'étape 4 ;
  3. une analyse réflexive par étape, sur ce que l'élève vient de faire.

Le corrigé va dans `contenus/corriges/ENT-2.1.js` (déjà déclaré dans `activites/cdiscount-mouvements.js`).
Ses réponses sont dans `corriges_cdiscount.py`.
"""
import os
from docx.shared import Cm
import trame_commun as T
import corriges_data, corriges_cdiscount

CODE = 'ENT-2.1'
corriges_data._DICOS[CODE] = [corriges_cdiscount.ENT_2_1]
LOGO = os.path.join(T.RACINE, 'contenus', 'trames', 'logos', 'cdiscount.png')

T.nouveau()
T.entete(LOGO, "ENT-2.1 — Carnet de suivi : le stock raconte", [
    ('Ce document est ta trame de travail :',
     "tu peux le suivre seul, étape par étape. Chaque étape dit où cliquer et ce que tu dois voir à l'écran."),
    ('Ce que ton enseignant voit dans son suivi :',
     "les cases de la fiche d'enquête que tu envoies à ta cheffe d'équipe. Le logiciel ne te dit pas pendant la "
     "séance si tes réponses sont justes. Tes réponses écrites ici servent à réfléchir et à préparer ta fiche."),
    ('Ce qui est vrai, ce qui est construit :',
     "Cdiscount, son entrepôt de Cestas, sa filiale logistique, son logo et ses couleurs sont réels. Le reste est "
     "construit pour l'exercice : la cliente et sa commande, les articles et leurs marques, les fournisseurs, les "
     "numéros des papiers, les quantités et les personnes de l'équipe. Le vrai entrepôt est bien plus grand : tu "
     "n'en vois qu'un rayon de petits articles."),
], [
    ('Découvrir Cdiscount', 'Sur Internet'),
    ('Lire la messagerie : le problème de ce matin', 'Dans Prepalog'),
    ('Relever le stock actuel', 'Dans Prepalog'),
    ('Comparer chaque papier à son mouvement', 'Dans Prepalog'),
    ('Conclure et envoyer la fiche à Nadia Ferrand', 'Dans Prepalog'),
])

# ==================================================================== étape 1
T.etape(1, "Découvrir Cdiscount")
T.p("Cette séance se passe dans l'entrepôt de Cdiscount à Cestas, près de Bordeaux. Avant d'ouvrir le logiciel, "
    "découvre l'entreprise. Fais une recherche sur Internet.")
T.consignes([
    "Cherche « Cdiscount » et ouvre une page qui présente l'entreprise (par exemple Wikipédia).",
    "Cherche ensuite « C-Logistics Cdiscount Cestas » et ouvre un article qui parle de ses entrepôts.",
    "Réponds aux questions ci-dessous avec ce que tu trouves.",
])
T.faits([
    "En quelle année Cdiscount a-t-elle été créée ?",
    "Dans quelle ville a-t-elle été fondée ?",
    "Quel est le nom de sa filiale logistique ?",
    "Quels produits l'entrepôt de Cestas traite-t-il (quel poids) ?",
])
T.qcm([
    ("Cdiscount vend ses produits, mais aussi ceux de vendeurs indépendants sur son site. Comment appelle-t-on ce "
     "fonctionnement ?", ["une place de marché", "une franchise", "un grossiste"], 0),
])
T.encadre('Un mot à connaître :',
          "le Black Friday est une journée de grosses promotions, fin novembre. Pour un site de vente en ligne et "
          "ses entrepôts, c'est le début de la période la plus chargée de l'année, jusqu'à Noël.")
T.reflechir([
    "D'après ce que tu as trouvé, pourquoi une erreur de stock coûte-t-elle plus cher à Cdiscount en novembre "
    "qu'en mars ?",
])

# ==================================================================== étape 2
T.etape(2, "Lire la messagerie : le problème de ce matin")
T.p("Connecte-toi à Prepalog, ouvre la rubrique Simulog, puis l'activité « Cdiscount — le stock raconte ». Le "
    "logiciel s'ouvre aux couleurs de Cdiscount, avec un menu à gauche.")
T.consignes([
    "Dans le menu de gauche, clique sur « Messagerie ».",
    "Ouvre le message de Nadia Ferrand sur les écouteurs. Lis-le en entier, jusqu'à la signature.",
])
T.tableau(['Information', 'Ce que tu relèves'], 0, [Cm(8.6), Cm(8.4)], hauteur=Cm(1.0),
          remplis=[["Qui t'écrit, et quel est son poste ?", ''],
                   ["Quelle commande a été annulée ce matin (numéro) ?", ''],
                   ["Référence de l'article commandé", ''],
                   ["Ce que le préparateur a trouvé à l'emplacement", ''],
                   ["Combien de papiers ont fait bouger le stock des écouteurs ?", '']])
T.encadre_liste('Les quatre sortes de papiers :', [
    "le bon de réception (REC-…) : des articles arrivent du fournisseur, ils ENTRENT dans le stock ;",
    "le bon de préparation (BP-…) : des articles partent chez un client, ils SORTENT du stock ;",
    "le bon de retour client (RET-…) : un client renvoie un article, il ENTRE dans le stock ;",
    "le constat de casse (DEM-…) : des articles abîmés sont jetés, ils SORTENT du stock.",
])
T.reflechir([
    "Le système dit qu'il reste des écouteurs, le rayon est vide. D'après toi, avant de chercher, qu'est-ce qui "
    "a pu se passer ?",
])

# ==================================================================== étape 3
T.etape(3, "Relever le stock actuel")
T.consignes([
    "Dans le menu, clique sur « Stock ». L'écran dit « Accès verrouillé » : demande le code à ton enseignant, "
    "tape-le dans « Code d'accès », puis clique sur « Déverrouiller ».",
    "Dans l'onglet « Niveaux de stock », trouve la ligne des écouteurs ECO-BT-01 et lis la colonne « Stock ».",
    "Dans le menu, clique sur « Fiche d'enquête » et écris ce nombre dans la case « Le stock actuel ».",
])
T.faits(["Stock actuel des écouteurs ECO-BT-01 (le chiffre du système)"])
T.encadre_liste('Deux mots de métier :', [
    "le stock du système : le chiffre de l'ordinateur. C'est lui que le site affiche aux clients ;",
    "un inventaire : compter à la main ce qu'il y a vraiment dans les rayons.",
])

# ==================================================================== étape 4
T.etape(4, "Comparer chaque papier à son mouvement")
T.p("Chaque papier a fait bouger le stock. Le papier dit ce qui s'est passé dans l'entrepôt ; le mouvement dit ce "
    "qui a été saisi dans le système. Les deux doivent dire la même quantité.")
T.consignes([
    "Dans « Fiche d'enquête », les papiers sont à gauche, un onglet par papier. Clique sur un onglet et lis la "
    "quantité écrite sur le papier.",
    "Dans « Stock », onglet « Mouvements », cherche la ligne qui a le même numéro dans la colonne « Origine ». "
    "Lis sa quantité dans la colonne « Qté » (« −2 » veut dire : 2 sont sortis).",
    "Écris les deux quantités dans le tableau ci-dessous, puis dans la fiche d'enquête. Fais-le pour chaque papier.",
])
T.tableau(['Papier (nom et numéro)', 'Sur le papier', 'Dans le stock (Mouvements)', 'Pareil ?'], 7,
          [Cm(6.6), Cm(3.4), Cm(4.4), Cm(2.6)], hauteur=Cm(0.85))
T.encadre('Ce que tu dois voir :',
          "presque toutes les lignes sont « pareil ». Si plusieurs lignes diffèrent, relis le numéro dans la colonne "
          "« Origine » : tu as peut-être lu la ligne d'à côté.")
T.reflechir([
    "Parmi ces papiers, lesquels ne sont ni un achat ni une vente ? Pourquoi le stock a-t-il bougé quand même ?",
])

# ==================================================================== étape 5
T.etape(5, "Conclure et envoyer la fiche à Nadia Ferrand")
T.consignes([
    "Dans « Ta conclusion », choisis le papier qui ne dit pas la même chose que le stock.",
    "Écris l'écart : la différence entre la quantité du papier et celle du stock.",
    "Vérifie que toutes les cases sont remplies, puis clique sur « Envoyer la fiche à Nadia Ferrand » et confirme.",
])
T.faits([
    "Le papier qui ne dit pas la même chose que le stock",
    "L'écart (en nombre d'écouteurs)",
])
T.encadre('Ce que tu dois voir :',
          "la fiche affiche « Fiche envoyée » et ne se modifie plus. Un message de Nadia arrive dans « Réception ». "
          "Il ne dit pas si tes réponses sont justes : c'est ton enseignant qui le voit.")
T.reflechir([
    "Si le système avait enregistré la quantité écrite sur ce papier, qu'est-ce que ça aurait changé pour la "
    "cliente ?",
    "Si tu étais à la place de Nadia, que ferais-tu maintenant pour que le système dise de nouveau la vérité ?",
])

NOTIONS = [["Cdiscount vend ses produits", "Place de marché (commerce en ligne)",
            "Une place de marché est un site où des vendeurs indépendants vendent leurs produits à côté de ceux du "
            "site. Cdiscount a ouvert la sienne en 2010 (« C le marché »)."]]
# Feuille à détacher (cours + activité à la maison), décision de Tristan du 04/10/2026 :
# contenu dans `feuilles_detachables.py`.
T.feuille_detachable('ENT-2.1')

T.finir(CODE, 'Cdiscount — le stock raconte', 'ENT-2.1-cdiscount-mouvements-trame-eleve', NOTIONS,
        os.path.basename(__file__), fichier=CODE)
