// Programme SVT 4ème — CEM sénégalais (programme officiel)
// Note : réutilise les types de svtProgram.ts pour compatibilité avec LessonStudio.
import type { SvtChapter, SvtSection } from "./svtProgram";
import uterusAsset from "@/assets/uterus-fallopian.glb.asset.json";
import animalCellAsset from "@/assets/animal-cell.glb.asset.json";

const s = (
  id: string,
  title: string,
  summary: string,
  rich?: Partial<SvtSection>,
): SvtSection => ({ id, title, summary, ...rich });

export const SVT_4E_PROGRAM: SvtChapter[] = [
  // ────────────────────────────────────────────────────────────────
  {
    id: "nutrition",
    emoji: "🍎",
    part: "1. Fonctions de nutrition",
    title: "Nutrition & digestion",
    lessons: [
      {
        id: "aliments",
        emoji: "🥗",
        title: "Les aliments",
        subtitle: "Composition et rôles",
        sections: [
          s("groupes", "Groupes d'aliments", "Glucides, lipides, protides, vitamines, sels minéraux, eau.", {
            meta: {
              "Glucides": "Sucres — énergie rapide",
              "Lipides": "Graisses — réserve énergétique",
              "Protides": "Bâtisseurs — croissance",
              "Vitamines": "Régulateurs — protection",
            },
            notes: "Une alimentation équilibrée combine chaque jour ces sept familles pour couvrir tous les besoins de l'organisme.",
            fun_fact: "Le mil, le riz et le sorgho fournissent l'essentiel des glucides dans l'alimentation sénégalaise.",
          }),
          s("carences", "Carences alimentaires", "Kwashiorkor, marasme, anémie, avitaminoses.", {
            notes: "Une alimentation déséquilibrée entraîne des maladies nutritionnelles fréquentes en Afrique de l'Ouest.",
          }),
        ],
      },
      {
        id: "digestion",
        emoji: "🫄",
        title: "L'appareil digestif",
        subtitle: "Trajet et transformation des aliments",
        sections: [
          s("organes", "Organes du tube digestif", "Bouche → œsophage → estomac → intestin grêle → gros intestin → anus.", {
            stage_url: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/33/Digestive_system_diagram_en.svg/800px-Digestive_system_diagram_en.svg.png",
            hotspots: [
              { id: "d1", x_pct: 50, y_pct: 12, label: "Bouche", description: "Mastication + salive." },
              { id: "d2", x_pct: 55, y_pct: 32, label: "Estomac", description: "Brassage + suc gastrique." },
              { id: "d3", x_pct: 45, y_pct: 55, label: "Intestin grêle", description: "Digestion + absorption." },
              { id: "d4", x_pct: 55, y_pct: 72, label: "Gros intestin", description: "Réabsorption d'eau." },
            ],
            meta: { "Longueur": "~9 m", "Durée transit": "24-72 h" },
          }),
          s("sucs", "Sucs digestifs & enzymes", "Salive, suc gastrique, bile, suc pancréatique, suc intestinal.", {
            notes: "Chaque enzyme dégrade une famille d'aliments : amylase (glucides), pepsine (protéines), lipase (lipides).",
          }),
          s("absorption", "Absorption intestinale", "Passage des nutriments dans le sang à travers les villosités.", {
            fun_fact: "Déplié, l'intestin grêle couvrirait la surface d'un terrain de tennis (~250 m²).",
          }),
        ],
      },
    ],
  },

  // ────────────────────────────────────────────────────────────────
  {
    id: "respiration",
    emoji: "🫁",
    part: "1. Fonctions de nutrition",
    title: "Respiration",
    lessons: [
      {
        id: "appareil-resp",
        emoji: "🌬️",
        title: "Appareil respiratoire",
        subtitle: "Voies aériennes et poumons",
        sections: [
          s("voies", "Voies respiratoires", "Fosses nasales, pharynx, larynx, trachée, bronches, alvéoles.", {
            stage_url: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/59/Respiratory_system_complete_en.svg/800px-Respiratory_system_complete_en.svg.png",
            hotspots: [
              { id: "r1", x_pct: 50, y_pct: 15, label: "Fosses nasales" },
              { id: "r2", x_pct: 50, y_pct: 30, label: "Trachée" },
              { id: "r3", x_pct: 35, y_pct: 55, label: "Bronche" },
              { id: "r4", x_pct: 65, y_pct: 60, label: "Poumon droit" },
            ],
          }),
          s("mvts", "Mouvements respiratoires", "Inspiration & expiration : rôle du diaphragme et des muscles intercostaux.", {
            meta: { "Fréquence repos": "12-18/min", "Volume courant": "~500 mL" },
          }),
        ],
      },
      {
        id: "echanges-gaz",
        emoji: "💨",
        title: "Échanges gazeux",
        sections: [
          s("alveole", "Alvéole pulmonaire", "O₂ entre dans le sang, CO₂ en sort.", {
            notes: "La barrière alvéolo-capillaire mesure seulement 0,5 µm : c'est ce qui rend l'échange ultra-rapide.",
          }),
          s("hygiene", "Hygiène respiratoire", "Tabac, pollution, tuberculose, asthme.", {
            fun_fact: "Un fumeur détruit chaque année une partie de ses alvéoles ; contrairement au foie, les poumons ne se régénèrent pas.",
          }),
        ],
      },
    ],
  },

  // ────────────────────────────────────────────────────────────────
  {
    id: "circulation",
    emoji: "❤️",
    part: "1. Fonctions de nutrition",
    title: "Circulation sanguine",
    lessons: [
      {
        id: "coeur",
        emoji: "💓",
        title: "Le cœur",
        subtitle: "Pompe à double circulation",
        sections: [
          s("anat", "Anatomie du cœur", "4 cavités : 2 oreillettes + 2 ventricules, séparées par des valvules.", {
            stage_url: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/Diagram_of_the_human_heart_%28cropped%29.svg/800px-Diagram_of_the_human_heart_%28cropped%29.svg.png",
            hotspots: [
              { id: "c1", x_pct: 30, y_pct: 30, label: "Oreillette droite" },
              { id: "c2", x_pct: 70, y_pct: 30, label: "Oreillette gauche" },
              { id: "c3", x_pct: 30, y_pct: 65, label: "Ventricule droit" },
              { id: "c4", x_pct: 70, y_pct: 65, label: "Ventricule gauche" },
            ],
            meta: { "Rythme repos": "60-80 bpm", "Débit": "~5 L/min" },
          }),
          s("cycle", "Révolution cardiaque", "Systole et diastole : contraction / relâchement.", {
            fun_fact: "En une vie, le cœur bat environ 2,5 milliards de fois sans jamais s'arrêter.",
          }),
        ],
      },
      {
        id: "vaisseaux",
        emoji: "🩸",
        title: "Vaisseaux & sang",
        sections: [
          s("vx", "Artères, veines, capillaires", "Chaque vaisseau a un rôle et une structure adaptés.", {
            meta: {
              "Artères": "Sang oxygéné, haute pression",
              "Veines": "Retour vers le cœur, valvules",
              "Capillaires": "Échanges avec les tissus",
            },
          }),
          s("compo", "Composition du sang", "Plasma, globules rouges, globules blancs, plaquettes.", {}),
          s("groupes-sang", "Groupes sanguins", "Système ABO et Rhésus : compatibilité pour la transfusion.", {
            notes: "Le donneur universel est O-. Le receveur universel est AB+.",
          }),
        ],
      },
    ],
  },

  // ────────────────────────────────────────────────────────────────
  {
    id: "excretion",
    emoji: "💧",
    part: "1. Fonctions de nutrition",
    title: "Excrétion urinaire",
    lessons: [
      {
        id: "reins",
        emoji: "🫘",
        title: "Les reins",
        sections: [
          s("appareil", "Appareil urinaire", "Reins, uretères, vessie, urètre.", {
            stage_url: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Urinary_system.svg/600px-Urinary_system.svg.png",
            meta: { "Nombre néphrons/rein": "~1 million", "Urine/jour": "1-2 L" },
          }),
          s("nephron", "Le néphron", "Unité fonctionnelle : filtration, réabsorption, sécrétion.", {
            fun_fact: "Chaque jour, les reins filtrent l'équivalent de 180 litres de plasma… mais tu n'urines qu'un ou deux litres.",
          }),
          s("urine", "L'urine", "Composition, rôle dans l'homéostasie et la détoxication.", {}),
        ],
      },
    ],
  },

  // ────────────────────────────────────────────────────────────────
  {
    id: "systeme-nerveux",
    emoji: "🧠",
    part: "2. Fonctions de relation",
    title: "Système nerveux & sens",
    lessons: [
      {
        id: "neurone",
        emoji: "⚡",
        title: "Le neurone",
        subtitle: "Cellule de base du système nerveux",
        sections: [
          s("struct", "Structure du neurone", "Dendrites, corps cellulaire, axone, terminaisons.", {
            stage_url: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bc/Neuron.svg/1280px-Neuron.svg.png",
            hotspots: [
              { id: "n1", x_pct: 18, y_pct: 48, label: "Dendrites" },
              { id: "n2", x_pct: 32, y_pct: 50, label: "Corps cellulaire" },
              { id: "n3", x_pct: 60, y_pct: 50, label: "Axone" },
              { id: "n4", x_pct: 88, y_pct: 52, label: "Terminaisons" },
            ],
            notes: "Le neurone reçoit un message par les dendrites et le transmet le long de l'axone.",
            fun_fact: "Le cerveau humain contient environ 86 milliards de neurones.",
          }),
          s("reflexe", "Arc réflexe", "Récepteur → nerf sensitif → moelle → nerf moteur → muscle.", {}),
        ],
      },
      {
        id: "oeil",
        emoji: "👁️",
        title: "L'œil & la vision",
        sections: [
          s("anat-oeil", "Anatomie de l'œil", "Cornée, iris, cristallin, rétine, nerf optique.", {
            stage_url: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/Schematic_diagram_of_the_human_eye_en.svg/800px-Schematic_diagram_of_the_human_eye_en.svg.png",
            meta: { "Photorécepteurs": "Cônes (couleur) + bâtonnets (nuit)" },
          }),
          s("defauts", "Défauts de la vision", "Myopie, hypermétropie, presbytie, daltonisme.", {}),
        ],
      },
      {
        id: "oreille",
        emoji: "👂",
        title: "L'oreille & l'audition",
        sections: [
          s("anat-or", "Anatomie de l'oreille", "Oreille externe, moyenne, interne (cochlée).", {}),
        ],
      },
    ],
  },

  // ────────────────────────────────────────────────────────────────
  {
    id: "cellule",
    emoji: "🔬",
    part: "3. Organisation du vivant",
    title: "La cellule",
    lessons: [
      {
        id: "cell-anim",
        emoji: "🧫",
        title: "La cellule animale",
        subtitle: "Explore le modèle 3D interactif",
        sections: [
          s("obs", "Observation 3D", "Fais tourner la cellule et repère ses organites.", {
            model_glb_url: animalCellAsset.url,
            meta: {
              "Type": "Eucaryote",
              "Taille": "10 – 30 µm",
              "Membrane": "Plasmique (bicouche lipidique)",
              "Noyau": "Contient l'ADN",
            },
            notes: "La cellule animale n'a ni paroi ni chloroplaste, contrairement à la cellule végétale. Elle contient des organites spécialisés qui assurent chaque fonction vitale.",
            fun_fact: "Le corps humain contient environ 37 200 milliards de cellules.",
          }),
          s("organites", "Les organites", "Noyau, mitochondrie, réticulum, Golgi, ribosomes, lysosomes.", {
            meta: {
              "Noyau": "Centre de commande, contient l'ADN",
              "Mitochondrie": "Centrale énergétique (ATP)",
              "Ribosomes": "Fabriquent les protéines",
              "Golgi": "Trie et exporte les protéines",
            },
          }),
        ],
      },
      {
        id: "cell-veg",
        emoji: "🌱",
        title: "La cellule végétale",
        sections: [
          s("compare", "Végétale vs animale", "Paroi de cellulose, chloroplastes, grande vacuole.", {
            compare: { left: "Cellule animale", right: "Cellule végétale" },
            notes: "Les chloroplastes captent la lumière et permettent la photosynthèse : produire du glucose à partir du CO₂ et de l'eau.",
          }),
        ],
      },
    ],
  },

  // ────────────────────────────────────────────────────────────────
  {
    id: "reproduction-humaine",
    emoji: "👶",
    part: "4. Reproduction",
    title: "Reproduction humaine",
    lessons: [
      {
        id: "app-masculin",
        emoji: "♂️",
        title: "Appareil génital masculin",
        sections: [
          s("anat-m", "Anatomie", "Testicules, épididyme, canal déférent, prostate, pénis.", {
            stage_url: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f3/Male_anatomy_en.svg/600px-Male_anatomy_en.svg.png",
            meta: { "Testicules": "Produisent spermatozoïdes + testostérone", "Puberté": "12-14 ans" },
          }),
          s("sperm", "Spermatogenèse", "Production continue de spermatozoïdes dans les tubes séminifères.", {
            fun_fact: "Un homme produit environ 200 millions de spermatozoïdes par jour.",
          }),
        ],
      },
      {
        id: "app-feminin",
        emoji: "♀️",
        title: "Appareil génital féminin",
        subtitle: "Modèle 3D interactif — utérus & trompes",
        sections: [
          s("anat-f-3d", "Utérus & trompes (3D)", "Fais tourner le modèle pour observer utérus, trompes et ovaires.", {
            model_glb_url: uterusAsset.url,
            meta: {
              "Ovaires": "Produisent ovules + hormones",
              "Trompes": "Lieu de la fécondation",
              "Utérus": "Accueille l'embryon",
              "Vagin": "Voie génitale externe",
            },
            notes: "L'appareil génital féminin est conçu pour produire des ovules, permettre la fécondation dans les trompes et accueillir le développement du fœtus dans l'utérus.",
            fun_fact: "La femme naît déjà avec environ 1 à 2 millions d'ovocytes. À la puberté, il n'en reste que 400 000.",
          }),
          s("cycle", "Cycle menstruel", "Phase folliculaire → ovulation (J14) → phase lutéale → règles.", {
            meta: { "Durée moyenne": "28 jours", "Ovulation": "~J14", "Règles": "3-7 jours" },
          }),
        ],
      },
      {
        id: "grossesse",
        emoji: "🤰",
        title: "Fécondation & grossesse",
        sections: [
          s("fec", "Fécondation", "Rencontre spermatozoïde + ovule dans une trompe → zygote.", {}),
          s("nidation", "Nidation & développement", "L'embryon s'implante dans l'utérus, puis devient fœtus.", {
            meta: { "Durée grossesse": "~9 mois (40 SA)", "Placenta": "Échanges mère-fœtus" },
          }),
          s("accouchement", "Accouchement", "Travail, expulsion, délivrance.", {}),
        ],
      },
      {
        id: "ist",
        emoji: "🛡️",
        title: "IST & contraception",
        sections: [
          s("ist", "IST courantes", "VIH/SIDA, hépatite B, syphilis, chlamydia, gonorrhée.", {
            notes: "Le préservatif reste le seul moyen efficace pour prévenir à la fois grossesse et IST.",
          }),
          s("contra", "Méthodes contraceptives", "Préservatif, pilule, DIU, implant.", {}),
        ],
      },
    ],
  },

  // ────────────────────────────────────────────────────────────────
  {
    id: "reproduction-plantes",
    emoji: "🌸",
    part: "4. Reproduction",
    title: "Reproduction des plantes à fleurs",
    lessons: [
      {
        id: "fleur",
        emoji: "🌺",
        title: "Organisation de la fleur",
        sections: [
          s("parts", "Sépales, pétales, étamines, pistil", "Anatomie complète d'une fleur.", {
            stage_url: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/72/Mature_flower_diagram.svg/800px-Mature_flower_diagram.svg.png",
            hotspots: [
              { id: "f1", x_pct: 50, y_pct: 30, label: "Étamine (♂)" },
              { id: "f2", x_pct: 50, y_pct: 55, label: "Pistil (♀)" },
              { id: "f3", x_pct: 25, y_pct: 70, label: "Pétales" },
            ],
          }),
        ],
      },
      {
        id: "pollinisation",
        emoji: "🐝",
        title: "Pollinisation & fécondation",
        sections: [
          s("polli", "Transport du pollen", "Vent, insectes, oiseaux — les pollinisateurs.", {
            fun_fact: "Une seule abeille peut polliniser jusqu'à 5 000 fleurs par jour.",
          }),
          s("fec-veg", "De l'ovule à la graine", "Après fécondation, l'ovule devient graine et l'ovaire devient fruit.", {}),
        ],
      },
    ],
  },
];

export const getChapter4e = (id: string) => SVT_4E_PROGRAM.find((c) => c.id === id);
