import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Agora, Canais, Conta, Dados, Filtros, Metrica, Post } from './tipos.ts';
import { contas, listaContas, listaRedes, usarContas } from '../config/catalogo.ts';
import { agoraBrasilia } from './datas.ts';
import { acompanhar, enviar, lerDados } from './armazenamento.ts';

export type Pagina = 'agenda' | 'criar' | 'padrao' | 'aprovacoes' | 'publicacoes' | 'analytics' | 'canais' | 'visao-geral';
export type Janela =
  | { tipo: 'post'; id: string } | { tipo: 'form'; id?: string } | { tipo: 'lote'; ids: string[] } | { tipo: 'ajuste'; ids: string[]; voltar: string }
  | { tipo: 'excluir'; id: string } | { tipo: 'canal' } | { tipo: 'chamar'; conta: Conta } | { tipo: 'dados' };
export interface Tela { visao: 'mes' | 'semana' | 'dia' | 'lista'; dia: string; periodo: string; metrica: Metrica; coluna: boolean; slim: boolean }

const semFiltro: Filtros = { rede: '', formato: '', status: '', tag: '' };
const paginas = ['agenda', 'criar', 'padrao', 'aprovacoes', 'publicacoes', 'analytics', 'canais'];
const lerRota = (): { conta: Conta | 'geral'; pagina: Pagina } => {
  const [c, p] = location.hash.slice(1).split('/');
  const k = Object.hasOwn(contas, c) ? c : c === 'geral' ? '' : listaContas[0];
  if (!k) return { conta: 'geral', pagina: 'visao-geral' };
  return { conta: k, pagina: paginas.includes(p) && k === c ? (p as Pagina) : 'agenda' };
};

function useLoja() {
  const [dados, setDados] = useState<Dados | null>(null);
  const atual = useRef<Dados | null>(null);
  const [erro, setErro] = useState('');
  const [caiu, setCaiu] = useState(false);
  const [agora, setAgora] = useState<Agora>(() => agoraBrasilia());
  const [rota, setRota] = useState(lerRota);
  const [filtros, setFiltros] = useState(semFiltro);
  const [tela, setTela] = useState<Tela>(() => ({ visao: 'mes', dia: agoraBrasilia().data, periodo: '30', metrica: 'views', coluna: true, slim: false }));
  const [janela, setJanela] = useState<Janela | null>(null);
  const [aviso, setAviso] = useState('');
  const relogio = useRef(0);
  const redeDestino = useRef('');

  const notificar = useCallback((t: string) => {
    setAviso(t);
    clearTimeout(relogio.current);
    relogio.current = window.setTimeout(() => setAviso(''), 3200);
  }, []);

  const receber = useCallback((d: Dados) => { if (!atual.current || d.rev >= atual.current.rev) { usarContas(d.contas); atual.current = d; setDados(d); setErro(''); setRota(r => { const n = lerRota(); return n.conta === r.conta && n.pagina === r.pagina ? r : n; }); } }, []);
  useEffect(() => {
    const carregar = () => lerDados().then(receber).catch(e => setErro((e as Error).message));
    carregar();
    const parar = acompanhar(rev => { if (rev !== atual.current?.rev) carregar(); }, setCaiu);
    const t = setInterval(() => setAgora(a => { const n = agoraBrasilia(); return n.data === a.data && n.hora === a.hora ? a : n; }), 15000);
    const mudou = () => {
      setRota(lerRota()); setJanela(null);
      setFiltros({ ...semFiltro, rede: redeDestino.current }); redeDestino.current = '';
      scrollTo(0, 0);
    };
    addEventListener('hashchange', mudou);
    return () => { parar(); clearInterval(t); removeEventListener('hashchange', mudou); };
  }, [receber]);

  /** Manda para o servidor e só mostra o que ficou gravado. */
  const acao = useCallback(async (nome: string, corpo: unknown, texto = '') => {
    try { receber((await enviar(nome, corpo)).dados); if (texto) notificar(texto); return true; }
    catch (e) { notificar((e as Error).message); lerDados().then(receber, () => {}); return false; }
  }, [notificar, receber]);
  const mudarPosts = (f: (p: Post[]) => Post[], texto = '') => {
    const antes = atual.current?.posts ?? [], depois = f(antes), velhos = new Set(antes), ids = new Set(depois.map(p => p.id));
    return acao('posts', { salvar: depois.filter(p => !velhos.has(p)), excluir: antes.filter(p => !ids.has(p.id)).map(p => p.id) }, texto);
  };

  const posts = dados?.posts ?? [];
  const { conta, pagina } = rota;
  return {
    pronto: !!dados, erro, caiu, pausado: !!dados?.pausado, ideias: dados?.ideias ?? [], pedidos: dados?.pedidos ?? [], padroes: dados?.padrao, agora, conta, pagina, filtros, tela, janela, aviso, posts,
    canais: dados?.canais ?? ({} as Canais),
    escopo: conta === 'geral' ? posts : posts.filter(p => p.conta === conta),
    redesVisiveis: conta === 'geral' || !dados ? listaRedes : listaRedes.filter(r => dados.canais[conta]?.[r]),
    nomeEscopo: conta === 'geral' ? 'Todas as contas' : contas[conta]?.nome ?? '',
    setFiltro: (c: Partial<Filtros>) => setFiltros(f => ({ ...f, ...c })),
    setTela: (c: Partial<Tela>) => setTela(t => ({ ...t, ...c })),
    abrir: setJanela, fechar: () => setJanela(null), acao, mudarPosts,
    mudarCanais: (f: (c: Canais) => Canais, texto = '') => acao('canais', { canais: f(atual.current!.canais) }, texto),
    ir: (c: string, p: Pagina, rede = '') => {
      const h = `#${c}/${p}`;
      if (location.hash === h) setFiltros({ ...semFiltro, rede });
      else { redeDestino.current = rede; location.hash = h; }
    },
  };
}
const Contexto = createContext<ReturnType<typeof useLoja> | null>(null);
export const Loja = ({ children }: { children: ReactNode }) => <Contexto value={useLoja()}>{children}</Contexto>;
export const useApp = () => useContext(Contexto)!;
