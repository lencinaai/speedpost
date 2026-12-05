import { Plus, Radio } from 'lucide-react';
import { conexoes, redes } from '../config/catalogo.ts';
import { cobertura } from '../dados/regras.ts';
import { curta } from '../dados/datas.ts';
import { useApp } from '../dados/loja.tsx';
import { Cabecalho, IconeRede } from '../componentes/Base.tsx';

export function Canais() {
  const { conta, canais, redesVisiveis, escopo, agora, abrir, ir, mudarCanais } = useApp();
  if (conta === 'geral') return null;
  return (<>
    <Cabecalho titulo="Canais" sub="Redes e agendas da conta selecionada." icone={Radio}><button type="button" className="action primary" onClick={() => abrir({ tipo: 'canal' })}><Plus />Adicionar rede</button></Cabecalho>
    <div className="network-grid">{redesVisiveis.map(r => {
      const estado = canais[conta][r]!, ate = cobertura(escopo, r, agora);
      return (
        <article key={r} className="network-card"><div className="cluster"><IconeRede rede={r} /><span><h3>{redes[r].nome}</h3><span className="muted">{conexoes[estado]}</span></span></div>
          <p className="muted">{ate ? 'Agendado até ' + curta(ate) : 'Sem agendamentos'}</p>
          <div className="cluster"><button type="button" className="action" onClick={() => ir(conta, 'agenda', r)}>Ver agenda</button>
            {estado === 'setup'
              ? <button type="button" className="action primary" onClick={() => mudarCanais(c => ({ ...c, [conta]: { ...c[conta], [r]: 'connected' } }), redes[r].nome + ' conectado.')}>Conectar</button>
              : <button type="button" className="action" onClick={() => confirm(`Desconectar ${redes[r].nome}? A rede sai da criação de conteúdo; o que já está agendado nela continua.`) && mudarCanais(c => ({ ...c, [conta]: { ...c[conta], [r]: 'setup' } }), redes[r].nome + ' desconectado.')}>Desconectar</button>}
            <a className="action" href={redes[r].url} target="_blank" rel="noopener noreferrer">Abrir na rede</a></div></article>);
    })}</div>
    <p className="muted">A conexão aqui é só uma marcação. O app ainda não conversa com as redes nem publica sozinho.</p>
  </>);
}
