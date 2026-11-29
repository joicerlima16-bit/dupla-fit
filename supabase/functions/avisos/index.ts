// Dupla Fit · função "avisos": envia as notificações (Web Push) para os iPhones.
// - GET  ?chave  → devolve a chave pública das notificações (gerada uma vez e guardada no banco).
// - POST {evento:"registro", id} → avisa o par quando alguém treina, corre ou manda incentivo.
// - POST {evento:"agua"}         → lembretes de água (chamado pelo banco a cada 15 minutos).
// Os POST só valem com o segredo que o próprio banco guarda (cabeçalho x-segredo).
import { createClient } from "npm:@supabase/supabase-js@2.118.0";
import webpush from "npm:web-push@3.6.7";

const SUPA_URL = Deno.env.get("SUPABASE_URL")!;
function chaveServidor(): string {
  const legado = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legado) return legado;
  try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); return k.default ?? Object.values(k)[0] as string; } catch { return ""; }
}
const SERVICE_KEY = chaveServidor();
const db = createClient(SUPA_URL, SERVICE_KEY, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

async function config(chave: string): Promise<string | null> {
  const { data, error } = await db.from("config_privada").select("valor").eq("chave", chave).maybeSingle();
  if (error) throw new Error("config: " + error.message);
  return data?.valor ?? null;
}

let vapidPronto = false;
async function chavesVapid() {
  let pub = await config("vapid_publica"), priv = await config("vapid_privada");
  if (!pub || !priv) {
    const k = webpush.generateVAPIDKeys();
    const { error } = await db.from("config_privada").upsert([{ chave: "vapid_publica", valor: k.publicKey }, { chave: "vapid_privada", valor: k.privateKey }], { onConflict: "chave", ignoreDuplicates: true });
    if (error) throw new Error("guardar chave: " + error.message);
    pub = await config("vapid_publica"); priv = await config("vapid_privada");
  }
  if (!vapidPronto) { webpush.setVapidDetails("https://joicerlima16-bit.github.io/dupla-fit/", pub!, priv!); vapidPronto = true; }
  return pub!;
}

async function enviar(dono: string, titulo: string, corpo: string, tag: string) {
  await chavesVapid();
  const { data: subs } = await db.from("push_assinaturas").select("id,endpoint,p256dh,auth").eq("dono", dono);
  let enviados = 0;
  for (const s of subs ?? []) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ titulo, corpo, tag }), { TTL: 3600, urgency: "normal" });
      enviados++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await db.from("push_assinaturas").delete().eq("id", s.id); // aparelho saiu
      else console.error("push falhou", code, String(e));
    }
  }
  return enviados;
}

const hojeSP = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
const horaSP = () => +new Intl.DateTimeFormat("en-GB", { timeZone: "America/Sao_Paulo", hour: "2-digit", hourCycle: "h23" }).format(new Date());
const km = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

async function avisarPar(id: string) {
  const { data: r } = await db.from("registros").select("id,dono,tipo,dados,compartilhado").eq("id", id).maybeSingle();
  if (!r || !r.compartilhado) return 0;
  const { data: eu } = await db.from("perfis").select("id,nome,par_id").eq("id", r.dono).maybeSingle();
  if (!eu?.par_id) return 0;
  const { data: par } = await db.from("perfis").select("id,par_id").eq("id", eu.par_id).maybeSingle();
  if (!par || par.par_id !== eu.id) return 0; // dupla só vale se for dos dois lados
  const { data: pref } = await db.from("preferencias").select("avisar_par").eq("dono", par.id).maybeSingle();
  if (pref && pref.avisar_par === false) return 0;
  const d = r.dados ?? {}, nome = eu.nome || "Seu par";
  const corpo = r.tipo === "treino" ? `${nome} concluiu ${d.label || "o treino"}. Bora também?`
    : r.tipo === "corrida" ? `${nome} correu ${km(+d.dist || 0)} km.`
    : r.tipo === "caminhada" ? `${nome} caminhou ${km(+d.dist || 0)} km.`
    : `${nome}: “${String(d.texto || "").slice(0, 80)}”`;
  return await enviar(par.id, r.tipo === "incentivo" ? "Incentivo" : "Dupla Fit", corpo, "par-" + r.tipo);
}

async function lembretesAgua() {
  const hora = horaSP(), hoje = hojeSP(), agora = Date.now();
  const { data: prefs } = await db.from("preferencias").select("dono,agua_intervalo,agua_inicio,agua_fim,ultimo_aviso_agua").eq("agua_ligado", true);
  let n = 0;
  for (const p of prefs ?? []) {
    if (hora < p.agua_inicio || hora >= p.agua_fim) continue;
    const ultimo = p.ultimo_aviso_agua ? Date.parse(p.ultimo_aviso_agua) : 0;
    if (agora - ultimo < (p.agua_intervalo - 5) * 60e3) continue;
    const { data: ag } = await db.from("registros").select("dados").eq("dono", p.dono).eq("tipo", "agua").eq("dia", hoje).maybeSingle();
    const copos = Math.max(0, Math.min(8, +(ag?.dados?.copos ?? 0)));
    if (copos >= 8) continue;
    await db.from("preferencias").update({ ultimo_aviso_agua: new Date().toISOString() }).eq("dono", p.dono);
    n += await enviar(p.dono, "Hora da água", `Beba um copo agora. Você está em ${copos} de 8 hoje.`, "agua");
  }
  return n;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const u = new URL(req.url);
  if (req.method === "GET" && u.searchParams.has("chave")) {
    try { return json({ chave: await chavesVapid() }); }
    catch (e) { console.error("chave falhou", String(e)); return json({ erro: String(e), temChave: !!SERVICE_KEY }, 500); }
  }
  if (req.method !== "POST") return json({ erro: "método" }, 405);
  const segredo = await config("segredo_avisos");
  if (!segredo || req.headers.get("x-segredo") !== segredo) return json({ erro: "proibido" }, 403);
  const corpo = await req.json().catch(() => ({}));
  try {
    if (corpo.evento === "registro" && typeof corpo.id === "string") return json({ enviados: await avisarPar(corpo.id) });
    if (corpo.evento === "agua") return json({ enviados: await lembretesAgua() });
    return json({ erro: "evento" }, 400);
  } catch (e) {
    console.error(e);
    return json({ erro: "falhou" }, 500);
  }
});
