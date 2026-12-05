# Ferramentas: o que precisa e como conferir

O instalador confere o que falta. O que já vem em `vendor/` (ver `TERCEIROS.md`) não se baixa de novo.

| Ferramenta | Para quê | Como conferir |
|---|---|---|
| Skills de vídeo do Claude Code: hyperframes, hyperframes-cli, hyperframes-registry, media-use, reverse-any-video, style-sampling, video-decompiler | montar, checar e renderizar; mídia e voz; copiar estilo | aparecem na lista de skills da sessão |
| motion-graphics, remotion (opcionais) | peças curtas, Remotion | lista de skills |
| viral-hooks, viral-short-form, viral-instagram-reels, viral-captions-and-ctas | gancho, roteiro, legenda (MIT) | vêm em vendor/vyral-content-skills; instalar como skills com ok da pessoa |
| content-principles (opcional) | roteiro pensando em quem assiste | não vem no pacote (sem licença): oferecer instalar do repositório original github.com/aiwithremy/content-principles, com ok da pessoa |
| OpenMontage (opcional, AGPL-3.0) | produção de vídeo por agentes | vem em vendor/openmontage; usar só pela linha de comando, nunca importar nem editar |
| FFmpeg | converter, cortar, medir volume | `ffmpeg -version` |
| whisper.cpp + modelo small | tempo das palavras e conferência da fala | `whisper-cli --help` |
| SFX Kit (CC0) | efeito sonoro de cada animação | vem em vendor/sfx-kit (`sounds.json`) |
| earshot (opcional) | gerar e escutar som | vem em vendor/earshot; instalar com pip a partir da pasta; `python -m earshot --help` |
| Gemini TTS | voz (padrão: Aoede e Fenrir) | variável `GEMINI_API_KEY` existe (nunca mostrar o valor) |
| edge-tts (alternativa) | voz sem chave | `edge-tts --list-voices` |
| Node.js e Python 3.9+ | scripts e app | `node -v`, `python --version` |
