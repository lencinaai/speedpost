import { useState } from 'react';
import { motion } from 'motion/react';
import { marca, chamarQuestionario, pedidoQuestionario } from '../config/marca.ts';

const passos = [
  ['Responda o questionário no Claude Code', 'As perguntas não são feitas nesta tela: o Claude pergunta numa conversa (redes, dias, horários, pasta, identidade) e cria as pastas e o perfil do Chrome.'],
  ['Suas contas aparecem aqui', 'Cada canal vira uma conta nesta tela, sozinho. Não precisa recarregar.'],
  ['Aprove e agende', 'A skill cria os vídeos e posts; você aprova, pede ajuste ou agenda daqui.'],
];
/** Primeira abertura: nenhuma conta ainda. As contas chegam pelo questionário (node speed.mjs conta ...). */
export function BoasVindas() {
  const [copiado, setCopiado] = useState(false);
  return (
    <main className="boas-vindas">
      <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .35, ease: 'easeOut' }}>
        <span className="brand-mark" aria-hidden><b /></span>
        <h1>Bem-vindo ao {marca.nome}</h1>
        <p className="muted">Aqui você aprova e agenda o que a skill speedpost cria. Ainda não há nenhuma conta.</p>
        <ol>{passos.map(([t, d], i) => <motion.li key={t} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .15 + i * .08 }}><strong>{t}</strong><span>{d}</span></motion.li>)}</ol>
        <div className="cluster">
          <a className="action primary" href={chamarQuestionario()}>Começar o questionário</a>
          <button type="button" className="action" onClick={() => navigator.clipboard.writeText(pedidoQuestionario).then(() => setCopiado(true))}>{copiado ? 'Pedido copiado' : 'Copiar o pedido'}</button>
        </div>
        <p className="muted pequeno">O botão abre uma conversa nova no app do Claude (aba Code) com o pedido já escrito: é só enviar. O Claude entende o pedido porque a skill speedpost está instalada nele. Se o botão não abrir (por exemplo, no Claude Code pelo terminal), copie o pedido e cole numa conversa nova: <code>{pedidoQuestionario}</code></p>
      </motion.section>
    </main>
  );
}
