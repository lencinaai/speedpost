import { type CSSProperties, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Play, type LucideIcon } from 'lucide-react';
import type { Conta, Midia, Post, Rede } from '../dados/tipos.ts';
import { contas, formatos, redes, status, tagsBase } from '../config/catalogo.ts';
import { atrasado, autorizado, ehVideo, quando } from '../dados/regras.ts';
import { ehLocal, urlMini } from '../dados/armazenamento.ts';
import { useApp } from '../dados/loja.tsx';

const css = (v: Record<string, string>) => v as CSSProperties;
export const Setas = { E: ChevronLeft, D: ChevronRight };

export function IconeRede({ rede }: { rede: Rede }) {
  const { nome, cor } = redes[rede];
  return (
    <span className={'social-icon' + (rede === 'ig' ? ' insta' : '')} style={css({ '--network': cor })} title={nome} role="img" aria-label={nome}>
      {rede === 'kw' ? <i className="kw-mark"><b /></i> : <i style={css({ '--logo': `url("redes/${rede}.svg")` })} />}
    </span>
  );
}
export const Avatar = ({ conta }: { conta: Conta }) => <span className="avatar" aria-hidden style={css({ '--av': contas[conta].cor })}>{contas[conta].sigla}</span>;
export function Selo({ post }: { post: Post }) {
  const tarde = atrasado(post, useApp().agora);
  const s = status[tarde ? 'failed' : post.status];
  return <span className="status" style={css({ '--tint': s.fundo, '--tone': s.texto })}>{post.execucao ? 'Postando' : tarde ? 'Conferir na rede' : autorizado(post) ? 'Liberado' : s.nome}</span>;
}
export function Quadro({ midia, conta, children }: { midia?: Midia; conta: Conta; children?: ReactNode }) {
  const ref = midia?.capa ?? midia?.ref, video = midia?.tipo === 'video' && !midia.capa && ehLocal(midia.ref);
  const url = ref && urlMini(ref);
  return (
    <span aria-hidden className="thumb" style={css({ '--fallback': contas[conta].cor, ...(url && !video ? { '--photo': `url("${url}")` } : {}) })}>
      {video && url && <video src={url + '#t=0.1'} muted playsInline preload="metadata" tabIndex={-1} />}
      {children}
    </span>
  );
}
const Capa = ({ post }: { post: Post }) => <Quadro midia={post.midias[0]} conta={post.conta}>{ehVideo(post.formato) && <span className="play"><Play /></span>}</Quadro>;
export { Capa };

export function LinhaPost({ post, marcado, aoMarcar }: { post: Post; marcado?: boolean; aoMarcar?: (v: boolean) => void }) {
  const { abrir, conta } = useApp();
  return (
    <div className="post-row">
      {aoMarcar && <input type="checkbox" aria-label={`Selecionar ${post.titulo}, ${redes[post.rede].nome}`} checked={!!marcado} onChange={e => aoMarcar(e.target.checked)} />}
      <button type="button" className="row-hit" onClick={() => abrir({ tipo: 'post', id: post.id })}>
        <Capa post={post} />
        <span><strong>{post.titulo}</strong><small>{conta === 'geral' && contas[post.conta].nome + ' · '}{redes[post.rede].nome} · {post.formato} · {quando(post)}</small></span>
        <Selo post={post} />
      </button>
    </div>
  );
}
export function CartaoPost({ post }: { post: Post }) {
  const { abrir } = useApp();
  return (
    <article className="post-card"><button type="button" className="card-hit" onClick={() => abrir({ tipo: 'post', id: post.id })}>
      <Capa post={post} />
      <span className="card-copy"><strong>{post.titulo}</strong><small><IconeRede rede={post.rede} />{post.formato} · {quando(post)}</small></span>
    </button></article>
  );
}
export function Cabecalho({ titulo, sub, icone: I, children }: { titulo: string; sub: string; icone: LucideIcon; children?: ReactNode }) {
  const { nomeEscopo } = useApp();
  return <header className="workspace-header"><div><div className="crumb"><I />{nomeEscopo}</div><h1>{titulo}</h1><p>{sub}</p></div>{children}</header>;
}
export const Cartao = ({ nome, valor, icone: I, detalhe }: { nome: string; valor: ReactNode; icone: LucideIcon; detalhe: string }) =>
  <section className="metric"><span className="label"><I />{nome}</span><strong>{valor}</strong><small>{detalhe}</small></section>;
export const Vazio = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>;
export const Lista = ({ posts, vazio }: { posts: Post[]; vazio: string }) => <div className="list">{posts.length ? posts.map(p => <LinhaPost key={p.id} post={p} />) : <Vazio>{vazio}</Vazio>}</div>;

export const Escolha = ({ rotulo, valor, opcoes, aoMudar }: { rotulo: string; valor: string; opcoes: [string, string][]; aoMudar: (v: string) => void }) => (
  <select className="select" aria-label={rotulo} value={valor} onChange={e => aoMudar(e.target.value)}>{opcoes.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
);
const pares = (l: string[]) => l.map((v): [string, string] => [v, v]);
export function EscolhaRede() {
  const { filtros, setFiltro, redesVisiveis } = useApp();
  return <Escolha rotulo="Rede" valor={filtros.rede} aoMudar={rede => setFiltro({ rede })} opcoes={[['', 'Todas as redes'], ...redesVisiveis.map((r): [string, string] => [r, redes[r].nome])]} />;
}
export function BarraFiltros() {
  const { filtros, setFiltro, redesVisiveis, escopo } = useApp();
  const listaFormatos = [...new Set(redesVisiveis.flatMap(r => formatos[r]))].sort();
  const tags = [...new Set([...tagsBase, ...escopo.map(p => p.tag)])].filter(Boolean).sort();
  return (
    <div className="filter-row"><EscolhaRede />
      <Escolha rotulo="Formato" valor={filtros.formato} aoMudar={formato => setFiltro({ formato })} opcoes={[['', 'Formato'], ...pares(listaFormatos)]} />
      <Escolha rotulo="Status" valor={filtros.status} aoMudar={s => setFiltro({ status: s })} opcoes={[['', 'Status'], ...Object.entries(status).map(([k, v]): [string, string] => [k, v.nome])]} />
      <Escolha rotulo="Tag" valor={filtros.tag} aoMudar={tag => setFiltro({ tag })} opcoes={[['', 'Tag'], ...pares(tags)]} />
    </div>
  );
}
export const BotaoIcone = ({ icone: I, rotulo, onClick, classe = 'icon-button', desligado }: { icone: LucideIcon; rotulo: string; onClick: () => void; classe?: string; desligado?: boolean }) =>
  <button type="button" className={classe} title={rotulo} aria-label={rotulo} onClick={onClick} disabled={desligado}><I /></button>;
