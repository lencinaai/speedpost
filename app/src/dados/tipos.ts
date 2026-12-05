export type Rede = 'ig' | 'tt' | 'yt' | 'x' | 'th' | 'fb' | 'kw';
/** Id da conta (o nome da pasta do canal), criado pelo questionário: node speed.mjs conta ... */
export type Conta = string;
export type Status = 'scheduled' | 'pending' | 'published' | 'approved' | 'draft' | 'failed';
export type Formato = 'Reel' | 'Carrossel' | 'Story' | 'Imagem' | 'Vídeo' | 'Short' | 'Texto';
export type Tipo = 'reel' | 'post' | 'carrossel';
export type Metrica = 'views' | 'reach' | 'engagement' | 'clicks' | 'retention';
export type Conexao = 'connected' | 'manual' | 'setup';

/** ref: "arq:<nome>" (enviado pela tela) ou "disco:<caminho>" (arquivo da pasta da skill, sem cópia). */
export interface Midia { ref: string; tipo: 'imagem' | 'video'; capa?: string }
export interface Ajuste { id: string; em: string; texto: string; tempo?: string; versao: number; resposta?: string; resolvidoEm?: string }

export interface Post {
  id: string;
  /** Versões da mesma peça em redes diferentes compartilham o pecaId. */
  pecaId: string;
  codigo?: string;
  conta: Conta; rede: Rede; titulo: string; legenda: string; tag: string;
  formato: Formato; data: string;
  /** Vazio quando o registro antigo não tinha o horário. */
  hora: string;
  status: Status;
  midias: Midia[];
  /** Aviso do sistema: falha, perda do ok, mudança feita depois. */
  nota?: string;
  obs?: string;
  altTexto?: string;
  link?: string;
  /** Como estava antes do "Já foi publicado" da tela, para desfazer. */
  antes?: { status: Status; data: string; hora: string };
  pedidoId?: string;
  exemplo?: boolean;
  metricas?: Record<Metrica, number>;
  versao?: number;
  ajustes?: Ajuste[];
  /** Só o servidor escreve: ok da pessoa para esta peça, rede e horário. */
  autorizacao?: { em: string; selo: string; agora?: boolean };
  /** Só o servidor escreve: um agente começou a postar e ainda não registrou o resultado. */
  execucao?: { em: string; quem: string };
  rev?: number;
}
export type Canais = Record<Conta, Partial<Record<Rede, Conexao>>>;
export interface Ideia { id: string; conta: Conta; tipo: Tipo; texto: string; em: string; pedidoId?: string; usadaEm?: string }
export interface Turno { ligado: boolean; qtd: number; de: string; ate: string }
export interface Agenda { inicio: string; dias: number[]; turnos: { manha: Turno; tarde: Turno; noite: Turno }; intervalo: number; entreRedes: number }
export interface Vaga { tipo: Tipo; data: string; hora: string; pecaId?: string }
export interface Pedido {
  id: string; conta: Conta; em: string; status: 'fila' | 'fazendo' | 'pronto' | 'cancelado';
  quantidades: Record<Tipo, number>; redes: Record<Tipo, Rede[]>; ideias: string[]; obs: string;
  entreRedes: number; vagas: Vaga[]; pegoPor?: string;
}
/** Ciclo planejado na pasta da skill. */
export interface Ciclo { conta: Conta; numero: string; tema: string; pecas: { codigo: string; nome: string; tipo: Tipo }[] }
/** Um horário do padrão diário do perfil. */
export interface VagaPadrao { hora: string; tipo: Tipo }
export interface InfoConta { nome: string; sigla: string; cor: string; canais: Rede[] }
export interface Dados { contas?: Record<Conta, InfoConta>; padrao?: Partial<Record<Conta, VagaPadrao[]>>; versao: 2; rev: number; pausado: boolean; posts: Post[]; canais: Canais; ideias: Ideia[]; pedidos: Pedido[] }
export interface Agora { data: string; hora: string }
export interface Filtros { rede: string; formato: string; status: string; tag: string }
