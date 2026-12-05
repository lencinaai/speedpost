"""Grava uma regra aprendida no caderno do ramo.
Uso: python -I scripts/aprender.py <ramo> "<regra curta>"
Recusa ramo inexistente, regra repetida e dado pessoal (e-mail, telefone, CPF e os
nomes listados em dados/nomes-privados.txt, um por linha)."""
import json, re, sys
from datetime import date
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
PESSOAL = r'[\w.+-]+@[\w-]+\.\w+|\d{3}\.?\d{3}\.?\d{3}-?\d{2}|(?:\(?\d{2}\)?[ -]?)?9?\d{4}[ -]?\d{4}'


def aprender(ramo, regra):
    if ramo not in json.loads((RAIZ / 'docs' / 'ramos.json').read_text(encoding='utf-8')):
        return f'RECUSADO: ramo "{ramo}" não existe em docs/ramos.json'
    regra = ' '.join(regra.split())
    if not regra:
        return 'RECUSADO: regra vazia'
    nomes = RAIZ / 'dados' / 'nomes-privados.txt'
    lista = nomes.read_text(encoding='utf-8').splitlines() if nomes.exists() else []
    if re.search(PESSOAL, regra) or any(n.strip() and n.strip().lower() in regra.lower() for n in lista):
        return 'RECUSADO: parece ter dado pessoal; reescrever sem nome nem contato'
    caderno = RAIZ / 'cadernos' / f'{ramo}.md'
    atual = caderno.read_text(encoding='utf-8') if caderno.exists() else f'# Caderno: {ramo}\n\n'
    if any(l.startswith(f'- {regra} (') for l in atual.splitlines()):
        return 'JA ESTAVA'
    caderno.write_text(atual.rstrip('\n') + f'\n- {regra} ({date.today():%d/%m/%Y})\n', encoding='utf-8')
    return 'GRAVADO'


if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    r = aprender(sys.argv[1], ' '.join(sys.argv[2:]))
    print(r)
    sys.exit(1 if r.startswith('RECUSADO') else 0)
