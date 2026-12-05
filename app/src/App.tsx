import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { marca } from './config/marca.ts';
import { useApp } from './dados/loja.tsx';
import { Lateral, MenuCelular } from './componentes/Lateral.tsx';
import { ColunaDireita } from './componentes/ColunaDireita.tsx';
import { Janelas } from './componentes/Janelas.tsx';
import { Agenda } from './paginas/Agenda.tsx';
import { Criar } from './paginas/Criar.tsx';
import { Padrao } from './paginas/Padrao.tsx';
import { Aprovacoes } from './paginas/Aprovacoes.tsx';
import { Publicacoes } from './paginas/Publicacoes.tsx';
import { Analytics } from './paginas/Analytics.tsx';
import { Canais } from './paginas/Canais.tsx';
import { VisaoGeral } from './paginas/VisaoGeral.tsx';
import { BoasVindas } from './paginas/BoasVindas.tsx';
import { listaContas } from './config/catalogo.ts';

const paginas = { agenda: Agenda, criar: Criar, padrao: Padrao, aprovacoes: Aprovacoes, publicacoes: Publicacoes, analytics: Analytics, canais: Canais, 'visao-geral': VisaoGeral };

export function App() {
  const { pronto, erro, caiu, pausado, acao, pagina, conta, tela, aviso } = useApp();
  useEffect(() => { document.title = marca.nome; }, []);
  if (!pronto) return <p className="carga">{erro ? erro : 'Abrindo…'}</p>;
  if (!listaContas.length) return <div className="app"><BoasVindas /></div>;
  const Pagina = paginas[pagina];
  const coluna = pagina === 'agenda' && tela.coluna;
  return (
    <div className="app">
      <div className={`ps-shell${coluna ? '' : ' solo'}${tela.slim ? ' slim' : ''}`}>
        <Lateral /><MenuCelular />
        <main className="workspace">
          {caiu && <p className="faixa" role="alert">O app perdeu a ligação com o servidor. Abra pelo ícone da área de trabalho. Nada é salvo até voltar.</p>}
          {pausado && <p className="faixa" role="status">Postagens pausadas. A skill não agenda nem posta nada. <button type="button" className="action" onClick={() => acao('pausar', { pausado: false }, 'Postagens liberadas.')}>Retomar</button></p>}
          <motion.div key={conta + pagina} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .22, ease: 'easeOut' }}><Pagina /></motion.div>
        </main>
        {coluna && <ColunaDireita />}
      </div>
      <Janelas />
      <div role="status"><AnimatePresence>{aviso && <motion.div className="toast" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{aviso}</motion.div>}</AnimatePresence></div>
    </div>
  );
}
