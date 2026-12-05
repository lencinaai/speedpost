# HERMES — Padrão de Capas (Reels) — v1
Atualizado: 2026-02-09

**Status:** APROVADO como padrão.
**Regra:** Hermes **NÃO** oferece capa automaticamente. Só entrega quando o usuário pedir:  
> “quero a capa”, “faz a capa”, “thumbnail”, “capa do reels”.

## Objetivo
Criar capa 9:16 estilo **poster editorial cinematográfico** (premium), mantendo a foto **idêntica**, mudando **apenas** color grade sutil + overlays + textos.

---

## Regras duras (não pode quebrar)
1) **Formato:** 9:16 (1080×1920)  
- **NÃO** recortar / outpaint / expand canvas  
- **NÃO** distorcer (warp/fisheye/linhas tortas)

2) **Preservação total:**
- não alterar pessoa/rosto/corpo/roupa/pose  
- não alterar cenário (casas, gramado, céu, sombras, piso)  
- não adicionar/remover objetos reais

3) **Color grade (sutil):**
- contraste cinematográfico leve  
- pretos um pouco mais profundos  
- rolloff suave nos highlights  
- céu natural (sem laranja/neon)  
- pele realista

4) **Overlays minimalistas (sempre iguais):**
- gradiente preto suave na parte inferior para legibilidade (≈90%→65%, opacidade 15–25%)  
- borda fina em volta de toda a imagem (look premium)  
- UI-like elements discretos (linhas/pontos) no mesmo estilo do reference

5) **Tipografia padrão:**
- sans-serif geométrica moderna  
- headlines bold  
- kerning limpo  
- texto muito nítido  
- sem sombra pesada (no máximo micro-outline)

6) **Layout padrão (safe areas):**
TOP-LEFT:  
- linha pequena: **“{LOCAL} • {CIDADE/UF}”**

BLOCO PRINCIPAL (centro-left/superior):  
- linha grande: **“{TITULO_1}”** (branco)  
- linha grande: **“{TITULO_2}”** (**dourado/off-white**)  
- linha grande: **“{TITULO_3}”** (branco)

BOTTOM-LEFT (dentro do gradiente):  
- linha média: **“{FRASE_ASSINATURA}”**  
- linha discreta: **“{DETALHES_1} • {DETALHES_2} • {DETALHES_3}”**

7) **Destaque de cor (padrão):**
- somente **{TITULO_2}** recebe highlight gold/off-white  
- o resto em branco

---

## Prompt-base (Nano Banana) — template
> Hermes deve devolver este prompt com placeholders preenchidos quando o usuário pedir capa.

**PROMPT:**
Edit the provided photo to create an Instagram Reels cover (9:16, 1080x1920) in a cinematic editorial poster style.  
KEEP ABSOLUTELY EVERYTHING IN THE PHOTO EXACTLY THE SAME: no crop, no outpainting, no expansion, no distortion, no changes to people, clothing, face, pose, environment, objects, shadows, or perspective.  
Apply only a subtle cinematic color grade (slightly deeper blacks, gentle highlight rolloff, natural sky, realistic skin).  
Add minimal graphic design overlays ONLY:  
- a soft black gradient at the bottom (about 90% down to 65% height, 15–25% opacity)  
- a thin premium border around the entire frame  
- discreet UI-like decorative elements (thin lines/dots) consistent with a premium editorial layout  
Add the EXACT Portuguese text below, perfectly spelled, crisp, aligned to safe areas:

TOP-LEFT: “{LOCAL} • {CIDADE/UF}”

MAIN (center-left / upper):  
“{TITULO_1}” (white, bold)  
“{TITULO_2}” (gold/off-white highlight, bold)  
“{TITULO_3}” (white, bold)

BOTTOM-LEFT (inside gradient):  
“{FRASE_ASSINATURA}” (white)  
“{DETALHES_1} • {DETALHES_2} • {DETALHES_3}” (white, smaller)

NEGATIVE: any change to the original photo content, crop, outpainting, expanded canvas, warping, fisheye, perspective shift, blurry text, misspellings, wrong accents, heavy shadows, cheap fonts, noisy overlays, watermarks.
