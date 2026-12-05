# speedpost

Skill para Claude Code que cria, organiza e entrega vídeos e posts para Instagram, Facebook, Threads, TikTok, YouTube, X e Kwai. Questionário de instalação, app local de aprovação, voz com Gemini TTS, montagem com HyperFrames e fila no Google Drive para o Muse publicar.

Autor: Lencina.AI

Licença: MIT (`LICENSE`). Terceiros, licenças e créditos: `TERCEIROS.md`.

**Atenção:** a pasta `vendor/openmontage` é o OpenMontage e segue a **AGPL-3.0**, não a MIT.
O speedpost só o chama pela linha de comando, sem importar nem alterar nada. As outras
pastas de `vendor/` seguem a licença que está dentro de cada uma.

## Hermes: o cérebro do texto

O Hermes (`hermes/`) é a peça que escreve. Toda peça com texto ou capa passa por ele antes
de ir para aprovação, sem exceção. Ele:

- decide roteiro, gancho, texto na tela, legenda, título, descrição e hashtags de cada rede;
- respeita o algoritmo, o formato e o limite de caracteres de cada uma (X 280, Threads 500...);
- nunca repete o mesmo texto entre redes e põe a chamada para comentário antes das hashtags;
- pica o vídeo em cortes (MASTER + cortes D1–Dn, com IN/OUT);
- escreve o prompt de capa;
- audita o que rendeu em 24h e 7 dias: Keep, Scale (3 variações do vencedor) ou Kill (causa e correção).

Ele não tem marca própria. Na primeira vez, pergunta à pessoa marca, público, perfis,
chamadas, tom e hashtags, e grava no perfil do canal (`modelos/HERMES-PERFIL.md`).
Ligações: ramos `piloto` e `lote` (roteiro, texto e capa) e `metricas` (auditoria). O
conferidor barra ramo de criação que não chame o Hermes.

## Primeiro uso
1. Instale a skill no Claude Code e ligue o app: `node app/speed.mjs ligar abrir=sim`.
2. O app abre vazio, na tela de boas-vindas. **O questionário não é respondido no app:** o botão "Começar o questionário" abre uma conversa nova no app do Claude (aba Code) com o pedido pronto, `Use a skill speedpost: configurar o speedpost (questionário de instalação).`, e é só enviar. Pelo terminal, ou se o botão não abrir, use "Copiar o pedido" e cole numa conversa nova.
3. O Claude reconhece o pedido pela skill instalada e faz as perguntas na conversa: redes, canais, dias, horários, formatos, pasta de trabalho, identidade, Muse e chave do Gemini. Ele cria as pastas e o perfil do Chrome e cadastra cada canal no app.
4. As contas aparecem no app sozinhas. Daí em diante: a skill cria, você aprova ou pede ajuste no app.

## Contribuir

Contribuições são bem-vindas. Leia `CONTRIBUTING.md` antes: abra uma issue, trabalhe num fork
e numa branch, rode o conferidor e os testes e mande o pull request. Nada entra sem aprovação
do mantenedor. O conferidor e os testes rodam na máquina de quem contribui.

---

# Esqueleto de skill com roteador, mapas e grafo

Precisa de Python 3.9+ e git. Sem bibliotecas externas.

## Começar
    git init
    git config core.hooksPath hooks
    git update-index --chmod=+x hooks/pre-commit   (depois do primeiro git add, fora do Windows)
    python -I scripts/indices.py
    python -I scripts/conferir.py
    python -I scripts/grafo.py        (abrir grafo/grafo.html)
    node app/speed.mjs ligar abrir=sim (app de aprovação, Node 24+; abre vazio, com boas-vindas e o questionário)

## Adaptar, nesta ordem
1. `SKILL.md`: nome, descrição, regras e roteador (procure TROCAR).
2. `ramos/`: troque os três exemplos pelos seus. Ramo novo = arquivo, linha no roteador, linha em `docs/ramos.json` e caderno.
3. `docs/pastas.json`: pasta nova entra aqui antes.
4. `docs/lugares.json`: um tipo para cada arquivo que seus scripts criam.
5. `docs/ligacoes.json`: o que o código não revela (tarefa agendada, sistema externo).

## Não incluído
Limpeza por retenção, medição de peso das pastas e backup cifrado.
