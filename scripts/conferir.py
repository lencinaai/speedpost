"""Conferidor da estrutura. Sai com 1 se houver ERRO (o pre-commit bloqueia)."""
import json, re, subprocess, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
LIMITE = 5 * 2**20
CITA = re.compile(r'`((?:ramos|cadernos|conhecimento|scripts|docs|hooks|testes|hermes|modelos)/[^`\s]+)`')
# ramos de criação: o Hermes é obrigatório (texto, capa e auditoria)
COM_HERMES = ('piloto', 'lote', 'metricas')


FORA = {'.git', 'grafo', '__pycache__', 'node_modules'}
# dados/ (raiz e app/dados) é estado vivo, fora do git; app/src/dados é código e entra na varredura
FORA_RAIZ = {('dados',), ('app', 'dados')}
SEGREDO = re.compile(r'[A-Za-z]:[\\/]+Users[\\/]+\w|/home/\w|[\w.+-]+@[\w-]+\.[a-z]{2,}'
                     r'|AIza[\w-]{35}|_API_KEY\s*[=:]\s*["\']?[\w-]{16,}', re.I)
# vendor/ = terceiros intactos: e-mail e caminho de autor são deles; lá só chave real e nomes privados
CHAVE = re.compile(r'AIza[\w-]{35}|-----BEGIN [A-Z ]*PRIVATE KEY-----|sk_live_\w{10}')


def pessoal(raiz):
    """Caminho de usuário, e-mail, chave e os nomes de dados/nomes-privados.txt (fora do git)."""
    lista = raiz / 'dados' / 'nomes-privados.txt'
    nomes = [n.strip().lower() for n in lista.read_text(encoding='utf-8').splitlines() if n.strip()] if lista.exists() else []
    erros = []
    for arq in raiz.rglob('*'):
        partes = arq.relative_to(raiz).parts
        if not arq.is_file() or FORA & set(partes) or partes[:1] in FORA_RAIZ or partes[:2] in FORA_RAIZ:
            continue
        try:
            texto = arq.read_text(encoding='utf-8')
        except (UnicodeDecodeError, OSError):
            continue
        rel = arq.relative_to(raiz).as_posix()
        padrao = CHAVE if rel.startswith('vendor/') else SEGREDO
        # exceção só para o titular: linha de Copyright do LICENSE e linha "Autor:" do LEIA-ME
        livre = {'LICENSE': 'Copyright (c)', 'LEIA-ME.md': 'Autor:'}.get(rel)
        checar = '\n'.join(l for l in texto.splitlines() if not (livre and l.startswith(livre)))
        if padrao.search(texto) or any(n in checar.lower() for n in nomes):
            erros.append(f'dado pessoal ou segredo em: {rel}')
    return erros


def conferir(raiz=RAIZ):
    erros = []
    ler = lambda p: p.read_text(encoding='utf-8')
    for nome in json.loads(ler(raiz / 'docs' / 'pastas.json')):
        if not (raiz / nome / 'INDICE.md').exists():
            erros.append(f'pasta sem INDICE.md: {nome}')
    donos = set(json.loads(ler(raiz / 'docs' / 'ramos.json')))
    ramos = {p.stem for p in (raiz / 'ramos').glob('*.md') if p.name != 'INDICE.md'}
    erros += [f'ramo sem dono em docs/ramos.json: {r}' for r in sorted(ramos - donos)]
    erros += [f'dono sem arquivo de ramo: {r}' for r in sorted(donos - ramos)]
    skill = ler(raiz / 'SKILL.md')
    for r in sorted(ramos):
        if f'ramos/{r}.md' not in skill:
            erros.append(f'ramo fora do roteador: {r}')
        topo = ler(raiz / 'ramos' / f'{r}.md')[:300]
        if 'Agente: ' not in topo or 'Caderno: ' not in topo:
            erros.append(f'ramo sem Agente/Caderno no topo: {r}')
        if r in COM_HERMES and '`hermes/SKILL.md`' not in ler(raiz / 'ramos' / f'{r}.md'):
            erros.append(f'ramo de criação sem o Hermes: {r}')
    for doc in [raiz / 'SKILL.md', *(raiz / 'ramos').glob('*.md'), *(raiz / 'conhecimento').glob('*.md')]:
        for c in CITA.findall(ler(doc)):
            if not re.search(r'[<>{}*]', c) and not (raiz / c).exists():
                erros.append(f'caminho citado não existe: {doc.name} -> {c}')
    erros += pessoal(raiz)
    git = subprocess.run(['git', 'ls-files', '-z'], cwd=raiz, capture_output=True)
    for f in git.stdout.decode('utf-8', 'replace').split('\0'):
        if f and (raiz / f).is_file() and (raiz / f).stat().st_size > LIMITE:
            erros.append(f'arquivo acima de 5 MB no git: {f}')
    return erros


if __name__ == '__main__':
    e = conferir()
    for x in e:
        print('ERRO', x)
    print(f'RESUMO: {len(e)} erro(s)')
    sys.exit(1 if e else 0)
