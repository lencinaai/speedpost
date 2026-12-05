import { useRef, useState } from 'react';
import { CalendarCheck, Check, ListChecks, Pencil } from 'lucide-react';
import type { Post, Rede } from '../dados/tipos.ts';
import { contas, redes } from '../config/catalogo.ts';
import { abertos, acervo, aprovar, cronologico, filtrar, midiasPara, passou, pendentes, quando } from '../dados/regras.ts';
import { formatoPara, tipoDe } from '../dados/agenda.ts';
import { useApp } from '../dados/loja.tsx';
import { BarraFiltros, Cabecalho, IconeRede, Selo, Vazio } from '../componentes/Base.tsx';
import { CaixaAjuste, Historico } from '../componentes/CaixaAjuste.tsx';
import { MidiaDoPost } from '../componentes/Previa.tsx';

function Peca({ versoes, todas }: { versoes: Post[]; todas: Post[] }) {
  const { agora, abrir, acao, mudarPosts, redesVisiveis, canais } = useApp();
  const [fora, setFora] = useState<Rede[]>([]);
  const [ver, setVer] = useState(versoes[0].id);
  const [horas, setHoras] = useState<Record<string, { data: string; hora: string }>>({});
  const [indo, setIndo] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const p = versoes.find(v => v.id === ver) ?? versoes[0];
  const sel = versoes.filter(v => !fora.includes(v.rede)), tipo = tipoDe(p.formato);
  const q = (v: Post) => horas[v.id] ?? { data: v.data, hora: v.hora };
  const passados = sel.filter(v => !q(v).hora || passou(q(v), agora));
  const fazer = async (f: () => Promise<boolean>) => { if (indo) return; setIndo(true); await f(); setIndo(false); };
  const autorizar = (ja: boolean) => {
    if (ja && !confirm(`Liberar a skill para postar agora em ${sel.map(v => redes[v.rede].nome).join(', ')}?`)) return;
    fazer(() => acao('autorizar', { agora: ja, itens: sel.map(v => ({ id: v.id, rev: v.rev, ...q(v) })) }, ja ? 'Liberado para postar agora.' : 'Aprovado e liberado para agendar.'));
  };
  const tocarRede = (r: Rede) => {
    if (versoes.some(v => v.rede === r)) { setFora(f => f.includes(r) ? f.filter(x => x !== r) : [...f, r]); return; }
    const formato = formatoPara(tipo, r)!, midias = midiasPara(formato, p.midias);
    fazer(() => mudarPosts(l => [...l, { ...p, id: crypto.randomUUID(), rede: r, formato, midias, rev: undefined, link: undefined, obs: undefined, nota: undefined }], redes[r].nome + ' incluída. Confira a legenda dela.'));
  };
  return (
    <article className="peca">
      <div className="peca-midia"><MidiaDoPost key={p.id + (p.versao ?? 1)} post={p} video={video} /></div>
      <div className="peca-corpo">
        <div className="bar"><h2>{p.titulo}</h2><span className="muted">{contas[p.conta].nome}{p.codigo && ' · ' + p.codigo} · versão {p.versao ?? 1}</span></div>
        {p.nota && <p className="highlight">{p.nota}</p>}
        <div className="cluster" role="group" aria-label="Redes desta peça">{redesVisiveis.filter(r => formatoPara(tipo, r) && (versoes.some(v => v.rede === r) || canais[p.conta]?.[r] !== 'setup')).map(r => {
          const tem = versoes.some(v => v.rede === r), noutra = !tem && todas.find(v => v.rede === r);
          return <button key={r} type="button" className="rede-botao" aria-pressed={tem && !fora.includes(r)} disabled={!!noutra || indo} title={noutra ? `${redes[r].nome}: já tem versão fora desta fila` : tem ? redes[r].nome : 'Incluir ' + redes[r].nome} onClick={() => tocarRede(r)}><IconeRede rede={r} />{noutra && <Selo post={noutra} />}</button>;
        })}</div>
        <ul className="horarios">{sel.map(v => <li key={v.id}><button type="button" className="action" aria-pressed={v.id === p.id} aria-label={'Ver versão de ' + redes[v.rede].nome} onClick={() => setVer(v.id)}><IconeRede rede={v.rede} />{v.formato}</button>
          <input type="date" className="field" aria-label={'Data em ' + redes[v.rede].nome} value={q(v).data} onChange={e => e.target.value && setHoras({ ...horas, [v.id]: { ...q(v), data: e.target.value } })} />
          <input type="time" className="field" aria-label={'Horário em ' + redes[v.rede].nome} value={q(v).hora} onChange={e => e.target.value && setHoras({ ...horas, [v.id]: { ...q(v), hora: e.target.value } })} />
          {passados.includes(v) && <span className="erro">já passou</span>}</li>)}</ul>
        <p className="caption">{p.legenda || <span className="muted">Sem legenda.</span>}</p>
        <div className="cluster">
          <button type="button" className="action primary" disabled={!sel.length || !!passados.length || indo || p.exemplo} onClick={() => autorizar(false)}><CalendarCheck />Aprovar e agendar</button>
          <button type="button" className="action" disabled={!sel.length || indo || p.exemplo} onClick={() => autorizar(true)}>Aprovar e postar agora</button>
          {sel.some(v => v.status === 'pending') && <button type="button" className="action" disabled={!sel.length || indo} onClick={() => fazer(() => mudarPosts(l => aprovar(l, sel.map(v => v.id)), 'Aprovado e guardado no acervo. Não será agendado.'))}><Check />Só aprovar</button>}
          <button type="button" className="action" onClick={() => abrir({ tipo: 'form', id: p.id })}><Pencil />Editar legenda</button>
        </div>
        <p className="muted">{p.exemplo ? 'Exemplo fictício: não pode ser postado.' : 'O ok vale só para as redes marcadas e os horários acima.'}</p>
        <CaixaAjuste ids={sel.map(v => v.id)} video={p.midias[0]?.tipo === 'video'} pegarTempo={() => video.current?.currentTime} />
        <Historico post={p} />
      </div>
    </article>
  );
}
export function Aprovacoes() {
  const { escopo, filtros, abrir, acao, agora } = useApp();
  const fila = pendentes(escopo), lista = filtrar(fila, filtros);
  const vencidas = lista.filter(p => !p.hora || passou(p, agora));
  const agendarTodas = () => confirm(`Aprovar e liberar a skill para agendar ${lista.length} ${lista.length === 1 ? 'publicação' : 'publicações'}, cada uma no horário marcado?`)
    && acao('autorizar', { agora: false, itens: lista.map(p => ({ id: p.id, rev: p.rev, data: p.data, hora: p.hora })) }, 'Aprovadas e liberadas para agendar.');
  const pecas = [...Map.groupBy(lista, p => p.pecaId).values()];
  // acervo + liberadas para agendar cujo horário já passou (a skill não pode mais usar esse ok)
  const vencidasOk = escopo.filter(p => p.status === 'approved' && !p.execucao && !!p.autorizacao && !p.autorizacao.agora && passou(p, agora));
  const guardadas = [...Map.groupBy(filtrar([...acervo(escopo), ...vencidasOk], filtros), p => p.pecaId).values()];
  const corrigindo = [...Map.groupBy(escopo.filter(p => p.status === 'draft' && abertos(p).length).sort(cronologico), p => p.pecaId).values()];
  return (<>
    <Cabecalho titulo="Aprovações" sub="Confira, diga o que mudar ou libere para a skill agendar." icone={ListChecks} />
    <BarraFiltros />
    <div className="bar"><h2>{pecas.length} {pecas.length === 1 ? 'peça esperando você' : 'peças esperando você'}</h2>
      <span className="cluster"><button type="button" className="action primary" disabled={!lista.length || !!vencidas.length || lista.some(p => p.exemplo)} title={vencidas.length ? 'Há horário que já passou: ajuste antes.' : undefined} onClick={agendarTodas}><CalendarCheck />Aprovar e agendar todas</button>
      <button type="button" className="action" disabled={!lista.length} onClick={() => abrir({ tipo: 'lote', ids: lista.map(p => p.id) })}>Só aprovar todas</button></span></div>
    <div className="pecas">{pecas.length ? pecas.map(v => <Peca key={v[0].pecaId} versoes={v} todas={escopo.filter(p => p.pecaId === v[0].pecaId)} />) : <Vazio>Nada para aprovar com estes filtros.</Vazio>}</div>
    {guardadas.length > 0 && <section className="section-gap"><div className="bar"><h2>Acervo: aprovadas, sem agendar</h2><span className="muted">"Só aprovar" guarda aqui. Para a skill agendar, aperte "Aprovar e agendar".</span></div>
      <div className="pecas">{guardadas.map(v => <Peca key={v[0].pecaId} versoes={v} todas={escopo.filter(p => p.pecaId === v[0].pecaId)} />)}</div></section>}
    {corrigindo.length > 0 && <section className="section-gap"><div className="bar"><h2>Com a skill para corrigir</h2></div><div className="list">{corrigindo.map(v => <div key={v[0].pecaId} className="chart-panel"><button type="button" className="bar" onClick={() => abrir({ tipo: 'post', id: v[0].id })}><strong>{v[0].titulo}</strong><span className="cluster">{v.map(p => <IconeRede key={p.id} rede={p.rede} />)}<span className="muted">{quando(v[0])}</span></span></button><Historico post={v[0]} /></div>)}</div></section>}
  </>);
}
