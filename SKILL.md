---
name: speedpost
description: "speedpost: produção e entrega de vídeos e posts para redes sociais, do piloto ao agendamento. Na primeira vez, faz um questionário (redes, canais, dias, horários, formatos), cria a pasta de trabalho e um perfil do Chrome só para as redes, configura o app Speed Post no computador e, se a pessoa usar o Muse, a fila no Google Drive. Depois cria reels, carrosséis, posts e shorts a partir de um piloto aprovado, manda para aprovação no app, entrega o que foi aprovado e mede em 24h e 7 dias. Ative quando a pessoa disser: configurar o speedpost, criar posts para N dias, fazer um reel, estilo novo de vídeo, piloto, aprovei, subir para o Drive, como foi o post."
---

# speedpost: do roteiro à métrica

Caminho de leitura: este arquivo -> um ramo -> o que o ramo mandar. Nunca ler tudo.
Fluxo: criar -> app (aprovação) -> entrega (Drive/Muse ou app) -> métricas.

## Regras que nunca quebram

1. **Nada é postado nem agendado sem o botão de aprovar no app Speed Post.** Ok só no chat não vale. O ok vale para aquela peça, rede e horário.
2. **Senha, código e captcha são sempre da pessoa.** Nunca digitar, nunca pedir no chat.
3. **Chave só em variável de ambiente** (`GEMINI_API_KEY`). Nunca mostrar, nunca gravar em arquivo.
4. **Toda peça com texto ou capa passa pelo Hermes (`hermes/SKILL.md`) antes de ir para aprovação.** Sem exceção: gancho, roteiro, texto na tela, legenda, título, descrição, hashtags, capa e texto próprio de cada rede, dentro do limite de cada uma (`conhecimento/redes.md`).
5. **Nada igual:** cada peça muda pelo menos 3 pontos em relação à anterior.
6. **Só fica o aprovado.** Tentativa e rascunho vão para a Lixeira, nunca apagados direto.
7. Nunca dizer "pronto" sem ter rodado e conferido.

## Como trabalhar (vale para todo ramo)

1. A frase do pedido escolhe o ramo no roteador. Ler só ele.
2. Ler o ramo = ler o caderno dele (caminho no topo do ramo).
3. Correção ou erro achado: corrigir o resultado, gravar com `python -I scripts/aprender.py <ramo> "<regra>"` e, se o processo mudou, trocar o texto velho do ramo.
4. Criar arquivo = pedir o caminho a `scripts/lugar.py`. Tipo novo entra antes em `docs/lugares.json`.

## Roteador

| A pessoa diz | Ramo | Depois |
|---|---|---|
| "instala", "configura", "primeira vez", "nova rede", "novo canal" | `ramos/instalacao.md` | `identidade` |
| "minha marca", "logo", "cores", "tom", "bio" | `ramos/identidade.md` | `piloto` |
| "estilo novo", "piloto", "faz um vídeo como este" | `ramos/piloto.md` | `aprovacao` |
| "faz N posts", "crie posts para N dias", "completa o dia", "lote" | `ramos/lote.md` | `aprovacao` |
| "roda a fila", "tem ajuste?", "vigia" | `ramos/aprovacao.md` | `entrega` |
| "sobe", "manda pro Drive/Muse", "entrega" | `ramos/entrega.md` | `metricas` (24 h e 7 dias) |
| "como foi", "métricas", "relatório dos posts" | `ramos/metricas.md` | nada automático |

## Cadeia pronta

`instalacao` -> `identidade` -> `piloto` -> `lote` -> `aprovacao` -> `entrega` -> `metricas`
