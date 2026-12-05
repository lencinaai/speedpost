// Lê os ciclos planejados: <trabalho>/<conta>/pacotes/CICLO-NN-tema/LEIA-ME.md (tabela). Só leitura: quem edita o plano é a skill.
import fs from 'node:fs';
import path from 'node:path';
import type { Ciclo, Tipo } from '../src/dados/tipos.ts';
import { listaContas } from '../src/config/catalogo.ts';
import { pastaTrabalho } from './banco.ts';

export function plano(): Ciclo[] {
  const base = pastaTrabalho();
  if (!base) return [];
  return listaContas.flatMap(conta => {
    const pacotes = path.join(base, conta, 'pacotes');
    if (!fs.existsSync(pacotes)) return [];
    return fs.readdirSync(pacotes).filter(d => /^CICLO-\d+-/.test(d)).sort().flatMap(d => {
      const arq = path.join(pacotes, d, 'LEIA-ME.md');
      if (!fs.existsSync(arq)) return [];
      const pecas = fs.readFileSync(arq, 'utf8').split(/\r?\n/).flatMap(l => {
        const [, , codigo, nome] = l.split('|').map(c => c.trim());
        const tipo: Tipo | undefined = /^Reel/i.test(nome ?? '') ? 'reel' : /^Post/i.test(nome ?? '') ? 'post' : /^Carrossel/i.test(nome ?? '') ? 'carrossel' : undefined;
        return tipo && /^C\d+-[PF]\d+$/.test(codigo) ? [{ codigo, nome, tipo }] : [];
      });
      const [, n, tema] = /^CICLO-(\d+)-(.+)$/.exec(d)!;
      return pecas.length ? [{ conta, numero: n, tema, pecas }] : [];
    });
  });
}
