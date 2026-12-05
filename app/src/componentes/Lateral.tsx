import { CalendarDays, ChartNoAxesCombined, ChevronDown, Database, Layers, LayoutDashboard, ListChecks, PanelLeftClose, PanelLeftOpen, Pause, Play, Radio, SlidersHorizontal, Sparkles, Zap, type LucideIcon } from 'lucide-react';
import { marca } from '../config/marca.ts';
import { contas, listaContas } from '../config/catalogo.ts';
import { pendentes } from '../dados/regras.ts';
import { useApp, type Pagina } from '../dados/loja.tsx';
import { Avatar, BotaoIcone, Escolha } from './Base.tsx';

const subpaginas: [Pagina, string, LucideIcon][] = [['agenda', 'Agenda', CalendarDays], ['criar', 'Criar', Sparkles], ['padrao', 'Padrão', SlidersHorizontal], ['aprovacoes', 'Aprovações', ListChecks], ['publicacoes', 'Publicações', Layers], ['analytics', 'Analytics', ChartNoAxesCombined], ['canais', 'Canais', Radio]];
const Marca = () => <div className="brand"><span className="brand-mark" aria-hidden><b /></span><span><strong>{marca.nome}</strong></span></div>;

export function Lateral() {
  const { conta, pagina, escopo, tela, setTela, abrir, pausado, acao } = useApp();
  const fila = new Set(pendentes(escopo).map(p => p.pecaId)).size, rotulo = tela.slim ? 'Expandir menu' : 'Recolher menu';
  return (
    <aside className="sidebar"><Marca />
      <nav aria-label="Contas e subpáginas">
        <a className="nav-link" href="#geral/visao-geral" aria-label="Visão geral" title="Visão geral" aria-current={conta === 'geral' ? 'page' : undefined}><LayoutDashboard /><span className="side-text">Visão geral</span></a>
        <p className="eyebrow minor">Contas</p>
        {listaContas.map(k => (
          <div key={k}>
            <a className="account-link" href={`#${k}/agenda`} aria-label={contas[k].nome} title={contas[k].nome} aria-current={conta === k}><Avatar conta={k} /><span className="side-text">{contas[k].nome}</span>{conta === k && <span className="tail"><ChevronDown /></span>}</a>
            {conta === k && <div className="subnav">{subpaginas.map(([p, nome, I]) => (
              <a key={p} className="nav-link" href={`#${k}/${p}`} aria-label={p === 'aprovacoes' && fila ? `${nome}, ${fila} ${fila === 1 ? 'peça' : 'peças'}` : nome} title={nome} aria-current={pagina === p ? 'page' : undefined}><I /><span className="side-text">{nome}</span>{p === 'aprovacoes' && fila > 0 && <span className="counter side-text">{fila}</span>}</a>
            ))}
              <button type="button" className="nav-link chamar" aria-label={'Chamar a Speed Post para ' + contas[k].nome} title="Escolha dias e quantidade, ou só chame" onClick={() => abrir({ tipo: 'chamar', conta: k })}><Zap /><span className="side-text">Chamar a Speed Post</span></button></div>}
          </div>
        ))}
      </nav>
      <div className="sidebar-foot">
        <button type="button" className="nav-link" aria-pressed={pausado} aria-label={pausado ? 'Retomar postagens' : 'Pausar postagens'} title={pausado ? 'Retomar postagens' : 'Pausar postagens'} onClick={() => acao('pausar', { pausado: !pausado }, pausado ? 'Postagens liberadas.' : 'Postagens pausadas.')}>{pausado ? <Play /> : <Pause />}<span className="side-text">{pausado ? 'Retomar postagens' : 'Pausar postagens'}</span></button>
        <button type="button" className="nav-link" aria-label="Dados" title="Dados" onClick={() => abrir({ tipo: 'dados' })}><Database /><span className="side-text">Dados</span></button>
        <button type="button" className="nav-link" aria-label={rotulo} title={rotulo} onClick={() => setTela({ slim: !tela.slim })}>{tela.slim ? <PanelLeftOpen /> : <PanelLeftClose />}<span className="side-text">Recolher menu</span></button>
      </div>
    </aside>
  );
}
export function MenuCelular() {
  const { conta, pagina, ir, abrir, pausado, acao } = useApp();
  return (
    <div className="mobile-nav">
      <div className="rail-title"><Marca /><BotaoIcone icone={pausado ? Play : Pause} rotulo={pausado ? 'Retomar postagens' : 'Pausar postagens'} classe="rail-button" onClick={() => acao('pausar', { pausado: !pausado }, pausado ? 'Postagens liberadas.' : 'Postagens pausadas.')} /><BotaoIcone icone={Database} rotulo="Dados" classe="rail-button" onClick={() => abrir({ tipo: 'dados' })} /></div>
      <Escolha rotulo="Selecionar conta" valor={conta} aoMudar={v => ir(v, v === 'geral' ? 'visao-geral' : 'agenda')} opcoes={[['geral', 'Visão geral'], ...listaContas.map((k): [string, string] => [k, contas[k].nome])]} />
      {conta !== 'geral' && <nav aria-label="Subpáginas">{subpaginas.map(([p, nome]) => <a key={p} href={`#${conta}/${p}`} aria-current={pagina === p ? 'page' : undefined}>{nome}</a>)}<button type="button" onClick={() => abrir({ tipo: 'chamar', conta })}>Speed Post</button></nav>}
    </div>
  );
}
