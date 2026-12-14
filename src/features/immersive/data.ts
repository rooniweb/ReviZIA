import type { ImmersiveChapter } from "./types";

// Mock seed — sera remplacé par fetch Supabase une fois la migration approuvée.
export const MOCK_CHAPTERS: ImmersiveChapter[] = [
  {
    id: "demo-cellule-animale",
    subject_id: "svt",
    level: "Terminale",
    serie: "S",
    title: "Architecture de la cellule",
    subtitle: "Explorer le vivant à l'échelle microscopique",
    emoji: "🧬",
    status: "published",
    structures: [
      {
        id: "s-cellule",
        position: 0,
        name: "Cellule animale",
        subtitle: "Vue d'ensemble",
        stage_url:
          "https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/Animal_cell_structure_en.svg/1024px-Animal_cell_structure_en.svg.png",
        meta: {
          "Type": "Eucaryote",
          "Diamètre": "10 – 30 µm",
          "Composants clés": "Noyau, mitochondrie, RE, Golgi",
          "Métabolisme": "Aérobie",
        },
        notes:
          "La cellule animale est l'unité fondamentale du vivant. Elle est délimitée par une membrane plasmique et contient des organites spécialisés assurant la survie et la reproduction.",
        fun_fact:
          "Le corps humain contient environ 37 200 milliards de cellules — chacune est une mini-usine biochimique.",
        hotspots: [
          { id: "h1", x_pct: 50, y_pct: 45, label: "Noyau", description: "Contient l'ADN et coordonne l'activité cellulaire." },
          { id: "h2", x_pct: 30, y_pct: 65, label: "Mitochondrie", description: "Centrale énergétique : produit l'ATP." },
          { id: "h3", x_pct: 70, y_pct: 60, label: "Appareil de Golgi", description: "Modifie et trie les protéines." },
          { id: "h4", x_pct: 22, y_pct: 35, label: "Réticulum endoplasmique", description: "Synthèse des protéines et lipides." },
        ],
        media: [
          { id: "m1", kind: "microscopy", url: "https://images.unsplash.com/photo-1530210124550-912dc1381cb8?w=400", caption: "Histologie cellulaire" },
          { id: "m2", kind: "microscopy", url: "https://images.unsplash.com/photo-1559757175-5700dde675bc?w=400", caption: "Coupe transversale" },
          { id: "m3", kind: "microscopy", url: "https://images.unsplash.com/photo-1576086213369-97a306d36557?w=400", caption: "Mitochondrie au MET" },
          { id: "m4", kind: "microscopy", url: "https://images.unsplash.com/photo-1582719471384-894fbb16e074?w=400", caption: "Noyau au MET" },
        ],
      },
      {
        id: "s-noyau",
        position: 1,
        name: "Noyau",
        subtitle: "Centre de contrôle génétique",
        stage_url:
          "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2c/Diagram_human_cell_nucleus.svg/1024px-Diagram_human_cell_nucleus.svg.png",
        meta: {
          "Type de structure": "Organite",
          "Fonction": "Stockage de l'ADN",
          "Taille": "5 – 10 µm",
          "Membrane": "Double (enveloppe nucléaire)",
        },
        notes:
          "Le noyau abrite la quasi-totalité de l'information génétique. Il est traversé par des pores qui régulent les échanges avec le cytoplasme.",
        fun_fact: "L'ADN d'une seule cellule humaine déroulé mesurerait environ 2 mètres.",
        hotspots: [
          { id: "n1", x_pct: 50, y_pct: 50, label: "Nucléole", description: "Site de fabrication des ribosomes." },
          { id: "n2", x_pct: 25, y_pct: 35, label: "Pore nucléaire", description: "Régule les échanges avec le cytoplasme." },
        ],
        media: [
          { id: "n-m1", kind: "microscopy", url: "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=400", caption: "Chromatine condensée" },
        ],
      },
    ],
  },
];

export function getMockChapter(chapterId: string) {
  return MOCK_CHAPTERS.find((c) => c.id === chapterId);
}

export function listMockChapters(subjectId?: string) {
  return subjectId ? MOCK_CHAPTERS.filter((c) => c.subject_id === subjectId) : MOCK_CHAPTERS;
}
