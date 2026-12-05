// Duas superfícies separadas. TELA: a pessoa. SKILL: Claude e Codex, sem nenhuma ação de aprovar, autorizar, pausar ou soltar.
import type { Agora, Conta, Dados, Ideia, Midia, Pedido, Post, Rede, Tipo } from '../src/dados/tipos.ts';
import { contas, redes } from '../src/config/catalogo.ts';
import { abertos, autorizado, diasDoPerfil, ehVideo, midiasPara, passou } from '../src/dados/regras.ts';
import { agendaPadrao, formatoPara, gerarVagas, horariosLivres, listaTipos, padraoDe, resumoPadrao, somarMin, tipoDe } from '../src/dados/agenda.ts';
import { agoraBrasilia } from '../src/dados/datas.ts';
import { plano } from './plano.ts';
import { caminho, Erro, ler, mudar, noArquivo, novoId, selo, soma } from './banco.ts';

const iso = () => new Date().toISOString();
const texto = (v: unknown, nome: string, max = 5000) => { if (typeof v !== 'string' || !v.trim()) throw new Erro(400, `Falta ${nome}.`); if (v.length > max) throw new Erro(400, `${nome} passou de ${max} caracteres.`); return v.trim(); };
const conta = (v: unknown): Conta => { if (typeof v !== 'string' || !Object.hasOwn(contas, v)) throw new Erro(400, Object.keys(contas).length ? `Conta inválida. Use: ${Object.keys(contas).join(', ')}.` : 'Nenhuma conta ainda. Rode o questionário (node speed.mjs conta ...).'); return v as Conta; };
const rede = (v: unknown): Rede => { if (typeof v !== 'string' || !Object.hasOwn(redes, v)) throw new Erro(400, `Rede inválida. Use: ${Object.keys(redes).join(', ')}.`); return v as Rede; };
const DATA = /^\d{4}-\d{2}-\d{2}$/, HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const achar = (d: Dados, id: unknown) => { const p = d.posts.find(x => x.id === id); if (!p) throw new Erro(404, 'Publicação não encontrada.'); return p; };
const toque = (p: Post) => { p.rev = (p.rev ?? 0) + 1; };
const VALIDADE = 12 * 36e5;
const venceu = (p: Post) => !!p.autorizacao?.agora && Date.now() - Date.parse(p.autorizacao.em) > VALIDADE;
/** Outra versão da mesma peça, na mesma rede e conta, que já saiu ou está na fila da rede. */
const duplicada = (d: Dados, p: Post) => d.posts.find(o => o.id !== p.id && o.conta === p.conta && o.rede === p.rede && tipoDe(o.formato) === tipoDe(p.formato)
  && (o.pecaId === p.pecaId || (!!p.codigo && o.codigo === p.codigo)) && (['scheduled', 'published'].includes(o.status) || !!o.execucao));
const perderOk = (p: Post, motivo: string) => { p.autorizacao = undefined; p.status = 'pending'; p.nota = motivo; toque(p); };
/** Devolve para Aprovações tudo que mudou depois do ok ou venceu. */
function conferirSelos() {
  const ruins = ler().posts.filter(p => autorizado(p) && !p.execucao && (venceu(p) || selo(p) !== p.autorizacao!.selo));
  if (ruins.length) mudar(d => { for (const r of ruins) perderOk(achar(d, r.id), venceu(r) ? 'O ok para postar agora venceu depois de 12 horas. Aprove de novo.' : 'A mídia, a legenda ou o horário mudou depois do seu ok. Confira e aprove de novo.'); });
}
const publico = (p: Post) => ({ id: p.id, codigo: p.codigo, peca: p.pecaId, conta: p.conta, rede: p.rede, titulo: p.titulo, formato: p.formato, data: p.data, hora: p.hora, status: p.execucao ? 'em execução' : autorizado(p) ? 'autorizado' : p.status, link: p.link, nota: p.nota });

