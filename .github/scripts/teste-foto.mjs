// Manda fotos de comida de teste para o Gemini com um pedido parecido com o do app e mostra o que volta.
import fs from "node:fs";
const html = fs.readFileSync("index.html", "utf8");
const TACO = JSON.parse(html.match(/const TACO=(\{.*?\});/)[1]);
const keys = Object.entries(TACO).map(([k, v]) => `${k}|${v[0]}`).join("\n");
const KEY = process.env.GEMINI_API_KEY;
const MODELOS = ["gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-flash-lite-latest"];
const FOTOS = ["Arroz_e_feijão.jpg", "Feijoada_à_brasileira_-02.jpg", "Banana-Single.jpg"];
const prompt = `Você é uma nutricionista brasileira. A imagem anexada é a foto de uma refeição.
Identifique cada alimento visível e estime a quantidade. Para itens contados (fruta, ovo, pão), diga quantas unidades e o peso médio de uma unidade; para o resto, estime os gramas.
Para cada alimento, escolha na Tabela TACO abaixo (formato código|nome) o código mais próximo, ou null.
Tabela TACO:
${keys}
Responda somente com JSON: {"refeicao":"Almoço","itens":[{"nome":"Banana prata","unidades":2,"gUnidade":70,"gramas":140,"porcao":"2 unidades","taco":"182"}],"observacao":"..."}`;
for (const f of FOTOS) {
  const r = await fetch("https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(f) + "?width=1024", { headers: { "User-Agent": "dupla-fit-diagnostico/1.0" } });
  if (!r.ok) { console.log("foto", f, "não achada", r.status); continue; }
  const b64 = Buffer.from(await r.arrayBuffer()).toString("base64");
  console.log("\n=== foto", f, Math.round(b64.length / 1024), "KB");
  const body = JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }, { inline_data: { mime_type: r.headers.get("content-type") || "image/jpeg", data: b64 } }] }], generationConfig: { temperature: 0.2, responseMimeType: "application/json", thinkingConfig: { thinkingLevel: "low" } } });
  for (const m of MODELOS) {
    const t0 = Date.now();
    const g = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": KEY }, body });
    const txt = await g.text();
    console.log("--", m, g.status, ((Date.now() - t0) / 1000).toFixed(1) + "s");
    if (!g.ok) { console.log(txt.slice(0, 300)); continue; }
    const j = JSON.parse(txt);
    console.log(j.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text).join("").slice(0, 1500));
    break;
  }
}

// Áudio: fala sintetizada em português, mandada como WAV, como o app faz no iPhone.
if (fs.existsSync("/tmp/fala.wav")) {
  const b64 = fs.readFileSync("/tmp/fala.wav").toString("base64");
  const p = 'Transcreva exatamente o que a pessoa fala neste áudio, em português do Brasil, com pontuação. Escreva números com algarismos. Responda só com JSON: {"texto":"..."}';
  for (const m of MODELOS.slice(0, 2)) {
    const t0 = Date.now();
    const g = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: p }, { inline_data: { mime_type: "audio/wav", data: b64 } }] }], generationConfig: { temperature: 0.2, responseMimeType: "application/json", thinkingConfig: { thinkingLevel: "minimal" } } }) });
    const txt = await g.text();
    console.log("\n=== áudio", m, g.status, ((Date.now() - t0) / 1000).toFixed(1) + "s");
    console.log(g.ok ? JSON.parse(txt).candidates?.[0]?.content?.parts?.filter((x) => !x.thought).map((x) => x.text).join("") : txt.slice(0, 400));
  }
}
