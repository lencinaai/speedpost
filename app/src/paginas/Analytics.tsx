import { ChartNoAxesCombined, Eye, MousePointer2, Users } from 'lucide-react';
import type { Conta, Metrica, Rede } from '../dados/tipos.ts';
import { contas, listaContas, metricas, redes } from '../config/catalogo.ts';
import { comMetricas, filtrar, serie, total } from '../dados/regras.ts';
import { useApp } from '../dados/loja.tsx';
import { Avatar, Cabecalho, Cartao, Escolha, EscolhaRede, IconeRede, Lista, Vazio } from '../componentes/Base.tsx';
import { Grafico, valor } from '../componentes/Grafico.tsx';

const cartoes = [['views', Eye], ['reach', Users], ['engagement', MousePointer2]] as const;

export function Painel({ geral }: { geral?: boolean }) {
  const { escopo, filtros, setFiltro, tela, setTela, agora, redesVisiveis, ir } = useApp();
  const m = tela.metrica, periodo = +tela.periodo;
  const posts = comMetricas(filtrar(escopo, { rede: filtros.rede, formato: '', status: '', tag: '' }), periodo, agora.data);
  const chaves: string[] = geral ? listaContas : redesVisiveis;
  const ranking = chaves.map(k => ({ k, v: total(posts.filter(p => (geral ? p.conta : p.rede) === k), m) })).sort((a, b) => b.v - a.v);
  const max = Math.max(ranking[0]?.v ?? 0, 1);
  const destaques = posts.toSorted((a, b) => b.metricas![m] - a.metricas![m]).slice(0, 5);
  const n = new Set(posts.map(p => p.rede)).size;
  return (<>
    <div className="filter-row"><EscolhaRede />
      <Escolha rotulo="Período" valor={tela.periodo} aoMudar={p => setTela({ periodo: p })} opcoes={[['7', 'Últimos 7 dias'], ['30', 'Últimos 30 dias'], ['90', 'Últimos 90 dias']]} />
      <Escolha rotulo="Métrica" valor={m} aoMudar={x => setTela({ metrica: x as Metrica })} opcoes={Object.entries(metricas)} /></div>
    <div className="metrics">{cartoes.map(([k, I]) => <Cartao key={k} nome={metricas[k]} valor={posts.length ? valor(total(posts, k), k) : '—'} icone={I} detalhe={`${posts.length} ${posts.length === 1 ? 'publicação' : 'publicações'} no período`} />)}</div>
    <section className="chart-panel"><h2 className="panel-title">{metricas[m]} ao longo do tempo</h2>{posts.length ? <Grafico dados={serie(posts, periodo, m, agora.data)} metrica={m} rotulo={metricas[m] + ' no período'} /> : <Vazio>Sem dados neste período.</Vazio>}</section>
    <div className="chart-grid">
      <section className="chart-panel"><h2 className="panel-title">{geral ? 'Por conta' : 'Por rede'}</h2>{posts.length ? <div className="bars">{ranking.map(({ k, v }) => (
        <button key={k} type="button" className="bar-row" aria-pressed={geral ? undefined : filtros.rede === k} onClick={() => geral ? ir(k, 'analytics') : setFiltro({ rede: filtros.rede === k ? '' : k })}>
          <span className="cluster">{geral ? <><Avatar conta={k as Conta} />{contas[k as Conta].nome}</> : <><IconeRede rede={k as Rede} />{redes[k as Rede].nome}</>}</span>
          <span className="bar-track"><i style={{ width: Math.round(v * 100 / max) + '%' }} /></span><strong>{valor(v, m, true)}</strong></button>))}</div> : <Vazio>Sem dados no período.</Vazio>}</section>
      <section className="chart-panel"><h2 className="panel-title folga">Publicações em destaque</h2><Lista posts={destaques} vazio="Sem publicações no período." /></section>
    </div>
    <p className="muted">{posts.some(p => p.exemplo) && 'Dados fictícios · '}{n} {n === 1 ? 'rede' : 'redes'} com métricas no período</p>
  </>);
}
export const Analytics = () => <><Cabecalho titulo="Analytics" sub="Desempenho das publicações desta conta." icone={ChartNoAxesCombined} /><Painel /></>;
