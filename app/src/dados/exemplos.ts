import type { Dados } from './tipos.ts';

/** App novo: sem contas, sem canais e sem publicações. As contas vêm do questionário. */
export const dadosIniciais = (): Dados => ({ versao: 2, rev: 1, pausado: false, contas: {}, posts: [], canais: {}, ideias: [], pedidos: [] });
