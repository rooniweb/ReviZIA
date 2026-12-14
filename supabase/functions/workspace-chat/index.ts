import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const STOP = new Set([
  "le","la","les","de","des","du","un","une","et","ou","que","qui","quoi","dans","pour","sur","avec","est","sont","ce","cette","ces","au","aux","en","par","plus","pas","the","a","an","of","to","in","is","are","and","or","what","how","why","it","this","that","on","for","with",
]);

function tokenize(s: string): string[] {
  return (s.toLowerCase().match(/[a-zà-ÿ0-9]{3,}/gi) ?? []).filter((w) => !STOP.has(w));
}

/** Lightweight web search via DuckDuckGo HTML endpoint. */
async function webSearch(query: string, limit = 5) {
  try {
    const resp = await fetch("https://html.duckduckgo.com/html/?q=" + encodeURIComponent(query), {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; ReviziaBot/1.0)" },
    });
    if (!resp.ok) return [];
    const html = await resp.text();
    const out: { title: string; url: string; snippet: string }[] = [];
    const re = /<a[^>]+class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;
    let m: RegExpExecArray | null;
    const strip = (x: string) => x.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
    while ((m = re.exec(html)) && out.length < limit) {
      let url = m[1];
      const dd = url.match(/uddg=([^&]+)/);
      if (dd) url = decodeURIComponent(dd[1]);
      out.push({ title: strip(m[2]), url, snippet: strip(m[3]).slice(0, 400) });
    }
    return out;
  } catch (_e) {
    return [];
  }
}

