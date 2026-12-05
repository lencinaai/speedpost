"""Grafo da skill, sem IA. Saída em grafo/: grafo.json, grafo.mmd (Mermaid) e grafo.html.
Ligações: roteia (roteador -> ramo), cita (menciona o caminho), importa (python/js)
e as feitas à mão em docs/ligacoes.json: [{"de": "...", "para": "...", "tipo": "agenda"}].
Tudo o que ele precisa fica dentro do repositório. dados/ não entra."""
import json, re
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
PULAR = {'.git', 'node_modules', '__pycache__', '.venv', 'dados', 'grafo', 'historico', 'vendor'}
TEXTO = {'.md', '.py', '.js', '.json', '.sh', '.ps1'}
IMPORTA = re.compile(r"""^\s*(?:from\s+(\w+)\s+import|import\s+(\w+(?:[ \t]*,[ \t]*\w+)*))|require\(\s*['"](\.[^'"]+)['"]""", re.M)

HTML = """<!doctype html><meta charset="utf-8"><title>Grafo da skill</title>
<style>body{font:14px system-ui;margin:24px}input{width:320px;padding:6px}li{cursor:pointer}small{color:#777}
main{display:flex;gap:32px}ul{padding-left:18px}</style>
<h1>Grafo da skill</h1><input id="q" placeholder="filtrar arquivo">
<main><ul id="l"></ul><section id="d">Clique em um arquivo.</section></main>
<script>const G=__DADOS__,$=i=>document.getElementById(i);
function item(pai,texto,alvo){const li=document.createElement('li');li.textContent=texto;li.onclick=()=>ver(alvo);pai.append(li)}
function ver(n){$('d').textContent='';const h=document.createElement('h2');h.textContent=n;$('d').append(h);
for(const [t,de,para] of [['Aponta para','de','para'],['É apontado por','para','de']]){const s=document.createElement('h3');s.textContent=t;
const u=document.createElement('ul');G.arestas.filter(a=>a[de]===n).forEach(a=>item(u,a.tipo+': '+a[para],a[para]));$('d').append(s,u)}}
function lista(){$('l').textContent='';G.nos.filter(n=>n.includes($('q').value)).forEach(n=>item($('l'),n,n))}
$('q').oninput=lista;lista()</script>
"""


def montar(raiz=RAIZ):
    arqs = {p.relative_to(raiz).as_posix(): p for p in raiz.rglob('*')
            if p.is_file() and p.name != 'INDICE.md' and not PULAR & set(p.relative_to(raiz).parts)}
    arestas = set()
    for nome, p in arqs.items():
        if p.suffix not in TEXTO or nome in ('docs/ligacoes.json', 'docs/ramos.json'):
            continue
        t = p.read_text(encoding='utf-8', errors='replace').replace('\\', '/')
        for outro in arqs:
            if outro != nome and re.search(r'(?<![\w/.-])' + re.escape(outro) + r'(?![\w-])', t):
                arestas.add((nome, outro, 'roteia' if nome == 'SKILL.md' and outro.startswith('ramos/') else 'cita'))
        if p.suffix in ('.py', '.js'):
            for de_py, lista, rel in IMPORTA.findall(t):
                if rel:   # require('./x')
                    cands = [p.parent / rel, p.parent / f'{rel}.js']
                    grupos = [cands]
                else:     # python: mesma pasta ou scripts/
                    grupos = [[p.parent / f'{m.strip()}.py', raiz / 'scripts' / f'{m.strip()}.py']
                              for m in (de_py or lista).split(',')]
                for cands in grupos:
                    alvo = next((c.resolve() for c in cands if c.is_file()), None)
                    if alvo and alvo.is_relative_to(raiz.resolve()):
                        arestas.add((nome, alvo.relative_to(raiz.resolve()).as_posix(), 'importa'))
    for m in json.loads((raiz / 'docs' / 'ligacoes.json').read_text(encoding='utf-8')):
        arestas.add((m['de'], m['para'], m['tipo']))
    nos = sorted(set(arqs) | {x for a in arestas for x in a[:2]})
    return {'nos': nos, 'arestas': [{'de': d, 'para': p, 'tipo': t} for d, p, t in sorted(arestas)]}


def main():
    g = montar()
    saida = RAIZ / 'grafo'
    saida.mkdir(exist_ok=True)
    (saida / 'grafo.json').write_text(json.dumps(g, ensure_ascii=False, indent=1), encoding='utf-8')
    ids = {n: f'n{i}' for i, n in enumerate(g['nos'])}
    mmd = ['flowchart LR'] + [f'  {i}["{n}"]' for n, i in ids.items()] + \
          [f"  {ids[a['de']]} -->|{a['tipo']}| {ids[a['para']]}" for a in g['arestas']]
    (saida / 'grafo.mmd').write_text('\n'.join(mmd) + '\n', encoding='utf-8')
    dados = json.dumps(g, ensure_ascii=False).replace('<', '\\u003c')
    (saida / 'grafo.html').write_text(HTML.replace('__DADOS__', dados), encoding='utf-8')
    print(f"nós: {len(g['nos'])} | ligações: {len(g['arestas'])}")


if __name__ == '__main__':
    main()
