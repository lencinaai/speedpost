import { useState, type RefObject } from 'react';
import { CalendarCheck, Check, Copy, MessageSquare, Pencil, Send, Trash2, Undo2 } from 'lucide-react';
import type { Metrica, Midia, Post } from '../dados/tipos.ts';
import { contas, metricas, redes } from '../config/catalogo.ts';
import { agendar, aprovar, atrasado, autorizado, desfazerPublicado, ehVertical, enviar, passou, pode, publicar, quando, versoes } from '../dados/regras.ts';
import { curta } from '../dados/datas.ts';
import { url } from '../dados/armazenamento.ts';
import { useApp } from '../dados/loja.tsx';
import { IconeRede, Selo, Setas, Vazio } from './Base.tsx';
import { Dialogo } from './Janelas.tsx';
import { Historico } from './CaixaAjuste.tsx';
import { Grafico } from './Grafico.tsx';

function Player({ midia, vertical, titulo, video }: { midia: Midia; vertical: boolean; titulo: string; video?: RefObject<HTMLVideoElement | null> }) {
  const [falhou, setFalhou] = useState(false);
  const u = url(midia.ref), classe = (vertical ? ' vertical' : '') + (/^(arq|disco):/.test(midia.ref) ? ' enviada' : '');
  if (falhou) return <Vazio>Não achei este arquivo: {midia.ref.replace(/^\w+:/, '')}</Vazio>;
  return midia.tipo === 'video'
    ? <video ref={video} className={'player' + classe} controls playsInline preload="metadata" src={u} poster={midia.capa && url(midia.capa)} aria-label={'Vídeo: ' + titulo} onError={() => setFalhou(true)} />
    : <img className={'poster' + classe} src={u} alt={'Imagem: ' + titulo} onError={() => setFalhou(true)} />;
}
export function MidiaDoPost({ post, video }: { post: Post; video?: RefObject<HTMLVideoElement | null> }) {
  const [n, setN] = useState(0);
  const m = post.midias, i = Math.min(n, m.length - 1);
  if (!m.length) return post.formato === 'Texto' ? null : <Vazio>Sem mídia. Edite a publicação para enviar.</Vazio>;
  return <><Player key={m[i].ref} midia={m[i]} vertical={ehVertical(post)} titulo={post.titulo} video={video} />
    {m.length > 1 && <div className="cluster" role="group" aria-label="Itens do carrossel">
      <button type="button" className="action" disabled={i === 0} onClick={() => setN(i - 1)}><Setas.E />Anterior</button><span className="muted" aria-live="polite">{i + 1} de {m.length}</span>
      <button type="button" className="action" disabled={i === m.length - 1} onClick={() => setN(i + 1)}>Próxima<Setas.D /></button></div>}</>;
}
function MetricasDoPost({ post }: { post: Post }) {
  const { tela, setTela } = useApp();
  const [aberto, setAberto] = useState(false);
  if (post.status !== 'published') return null;
  if (!post.metricas) return <p className="muted">Sem métricas. Elas dependem da conexão com a rede, que ainda não existe.</p>;
  if (!aberto) return <button type="button" className="action" onClick={() => setAberto(true)}>Ver analytics desta publicação</button>;
  const v = post.metricas[tela.metrica];
  return <section className="chart-panel"><h3 className="panel-title">{metricas[tela.metrica]}</h3>
    <Grafico metrica={tela.metrica} rotulo={metricas[tela.metrica] + ' desta publicação · dados fictícios'} dados={[[curta(post.data), Math.round(v * .38)], ['Dia 2', Math.round(v * .72)], ['Dia 3', v]]} />
    <div className="cluster">{(Object.keys(metricas) as Metrica[]).map(k => <button key={k} type="button" className="action" aria-pressed={tela.metrica === k} onClick={() => setTela({ metrica: k })}>{metricas[k]}</button>)}</div></section>;
}

