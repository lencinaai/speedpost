"""Gera INDICE.md em cada pasta de docs/pastas.json e o da raiz.
Não sobrescreve índice escrito à mão (sem a marca GERADO)."""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
MARCA = '<!-- GERADO por scripts/indices.py; editar docs/pastas.json -->'


def gravar(arq, linhas):
    if arq.exists() and MARCA not in arq.read_text(encoding='utf-8'):
        return
    arq.write_text('\n'.join(linhas) + '\n', encoding='utf-8')


def main():
    pastas = json.loads((RAIZ / 'docs' / 'pastas.json').read_text(encoding='utf-8'))
    for nome, serve in pastas.items():
        d = RAIZ / nome
        d.mkdir(exist_ok=True)
        # em dados/ nome de arquivo pode ser pessoal: listar só subpastas
        itens = sorted(x.name + ('/' if x.is_dir() else '') for x in d.iterdir()
                       if x.name not in ('INDICE.md', '__pycache__') and (nome != 'dados' or x.is_dir()))
        gravar(d / 'INDICE.md', [f'# {nome}', '', MARCA, '', f'**Para que serve:** {serve}', ''] + [f'- `{i}`' for i in itens])
    gravar(RAIZ / 'INDICE.md', ['# Mapa de pastas', '', MARCA, '', 'Entrada: `SKILL.md` -> ramo -> o que o ramo mandar.', '',
                                '| Pasta | O que guarda |', '|---|---|'] + [f'| `{n}/` | {s} |' for n, s in pastas.items()])
    print('índices ok')


if __name__ == '__main__':
    main()
