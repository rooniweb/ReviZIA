import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Fiches de synthèse par matière — Programme Terminale Sénégal
const SEED_NOTES: Record<string, { title: string; content: string }> = {
  mathematiques: {
    title: "📐 Fiche de synthèse — Mathématiques Terminale",
    content: `# Mathématiques — Terminale S/L

## 1. Suites numériques
- **Suite arithmétique** : Uₙ = U₀ + n·r, Somme = n(U₁ + Uₙ)/2
- **Suite géométrique** : Uₙ = U₀ · qⁿ, Somme = U₀(1 - qⁿ)/(1 - q)
- Convergence : |q| < 1 ⟹ converge vers 0

## 2. Limites et continuité
- Limites fondamentales : lim(sin x/x) = 1, lim((1+1/n)ⁿ) = e
- Théorème des valeurs intermédiaires (TVI)
- Théorème de Bolzano-Weierstrass

## 3. Dérivation
- (xⁿ)' = nxⁿ⁻¹, (eˣ)' = eˣ, (ln x)' = 1/x
- Formules : (uv)' = u'v + uv', (u/v)' = (u'v - uv')/v²
- Tangente en a : y = f(a) + f'(a)(x - a)

## 4. Intégration
- Primitive de xⁿ = xⁿ⁺¹/(n+1)
- ∫₀ᵇ f(x)dx = F(b) - F(a)
- Intégration par parties : ∫u·v' = [uv] - ∫u'·v

## 5. Probabilités
- P(A∪B) = P(A) + P(B) - P(A∩B)
- Loi binomiale : P(X=k) = C(n,k)·pᵏ·(1-p)ⁿ⁻ᵏ
- Espérance E(X) = np, Variance V(X) = np(1-p)

## 6. Géométrie dans l'espace
- Vecteurs, produit scalaire, plans et droites
- Équation de plan : ax + by + cz + d = 0
- Distance point-plan : d = |ax₀+by₀+cz₀+d| / √(a²+b²+c²)`,
  },
  "physique-chimie": {
    title: "⚗️ Fiche de synthèse — Physique-Chimie Terminale",
    content: `# Physique-Chimie — Terminale S

## PHYSIQUE

### 1. Mécanique
- **2ème loi de Newton** : ΣF⃗ = m·a⃗
- Énergie cinétique : Ec = ½mv²
- Énergie potentielle : Ep = mgh
- Conservation de l'énergie mécanique : Em = Ec + Ep = constante

### 2. Ondes et signaux
- v = λ·f (vitesse = longueur d'onde × fréquence)
- Diffraction : sin θ = λ/a
- Interférences : Δ = k·λ (constructives)

### 3. Électricité
- Loi d'Ohm : U = R·I
- Puissance : P = U·I = R·I²
- Énergie : E = P·t

## CHIMIE

### 4. Chimie organique
- Alcanes CₙH₂ₙ₊₂, Alcènes CₙH₂ₙ, Alcools R-OH
- Réactions : substitution, addition, élimination
- Nomenclature IUPAC

### 5. Réactions acido-basiques
- pH = -log[H₃O⁺]
- Ka·Kb = Ke = 10⁻¹⁴
- Solutions tampons

### 6. Oxydoréduction
- Pile : anode (oxydation) / cathode (réduction)
- fem = E°cathode - E°anode
- Électrolyse : décomposition par courant`,
  },
  svt: {
    title: "🧬 Fiche de synthèse — SVT Terminale",
    content: `# Sciences de la Vie et de la Terre — Terminale S

## 1. Génétique et évolution
- ADN : double hélice, bases A-T / C-G
- Mitose (2n→2n) vs Méiose (2n→n)
- Brassages inter et intrachromosomiques
- Mutations : substitution, insertion, délétion

## 2. Immunologie
- Immunité innée : barrières, phagocytose, inflammation
- Immunité adaptative : lymphocytes T (cellulaire) et B (humorale)
- Antigènes, anticorps, mémoire immunitaire
- VIH : virus qui cible les LT4

## 3. Neurophysiologie
- Neurone : dendrites → corps cellulaire → axone
- Potentiel d'action : -70mV → +30mV
- Synapse : libération de neurotransmetteurs
- Réflexe myotatique

## 4. Géologie
- Tectonique des plaques : divergence, convergence, coulissage
- Magmatisme : fusion partielle du manteau
- Sismologie : ondes P, S, L
- Datation : radiochronologie (¹⁴C, K-Ar)

## 5. Écologie
- Écosystème = biotope + biocénose
- Chaînes alimentaires et réseaux trophiques
- Cycle du carbone
- Changement climatique et biodiversité`,
  },
  philosophie: {
    title: "🤔 Fiche de synthèse — Philosophie Terminale",
    content: `# Philosophie — Terminale (toutes séries)

## 1. La conscience et l'inconscient
- **Descartes** : "Cogito ergo sum" — la conscience comme fondement
- **Freud** : l'inconscient (ça, moi, surmoi)
- **Sartre** : conscience = liberté, "l'existence précède l'essence"

## 2. La liberté
- Libre arbitre vs déterminisme
- **Spinoza** : la liberté comme compréhension de la nécessité
- **Kant** : autonomie morale, impératif catégorique
- **Sartre** : "l'homme est condamné à être libre"

## 3. L'État et le pouvoir
- **Hobbes** : Léviathan, contrat social par peur
- **Rousseau** : contrat social par volonté générale
- **Montesquieu** : séparation des pouvoirs
- Démocratie, autoritarisme, totalitarisme

## 4. La vérité
- Opinion vs savoir (doxa vs épistémè)
- **Platon** : allégorie de la caverne
- Vérité scientifique : hypothèse, expérience, loi
- Relativisme et universalisme

## 5. La Négritude et philosophie africaine
- **Senghor** : "L'émotion est nègre, la raison est hellène"
- **Césaire** : Cahier d'un retour au pays natal
- **Cheikh Anta Diop** : Nations nègres et culture
- Ubuntu : "Je suis parce que nous sommes"

## 6. Méthodologie dissertation
1. Introduction : accroche → problématique → plan
2. Thèse → Antithèse → Synthèse
3. Conclusion : bilan + ouverture`,
  },
  francais: {
    title: "📖 Fiche de synthèse — Français Terminale",
    content: `# Français / Littérature — Terminale

## 1. Littérature africaine francophone
- **Mariama Bâ** : *Une si longue lettre* (1979) — condition féminine
- **Ousmane Sembène** : *Les Bouts de bois de Dieu* (1960) — grève
- **Cheikh Hamidou Kane** : *L'Aventure ambiguë* (1961) — identité
- **Aminata Sow Fall** : *La Grève des bàttu* (1979) — mendicité

## 2. Mouvement de la Négritude
- Fondateurs : Senghor, Césaire, Damas
- Revendication de l'identité noire
- Influence sur les indépendances africaines

## 3. Genres littéraires
- **Roman** : narration, personnages, intrigue
- **Poésie** : vers, strophes, figures de style
- **Théâtre** : didascalies, actes, scènes
- **Essai** : argumentation, thèse

## 4. Figures de style
- Métaphore, comparaison, personnification
- Hyperbole, litote, euphémisme
- Anaphore, gradation, chiasme
- Ironie, antithèse, oxymore

## 5. Méthodologie du commentaire
1. Introduction : présentation texte + axes
2. Développement : 2-3 axes avec citations
3. Conclusion : bilan + ouverture

## 6. La dissertation littéraire
- Analyser le sujet et dégager la problématique
- Plan dialectique ou thématique
- Arguments + exemples littéraires précis`,
  },
  anglais: {
    title: "🇬🇧 Fiche de synthèse — Anglais Terminale",
    content: `# English — Terminale

## 1. Grammar Essentials
- **Tenses** : Present Perfect vs Simple Past
- **Conditionals** : If + past → would + infinitive (2nd conditional)
- **Passive voice** : Subject + be + past participle
- **Reported speech** : He said (that) he was...

## 2. Essay Writing
- Introduction: Hook → Background → Thesis statement
- Body: Topic sentence → Evidence → Analysis
- Conclusion: Restate thesis → Summary → Call to action

## 3. Key Vocabulary
- Education, environment, technology, globalization
- Connectors: However, Moreover, Nevertheless, Furthermore
- Opinion: In my view, I strongly believe, It is arguable that

## 4. African Literature in English
- Chinua Achebe: *Things Fall Apart* — colonialism's impact
- Wole Soyinka: Nobel Prize 1986
- Chimamanda Ngozi Adichie: *Half of a Yellow Sun*

## 5. Oral Expression
- Debate structure: For/Against with evidence
- Presentation skills: Eye contact, structure, timing
- Common pronunciation pitfalls for French speakers`,
  },
  "histoire-geo": {
    title: "🌍 Fiche de synthèse — Histoire-Géographie Terminale",
    content: `# Histoire-Géographie — Terminale

## HISTOIRE

### 1. La décolonisation en Afrique
- Causes : mouvements nationalistes, affaiblissement des métropoles
- Sénégal : indépendance le 4 avril 1960
- Rôle de l'ONU et du panafricanisme
- Néocolonialisme et défis post-indépendance

### 2. Le monde bipolaire (1945-1991)
- Guerre froide : USA vs URSS
- Blocs militaires : OTAN vs Pacte de Varsovie
- Non-alignement : Bandung 1955
- Chute du mur de Berlin (1989)

### 3. L'Afrique dans les relations internationales
- Organisation de l'Unité Africaine (1963) → Union Africaine (2002)
- CEDEAO : intégration régionale ouest-africaine
- Défis : conflits, développement, migrations

## GÉOGRAPHIE

### 4. Le Sénégal
- Population : ~18 millions, densité variable
- Économie : agriculture (arachide), pêche, tourisme, services
- Urbanisation : Dakar concentre l'essentiel
- Ressources : pétrole, gaz (Sangomar, Grand Tortue)

### 5. L'Afrique de l'Ouest
- 15 pays CEDEAO, diversité linguistique et culturelle
- Défis : sécurité, climat, démographie
- Potentiel : jeunesse, ressources naturelles

### 6. La mondialisation
- Flux commerciaux, financiers, migratoires
- Acteurs : FMI, Banque mondiale, multinationales
- Inégalités Nord-Sud et émergence du Sud`,
  },
  informatique: {
    title: "💻 Fiche de synthèse — Informatique Terminale",
    content: `# Informatique — Terminale

## 1. Algorithmique
- Variables, types, opérateurs
- Structures conditionnelles : SI...ALORS...SINON
- Boucles : POUR, TANT QUE, RÉPÉTER
- Fonctions et procédures

## 2. Structures de données
- Tableaux (listes), matrices
- Piles (LIFO) et Files (FIFO)
- Complexité : O(1), O(n), O(n²), O(n log n)

## 3. Tri et recherche
- Tri à bulles : O(n²)
- Tri par sélection : O(n²)
- Tri fusion : O(n log n)
- Recherche dichotomique : O(log n)

## 4. Bases de données
- Modèle relationnel : tables, colonnes, clés
- SQL : SELECT, INSERT, UPDATE, DELETE
- Jointures : INNER JOIN, LEFT JOIN
- Normalisation : 1NF, 2NF, 3NF

## 5. Réseaux
- Modèle OSI (7 couches) et TCP/IP (4 couches)
- Adressage IP : IPv4 (32 bits), IPv6 (128 bits)
- Protocoles : HTTP, FTP, DNS, DHCP
- Sécurité : pare-feu, chiffrement, VPN

## 6. Programmation
- Python : syntaxe, bibliothèques (math, random)
- HTML/CSS : structure web
- Paradigmes : impératif, objet`,
  },
  economie: {
    title: "📊 Fiche de synthèse — Sciences Économiques Terminale",
    content: `# Sciences Économiques — Terminale G

## 1. Croissance et développement
- PIB = C + I + G + (X - M)
- Facteurs de croissance : travail, capital, progrès technique
- IDH : espérance de vie, éducation, revenu
- Développement durable : économique, social, environnemental

## 2. Marché et prix
- Loi de l'offre et de la demande
- Élasticité-prix : %ΔQ / %ΔP
- Structures de marché : concurrence, monopole, oligopole
- Externalités et biens publics

## 3. Monnaie et financement
- Fonctions de la monnaie : échange, unité de compte, réserve
- Création monétaire par les banques
- Politique monétaire : taux directeurs, masse monétaire
- BCEAO et zone Franc CFA

## 4. Commerce international
- Avantages comparatifs (Ricardo)
- Balance commerciale et balance des paiements
- OMC, accords régionaux
- Protectionnisme vs libre-échange

## 5. Économie du Sénégal
- Plan Sénégal Émergent (PSE)
- Secteurs : agriculture, pêche, numérique, hydrocarbures
- Enjeux : emploi des jeunes, dette, inflation`,
  },
  comptabilite: {
    title: "🧮 Fiche de synthèse — Comptabilité-Gestion Terminale",
    content: `# Comptabilité-Gestion — Terminale G

## 1. Comptabilité générale
- Bilan : Actif = Passif + Capitaux propres
- Compte de résultat : Produits - Charges = Résultat
- Plan comptable SYSCOHADA
- Journal, Grand Livre, Balance

## 2. Opérations courantes
- Achats/Ventes : TVA collectée vs TVA déductible
- Effets de commerce : lettre de change, billet à ordre
- Charges de personnel : salaire brut, cotisations, net

## 3. Travaux de fin d'exercice
- Amortissements : linéaire et dégressif
- Provisions : pour risques et charges
- Régularisation des charges et produits
- États financiers annuels

## 4. Analyse financière
- Ratios de rentabilité, solvabilité, liquidité
- Fonds de roulement = Capitaux permanents - Actif immobilisé
- BFR = Stocks + Créances - Dettes fournisseurs
- Trésorerie = FR - BFR

## 5. Gestion budgétaire
- Budget de trésorerie
- Seuil de rentabilité : CA critique
- Coût de revient et marge`,
  },
  espagnol: {
    title: "🇪🇸 Fiche de synthèse — Espagnol Terminale",
    content: `# Español — Terminale

## 1. Gramática esencial
- Pretérito indefinido vs imperfecto
- Subjuntivo: presente, imperfecto
- Condicional: Si + imperfecto de subjuntivo → condicional
- Ser vs Estar: permanente vs temporal

## 2. Vocabulario temático
- La educación, el medio ambiente, la tecnología
- Conectores: Sin embargo, Además, No obstante, Por lo tanto
- Opinión: En mi opinión, Considero que, A mi juicio

## 3. Literatura hispanoamericana
- Gabriel García Márquez: *Cien años de soledad*
- Pablo Neruda: poesía comprometida
- Isabel Allende: *La casa de los espíritus*

## 4. Civilización
- España: monarquía constitucional, comunidades autónomas
- América Latina: diversidad cultural, historia colonial
- Relaciones África-América Latina

## 5. Expression orale et écrite
- Structure d'un essai en espagnol
- Débat : A favor / En contra
- Compréhension de texte : idée principale, arguments`,
  },
  arabe: {
    title: "🕌 Fiche de synthèse — Arabe Terminale",
    content: `# Langue Arabe — Terminale

## 1. Grammaire (النحو)
- La phrase nominale (الجملة الاسمية) : sujet + prédicat
- La phrase verbale (الجملة الفعلية) : verbe + sujet + complément
- Les déclinaisons : nominatif, accusatif, génitif
- Le duel et le pluriel

## 2. Conjugaison (الصرف)
- Passé (الماضي), Présent (المضارع), Impératif (الأمر)
- Formes dérivées du verbe (الأوزان)
- Le participe actif et passif

## 3. Littérature arabe
- Poésie préislamique (المعلقات)
- Littérature abbasside
- Littérature arabe moderne
- Taha Hussein, Naguib Mahfouz (Nobel 1988)

## 4. Thèmes de civilisation
- La civilisation arabo-islamique
- Sciences et savoirs : médecine, astronomie, mathématiques
- L'Islam en Afrique de l'Ouest : confréries soufies

## 5. Expression écrite
- Rédaction : introduction, développement, conclusion
- Compréhension de texte arabe
- Traduction arabe ↔ français`,
  },
  eps: {
    title: "🏃 Fiche de synthèse — Éducation Physique Terminale",
    content: `# Éducation Physique et Sportive — Terminale

## 1. Physiologie de l'effort
- Filières énergétiques : anaérobie alactique, lactique, aérobie
- VO₂max : consommation maximale d'oxygène
- Fréquence cardiaque cible : 60-80% de FC max
- FC max ≈ 220 - âge

## 2. Sports collectifs
- Football, basketball, handball, volleyball
- Tactique : attaque, défense, transition
- Règles fondamentales et arbitrage

## 3. Athlétisme
- Course : sprint (100m, 200m), demi-fond, fond
- Sauts : longueur, hauteur, triple saut
- Lancers : poids, disque, javelot
- Technique et entraînement

## 4. Gymnastique
- Éléments au sol : roulade, ATR, salto
- Enchaînements et compositions
- Critères d'évaluation : exécution, difficulté

## 5. Santé et bien-être
- Échauffement et récupération
- Alimentation du sportif
- Prévention des blessures
- Dopage et éthique sportive`,
  },
  actualite: {
    title: "📰 Fiche de synthèse — Culture Générale Terminale",
    content: `# Culture Générale — Terminale

## 1. Organisations internationales
- ONU : 193 États membres, Conseil de sécurité (5 permanents)
- Union Africaine : 55 États, siège Addis-Abeba
- CEDEAO : 15 États ouest-africains
- Francophonie : 88 États et gouvernements

## 2. Enjeux contemporains
- Changement climatique : Accord de Paris (2015)
- ODD : 17 objectifs pour 2030
- Migration et diaspora africaine
- Révolution numérique et intelligence artificielle

## 3. Le Sénégal aujourd'hui
- Système politique : république présidentielle
- Économie : PSE, pétrole/gaz, numérique
- Culture : Teranga, musique (mbalax), cinéma
- Sport : Lions de la Teranga (CAN 2022)

## 4. Afrique de l'Ouest
- Intégration régionale : CEDEAO, UEMOA
- Monnaie : Franc CFA (débats)
- Défis sécuritaires : Sahel
- Jeunesse et dividende démographique

## 5. Grandes figures africaines
- Nelson Mandela : lutte contre l'apartheid
- Kwame Nkrumah : panafricanisme
- Wangari Maathai : environnement (Nobel 2004)
- Cheikh Anta Diop : égyptologie, sciences`,
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "No auth" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check which subjects already have notes
    const { data: existingNotes } = await supabase
      .from("course_notes")
      .select("subject")
      .eq("user_id", user.id)
      .not("subject", "is", null);

    const existingSubjects = new Set((existingNotes || []).map((n: any) => n.subject));

    // Insert missing subjects
    const toInsert = Object.entries(SEED_NOTES)
      .filter(([subjectId]) => !existingSubjects.has(subjectId))
      .map(([subjectId, note]) => ({
        user_id: user.id,
        title: note.title,
        content: note.content,
        subject: subjectId,
        tags: ["fiche-synthese", "terminale"],
      }));

    if (toInsert.length === 0) {
      return new Response(
        JSON.stringify({ message: "Toutes les fiches existent déjà", seeded: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { error: insertError } = await supabase.from("course_notes").insert(toInsert);
    if (insertError) throw insertError;

    return new Response(
      JSON.stringify({ message: `${toInsert.length} fiches ajoutées`, seeded: toInsert.length }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Seed error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
