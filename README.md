# Vencimentos COBEB — Gestão de Shelf

Arquivo único `index.html`. Dentro do claude.ai usa o banco do artifact; fora dele usa o Supabase
(tabela `venc_dados` + Supabase Auth). Preparação do banco: `supabase_setup.sql`.

## Onde roda

- **VM da Cobeb** `172.16.3.247`, em container: stack "vencimentos" no dockhand (`http://172.16.3.247:3000`), um
  nginx entregando o `index.html` (`Dockerfile`, `docker/nginx.conf`, `docker-compose.yml`; porta `8210` por padrão).
  O nginx também repassa `/api/leitura/` ao painel de Estoque (`estoque.cobeb.com.br`), o que só funciona aqui.
  Banco e login continuam no Supabase, fora da VM.
- **Endereço** em `*.cobeb.com.br`, pelo portal da TI: [confirmar com o Lucas].
- **Publicar**: o `pull_policy: build` do compose faz o Git deploy do dockhand reconstruir a imagem (não remover).
  Se o deploy é sozinho depois do merge ou precisa de clique em Git deploy: [confirmar com o Lucas].
- **GitHub Pages**: a versão anterior deste README dizia que, fora do claude.ai, o app rodava no GitHub Pages. O Pages
  ainda está ligado, publicando o `main` (`https://gestao-cobeb.github.io/vencimentos-cobeb/`). Se ele ainda é usado
  pelo time ou pode ser desligado: [confirmar com o Lucas].
