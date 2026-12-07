# Ramo: instalacao

Agente: instalador · Caderno: `cadernos/instalacao.md`

**Gatilho:** "instala", "configura", "primeira vez", "nova rede", "novo canal".

**Ler antes (só isto):** `conhecimento/ferramentas.md`, `conhecimento/redes.md`.

Questionário: uma pergunta por vez, em linguagem simples. Resposta que falta não se inventa.

**Script:** `scripts/instalar.mjs`. Tudo o que a pessoa responde vai para `dados/config.json`; nada fica no código.
- `conferir`: ferramentas (passo 1).
- `pergunta` → perguntar à pessoa → `responder <campo>=<valor>`, até `{"fim":true}` (passos 2, 3, 4 e 7). Quem prefere o terminal: `questionario`.
- `pastas`: cria as pastas de cada canal e o `CANAL.md`, gerado do config.
- `estado`: passo 9.

## Passos
1. **Ferramentas.** Conferir cada linha de `conhecimento/ferramentas.md`. O que faltar: dizer o que é, de onde vem e pedir ok antes de instalar.
   - **O que não pode vir no pacote** (linhas "baixado na instalação" em `TERCEIROS.md`, hoje o content-principles): mostrar o link, avisar que é de outro autor, sem licença de redistribuição, e com o ok da pessoa baixar do repositório original para a pasta de skills dela: `git clone --depth 1 https://github.com/aiwithremy/content-principles "<pasta de skills>/content-principles"`. Falhou: seguir sem essa parte e avisar.
2. **Redes e agenda.** Perguntar: canais, redes de cada canal, dias, horários e a mistura de formatos (reels, carrosséis, posts). Preencher uma cópia de `modelos/CANAL.md` por canal.
3. **Pasta de trabalho.** Propor `Área de Trabalho\Speed Editor\`, com uma subpasta por canal (`identidade/`, `pecas/`, `fila/`). Com o ok, gravar o caminho em `dados/config.json` (`python -I scripts/lugar.py config`, chave `trabalho`) e criar as pastas pelo `lugar.py`.
4. **Perfil do Chrome só para as redes.** Pedir permissão. Criar o perfil e um atalho na Área de Trabalho. A pessoa entra em uma conta por vez; senha e código são dela. Conferir o handle na tela e anotar no `CANAL.md` Gravar o nome da pasta do perfil em `dados/config.json` (chave `chrome`): o app abre nele.
5. **App Speed Post** (`app/LEIA-ME.md`). Ligar com `node app/speed.mjs ligar abrir=sim`: abre vazio, na tela de boas-vindas. Para cada canal: `node app/speed.mjs conta id=<pasta do canal> nome="<nome público>" redes=ig,tt,yt` (redes: ig, tt, yt, x, th, fb, kw). A tela troca sozinha para a conta. Com o ok da pessoa, criar na Área de Trabalho um atalho para `app/ligar.vbs`.
6. **Identidade visual.** Seguir para `ramos/identidade.md`.
7. **Muse da Meta.** Perguntar se usa. Se sim: pedir o caminho da pasta do Drive da pessoa, gravar em `dados/config.json` (chave `drive`, e em `canais.<id da conta>` o nome, os handles conferidos, quem aprova e a chamada, no formato do cabeçalho de `scripts/entregar.mjs`), criar a pasta-fila (protocolo, PORTARIA, LOG-GERAL, MAPA, INDICE-GERAL, `_modelos/`, `canais/<canal>/`), com um `PORTARIA.md` (porteiro) em cada pasta de organização, cada um com livro de entrada: data, hora, ID do agente, por onde passou, o que fez e o que ficou pendente e entregar o bloco de comando para colar no Muse, em branco para ela preencher (etapa 5 do projeto). Se não: a entrega vai pelo app.
8. **Chave do Gemini.** Mostrar o caminho para criar a chave no site do Google AI Studio. A pessoa cola a chave na variável de usuário `GEMINI_API_KEY` (passo a passo do Windows); eu só confiro se a variável existe. Sem chave: voz pelo edge-tts.
9. **Conferir:** `dados/config.json` com `trabalho` (e `drive`, se usa Muse), um `CANAL.md` por canal com handles conferidos, e nenhum segredo em arquivo.

**Depois:** `ramos/identidade.md`.
