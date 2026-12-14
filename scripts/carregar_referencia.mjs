#!/usr/bin/env node
// Carga dos dados de referência do painel no Supabase (tabela venc_dados, caminhos referencia/*).
//
// Os dados reais (catálogo 01.11, venda do mês por base/SKU, contagem inicial e layout de endereços)
// saíram do index.html, que fica num repositório público. O painel passou a lê-los do banco depois
// do login. Este script grava esses dados no banco a partir de uma das fontes:
//
//   --html <arquivo>   um index.html ANTIGO, que ainda tem os dados embutidos. Exemplo (gere o arquivo
//                      FORA da pasta do repositório):
//                        git show b68fe80:index.html > ../index_com_dados.html
//   --json <pasta>     uma pasta (fora do Git) com params.json, venda.json, layoutSeed.json e,
//                      se houver, contagemSeed.json. Use para atualizar a referência no futuro.
//
// Sem --aplicar, só mostra o que seria gravado (contagens, sem imprimir os dados).
// Com --aplicar, grava (upsert) usando as variáveis de ambiente:
//   SUPABASE_URL               ex.: https://<projeto>.supabase.co
//   SUPABASE_SERVICE_ROLE_KEY  chave de serviço (ignora o RLS). Nunca comite nem cole em chat.
// Opcional: --salvar-json <pasta> grava os JSON extraídos do HTML nessa pasta (fora do Git).
//
// Exemplos:
//   node scripts/carregar_referencia.mjs --html ../index_com_dados.html
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/carregar_referencia.mjs --html ../index_com_dados.html --aplicar

import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (nome) => { const i = args.indexOf(nome); return i >= 0 ? args[i + 1] : null; };
const aplicar = args.includes("--aplicar");
const htmlArq = opt("--html");
const jsonDir = opt("--json");
const salvarDir = opt("--salvar-json");

function falhar(msg) { console.error("Erro: " + msg); process.exit(1); }

function extrairDoHtml(arq) {
  const s = fs.readFileSync(arq, "utf8");
  const bloco = (id) => {
    const m = s.match(new RegExp('<script type="application/json" id="' + id + '">([\\s\\S]*?)</script>'));
    return m ? JSON.parse(m[1]) : null;
  };
  let layoutSeed = null;
  const ml = s.match(/var ML_SEED = (\{"lay":.*\});\s*$/m);
  if (ml) layoutSeed = JSON.parse(ml[1]);
  return {
    params: bloco("params-ref-data"),
    venda: bloco("venda-ref-data"),
    contagemSeed: bloco("seed-contagem-data"),
    layoutSeed,
  };
}

function lerDaPasta(dir) {
  const ler = (n) => { const f = path.join(dir, n + ".json"); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null; };
  return { params: ler("params"), venda: ler("venda"), contagemSeed: ler("contagemSeed"), layoutSeed: ler("layoutSeed") };
}

function resumo(nome, d) {
  if (!d) return nome + ": (ausente)";
  if (nome === "params") return "params: " + Object.keys(d).length + " códigos";
  if (nome === "venda") return "venda: mês " + d.mes + ", " + d.dias + " dias, " + Object.keys(d.vendas || {}).length + " pares base/código";
  if (nome === "contagemSeed") return "contagemSeed: base " + d.base + ", " + ((d.rows || []).length) + " linhas";
  if (nome === "layoutSeed") return "layoutSeed: " + Object.keys(d.lay || {}).length + " layouts, " + Object.keys(d.dias || {}).length + " dias de contagem";
  return nome;
}

if (!!htmlArq === !!jsonDir) falhar("informe --html <arquivo> ou --json <pasta> (um dos dois).");
const dados = htmlArq ? extrairDoHtml(htmlArq) : lerDaPasta(jsonDir);
for (const n of ["params", "venda", "layoutSeed"]) if (!dados[n]) falhar("não achei '" + n + "' na fonte informada.");
for (const n of Object.keys(dados)) console.log("  " + resumo(n, dados[n]));

if (salvarDir) {
  fs.mkdirSync(salvarDir, { recursive: true });
  for (const [n, d] of Object.entries(dados)) if (d) fs.writeFileSync(path.join(salvarDir, n + ".json"), JSON.stringify(d));
  console.log("JSON salvos em " + salvarDir + " (mantenha fora do Git).");
}

if (!aplicar) { console.log("Simulação: nada gravado. Use --aplicar para gravar no Supabase."); process.exit(0); }

const url = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const chave = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
if (!url || !chave) falhar("defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente.");

const agora = new Date().toISOString();
const linhas = Object.entries(dados).filter(([, d]) => d).map(([n, d]) => ({ path: "referencia/" + n, data: d, updated_at: agora }));
const r = await fetch(url + "/rest/v1/venc_dados?on_conflict=path", {
  method: "POST",
  headers: {
    apikey: chave,
    Authorization: "Bearer " + chave,
    "Content-Type": "application/json",
    Prefer: "resolution=merge-duplicates,return=minimal",
  },
  body: JSON.stringify(linhas),
});
if (!r.ok) falhar("Supabase respondeu " + r.status + ": " + (await r.text()).slice(0, 300));
console.log("Gravado: " + linhas.map((l) => l.path).join(", "));
