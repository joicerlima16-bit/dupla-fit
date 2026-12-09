// Dupla Fit · função "analisar": manda a foto ou o texto da refeição para a IA (Google Gemini)
// e devolve os alimentos em JSON. Também transcreve áudio (modo "transcrever"), porque o reconhecimento
// de fala do Safari não funciona no app instalado na tela inicial do iPhone. A chave da IA fica só aqui no servidor (segredo GEMINI_API_KEY).
// Só funciona para quem está logado no app.
import { createClient } from "npm:@supabase/supabase-js@2.118.0";

const SUPA_URL = Deno.env.get("SUPABASE_URL")!;
function chaveServidor(): string {
  const legado = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legado) return legado;
  try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); const v = k.default ?? Object.values(k)[0]; if (v) return v as string; } catch { /* segue */ }
  return Deno.env.get("SUPABASE_ANON_KEY") ?? "";
}
const SERVICE_KEY = chaveServidor();
const GEMINI_KEY = Deno.env.get("GEMINI_API_KEY") ?? "";
// Modelos tentados em ordem: se um sumiu (404) ou está lotado (503/500), passa para o próximo.
// Um modelo que respondeu "lotado" fica de lado por 10 minutos, para a foto não esperar à toa.
const MODELOS = [...new Set([Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-flash-lite-latest"])];
const lotadoAte = new Map<string, number>();
const db = createClient(SUPA_URL, SERVICE_KEY, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// limite simples por pessoa, para a cota grátis não acabar por engano
const usos = new Map<string, number[]>();
function dentroDoLimite(id: string) {
  const agora = Date.now(), lista = (usos.get(id) ?? []).filter((t) => agora - t < 60 * 60e3);
  if (lista.length >= 80) return false;
  lista.push(agora); usos.set(id, lista); return true;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method === "GET") return json({ ia: !!GEMINI_KEY });
  if (req.method !== "POST") return json({ erro: "método" }, 405);

  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: quem, error: erroLogin } = await db.auth.getUser(token);
  if (!quem?.user) return json({ erro: "login" + (erroLogin ? ": " + erroLogin.message : "") }, 401);
  if (!GEMINI_KEY) return json({ erro: "sem_chave" }, 503);
  if (!dentroDoLimite(quem.user.id)) return json({ erro: "limite" }, 429);

  const corpo = await req.json().catch(() => null);
  const transcrever = corpo?.modo === "transcrever";
  const b64ok = (v: unknown, max: number) => typeof v === "string" && v.length < max && /^[A-Za-z0-9+/=]+$/.test(v) ? v : null;
  const imagem = b64ok(corpo?.imagem, 6_000_000);
  const audio = transcrever ? b64ok(corpo?.audio, 8_000_000) : null;
  const TIPOS_AUDIO = ["audio/wav", "audio/mp4", "audio/aac", "audio/mpeg", "audio/mp3", "audio/ogg", "audio/webm", "audio/flac"];
  const audioTipo = TIPOS_AUDIO.includes(corpo?.audioTipo) ? corpo.audioTipo : "audio/wav";
  const prompt = transcrever
    ? 'Transcreva exatamente o que a pessoa fala neste áudio, em português do Brasil, com pontuação. Escreva números com algarismos (ex.: "2 ovos", "200 ml"). Não resuma nem acrescente nada. Se não houver fala, devolva texto vazio. Responda só com JSON: {"texto":"..."}'
    : typeof corpo?.prompt === "string" ? corpo.prompt.slice(0, 80000) : "";
  if (!prompt || (transcrever && !audio)) return json({ erro: "vazio" }, 400);

  const parts: unknown[] = [{ text: prompt }];
  if (imagem && !transcrever) parts.push({ inline_data: { mime_type: "image/jpeg", data: imagem } });
  if (audio) parts.push({ inline_data: { mime_type: audioTipo, data: audio } });
  // Pensar pouco deixa a resposta bem mais rápida (a foto levava de 17 a 36 s com o padrão).
  const corpoPara = (modelo: string, comPensar: boolean) => JSON.stringify({
    contents: [{ role: "user", parts }],
    generationConfig: {
      temperature: 0.2, responseMimeType: "application/json",
      ...(comPensar && modelo.startsWith("gemini-3") ? { thinkingConfig: { thinkingLevel: transcrever ? "minimal" : "low" } } : {}),
    },
  });

  let ultimo = 0;
  const agora = Date.now();
  const ordem = [...MODELOS.filter((m) => (lotadoAte.get(m) ?? 0) < agora), ...MODELOS.filter((m) => (lotadoAte.get(m) ?? 0) >= agora)];
  for (const modelo of ordem) {
    const chamar = (comPensar: boolean) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_KEY }, body: corpoPara(modelo, comPensar),
    });
    let r = await chamar(true);
    if (r.status === 400 && modelo.startsWith("gemini-3")) { console.warn("gemini 400 com thinkingLevel, tentando sem", modelo, (await r.text()).slice(0, 160)); r = await chamar(false); }
    if (r.status === 404 || r.status === 503 || r.status === 500) {
      console.warn("gemini", modelo, r.status); ultimo = r.status;
      lotadoAte.set(modelo, Date.now() + (r.status === 404 ? 24 * 60 : 10) * 60e3);
      continue;
    }
    if (r.status === 429) return json({ erro: "limite" }, 429);
    if (!r.ok) { const t = await r.text(); console.error("gemini", r.status, t); return json({ erro: "ia " + r.status + ": " + t.slice(0, 160) }, 502); }
    const out = await r.json();
    const texto = out?.candidates?.[0]?.content?.parts?.filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text ?? "").join("") ?? "";
    try {
      const limpo = texto.replace(/^```(json)?/i, "").replace(/```$/, "").trim();
      const resultado = JSON.parse(limpo);
      console.log("ok", modelo, transcrever ? "audio" : imagem ? "foto" : "texto", Array.isArray(resultado?.itens) ? resultado.itens.length + " itens" : "");
      return json({ resultado, modelo });
    } catch {
      console.warn("gemini formato", modelo, texto.slice(0, 200)); ultimo = 422; continue;
    }
  }
  return json({ erro: ultimo === 503 ? "IA ocupada, tente de novo" : ultimo === 422 ? "formato" : "modelo " + ultimo }, 502);
});
