import type { Agenda, Agora, Conta, Dados, Formato, Pedido, Post, Rede, Tipo, Vaga, VagaPadrao } from './tipos.ts';
import { dia, somar } from './datas.ts';

export const tipos: Record<Tipo, { nome: string; plural: string }> = { reel: { nome: 'Reel', plural: 'Reels' }, post: { nome: 'Post', plural: 'Posts' }, carrossel: { nome: 'Carrossel', plural: 'Carrosséis' } };
export const listaTipos: Tipo[] = ['reel', 'post', 'carrossel'];
const mapa: Record<Tipo, Partial<Record<Rede, Formato>>> = {
  reel: { ig: 'Reel', tt: 'Vídeo', yt: 'Short', x: 'Vídeo', th: 'Vídeo', fb: 'Vídeo', kw: 'Vídeo' },
  post: { ig: 'Imagem', tt: 'Imagem', x: 'Imagem', th: 'Imagem', fb: 'Imagem' },
  carrossel: { ig: 'Carrossel', tt: 'Carrossel', x: 'Carrossel', th: 'Carrossel', fb: 'Carrossel' },
};
/** undefined quando a rede não recebe esse tipo (YouTube e Kwai só vídeo). */
export const formatoPara = (t: Tipo, r: Rede) => mapa[t][r];
export const tipoDe = (f: Formato): Tipo => f === 'Carrossel' ? 'carrossel' : f === 'Imagem' || f === 'Texto' ? 'post' : 'reel';

/** Rodízio do feed: post, carrossel, reel. Acabou um tipo, segue com os outros alternados. */
export function rodizio(q: Record<Tipo, number>): Tipo[] {
  const resta = { ...q }, saida: Tipo[] = [];
  while (resta.post + resta.carrossel + resta.reel > 0)
    for (const t of ['post', 'carrossel', 'reel'] as const) if (resta[t] > 0) { saida.push(t); resta[t]--; }
  return saida;
}
const min = (h: string) => +h.slice(0, 2) * 60 + +h.slice(3, 5);
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export function somarMin(data: string, hora: string, n: number) {
  const t = min(hora) + n;
  return { data: somar(data, Math.floor(t / 1440)), hora: hhmm(((t % 1440) + 1440) % 1440) };
}
export const agendaPadrao = (hoje: string): Agenda => ({
  inicio: somar(hoje, 1), dias: [1, 2, 3, 4, 5, 6, 0], intervalo: 60, entreRedes: 0,
  turnos: { manha: { ligado: true, qtd: 1, de: '09:00', ate: '11:59' }, tarde: { ligado: true, qtd: 1, de: '12:00', ate: '17:59' }, noite: { ligado: true, qtd: 1, de: '18:00', ate: '21:30' } },
});

