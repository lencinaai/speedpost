import datetime, json, shutil, subprocess, sys, tempfile, unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.dont_write_bytecode = True
sys.path.insert(0, str(RAIZ / 'scripts'))
import aprender, conferir, grafo, lugar


class Esqueleto(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp()) / 's'
        shutil.copytree(RAIZ, self.tmp, ignore=shutil.ignore_patterns('.git', 'grafo', '__pycache__', 'vendor'))
        aprender.RAIZ = lugar.RAIZ = self.tmp

    def tearDown(self):
        shutil.rmtree(self.tmp.parent)

    def test_aprender(self):
        ramo = next(p.stem for p in (self.tmp / 'ramos').glob('*.md') if p.name != 'INDICE.md')
        self.assertEqual(aprender.aprender(ramo, 'regra de teste xyz'), 'GRAVADO')
        self.assertEqual(aprender.aprender(ramo, 'regra de teste xyz'), 'JA ESTAVA')
        self.assertIn('RECUSADO', aprender.aprender(ramo, 'ligar para 51 99999-0000'))
        self.assertIn('RECUSADO', aprender.aprender('nao-existe', 'x'))

    def test_lugar(self):
        self.assertTrue(lugar.caminho('log', {'nome': 'a', 'data': '2026-01-01'}).parent.is_dir())
        with self.assertRaises(ValueError):   # base sem dados/config.json
            lugar.caminho('peca', {'canal': 'c', 'post': 'p', 'nome': 'n'})
        (self.tmp / 'dados' / 'config.json').write_text(
            json.dumps({'trabalho': str(self.tmp / 'mesa'), 'drive': str(self.tmp / 'drive')}), encoding='utf-8')
        self.assertEqual(lugar.caminho('peca', {'canal': 'c', 'post': 'p', 'nome': 'n'}), self.tmp / 'mesa' / 'c' / 'pecas' / 'p' / 'n')
        self.assertTrue(str(lugar.caminho('muse_post', {'canal': 'c', 'ano': '2026', 'mes': '01', 'post': 'p', 'nome': 'post.json'})).startswith(str(self.tmp / 'drive')))
        for tipo, campos in (('nada', {}), ('log', {}), ('log', {'nome': '../x', 'data': '1'})):
            with self.assertRaises(ValueError):
                lugar.caminho(tipo, campos)

    def test_conferir_acusa_ramo_solto(self):
        (self.tmp / 'ramos' / 'solto.md').write_text('# x\n', encoding='utf-8')
        self.assertTrue(any('solto' in e for e in conferir.conferir(self.tmp)))

    def test_conferir_exige_hermes(self):
        piloto = self.tmp / 'ramos' / 'piloto.md'
        piloto.write_text(piloto.read_text(encoding='utf-8').replace('`hermes/SKILL.md`', 'hermes'), encoding='utf-8')
        self.assertIn('ramo de criação sem o Hermes: piloto', conferir.conferir(self.tmp))

    def test_conferir_acusa_dado_pessoal(self):
        self.assertEqual(conferir.pessoal(self.tmp), [])
        for texto in ('C:' + '\\Users\\fulano\\x', 'fulano' + '@exemplo.com', 'GEMINI_API_KEY' + '=abcdefghijklmnop1234'):
            (self.tmp / 'conhecimento' / 'vaza.md').write_text(texto, encoding='utf-8')
            self.assertTrue(any('vaza.md' in e for e in conferir.pessoal(self.tmp)), texto)
        (self.tmp / 'conhecimento' / 'vaza.md').write_text('canal Marca Secreta', encoding='utf-8')
        self.assertEqual(conferir.pessoal(self.tmp), [])
        (self.tmp / 'dados' / 'nomes-privados.txt').write_text('marca secreta\n', encoding='utf-8')
        self.assertTrue(any('vaza.md' in e for e in conferir.pessoal(self.tmp)))
        (self.tmp / 'conhecimento' / 'vaza.md').unlink()
        lic = self.tmp / 'LICENSE'   # titular só na linha de Copyright
        lic.write_text('Copyright (c) 2026 Marca Secreta\n', encoding='utf-8')
        self.assertFalse(any('LICENSE' in e for e in conferir.pessoal(self.tmp)))
        lic.write_text('Copyright (c) 2026 Marca Secreta\nfeito por Marca Secreta\n', encoding='utf-8')
        self.assertTrue(any('LICENSE' in e for e in conferir.pessoal(self.tmp)))
        lic.unlink()
        terceiro = self.tmp / 'vendor' / 'outro' / 'LEIA.md'   # e-mail de autor em terceiro: passa
        terceiro.parent.mkdir(parents=True, exist_ok=True)
        terceiro.write_text('autor' + '@exemplo.org', encoding='utf-8')
        self.assertFalse(any('vendor/' in e for e in conferir.pessoal(self.tmp)))
        terceiro.write_text('feito para Marca Secreta', encoding='utf-8')   # nome privado: barra
        self.assertTrue(any('vendor/' in e for e in conferir.pessoal(self.tmp)))

    def test_grafo_roteia(self):
        tipos = {a['tipo'] for a in grafo.montar(self.tmp)['arestas']}
        self.assertTrue({'roteia', 'cita', 'importa'} <= tipos)


