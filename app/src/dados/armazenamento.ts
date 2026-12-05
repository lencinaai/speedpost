// Única porta de entrada e saída de dados da tela. Fala com servidor/servidor.ts.
import { get, set } from 'idb-keyval';
import type { Ciclo, Dados, Midia, Post } from './tipos.ts';

async function resposta<T>(r: Response): Promise<T> {
  const v = await r.json().catch(() => ({ erro: 'O servidor respondeu algo inesperado.' }));
  if (!r.ok) throw new Error(v.erro ?? 'Não deu certo.');
  return v as T;
}
const semServidor = () => { throw new Error('O app está desligado. Abra pelo ícone da área de trabalho.'); };
export const lerDados = () => fetch('/api/dados').catch(semServidor).then(r => resposta<Dados>(r));
export const lerPlano = () => fetch('/api/plano').catch(semServidor).then(r => resposta<Ciclo[]>(r));
export const enviar = (acao: string, corpo: unknown) =>
  fetch('/api/tela/' + acao, { method: 'POST', headers: { 'content-type': 'application/json', 'x-speed': 'tela' }, body: JSON.stringify(corpo) }).catch(semServidor).then(r => resposta<{ saida: unknown; dados: Dados }>(r));
/** Avisa a cada gravação, venha da tela ou da skill. */
export function acompanhar(aoMudar: (rev: number) => void, aoCair: (caiu: boolean) => void) {
  const e = new EventSource('/api/eventos');
  e.onmessage = m => { aoCair(false); aoMudar(+m.data); };
  e.onerror = () => aoCair(true);
  return () => e.close();
}

const locais = new Map<string, string>(), novos = new Map<string, Blob>();
const mandar = (nome: string, f: Blob) => fetch('/api/tela/arquivo?nome=' + encodeURIComponent(nome), { method: 'POST', headers: { 'x-speed': 'tela' }, body: f }).catch(semServidor).then(r => resposta(r));
const extensao = (f: Blob) => ({ 'video/quicktime': 'mov', 'image/jpeg': 'jpg', 'image/svg+xml': 'svg' })[f.type] ?? f.type.split('/')[1]?.replace(/\W.*/, '') ?? 'bin';
/** Prepara um arquivo escolhido para uso na tela; só vai para o servidor em gravarArquivos. */
export function prepararArquivo(f: File): Midia {
  const ref = `arq:${crypto.randomUUID()}.${extensao(f)}`;
  novos.set(ref, f); locais.set(ref, URL.createObjectURL(f));
  return { ref, tipo: f.type.startsWith('video/') ? 'video' : 'imagem' };
}
export async function gravarArquivos(midias: Midia[]) {
  for (const { ref } of midias) { const f = novos.get(ref); if (f) { await mandar(ref.slice(4), f); novos.delete(ref); } }
}
export const url = (ref: string) => locais.get(ref) ?? '/arq?ref=' + encodeURIComponent(ref);
/** Miniatura leve. Arquivo recém-escolhido ainda não tem. */
export const urlMini = (ref: string) => locais.has(ref) || /^(foto|clipe)-/.test(ref) ? url(ref) : '/mini?ref=' + encodeURIComponent(ref);
export const ehLocal = (ref: string) => locais.has(ref);

/** Publicações feitas na primeira versão, que morava só no navegador. */
export const postsAntigos = async () => ((await get<{ posts: Post[] }>('pauta-dados').catch(() => undefined))?.posts ?? []).filter(p => !p.exemplo);
export async function trazerAntigos(): Promise<Post[]> {
  const posts = await postsAntigos(), troca = new Map<string, string>();
  for (const ref of new Set(posts.flatMap(p => p.midias.map(m => m.ref)).filter(r => r.startsWith('arq:')))) {
    const f = await get<File>(ref);
    if (f) { const n = `arq:${ref.slice(4)}.${extensao(f)}`; await mandar(n.slice(4), f); troca.set(ref, n); }
  }
  return posts.map(p => ({ ...p, midias: p.midias.map(m => ({ ...m, ref: troca.get(m.ref) ?? m.ref })) }));
}
export const marcarTrazidos = () => set('pauta-dados', undefined);
