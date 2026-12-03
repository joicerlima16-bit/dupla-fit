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
// Para o chat, velocidade importa: o modelo leve vem primeiro. Um modelo que respondeu "lotado"
// (503/500) fica de lado por 10 minutos; um que sumiu (404), por um dia.
const MODELOS = [...new Set([Deno.env.get("GEMINI_CHAT_MODEL") || "gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.5-flash", "gemini-flash-latest"])];
const lotadoAte = new Map<string, number>();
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
    generationConfig: { temperature: 0.6, maxOutputTokens: 1024 },
  });

  // Resposta em pedaços (streaming): o texto vai aparecendo no app enquanto a IA escreve.
  let ultimo = 0;
  const agora = Date.now();
  const ordem = [...MODELOS.filter((m) => (lotadoAte.get(m) ?? 0) < agora), ...MODELOS.filter((m) => (lotadoAte.get(m) ?? 0) >= agora)];
  for (const modelo of ordem) {
    const ctl = new AbortController();
    const espera = setTimeout(() => ctl.abort(), 12000); // sem começar a responder em 12 s, tenta o próximo
    let r: Response;
    const t0 = Date.now();
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:streamGenerateContent?alt=sse`, {
        method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_KEY }, body, signal: ctl.signal,
      });
    } catch (e) {
      clearTimeout(espera); console.warn("gemini", modelo, "sem resposta", String(e)); ultimo = 504;
      lotadoAte.set(modelo, Date.now() + 5 * 60e3); continue;
    }
    // 429 = cota daquele modelo acabou (cada modelo tem a sua): tenta o próximo também
    if (r.status === 404 || r.status === 503 || r.status === 500 || r.status === 429) {
      clearTimeout(espera); console.warn("gemini", modelo, r.status, Date.now() - t0, "ms"); ultimo = r.status;
      lotadoAte.set(modelo, Date.now() + (r.status === 404 ? 24 * 60 : 10) * 60e3); continue;
    }
    if (!r.ok || !r.body) { clearTimeout(espera); const t = await r.text(); console.error("gemini", r.status, t.slice(0, 300)); return json({ erro: "ia " + r.status }, 502); }
    console.log("conversar", modelo, "começou em", Date.now() - t0, "ms");

    const enc = new TextEncoder(), dec = new TextDecoder();
    const leitor = r.body.getReader();
    const saida = new ReadableStream({
      async start(c) {
        let buf = "", algum = false;
        try {
          while (true) {
            const { done, value } = await leitor.read();
            if (done) break;
            clearTimeout(espera);
            buf += dec.decode(value, { stream: true });
            let i;
            while ((i = buf.indexOf("\n")) >= 0) {
              const linha = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
              if (!linha.startsWith("data:")) continue;
              try {
                const j = JSON.parse(linha.slice(5));
                const t = (j?.candidates?.[0]?.content?.parts ?? []).filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text ?? "").join("");
                if (t) { algum = true; c.enqueue(enc.encode(t)); }
              } catch { /* pedaço incompleto */ }
            }
          }
          if (!algum) c.enqueue(enc.encode("Não consegui responder agora. Pode perguntar de novo?"));
          console.log("conversar", modelo, "terminou em", Date.now() - t0, "ms");
        } catch (e) {
          console.warn("conversar", modelo, "cortou", String(e));
          if (!algum) c.enqueue(enc.encode("A IA demorou demais. Pode perguntar de novo?"));
        } finally { clearTimeout(espera); c.close(); }
      },
    });
    return new Response(saida, { headers: { ...CORS, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Modelo": modelo } });
  }
  if (ultimo === 429) return json({ erro: "limite" }, 429);
  return json({ erro: ultimo === 503 || ultimo === 504 ? "ocupada" : "modelo " + ultimo }, 502);
});
