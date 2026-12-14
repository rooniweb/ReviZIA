import animalCell from "@/assets/animal-cell.glb.asset.json";
import uterus from "@/assets/uterus-fallopian.glb.asset.json";
import neuron from "@/assets/neuron.glb.asset.json";
import heart from "@/assets/heart.glb.asset.json";
import whiteBloodCell from "@/assets/white-blood-cell.glb.asset.json";
import redBloodCell from "@/assets/red-blood-cell.glb.asset.json";
import imgHeart from "@/assets/lab-heart.jpg";
import imgCell from "@/assets/lab-cell.jpg";
import imgNeuron from "@/assets/lab-neuron.jpg";
import imgRepro from "@/assets/lab-repro.jpg";


export type LabHotspot = {
  id: string;
  x: number;
  y: number;
  dot: string;
  label: string;
  name: string;
  sub: string;
  desc: string;
  rows: [string, string][];
  /** Optional explicit 3D world position "x y z" for pinpoint accuracy on GLB models.
   *  Capture via Alt+Click on the 3D stage (coordinates logged to console). */
  pos3d?: string;
};

export type LabMicro =
  | { cap: string; c1: string; c2: string; img?: string }
  | { add: true };

export type LabQuiz = {
  q: string;
  choices: string[];
  answer: number; // index
  explain: string;
};

export type LabChapter = {
  id: string;
  emoji: string;
  name: string;
  headSub: string;
  glb?: string;
  img?: string;
  sceneName: string;

  sceneSub: string;
  ai: string;
  note: string;
  notes: string;
  dyk: string;
  wherePin: number;
  micro: LabMicro[];
  compare: [string, string];
  /** Rich side-by-side comparison shown in the CompareDialog. */
  compareDetails?: {
    intro?: string;
    states: Array<{
      label: string;
      emoji?: string;
      img?: string;
      tint?: string;
      bullets: string[];
    }>;
    diffs: Array<[string, string, string]>;
  };

  def: string;
  hotspots: LabHotspot[];
  status: "active" | "soon";
  quiz?: LabQuiz;
};

