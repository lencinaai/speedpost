import test from 'node:test';
import assert from 'node:assert/strict';
import * as r from '../src/dados/regras.ts';
import { dadosIniciais } from '../src/dados/exemplos.ts';
import { agoraBrasilia, diasDe } from '../src/dados/datas.ts';
import type { Midia, Post } from '../src/dados/tipos.ts';

const agora = { data: '2026-12-02', hora: '10:00' };
import { agendaPadrao, avisoVoz, formatoPara, gerarVagas, rodizio } from '../src/dados/agenda.ts';
const modelo: Post = { id: 'a', pecaId: 'a', conta: 'canal-a', rede: 'ig', titulo: 'Peça', legenda: 'Oi', tag: '', formato: 'Reel', data: '2026-12-05', hora: '09:00', status: 'draft', midias: [{ ref: 'arq:v.mp4', tipo: 'video' }] };
const p = (c: Partial<Post>): Post => ({ ...modelo, ...c });

test('app novo abre vazio: sem contas, canais nem publicações', () => {
  const d = dadosIniciais();
  assert.deepEqual([d.contas, d.canais, d.posts, d.ideias, d.pedidos], [{}, {}, [], [], []]);
});
test('fluxo completo com pedido de ajuste', () => {
  let l = [p({ status: 'draft' })];
  l = r.aprovar(l, ['a']); assert.equal(l[0].status, 'draft', 'rascunho não pula a revisão');
  l = r.enviar(l, 'a'); assert.equal(l[0].status, 'pending');
  l = r.pedirAjuste(l, ['a'], { id: '1', em: 'x', texto: 'trocar capa', tempo: '0:07' }); assert.deepEqual([l[0].status, r.abertos(l[0])[0].texto], ['draft', 'trocar capa']);
  l = r.aprovar(r.enviar(l, 'a'), ['a']); assert.deepEqual([l[0].status, l[0].nota], ['approved', undefined]);
  l = r.agendar(l, 'a', agora); assert.equal(l[0].status, 'scheduled');
  l = r.publicar(l, 'a', agora); assert.deepEqual([l[0].status, l[0].data, l[0].hora], ['published', '2026-12-02', '10:00']);
});
test('horário passado: não agenda e vira atrasado', () => {
  const velho = p({ status: 'approved', data: '2026-12-02', hora: '09:59' });
  assert.equal(r.agendar([velho], 'a', agora)[0].status, 'approved');
  assert.ok(r.atrasado({ ...velho, status: 'scheduled' }, agora));
  assert.equal(r.agendados([{ ...velho, status: 'scheduled' }], agora).length, 0);
});
test('desfazer o publicado devolve status, data e hora', () => {
  const a = [p({ status: 'scheduled' })], b = r.publicar(a, 'a', agora);
  assert.equal(b[0].status, 'published');
  const c = r.desfazerPublicado(b, 'a')[0];
  assert.deepEqual([c.status, c.data, c.hora, c.antes], ['scheduled', '2026-12-05', '09:00', undefined]);
});
test('filtros e versões', () => {
  const f = r.filtrar([p({}), p({ id: 'b', rede: 'tt', formato: 'Vídeo' }), p({ id: 'c', formato: 'Carrossel' })], { rede: 'ig', formato: 'Reel', status: '', tag: '' });
  assert.deepEqual(f.map(x => x.id), ['a']);
  assert.deepEqual(r.versoes([p({}), p({ id: 'b' }), p({ id: 'c', pecaId: 'z' })], p({})).map(x => x.id), ['b']);
});
test('mídia por formato', () => {
  const m: Midia[] = [{ ref: '1', tipo: 'imagem' }, { ref: '2', tipo: 'video' }, { ref: '3', tipo: 'imagem' }];
  assert.equal(r.midiasPara('Carrossel', m).length, 3);
  assert.deepEqual(r.midiasPara('Reel', m).map(x => x.ref), ['2']);
  assert.equal(r.midiasPara('Texto', m).length, 0);
  assert.match(r.avisoMidia('Reel', [m[0]]), /precisa de um vídeo/);
});
test('calendário e fuso de Brasília', () => {
  const d = diasDe('2026-12-02', 'mes');
  assert.deepEqual([d[0], d.at(-1), d.length], ['2026-11-30', '2027-01-03', 35]);
  assert.deepEqual(agoraBrasilia(new Date('2026-12-03T02:30:00Z')), { data: '2026-12-02', hora: '23:30' });
});
test('rodízio e horários da agenda', () => {
  assert.deepEqual(rodizio({ post: 1, carrossel: 3, reel: 2 }), ['post', 'carrossel', 'reel', 'carrossel', 'reel', 'carrossel']);
  const a = { ...agendaPadrao(agora.data), inicio: agora.data };
  const v = gerarVagas(['post', 'carrossel', 'reel'], a, [], 'canal-b', agora).vagas;
  // 09:00 já passou (são 10:00); o turno da manhã ainda cabe às 11:00
  assert.deepEqual(v.map(x => x.data + ' ' + x.hora), ['2026-12-02 11:00', '2026-12-02 12:00', '2026-12-02 18:00']);
  const ocupado = p({ conta: 'canal-b', data: '2026-12-02', hora: '12:30', status: 'scheduled' });
  const w = gerarVagas(['post', 'carrossel', 'reel'], a, [ocupado], 'canal-b', agora);
  assert.equal(w.vagas[1].hora, '14:00'); assert.match(w.avisos.join(), /ocupados? foram|ocupado foi/);
  // 2 dias da semana, 2 por turno da noite, de 30 em 30
  const b = { ...a, dias: [5], intervalo: 30, turnos: { ...a.turnos, manha: { ...a.turnos.manha, ligado: false }, tarde: { ...a.turnos.tarde, ligado: false }, noite: { ligado: true, qtd: 2, de: '19:00', ate: '21:00' } } };
  assert.deepEqual(gerarVagas(['post', 'post', 'post'], b, [], 'canal-b', agora).vagas.map(x => x.data + ' ' + x.hora), ['2026-12-04 19:00', '2026-12-04 19:30', '2026-12-11 19:00']);
  assert.equal(gerarVagas(['post'], { ...a, dias: [] }, [], 'canal-b', agora).vagas.length, 0);
  assert.equal(formatoPara('carrossel', 'yt'), undefined); assert.equal(avisoVoz(2), ''); assert.match(avisoVoz(6), /até 3 dias/);
});
