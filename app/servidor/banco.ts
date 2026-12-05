// Guarda tudo em um JSON. Só este processo escreve, sempre de forma síncrona: não há duas gravações ao mesmo tempo.
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import type { Dados, Post } from '../src/dados/tipos.ts';
import { dadosIniciais } from '../src/dados/exemplos.ts';
import { usarContas } from '../src/config/catalogo.ts';

export const PASTA = process.env.SPEED_DADOS ?? path.join(import.meta.dirname, '..', 'dados');
const ARQ = path.join(PASTA, 'banco.json'), COPIAS = path.join(PASTA, 'copias');
export const ENVIADOS = path.join(PASTA, 'midia');
for (const p of [COPIAS, ENVIADOS]) fs.mkdirSync(p, { recursive: true });

/** Banco ilegível derruba a partida em vez de recomeçar vazio. As cópias ficam em dados/copias. */
let dados: Dados = fs.existsSync(ARQ) ? JSON.parse(fs.readFileSync(ARQ, 'utf8')) : dadosIniciais();
usarContas(dados.contas);
/** dados/config.json da skill (fora do git): trabalho = pasta das peças, drive = pasta do Drive. */
export function config(): { trabalho?: string; drive?: string; chrome?: string } {
  const arq = path.join(import.meta.dirname, '..', '..', 'dados', 'config.json');
  try { return JSON.parse(fs.readFileSync(arq, 'utf8')); } catch { return {}; }
}
export const pastaTrabalho = () => process.env.SPEED_TRABALHO ?? config().trabalho;
export const ler = () => dados;
const ouvintes = new Set<(rev: number) => void>();
export const ouvir = (f: (rev: number) => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };

export class Erro extends Error { codigo: number; constructor(codigo: number, texto: string) { super(texto); this.codigo = codigo; } }

/** Aplica a mudança numa cópia, grava e só então troca. Se der erro no meio, nada muda. */
export function mudar<T>(f: (d: Dados) => T): T {
  const novo = structuredClone(dados);
  const r = f(novo);
  novo.rev = dados.rev + 1;
  const hoje = path.join(COPIAS, new Date().toISOString().slice(0, 10) + '.json');
  if (fs.existsSync(ARQ) && !fs.existsSync(hoje)) {
    fs.copyFileSync(ARQ, hoje);
    for (const v of fs.readdirSync(COPIAS).sort().slice(0, -14)) fs.unlinkSync(path.join(COPIAS, v));
  }
  fs.writeFileSync(ARQ + '.tmp', JSON.stringify(novo, null, 1), { flush: true });
  fs.renameSync(ARQ + '.tmp', ARQ);
  dados = novo;
  usarContas(novo.contas);
  for (const o of ouvintes) o(novo.rev);
  return r;
}

export const TIPOS: Record<string, string> = { '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif' };
/** Pasta do Drive (config "drive"): o que já foi entregue. */
const raizArquivo = () => { const r = process.env.SPEED_ARQUIVO ?? config().drive; return r && fs.existsSync(r) ? r : undefined; };
export function noArquivo(p: string) { const r = raizArquivo(); if (!r) return false; const x = path.relative(fs.realpathSync(r), p); return !!x && !x.startsWith('..') && !path.isAbsolute(x); }
/** Pastas de onde o app pode ler mídia sem copiar: a pasta de trabalho da skill e a do Drive. */
const permitido = (p: string) => {
  const t = pastaTrabalho(); if (noArquivo(p)) return true;
  if (!t || !fs.existsSync(t)) return false;
  const r = path.relative(fs.realpathSync(t), p); return !!r && !r.startsWith('..') && !path.isAbsolute(r);
};
/** Caminho real de uma mídia, ou undefined se não existe ou está fora das pastas permitidas. */
export function caminho(ref: string): string | undefined {
  let p: string;
  if (/^arq:[\w-]+\.\w+$/.test(ref)) p = path.join(ENVIADOS, ref.slice(4));
  else if (ref.startsWith('disco:')) p = path.resolve(ref.slice(6));
  else return;
  if (!TIPOS[path.extname(p).toLowerCase()]) return;
  try { p = fs.realpathSync(p); } catch { return; }
  return ref.startsWith('disco:') && !permitido(p) ? undefined : p;
}
const somas = new Map<string, string>();
export function soma(p: string) {
  const s = fs.statSync(p), k = `${p}|${s.size}|${s.mtimeMs}`;
  if (!somas.has(k)) somas.set(k, createHash('sha256').update(fs.readFileSync(p)).digest('hex'));
  return somas.get(k)!;
}
/** Impressão digital do que a pessoa aprovou. Arquivo sumido também muda o selo. */
export function selo(p: Post) {
  const arquivos = p.midias.map(m => { const c = caminho(m.ref); return c ? soma(c) : 'falta'; });
  return createHash('sha256').update(JSON.stringify([p.conta, p.rede, p.formato, p.data, p.hora, p.titulo, p.legenda, p.altTexto ?? '', arquivos])).digest('hex');
}
export const novoId = () => randomUUID();
