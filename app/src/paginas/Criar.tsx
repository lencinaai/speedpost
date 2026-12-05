import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, Lightbulb, Plus, Send, Sparkles, Trash2 } from 'lucide-react';
import type { Agenda, Ciclo, Pedido, Rede, Tipo } from '../dados/tipos.ts';
import { redes } from '../config/catalogo.ts';
import { chamarSkill } from '../config/marca.ts';
import { autorizado } from '../dados/regras.ts';
import { curta } from '../dados/datas.ts';
import { agendaPadrao, avisoVoz, formatoPara, gerarVagas, listaTipos, rodizio, somarMin, tipoDe, tipos } from '../dados/agenda.ts';
import { lerPlano } from '../dados/armazenamento.ts';
import { useApp } from '../dados/loja.tsx';
import { BotaoIcone, Cabecalho, IconeRede, Quadro, Vazio } from '../componentes/Base.tsx';

const semana: [number, string][] = [[1, 'Seg'], [2, 'Ter'], [3, 'Qua'], [4, 'Qui'], [5, 'Sex'], [6, 'Sáb'], [0, 'Dom']];
const turnos = [['manha', 'Manhã'], ['tarde', 'Tarde'], ['noite', 'Noite']] as const;
const alternar = <T,>(l: T[], v: T) => l.includes(v) ? l.filter(x => x !== v) : [...l, v];
const numero = (v: string, max: number) => Math.min(max, Math.max(0, Math.floor(+v) || 0));

function BotoesRede({ tipo, valor, aoMudar }: { tipo?: Tipo; valor: Rede[]; aoMudar: (r: Rede[]) => void }) {
  const { redesVisiveis, conta, canais } = useApp();
  const ativa = (r: Rede) => conta === 'geral' || canais[conta]?.[r] !== 'setup';
  return <div className="cluster" role="group" aria-label={'Redes' + (tipo ? ' para ' + tipos[tipo].plural : '')}>{redesVisiveis.filter(r => (!tipo || formatoPara(tipo, r)) && (ativa(r) || valor.includes(r))).map(r => <button key={r} type="button" className="rede-botao" title={redes[r].nome} aria-pressed={valor.includes(r)} onClick={() => aoMudar(alternar(valor, r))}><IconeRede rede={r} /></button>)}</div>;
}
/** Intervalo em minutos por dentro; na tela, minutos ou horas. */
function Intervalo({ rotulo, valor, aoMudar, min }: { rotulo: string; valor: number; aoMudar: (n: number) => void; min: number }) {
  const [un, setUn] = useState(valor && valor % 60 === 0 ? 60 : 1);
  return <label>{rotulo}<span className="cluster"><input type="number" className="field curto" min={min} value={+(valor / un).toFixed(2)} onChange={e => aoMudar(Math.max(min, Math.min(1440, Math.round((+e.target.value || 0) * un))))} />
    <select className="select" aria-label={'Unidade: ' + rotulo} value={un} onChange={e => setUn(+e.target.value)}><option value={1}>minutos</option><option value={60}>horas</option></select></span></label>;
}
function EditorAgenda({ a, mudar }: { a: Agenda; mudar: (a: Agenda) => void }) {
  const { agora } = useApp();
  return <div className="campos">
    <div className="trio"><label>Começar em<input type="date" className="field" min={agora.data} value={a.inicio} onChange={e => e.target.value && mudar({ ...a, inicio: e.target.value })} /></label>
      <Intervalo rotulo="Intervalo entre peças" valor={a.intervalo} min={1} aoMudar={intervalo => mudar({ ...a, intervalo })} />
      <Intervalo rotulo="Intervalo entre redes" valor={a.entreRedes} min={0} aoMudar={entreRedes => mudar({ ...a, entreRedes: Math.min(720, entreRedes) })} /></div>
    <fieldset><legend>Dias</legend><div className="cluster">{semana.map(([n, t]) => <button key={n} type="button" className="action" aria-pressed={a.dias.includes(n)} onClick={() => mudar({ ...a, dias: alternar(a.dias, n) })}>{t}</button>)}</div></fieldset>
    <fieldset><legend>Turnos</legend>{turnos.map(([k, nome]) => {
      const t = a.turnos[k], m = (c: Partial<typeof t>) => mudar({ ...a, turnos: { ...a.turnos, [k]: { ...t, ...c } } });
      return <div key={k} className="turno"><label className="checkbox"><input type="checkbox" checked={t.ligado} onChange={e => m({ ligado: e.target.checked })} />{nome}</label>
        <label className="linha"><input type="number" className="field curto" aria-label={'Peças por dia: ' + nome} min={0} max={20} disabled={!t.ligado} value={t.qtd} onChange={e => m({ qtd: numero(e.target.value, 20) })} />por dia</label>
        <label className="linha">de<input type="time" className="field" aria-label={nome + ', de'} disabled={!t.ligado} value={t.de} onChange={e => m({ de: e.target.value })} /></label>
        <label className="linha">até<input type="time" className="field" aria-label={nome + ', até'} disabled={!t.ligado} value={t.ate} onChange={e => m({ ate: e.target.value })} /></label></div>;
    })}</fieldset></div>;
}
const Avisos = ({ lista }: { lista: string[] }) => <>{lista.filter(Boolean).map(t => <p key={t} className="highlight">{t}</p>)}</>;

