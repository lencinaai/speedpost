import { Layers } from 'lucide-react';
import { cronologico, filtrar } from '../dados/regras.ts';
import { useApp } from '../dados/loja.tsx';
import { BarraFiltros, Cabecalho, Lista } from '../componentes/Base.tsx';
import { BotaoNova } from './Agenda.tsx';

export function Publicacoes() {
  const { escopo, filtros } = useApp();
  const posts = filtrar(escopo, filtros).sort((a, b) => cronologico(b, a));
  return (<>
    <Cabecalho titulo="Publicações" sub="Rascunhos, agendamentos e histórico da conta." icone={Layers}><BotaoNova /></Cabecalho>
    <BarraFiltros />
    <div className="bar"><h2>{posts.length} {posts.length === 1 ? 'publicação' : 'publicações'}</h2></div>
    <Lista posts={posts} vazio="Nenhuma publicação para estes filtros." />
  </>);
}