/** Distribui os itens nos turnos. Pula horário passado ou ocupado pela mesma conta e diz o que pulou. */
export function gerarVagas(itens: Tipo[], a: Agenda, posts: Post[], conta: Conta, agora: Agora, ignorar: string[] = []): { vagas: Vaga[]; avisos: string[] } {
  const vagas: Vaga[] = [], avisos: string[] = [];
  const turnos = Object.values(a.turnos).filter(t => t.ligado && t.qtd > 0 && t.de && t.ate);
  if (!itens.length) return { vagas, avisos };
  if (!turnos.length || !a.dias.length) return { vagas, avisos: ['Ligue pelo menos um turno e um dia da semana.'] };
  const passo = Math.max(1, Math.round(a.intervalo) || 1);
  const ocupados = posts.filter(p => p.conta === conta && !ignorar.includes(p.id) && p.hora && ['scheduled', 'approved', 'pending'].includes(p.status));
  let pulados = 0;
  for (let n = 0; n < 120 && vagas.length < itens.length; n++) {
    const data = somar(a.inicio, n);
    if (!a.dias.includes(dia(data).getUTCDay())) continue;
    let ultimo = -Infinity;
    for (const t of turnos) {
      let postos = 0;
      for (let m = Math.max(min(t.de), ultimo + passo); m <= min(t.ate) && postos < t.qtd && vagas.length < itens.length; m += passo) {
        const hora = hhmm(m);
        if (data + hora <= agora.data + agora.hora) continue;
        if (ocupados.some(p => p.data === data && Math.abs(min(p.hora) - m) < passo)) { pulados++; continue; }
        vagas.push({ tipo: itens[vagas.length], data, hora });
        postos++; ultimo = m;
      }
      if (postos < t.qtd && vagas.length < itens.length && !avisos.length) avisos.push(`Em algum turno não couberam as ${t.qtd} peças com intervalo de ${passo} min. O resto foi para os horários seguintes.`);
    }
  }
  if (pulados) avisos.push(`${pulados} ${pulados === 1 ? 'horário já ocupado foi pulado' : 'horários já ocupados foram pulados'}.`);
  if (vagas.length < itens.length) avisos.push(`Só couberam ${vagas.length} de ${itens.length} peças em 120 dias.`);
  return { vagas, avisos };
}
/** Ponto de partida: horários e tipos do Instagram em 02/12/2026. Ele edita na página Padrão. */
const padraoInicial: VagaPadrao[] = ([['08:00', 'reel'], ['10:00', 'post'], ['11:00', 'carrossel'], ['12:00', 'reel'], ['15:00', 'post'], ['17:00', 'carrossel'], ['18:00', 'reel'], ['20:00', 'carrossel'], ['21:00', 'reel']] as const).map(([hora, tipo]) => ({ hora, tipo }));
export const padraoDe = (p: Dados['padrao'], conta: Conta) => p?.[conta] ?? padraoInicial;
export const turnosDoDia = [{ id: 'manha', nome: 'Manhã', de: 480, ate: 705 }, { id: 'tarde', nome: 'Tarde', de: 720, ate: 1065 }, { id: 'noite', nome: 'Noite', de: 1080, ate: 1320 }] as const;
export const turnoDe = (h: string) => !h ? '' : h < '12:00' ? 'manha' : h < '18:00' ? 'tarde' : 'noite';
export const resumoPadrao = (l: VagaPadrao[]) => `${l.length} ${l.length === 1 ? 'peça' : 'peças'}: ` + listaTipos.map(t => [t, l.filter(v => v.tipo === t).length] as const).filter(([, n]) => n).map(([t, n]) => `${n} ${(n === 1 ? tipos[t].nome : tipos[t].plural).toLowerCase()}`).join(', ');
/** Horários do padrão ainda livres no dia, contando pedidos não criados. Hoje, só daqui a 2 horas em diante. */
export function horariosLivres(data: string, padrao: VagaPadrao[], posts: Post[], pedidos: Pedido[], conta: Conta, agora: Agora) {
  const tomados = [...posts.filter(p => p.conta === conta && !p.exemplo && p.data === data && p.hora && ['scheduled', 'approved', 'pending', 'published'].includes(p.status)).map(p => p.hora),
    ...pedidos.filter(p => p.conta === conta && ['fila', 'fazendo'].includes(p.status)).flatMap(p => p.vagas).filter(v => v.data === data && !v.pecaId).map(v => v.hora)].map(min);
  const hs = padrao.map(v => min(v.hora)).sort((a, b) => a - b), folga = Math.min(60, ...hs.slice(1).map((h, i) => h - hs[i]));
  return data < agora.data ? [] : padrao.filter(v => (data > agora.data || min(v.hora) >= min(agora.hora) + 120) && !tomados.some(t => Math.abs(t - min(v.hora)) < folga));
}
/** Cota grátis da voz: 10 pedidos por dia, de 1 a 5 por reel. */
export const avisoVoz = (reels: number) => reels > 2 ? `${reels} reels usam de ${reels} a ${reels * 5} pedidos de voz. A cota grátis é de 10 por dia, então pode levar ${reels * 5 > 10 ? `até ${Math.ceil(reels * 5 / 10)} dias` : '1 dia'}.` : '';
