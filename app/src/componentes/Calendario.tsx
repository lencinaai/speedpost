import type { CSSProperties } from 'react';
import { PanelRightOpen } from 'lucide-react';
import type { Post, Status } from '../dados/tipos.ts';
import { contas, redes, status } from '../config/catalogo.ts';
import { atrasado, cronologico, filtrar } from '../dados/regras.ts';
import { curta, dia, diasDe, mesmoMes, nomeMes, somar, somarMes } from '../dados/datas.ts';
import { useApp } from '../dados/loja.tsx';
import { Dia } from './Dia.tsx';
import { BarraFiltros, BotaoIcone, IconeRede, Lista, Setas } from './Base.tsx';

export const semana = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const visoes = [['mes', 'Mês'], ['semana', 'Semana'], ['dia', 'Dia'], ['lista', 'Lista']] as const;
const legenda: Status[] = ['scheduled', 'pending', 'published', 'approved', 'draft', 'failed'];

function Evento({ post, largo }: { post: Post; largo: boolean }) {
  const { abrir, agora, conta } = useApp();
  const tarde = atrasado(post, agora), s = status[tarde ? 'failed' : post.status];
  const texto = [conta === 'geral' && contas[post.conta].nome, post.titulo, redes[post.rede].nome, post.hora, tarde ? 'Conferir na rede' : s.nome].filter(Boolean).join(' · ');
  return <button type="button" className="event" title={texto} aria-label={texto} style={{ '--event': s.fundo } as CSSProperties} onClick={() => abrir({ tipo: 'post', id: post.id })}><IconeRede rede={post.rede} /><span className="post-time">{post.hora || (largo ? '' : '—')}{largo && ' ' + post.titulo}</span></button>;
}
export function Calendario() {
  const { escopo, filtros, tela, setTela, agora, pagina } = useApp();
  const sem = tela.visao === 'semana', umDia = tela.visao === 'dia', limite = sem ? 7 : 2;
  const posts = filtrar(escopo, filtros).sort(cronologico);
  const dias = diasDe(tela.dia, sem ? 'semana' : 'mes');
  const andar = (n: number) => setTela({ dia: umDia ? somar(tela.dia, n) : sem ? somar(tela.dia, n * 7) : somarMes(tela.dia, n) });
  return (<>
    <div className="bar">
      <div className="cluster"><BotaoIcone icone={Setas.E} rotulo="Período anterior" onClick={() => andar(-1)} /><BotaoIcone icone={Setas.D} rotulo="Próximo período" onClick={() => andar(1)} />
        <button type="button" className="action" onClick={() => setTela({ dia: agora.data })}>Hoje</button>
        <h2>{umDia ? dia(tela.dia).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(/^./, c => c.toUpperCase()) : sem ? `${curta(dias[0])} a ${curta(dias[6])}` : nomeMes(tela.dia, true)}</h2></div>
      <div className="cluster"><div className="segmented" role="group" aria-label="Exibição do calendário">{visoes.map(([v, t]) => <button key={v} type="button" aria-pressed={tela.visao === v} onClick={() => setTela({ visao: v })}>{t}</button>)}</div>
        {!tela.coluna && pagina === 'agenda' && <BotaoIcone icone={PanelRightOpen} rotulo="Mostrar coluna lateral" onClick={() => setTela({ coluna: true })} />}</div>
    </div>
    <BarraFiltros />
    {umDia ? <Dia posts={posts} /> : tela.visao === 'lista' ? <Lista posts={posts.filter(p => mesmoMes(p.data, tela.dia))} vazio="Sem publicações neste período." /> : (
      <div className={'calendar' + (sem ? ' week' : '')}>
        {semana.map(d => <div key={d} className="dow">{d}</div>)}
        {dias.map(d => {
          const itens = posts.filter(p => p.data === d), focar = () => setTela({ dia: d, visao: 'dia' });
          return (
            <div key={d} className={'day' + (mesmoMes(d, tela.dia) ? '' : ' out') + (d === tela.dia ? ' selected' : '')}>
              <button type="button" className={'day-number' + (d === agora.data ? ' today' : '')} aria-label={'Ver o dia ' + curta(d)} title="Ver este dia" onClick={focar}>{dia(d).getUTCDate()}</button>
              {itens.slice(0, limite).map(p => <Evento key={p.id} post={p} largo={sem} />)}
              {itens.length > limite && <button type="button" className="more" aria-label={`Ver todas as publicações de ${curta(d)}`} onClick={focar}>+{itens.length - limite}</button>}
            </div>);
        })}
      </div>)}
    <div className="legend" aria-label="Legenda de status">{legenda.map(k => <span key={k}><b style={{ '--dot': status[k].texto } as CSSProperties} />{status[k].nome}</span>)}</div>
  </>);
}
