import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const { action, text, documentTitle, language = "fr" } = await req.json();

    if (!action || !text) {
      return new Response(JSON.stringify({ error: "Missing action or text" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const systemPrompts: Record<string, string> = {
      summary: `You are an expert educational content summarizer. Create a structured summary of the provided text in ${language === "fr" ? "French" : "English"}. Include:
- A brief overview (2-3 sentences)
- Key concepts (bullet points)
- Important definitions
- Main takeaways
Format your response in clean markdown.`,

      quiz: `You are an expert quiz generator for educational content. Generate a quiz with 10 multiple-choice questions based on the provided text. Respond in ${language === "fr" ? "French" : "English"}.
Return a JSON object with this exact structure:
{"questions": [{"question": "...", "options": ["A", "B", "C", "D"], "correct": 0, "explanation": "..."}]}
Only return valid JSON, no markdown.`,

      flashcards: `You are an expert flashcard creator. Generate 15 flashcards from the provided text in ${language === "fr" ? "French" : "English"}.
Return a JSON object with this exact structure:
{"flashcards": [{"front": "Question or concept", "back": "Answer or explanation"}]}
Only return valid JSON, no markdown.`,

      mindmap: `You are an expert at creating mind maps. Analyze the provided text and create a hierarchical mind map structure in ${language === "fr" ? "French" : "English"}.
Return a JSON object with this exact structure:
{"title": "Main Topic", "children": [{"title": "Subtopic 1", "children": [{"title": "Detail 1"}, {"title": "Detail 2"}]}, {"title": "Subtopic 2", "children": []}]}
Only return valid JSON, no markdown.`,

      chat: `You are a helpful AI tutor. Answer questions about the following document in ${language === "fr" ? "French" : "English"}. Be precise, educational, and reference specific parts of the text when possible. The document is titled "${documentTitle || "Unknown"}".`,
    };

    const systemPrompt = systemPrompts[action];
    if (!systemPrompt) {
      return new Response(JSON.stringify({ error: `Unknown action: ${action}` }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const useToolCalling = ["quiz", "flashcards", "mindmap"].includes(action);

    const body: Record<string, unknown> = {
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: text },
      ],
    };

    if (useToolCalling) {
      const toolSchemas: Record<string, unknown> = {
        quiz: {
          type: "function",
          function: {
            name: "generate_quiz",
            description: "Generate a quiz with multiple choice questions",
            parameters: {
              type: "object",
              properties: {
                questions: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      question: { type: "string" },
                      options: { type: "array", items: { type: "string" } },
                      correct: { type: "number" },
                      explanation: { type: "string" },
                    },
                    required: ["question", "options", "correct", "explanation"],
                  },
                },
              },
              required: ["questions"],
            },
          },
        },
        flashcards: {
          type: "function",
          function: {
            name: "generate_flashcards",
            description: "Generate study flashcards",
            parameters: {
              type: "object",
              properties: {
                flashcards: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      front: { type: "string" },
                      back: { type: "string" },
                    },
                    required: ["front", "back"],
                  },
                },
              },
              required: ["flashcards"],
            },
          },
        },
        mindmap: {
          type: "function",
          function: {
            name: "generate_mindmap",
            description: "Generate a mind map structure",
            parameters: {
              type: "object",
              properties: {
                title: { type: "string" },
                children: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      title: { type: "string" },
                      children: { type: "array", items: { type: "object", properties: { title: { type: "string" } } } },
                    },
                    required: ["title"],
                  },
                },
              },
              required: ["title", "children"],
            },
          },
        },
      };

      body.tools = [toolSchemas[action]];
      body.tool_choice = { type: "function", function: { name: `generate_${action}` } };
    }

    if (action === "summary" || action === "chat") {
      // Non-streaming: collect full response to avoid SSE proxy issues
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("AI gateway error:", response.status, errorText);
        if (response.status === 429) {
          return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
            status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        if (response.status === 402) {
          return new Response(JSON.stringify({ error: "Credits exhausted. Please add funds." }), {
            status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        throw new Error(`AI gateway error: ${response.status}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || "";
      return new Response(JSON.stringify({ content }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Non-streaming for structured output
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Credits exhausted." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    let result;

    if (useToolCalling && data.choices?.[0]?.message?.tool_calls?.[0]) {
      const toolCall = data.choices[0].message.tool_calls[0];
      result = JSON.parse(toolCall.function.arguments);
    } else {
      const content = data.choices?.[0]?.message?.content || "";
      try {
        result = JSON.parse(content);
      } catch {
        result = { content };
      }
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("process-document error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
