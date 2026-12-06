// SUGAM voice proxy (Cloudflare Worker). Keeps the Sarvam API key secret.
// Needs one secret named SARVAM_API_KEY. Optional variable SPEAKER (default "priya").
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body, status = 200) =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
    const path = new URL(req.url).pathname;
    try {
      if (path === "/stt" && req.method === "POST") {
        const inForm = await req.formData();
        const file = inForm.get("file");
        const lang = inForm.get("lang") || "kn-IN";
        const out = new FormData();
        out.append("file", file, file.name || "speech.webm");
        out.append("language_code", lang);
        out.append("mode", "transcribe");
        const r = await fetch("https://api.sarvam.ai/speech-to-text", {
          method: "POST",
          headers: { "api-subscription-key": env.SARVAM_API_KEY },
          body: out,
        });
        return json(await r.text(), r.status);
      }
      if (path === "/tts" && req.method === "POST") {
        const { text, lang } = await req.json();
        const r = await fetch("https://api.sarvam.ai/text-to-speech", {
          method: "POST",
          headers: {
            "api-subscription-key": env.SARVAM_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: String(text || "").slice(0, 2000),
            target_language_code: lang || "kn-IN",
            model: "bulbul:v3",
            speaker: env.SPEAKER || "priya",
            pace: 0.95,
          }),
        });
        return json(await r.text(), r.status);
      }
      return new Response("SUGAM voice proxy is running", { headers: CORS });
    } catch (e) {
      return json({ error: String(e) }, 500);
    }
  },
};