export const LAB_CHAPTERS: LabChapter[] = [
  {
    id: "coeur",
    emoji: "🫀",
    name: "Le cœur et la circulation",
    headSub: "Plonge au cœur de la pompe du corps humain",
    img: imgHeart,
    glb: heart.url,
    sceneName: "Cœur · coupe frontale",
    sceneSub: "Vue antérieure · le sens de la circulation",
    def: "vgauche",
    wherePin: 30,
    ai: "Concentre-toi sur le <b>ventricule gauche</b> : c'est lui qui envoie le sang dans tout le corps. Clique sur les points dorés pour explorer.",
    note: "Le cœur bat environ 100 000 fois par jour, sans jamais s'arrêter.",
    notes:
      "Le cœur fonctionne comme une <b>double pompe</b> : le côté droit envoie le sang vers les poumons pour l'oxygéner, le côté gauche le propulse ensuite vers tout le corps. Les <b>valvules</b> garantissent un sens unique de circulation.",
    dyk: "En une seule journée, ton cœur pompe assez de sang pour remplir une petite citerne — près de 7 000 litres.",
    micro: [
      { cap: "Globule rouge ×400", c1: "#E59A94", c2: "#C25E5B", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Red_White_Blood_cells.jpg/320px-Red_White_Blood_cells.jpg" },
      { cap: "Muscle cardiaque ×400", c1: "#D98A86", c2: "#A6504F", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/89/Cardiac_muscle_%28400x%29.jpg/320px-Cardiac_muscle_%28400x%29.jpg" },
      { add: true },
      { add: true },
    ],
    compare: ["Cœur · systole", "Cœur · diastole"],
    status: "active",
    quiz: {
      q: "Quelle cavité envoie le sang oxygéné dans tout le corps ?",
      choices: ["Oreillette droite", "Ventricule gauche", "Ventricule droit", "Oreillette gauche"],
      answer: 1,
      explain: "Le ventricule gauche, avec sa paroi la plus épaisse, propulse le sang oxygéné dans l'aorte.",
    },
    hotspots: [
      { id: "aorte", x: 46, y: 16, dot: "#C25E5B", label: "Aorte", name: "L'aorte", sub: "La grande artère du corps", desc: "La plus grosse artère du corps : elle part du ventricule gauche et distribue le sang riche en oxygène à tous les organes.", rows: [["Type", "Artère"], ["Origine", "Ventricule gauche"], ["Diamètre", "≈ 2,5 cm"], ["Sang", "Riche en O₂"]] },
      { id: "veinecave", x: 33, y: 23, dot: "#5E84AE", label: "Veine cave", name: "La veine cave", sub: "Le retour du sang au cœur", desc: "Les veines caves ramènent le sang pauvre en oxygène depuis tout le corps jusqu'à l'oreillette droite.", rows: [["Type", "Veine"], ["Arrivée", "Oreillette droite"], ["Sang", "Pauvre en O₂"], ["Nombre", "2 (sup. & inf.)"]] },
      { id: "odroite", x: 36, y: 43, dot: "#7BA0C6", label: "Oreillette droite", name: "L'oreillette droite", sub: "La salle d'attente du sang", desc: "Elle reçoit le sang pauvre en oxygène venu du corps par les veines caves, puis l'envoie vers le ventricule droit.", rows: [["Type", "Cavité"], ["Reçoit", "Veines caves"], ["Envoie vers", "Ventricule droit"], ["Sang", "Pauvre en O₂"]] },
      { id: "ogauche", x: 61, y: 38, dot: "#C77F7C", label: "Oreillette gauche", name: "L'oreillette gauche", sub: "Le retour des poumons", desc: "Elle reçoit le sang fraîchement oxygéné par les poumons, via les quatre veines pulmonaires.", rows: [["Type", "Cavité"], ["Reçoit", "Veines pulmonaires"], ["Envoie vers", "Ventricule gauche"], ["Sang", "Riche en O₂"]] },
      { id: "mitrale", x: 56, y: 50, dot: "#E5B82E", label: "Valvule mitrale", name: "La valvule mitrale", sub: "La porte anti-retour", desc: "Située entre l'oreillette et le ventricule gauches, elle empêche le sang de refluer à chaque battement du cœur.", rows: [["Type", "Valvule"], ["Position", "Oreillette ↔ ventricule G"], ["Feuillets", "2"], ["Rôle", "Sens unique du sang"]] },
      { id: "vdroit", x: 45, y: 69, dot: "#7BA0C6", label: "Ventricule droit", name: "Le ventricule droit", sub: "La pompe vers les poumons", desc: "Il propulse le sang pauvre en oxygène vers les poumons par l'artère pulmonaire, pour qu'il s'y recharge en O₂.", rows: [["Type", "Cavité"], ["Reçoit", "Oreillette droite"], ["Envoie vers", "Les poumons"], ["Sang", "Pauvre en O₂"]] },
      { id: "vgauche", x: 64, y: 71, dot: "#C25E5B", label: "Ventricule gauche", name: "Le ventricule gauche", sub: "Le muscle le plus puissant", desc: "La cavité la plus musclée du cœur : elle propulse le sang oxygéné dans tout le corps par l'aorte.", rows: [["Fonction", "Pompe principale"], ["Paroi", "La plus épaisse"], ["Envoie vers", "Tout le corps"], ["Volume éjecté", "≈ 70 mL"]] },
    ],
  },
  {
    id: "respiration",
    emoji: "🫁",
    name: "La respiration",
    headSub: "Bientôt disponible",
    sceneName: "", sceneSub: "", ai: "", note: "", notes: "", dyk: "",
    wherePin: 25, micro: [], compare: ["", ""], def: "",
    hotspots: [], status: "soon",
  },
  {
    id: "neurone",
    emoji: "🧠",
    name: "Le système nerveux",
    headSub: "Découvre la cellule qui transmet les messages du corps",
    glb: neuron.url,
    img: imgNeuron,
    sceneName: "Neurone",
    sceneSub: "Vue anatomique · corps cellulaire, axone et dendrites",
    def: "soma",
    wherePin: 14,
    ai: "Commence par le <b>corps cellulaire</b>, puis suis le trajet de l'influx nerveux : <b>dendrites → soma → axone → terminaisons synaptiques</b>. Clique sur chaque partie pour comprendre son rôle.",
    note: "Un seul neurone peut communiquer avec plusieurs milliers d'autres neurones.",
    notes:
      "Le <b>neurone</b> est la cellule spécialisée dans la transmission des informations. Les <b>dendrites</b> reçoivent les messages, le <b>corps cellulaire</b> les traite, puis l'<b>axone</b> conduit l'influx nerveux jusqu'aux <b>terminaisons synaptiques</b>, où le signal est transmis à une autre cellule.",
    dyk: "Mis bout à bout, les axones de tous les neurones d'un cerveau humain représenteraient plusieurs centaines de milliers de kilomètres.",
    micro: [
      { cap: "Neurone GFP ×400", c1: "#8B6BD6", c2: "#5B43B6", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/GFPneuron.png/320px-GFPneuron.png" },
      { cap: "Fibres myélinisées", c1: "#9EC8F2", c2: "#6C95D6", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/Human_neuron_stained_with_H%26E.jpg/320px-Human_neuron_stained_with_H%26E.jpg" },
      { add: true },
      { add: true },
    ],
    compare: ["Neurone au repos", "Transmission de l'influx"],
    status: "active",
    quiz: {
      q: "Quel élément conduit l'influx nerveux depuis le corps cellulaire ?",
      choices: ["Les dendrites", "Le noyau", "L'axone", "La synapse"],
      answer: 2,
      explain: "L'axone est le prolongement unique qui conduit l'influx nerveux vers les terminaisons synaptiques.",
    },
    hotspots: [
      { id: "dendrites", x: 18, y: 24, dot: "#8D6AE6", label: "Dendrites", name: "Les dendrites", sub: "Les antennes du neurone", desc: "Les dendrites reçoivent les messages provenant des autres neurones et les dirigent vers le corps cellulaire.", rows: [["Fonction", "Recevoir les signaux"], ["Direction", "Vers le soma"], ["Nombre", "Très nombreuses"], ["Connexion", "Synapses"]] },
      { id: "soma", x: 33, y: 45, dot: "#7E5AD4", label: "Corps cellulaire", name: "Le corps cellulaire", sub: "Le centre de traitement", desc: "Le corps cellulaire contient le noyau et la majorité des organites. Il intègre les informations reçues avant de transmettre un signal.", rows: [["Contient", "Le noyau"], ["Rôle", "Traiter les informations"], ["Autre nom", "Soma"], ["Organites", "Nombreux"]] },
      { id: "noyau", x: 34, y: 45, dot: "#6C46C8", label: "Noyau", name: "Le noyau", sub: "Le centre de commande", desc: "Le noyau contient l'ADN et contrôle toutes les activités du neurone.", rows: [["Contient", "ADN"], ["Fonction", "Commander la cellule"], ["Position", "Au centre du soma"], ["Protégé par", "Enveloppe nucléaire"]] },
      { id: "axon", x: 61, y: 45, dot: "#74A7E5", label: "Axone", name: "L'axone", sub: "Le câble de transmission", desc: "L'axone conduit rapidement l'influx nerveux depuis le corps cellulaire jusqu'aux terminaisons synaptiques.", rows: [["Fonction", "Conduire l'influx"], ["Sens", "Soma → synapses"], ["Longueur", "Jusqu'à 1 m"], ["Nombre", "Un seul"]] },
      { id: "myeline", x: 79, y: 47, dot: "#A9D5F8", label: "Gaine de myéline", name: "La gaine de myéline", sub: "L'isolant électrique", desc: "Cette gaine entoure l'axone et accélère considérablement la propagation de l'influx nerveux.", rows: [["Fonction", "Accélérer le signal"], ["Entoure", "L'axone"], ["Nature", "Enveloppe lipidique"], ["Présence", "Pas sur tous les neurones"]] },
      { id: "synapse", x: 92, y: 82, dot: "#D88AD7", label: "Terminaisons", name: "Les terminaisons synaptiques", sub: "Le relais vers une autre cellule", desc: "Les terminaisons synaptiques libèrent des neurotransmetteurs qui transmettent le message à un autre neurone, à un muscle ou à une glande.", rows: [["Fonction", "Transmettre le message"], ["Molécules", "Neurotransmetteurs"], ["Connexion", "Synapse"], ["Destination", "Autre cellule"]] },
    ],
  },
  {
    id: "digestion",
    emoji: "🍎",
    name: "La digestion",
    headSub: "Bientôt disponible",
    sceneName: "", sceneSub: "", ai: "", note: "", notes: "", dyk: "",
    wherePin: 50, micro: [], compare: ["", ""], def: "",
    hotspots: [], status: "soon",
  },
  {
    id: "cellule",
    emoji: "🧬",
    name: "La cellule",
    headSub: "Explore l'unité de base du vivant",
    glb: animalCell.url,
    img: imgCell,
    sceneName: "Cellule animale",
    sceneSub: "Coupe · les organites vus de l'intérieur",
    def: "noyau",
    wherePin: 18,
    ai: "Commence par le <b>noyau</b>, le centre de commande, puis suis le trajet des protéines : réticulum → Golgi. Clique sur chaque organite.",
    note: "Ton corps est formé d'environ 37 000 milliards de cellules.",
    notes:
      "La cellule est l'<b>unité de base</b> du vivant. Chaque <b>organite</b> a un rôle précis : le noyau commande, les mitochondries fournissent l'énergie, le réticulum et le Golgi fabriquent et trient les protéines.",
    dyk: "Mises bout à bout, toutes les cellules d'un seul corps humain feraient plusieurs fois le tour de la Terre.",
    micro: [
      { cap: "Cellule animale", c1: "#E0876B", c2: "#C25E5B", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7f/HeLa_cells_stained_with_Hoechst_33258.jpg/320px-HeLa_cells_stained_with_Hoechst_33258.jpg" },
      { cap: "Mitochondrie ME", c1: "#E0A23C", c2: "#C27A1E", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c9/Mitochondrion_186.jpg/320px-Mitochondrion_186.jpg" },
      { add: true },
      { add: true },
    ],
    compare: ["Cellule animale", "Cellule végétale"],
    status: "active",
    quiz: {
      q: "Quel organite produit l'énergie (ATP) de la cellule ?",
      choices: ["Le noyau", "La mitochondrie", "Le Golgi", "La membrane"],
      answer: 1,
      explain: "La mitochondrie transforme les nutriments en énergie chimique sous forme d'ATP.",
    },
    hotspots: [
      { id: "noyau", x: 53, y: 26, dot: "#8E5AC8", label: "Noyau", name: "Le noyau", sub: "Le centre de commande", desc: "Il renferme l'ADN, le plan de fonctionnement de la cellule, et dirige toutes ses activités.", rows: [["Contient", "L'ADN"], ["Rôle", "Diriger la cellule"], ["Enveloppe", "Membrane nucléaire"], ["Élément", "Le nucléole"]] },
      { id: "re", x: 45, y: 43, dot: "#5566CC", label: "Réticulum", name: "Le réticulum endoplasmique", sub: "L'atelier de la cellule", desc: "Un réseau de membranes repliées où sont fabriquées les protéines et les lipides de la cellule.", rows: [["Type", "Réseau de membranes"], ["Forme", "Granuleux (ribosomes)"], ["Rôle", "Fabriquer les protéines"], ["Relié au", "Noyau"]] },
      { id: "golgi", x: 63, y: 50, dot: "#D2698E", label: "Appareil de Golgi", name: "L'appareil de Golgi", sub: "Le centre de tri", desc: "Il trie, modifie et emballe les protéines avant de les expédier dans la cellule ou à l'extérieur.", rows: [["Forme", "Sacs empilés"], ["Rôle", "Trier & emballer"], ["Produit", "Des vésicules"], ["Reçoit du", "Réticulum"]] },
      { id: "mito", x: 57, y: 73, dot: "#E08A3C", label: "Mitochondrie", name: "La mitochondrie", sub: "La centrale d'énergie", desc: "Elle produit l'énergie (ATP) dont la cellule a besoin, à partir des nutriments et de l'oxygène.", rows: [["Rôle", "Produire l'énergie"], ["Énergie", "Sous forme d'ATP"], ["Forme", "Haricot replié"], ["Nombre", "Des centaines"]] },
      { id: "membrane", x: 12, y: 46, dot: "#E0876B", label: "Membrane", name: "La membrane plasmique", sub: "La frontière de la cellule", desc: "Elle entoure la cellule, la protège et contrôle tout ce qui entre et sort.", rows: [["Rôle", "Contrôler les échanges"], ["Nature", "Double couche"], ["Perméabilité", "Sélective"], ["Entoure", "Le cytoplasme"]] },
      { id: "vacuole", x: 37, y: 60, dot: "#6FB3C8", label: "Vacuole", name: "La vacuole", sub: "La réserve de la cellule", desc: "Une poche qui stocke l'eau, les nutriments et les déchets de la cellule.", rows: [["Rôle", "Stocker"], ["Contient", "Eau & réserves"], ["Forme", "Poche"], ["Taille", "Variable"]] },
    ],
  },
  {
    id: "squelette",
    emoji: "🦴",
    name: "Le squelette",
    headSub: "Bientôt disponible",
    sceneName: "", sceneSub: "", ai: "", note: "", notes: "", dyk: "",
    wherePin: 45, micro: [], compare: ["", ""], def: "",
    hotspots: [], status: "soon",
  },
  {
    id: "reproduction",
    emoji: "🌱",
    name: "La reproduction",
    headSub: "Découvre l'appareil reproducteur féminin",
    glb: uterus.url,
    img: imgRepro,
    sceneName: "Appareil génital féminin",
    sceneSub: "Coupe frontale · utérus, trompes & ovaires",
    def: "uterus",
    wherePin: 56,
    ai: "Suis le trajet de l'ovule : <b>ovaire → trompe → utérus</b>. Clique sur chaque organe pour comprendre son rôle dans la reproduction.",
    note: "À la naissance, une fille possède déjà tous ses ovules — environ 1 à 2 millions.",
    notes:
      "L'<b>utérus</b> accueille et nourrit l'embryon pendant la grossesse. Les <b>ovaires</b> libèrent un ovule à chaque cycle, qui chemine par les <b>trompes</b> jusqu'à l'utérus.",
    dyk: "L'utérus peut multiplier son volume par plus de 500 au cours d'une grossesse.",
    micro: [
      { cap: "Ovocyte humain", c1: "#E6A6B8", c2: "#C75C78", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b0/Human_egg_cell.jpg/320px-Human_egg_cell.jpg" },
      { cap: "Endomètre HE", c1: "#E08AA0", c2: "#C2506C", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Proliferative_endometrium_-_high_mag.jpg/320px-Proliferative_endometrium_-_high_mag.jpg" },
      { add: true },
      { add: true },
    ],
    compare: ["Avant l'ovulation", "Après l'ovulation"],
    status: "active",
    quiz: {
      q: "Où a lieu la fécondation habituellement ?",
      choices: ["Dans l'utérus", "Dans le vagin", "Dans la trompe de Fallope", "Dans l'ovaire"],
      answer: 2,
      explain: "La fécondation se produit le plus souvent dans le tiers externe de la trompe de Fallope.",
    },
    hotspots: [
      { id: "uterus", x: 50, y: 25, dot: "#C75C78", label: "Utérus", name: "L'utérus", sub: "Le berceau de la vie", desc: "Un organe musculaire creux où peut se développer un bébé pendant toute la grossesse.", rows: [["Type", "Organe musculaire"], ["Rôle", "Accueillir l'embryon"], ["Paroi", "Le myomètre"], ["Taille", "≈ une poire"]] },
      { id: "endometre", x: 50, y: 46, dot: "#D9577A", label: "Endomètre", name: "L'endomètre", sub: "La paroi qui se renouvelle", desc: "La muqueuse qui tapisse l'intérieur de l'utérus et se renouvelle à chaque cycle.", rows: [["Type", "Muqueuse"], ["Rôle", "Accueillir l'embryon"], ["Cycle", "≈ 28 jours"], ["Renouvellement", "Chaque mois"]] },
      { id: "trompe", x: 25, y: 26, dot: "#E08AA0", label: "Trompe de Fallope", name: "La trompe de Fallope", sub: "Le chemin de l'ovule", desc: "Le conduit qui relie l'ovaire à l'utérus ; c'est là qu'a lieu la fécondation.", rows: [["Type", "Conduit"], ["Relie", "Ovaire ↔ utérus"], ["Lieu de", "La fécondation"], ["Nombre", "2 trompes"]] },
      { id: "ovaire", x: 17, y: 37, dot: "#E6A6B8", label: "Ovaire", name: "L'ovaire", sub: "La réserve d'ovules", desc: "Les deux ovaires produisent et libèrent les ovules, ainsi que des hormones féminines.", rows: [["Rôle", "Produire les ovules"], ["Nombre", "2 ovaires"], ["Libère", "1 ovule / cycle"], ["Hormones", "Œstrogènes"]] },
      { id: "col", x: 50, y: 66, dot: "#C2506C", label: "Col de l'utérus", name: "Le col de l'utérus", sub: "La porte de l'utérus", desc: "La partie basse et étroite de l'utérus, qui s'ouvre sur le vagin.", rows: [["Position", "Bas de l'utérus"], ["Rôle", "Ouverture"], ["S'ouvre sur", "Le vagin"], ["Forme", "Étroite"]] },
      { id: "vagin", x: 50, y: 82, dot: "#B54760", label: "Vagin", name: "Le vagin", sub: "Le canal de naissance", desc: "Le canal musculaire et élastique qui relie le col de l'utérus à l'extérieur du corps.", rows: [["Type", "Canal musculaire"], ["Relie", "Col ↔ extérieur"], ["Rôle", "L'accouchement"], ["Paroi", "Élastique"]] },
    ],
  },
  {
    id: "globule-blanc",
    emoji: "🛡️",
    name: "Le globule blanc",
    headSub: "Les défenseurs de ton corps, vus de l'intérieur",
    glb: whiteBloodCell.url,
    img: imgCell,
    sceneName: "Leucocyte · vue interne",
    sceneSub: "Noyau plurilobé, granules & organites du système immunitaire",
    def: "noyau",
    wherePin: 30,
    ai: "Repère d'abord le <b>noyau plurilobé</b>, signature des <b>neutrophiles</b>. Puis observe les <b>granules</b> qui contiennent les armes chimiques du globule blanc.",
    note: "Un globule blanc peut engloutir jusqu'à 20 bactéries avant de mourir.",
    notes:
      "Le <b>globule blanc</b> (ou leucocyte) est la cellule de défense du sang. Il détecte, poursuit et détruit les intrus (virus, bactéries) grâce à ses <b>granules</b> et à la <b>phagocytose</b>. Sa forme change constamment pour se faufiler entre les tissus.",
    dyk: "Ton corps produit environ 100 milliards de globules blancs chaque jour.",
    micro: [
      { cap: "Neutrophile MO ×1000", c1: "#B49AE0", c2: "#7C5AC0", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Red_White_Blood_cells.jpg/320px-Red_White_Blood_cells.jpg" },
      { cap: "Phagocytose", c1: "#D8B8F0", c2: "#8E5AC8" },
      { add: true },
      { add: true },
    ],
    compare: ["Neutrophile au repos", "Neutrophile en action"],
    compareDetails: {
      intro: "Le neutrophile passe d'un état de veille dans le sang à un mode de combat actif dès qu'il détecte un intrus.",
      states: [
        {
          label: "Neutrophile au repos",
          emoji: "🛡️",
          tint: "#B49AE0",
          bullets: [
            "Circule tranquillement dans le sang",
            "Forme arrondie, membrane lisse",
            "Granules pleins d'enzymes, prêts",
            "Faible consommation d'énergie",
          ],
        },
        {
          label: "Neutrophile en action",
          emoji: "⚔️",
          tint: "#D95C9E",
          bullets: [
            "Sort du sang, migre vers l'infection",
            "Se déforme et émet des pseudopodes",
            "Englobe le microbe (phagocytose)",
            "Libère ses granules pour le détruire",
          ],
        },
      ],
      diffs: [
        ["Forme", "Sphérique, lisse", "Étirée, pseudopodes"],
        ["Localisation", "Dans les vaisseaux", "Dans les tissus infectés"],
        ["Membrane", "Peu de récepteurs actifs", "Nombreux récepteurs activés"],
        ["Granules", "Intacts, en réserve", "Libérés dans le phagosome"],
        ["Énergie (ATP)", "Basse", "Très élevée"],
        ["Durée de vie", "≈ 5 jours", "Quelques heures après combat"],
      ],
    },
    status: "active",

    quiz: {
      q: "Quelle est la particularité du noyau d'un neutrophile ?",
      choices: ["Il est rond et unique", "Il est plurilobé", "Il est absent", "Il est carré"],
      answer: 1,
      explain: "Le neutrophile a un noyau segmenté en plusieurs lobes (2 à 5), ce qui l'aide à se déformer pour passer entre les cellules.",
    },
    hotspots: [
      { id: "noyau", x: 45, y: 40, dot: "#6C46C8", label: "Noyau plurilobé", name: "Le noyau plurilobé", sub: "La signature du neutrophile", desc: "Segmenté en plusieurs lobes reliés par de fins ponts, il permet au globule blanc de se déformer pour se faufiler entre les cellules.", rows: [["Forme", "2 à 5 lobes"], ["Contient", "L'ADN"], ["Rôle", "Commande & flexibilité"], ["Type cellule", "Neutrophile"]] },
      { id: "membrane", x: 12, y: 50, dot: "#C9B8E8", label: "Membrane", name: "La membrane plasmique", sub: "La frontière déformable", desc: "Souple et pleine de récepteurs, elle détecte les signaux chimiques des microbes et se déforme pour les engloutir.", rows: [["Rôle", "Détecter & absorber"], ["Nature", "Bicouche lipidique"], ["Récepteurs", "Nombreux"], ["Propriété", "Très déformable"]] },
      { id: "granules", x: 70, y: 55, dot: "#D95C9E", label: "Granules", name: "Les granules", sub: "Les armes chimiques", desc: "Petits sacs remplis d'enzymes destructrices que le globule blanc libère pour tuer les microbes qu'il a capturés.", rows: [["Rôle", "Détruire les microbes"], ["Contenu", "Enzymes lytiques"], ["Libération", "Dans le phagosome"], ["Aspect", "Rose/rouge au microscope"]] },
      { id: "golgi", x: 78, y: 62, dot: "#E08AB2", label: "Appareil de Golgi", name: "L'appareil de Golgi", sub: "L'usine à granules", desc: "Il fabrique et emballe les enzymes qui rempliront les granules du globule blanc.", rows: [["Rôle", "Fabriquer les granules"], ["Forme", "Sacs empilés"], ["Produit", "Vésicules d'enzymes"], ["Lié à", "Réticulum"]] },
      { id: "mito", x: 30, y: 65, dot: "#5B84C8", label: "Mitochondries", name: "Les mitochondries", sub: "L'énergie de la chasse", desc: "Elles fournissent l'ATP nécessaire au globule blanc pour se déplacer rapidement et engloutir les intrus.", rows: [["Rôle", "Produire l'ATP"], ["Forme", "Petits haricots"], ["Nombre", "Plusieurs dizaines"], ["Utile pour", "Déplacement & phagocytose"]] },
      { id: "cytoplasme", x: 55, y: 22, dot: "#EAB8D8", label: "Cytoplasme", name: "Le cytoplasme", sub: "Le gel intérieur", desc: "Milieu gélatineux où baignent tous les organites du globule blanc et où circulent les granules.", rows: [["Nature", "Gel aqueux"], ["Contient", "Tous les organites"], ["Aspect", "Granuleux"], ["Rôle", "Support & transport"]] },
    ],
  },
  {
    id: "globule-rouge",
    emoji: "🩸",
    name: "Le globule rouge",
    headSub: "Le transporteur d'oxygène de ton sang",
    glb: redBloodCell.url,
    img: imgCell,
    sceneName: "Érythrocyte · disque biconcave",
    sceneSub: "Forme aplatie, sans noyau, gorgée d'hémoglobine",
    def: "hemoglobine",
    wherePin: 40,
    ai: "Observe la <b>forme biconcave</b> — un disque creusé au centre. Cette géométrie unique maximise la surface d'échange pour l'oxygène. Clique sur les points pour découvrir pourquoi ce globule n'a <b>pas de noyau</b>.",
    note: "Un globule rouge parcourt environ 400 km dans ton corps avant de mourir.",
    notes:
      "Le <b>globule rouge</b> (érythrocyte) est la cellule la plus abondante du sang. Sa forme de <b>disque biconcave</b> et l'absence de noyau lui laissent un maximum de place pour l'<b>hémoglobine</b>, la protéine qui transporte l'oxygène des poumons vers tous les tissus.",
    dyk: "Il y a environ 25 000 milliards de globules rouges dans ton corps — 10 fois plus que d'étoiles dans la Voie lactée.",
    micro: [
      { cap: "Globules rouges MEB", c1: "#E59A94", c2: "#C25E5B", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Red_White_Blood_cells.jpg/320px-Red_White_Blood_cells.jpg" },
      { cap: "Hémoglobine 3D", c1: "#D85F5A", c2: "#8B2E2A" },
      { add: true },
      { add: true },
    ],
    compare: ["Globule rouge normal", "Globule falciforme"],
    compareDetails: {
      intro: "La drépanocytose (anémie falciforme) transforme la forme du globule rouge : les conséquences sur le transport de l'oxygène sont majeures.",
      states: [
        {
          label: "Globule rouge normal",
          emoji: "🩸",
          tint: "#C25E5B",
          bullets: [
            "Disque biconcave, très déformable",
            "Passe sans peine dans les capillaires",
            "Hémoglobine A fonctionnelle",
            "Durée de vie ≈ 120 jours",
          ],
        },
        {
          label: "Globule falciforme",
          emoji: "🌙",
          tint: "#7A1F1C",
          bullets: [
            "Forme de faucille rigide",
            "Bloque les petits vaisseaux (crises douloureuses)",
            "Hémoglobine S anormale",
            "Durée de vie ≈ 10-20 jours (anémie)",
          ],
        },
      ],
      diffs: [
        ["Forme", "Disque biconcave", "Faucille (croissant)"],
        ["Souplesse", "Très déformable", "Rigide, cassant"],
        ["Hémoglobine", "HbA normale", "HbS (mutation β-globine)"],
        ["Transport O₂", "Optimal", "Réduit"],
        ["Durée de vie", "≈ 120 jours", "≈ 10-20 jours"],
        ["Circulation", "Passe partout", "Bloque les capillaires"],
        ["Origine", "Aucune mutation", "Mutation génétique héréditaire"],
      ],
    },
    status: "active",

    quiz: {
      q: "Pourquoi le globule rouge n'a-t-il pas de noyau ?",
      choices: ["Pour aller plus vite", "Pour laisser plus de place à l'hémoglobine", "Parce qu'il est mort", "Parce qu'il est trop petit"],
      answer: 1,
      explain: "L'absence de noyau libère de l'espace intérieur pour maximiser la quantité d'hémoglobine transportée, et donc l'oxygène livré aux tissus.",
    },
    hotspots: [
      { id: "membrane", x: 18, y: 50, dot: "#C25E5B", label: "Membrane", name: "La membrane plasmique", sub: "Souple et déformable", desc: "Extrêmement flexible, elle permet au globule rouge de se plier pour passer dans les capillaires les plus étroits, plus fins que lui.", rows: [["Rôle", "Se déformer"], ["Passe dans", "Capillaires (≈ 5 µm)"], ["Composition", "Bicouche lipidique"], ["Propriété", "Ultra-souple"]] },
      { id: "hemoglobine", x: 50, y: 50, dot: "#8B2E2A", label: "Hémoglobine", name: "L'hémoglobine", sub: "La molécule qui capte l'O₂", desc: "Cette protéine rouge, riche en fer, capte l'oxygène dans les poumons et le libère dans tous les tissus du corps.", rows: [["Rôle", "Transporter O₂"], ["Contient", "Fer (Fe²⁺)"], ["Couleur", "Rouge vif oxygénée"], ["Par cellule", "≈ 270 millions"]] },
      { id: "biconcave", x: 78, y: 40, dot: "#E59A94", label: "Forme biconcave", name: "La forme biconcave", sub: "Un disque creusé", desc: "Cette géométrie unique augmente la surface d'échange avec l'oxygène et rend la cellule très déformable.", rows: [["Diamètre", "≈ 7-8 µm"], ["Épaisseur", "≈ 2 µm"], ["Avantage", "Surface d'échange +"], ["Autre atout", "Souplesse"]] },
      { id: "cytoplasme", x: 50, y: 78, dot: "#D67875", label: "Cytoplasme", name: "Le cytoplasme", sub: "Rempli d'hémoglobine", desc: "L'intérieur du globule rouge est presque entièrement rempli d'hémoglobine — il n'y a ni noyau ni la plupart des organites.", rows: [["Contient", "Hémoglobine ++"], ["Noyau", "Absent"], ["Mitochondries", "Absentes"], ["Énergie", "Glycolyse anaérobie"]] },
    ],
  },
];
