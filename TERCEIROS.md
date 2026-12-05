# Terceiros: licenças e créditos

O código do speedpost é MIT (`LICENSE`). Cada pasta em `vendor/` é de outro autor, foi
copiada do commit indicado, sem alteração (exceção anotada abaixo) e segue a **própria licença**, que está dentro dela.

## vendor/openmontage segue a AGPL-3.0

`vendor/openmontage` é o OpenMontage (github.com/OpenMontageInc/OpenMontage, commit 2e003e6),
sob **GNU AGPL-3.0** (`vendor/openmontage/LICENSE`). O speedpost não importa nem modifica nada
dele: só o chama como programa separado, pela linha de comando. Por isso os dois só estão
agregados no mesmo pacote e o speedpost continua MIT. Quem alterar arquivos dentro de
`vendor/openmontage` passa a distribuir uma versão modificada sob a AGPL-3.0.

**Alteração feita:** os 3 vídeos de demonstração do OpenMontage foram retirados por tamanho
(acima de 5 MB) e estão no repositório original: `assets/signal-from-tomorrow-demo.mp4`,
`.agents/skills/hyperframes-animation/examples/assets/background-tech-data-flow.mp4` e
`.agents/skills/hyperframes-animation/examples/assets/hyperframes-showcase-hypecard.mp4`.
Nenhum outro arquivo foi mudado; a pasta continua sob a AGPL-3.0.

## Tabela

| Item | Origem | Licença | No pacote |
|---|---|---|---|
| speedpost | este repositório | MIT | sim |
| OpenMontage | github.com/OpenMontageInc/OpenMontage @ 2e003e6 | AGPL-3.0 | **dentro**, `vendor/openmontage`, sem os 3 vídeos de demonstração (por tamanho), só por linha de comando |
| earshot | github.com/Leonxlnx/earshot @ 7a7f7c5 (Copyright 2026 Leon Lin) | MIT | **dentro**, `vendor/earshot`, intacto |
| SFX Kit | github.com/wyzowl/sfx-kit @ 92780e7 | CC0 1.0 | **dentro**, `vendor/sfx-kit`, intacto |
| viral-hooks, viral-short-form, viral-instagram-reels, viral-captions-and-ctas | github.com/vyralcontent/content-skills @ 349e495 (Copyright 2026 Vyral) | MIT | **dentro**, `vendor/vyral-content-skills`, com a LICENSE; trechos de propaganda removidos |
| content-principles | github.com/aiwithremy/content-principles | sem licença (todos os direitos reservados) | **baixado na instalação, não incluído**: o instalador mostra o link, avisa que é de outro autor e faz `git clone` do original com o ok da pessoa |
| Bibliotecas do app (React, React DOM, motion, lucide-react, idb-keyval) | npm, listadas em `app/package.json` | MIT; lucide-react ISC; idb-keyval Apache-2.0 | **compiladas** dentro de `app/dist/index.html`; `node_modules` fica fora |
| Hermes | do mantenedor do speedpost | MIT (parte do speedpost) | **dentro**, `hermes/`, versão virgem: sem marca, perfis, hashtags nem Notion do autor; o que era pessoal virou pergunta ao usuário |
| earshot-real-sound, motion-graphics, remotion-best-practices, hyperframes-animation, remotion-to-hyperframes | cópias locais sem licença | conferir na origem | só link até conferir; se a pessoa quiser, baixado na instalação, não incluído |
| hyperframes, hyperframes-cli, hyperframes-registry, media-use, reverse-any-video, style-sampling, video-decompiler | skills do Claude Code | do Claude Code | não copiadas; o instalador confere |
| FFmpeg | ffmpeg.org | LGPL/GPL | só link; o instalador indica |
| whisper.cpp | github.com/ggerganov/whisper.cpp | MIT | só link (binário e modelo grandes) |
| edge-tts | pip | GPL-3.0 | só link; instalado por pip |
| Gemini TTS | API Google | termos do Google | chave da pessoa, em variável de ambiente |