@unittest.skipUnless(shutil.which('node'), 'sem node')
class EntregarVigiar(unittest.TestCase):
    """scripts/entregar.mjs e vigiar.mjs com um app falso (app/speed.mjs lê app/estado.json) e um Drive temporário."""
    FALSO = ("import fs from 'node:fs'; const e = JSON.parse(fs.readFileSync(new URL('estado.json', import.meta.url), 'utf8'));"
             "const [c, ...a] = process.argv.slice(2); const id = (a.find(x => x.startsWith('id=')) || '').slice(3);"
             "console.log(JSON.stringify(c === 'iniciar' ? e.iniciar[id] : e[c]));")

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.s = self.tmp / 'skill'
        shutil.copytree(RAIZ / 'scripts', self.s / 'scripts', ignore=shutil.ignore_patterns('__pycache__'))
        (self.s / 'app').mkdir()
        (self.s / 'app' / 'speed.mjs').write_text(self.FALSO, encoding='utf-8')
        (self.s / 'dados').mkdir()
        self.drive = self.tmp / 'drive'
        self.drive.mkdir()
        (self.s / 'dados' / 'config.json').write_text(json.dumps({'drive': str(self.drive), 'canais': {'meu-canal': {
            'nome': 'Meu Canal', 'aprovador': 'Pessoa', 'handles': {'instagram': '@meu', 'x': '@meux'},
            'cta': {'texto': 'Comenta EU.', 'sem': ['youtube']}}}}), encoding='utf-8')
        for n in ('a.png', 'b.png'):
            (self.tmp / n).write_bytes(b'\x89PNG')
        dia = (datetime.date.today() + datetime.timedelta(days=2)).isoformat()
        pac = lambda id, rede, fmt, arqs: {'id': id, 'codigo': 'C01', 'titulo': 'Teste de entrega', 'formato': fmt, 'data': dia, 'hora': '10:00',
                                           'legenda': 'Texto do post.\n\n#Um #dois', 'altTexto': 'Slide 1: a\nSlide 2: b',
                                           'arquivos': [str(self.tmp / a) for a in arqs], 'rede': rede}
        self.estado = {'resumo': {'ajustes': 0, 'pedidos': [], 'semResultado': []},
                       'liberados': [{'id': 'p1', 'codigo': 'C01', 'rede': 'ig'}, {'id': 'p2', 'codigo': 'C01', 'rede': 'x'}],
                       'iniciar': {'p1': pac('p1', 'Instagram', 'Carrossel', ['a.png', 'b.png']), 'p2': pac('p2', 'X', 'Post', ['a.png'])}}
        self.gravar()

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def gravar(self):
        (self.s / 'app' / 'estado.json').write_text(json.dumps(self.estado), encoding='utf-8')

    def rodar(self, script, *a):
        r = subprocess.run(['node', str(self.s / 'scripts' / script), *a], capture_output=True, text=True, encoding='utf-8', timeout=60)
        return r.returncode, r.stdout

    def test_entregar(self):
        cod, out = self.rodar('entregar.mjs', 'codigo=C01')
        self.assertEqual(cod, 0, out)
        self.assertIn('tudo validado', out)
        posts = {p.parent.name.split('_')[2]: json.loads(p.read_text(encoding='utf-8'))
                 for p in self.drive.glob('canais/meu-canal/fila/*/*/*/post.json')}
        self.assertEqual(sorted(posts), ['instagram', 'x'])
        ig, x = posts['instagram'], posts['x']
        self.assertEqual(ig['status'], 'pronto_para_agendamento')
        self.assertEqual(ig['canal']['handles']['instagram'], '@meu')
        self.assertEqual(ig['hashtags'], ['um', 'dois'])
        self.assertEqual(ig['legenda'], 'Texto do post. Comenta EU.')   # corpo de uma linha: chamada na mesma linha
        self.assertEqual(ig['midias']['texto_alternativo'], ['a', 'b'])
        self.assertEqual(ig['aprovacao']['aprovado_por'], 'Pessoa')
        self.assertEqual(x['legenda'], 'Texto do post.\n\nComenta EU.\n\n#Um #dois')
        self.assertIn('| Meu Canal | meu-canal | 2 |', (self.drive / 'INDICE-GERAL.md').read_text(encoding='utf-8'))
        self.assertEqual((self.drive / 'LOG-GERAL.md').read_text(encoding='utf-8').count('| pronto_para_agendamento'), 2)
        mes = next(self.drive.glob('canais/meu-canal/fila/*/*'))
        self.assertIn('pronto_para_agendamento', (mes / 'PORTARIA.md').read_text(encoding='utf-8'))
        self.assertEqual(self.rodar('entregar.mjs', 'validar=sim')[0], 0)
        self.assertIn('JÁ EXISTE', self.rodar('entregar.mjs', 'codigo=C01')[1])   # não sobrescreve

    def test_entregar_sem_config(self):
        (self.s / 'dados' / 'config.json').unlink()
        cod, out = self.rodar('entregar.mjs', 'codigo=C01')
        self.assertEqual(cod, 2)
        self.assertIn('config.json', out)

    def test_vigiar(self):
        cod, out = self.rodar('vigiar.mjs')
        self.assertEqual(cod, 0)
        self.assertIn('APROVADO: 2', out)
        self.estado['liberados'] = []
        self.gravar()
        self.assertIn('FIM', self.rodar('vigiar.mjs')[1])
        self.estado['resumo']['ajustes'] = 1
        self.gravar()
        self.assertIn('AJUSTE: 1', self.rodar('vigiar.mjs')[1])


