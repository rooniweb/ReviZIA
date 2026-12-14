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

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const fileType = formData.get("fileType") as string || "pdf";

    if (!file) {
      return new Response(JSON.stringify({ error: "No file provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // For text files, read directly
    if (fileType === "text") {
      const text = await file.text();
      return new Response(JSON.stringify({ text, pageCount: 1 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const actualMime = file.type || "";
    const isDocx = actualMime.includes("wordprocessingml") || file.name?.endsWith(".docx");
    const isDoc = actualMime.includes("msword") || file.name?.endsWith(".doc");
    const isPptx = actualMime.includes("presentationml") || file.name?.endsWith(".pptx");
    const isOfficeDoc = isDocx || isDoc || isPptx;

    // For Office documents, extract raw XML text content
    if (isOfficeDoc) {
      const text = await file.text();
      // Strip XML tags to get readable text
      const stripped = text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      
      // Use AI to clean up the extracted text
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: "You receive raw text extracted from an Office document. Clean it up: remove gibberish, XML artifacts, and formatting noise. Return only the meaningful readable text content, preserving structure." },
            { role: "user", content: stripped.slice(0, 30000) },
          ],
        }),
      });

      if (!response.ok) {
        // Fallback: return stripped text as-is
        return new Response(JSON.stringify({ text: stripped.slice(0, 50000), pageCount: 1 }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const data = await response.json();
      const cleanedText = data.choices?.[0]?.message?.content || stripped.slice(0, 50000);
      return new Response(JSON.stringify({ text: cleanedText, pageCount: 1 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // For images and PDFs, use Lovable AI vision for OCR
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    
    // Chunk-based base64 to avoid O(n²) string concat that blows CPU limit
    const CHUNK = 8192;
    let binary = "";
    for (let i = 0; i < bytes.length; i += CHUNK) {
      binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
    }
    const base64 = btoa(binary);

    const mimeType = file.type || (fileType === "image" ? "image/png" : "application/pdf");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: "You are an OCR expert. Extract ALL text from this document accurately. Preserve formatting, headings, paragraphs, lists, and tables. Output only the extracted text, nothing else.",
          },
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: { url: `data:${mimeType};base64,${base64}` },
              },
              {
                type: "text",
                text: "Extract all text from this document. Preserve structure and formatting.",
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI OCR error:", response.status, errorText);
      throw new Error(`OCR failed: ${response.status}`);
    }

    const data = await response.json();
    const extractedText = data.choices?.[0]?.message?.content || "";

    return new Response(JSON.stringify({ text: extractedText, pageCount: 1 }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("extract-text error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