export function Previa({ id }: { id: string }) {
  const { posts, agora, abrir, fechar, mudarPosts, acao } = useApp();
  const [copia, setCopia] = useState('');
  const p = posts.find(x => x.id === id);
  if (!p) return <Dialogo titulo="Publicação" lado><Vazio>Esta publicação não existe mais.</Vazio></Dialogo>;
  const outras = versoes(posts, p), naFila = [p, ...outras].filter(x => x.status === 'pending');
  const tarde = !p.hora || passou(p, agora), rede = redes[p.rede], livre = !p.execucao;
  const agir = async (f: (l: Post[]) => Post[], t: string) => { if (await mudarPosts(f, t)) fechar(); };
  const autorizar = async (ja: boolean) => { if (ja && !confirm(`Liberar a skill para postar agora em ${rede.nome}?`)) return; if (await acao('autorizar', { itens: [{ id, rev: p.rev }], agora: ja }, ja ? 'Liberado para postar agora.' : `Liberado para agendar em ${rede.nome}.`)) fechar(); };
  const copiar = () => navigator.clipboard.writeText(p.legenda).then(() => setCopia('Copiada'), () => setCopia('Não copiou'));
  const liberavel = livre && !p.exemplo && !autorizado(p) && ['pending', 'approved', 'failed'].includes(p.status);
  return (
    <Dialogo titulo={p.titulo} lado>
      <div className="cluster"><IconeRede rede={p.rede} /><strong>{rede.nome}</strong><span className="muted">{p.formato} · {quando(p)}{!p.hora && ' · sem horário no registro'}</span><Selo post={p} /></div>
      {p.execucao && <div className="highlight">{p.execucao.quem} começou a postar e ainda não registrou o resultado. Se parou no meio, confira na rede antes de liberar.<div className="cluster"><button type="button" className="action" onClick={() => acao('soltar', { id }, 'Solta. Precisa de novo ok para postar.')}>Conferi, não saiu</button></div></div>}
      {autorizado(p) && livre && <p className="highlight">Você liberou a skill para {p.autorizacao!.agora ? 'postar agora' : `agendar para ${quando(p)}`} em {rede.nome}. <button type="button" className="action" onClick={() => acao('revogar', { id }, 'Liberação retirada.')}>Retirar o ok</button></p>}
      {p.nota && <p className="highlight">{p.nota}</p>}
      <MidiaDoPost key={p.id} post={p} />
      <p className="caption">{p.legenda || <span className="muted">Sem legenda.</span>}</p>
      <div className="cluster entre"><span className="muted">{contas[p.conta].nome}{p.codigo && ' · ' + p.codigo}{p.tag && ' · #' + p.tag.replaceAll(' ', '')}</span>{p.legenda && <button type="button" className="action" onClick={copiar}><Copy />{copia || 'Copiar legenda'}</button>}</div>
      {p.obs && <p className="muted">{p.obs}</p>}
      <Historico post={p} />
      {outras.length > 0 && <div className="cluster"><strong>Outras versões</strong>{outras.map(o => <button key={o.id} type="button" className="action" title={`${o.formato} · ${quando(o)}`} onClick={() => { setCopia(''); abrir({ tipo: 'post', id: o.id }); }}><IconeRede rede={o.rede} />{redes[o.rede].nome}</button>)}</div>}
      {p.status === 'approved' && tarde && livre && <p className="highlight">O horário desta peça já passou. Edite a data para agendar.</p>}
      {livre && <div className="cluster">
        {liberavel && <button type="button" className="action primary" disabled={tarde} onClick={() => autorizar(false)}><CalendarCheck />{p.status === 'pending' ? 'Aprovar e agendar' : 'Liberar agendamento'}</button>}
        {liberavel && <button type="button" className="action" onClick={() => autorizar(true)}>Postar agora</button>}
        {pode(p, 'aprovar') && <button type="button" className="action" onClick={() => agir(l => aprovar(l, [id]), 'Aprovada. Ainda sem liberar postagem.')}><Check />Só aprovar</button>}
        {pode(p, 'aprovar') && naFila.length > 1 && <button type="button" className="action" onClick={() => abrir({ tipo: 'lote', ids: naFila.map(x => x.id) })}>Aprovar todas as versões</button>}
        {pode(p, 'enviar') && <button type="button" className="action primary" onClick={() => agir(l => enviar(l, id), 'Enviado para aprovação.')}><Send />Enviar para aprovação</button>}
        {pode(p, 'ajuste') && <button type="button" className="action" onClick={() => abrir({ tipo: 'ajuste', ids: [id], voltar: id })}><MessageSquare />Pedir ajuste</button>}
        {p.status === 'published' && p.antes && <button type="button" className="action" onClick={() => agir(l => desfazerPublicado(l, id), 'Desfeito. Voltou como estava antes.')}><Undo2 />Desfazer publicado</button>}
        {p.link ? <a className="action" href={p.link} target="_blank" rel="noopener noreferrer">Ver na rede</a> : pode(p, 'publicar') && <a className="action" href={rede.url} target="_blank" rel="noopener noreferrer">Abrir na rede</a>}
        {pode(p, 'agendar') && !autorizado(p) && <button type="button" className="action" disabled={tarde} onClick={() => agir(l => agendar(l, id, agora), 'Marcado como agendado por você.')}>Já agendei na rede</button>}
        {pode(p, 'publicar') && <button type="button" className="action" onClick={() => (p.status !== 'scheduled' || tarde || confirm(`Esta peça está agendada para ${quando(p)}, que ainda não chegou. Ela já saiu mesmo em ${rede.nome}?`)) && agir(l => publicar(l, id, atrasado(p, agora) ? { data: p.data, hora: p.hora } : agora), 'Marcado como publicado.')}>Já foi publicado</button>}
        <button type="button" className="action" onClick={() => abrir({ tipo: 'form', id })}><Pencil />Editar</button>
        <button type="button" className="action" onClick={() => abrir({ tipo: 'excluir', id })}><Trash2 />Excluir</button>
      </div>}
      <MetricasDoPost key={'m' + p.id} post={p} />
    </Dialogo>
  );
}
