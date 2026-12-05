import type { CSSProperties } from 'react';
import { Sparkles } from 'lucide-react';
import type { Post } from '../dados/tipos.ts';
import { contas, redes, status } from '../config/catalogo.ts';
import { atrasado, autorizado } from '../dados/regras.ts';
import { tipoDe, tipos } from '../dados/agenda.ts';
import { useApp } from '../dados/loja.tsx';
import { Capa, IconeRede, Vazio } from './Base.tsx';

/** Um dia inteiro, por horário. Cada peça aparece uma vez por horário, com as redes em que sai. */
export function Dia({ posts }: { posts: Post[] }) {
  const { tela, conta, pedidos, filtros, agora, abrir } = useApp();
  const doDia = posts.filter(p => p.data === tela.dia), semFiltro = !Object.values(filtros).some(Boolean);
  // Horários já reservados por pedidos que a skill ainda vai criar.
  const vagas = semFiltro ? pedidos.filter(p => (conta === 'geral' || p.conta === conta) && ['fila', 'fazendo'].includes(p.status)).flatMap(p => p.vagas.filter(v => v.data === tela.dia && !v.pecaId).map(v => ({ ...v, pedido: p }))) : [];
  const horas = [...new Set([...doDia.map(p => p.hora), ...vagas.map(v => v.hora)])].sort((a, b) => (a || '99').localeCompare(b || '99'));
  const nome = (p: Post) => p.execucao ? 'Postando' : atrasado(p, agora) ? 'Conferir na rede' : autorizado(p) ? 'Liberado' : status[p.status].nome;
  if (!horas.length) return <Vazio>Nada marcado neste dia.</Vazio>;
  const pecas = new Set(doDia.map(p => p.pecaId)).size;
  return (<>
    <p className="muted">{pecas} {pecas === 1 ? 'peça' : 'peças'} em {doDia.length} {doDia.length === 1 ? 'postagem' : 'postagens'}{vagas.length > 0 && ` · ${vagas.length} a criar`}</p>
    <ol className="dia-lista">{horas.map(h => (
      <li key={h || 'sem'}><time className={h ? '' : 'sem'}>{h || 'Sem horário'}</time>
        <div className="dia-pecas">
          {[...Map.groupBy(doDia.filter(p => p.hora === h), p => p.pecaId).values()].map(v => (
            <article key={v[0].pecaId} className="dia-peca">
              <button type="button" className="dia-titulo" onClick={() => abrir({ tipo: 'post', id: v[0].id })}><Capa post={v[0]} /><span><strong>{v[0].titulo}</strong><small>{conta === 'geral' && contas[v[0].conta].nome + ' · '}{tipos[tipoDe(v[0].formato)].nome}{v[0].codigo && ' · ' + v[0].codigo}</small></span></button>
              <div className="cluster">{v.map(p => {
                const s = status[atrasado(p, agora) ? 'failed' : p.status];
                return <button key={p.id} type="button" className="dia-rede" style={{ '--tint': s.fundo, '--tone': s.texto } as CSSProperties} aria-label={`${redes[p.rede].nome}: ${nome(p)}`} onClick={() => abrir({ tipo: 'post', id: p.id })}><IconeRede rede={p.rede} />{nome(p)}</button>;
              })}</div>
            </article>))}
          {vagas.filter(v => v.hora === h).map((v, i) => <div key={i} className="dia-peca vaga"><span className="cluster"><Sparkles size={17} /><strong>{tipos[v.tipo].nome} a criar</strong><small className="muted">{conta === 'geral' && contas[v.pedido.conta].nome + ' · '}{v.pedido.status === 'fila' ? 'na fila da skill' : 'a skill está fazendo'}</small></span><span className="cluster">{v.pedido.redes[v.tipo].map(r => <IconeRede key={r} rede={r} />)}</span></div>)}
        </div></li>))}</ol>
  </>);
}
