# Ramo: entrega

Agente: entregador · Caderno: `cadernos/entrega.md`

**Gatilho:** "sobe", "manda pro Drive", "manda pro Muse", "entrega", peça aprovada no app.

**Ler antes (só isto):** `conhecimento/redes.md` e o `CANAL.md` (usa o Muse ou não).

## Passos
1. **Só o aprovado no app.** Nada fora da lista de liberados existe para entregar. Vigiar o app em segundo plano com `scripts/vigiar.mjs` (sai quando há pedido, ajuste, aprovação nova ou a fila zera).
2. **Com Muse (pasta-fila no Drive):**
   1. Ler o LOG-GERAL desde a minha última linha: erros e resultados do Muse primeiro.
   2. Uma pasta por post e por rede em `canais/<canal>/fila/AAAA/MM/` (tipo `muse_post`), com `post.json`, `legenda.txt`, `midias/01...` e `capa/` (reel exige capa).
   3. Refazer INDICE, CALENDARIO e INDICE-GERAL; validar E01–E12; marcar `pronto_para_agendamento`; uma linha de upload e uma de validação no LOG-GERAL.
   4. **Porteiro em toda pasta:** cada pasta de organização tem o seu `PORTARIA.md` com livro de entrada (data, hora, ID do agente = nome + identificador da sessão, por onde passou, o que fez, pendente). Quem entra numa pasta, mesmo só para olhar, escreve a sua linha no porteiro dela antes de sair. Pasta nova nasce com porteiro. Pasta de post não tem porteiro próprio: a linha vai no porteiro da pasta do mês, com o nome do post.
   5. Subir tudo o que foi aprovado, na hora, sem esperar pedido: `node scripts/entregar.mjs codigo=<códigos>` faz os passos 2 a 4 (canal, handles, aprovador e chamada vêm de `dados/config.json`; o cabeçalho do script mostra o formato). Conferir a fila com `validar=sim`.
   6. Quem loga, agenda e publica é o Muse com a pessoa. Resultado só se registra quando o `resultado.md` do Muse disser agendado ou publicado.
3. **Sem Muse:** cópia organizada em `fila/<post>/` do canal (tipo `fila`) e a pessoa agenda pelo app ou na rede, no perfil do Chrome das redes.
4. **Conferir:** todo post entregue com linha no LOG (ou na fila local) e no porteiro da pasta do mês, legenda igual à do app, mídias completas.
5. Post já agendado ou publicado não se mexe: correção vira versão nova.

**Depois:** `ramos/metricas.md` em 24 h e em 7 dias.
