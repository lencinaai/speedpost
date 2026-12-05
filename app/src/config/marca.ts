import type { Conta } from '../dados/tipos.ts';
import { contas } from './catalogo.ts';

// Nome do app: troque aqui e o app inteiro acompanha.
export const marca = { nome: 'Speed Post' };
const novaConversa = (q: string) => 'claude://code/new?' + new URLSearchParams({ q }).toString().replaceAll('+', '%20');
/** Pedido que abre o questionário de instalação da skill. */
export const pedidoQuestionario = 'Use a skill speedpost: configurar o speedpost (questionário de instalação).';
export const chamarQuestionario = () => novaConversa(pedidoQuestionario);
/** Abre uma conversa nova no Claude já sabendo o perfil. A pessoa completa, se quiser, e envia. */
export const chamarSkill = (conta: Conta, pedido = '') => novaConversa(
  `Use a skill speedpost.\nPerfil: ${contas[conta]?.nome ?? conta} (conta=${conta}). Trabalhe só neste perfil.\n${pedido || 'Roda a fila dele. Se a fila estiver vazia, me diga quais dias já têm peças e espere meu pedido.'}`);
