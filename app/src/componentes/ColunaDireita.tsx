import { PanelRightClose } from 'lucide-react';
import { redes } from '../config/catalogo.ts';
import { agendados, cobertura, filtrar } from '../dados/regras.ts';
import { curta, dia, diasDe, mesmoMes, nomeMes, somarMes } from '../dados/datas.ts';
import { useApp } from '../dados/loja.tsx';
import { BotaoIcone, Capa, IconeRede, Quadro, Setas, Vazio } from './Base.tsx';
import { semana } from './Calendario.tsx';

export function ColunaDireita() {
  const { escopo, filtros, agora, tela, setTela, abrir, redesVisiveis } = useApp();
  const posts = filtrar(agendados(escopo, agora), filtros), [prox, ...resto] = posts;
  const mes = (n: number) => setTela({ dia: somarMes(tela.dia, n) });
  return (
    <aside className="right-rail" aria-label="Resumo da agenda">
      <div className="rail-title"><h2>Próxima publicação</h2><BotaoIcone icone={PanelRightClose} rotulo="Recolher coluna lateral" classe="rail-button" onClick={() => setTela({ coluna: false })} /></div>
      {prox ? <button type="button" className="feature" onClick={() => abrir({ tipo: 'post', id: prox.id })}><Capa post={prox} /><span className="feature-copy"><IconeRede rede={prox.rede} /><h3>{prox.titulo}</h3><small>{curta(prox.data)} · {prox.hora} · {prox.formato}</small></span></button> : <Vazio>Sem publicações agendadas.</Vazio>}
      <div className="mini">
        <div className="rail-title"><strong>{nomeMes(tela.dia)}</strong><span className="cluster"><BotaoIcone icone={Setas.E} rotulo="Mês anterior" classe="rail-button" onClick={() => mes(-1)} /><BotaoIcone icone={Setas.D} rotulo="Próximo mês" classe="rail-button" onClick={() => mes(1)} /></span></div>
        <div className="mini-grid">{semana.map(d => <small key={d}>{d[0]}</small>)}
          {diasDe(tela.dia, 'mes').map(d => mesmoMes(d, tela.dia)
            ? <button key={d} type="button" className={posts.some(p => p.data === d) ? 'has' : ''} aria-label={curta(d)} aria-pressed={d === tela.dia} onClick={() => setTela({ dia: d, visao: 'dia' })}>{dia(d).getUTCDate()}</button>
            : <span key={d} />)}</div>
      </div>
      {resto.length > 0 && <section><h2 className="panel-title folga">Na sequência</h2><div className="rail-stack">{resto.slice(0, 4).map(p => (
        <button key={p.id} type="button" className="rail-post" onClick={() => abrir({ tipo: 'post', id: p.id })}><Quadro midia={p.midias[0]} conta={p.conta} /><span><strong>{p.titulo}</strong><small>{curta(p.data)} · {p.hora} · {redes[p.rede].nome}</small></span></button>))}</div></section>}
      <section><h2 className="panel-title">Agendado até</h2><ul className="coverage">{redesVisiveis.map(r => {
        const c = cobertura(escopo, r, agora);
        return <li key={r}><IconeRede rede={r} /><span>{redes[r].nome}</span><time>{c ? curta(c) : '—'}</time></li>;
      })}</ul></section>
    </aside>
  );
}