const MODE_PROMPTS_FR: Record<string, string> = {
  chat: "",
  summary: "Produis un RÉSUMÉ STRUCTURÉ des sources : titres H2/H3, listes, mots-clés en gras, tableau récapitulatif final, 400-800 mots.",
  faq: "Génère 8-12 QUESTIONS/RÉPONSES au format FAQ à partir des sources, en markdown.",
  plan: "Crée un PLAN D'ÉTUDE sur 7 jours : chaque jour = objectif + 2-3 tâches concrètes + un mini-quiz de 3 questions. Utilise un tableau markdown de synthèse.",
  mindmap: "Crée une CARTE MENTALE en markdown (arborescence à puces indentées) : concept central puis 4-6 branches, chacune avec 2-4 sous-branches.",
  slides: "Crée une PRÉSENTATION. Réponds UNIQUEMENT avec un JSON valide (sans balises de code) de la forme {\"title\":string,\"slides\":[{\"title\":string,\"bullets\":[string],\"notes\":string}]} avec 8 à 12 diapositives.",
  flashcards: "Crée 15 FLASHCARDS. Réponds UNIQUEMENT avec un JSON valide (sans balises de code) : {\"cards\":[{\"front\":string,\"back\":string}]}.",
  quiz: "Crée un QUIZ de 10 questions à choix multiples. Réponds UNIQUEMENT avec un JSON valide (sans balises de code) : {\"questions\":[{\"q\":string,\"options\":[string],\"answer\":number,\"explanation\":string}]}.",
  glossary: "Crée un GLOSSAIRE des 15-25 termes clés sous forme de tableau markdown : Terme | Définition | Source.",
  briefing: "Rédige un DOCUMENT DE SYNTHÈSE (briefing doc) : contexte, idées principales, citations marquantes, points de vigilance, conclusion.",
  podcast: "Rédige un SCRIPT DE PODCAST pédagogique de 2 voix (Animateur / Experte) d'environ 800 mots, dynamique et clair, en dialogue.",
  timeline: "Crée une CHRONOLOGIE / SÉQUENCE des étapes ou événements clés sous forme de liste ordonnée avec dates ou phases et une courte explication.",
  report: "Rédige un RAPPORT structuré et détaillé (introduction, développement en sections numérotées, tableau de données si pertinent, conclusion, sources).",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const authHeader = req.headers.get("Authorization") ?? "";
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;
    if (!user) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const {
      messages = [],
      sourceDocIds = [],
      mode = "chat",
      lang = "fr",
      subject = null,
      useWeb = false,
    } = await req.json();

    const lastUser = [...messages].reverse().find((m: any) => m.role === "user")?.content ?? "";

    // ---- SOURCES ----
    type Src = { id: string; title: string; extracted_text: string | null };
    let sources: Src[] = [];
    let autoSelected = false;

    if (sourceDocIds.length > 0) {
      const { data } = await supabase
        .from("documents")
        .select("id, title, extracted_text")
        .eq("user_id", user.id)
        .in("id", sourceDocIds);
      sources = (data ?? []) as Src[];
    } else {
      // AUTO-RETRIEVAL: rank the whole knowledge base against the question
      let q = supabase
        .from("documents")
        .select("id, title, extracted_text, subject")
        .eq("user_id", user.id)
        .not("extracted_text", "is", null)
        .limit(60);
      if (subject) q = q.eq("subject", subject);
      const { data } = await q;
      const all = (data ?? []) as (Src & { subject: string | null })[];
      const terms = tokenize(String(lastUser));
      const scored = all.map((d) => {
        const hay = `${d.title}\n${(d.extracted_text ?? "").slice(0, 20000)}`.toLowerCase();
        let score = 0;
        for (const t of terms) {
          const occ = hay.split(t).length - 1;
          if (occ > 0) score += Math.min(occ, 8);
        }
        return { d, score };
      }).sort((a, b) => b.score - a.score);
      const top = scored.filter((s) => s.score > 0).slice(0, 4);
      sources = (top.length ? top : scored.slice(0, 3)).map((s) => s.d);
      autoSelected = sources.length > 0;
    }

    // ---- WEB ----
    const web = useWeb ? await webSearch(String(lastUser || subject || "révision lycée"), 5) : [];

    const docBlocks = sources.map((s, i) => {
      const txt = (s.extracted_text ?? "").slice(0, 8000);
      return `[Source ${i + 1}] "${s.title}"\n${txt}`;
    });
    const webBlocks = web.map((w, i) => `[Source ${sources.length + i + 1}] (WEB) "${w.title}" — ${w.url}\n${w.snippet}`);
    const sourcesContext = [...docBlocks, ...webBlocks].join("\n\n---\n\n");

    const baseSystem = lang === "fr"
      ? `Tu es ZIA, tuteur IA d'un lycéen africain. Tu réponds en t'appuyant sur les sources fournies et tu CITES systématiquement avec la notation [1], [2] placée en fin de phrase, correspondant aux "[Source N]".
MISE EN FORME (obligatoire, style documentation type Perplexity) :
- Commence par une réponse directe de 2-3 phrases.
- Puis des sections avec titres "##", listes à puces, **gras** sur les termes clés.
- Utilise des tableaux markdown quand tu compares des éléments.
- Utilise des blocs de code pour le code.
- MATHS : écris TOUTES les formules en LaTeX — en ligne avec $...$ (un seul $ de chaque côté, sans espace juste après le $ d'ouverture ni avant celui de fermeture) et en bloc avec $$...$$ placé SEUL sur sa propre ligne. Jamais de \\( \\), jamais de blocs de code, jamais d'images pour les maths. Exemple : $v = \\frac{d}{t}$.
- N'utilise JAMAIS $$...$$ à l'intérieur d'une phrase, d'une puce ou d'une cellule de tableau : uniquement $...$ dans ces cas.
- Dans les tableaux markdown, n'écris jamais le caractère | à l'intérieur d'une formule : utilise \\lvert z \\rvert au lieu de |z|.
- Termine par "### À retenir" avec 3 puces.
Si une information manque dans les sources, dis-le explicitement, puis complète avec tes connaissances générales en le signalant par "(hors sources)".`
      : `You are ZIA, an AI tutor. Ground answers in the provided sources and ALWAYS cite with [1], [2] matching "[Source N]".
FORMATTING (mandatory, Perplexity-style documentation):
- Start with a direct 2-3 sentence answer.
- Then "##" sections, bullet lists, **bold** key terms.
- Use markdown tables for comparisons, code blocks for code.
- MATH: write ALL formulas in LaTeX (never images, never \\( \\), never code blocks for math).
- MATH: inline math uses single $...$ (no space after the opening $), display math uses $$...$$ alone on its own line. Never use $$ inside a sentence, bullet or table cell. In tables write \\lvert z \\rvert instead of |z|.
- End with "### Key takeaways" (3 bullets).
If the sources lack information, say so, then add general knowledge marked "(outside sources)".`;

    const modePrompt = MODE_PROMPTS_FR[mode] ?? "";

    const systemContent = [
      baseSystem,
      sourcesContext ? `\n\n=== SOURCES ===\n${sourcesContext}` : "\n\n(Aucune source disponible : réponds avec tes connaissances générales et signale-le.)",
      modePrompt ? `\n\n=== TÂCHE ===\n${modePrompt}` : "",
    ].join("");

    const chatMessages = [
      { role: "system", content: systemContent },
      ...(messages.length ? messages : [{ role: "user", content: "Génère selon la tâche." }]),
    ];

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "google/gemini-3.6-flash", messages: chatMessages }),
    });

    if (resp.status === 429) {
      return new Response(JSON.stringify({ error: "Limite atteinte, réessaie dans un instant." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (resp.status === 402) {
      return new Response(JSON.stringify({ error: "Crédits IA épuisés." }), {
        status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!resp.ok) {
      const t = await resp.text();
      throw new Error(`AI gateway ${resp.status}: ${t}`);
    }

    const data = await resp.json();
    const answer = data?.choices?.[0]?.message?.content ?? "";

    const citations = [
      ...sources.map((s, i) => ({ index: i + 1, id: s.id, title: s.title, kind: "doc" as const, url: null as string | null })),
      ...web.map((w, i) => ({ index: sources.length + i + 1, id: w.url, title: w.title, kind: "web" as const, url: w.url })),
    ];

    return new Response(JSON.stringify({ answer, citations, autoSelected }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String((e as Error).message ?? e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
