import { useEffect, useState } from 'react';
import { Zap } from 'lucide-react';
import type { Ciclo, Conta } from '../dados/tipos.ts';
import { contas } from '../config/catalogo.ts';
import { chamarSkill } from '../config/marca.ts';
import { diasDoPerfil } from '../dados/regras.ts';
import { avisoVoz, horariosLivres, listaTipos, padraoDe, resumoPadrao, tipos } from '../dados/agenda.ts';
import { curta } from '../dados/datas.ts';
import { lerPlano } from '../dados/armazenamento.ts';
import { useApp } from '../dados/loja.tsx';
import { Dialogo } from './Janelas.tsx';

const opcoes: [number, string][] = [[1, '1 dia'], [2, '2 dias'], [3, '3 dias'], [7, '1 semana'], [14, '2 semanas']];
const modos = [['padrao', 'Padrão, sem quantidade'], ['pecas', 'Escolher o total'], ['tipo', 'Reels, posts e carrosséis']] as const;
const num = (v: string, min: number, max: number) => Math.min(max, Math.max(min, Math.floor(+v) || 0));

/** Monta o comando por seleção ou texto livre e abre o Claude com ele pronto. Não cria nem envia nada sozinho. */
export function Chamar({ conta }: { conta: Conta }) {
  const { posts, pedidos, padroes, agora, fechar } = useApp();
  const padrao = padraoDe(padroes, conta), reelsPadrao = padrao.filter(v => v.tipo === 'reel').length;
  const [completar, setCompletar] = useState(false), [dia, setDia] = useState(agora.data);
  const [dias, setDias] = useState(1), [modo, setModo] = useState<'padrao' | 'pecas' | 'tipo'>('padrao'), [pecas, setPecas] = useState(3);
  const [q, setQ] = useState({ reel: 1, post: 1, carrossel: 1 }), [inicio, setInicio] = useState(''), [texto, setTexto] = useState('');
  const [plano, setPlano] = useState<Ciclo[]>([]);
  useEffect(() => { lerPlano().then(setPlano, () => {}); }, []);
  const abertos = pedidos.filter(p => p.conta === conta && ['fila', 'fazendo'].includes(p.status));
  const livres = horariosLivres(dia, padrao, posts, pedidos, conta, agora), naFila = abertos.flatMap(p => p.vagas).filter(v => v.data === dia && !v.pecaId).map(v => v.hora).sort();
  const porDia = modo === 'padrao' ? padrao.length : modo === 'tipo' ? q.reel + q.post + q.carrossel : pecas, total = completar ? livres.length : dias * porDia;
  const vazios = diasDoPerfil(posts, pedidos, conta, agora.data, 120).slice(inicio ? 0 : 1).filter(d => d.situacao === 'vazio' && d.data >= inicio).slice(0, dias);
  const obs = abertos.map(p => p.obs).join('\n');
  const planejadas = plano.filter(c => c.conta === conta).flatMap(c => c.pecas).filter(p => !posts.some(x => x.conta === conta && x.codigo === p.codigo) && !obs.includes(p.codigo)).length;
  const extra = texto.trim() ? `\n${texto.trim()}` : '';
  const quanto = modo === 'padrao' ? 'no padrão do perfil' : modo === 'tipo' ? listaTipos.filter(t => q[t]).map(t => `${q[t]} ${(q[t] === 1 ? tipos[t].nome : tipos[t].plural).toLowerCase()}`).join(', ') + ' por dia' : `${pecas} ${pecas === 1 ? 'peça' : 'peças'} por dia`;
  const param = modo === 'padrao' ? '' : modo === 'tipo' ? ' ' + listaTipos.map(t => `${t}=${q[t]}`).join(' ') : ` pecas=${pecas}`;
  const comando = completar
    ? `Complete o dia ${dia} até o final, a partir do que já está agendado, na ordem do nosso planejamento.${livres.length ? `\nUse: pedir-dia conta=${conta} data=${dia} completar=sim` : ''}${naFila.length ? '\nFaça também o que já está na fila desse dia.' : ''}`
    : `Crie posts para ${dias} ${dias === 1 ? 'dia' : 'dias'}, ${quanto}, ${inicio ? `a partir de ${inicio}` : 'a partir do próximo dia vazio'}.\nUse: pedir-dia conta=${conta} dias=${dias}${param}${inicio ? ` data=${inicio}` : ''}`;
  const avisos = [total > planejadas && `São ${total} peças e há ${planejadas} planejadas. A skill planeja o que falta antes de criar.`,
    avisoVoz(completar ? livres.filter(v => v.tipo === 'reel').length : modo === 'tipo' ? q.reel * dias : modo === 'padrao' ? reelsPadrao * dias : Math.ceil(total * .4))];
  const pode = completar ? livres.length + naFila.length > 0 : porDia > 0 && (modo === 'padrao' || porDia <= 9);
  return (
    <Dialogo titulo="Chamar a Speed Post">
      <p className="muted">{contas[conta].nome}</p>
      <div className="campos">
        <div className="segmented" role="group" aria-label="O que pedir"><button type="button" aria-pressed={!completar} onClick={() => setCompletar(false)}>Criar dias novos</button><button type="button" aria-pressed={completar} onClick={() => setCompletar(true)}>Completar um dia</button></div>
        {completar ? <label>Dia para completar<input type="date" className="field" min={agora.data} value={dia} onChange={e => e.target.value && setDia(e.target.value)} /></label> : <>
          <fieldset><legend>Para quantos dias</legend><div className="cluster">{opcoes.map(([n, t]) => <button key={n} type="button" className="action" aria-pressed={dias === n} onClick={() => setDias(n)}>{t}</button>)}
            <label className="linha"><input type="number" className="field curto" min={1} max={30} aria-label="Quantidade de dias" value={dias} onChange={e => setDias(num(e.target.value, 1, 30))} />dias</label></div></fieldset>
          <fieldset><legend>Quanto por dia</legend><div className="cluster">{modos.map(([m, t]) => <button key={m} type="button" className="action" aria-pressed={modo === m} onClick={() => setModo(m)}>{t}</button>)}</div>
            {modo === 'tipo' && <div className="cluster">{listaTipos.map(t => <label key={t} className="linha"><input type="number" className="field curto" min={0} max={9} aria-label={tipos[t].plural + ' por dia'} value={q[t]} onChange={e => setQ({ ...q, [t]: num(e.target.value, 0, 9) })} />{tipos[t].plural}</label>)}</div>}
            {modo === 'pecas' && <label className="linha"><input type="number" className="field curto" min={1} max={9} aria-label="Peças por dia" value={pecas} onChange={e => setPecas(num(e.target.value, 1, 9))} />peças, na ordem do ciclo</label>}</fieldset>
          <label>Começar em (vazio = próximo dia livre)<input type="date" className="field" min={agora.data} value={inicio} onChange={e => setInicio(e.target.value)} /></label></>}
        <label>Quer explicar algo?<textarea className="field" rows={3} maxLength={600} value={texto} onChange={e => setTexto(e.target.value)} placeholder="Ex.: foco em confeitaria, um reel mais engraçado." /></label>
        {completar ? <p className="highlight">{livres.length ? <><strong>{livres.length} {livres.length === 1 ? 'peça nova' : 'peças novas'}</strong>: {livres.map(v => `${v.hora} ${tipos[v.tipo].nome.toLowerCase()}`).join(', ')}</> : 'Nenhum horário livre do padrão nesse dia.'}{naFila.length > 0 && <><br />Já na fila: {naFila.join(', ')}</>}</p>
          : <p className="highlight"><strong>{total} {total === 1 ? 'peça' : 'peças'}</strong>{vazios.length > 0 && <> · {vazios.length > 6 ? `${curta(vazios[0].data)} até ${curta(vazios.at(-1)!.data)}` : vazios.map(d => curta(d.data)).join(', ')}</>}{modo === 'padrao' && <><br />Por dia, {resumoPadrao(padrao)}.</>}</p>}
        {avisos.filter(Boolean).map(a => <p key={String(a)} className="muted">{a}</p>)}
        {!completar && modo !== 'padrao' && porDia > 9 && <p className="erro">No máximo 9 peças por dia.</p>}
        <div className="cluster">
          {pode ? <a className="action primary" href={chamarSkill(conta, comando + extra)} onClick={() => setTimeout(fechar, 300)}><Zap />Abrir o Claude com este pedido</a> : <button type="button" className="action primary" disabled>Abrir o Claude com este pedido</button>}
          <a className="action" href={chamarSkill(conta, extra.trim())} onClick={() => setTimeout(fechar, 300)}>{extra ? 'Mandar só o que escrevi' : 'Só chamar e explicar lá'}</a>
        </div>
        <a className="action" href={`#${conta}/padrao`} onClick={fechar}>Ver ou mudar o padrão</a>
        <p className="muted">O texto chega pronto no Claude. Nada começa antes de você enviar.</p>
      </div>
    </Dialogo>
  );
}
