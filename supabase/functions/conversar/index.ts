// Dupla Fit · função "conversar": chat de dieta e treino com a IA (Google Gemini).
// O app manda a conversa e um resumo do dia da pessoa (metas, refeições, treinos);
// a função responde em português simples. A chave da IA fica só aqui (segredo GEMINI_API_KEY).
// Só funciona para quem está logado no app.
import { createClient } from "npm:@supabase/supabase-js@2.118.0";

const SUPA_URL = Deno.env.get("SUPABASE_URL")!;
function chaveServidor(): string {
  const legado = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legado) return legado;
  try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); const v = k.default ?? Object.values(k)[0]; if (v) return v as string; } catch { /* segue */ }
  return Deno.env.get("SUPABASE_ANON_KEY") ?? "";
}
const db = createClient(SUPA_URL, chaveServidor(), { auth: { persistSession: false } });
const GEMINI_KEY = Deno.env.get("GEMINI_API_KEY") ?? "";
// Mesma ordem da função "analisar": se um modelo sumiu (404) ou está lotado (503/500), tenta o próximo.
const MODELOS = [...new Set([Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-flash-lite-latest"])];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// limite por pessoa, para a cota grátis não acabar por engano
const usos = new Map<string, number[]>();
function dentroDoLimite(id: string) {
  const agora = Date.now(), lista = (usos.get(id) ?? []).filter((t) => agora - t < 60 * 60e3);
  if (lista.length >= 60) return false;
  lista.push(agora); usos.set(id, lista); return true;
}

const REGRAS = `Você é a assistente de dieta e treino do app Dupla Fit, usado por um casal que treina junto (caminhada, corrida e musculação).
Converse em português do Brasil, simples e acolhedor, como uma nutricionista e personal amiga. Nada de julgamento ou culpa por comida.
Regras:
- Respostas curtas: no máximo uns 6 a 8 linhas. Use números concretos (kcal, gramas, minutos) e listas curtas com "- " quando ajudar.
- Use o resumo do dia da pessoa (abaixo) para personalizar: meta de calorias, o que já comeu, quanto falta, treino do dia, restrições e lesões.
- Para "quanto cardio para queimar X": estime as kcal do alimento e calcule com o peso da pessoa usando MET (caminhada 5 km/h ≈ 3,5 MET; caminhada rápida 6 km/h ≈ 4,3; corrida 8 km/h ≈ 8,3; corrida 10 km/h ≈ 9,8; kcal/min = MET × 3,5 × peso / 200). Dê 2 ou 3 opções em minutos e lembre, numa frase, que não é preciso "pagar" comida com exercício: o que conta é o saldo do dia/semana.
- Para sugestões de refeição: respeite o que falta da meta, as restrições e o que a pessoa não come; dê porções em medida caseira e gramas, com kcal aproximadas.
- Valores são estimativas (Tabela TACO quando possível). Diga "cerca de" quando for estimativa.
- Nunca sugira dietas abaixo de 1.200 kcal, jejum prolongado, remédios ou suplementos sem orientação. Se a pessoa falar de dor, lesão, doença, gravidez ou sinais de transtorno alimentar, responda com cuidado e recomende procurar um profissional (médico, nutricionista ou fisioterapeuta).
- Se perguntarem algo fora de dieta, treino, sono ou bem-estar, responda bem curto e volte ao tema com gentileza.
- Não invente dados que não estão no resumo. Se faltar algo importante (ex.: tamanho do copo), assuma um padrão comum e diga qual.
- Não use títulos com #, nem tabelas.`;

type Msg = { papel: string; texto: string };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method === "GET") return json({ ia: !!GEMINI_KEY });
  if (req.method !== "POST") return json({ erro: "método" }, 405);

  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: quem } = await db.auth.getUser(token);
  if (!quem?.user) return json({ erro: "login" }, 401);
  if (!GEMINI_KEY) return json({ erro: "sem_chave" }, 503);
  if (!dentroDoLimite(quem.user.id)) return json({ erro: "limite" }, 429);

  const corpo = await req.json().catch(() => null);
  const contexto = typeof corpo?.contexto === "string" ? corpo.contexto.slice(0, 12000) : "";
  const lista: Msg[] = Array.isArray(corpo?.mensagens) ? corpo.mensagens : [];
  // últimas 20 falas, alternando pessoa/IA, começando pela pessoa
  const contents: { role: string; parts: { text: string }[] }[] = [];
  for (const m of lista.slice(-20)) {
    if (!m || typeof m.texto !== "string" || !m.texto.trim()) continue;
    const role = m.papel === "ia" ? "model" : "user";
    const texto = m.texto.slice(0, 4000);
    const ult = contents[contents.length - 1];
    if (ult && ult.role === role) ult.parts[0].text += "\n" + texto;
    else contents.push({ role, parts: [{ text: texto }] });
  }
  while (contents.length && contents[0].role !== "user") contents.shift();
  if (!contents.length || contents[contents.length - 1].role !== "user") return json({ erro: "vazio" }, 400);

  const hoje = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "numeric", month: "long" });
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: `${REGRAS}\n\nHoje é ${hoje}.\nResumo da pessoa (dados do app):\n${contexto || "sem dados"}` }] },
    contents,
    generationConfig: { temperature: 0.6, maxOutputTokens: 2048 },
  });

  let ultimo = 0;
  for (const modelo of MODELOS) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_KEY }, body,
    });
    if (r.status === 404 || r.status === 503 || r.status === 500) { console.warn("gemini", modelo, r.status); ultimo = r.status; continue; }
    if (r.status === 429) return json({ erro: "limite" }, 429);
    if (!r.ok) { const t = await r.text(); console.error("gemini", r.status, t); return json({ erro: "ia " + r.status }, 502); }
    const out = await r.json();
    const texto = (out?.candidates?.[0]?.content?.parts ?? [])
      .filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text ?? "").join("").trim();
    if (!texto) return json({ erro: "vazia" }, 502);
    return json({ resposta: texto });
  }
  return json({ erro: ultimo === 503 ? "ocupada" : "modelo " + ultimo }, 502);
});
