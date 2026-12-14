// Programme SVT Terminale S2 — Sénégal + contenu "Studio" enrichi
// Source : asprofsvt.com / groupe-excellence.sn / Terminales Examen

export interface SvtHotspot {
  id: string;
  x_pct: number;
  y_pct: number;
  label: string;
  description?: string;
}

export interface SvtMedia {
  id: string;
  url: string;
  caption: string;
}

export interface SvtSection {
  id: string;
  title: string;
  summary: string;
  stage_url?: string;
  model_glb_url?: string;
  hotspots?: SvtHotspot[];
  meta?: Record<string, string>;
  notes?: string;
  fun_fact?: string;
  microscopy?: SvtMedia[];
  compare?: { left: string; right: string };
}


export interface SvtLesson {
  id: string;
  emoji: string;
  title: string;
  subtitle?: string;
  sections: SvtSection[];
}

export interface SvtChapter {
  id: string;
  emoji: string;
  part: string;
  title: string;
  lessons: SvtLesson[];
}

const s = (
  id: string,
  title: string,
  summary: string,
  rich?: Partial<SvtSection>,
): SvtSection => ({ id, title, summary, ...rich });

// Lesson 1 — "Le neurone" enrichi à l'identique du studio
const neuronStage =
  "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bc/Neuron.svg/1280px-Neuron.svg.png";

const neuroneRich: SvtSection[] = [
  s("def", "Définition", "Cellule excitable spécialisée dans la transmission des signaux électrochimiques.", {
    stage_url: neuronStage,
    hotspots: [
      { id: "n1", x_pct: 18, y_pct: 48, label: "Dendrites", description: "Reçoivent les signaux entrants." },
      { id: "n2", x_pct: 32, y_pct: 50, label: "Corps cellulaire", description: "Contient le noyau et intègre les signaux." },
      { id: "n3", x_pct: 60, y_pct: 50, label: "Axone", description: "Conduit le potentiel d'action." },
      { id: "n4", x_pct: 88, y_pct: 52, label: "Terminaisons", description: "Libèrent les neurotransmetteurs." },
    ],
    meta: {
      Type: "Cellule excitable",
      Longueur: "1 µm à 1 m",
      Vitesse: "0.5 – 120 m/s",
      Durée: "Toute la vie",
      Régénération: "Limitée",
    },
    notes: "Le neurone reçoit les informations par ses dendrites, les intègre dans le corps cellulaire et transmet le message le long de l'axone.",
    fun_fact: "Le cerveau humain contient environ 86 milliards de neurones interconnectés.",
    microscopy: [
      { id: "m1", url: "https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=300", caption: "Coloration argentique" },
      { id: "m2", url: "https://images.unsplash.com/photo-1576086213369-97a306d36557?w=300", caption: "Coupe transversale" },
      { id: "m3", url: "https://images.unsplash.com/photo-1530210124550-912dc1381cb8?w=300", caption: "Histologie" },
      { id: "m4", url: "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=300", caption: "Au MET" },
    ],
    compare: { left: "Neurone", right: "Cellule gliale" },
  }),
  s("pa", "Potentiel d'action", "Onde de dépolarisation qui se propage le long de l'axone.", {
    stage_url: neuronStage,
    meta: {
      "Seuil": "-55 mV",
      "Pic": "+30 mV",
      "Repos": "-70 mV",
      "Durée": "~2 ms",
    },
    notes: "Le potentiel d'action obéit à la loi du tout ou rien : il atteint toujours la même amplitude.",
    fun_fact: "Un seul neurone peut générer plus de 1000 potentiels d'action par seconde.",
  }),
  s("vitesse", "Vitesse de conduction", "Conduction saltatoire vs continue.", {
    meta: { "Myélinisée": "70 – 120 m/s", "Amyélinique": "0.5 – 2 m/s" },
    notes: "La gaine de myéline accélère drastiquement la transmission grâce aux nœuds de Ranvier.",
  }),
];

