# Speed Post: o app local da skill speedpost

Tela de aprovação e agenda das peças que a skill cria. Roda só neste computador, em `http://localhost:5188`.

**Primeira vez:** o app abre vazio, com a tela de boas-vindas. O botão "Começar o questionário" abre o Claude Code
com o pedido pronto. O questionário (`ramos/instalacao.md`) cadastra cada canal como uma conta:
`node speed.mjs conta id=meu-canal nome="Meu Canal" redes=ig,tt,yt`.

- **Ligar:** `node speed.mjs ligar abrir=sim`, ou o atalho `ligar.vbs` (o questionário cria um na Área de Trabalho, se a pessoa quiser).
- **Navegador:** se `dados/config.json` da skill tiver `chrome` (nome do perfil do Chrome das redes), a tela abre nele; senão, no navegador padrão.
- **Dados:** `app/dados/banco.json`, com cópia diária em `app/dados/copias` (14 últimas). Uploads da tela em `app/dados/midia`. Fica fora do git. Não apague `dados`.
- **Mídia sem cópia:** o app lê só da pasta de trabalho (`trabalho` no config) e da pasta do Drive (`drive`).
- **Ciclos planejados:** `<trabalho>/<canal>/pacotes/CICLO-NN-tema/LEIA-ME.md`, com a tabela das peças.
- **Comandos da skill:** `node speed.mjs ajuda`.
- **Código:** `servidor/` (backend), `src/` (tela), `src/dados/regras.ts` e `agenda.ts` (regras dos dois).
  Precisa do Node 24+. `npm install` só para mexer no código; `npm test`, `npm run build`. O `dist/` já vem pronto.
- **Variáveis:** `SPEED_PORTA` (porta), `SPEED_DADOS` (pasta dos dados), `SPEED_TRABALHO` e `SPEED_ARQUIVO` (sobrepõem o config).
- **Trocar o nome:** `src/config/marca.ts`.
