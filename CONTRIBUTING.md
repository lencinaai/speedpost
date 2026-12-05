# Como contribuir

Obrigado por querer ajudar o speedpost. Todo pull request é revisado e só entra com a
aprovação do mantenedor.

## Passo a passo

1. **Abra uma issue antes.** Conte o erro ou a ideia e espere a conversa. Assim ninguém
   perde tempo com algo que não vai entrar.
2. **Faça um fork** do repositório e clone o seu fork.
3. **Ligue o hook** uma vez no clone: `git config core.hooksPath hooks`.
4. **Crie uma branch** com nome curto: `git checkout -b corrige-limite-do-x`.
5. **Mude só o que a issue pede.** Ramo novo = arquivo em `ramos/`, linha no roteador do
   `SKILL.md`, linha em `docs/ramos.json` e caderno em `cadernos/`.
6. **Rode antes de mandar:**
   - `python -I scripts/indices.py`
   - `python -I scripts/conferir.py` (tem que terminar com 0 erro)
   - `python -I testes/test_esqueleto.py` (tem que terminar com OK)
7. **Abra o pull request** para a branch `main`, preencha o modelo e cite a issue.

## Regras

- **Nada pessoal:** nome, e-mail, telefone, handle, caminho do seu computador, texto ou
  peça do seu canal. Use dado fictício e identificado como exemplo.
- **Nenhuma chave ou senha**, nem de teste. Chave fica em variável de ambiente.
- **Só código próprio ou com licença compatível com MIT** (MIT, BSD, Apache-2.0, CC0,
  domínio público). Todo código de terceiro entra com a licença e o crédito originais e
  uma linha em `TERCEIROS.md`. Código sem licença, GPL ou AGPL não entra.
- **Arquivo até 5 MB.** Vídeo, áudio e binário ficam fora; o instalador baixa da origem.
- Textos em português do Brasil, curtos e diretos.

Não há checagem automática no GitHub: o conferidor e os testes rodam na sua máquina (passo 6)
e o hook do passo 3 roda os dois a cada commit. Pull request sem eles passando não entra.
