import json, shutil, sys, tempfile, unittest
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


if __name__ == '__main__':
    unittest.main()
