# Ramo: piloto

Agente: produtor · Caderno: `cadernos/piloto.md`

**Gatilho:** "estilo novo", "piloto", "faz um vídeo como este", primeira peça de um formato.

**Ler antes (só isto):** `IDENTIDADE.md` do canal, `modelos/ROTEIRO.md`, `modelos/LEGENDA.md`.

O piloto aprovado vira molde. Toda peça seguinte do mesmo estilo nasce dele (`ramos/lote.md`).

## Passos
1. **Espaço.** Um reel usa uns 100 MB e o render pede folga: com menos de 5 GB livres, avisar antes.
2. **Referência.** Vídeo que a pessoa mandou: decompor com `reverse-any-video`. Estilo conhecido: `style-sampling`. Filme de produto: `video-decompiler`. Anotar no roteiro o que se copia (ritmo, cortes, tipo de gancho) e o que é próprio do canal.
3. **Hermes: roteiro (obrigatório).** Ler `hermes/SKILL.md` e o perfil do canal (`HERMES-PERFIL.md`; campo vazio = perguntar e gravar). O Hermes entrega: conceito, 10 ganchos com os 3 melhores, roteiro cena a cena com beat map (gancho 0–2s, prova, método, resultado, chamada, loop) e texto na tela. Apoio: `viral-hooks` e `viral-short-form`. Ordem: dor concreta -> virada -> o que tem -> como é fácil -> chamada. Fechar com `humanizer-pt-br`. Preencher `ROTEIRO.md` (tipo `peca`). **Roteiro aprovado pela pessoa antes de gravar.**
4. **Imagem.** Gravar ou montar as telas em 1080×1920. Todo toque: tela inteira -> zoom no ponto -> cursor e clique -> tela inteira. Dado fictício completo e coerente, nada de texto de modelo.
5. **Voz.** Gemini TTS pela `media-use` (Aoede ou Fenrir; direção de interpretação no `style`); sem chave, edge-tts. Uma geração por vídeo, cortada nos silêncios entre frases.
6. **Montagem.** HyperFrames (`hyperframes`, `hyperframes-cli`; blocos prontos em `hyperframes-registry`). Legenda = roteiro, com o tempo de cada palavra pelo Whisper.
7. **Som.** SFX Kit em cada animação, música baixa por baixo da voz, nada em cima da fala.
8. **Hermes: texto e capa (obrigatório).** Com o vídeo pronto, o Hermes entrega em cada rede ativa: gancho, título (onde existir), legenda ou descrição, hashtags na quantidade da rede, chamada antes das hashtags, comentário fixado, texto alternativo e o prompt de capa. Grava no `LEGENDA.md`.
9. **Conferência (passa com 90%; até 3 rodadas, corrigindo só o item que falhou):**
   - `check` do HyperFrames sem erro e quadros olhados nos toques e no último segundo;
   - volume medido com `ffmpeg -af ebur128=peak=true`;
   - Whisper no MP4 final; trecho estranho: ouvir o trecho isolado antes de mexer;
   - primeiro quadro bom (vira capa);
   - legenda por rede no `LEGENDA.md`, feita pelo Hermes (passo 8), dentro dos limites de `conhecimento/redes.md`.
10. **Aprovação.** Entregar no app (`ramos/aprovacao.md`). Aprovado: copiar a pasta para `_moldes/<estilo>` (tipo `molde`), sem os MP4, com a ficha do que foi escolhido.

**Depois:** `ramos/aprovacao.md`.