type Corpo = Record<string, any>;
export const tela: Record<string, (c: Corpo) => unknown> = {
  /** Salva edições da tela. rev antigo = alguém mudou antes: recusa em vez de sobrescrever. */
  posts: ({ salvar = [], excluir = [] }) => mudar(d => {
    for (const n of salvar as Post[]) {
      conta(n.conta); rede(n.rede);
      if (!DATA.test(n.data) || (n.hora && !HORA.test(n.hora)) || !Array.isArray(n.midias)) throw new Erro(400, 'Publicação com campo inválido.');
      const i = d.posts.findIndex(p => p.id === n.id), v = d.posts[i];
      if (!v) { d.posts.push({ ...n, versao: n.versao ?? 1, rev: 1, autorizacao: undefined, execucao: undefined }); continue; }
      if ((v.rev ?? 0) !== (n.rev ?? 0)) throw new Erro(409, 'Esta peça mudou enquanto você editava. A tela foi atualizada, confira e refaça.');
      if (v.execucao) throw new Erro(409, 'A skill está postando esta peça agora. Espere o resultado.');
      const novo: Post = { ...n, execucao: undefined, autorizacao: n.status === 'approved' ? v.autorizacao : undefined };
      const mudou = selo(v) !== selo(novo);
      d.posts[i] = novo; toque(novo);
      if (mudou && v.status === 'approved' && novo.status === 'approved') perderOk(novo, 'Você editou depois de aprovar. Confira e aprove de novo.');
      else if (mudou && v.status === 'scheduled' && novo.status === 'scheduled') novo.nota = 'Editado só aqui. O que já foi agendado na rede não muda sozinho.';
    }
    for (const id of excluir as string[]) { const p = d.posts.find(x => x.id === id); if (p?.execucao) throw new Erro(409, 'A skill está postando esta peça agora.'); d.posts = d.posts.filter(x => x.id !== id); }
  }),
  /** Aprovar e agendar, ou postar agora. Vale só para esta peça, rede e horário. */
  autorizar: ({ itens, agora }) => mudar(d => {
    const a = agoraBrasilia();
    if (!Array.isArray(itens) || !itens.length) throw new Erro(400, 'Escolha pelo menos uma rede.');
    for (const it of itens) {
      const p = achar(d, it.id);
      if (it.rev !== undefined && (p.rev ?? 0) !== it.rev) throw new Erro(409, 'Esta peça mudou enquanto você olhava. Confira de novo antes de aprovar.');
      const nome = `${p.codigo ?? p.titulo} em ${redes[p.rede].nome}`;
      if (p.execucao || !['pending', 'approved', 'failed'].includes(p.status)) throw new Erro(409, `${nome}: não dá para autorizar neste estado.`);
      if (p.exemplo) throw new Erro(400, `${nome}: é um exemplo fictício e não pode ser postado.`);
      if (p.formato !== 'Texto' && !p.midias.length) throw new Erro(400, `${nome}: sem mídia.`);
      if (p.midias.some(m => !caminho(m.ref))) throw new Erro(400, `${nome}: arquivo de mídia não encontrado.`);
      if (duplicada(d, p)) throw new Erro(409, `${nome}: esta peça já foi postada ou agendada nessa rede.`);
      if (agora) { p.data = a.data; p.hora = a.hora; }
      else {
        if (it.data) p.data = it.data; if (it.hora) p.hora = it.hora;
        if (!DATA.test(p.data) || !HORA.test(p.hora)) throw new Erro(400, `${nome}: escolha data e horário.`);
        if (passou(p, a)) throw new Erro(400, `${nome}: o horário ${p.hora} de ${p.data} já passou.`);
      }
      p.status = 'approved'; p.nota = undefined;
      p.autorizacao = { em: iso(), selo: selo(p), ...(agora ? { agora: true } : {}) };
      toque(p);
    }
  }),
  revogar: ({ id }) => mudar(d => { const p = achar(d, id); if (p.execucao) throw new Erro(409, 'A skill já começou a postar esta peça.'); p.autorizacao = undefined; toque(p); }),
  /** Depois de conferir na rede que a postagem interrompida não saiu. */
  soltar: ({ id }) => mudar(d => { const p = achar(d, id); p.execucao = undefined; p.autorizacao = undefined; p.status = 'approved'; p.nota = 'Postagem interrompida. Você conferiu que não saiu.'; toque(p); }),
  /** O modo de operação do perfil: só ele muda, na página Padrão. */
  padrao: ({ conta: c, vagas }) => mudar(d => {
    const k = conta(c);
    if (!Array.isArray(vagas) || !vagas.length || vagas.length > 20 || vagas.some(v => !HORA.test(v.hora) || !listaTipos.includes(v.tipo)) || new Set(vagas.map(v => v.hora)).size < vagas.length) throw new Erro(400, 'Padrão inválido: de 1 a 20 horários, sem repetir.');
    d.padrao = { ...d.padrao, [k]: vagas.map(v => ({ hora: v.hora, tipo: v.tipo })).sort((a, b) => a.hora.localeCompare(b.hora)) };
  }),
  canais: ({ canais }) => mudar(d => { d.canais = canais; }),
  pausar: ({ pausado }) => mudar(d => { d.pausado = !!pausado; }),
  ideia: c => mudar(d => { if (!listaTipos.includes(c.tipo)) throw new Erro(400, 'Escolha o tipo.'); const i: Ideia = { id: novoId(), conta: conta(c.conta), tipo: c.tipo, texto: texto(c.texto, 'a ideia', 2000), em: iso() }; d.ideias.push(i); return i; }),
  'excluir-ideia': ({ id }) => mudar(d => { d.ideias = d.ideias.filter(i => i.id !== id); }),
  pedido: c => mudar(d => {
    const k = conta(c.conta), q = {} as Pedido['quantidades'], r = {} as Pedido['redes'];
    for (const t of listaTipos) {
      q[t] = Number(c.quantidades?.[t] ?? 0); r[t] = (c.redes?.[t] ?? []).map(rede).filter((x: Rede) => formatoPara(t, x));
      if (!Number.isInteger(q[t]) || q[t] < 0 || q[t] > 50) throw new Erro(400, 'Quantidade de 0 a 50 por tipo.');
      if (q[t] && !r[t].length) throw new Erro(400, 'Escolha pelo menos uma rede para cada tipo pedido.');
    }
    const n = q.reel + q.post + q.carrossel;
    if (!n) throw new Erro(400, 'Peça pelo menos uma peça.');
    const vagas = (c.vagas ?? []) as Pedido['vagas'];
    if (vagas.length !== n || vagas.some(v => !DATA.test(v.data) || !HORA.test(v.hora) || !listaTipos.includes(v.tipo)) || listaTipos.some(t => vagas.filter(v => v.tipo === t).length !== q[t])) throw new Erro(400, 'Os horários não batem com as quantidades. Confira a prévia.');
    const ideias = d.ideias.filter(i => (c.ideias ?? []).includes(i.id) && i.conta === k && !i.pedidoId && q[i.tipo] > 0);
    const p: Pedido = { id: novoId(), conta: k, em: iso(), status: 'fila', quantidades: q, redes: r, ideias: ideias.map(i => i.id), obs: String(c.obs ?? '').slice(0, 3000).trim(), entreRedes: Math.min(720, Math.max(0, Number(c.entreRedes) || 0)), vagas: vagas.map(v => ({ tipo: v.tipo, data: v.data, hora: v.hora })) };
    for (const i of ideias) i.pedidoId = p.id;
    d.pedidos.push(p); return p;
  }),
  'cancelar-pedido': ({ id }) => mudar(d => { const p = d.pedidos.find(x => x.id === id); if (!p) throw new Erro(404, 'Pedido não encontrado.'); p.status = 'cancelado'; for (const i of d.ideias) if (i.pedidoId === id && !i.usadaEm) i.pedidoId = undefined; }),
};