export const SVT_TS2_PROGRAM: SvtChapter[] = [
  {
    id: "syst-nerveux",
    emoji: "🧠",
    part: "1. Relation organisme / milieu",
    title: "Système nerveux & muscles",
    lessons: [
      {
        id: "organisation-sn",
        emoji: "🧠",
        title: "Organisation du système nerveux",
        subtitle: "Explorer le contrôle nerveux du vivant",
        sections: [
          s("def", "Définitions", "SNC (cerveau + moelle), SNP, voies afférentes/efférentes."),
          s("cerveau", "Cerveau & moelle", "Substance grise vs blanche, méninges, LCR."),
          s("schema", "Schéma fonctionnel", "Trajet d'un signal du récepteur à l'effecteur."),
        ],
      },
      {
        id: "tissu-nerveux",
        emoji: "⚡",
        title: "Tissu nerveux & influx",
        subtitle: "La cellule nerveuse au microscope",
        sections: neuroneRich,
      },
      {
        id: "synapses",
        emoji: "🔗",
        title: "Synapses & message nerveux",
        sections: [
          s("struct", "Structure d'une synapse", "Bouton, fente synaptique, récepteurs."),
          s("neurotrans", "Neurotransmetteurs", "Acétylcholine, GABA, dopamine."),
          s("integ", "Intégration", "Sommation spatiale et temporelle."),
        ],
      },
      {
        id: "reflexes",
        emoji: "🦵",
        title: "Réflexes & mouvements",
        sections: [
          s("arc", "Arc réflexe", "Récepteur → afférente → centre → efférente → effecteur."),
          s("vol", "Volontaire vs involontaire", "Voies pyramidales / extrapyramidales."),
        ],
      },
      {
        id: "muscle",
        emoji: "💪",
        title: "Muscle squelettique",
        sections: [
          s("ultra", "Ultrastructure", "Sarcomère, actine, myosine."),
          s("contract", "Contraction", "Théorie des filaments glissants, ATP."),
        ],
      },
    ],
  },
  {
    id: "cardio",
    emoji: "❤️",
    part: "2. Activité cardiaque",
    title: "Cœur & pression artérielle",
    lessons: [
      {
        id: "automatisme", emoji: "💓", title: "Automatisme cardiaque",
        sections: [
          s("nsa", "Nœud sinusal", "Pacemaker naturel du cœur."),
          s("voies", "Voies de conduction", "Faisceau de His, réseau de Purkinje."),
        ],
      },
      { id: "ecg", emoji: "📈", title: "Activité électrique (ECG)", sections: [s("ondes", "Ondes P, QRS, T", "Lecture de base d'un ECG normal.")] },
      { id: "pa", emoji: "🩺", title: "Régulation de la pression artérielle", sections: [
        s("baro", "Barorécepteurs", "Boucle de régulation nerveuse."),
        s("renine", "Système rénine-angiotensine", "Contrôle hormonal."),
      ]},
      { id: "mcv", emoji: "⚠️", title: "Maladies cardiovasculaires", sections: [s("hta", "HTA & athérosclérose", "Facteurs de risque, prévention.")] },
    ],
  },
  {
    id: "homeostasie",
    emoji: "⚖️",
    part: "3. Intégrité de l'organisme",
    title: "Homéostasie & immunité",
    lessons: [
      { id: "milieu-int", emoji: "💧", title: "Milieu intérieur", sections: [
        s("comp", "Compartiments liquidiens", "Plasma, lymphe, liquide interstitiel."),
        s("equi", "Équilibres", "Hydrique, ionique, acido-basique."),
      ]},
      { id: "glycemie", emoji: "🍬", title: "Régulation de la glycémie", sections: [
        s("insul", "Insuline & glucagon", "Couple hormonal antagoniste."),
        s("diabete", "Diabète", "Type 1, type 2, complications."),
      ]},
      { id: "immunite", emoji: "🛡️", title: "Système immunitaire", sections: [
        s("inn", "Immunité innée", "Barrières, phagocytose, inflammation."),
        s("adapt", "Immunité adaptative", "LB, LT, anticorps, mémoire."),
        s("vih", "VIH / SIDA", "Cycle viral, traitement, prévention."),
      ]},
    ],
  },
  {
    id: "reproduction",
    emoji: "🧬",
    part: "4. Reproduction",
    title: "Reproduction animale & végétale",
    lessons: [
      { id: "mammif", emoji: "👶", title: "Reproduction chez les mammifères", sections: [
        s("gamet", "Gamétogenèse", "Spermatogenèse & ovogenèse."),
        s("cycle", "Cycle ovarien", "Phase folliculaire, ovulation, lutéale."),
        s("fec", "Fécondation & grossesse", "Nidation, placenta, accouchement."),
      ]},
      { id: "spermaphytes", emoji: "🌸", title: "Reproduction des spermaphytes", sections: [
        s("fleur", "Organes reproducteurs", "Étamine, pistil, ovule."),
        s("polli", "Pollinisation & fécondation", "Du pollen à la graine."),
      ]},
    ],
  },
  {
    id: "genetique",
    emoji: "🧪",
    part: "5. Hérédité & génétique",
    title: "Transmission des caractères",
    lessons: [
      { id: "mendel", emoji: "🌱", title: "Lois de Mendel", sections: [
        s("mono", "Monohybridisme", "Loi de pureté des gamètes."),
        s("di", "Dihybridisme", "Ségrégation indépendante."),
      ]},
      { id: "humaine", emoji: "👨‍👩‍👧", title: "Hérédité humaine", sections: [
        s("auto", "Autosomique", "Dominante / récessive."),
        s("sexe", "Liée au sexe", "Daltonisme, hémophilie."),
      ]},
      { id: "maladies", emoji: "🧫", title: "Maladies génétiques", sections: [
        s("ex", "Exemples", "Drépanocytose, mucoviscidose, trisomie 21."),
        s("conseil", "Conseil génétique", "Arbre généalogique, dépistage."),
      ]},
    ],
  },
];

export const getChapter = (id: string) => SVT_TS2_PROGRAM.find((c) => c.id === id);
