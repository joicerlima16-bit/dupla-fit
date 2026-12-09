// Baixa as fotos dos aparelhos (Wikimedia Commons) para dentro do repositório, em fotos/.
// Assim o app não depende do Commons na hora de abrir (o Commons limita fotos "linkadas" de fora
// e só gera miniaturas em alguns tamanhos). Roda no GitHub Actions; o crédito continua no app.
import fs from "node:fs";
import sharp from "sharp";

const UA = "DuplaFit/1.0 (app pessoal sem fins lucrativos; github.com/joicerlima16-bit/dupla-fit)";
const src = fs.readFileSync("exercicios.js", "utf8");
const nomes = [...new Set([...src.matchAll(/C\("((?:[^"\\]|\\.)+)"/g)].map((m) => m[1]))];
const slug = (f) => f.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\.[a-z0-9]+$/i, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
fs.mkdirSync("fotos", { recursive: true });
const falhas = [];
const espera = (ms) => new Promise((s) => setTimeout(s, ms));
let ok = 0;
for (const f of nomes) {
  const destino = `fotos/${slug(f)}.webp`;
  if (fs.existsSync(destino)) { ok++; continue; }
  const api = "https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|mime&iiurlwidth=960&titles=" + encodeURIComponent("File:" + f);
  try {
    let j = null;
    for (let t = 0; t < 5 && !j; t++) {
      const ra = await fetch(api, { headers: { "User-Agent": UA } });
      const tx = await ra.text();
      try { j = JSON.parse(tx); } catch { console.log("Commons pediu calma, esperando…"); await espera(8000 * (t + 1)); }
    }
    if (!j) { falhas.push(`${f}: Commons não respondeu`); continue; }
    const pg = Object.values(j.query?.pages ?? {})[0];
    const info = pg?.imageinfo?.[0];
    if (!info) { falhas.push(`${f}: não existe no Commons`); continue; }
    const url = info.thumburl || info.url;
    let r;
    for (let t = 0; t < 4; t++) { r = await fetch(url, { headers: { "User-Agent": UA } }); if (r.status !== 429) break; await espera(8000 * (t + 1)); }
    if (!r.ok) { falhas.push(`${f}: HTTP ${r.status}`); continue; }
    const buf = Buffer.from(await r.arrayBuffer());
    await sharp(buf).rotate().resize({ width: 720, height: 720, fit: "inside", withoutEnlargement: true }).webp({ quality: 76 }).toFile(destino);
    ok++; console.log("ok", f, "->", destino);
    await espera(2500);
  } catch (e) { falhas.push(`${f}: ${e.message}`); }
}
console.log(`\n${ok} de ${nomes.length} fotos no repositório.`);
if (falhas.length) console.log("Faltaram:\n" + falhas.join("\n"));
