import { CalendarDays, LayoutDashboard, LayoutGrid, ListChecks } from 'lucide-react';
import { listaContas } from '../config/catalogo.ts';
import { agendados, pendentes } from '../dados/regras.ts';
import { useApp } from '../dados/loja.tsx';
import { Cabecalho, Cartao } from '../componentes/Base.tsx';
import { Calendario } from '../componentes/Calendario.tsx';
import { Painel } from './Analytics.tsx';

export function VisaoGeral() {
  const { escopo, agora } = useApp();
  return (<>
    <Cabecalho titulo="Visão geral" sub="Agenda e desempenho de todas as contas." icone={LayoutDashboard} />
    <div className="metrics">
      <Cartao nome="Contas" valor={listaContas.length} icone={LayoutGrid} detalhe="Marcas no painel" />
      <Cartao nome="Agendados" valor={agendados(escopo, agora).length} icone={CalendarDays} detalhe="Próximas publicações" />
      <Cartao nome="Em aprovação" valor={pendentes(escopo).length} icone={ListChecks} detalhe="Soma de todas as contas" />
    </div>
    <Calendario />
    <section className="section-gap"><div className="bar"><h2>Analytics consolidado</h2></div><Painel geral /></section>
  </>);
}