interface Semente { q: Record<Tipo, number>; obs: string }
/** Ciclos da pasta da skill que ainda têm peça a fazer. */
function Planejamento({ aoMontar }: { aoMontar: (s: Semente) => void }) {
  const { conta, posts, pedidos } = useApp();
  const [ciclos, setCiclos] = useState<Ciclo[]>([]), [erro, setErro] = useState('');
  useEffect(() => { lerPlano().then(setCiclos, e => setErro((e as Error).message)); }, []);
  const noPedido = (c: string) => pedidos.some(p => p.conta === conta && ['fila', 'fazendo'].includes(p.status) && p.obs.includes(c));
  const abertos = ciclos.filter(c => c.conta === conta).map(c => ({ ...c, pecas: c.pecas.map(p => ({ ...p, estado: posts.some(x => x.conta === conta && x.codigo === p.codigo) ? 'no app' : noPedido(p.codigo) ? 'no pedido' : 'a fazer' })) })).filter(c => c.pecas.some(p => p.estado !== 'no app'));
  if (erro) return <p className="highlight">Não li o planejamento: {erro}</p>;
  return <>{abertos.map(c => {
    const fazer = c.pecas.filter(p => p.estado === 'a fazer');
    const montar = () => { const q = { reel: 0, post: 0, carrossel: 0 }; for (const p of fazer) q[p.tipo]++; aoMontar({ q, obs: `Ciclo ${c.numero}, ${c.tema}. Seguir o FLUXO-DE-CRIACAO. Fazer estas peças, com estes códigos:\n${fazer.map(p => `${p.codigo} · ${p.nome}`).join('\n')}` }); };
    return <section key={c.numero} className="chart-panel"><div className="bar"><h2>Planejado · ciclo {c.numero}, {c.tema}</h2><button type="button" className="action primary" disabled={!fazer.length} onClick={montar}><Sparkles />Montar pedido com {fazer.length} {fazer.length === 1 ? 'peça' : 'peças'}</button></div>
      <ol className="previsao">{c.pecas.map(p => <li key={p.codigo}><strong>{p.codigo}</strong> {p.nome} <span className="muted">· {p.estado}</span></li>)}</ol></section>;
  })}</>;
}
function NovoPedido({ semente }: { semente?: Semente }) {
  const { conta, posts, ideias, agora, acao, redesVisiveis, canais } = useApp();
  const todas = (t: Tipo) => redesVisiveis.filter(r => formatoPara(t, r) && (conta === 'geral' || canais[conta][r] !== 'setup'));
  const [q, setQ] = useState<Record<Tipo, number>>(semente?.q ?? { reel: 0, post: 0, carrossel: 0 });
  const [r, setR] = useState<Record<Tipo, Rede[]>>(() => ({ reel: todas('reel'), post: todas('post'), carrossel: todas('carrossel') }));
  const [a, setA] = useState(() => agendaPadrao(agora.data));
  const [semIdeia, setSemIdeia] = useState<string[]>([]), [obs, setObs] = useState(semente?.obs ?? ''), [indo, setIndo] = useState(false);
  const { vagas, avisos } = useMemo(() => conta === 'geral' ? { vagas: [], avisos: [] } : gerarVagas(rodizio(q), a, posts, conta, agora), [q, a, posts, conta, agora]);
  const total = q.reel + q.post + q.carrossel, semRede = listaTipos.filter(t => q[t] && !r[t].length);
  const usar = ideias.filter(i => i.conta === conta && !i.pedidoId && q[i.tipo] > 0), escolhidas = usar.filter(i => !semIdeia.includes(i.id));
  const sobra = listaTipos.filter(t => escolhidas.filter(i => i.tipo === t).length > q[t]);
  return <section className="chart-panel campos">
    <h2 className="panel-title">Criar novas peças</h2>
    {listaTipos.map(t => <div key={t} className="tipo-linha"><label className="linha"><input type="number" className="field curto" min={0} max={50} aria-label={'Quantidade de ' + tipos[t].plural} value={q[t]} onChange={e => setQ({ ...q, [t]: numero(e.target.value, 50) })} /><strong>{tipos[t].plural}</strong></label><BotoesRede tipo={t} valor={r[t]} aoMudar={v => setR({ ...r, [t]: v })} /></div>)}
    {usar.length > 0 && <fieldset><legend>Ideias que entram neste pedido</legend>{usar.map(i => <label key={i.id} className="checkbox"><input type="checkbox" checked={!semIdeia.includes(i.id)} onChange={() => setSemIdeia(alternar(semIdeia, i.id))} /><span><strong>{tipos[i.tipo].nome}</strong> · {i.texto}</span></label>)}</fieldset>}
    <EditorAgenda a={a} mudar={setA} />
    <label>Observações para a skill<textarea className="field" rows={obs.includes('\n') ? 8 : 2} maxLength={3000} value={obs} onChange={e => setObs(e.target.value)} /></label>
    <Avisos lista={[avisoVoz(q.reel), sobra.length ? `Há mais ideias do que ${sobra.map(t => tipos[t].plural.toLowerCase()).join(' e ')} pedidos. A skill vai usar as primeiras.` : '', semRede.length ? 'Escolha pelo menos uma rede para ' + semRede.map(t => tipos[t].plural.toLowerCase()).join(' e ') + '.' : '', ...avisos]} />
    {vagas.length > 0 && <div><strong>Horários previstos</strong><ol className="previsao">{vagas.map((v, i) => <li key={i}>{curta(v.data)} · {v.hora} · {tipos[v.tipo].nome}</li>)}</ol></div>}
    <div className="cluster"><button type="button" className="action primary" disabled={!total || vagas.length !== total || !!semRede.length || indo} onClick={async () => {
      setIndo(true);
      if (await acao('pedido', { conta, quantidades: q, redes: r, ideias: escolhidas.map(i => i.id), entreRedes: a.entreRedes, obs, vagas }, 'Pedido na fila. Diga: Speed Post, roda a fila.')) { setQ({ reel: 0, post: 0, carrossel: 0 }); setObs(''); }
      setIndo(false);
    }}><Send />Pôr na fila da skill</button>{conta !== 'geral' && <a className="action" href={chamarSkill(conta)}>Chamar a Speed Post</a>}<span className="muted">Isto libera só a criação. Cada peça passa por Aprovações antes de sair.</span></div>
  </section>;
}
function Ideias() {
  const { conta, ideias, acao } = useApp();
  const [texto, setTexto] = useState<Record<Tipo, string>>({ reel: '', post: '', carrossel: '' });
  const minhas = ideias.filter(i => i.conta === conta);
  return <section className="chart-panel"><h2 className="panel-title folga"><Lightbulb /> Caixa de ideias</h2><div className="ideias">{listaTipos.map(t => <div key={t} className="campos">
    <form className="campos" onSubmit={async e => { e.preventDefault(); if (texto[t].trim() && await acao('ideia', { conta, tipo: t, texto: texto[t] }, 'Ideia guardada.')) setTexto(x => ({ ...x, [t]: '' })); }}>
      <label>{tipos[t].plural}<textarea className="field" rows={3} maxLength={2000} value={texto[t]} onChange={e => setTexto({ ...texto, [t]: e.target.value })} /></label><button className="action" disabled={!texto[t].trim()}><Plus />Guardar ideia</button></form>
    <ul className="lista-ideias">{minhas.filter(i => i.tipo === t).toReversed().map(i => <li key={i.id}><span>{i.texto}<small className="muted">{i.usadaEm ? 'Usada em ' + i.usadaEm : i.pedidoId ? 'Em um pedido' : 'Livre'}</small></span>{!i.pedidoId && <BotaoIcone icone={Trash2} rotulo="Apagar ideia" onClick={() => acao('excluir-ideia', { id: i.id })} />}</li>)}</ul></div>)}</div></section>;
}
const nomes: Record<Pedido['status'], string> = { fila: 'Na fila', fazendo: 'Fazendo', pronto: 'Entregue', cancelado: 'Cancelado' };
function Pedidos() {
  const { conta, pedidos, acao } = useApp();
  const l = pedidos.filter(p => p.conta === conta).toReversed();
  if (!l.length) return null;
  return <section className="chart-panel"><h2 className="panel-title folga">Pedidos</h2><div className="list">{l.slice(0, 20).map(p => <div key={p.id} className="post-row entre"><span><strong>{listaTipos.filter(t => p.quantidades[t]).map(t => `${p.quantidades[t]} ${p.quantidades[t] === 1 ? tipos[t].nome : tipos[t].plural}`.toLowerCase()).join(', ')}</strong><small className="muted"> · {nomes[p.status]}{p.pegoPor && ' · ' + p.pegoPor} · {p.vagas.filter(v => v.pecaId).length} de {p.vagas.length} entregues</small></span>
    {(p.status === 'fila' || p.status === 'fazendo') && <button type="button" className="action" onClick={() => confirm('Cancelar este pedido? O que já foi entregue fica.') && acao('cancelar-pedido', { id: p.id }, 'Pedido cancelado.')}>Cancelar</button>}</div>)}</div></section>;
}
/** Peças já aprovadas, sem data liberada: escolhe, marca as redes e libera em lote. */
function Prontas() {
  const { escopo, conta, posts, agora, acao } = useApp();
  const prontas = escopo.filter(p => p.status === 'approved' && !autorizado(p) && !p.execucao && !p.exemplo);
  const pecas = [...Map.groupBy(prontas, p => p.pecaId).values()];
  const [marc, setMarc] = useState<string[]>([]), [rs, setRs] = useState<Rede[]>(() => [...new Set(prontas.map(p => p.rede))]), [a, setA] = useState(() => agendaPadrao(agora.data)), [indo, setIndo] = useState(false);
  const fila = pecas.filter(v => marc.includes(v[0].pecaId)).map(v => v.filter(p => rs.includes(p.rede))).filter(v => v.length);
  const q = { reel: 0, post: 0, carrossel: 0 }; for (const v of fila) q[tipoDe(v[0].formato)]++;
  const { vagas, avisos } = conta === 'geral' ? { vagas: [], avisos: [] } : gerarVagas(rodizio(q), a, posts, conta, agora, fila.flat().map(p => p.id));
  const livres = [...fila], plano = vagas.map(vaga => { const i = livres.findIndex(v => tipoDe(v[0].formato) === vaga.tipo); return { vaga, versoes: livres.splice(i, 1)[0] }; });
  const itens = plano.flatMap(({ vaga, versoes }) => versoes.map((p, i) => ({ id: p.id, rev: p.rev, ...somarMin(vaga.data, vaga.hora, i * a.entreRedes) })));
  return <section className="chart-panel campos"><h2 className="panel-title">Agendar peças aprovadas</h2>
    {!pecas.length ? <Vazio>Nenhuma peça aprovada sem agendamento. Use "Só aprovar" em Aprovações para juntar peças aqui.</Vazio> : <>
      <div className="list">{pecas.map(v => <label key={v[0].pecaId} className="post-row checkbox"><input type="checkbox" checked={marc.includes(v[0].pecaId)} onChange={() => setMarc(alternar(marc, v[0].pecaId))} /><span className="mini-quadro"><Quadro midia={v[0].midias[0]} conta={v[0].conta} /></span><strong>{v[0].titulo}</strong><span className="cluster">{v.map(p => <IconeRede key={p.id} rede={p.rede} />)}</span></label>)}</div>
      <fieldset><legend>Redes</legend><BotoesRede valor={rs} aoMudar={setRs} /></fieldset><EditorAgenda a={a} mudar={setA} /><Avisos lista={avisos} />
      {plano.length > 0 && <ol className="previsao">{plano.map(({ vaga, versoes }) => <li key={versoes[0].id}>{curta(vaga.data)} · {vaga.hora} · {versoes[0].titulo} · {versoes.map(p => redes[p.rede].nome).join(', ')}</li>)}</ol>}
      <div className="cluster"><button type="button" className="action primary" disabled={!itens.length || plano.length !== fila.length || indo} onClick={async () => { setIndo(true); if (await acao('autorizar', { itens }, `${itens.length} liberadas para a skill agendar.`)) setMarc([]); setIndo(false); }}><CalendarCheck />Liberar {itens.length} {itens.length === 1 ? 'agendamento' : 'agendamentos'}</button><span className="muted">Vale como seu ok para estas peças, redes e horários.</span></div></>}
  </section>;
}
export function Criar() {
  const [aba, setAba] = useState<'criar' | 'prontas'>('criar');
  const [semente, setSemente] = useState<Semente & { n: number }>();
  return <><Cabecalho titulo="Criar" sub="Peça à Speed Post o que fazer, em que redes e quando." icone={Sparkles}><div className="segmented" role="group" aria-label="O que fazer"><button type="button" aria-pressed={aba === 'criar'} onClick={() => setAba('criar')}>Criar novas</button><button type="button" aria-pressed={aba === 'prontas'} onClick={() => setAba('prontas')}>Agendar prontas</button></div></Cabecalho>
    {aba === 'criar' ? <><Planejamento aoMontar={s => setSemente({ ...s, n: (semente?.n ?? 0) + 1 })} /><NovoPedido key={semente?.n ?? 0} semente={semente} /><Ideias /><Pedidos /></> : <Prontas />}</>;
}
