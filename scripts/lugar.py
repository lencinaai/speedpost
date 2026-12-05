"""Onde criar arquivo (fonte única: docs/lugares.json).
Uso: python -I scripts/lugar.py <tipo> campo=valor ...
Tipo com "base" nasce fora da skill: a pasta vem de dados/config.json
({"trabalho": "...", "drive": "..."}), criado pelo ramo instalacao."""
import json, re, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]


def base(nome):
    if not nome:
        return RAIZ
    cfg = RAIZ / 'dados' / 'config.json'
    pasta = json.loads(cfg.read_text(encoding='utf-8')).get(nome) if cfg.exists() else None
    if not pasta:
        raise ValueError(f'base "{nome}" sem pasta em dados/config.json (rodar o ramo instalacao)')
    return Path(pasta)


def caminho(tipo, campos):
    tipos = json.loads((RAIZ / 'docs' / 'lugares.json').read_text(encoding='utf-8'))['tipos']
    if tipo not in tipos:
        raise ValueError(f'tipo desconhecido: {tipo} (acrescentar em docs/lugares.json)')

    def troca(m):
        v = str(campos.get(m.group(1), ''))
        if not v or '..' in v or re.search(r'[\\/:]', v):
            raise ValueError(f'campo {m.group(1)} ausente ou inválido')
        return v
    destino = base(tipos[tipo].get('base')) / re.sub(r'\{(\w+)\}', troca, tipos[tipo]['caminho'])
    destino.parent.mkdir(parents=True, exist_ok=True)
    return destino


if __name__ == '__main__':
    try:
        print(caminho(sys.argv[1], dict(a.split('=', 1) for a in sys.argv[2:])))
    except (ValueError, IndexError) as e:
        sys.exit(f'ERRO: {e}')
