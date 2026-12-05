import type { Conexao, Conta, Formato, InfoConta, Metrica, Rede, Status } from '../dados/tipos.ts';

export const redes: Record<Rede, { nome: string; cor: string; url: string }> = {
  ig: { nome: 'Instagram', cor: '#b02f73', url: 'https://www.instagram.com/' },
  tt: { nome: 'TikTok', cor: '#222224', url: 'https://www.tiktok.com/' },
  yt: { nome: 'YouTube', cor: '#c9221b', url: 'https://studio.youtube.com/' },
  x: { nome: 'X', cor: '#202021', url: 'https://x.com/' },
  th: { nome: 'Threads', cor: '#282321', url: 'https://www.threads.com/' },
  fb: { nome: 'Página do Facebook', cor: '#1c63c7', url: 'https://www.facebook.com/' },
  kw: { nome: 'Kwai', cor: '#e05122', url: 'https://www.kwai.com/' },
};
/** Contas da pessoa, vindas do banco (questionário). O servidor e a tela chamam usarContas ao ler os dados. */
export const contas: Record<Conta, InfoConta> = {};
export const listaContas: Conta[] = [];
export function usarContas(novas: Record<Conta, InfoConta> = {}) {
  for (const k of Object.keys(contas)) delete contas[k];
  Object.assign(contas, novas);
  listaContas.splice(0, listaContas.length, ...Object.keys(novas));
}
export const status: Record<Status, { nome: string; fundo: string; texto: string }> = {
  scheduled: { nome: 'Agendado', fundo: '#dce9df', texto: '#365f45' },
  pending: { nome: 'Em aprovação', fundo: '#f7e5ca', texto: '#86510f' },
  published: { nome: 'Publicado', fundo: '#e2e9f6', texto: '#405d85' },
  approved: { nome: 'Aprovado', fundo: '#e9e2f4', texto: '#624681' },
  draft: { nome: 'Rascunho', fundo: '#eee8e0', texto: '#65574a' },
  failed: { nome: 'Falha', fundo: '#f7dddd', texto: '#98372f' },
};
export const formatos: Record<Rede, Formato[]> = {
  ig: ['Reel', 'Carrossel', 'Story', 'Imagem'], tt: ['Vídeo', 'Imagem', 'Carrossel'], yt: ['Short', 'Vídeo'], x: ['Texto', 'Imagem', 'Carrossel', 'Vídeo'],
  th: ['Texto', 'Imagem', 'Carrossel', 'Vídeo'], fb: ['Vídeo', 'Imagem', 'Carrossel'], kw: ['Vídeo'],
};
export const metricas: Record<Metrica, string> = { views: 'Visualizações', reach: 'Alcance', engagement: 'Interações', clicks: 'Cliques', retention: 'Retenção' };
export const conexoes: Record<Conexao, string> = { connected: 'Marcada como conectada', manual: 'Publicação manual', setup: 'Desconectada: fica fora da criação' };
export const tagsBase = ['Portfólio', 'Bastidores', 'Tutorial', 'Projeto', 'Editorial'];
export const listaRedes = Object.keys(redes) as Rede[];
