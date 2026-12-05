import { CalendarCheck, CalendarDays, Clock3, ListChecks, Plus } from 'lucide-react';
import { redes } from '../config/catalogo.ts';
import { agendados, atrasado, cronologico, pendentes } from '../dados/regras.ts';
import { curta } from '../dados/datas.ts';
import { useApp } from '../dados/loja.tsx';
import { Cabecalho, Cartao, CartaoPost, Lista } from '../componentes/Base.tsx';
import { Calendario } from '../componentes/Calendario.tsx';

export function BotaoNova() {
  const { abrir } = useApp();
  return <button type="button" className="action primary" onClick={() => abrir({ tipo: 'form' })}><Plus />Nova publicação</button>;
}
export function Agenda() {
  const { escopo, agora, conta } = useApp();
  const ag = agendados(escopo, agora), fila = pendentes(escopo), tarde = escopo.filter(p => atrasado(p, agora)).sort(cronologico);
  const prox = ag[0], fim = ag.at(-1);
  return (<>
    <Cabecalho titulo="Agenda editorial" sub="Calendário de publicações · Horário de Brasília" icone={CalendarDays}><BotaoNova /></Cabecalho>
    <div className="metrics">
      <Cartao nome="Próximo horário" valor={prox?.hora ?? '—'} icone={Clock3} detalhe={prox ? `${curta(prox.data)} · ${redes[prox.rede].nome}` : 'Sem agendamento'} />
      <Cartao nome="Em aprovação" valor={fila.length} icone={ListChecks} detalhe="Itens nesta conta" />
      <Cartao nome="Agendado até" valor={fim ? curta(fim.data) : '—'} icone={CalendarCheck} detalhe={`${ag.length} ${ag.length === 1 ? 'agendamento' : 'agendamentos'}`} />
    </div>
    <Calendario />
    {tarde.length > 0 && <section className="section-gap"><div className="bar"><h2>Conferir na rede · o horário já passou</h2></div><Lista posts={tarde} vazio="" /></section>}
    {fila.length > 0 && <section className="section-gap"><div className="bar"><h2>Em aprovação</h2><a className="action" href={`#${conta}/aprovacoes`}>Ver fila</a></div><div className="media-grid">{fila.slice(0, 3).map(p => <CartaoPost key={p.id} post={p} />)}</div></section>}
  </>);
}
