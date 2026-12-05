import type { Ajuste, Agora, Conta, Filtros, Formato, Metrica, Midia, Pedido, Post, Rede, Status } from './tipos.ts';
import { curta, somar } from './datas.ts';

export const ehVideo = (f: Formato) => ['Reel', 'Vídeo', 'Short', 'Story'].includes(f);
export const ehVertical = (p: Post) => ['Reel', 'Short', 'Story'].includes(p.formato) || (p.formato === 'Vídeo' && ['tt', 'kw'].includes(p.rede));
export const cronologico = (a: Post, b: Post) => (a.data + a.hora + a.id).localeCompare(b.data + b.hora + b.id);
export const passou = (p: { data: string; hora: string }, agora: Agora) => p.data + p.hora < agora.data + agora.hora;
/** Ok dado na tela, esperando a skill agendar ou postar. */
export const autorizado = (p: Post) => p.status === 'approved' && !!p.autorizacao;
export const quando = (p: Post) => curta(p.data) + (p.hora ? ' · ' + p.hora : '');
export const abertos = (p: Post): Ajuste[] => (p.ajustes ?? []).filter(a => !a.resolvidoEm);
export const atrasado = (p: Post, agora: Agora) => p.status === 'scheduled' && passou(p, agora);
export const agendados = (posts: Post[], agora: Agora) => posts.filter(p => p.status === 'scheduled' && !passou(p, agora)).sort(cronologico);
export const pendentes = (posts: Post[]) => posts.filter(p => p.status === 'pending').sort(cronologico);
/** Aprovadas com "Só aprovar": acervo, ainda sem ok para agendar. */
export const acervo = (posts: Post[]) => posts.filter(p => p.status === 'approved' && !p.autorizacao && !p.execucao).sort(cronologico);
export const filtrar = (posts: Post[], f: Filtros) =>
  posts.filter(p => (!f.rede || p.rede === f.rede) && (!f.formato || p.formato === f.formato) && (!f.status || p.status === f.status) && (!f.tag || p.tag === f.tag));
export const cobertura = (posts: Post[], rede: Rede, agora: Agora) => agendados(posts, agora).filter(p => p.rede === rede).at(-1)?.data;
export const versoes = (posts: Post[], p: Post) => posts.filter(o => o.id !== p.id && o.pecaId === p.pecaId);

/** Situação de cada dia de um perfil, calculada das peças e dos pedidos abertos. Ninguém anota à mão. */
export function diasDoPerfil(posts: Post[], pedidos: Pedido[], conta: Conta, hoje: string, n = 10) {
  return Array.from({ length: n }, (_, i) => {
    const data = somar(hoje, i), doDia = posts.filter(p => p.conta === conta && !p.exemplo && p.data === data);
    const doPedido = pedidos.filter(p => p.conta === conta && ['fila', 'fazendo'].includes(p.status) && p.vagas.some(v => v.data === data && !v.pecaId));
    const faltaCriar = doPedido.flatMap(p => p.vagas).filter(v => v.data === data && !v.pecaId).length;
    const situacao = doPedido.some(p => p.status === 'fazendo') ? 'em produção' : faltaCriar ? 'na fila, ninguém começou' : !doDia.length ? 'vazio' : doDia.every(p => ['scheduled', 'published'].includes(p.status)) ? 'ok, na rede' : 'criado, falta aprovar ou agendar';
    return { data, situacao, pecas: new Set(doDia.map(p => p.pecaId)).size, faltaCriar };
  });
}
/** De quais status cada ação pode partir. */
const origem: Record<'aprovar' | 'ajuste' | 'enviar' | 'agendar' | 'publicar', Status[]> = {
  aprovar: ['pending'], ajuste: ['pending', 'approved'], enviar: ['draft'],
  agendar: ['approved', 'failed'], publicar: ['approved', 'scheduled', 'failed'],
};
export type Acao = keyof typeof origem;
export const pode = (p: Post, a: Acao) => origem[a].includes(p.status);
const mudar = (posts: Post[], ids: string[], a: Acao, campos: Partial<Post>) => posts.map(p => (ids.includes(p.id) && pode(p, a) ? { ...p, ...campos } : p));

export const aprovar = (posts: Post[], ids: string[]) => mudar(posts, ids, 'aprovar', { status: 'approved', nota: undefined });
export const pedirAjuste = (posts: Post[], ids: string[], a: { id: string; em: string; texto: string; tempo?: string }) =>
  posts.map(p => ids.includes(p.id) && pode(p, 'ajuste') ? { ...p, status: 'draft' as const, autorizacao: undefined, nota: undefined, ajustes: [...(p.ajustes ?? []), { ...a, versao: p.versao ?? 1 }] } : p);
export const enviar = (posts: Post[], id: string) => mudar(posts, [id], 'enviar', { status: 'pending' });
/** Não agenda para um horário que já passou. */
export const agendar = (posts: Post[], id: string, agora: Agora) => mudar(posts, posts.filter(p => p.id === id && !passou(p, agora)).map(p => p.id), 'agendar', { status: 'scheduled' });
export const publicar = (posts: Post[], id: string, agora: Agora) => posts.map(p => p.id === id && pode(p, 'publicar') ? { ...p, antes: { status: p.status, data: p.data, hora: p.hora }, status: 'published' as const, nota: undefined, ...agora } : p);
export const desfazerPublicado = (posts: Post[], id: string) => posts.map(p => p.id === id && p.status === 'published' && p.antes ? { ...p, ...p.antes, antes: undefined } : p);

const serve = (f: Formato, m: Midia) => f === 'Carrossel' || f === 'Story' || (f === 'Imagem' ? m.tipo === 'imagem' : ehVideo(f) && m.tipo === 'video');
/** Da mídia enviada, o que cada formato leva. */
export const midiasPara = (f: Formato, midias: Midia[]) => { const ok = midias.filter(m => serve(f, m)); return f === 'Carrossel' ? ok : ok.slice(0, 1); };
export function avisoMidia(f: Formato, midias: Midia[]) {
  if (!midias.length) return '';
  if (f === 'Texto') return 'formato Texto sai sem mídia.';
  const n = midiasPara(f, midias).length;
  if (!n) return `formato ${f} precisa de ${f === 'Imagem' ? 'uma imagem' : 'um vídeo'}. Os arquivos enviados não entram.`;
  return n < midias.length ? `formato ${f} usa só ${n} de ${midias.length} arquivos.` : '';
}

export function total(posts: Post[], m: Metrica) {
  const soma = posts.reduce((s, p) => s + (p.metricas?.[m] ?? 0), 0);
  return m === 'retention' && posts.length ? Math.round(soma / posts.length) : soma;
}
export const comMetricas = (posts: Post[], periodo: number, hoje: string) =>
  posts.filter(p => p.status === 'published' && p.metricas && p.data >= somar(hoje, 1 - periodo) && p.data <= hoje);
export function serie(posts: Post[], periodo: number, m: Metrica, hoje: string): [string, number][] {
  const de = somar(hoje, 1 - periodo), faixas = periodo === 7 ? 7 : 6;
  return Array.from({ length: faixas }, (_, i) => {
    const a = somar(de, Math.floor(periodo * i / faixas)), b = somar(de, Math.floor(periodo * (i + 1) / faixas) - 1);
    return [curta(b), total(posts.filter(p => p.data >= a && p.data <= b), m)];
  });
}