function midiasDe(lista: unknown): Midia[] {
  if (!Array.isArray(lista) || !lista.length) throw new Erro(400, 'Falta "midias": lista de caminhos completos dos arquivos.');
  return lista.map(p => {
    const ref = 'disco:' + texto(p, 'o caminho da mídia', 1000);
    if (!caminho(ref)) throw new Erro(400, `Arquivo não encontrado ou fora da pasta de trabalho: ${p}`);
    return { ref, tipo: /\.(mp4|mov|webm)$/i.test(p) ? 'video' : 'imagem' };
  });
}
const legendaDe = (c: Corpo, r: Rede) => String(c.legendas?.[r] ?? c.legenda ?? '').trim();
function conferirFormato(f: Post['formato'], m: Midia[]) {
  const ok = midiasPara(f, m);
  if (!ok.length) throw new Erro(400, `O formato ${f} precisa de ${ehVideo(f) ? 'vídeo' : 'imagem'}.`);
  return ok;
}

export const skill: Record<string, (c: Corpo) => unknown> = {
  /** Questionário: cria ou atualiza uma conta (um canal). id = nome da pasta do canal. */
  conta: c => mudar(d => {
    const id = texto(c.id, '"id"', 40);
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw new Erro(400, 'id: letras minúsculas, números e hífen (o nome da pasta do canal).');
    const nome = texto(c.nome, '"nome"', 60), sigla = String(c.sigla ?? nome.split(/\s+/).map(w => w.replace(/[^\p{L}\p{N}]/gu, '')[0] ?? '').join('').slice(0, 2)).toUpperCase().slice(0, 3);
    const cor = /^#[0-9a-f]{6}$/i.test(c.cor ?? '') ? c.cor : ['#ffad7e', '#b6c5a2', '#efd08f', '#e9a8c5', '#b3c1f1'][Object.keys(d.contas ?? {}).length % 5];
    const canais = [...new Set((Array.isArray(c.redes) ? c.redes : String(c.redes ?? '').split(',')).map((r: string) => r.trim()).filter(Boolean).map(rede))];
    if (!canais.length) throw new Erro(400, 'Falta "redes" (ex.: redes=ig,tt,yt).');
    d.contas = { ...d.contas, [id]: { nome, sigla, cor, canais } };
    d.canais[id] = Object.fromEntries(canais.map(r => [r, d.canais[id]?.[r] ?? 'connected']));
    return { id, nome, sigla, cor, canais };
  }),
  /** Tudo que há para fazer, numa chamada. */
  resumo: ({ conta: c }) => {
    conferirSelos();
    const k = c ? conta(c) : undefined, tudo = ler(), a: Agora = agoraBrasilia();
    const d = k ? { ...tudo, posts: tudo.posts.filter(p => p.conta === k), pedidos: tudo.pedidos.filter(p => p.conta === k) } : tudo;
    return {
      agora: a, pausado: d.pausado, ...(k ? { perfil: contas[k].nome, padrao: { resumo: resumoPadrao(padraoDe(d.padrao, k)), horarios: padraoDe(d.padrao, k).map(v => `${v.hora} ${v.tipo}`) }, dias: diasDoPerfil(d.posts, d.pedidos, k, a.data) } : {}),
      pedidos: d.pedidos.filter(p => p.status === 'fila' || p.status === 'fazendo').map(p => ({ id: p.id, conta: p.conta, status: p.status, quantidades: p.quantidades, pegoPor: p.pegoPor })),
      ajustes: d.posts.filter(p => p.status === 'draft' && abertos(p).length).length,
      liberados: d.pausado ? 0 : d.posts.filter(p => autorizado(p) && !p.execucao).length,
      semResultado: d.posts.filter(p => p.execucao).map(publico),
      conferirNaRede: d.posts.filter(p => p.status === 'scheduled' && !p.exemplo && passou(p, a)).length,
    };
  },
  agenda: ({ de, ate, conta: k }) => ler().posts.filter(p => !p.exemplo && (!de || p.data >= de) && (!ate || p.data <= ate) && (!k || p.conta === k)).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora)).map(publico),
  /** Pedido dele no chat ou no botão ("crie 3 dias") vira um pedido do app por dia. Só cria: aprovar continua na tela. */
  'pedir-dia': c => {
    const k = conta(c.conta), a = agoraBrasilia(), dias = Number(c.dias ?? 1), n = Number(c.pecas ?? 3);
    const porTipo = listaTipos.some(t => c[t] !== undefined), q = { reel: Number(c.reel ?? 0), post: Number(c.post ?? 0), carrossel: Number(c.carrossel ?? 0) };
    const completar = c.completar === 'sim', padrao = completar || (!porTipo && c.pecas === undefined && c.de === undefined && c.mais !== 'sim');
    const pedidas = porTipo ? q.reel + q.post + q.carrossel : n;
    if (completar && (!c.data || dias > 1 || porTipo || c.pecas !== undefined || c.de !== undefined || c.mais !== undefined)) throw new Erro(400, 'completar=sim usa só conta= e data=.');
    if (!Number.isInteger(dias) || dias < 1 || dias > 30) throw new Erro(400, 'dias: de 1 a 30.');
    if ([n, ...Object.values(q)].some(x => !Number.isInteger(x) || x < 0) || pedidas < 1 || pedidas > 9) throw new Erro(400, 'De 1 a 9 peças por dia.');
    if (c.data !== undefined && (!DATA.test(c.data) || c.data < a.data)) throw new Erro(400, 'Dia inválido. Use data=AAAA-MM-DD, de hoje em diante.');
    if (c.de !== undefined && (!HORA.test(c.de) || c.de > '21:30' || dias > 1 || !c.data)) throw new Erro(400, 'de=HH:MM (até 21:30) vale para um dia só, com data=.');
    if (c.mais === 'sim' && (dias > 1 || !c.data)) throw new Erro(400, 'mais=sim vale para um dia só, com data=.');
    const situacoes = diasDoPerfil(ler().posts, ler().pedidos, k, c.data ?? somarMin(a.data, '00:00', 1440).data, 120);
    if (c.data && dias === 1 && c.mais !== 'sim' && !completar && situacoes[0].situacao !== 'vazio') throw new Erro(409, `${c.data} já está "${situacoes[0].situacao}", com ${situacoes[0].pecas} peças. Para preencher o que falta, use completar=sim. Para uma quantidade certa a mais, mais=sim.`);
    if (c.mais === 'sim' && situacoes[0].faltaCriar && c.outro !== 'sim') throw new Erro(409, `${c.data} já tem ${situacoes[0].faltaCriar} peças pedidas e ainda não criadas. Não faça outro pedido: pegue o que está na fila (resumo, pegar-pedido). Só se ele pediu peças além dessas, use outro=sim.`);
    const alvo = c.mais === 'sim' || completar ? [c.data as string] : situacoes.filter(x => x.situacao === 'vazio').slice(0, dias).map(x => x.data);
    const redesDe = (t: Tipo) => (Object.keys(redes) as Rede[]).filter(r => formatoPara(t, r) && ler().canais[k][r] && ler().canais[k][r] !== 'setup');
    // Ordem do feed: post, carrossel, reel; primeiro a profissão, depois o app; um ciclo antes do próximo.
    const ordem = ['P3', 'P5', 'P1', 'P4', 'P6', 'P2', 'F3', 'F1', 'F4', 'F2'], pos = (cod: string) => { const i = ordem.indexOf(cod.split('-')[1]); return i < 0 ? 99 : i; };
    const planejadas = () => {
      const d = ler(), obs = d.pedidos.filter(p => p.conta === k && ['fila', 'fazendo'].includes(p.status)).map(p => p.obs).join('\n');
      return plano().filter(x => x.conta === k).flatMap(x => x.pecas.filter(p => !d.posts.some(o => o.conta === k && o.codigo === p.codigo) && !obs.includes(p.codigo)).toSorted((y, z) => pos(y.codigo) - pos(z.codigo)).map(p => ({ ...p, ciclo: `${x.numero}, ${x.tema}` })));
    };
    const criados: { pedido: string; data: string; pecas: string[] }[] = [];
    let parou = '';
    for (const data of alvo) {
      const grade = padrao ? horariosLivres(data, padraoDe(ler().padrao, k), ler().posts, ler().pedidos, k, a) : undefined, precisa = grade?.length ?? pedidas;
      if (!precisa) { parou = `${data} não tem horário livre na grade. O dia já está completo, ou é tarde para criar e aprovar.`; break; }
      const resta = { ...q }, todas = planejadas(), pecas = porTipo ? todas.filter(p => resta[p.tipo]-- > 0) : grade ? grade.flatMap(g => { const i = todas.findIndex(p => p.tipo === g.tipo); return i < 0 ? [] : todas.splice(i, 1); }) : todas.slice(0, precisa);
      if (pecas.length < precisa) { parou = `Só há ${pecas.length} de ${precisa} peças planejadas para ${data}. Abra o próximo ciclo pela skill e repita com os dias que faltam.`; break; }
      const ag = agendaPadrao(a.data), base = Math.floor(precisa / 3), sobra = precisa % 3;
      ag.turnos.manha.qtd = base; ag.turnos.tarde.qtd = base + (sobra > 1 ? 1 : 0); ag.turnos.noite.qtd = base + (sobra > 0 ? 1 : 0);
      // "Resto do dia": uma faixa só, do horário pedido até 21:30.
      if (c.de) ag.turnos = { manha: { ...ag.turnos.manha, ligado: false }, tarde: { ...ag.turnos.tarde, ligado: false }, noite: { ligado: true, qtd: precisa, de: c.de, ate: '21:30' } };
      const gerar = (intervalo: number) => gerarVagas(pecas.map(p => p.tipo), { ...ag, inicio: data, intervalo }, ler().posts, k, a).vagas;
      // De 2 em 2 horas; se não couber por causa do que já está marcado, de hora em hora.
      let vagas = grade ? pecas.map((p, i) => ({ tipo: p.tipo, data, hora: grade[i].hora })) : gerar(precisa <= 6 ? 120 : 60);
      if (vagas.length < pecas.length || vagas.some(v => v.data !== data)) vagas = gerar(60);
      if (vagas.length < pecas.length || vagas.some(v => v.data !== data)) { parou = `Não cabem ${precisa} peças em ${data}. Peça menos ou outro dia.`; break; }
      const p = tela.pedido({ conta: k, quantidades: Object.fromEntries(listaTipos.map(t => [t, pecas.filter(x => x.tipo === t).length])), redes: Object.fromEntries(listaTipos.map(t => [t, redesDe(t)])), vagas,
        obs: `Dia ${data}, ${dias > 1 ? `pedido de ${dias} dias` : 'pedido de um dia'}. Ciclo ${[...new Set(pecas.map(x => x.ciclo))].join(' e ')}. Fazer estas peças, com estes códigos:\n${pecas.map(x => `${x.codigo} · ${x.nome}`).join('\n')}` }) as Pedido;
      criados.push({ pedido: p.id, data, pecas: pecas.map((x, i) => `${vagas[i].hora} ${x.codigo} ${x.nome}`) });
    }
    if (!criados.length) throw new Erro(409, `${contas[k].nome}: ${parou || 'nenhum dia vazio encontrado.'}`);
    return { criados, faltamDias: dias - criados.length, ...(parou ? { aviso: parou } : {}), sobramPlanejadas: planejadas().length, redes: Object.fromEntries(listaTipos.map(t => [t, redesDe(t)])) };
  },
  'pegar-pedido': ({ id, quem }) => {
    const q = texto(quem, '"quem"', 60);
    return mudar(d => {
      const p = d.pedidos.find(x => x.id === id); if (!p) throw new Erro(404, 'Pedido não encontrado.');
      if (p.status !== 'fila' && !(p.status === 'fazendo' && p.pegoPor === q)) throw new Erro(409, `Pedido ${p.status}${p.pegoPor ? ' por ' + p.pegoPor : ''}.`);
      p.status = 'fazendo'; p.pegoPor = q;
      return { ...p, ideias: d.ideias.filter(i => p.ideias.includes(i.id)) };
    });
  },
  /** Entrega uma peça pronta: cria uma versão por rede, sempre em aprovação. */
  nova: c => mudar(d => {
    const t = c.tipo as Tipo; if (!listaTipos.includes(t)) throw new Erro(400, 'tipo: reel, post ou carrossel.');
    const codigo = texto(c.codigo, '"codigo"', 60), midias = midiasDe(c.midias);
    const ped = c.pedido ? d.pedidos.find(p => p.id === c.pedido) : undefined;
    if (c.pedido && ped?.status !== 'fazendo') throw new Erro(409, 'Pegue o pedido antes (pegar-pedido), ou ele foi cancelado.');
    const k = ped?.conta ?? conta(c.conta);
    if (d.posts.some(p => p.conta === k && p.codigo === codigo)) throw new Erro(409, `${codigo} já está no app. Para correção use "corrigir".`);
    const vaga = ped?.vagas.find(v => v.tipo === t && !v.pecaId);
    if (ped && !vaga) throw new Erro(409, `O pedido não tem mais ${t} para entregar.`);
    const lista = (ped ? ped.redes[t] : (c.redes ?? []).map(rede)) as Rede[];
    if (!lista.length) throw new Erro(400, 'Falta "redes".');
    const data = vaga?.data ?? c.data, hora = vaga?.hora ?? c.hora;
    if (!DATA.test(data ?? '') || !HORA.test(hora ?? '')) throw new Erro(400, 'Falta "data" (AAAA-MM-DD) e "hora" (HH:MM).');
    const pecaId = novoId();
    const novos = lista.map((r, i): Post => {
      const formato = formatoPara(t, r); if (!formato) throw new Erro(400, `${redes[r].nome} não recebe ${t}.`);
      const q = somarMin(data, hora, i * (ped?.entreRedes ?? 0));
      return { id: novoId(), pecaId, codigo, conta: k, rede: r, titulo: texto(c.titulo, '"titulo"', 90), legenda: texto(legendaDe(c, r), `a legenda de ${redes[r].nome}`), tag: String(c.tag ?? '').slice(0, 30), formato, ...q, status: 'pending', midias: conferirFormato(formato, midias), altTexto: c.altTexto ? String(c.altTexto) : undefined, versao: 1, rev: 1, pedidoId: ped?.id };
    });
    d.posts.push(...novos);
    if (ped && vaga) {
      vaga.pecaId = pecaId;
      const ideia = d.ideias.find(i => i.id === c.ideia && ped.ideias.includes(i.id)); if (ideia) ideia.usadaEm = codigo;
      if (ped.vagas.every(v => v.pecaId)) ped.status = 'pronto';
    }
    return novos.map(publico);
  }),
  ajustes: ({ conta: k }) => {
    const pecas = new Map<string, Post[]>();
    for (const p of ler().posts) if ((!k || p.conta === k) && p.status === 'draft' && abertos(p).length) pecas.set(p.pecaId, [...(pecas.get(p.pecaId) ?? []), p]);
    return [...pecas.values()].map(l => ({ peca: l[0].pecaId, codigo: l[0].codigo, conta: l[0].conta, titulo: l[0].titulo, versao: l[0].versao, redes: l.map(p => p.rede), legendas: Object.fromEntries(l.map(p => [p.rede, p.legenda])), midias: [...new Set(l.flatMap(p => p.midias.map(m => caminho(m.ref) ?? m.ref)))], pedidos: [...new Map(l.flatMap(abertos).map(a => [a.id, { texto: a.texto, tempo: a.tempo, redes: l.filter(p => abertos(p).some(b => b.id === a.id)).map(p => p.rede) }])).values()] }));
  },
  /** Devolve a peça corrigida como nova versão, em aprovação. */
  corrigir: c => mudar(d => {
    const alvo = d.posts.filter(p => p.pecaId === c.peca && p.status === 'draft' && abertos(p).length);
    if (!alvo.length) throw new Erro(404, 'Nenhum ajuste aberto nesta peça.');
    const resposta = texto(c.resposta, '"resposta" (o que foi mudado)', 1000), midias = c.midias ? midiasDe(c.midias) : undefined, v = Math.max(...alvo.map(p => p.versao ?? 1)) + 1;
    for (const p of alvo) {
      if (midias) p.midias = conferirFormato(p.formato, midias);
      if (legendaDe(c, p.rede)) p.legenda = legendaDe(c, p.rede);
      if (c.titulo) p.titulo = texto(c.titulo, '"titulo"', 90);
      if (c.altTexto) p.altTexto = String(c.altTexto);
      for (const a of abertos(p)) { a.resposta = resposta; a.resolvidoEm = iso(); }
      p.versao = v; p.status = 'pending'; p.nota = undefined; toque(p);
    }
    return alvo.map(publico);
  }),
  liberados: ({ conta: k }) => { conferirSelos(); const d = ler(); if (d.pausado) throw new Erro(423, 'PAUSADO na tela. Não poste nem agende nada.'); return d.posts.filter(p => (!k || p.conta === k) && autorizado(p) && !p.execucao).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora)).map(p => ({ ...publico(p), modo: p.autorizacao!.agora ? 'postar agora' : 'agendar' })); },
  /** Última conferência antes de postar. Só o que esta resposta traz pode ir para a rede. */
  iniciar: ({ id, quem }) => {
    const q = texto(quem, '"quem"', 60);
    if (ler().pausado) throw new Erro(423, 'PAUSADO na tela. Não poste nem agende nada.');
    conferirSelos();
    return mudar(d => {
      const p = achar(d, id);
      if (p.execucao) throw new Erro(409, `${p.execucao.quem} começou esta postagem e não registrou o resultado. NÃO poste: confira na rede e avise a pessoa.`);
      if (!autorizado(p)) throw new Erro(403, 'Sem autorização na tela. NÃO poste.');
      if (duplicada(d, p)) throw new Erro(409, 'Esta peça já saiu ou está agendada nessa rede. NÃO poste.');
      if (!p.autorizacao!.agora && passou(p, agoraBrasilia())) throw new Erro(409, 'O horário autorizado já passou. NÃO poste: a pessoa escolhe outro horário.');
      p.execucao = { em: iso(), quem: q }; toque(p);
      return { ...publico(p), modo: p.autorizacao!.agora ? 'postar agora' : 'agendar', conta: contas[p.conta].nome, rede: redes[p.rede].nome, legenda: p.legenda, altTexto: p.altTexto, arquivos: p.midias.map(m => caminho(m.ref)) };
    });
  },
  /** Aponta a peça para o arquivo movido. Só aceita cópia idêntica, entre a pasta de trabalho e a do Drive. */
  'trocar-local': ({ pares }) => mudar(d => {
    if (!Array.isArray(pares) || !pares.length) throw new Error('Falta "pares".');
    for (const { de, para } of pares) {
      const a = 'disco:' + de, b = 'disco:' + para, x = caminho(a), y = caminho(b), usam = d.posts.filter(p => p.midias.some(m => m.ref === a));
      // Arquivo de projeto (voz, captura) não aparece em nenhuma publicação.
      if (!usam.length) continue;
      if (!x || !y || noArquivo(x) === noArquivo(y) || soma(x) !== soma(y)) throw new Erro(400, `Troca recusada: ${de}`);
      if (noArquivo(y) && usam.some(p => !['scheduled', 'published'].includes(p.status) || p.execucao)) throw new Erro(409, 'A peça ainda não está agendada ou publicada em todas as redes.');
      for (const p of usam) { p.midias = p.midias.map(m => m.ref === a ? { ...m, ref: b } : m); toque(p); }
    }
  }),
  resultado: c => mudar(d => {
    const p = achar(d, c.id), q = texto(c.quem, '"quem"', 60);
    const link = c.link ? texto(c.link, 'link', 600) : undefined;
    if (link && !/^https:\/\//.test(link)) throw new Erro(400, 'O link precisa começar com https://');
    // Agendado que a rede já publicou: só conferência, sem execução aberta.
    if (p.status === 'scheduled' && !p.execucao) {
      if (c.status !== 'publicado' && c.status !== 'falhou') throw new Erro(400, 'Peça agendada só recebe publicado ou falhou.');
      if (c.status === 'publicado' && !passou(p, agoraBrasilia())) throw new Erro(409, 'O horário ainda não chegou.');
    } else if (p.execucao?.quem !== q) throw new Erro(409, 'Esta postagem não foi iniciada por você. Rode "iniciar" antes.');
    if (c.status === 'publicado') { if (!link && !p.link) throw new Erro(400, 'Publicado precisa do link.'); p.status = 'published'; p.nota = undefined; }
    else if (c.status === 'agendado') { if (p.autorizacao?.agora) throw new Erro(400, 'O ok era para postar agora, não agendar.'); p.status = 'scheduled'; p.nota = undefined; }
    else if (c.status === 'falhou') { p.status = 'failed'; p.nota = texto(c.motivo, '"motivo"', 600); }
    else throw new Erro(400, 'status: agendado, publicado ou falhou.');
    if (link) p.link = link;
    p.autorizacao = undefined; p.execucao = undefined; toque(p);
    return publico(p);
  }),
};
