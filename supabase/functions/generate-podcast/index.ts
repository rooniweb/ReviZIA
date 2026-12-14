import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { encode as base64Encode } from "https://deno.land/std@0.168.0/encoding/base64.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const VOICE_HOST = "https://api.elevenlabs.io/v1/text-to-speech";
// Two distinct voices for the dialogue
const VOICE_A = "EXAVITQu4vr4xnSDxMaL"; // Sarah - female
const VOICE_B = "JBFqnCBsd6RMkjVDRZzb"; // George - male

interface DialogueLine {
  speaker: "A" | "B";
  text: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const ELEVENLABS_API_KEY = Deno.env.get("ELEVENLABS_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");
    if (!ELEVENLABS_API_KEY) throw new Error("ELEVENLABS_API_KEY is not configured");

    const { text, documentTitle, language = "fr" } = await req.json();
    if (!text) {
      return new Response(JSON.stringify({ error: "Missing text" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Step 1: Generate dialogue script via AI
    const scriptPrompt = `You are an expert podcast script writer. Create an engaging educational dialogue between two hosts discussing the following document content. 
Speaker A is the main presenter who explains concepts. Speaker B asks insightful questions and adds commentary.
The dialogue should be natural, educational, and cover the key points of the document.
Generate exactly 8-12 exchanges (lines of dialogue).
Respond in ${language === "fr" ? "French" : "English"}.`;

    const scriptResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: scriptPrompt },
          { role: "user", content: `Document: "${documentTitle || "Unknown"}"\n\nContent:\n${text}` },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "generate_dialogue",
              description: "Generate a podcast dialogue script",
              parameters: {
                type: "object",
                properties: {
                  dialogue: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        speaker: { type: "string", enum: ["A", "B"] },
                        text: { type: "string" },
                      },
                      required: ["speaker", "text"],
                    },
                  },
                },
                required: ["dialogue"],
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "generate_dialogue" } },
      }),
    });

    if (!scriptResponse.ok) {
      const errText = await scriptResponse.text();
      console.error("AI script error:", scriptResponse.status, errText);
      if (scriptResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (scriptResponse.status === 402) {
        return new Response(JSON.stringify({ error: "Credits exhausted." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI error: ${scriptResponse.status}`);
    }

    const scriptData = await scriptResponse.json();
    let dialogue: DialogueLine[] = [];

    if (scriptData.choices?.[0]?.message?.tool_calls?.[0]) {
      const args = JSON.parse(scriptData.choices[0].message.tool_calls[0].function.arguments);
      dialogue = args.dialogue;
    } else {
      throw new Error("Failed to generate dialogue script");
    }

    if (!dialogue || dialogue.length === 0) {
      throw new Error("Empty dialogue generated");
    }

    // Step 2: Generate TTS for each line and collect audio chunks
    const audioChunks: string[] = [];

    for (const line of dialogue) {
      const voiceId = line.speaker === "A" ? VOICE_A : VOICE_B;
      const ttsResponse = await fetch(`${VOICE_HOST}/${voiceId}?output_format=mp3_44100_128`, {
        method: "POST",
        headers: {
          "xi-api-key": ELEVENLABS_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: line.text,
          model_id: "eleven_multilingual_v2",
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
            style: 0.3,
          },
        }),
      });

      if (!ttsResponse.ok) {
        const errText = await ttsResponse.text();
        console.error(`TTS error for ${line.speaker}:`, ttsResponse.status, errText);
        throw new Error(`TTS generation failed: ${ttsResponse.status}`);
      }

      const audioBuffer = await ttsResponse.arrayBuffer();
      audioChunks.push(base64Encode(audioBuffer));
    }

    // Return the dialogue script and audio chunks
    return new Response(
      JSON.stringify({
        dialogue,
        audioChunks,
        format: "mp3",
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("generate-podcast error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
