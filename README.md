# Vencimentos COBEB — Gestão de Shelf

Arquivo único `index.html`. Dentro do claude.ai usa o banco do artifact; fora dele (GitHub Pages) usa o Supabase
(tabela `venc_dados` + Supabase Auth). Preparação do banco: `supabase_setup.sql`.

## Dados de referência (fora do HTML)

O repositório é público, então o `index.html` não traz mais dados reais. Depois do login o painel lê do banco
(`venc_dados`) estes documentos:

| Caminho                   | Conteúdo                                                        | Obrigatório |
|---------------------------|-----------------------------------------------------------------|-------------|
| `referencia/params`       | catálogo 01.11 por código (descrição, embalagem, cx/pallet, hl) | sim         |
| `referencia/venda`        | venda (hl) do mês por `Base‖código` (`{mes, dias, vendas}`)     | sim         |
| `referencia/layoutSeed`   | layout de endereços e contagens iniciais (`{lay, dias}`)        | sim         |
| `referencia/contagemSeed` | contagem inicial gravada uma vez em `contagensHistorico`        | não         |

Se algum obrigatório faltar, o painel abre do mesmo jeito e avisa na tela.

**Carga (uma vez, antes de publicar esta versão)** — rodar numa máquina com Node 18+, fora da VM:

```sh
# 1. Gerar, FORA da pasta do repositório, o index.html antigo que ainda tem os dados embutidos
git show b68fe80:index.html > ../index_com_dados.html
# 2. Conferir o que será gravado (não grava nada, não imprime os dados)
node scripts/carregar_referencia.mjs --html ../index_com_dados.html
# 3. Gravar (a chave de serviço fica só na variável de ambiente; nunca comitar)
SUPABASE_URL=https://<projeto>.supabase.co SUPABASE_SERVICE_ROLE_KEY=<chave> \
  node scripts/carregar_referencia.mjs --html ../index_com_dados.html --aplicar
# 4. Apagar ../index_com_dados.html
```

Para atualizar a referência depois, use `--json <pasta>` com `params.json`, `venda.json`, `layoutSeed.json`
(e, se quiser, `contagemSeed.json`) numa pasta fora do Git.