@unittest.skipUnless(shutil.which('node'), 'sem node')
class Instalar(unittest.TestCase):
    """scripts/instalar.mjs: questionário no terminal (com respostas erradas no meio) até dados/config.json, e o entregar aceita o resultado."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.s = self.tmp / 'skill'
        shutil.copytree(RAIZ / 'scripts', self.s / 'scripts', ignore=shutil.ignore_patterns('__pycache__'))
        (self.s / 'dados').mkdir()
        (self.tmp / 'drive').mkdir()

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def rodar(self, *a, entrada=None):
        r = subprocess.run(['node', str(self.s / 'scripts' / 'instalar.mjs'), *a], input=entrada,
                           capture_output=True, text=True, encoding='utf-8', timeout=60)
        return r.returncode, r.stdout

    def test_questionario_ate_o_fim(self):
        respostas = ['relativo', str(self.tmp / 'trab'), 'nao', 'talvez', 'sim', str(self.tmp / 'nao-existe'), str(self.tmp / 'drive'),
                     'Com Espaco', 'meu-canal', 'Meu Canal', 'ig,zz', 'ig,x', '@meu', '@meux', 'Pessoa', 'America/Sao_Paulo',
                     'seg 25:00 reel', 'seg 18:00 reel; qua 12:00 post x', 'Comenta aí', '']
        cod, out = self.rodar('questionario', entrada='\n'.join(respostas) + '\n')
        self.assertEqual(cod, 0, out)
        for msg in ('caminho completo', 'sim ou nao', 'não encontrada', 'id "Com Espaco"', 'rede "zz"', '"25:00"'):
            self.assertIn(msg, out)
        c = json.loads((self.s / 'dados' / 'config.json').read_text(encoding='utf-8'))
        k = c['canais']['meu-canal']
        self.assertEqual((c['chrome'], c['drive']), (None, str(self.tmp / 'drive')))
        self.assertEqual(k['handles'], {'instagram': '@meu', 'x': '@meux'})
        self.assertEqual(k['agenda'][1], {'dia': 'quarta-feira', 'hora': '12:00', 'formato': 'post', 'redes': ['x']})
        self.assertEqual((k['cta'], k['em_espera']), ({'texto': 'Comenta aí'}, None))
        self.assertEqual(self.rodar('pergunta')[1].strip(), '{"fim":true}')
        self.assertEqual(self.rodar('estado')[0], 1)   # falta o CANAL.md
        self.assertIn('meu-canal', self.rodar('pastas')[1])
        self.assertTrue((self.tmp / 'trab' / 'meu-canal' / 'pecas').is_dir())
        self.assertIn('| x | @meux | sim |', (self.tmp / 'trab' / 'meu-canal' / 'CANAL.md').read_text(encoding='utf-8'))
        self.assertEqual(self.rodar('estado'), (0, 'TUDO CERTO\n'))
        r = subprocess.run(['node', str(self.s / 'scripts' / 'entregar.mjs'), 'validar=sim'], capture_output=True, text=True, encoding='utf-8', timeout=60)
        self.assertEqual(r.returncode, 0, r.stdout)

    def test_responder_e_parar_no_meio(self):
        self.assertIn('"campo":"trabalho"', self.rodar('pergunta')[1])
        self.assertEqual(self.rodar('responder', 'inventado=1')[0], 2)
        self.assertEqual(self.rodar('responder', f'trabalho={self.tmp / "t"}')[0], 0)
        cod, out = self.rodar('questionario', entrada='nao\n')   # entrada acaba: guarda o que veio e avisa
        self.assertEqual(cod, 1)
        self.assertIn('Parou antes do fim', out)
        self.assertIn('"campo":"muse"', self.rodar('pergunta')[1])


if __name__ == '__main__':
    unittest.main()
