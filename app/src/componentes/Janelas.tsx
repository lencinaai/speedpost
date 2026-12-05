import { useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { contas, listaContas, listaRedes, redes } from '../config/catalogo.ts';
import { aprovar } from '../dados/regras.ts';
import { useApp } from '../dados/loja.tsx';
import { BotaoIcone, IconeRede, Vazio } from './Base.tsx';
import { Chamar } from './Chamar.tsx';
import { CaixaAjuste } from './CaixaAjuste.tsx';
import { marcarTrazidos, postsAntigos, trazerAntigos } from '../dados/armazenamento.ts';
import { Previa } from './Previa.tsx';
import { Formulario } from './Formulario.tsx';

/** podeFechar protege formulário com alterações. */
export function Dialogo({ titulo, lado, podeFechar, children }: { titulo: string; lado?: boolean; podeFechar?: () => boolean; children: ReactNode }) {
  const { fechar } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  const tentar = () => { if (!podeFechar || podeFechar()) fechar(); };
  return (
    <dialog ref={ref} className={lado ? 'post-dialog' : ''} aria-labelledby="titulo-janela" onCancel={e => { if (e.target === ref.current) { e.preventDefault(); tentar(); } }} onMouseDown={e => { if (e.target === ref.current) tentar(); }}>
      <div className="dialog-head"><h2 id="titulo-janela">{titulo}</h2><BotaoIcone icone={X} rotulo="Fechar" onClick={tentar} /></div>
      <div className="dialog-body">{children}</div>
    </dialog>
  );
}

export function Janelas() {
  const { janela } = useApp();
  switch (janela?.tipo) {
    case 'post': return <Previa key="post" id={janela.id} />;
    case 'form': return <Formulario key={'form' + janela.id} id={janela.id} />;
    case 'lote': return <Lote key="lote" ids={janela.ids} />;
    case 'ajuste': return <Ajuste key="ajuste" ids={janela.ids} voltar={janela.voltar} />;
    case 'excluir': return <Excluir key="excluir" id={janela.id} />;
    case 'chamar': return <Chamar key="chamar" conta={janela.conta} />;
    case 'canal': return <NovoCanal key="canal" />;
    case 'dados': return <DadosLocais key="dados" />;
    default: return null;
  }
}

function Lote({ ids }: { ids: string[] }) {
  const { posts, mudarPosts, fechar } = useApp();
  const alvo = posts.filter(p => ids.includes(p.id) && p.status === 'pending');
  const marcas = listaContas.filter(k => alvo.some(p => p.conta === k)).map(k => contas[k].nome).join(', ');
  const n = alvo.length;
  const confirmar = async () => { if (await mudarPosts(l => aprovar(l, ids), n === 1 ? 'Publicação aprovada.' : n + ' publicações aprovadas.')) fechar(); };
  return <Dialogo titulo="Confirmar aprovação"><p><strong>{n}</strong> {n === 1 ? 'publicação' : 'publicações'} de <strong>{marcas}</strong>.</p>
    <div className="cluster"><button type="button" className="action" onClick={fechar}>Cancelar</button><button type="button" className="action primary" disabled={!n} onClick={confirmar}>Confirmar aprovação</button></div></Dialogo>;
}
function Ajuste({ ids, voltar }: { ids: string[]; voltar: string }) {
  const { abrir, posts } = useApp();
  const alvo = posts.filter(p => ids.includes(p.id));
  return <Dialogo titulo="Pedir ajuste"><p className="muted">{alvo[0]?.titulo} · {alvo.map(p => redes[p.rede].nome).join(', ')}</p>
    <CaixaAjuste ids={ids} video={alvo.some(p => p.midias[0]?.tipo === 'video')} aoEnviar={() => abrir({ tipo: 'post', id: voltar })} /></Dialogo>;
}
function Excluir({ id }: { id: string }) {
  const { posts, mudarPosts, abrir, fechar } = useApp();
  const p = posts.find(x => x.id === id);
  return <Dialogo titulo="Excluir publicação"><p>Excluir <strong>{p?.titulo}</strong>{p && <>, versão de {redes[p.rede].nome}</>}? A mídia enviada só para ela também sai. Não dá para desfazer.</p>
    <div className="cluster"><button type="button" className="action" onClick={() => abrir({ tipo: 'post', id })}>Cancelar</button><button type="button" className="action primary" onClick={async () => { if (await mudarPosts(l => l.filter(x => x.id !== id), 'Publicação excluída.')) fechar(); }}>Excluir</button></div></Dialogo>;
}
function NovoCanal() {
  const { conta, nomeEscopo, redesVisiveis, mudarCanais, fechar } = useApp();
  const faltam = listaRedes.filter(r => !redesVisiveis.includes(r));
  return <Dialogo titulo="Adicionar rede">{conta === 'geral' || !faltam.length ? <Vazio>Todas as redes disponíveis já estão nesta conta.</Vazio> : <><p>{nomeEscopo}</p><div className="network-grid">{faltam.map(r => (
    <button key={r} type="button" className="action" onClick={async () => { if (await mudarCanais(c => ({ ...c, [conta]: { ...c[conta], [r]: 'setup' } }), redes[r].nome + ' adicionado.')) fechar(); }}><IconeRede rede={r} />{redes[r].nome}</button>))}</div></>}</Dialogo>;
}
function DadosLocais() {
  const { posts, mudarPosts } = useApp();
  const [antigos, setAntigos] = useState(0);
  useEffect(() => { postsAntigos().then(l => setAntigos(l.length)); }, []);
  const trazer = async () => { try { const l = await trazerAntigos(); if (await mudarPosts(p => [...p, ...l.filter(n => !p.some(x => x.id === n.id))], l.length + ' trazidas do navegador.')) { await marcarTrazidos(); setAntigos(0); } } catch (e) { alert((e as Error).message); } };
  return <Dialogo titulo="Dados">
    <p><strong>{posts.length}</strong> {posts.length === 1 ? 'publicação' : 'publicações'} no app.</p>
    <p className="muted">Tudo fica salvo neste computador, na pasta app\dados, com uma cópia por dia dos últimos 14 dias de uso.</p>
    {antigos > 0 && <p className="highlight">Há {antigos} {antigos === 1 ? 'publicação' : 'publicações'} de uma versão antiga guardadas neste navegador. <button type="button" className="action" onClick={trazer}>Trazer para o app</button></p>}
  </Dialogo>;
}
