import { useState } from 'react';
import { Plus, Save, SlidersHorizontal, Trash2, Zap } from 'lucide-react';
import type { Conta, Tipo, VagaPadrao } from '../dados/tipos.ts';
import { chamarSkill } from '../config/marca.ts';
import { avisoVoz, listaTipos, padraoDe, resumoPadrao, tipos, turnoDe, turnosDoDia } from '../dados/agenda.ts';
import { useApp } from '../dados/loja.tsx';
import { BotaoIcone, Cabecalho, Escolha } from '../componentes/Base.tsx';

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const ordenar = (l: VagaPadrao[]) => l.toSorted((a, b) => a.hora.localeCompare(b.hora));

function Editor({ conta, salvo }: { conta: Conta; salvo: VagaPadrao[] }) {
  const { acao } = useApp();
  const [l, setL] = useState(salvo), [indo, setIndo] = useState(false);
  const mudou = JSON.stringify(ordenar(l)) !== JSON.stringify(ordenar(salvo));
  const repetido = new Set(l.map(v => v.hora)).size < l.length, vazio = l.some(v => !v.hora);
  const conta1 = (t: Tipo, turno?: string) => l.filter(v => v.tipo === t && (!turno || turnoDe(v.hora) === turno)).length;
  /** Mudar o número põe ou tira horários daquele turno. */
  const ajustar = (t: Tipo, k: (typeof turnosDoDia)[number], n: number) => {
    let novo = [...l];
    while (novo.filter(v => v.tipo === t && turnoDe(v.hora) === k.id).length > n) { const i = novo.findLastIndex(v => v.tipo === t && turnoDe(v.hora) === k.id); novo.splice(i, 1); }
    while (novo.filter(v => v.tipo === t && turnoDe(v.hora) === k.id).length < n && novo.length < 20) {
      const livres = [60, 30, 15].flatMap(p => Array.from({ length: Math.floor((k.ate - k.de) / p) + 1 }, (_, i) => hhmm(k.de + i * p))).filter(h => !novo.some(v => v.hora === h));
      if (!livres.length) break;
      novo = ordenar([...novo, { hora: livres[0], tipo: t }]);
    }
    setL(novo);
  };
  const mudar = (i: number, c: Partial<VagaPadrao>) => setL(l.map((v, j) => j === i ? { ...v, ...c } : v));
  return <>
    <section className="chart-panel campos"><div className="bar"><h2>Quanto por turno e por dia</h2><span className="cluster">
      {mudou && <button type="button" className="action" onClick={() => setL(salvo)}>Desfazer</button>}
      <button type="button" className="action primary" disabled={!mudou || repetido || vazio || !l.length || indo} onClick={async () => { setIndo(true); await acao('padrao', { conta, vagas: ordenar(l) }, 'Padrão salvo. A skill passa a seguir este.'); setIndo(false); }}><Save />Salvar padrão</button></span></div>
      <div className="padrao-tabela"><table><thead><tr><th scope="col">Turno</th>{listaTipos.map(t => <th key={t} scope="col">{tipos[t].plural}</th>)}<th scope="col">Total</th></tr></thead>
        <tbody>{turnosDoDia.map(k => <tr key={k.id}><th scope="row">{k.nome}</th>{listaTipos.map(t => <td key={t}><input type="number" className="field curto" min={0} max={12} aria-label={`${tipos[t].plural}, ${k.nome}`} value={conta1(t, k.id)} onChange={e => ajustar(t, k, Math.min(12, Math.max(0, Math.floor(+e.target.value) || 0)))} /></td>)}<td>{l.filter(v => turnoDe(v.hora) === k.id).length}</td></tr>)}</tbody>
        <tfoot><tr><th scope="row">Dia</th>{listaTipos.map(t => <td key={t}>{conta1(t)}</td>)}<td>{l.length}</td></tr></tfoot></table></div>
      {avisoVoz(conta1('reel')) && <p className="highlight">Por dia: {avisoVoz(conta1('reel'))}</p>}</section>
    <section className="chart-panel campos"><div className="bar"><h2>Horários</h2><button type="button" className="action" disabled={l.length >= 20} onClick={() => setL([...l, { hora: '', tipo: 'post' }])}><Plus />Horário</button></div>
      <ul className="padrao-horas">{l.map((v, i) => <li key={i}><input type="time" className="field" aria-label={`Horário ${i + 1}`} value={v.hora} onChange={e => mudar(i, { hora: e.target.value })} /><Escolha rotulo={`Tipo do horário ${i + 1}`} valor={v.tipo} aoMudar={t => mudar(i, { tipo: t as Tipo })} opcoes={listaTipos.map((t): [string, string] => [t, tipos[t].nome])} /><BotaoIcone icone={Trash2} rotulo={`Tirar horário ${i + 1}`} onClick={() => setL(l.filter((_, j) => j !== i))} /></li>)}</ul>
      {repetido && <p className="erro">Há dois itens no mesmo horário.</p>}
      <p className="muted">Cada peça sai no mesmo horário em todas as redes do tipo dela. Posts e carrosséis não vão para o YouTube.</p></section>
    <section className="chart-panel campos"><h2 className="panel-title">Executar</h2><p>{resumoPadrao(salvo)} por dia.</p>
      <div className="cluster">{mudou ? <button type="button" className="action primary" disabled>Salve o padrão antes</button> : <a className="action primary" href={chamarSkill(conta, `Execute o padrão do perfil no próximo dia vazio.\nUse: pedir-dia conta=${conta} dias=1`)}><Zap />Executar no próximo dia livre</a>}<span className="muted">Abre o Claude com o pedido pronto. Você só envia.</span></div></section>
  </>;
}
export function Padrao() {
  const { conta, padroes } = useApp();
  if (conta === 'geral') return null;
  const salvo = padraoDe(padroes, conta);
  return <><Cabecalho titulo="Padrão" sub="O que a Speed Post faz quando você não diz quantidade." icone={SlidersHorizontal} /><Editor key={conta + JSON.stringify(salvo)} conta={conta} salvo={salvo} /></>;
}
