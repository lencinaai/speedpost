// Entrega na pasta-fila do Drive (ramos/entrega.md) as peças aprovadas no app: uma pasta por post e por rede,
// refaz INDICE, CALENDARIO e INDICE-GERAL, valida E01–E12, marca pronto_para_agendamento e registra no
// LOG-GERAL e no porteiro (PORTARIA.md) da pasta. Nada fixo aqui: tudo vem de dados/config.json:
//   { "drive": "<pasta-fila no Drive>", "ffmpeg": "ffmpeg" (opcional),
//     "canais": { "<id da conta no app>": { "nome": "Nome público", "aprovador": "quem aprova no app",
//       "handles": { "instagram": "@..", "facebook": "..", "threads": "@..", "tiktok": "@..", "youtube": "@..", "x": "@..", "kwai": ".." },
//       "cta": { "texto": "..", "curta": "versão curta para o X", "sem": ["youtube"] },   (opcional)
//       "observacoes": { "<rede>": "nota para quem agenda" },                            (opcional)
//       "em_espera": ["kwai"] } } }                                                       (opcional: fica em rascunho)
// Uso: node scripts/entregar.mjs [conta=<id>] codigo=C04[,C05] [redes=ig,fb,th,tt,yt,x,kw]
//      node scripts/entregar.mjs [conta=<id>] ids=<id do app>[,..]   (agendamento já iniciado no app)
//      node scripts/entregar.mjs [conta=<id>] pacote=arquivo.json     (pacote ou lista: {id, codigo, titulo, formato, data, hora, legenda, altTexto, arquivos, rede})
//      node scripts/entregar.mjs [conta=<id>] validar=sim             (só confere a fila, sem mexer)
// ID no porteiro e no LOG: variável AGENTE_ID (sem ela, o nome do script).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, readdirSync, statSync, appendFileSync } from 'node:fs';
import { join, extname, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILL = dirname(dirname(fileURLToPath(import.meta.url)));
const sair = m => { console.log(`ERRO: ${m}`); process.exit(2); };
const args = Object.fromEntries(process.argv.slice(2).map(a => [a.split('=')[0], a.split('=').slice(1).join('=')]));
const CFG = (() => { try { return JSON.parse(readFileSync(join(SKILL, 'dados', 'config.json'), 'utf8')); } catch { return sair('sem dados/config.json (rodar o ramo instalacao)'); } })();
if (!CFG.drive || !existsSync(CFG.drive)) sair(`pasta do Drive não encontrada ("drive" no config). Google Drive aberto?`);
const CANAIS = CFG.canais ?? {};
const CONTA = args.conta || (Object.keys(CANAIS).length === 1 ? Object.keys(CANAIS)[0] : sair('mais de um canal no config: passar conta=<id>'));
const C = CANAIS[CONTA] ?? sair(`canal "${CONTA}" fora de "canais" no config`);
for (const k of ['nome', 'handles']) if (!C[k]) sair(`canal "${CONTA}" sem "${k}" no config`);
const RAIZ = CFG.drive, DIR_CANAL = join(RAIZ, 'canais', CONTA);
const FFMPEG = CFG.ffmpeg || 'ffmpeg';
const ESPERA = C.em_espera ?? [];

const REDE = { ig: 'instagram', fb: 'facebook', th: 'threads', tt: 'tiktok', yt: 'youtube', x: 'x', kw: 'kwai' };
const REDE_APP = { Instagram: 'ig', 'Página do Facebook': 'fb', Facebook: 'fb', Threads: 'th', TikTok: 'tt', YouTube: 'yt', X: 'x', Kwai: 'kw' };
const NOME = { instagram: 'Instagram', facebook: 'Facebook', threads: 'Threads', tiktok: 'TikTok', youtube: 'YouTube', x: 'X', kwai: 'Kwai' };
const SIGLA = { instagram: 'IG', facebook: 'FB', threads: 'TH', tiktok: 'TT', youtube: 'YT', x: 'X', kwai: 'KW' };
// schema 2.0: Meta · 3.0: + TikTok, YouTube, X · 3.1: + Kwai
const META = ['instagram', 'facebook', 'threads'], NOVAS = ['tiktok', 'youtube', 'x', 'kwai'], TODAS3 = [...META, 'tiktok', 'youtube', 'x'], TODAS = [...TODAS3, 'kwai'];
const HANDLE = { instagram: 'instagram', facebook: 'facebook_pagina', threads: 'threads', tiktok: 'tiktok', youtube: 'youtube', x: 'x', kwai: 'kwai' };
const redesDo = p => ({ '3.1': TODAS, '3.0': TODAS3 })[p.versao_schema] ?? META;
const schemaDe = rede => rede === 'kwai' ? '3.1' : NOVAS.includes(rede) ? '3.0' : '2.0';
const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MIDIA_OK = ['.jpg', '.jpeg', '.png', '.webp', '.mp4', '.mov'];
const FORMATOS = { instagram: ['post', 'carrossel', 'reel', 'story'], facebook: ['post', 'carrossel', 'video', 'reel'], threads: ['texto', 'post', 'carrossel', 'video'],
  tiktok: ['foto', 'carrossel', 'video'], youtube: ['short'], x: ['post', 'carrossel', 'video'], kwai: ['foto', 'carrossel', 'video'] };
const handleDe = r => C.handles[r] ?? C.handles[HANDLE[r]] ?? null;   // config aceita "facebook" ou "facebook_pagina"

const ps = (...a) => JSON.parse(execFileSync('node', [join(SKILL, 'app', 'speed.mjs'), ...a, `conta=${CONTA}`], { encoding: 'utf8' }));
const agora = () => { const d = new Date(); const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };
const AGENTE = process.env.AGENTE_ID || 'entregar.mjs';
const log = (evento, pasta, resultado) => appendFileSync(join(RAIZ, 'LOG-GERAL.md'), `- ${agora()} | ${AGENTE} | ${evento} | ${CONTA} | ${pasta} | ${resultado}\n`);
// Porteiro em toda pasta: pasta nova nasce com PORTARIA.md; cada post criado ou promovido ganha linha no da pasta do mês.
function porteiro(dir) {
  const f = join(dir, 'PORTARIA.md'); if (existsSync(f)) return f;
  const rel = relative(RAIZ, dir).replaceAll('\\', '/');
  writeFileSync(f, `# PORTARIA — ${rel}\n\nPorteiro desta pasta. Quem entrar aqui, mesmo só para olhar, escreve uma linha no livro de entrada antes de sair: data, hora, ID do agente (nome + identificador da sessão; sem identificador, "ID não informado"), por onde passou, o que fez e o que ficou pendente. Pasta de post não tem porteiro próprio: entra aqui, com o nome da pasta do post.\n\n## Livro de entrada\n\n| Data | Hora | ID do agente | Por onde passou | O que fez | Pendente |\n|---|---|---|---|---|---|\n`);
  entrada(dir, rel, 'Criou este porteiro (pasta nova)');
  return f;
}
function entrada(dir, onde, oque, pend = '—') {
  const [d, h] = agora().split(' ');
  appendFileSync(porteiro(dir), `| ${d} | ${h} | ${AGENTE} | ${onde} | ${oque} | ${pend} |\n`);
}
const slugify = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const diaSemana = data => DIAS[new Date(data + 'T12:00:00').getDay()];
const semanaDoMes = data => Math.ceil(Number(data.slice(8, 10)) / 7);
const passou = (data, hora) => new Date(`${data}T${hora}:00-03:00`) <= new Date();   // fuso do app: America/Sao_Paulo

// Chamada para comentário (opcional, do config): entra antes do bloco final de hashtags.
function comCTA(texto, rede) {
  const cta = C.cta;
  if (!cta?.texto || (cta.sem ?? []).includes(rede) || texto.includes(cta.texto) || (cta.curta && texto.includes(cta.curta))) return texto;
  const umaLinha = !texto.includes('\n');
  const m = texto.match(/\s*(?:\([^)]*fict[íi]ci[^)]*\)\s*)?(?:#[\p{L}\p{N}_]+\s*)+$/u);
  const corpo = m ? texto.slice(0, m.index).trim() : texto.trim(), fim = m ? m[0].trim() : '';
  const montar = c => [corpo, c, fim].filter(Boolean).join(umaLinha ? ' ' : '\n\n');
  const t = montar(cta.texto);
  return rede === 'x' && cta.curta && [...t].length > 280 ? montar(cta.curta) : t;
}
function separarHashtags(legenda) {
  const m = legenda.match(/\n\n((?:#[\p{L}\p{N}_]+[ \t]*)+)\s*$/u);
  if (!m) return { texto: legenda.trim(), hashtags: [] };
  return { texto: legenda.slice(0, m.index).trim(), hashtags: [...new Set(m[1].match(/#[\p{L}\p{N}_]+/gu).map(t => t.slice(1).toLowerCase()))] };
}
function tipoDe(formato) {
  const f = slugify(formato);
  if (f.startsWith('carrossel')) return 'carrossel';
  if (f.startsWith('reel')) return 'reel';
  if (f.startsWith('video') || f.startsWith('short')) return 'video';
  return 'foto';
}
function formatoNaRede(rede, tipo) {
  if (rede === 'youtube') return 'short';
  if ((rede === 'tiktok' || rede === 'kwai') && tipo === 'foto') return 'foto';
  if (tipo === 'carrossel') return 'carrossel';
  if (tipo === 'foto') return 'post';
  return rede === 'instagram' ? 'reel' : 'video';
}
function altPorMidia(alt, n) {
  if (Array.isArray(alt)) return alt.length === n ? alt : Array(n).fill(alt.join(' '));
  const txt = (alt || '').trim();
  if (n > 1) for (const re of [/\n(?=Slide \d{1,2}:)/, /(?:^|\s)(?=\d{1,2}\.\s)/]) {   // "Slide 1: ..." ou "1. ..." vira um por slide
    const partes = txt.split(re).map(s => s.replace(/^(Slide \d{1,2}:|\d{1,2}\.)\s*/, '').trim()).filter(Boolean);
    if (partes.length === n) return partes;
  }
  return Array(n).fill(txt);
}

// ---------- entrega ----------
function entregar(pac) {
  const rede = REDE[pac.redeCodigo] ?? sair(`rede desconhecida: ${pac.redeCodigo}`);
  const tipo = tipoDe(pac.formato), { data, hora } = pac;
  if (passou(data, hora)) { console.log(`PULEI ${pac.codigo} ${rede}: ${data} ${hora} já passou (E06)`); return null; }
  const slug = (s => s.length <= 50 ? s : s.slice(0, 51).replace(/-[^-]*$/, ''))(slugify(`${pac.codigo}-${pac.titulo}`));
  const pasta = `${data}_${hora.replace(':', '')}_${rede}_${slug}`;
  const dir = join(DIR_CANAL, 'fila', data.slice(0, 4), data.slice(5, 7), pasta);
  if (existsSync(join(dir, 'post.json'))) { console.log(`JÁ EXISTE ${pasta} (não sobrescrevo)`); return null; }
  mkdirSync(join(dir, 'midias'), { recursive: true }); mkdirSync(join(dir, 'capa'), { recursive: true });
  for (const d of [DIR_CANAL, join(DIR_CANAL, 'fila'), dirname(dirname(dir)), dirname(dir)]) porteiro(d);
  entrada(dirname(dir), pasta, 'Criou o post (post.json, legenda.txt, midias, capa), status rascunho');

  const ordem = pac.arquivos.map((a, i) => { const nome = `${String(i + 1).padStart(2, '0')}${extname(a).toLowerCase()}`;
    copyFileSync(a, join(dir, 'midias', nome)); return `midias/${nome}`; });
  let capa = null;
  if (tipo === 'reel' || tipo === 'video') {
    execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-ss', '0.5', '-i', pac.arquivos[0], '-frames:v', '1', '-q:v', '2', join(dir, 'capa', 'capa.jpg')]);
    capa = 'capa/capa.jpg';
  }
  // TikTok, YouTube, X e Kwai: a legenda aprovada já é o texto final, com as hashtags dentro (no X contam nos 280).
  const { texto, hashtags } = NOVAS.includes(rede)
    ? { texto: pac.legenda.trim(), hashtags: [...new Set((pac.legenda.match(/#[\p{L}\p{N}_]+/gu) ?? []).map(t => t.slice(1).toLowerCase()))] }
    : separarHashtags(pac.legenda);
  const textoFinal = comCTA(texto, rede);
  const REDES_POST = { '3.1': TODAS, '3.0': TODAS3, '2.0': META }[schemaDe(rede)];
  const plataformas = {}, handles = {};
  for (const r of REDES_POST) {
    plataformas[r] = r === rede ? { ativo: true, formato: formatoNaRede(rede, tipo) } : { ativo: false, formato: null };
    handles[HANDLE[r]] = r === rede ? handleDe(r) : null;
  }
  if (rede === 'youtube') Object.assign(plataformas.youtube, { titulo_video: pac.titulo.slice(0, 100), visibilidade: 'publico', feito_para_criancas: false });
  const nota = {
    threads: `Threads: publicar na hora marcada (sem agendamento nativo). Hashtags fora da legenda: ${hashtags.map(h => '#' + h).join(' ') || 'nenhuma'}; a primeira vira o tópico do post.`,
    tiktok: 'TikTok: a legenda já vem com as hashtags; colar como está, sem acrescentar nada.',
    youtube: 'YouTube Shorts: título = plataformas.youtube.titulo_video; descrição = legenda. Marcar "Não é conteúdo para crianças". Programar no dia e hora do agendamento.',
    x: `X: texto já final, com hashtags (${[...textoFinal].length} caracteres; limite 280).` + (tipo === 'carrossel' && ordem.length > 4 ? ' O X aceita 4 imagens: agendar com midias/01 a 04; as outras vão numa resposta ao post depois de publicado.' : ''),
    kwai: 'Kwai: só publica pelo app do celular, na hora marcada (sem web nem agendamento). A legenda já vem com as hashtags.',
  }[rede];
  const post = {
    versao_schema: schemaDe(rede),
    id: `${CONTA}-${data}-${slug}-${rede}`,
    status: 'rascunho',
    canal: { nome: C.nome, slug: CONTA, handles },
    titulo: pac.titulo.slice(0, 120),
    descricao: pac.descricao ?? `Peça ${pac.codigo} (${pac.formato.toLowerCase()}), aprovada no app. Versão com a legenda própria do ${NOME[rede]}.`,
    legenda: textoFinal,
    hashtags,
    tags_mencoes: [],
    cta: null,
    link: null,
    tipo,
    plataformas,
    agendamento: { data, hora, fuso: 'America/Sao_Paulo', dia_semana: diaSemana(data), semana_do_mes: semanaDoMes(data), mes: data.slice(0, 7), repeticao: 'nenhuma' },
    midias: { ordem, capa, texto_alternativo: altPorMidia(pac.altTexto, ordem.length) },
    aprovacao: { necessaria: true, aprovado_por: C.aprovador || 'app', aprovado_em: agora().slice(0, 10) },
    observacoes: [nota, C.observacoes?.[rede], pac.obs].filter(Boolean).join(' ') || null,
  };
  writeFileSync(join(dir, 'post.json'), JSON.stringify(post, null, 2) + '\n');
  writeFileSync(join(dir, 'legenda.txt'), textoFinal);
  return { pasta, dir, idApp: pac.id };
}

// ---------- índices ----------
function postsDe(dirCanal) {
  const out = [], fila = join(dirCanal, 'fila');
  const andar = d => { for (const n of readdirSync(d)) { const p = join(d, n); if (!statSync(p).isDirectory()) continue;
    if (existsSync(join(p, 'post.json'))) out.push({ dir: p, pasta: n, post: JSON.parse(readFileSync(join(p, 'post.json'), 'utf8')) }); else andar(p); } };
  if (existsSync(fila)) andar(fila);
  return out.sort((a, b) => (a.post.agendamento.data + a.post.agendamento.hora + a.pasta).localeCompare(b.post.agendamento.data + b.post.agendamento.hora + b.pasta));
}
const postsDaFila = () => postsDe(DIR_CANAL);
const pendentes = dirCanal => postsDe(dirCanal).filter(x => !['publicado', 'cancelado'].includes(x.post.status));
const siglas = p => Object.entries(p.plataformas).filter(([, v]) => v.ativo).map(([k]) => SIGLA[k]).join(', ');
function refazerIndices() {
  const posts = pendentes(DIR_CANAL);
  let ind = `# Índice — ${C.nome}\n\n| Data | Hora | Dia | Plataformas | Tipo | Título | Pasta | Status |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n`;
  for (const { post: p, dir } of posts) ind += `| ${p.agendamento.data} | ${p.agendamento.hora} | ${p.agendamento.dia_semana} | ${siglas(p)} | ${p.tipo} | ${p.titulo} | ${relative(DIR_CANAL, dir).replaceAll('\\', '/')}/ | ${p.status} |\n`;
  mkdirSync(DIR_CANAL, { recursive: true });
  writeFileSync(join(DIR_CANAL, 'INDICE.md'), ind);
  const meses = {};
  for (const { post: p } of posts) ((meses[p.agendamento.mes] ??= {})[p.agendamento.semana_do_mes] ??= []).push(p);
  let cal = '';
  for (const mes of Object.keys(meses).sort()) {
    cal += `# Calendário — ${C.nome} — ${mes}\n`;
    for (const s of Object.keys(meses[mes]).sort()) {
      cal += `\n## Semana ${s}\n\n`;
      for (const p of meses[mes][s]) { const [, m, d] = p.agendamento.data.split('-');
        cal += `- ${p.agendamento.dia_semana}, ${d}/${m}, ${p.agendamento.hora} — ${p.titulo} — ${siglas(p)} — ${p.tipo}\n`; }
    }
    cal += '\n';
  }
  writeFileSync(join(DIR_CANAL, 'CALENDARIO.md'), cal || `# Calendário — ${C.nome}\n\nNenhum post na fila.\n`);
  let geral = '# Índice geral\n\n| Canal | Slug | Posts pendentes | Próxima publicação | Pasta |\n| --- | --- | ---: | --- | --- |\n';
  for (const [id, c] of Object.entries(CANAIS)) {
    const ps_ = pendentes(join(RAIZ, 'canais', id)), prox = ps_[0] ? `${ps_[0].post.agendamento.data} ${ps_[0].post.agendamento.hora}` : '—';
    geral += `| ${c.nome} | ${id} | ${ps_.length} | ${prox} | canais/${id}/ |\n`;
  }
  writeFileSync(join(RAIZ, 'INDICE-GERAL.md'), geral);
}

// ---------- validação (E01–E12) ----------
function validar({ dir, pasta, post: p }, { exigirFuturo = true } = {}) {
  const erros = [], e = (c, m) => erros.push(`${c} ${m}`);
  for (const k of ['versao_schema', 'id', 'status', 'canal', 'titulo', 'descricao', 'legenda', 'hashtags', 'tags_mencoes', 'cta', 'link', 'tipo', 'plataformas', 'agendamento', 'midias', 'aprovacao', 'observacoes'])
    if (!(k in p)) e('E11', `falta ${k}`);
  if (!['2.0', '3.0', '3.1'].includes(p.versao_schema)) e('E11', 'versao_schema');
  const REDES = redesDo(p);
  const { data, hora, mes, dia_semana, semana_do_mes } = p.agendamento ?? {};
  const [, , redeP, ...resto] = pasta.split('_'), slugP = resto.join('_');
  if (pasta !== `${data}_${hora?.replace(':', '')}_${redeP}_${slugP}` || !/^[a-z0-9-]{1,50}$/.test(slugP)) e('E02', 'nome da pasta');
  const rel = relative(join(DIR_CANAL, 'fila'), dir).replaceAll('\\', '/');
  if (!rel.startsWith(`${mes?.slice(0, 4)}/${mes?.slice(5, 7)}/`) || mes !== data?.slice(0, 7)) e('E03', 'pasta AAAA/MM');
  if (dia_semana !== diaSemana(data) || semana_do_mes !== semanaDoMes(data)) e('E04', 'dia_semana/semana_do_mes');
  if (exigirFuturo && passou(data, hora)) e('E06', 'data passada');
  if (p.canal?.slug !== CONTA || p.canal?.nome !== C.nome) e('E10', 'canal');
  for (const r of REDES) {
    const v = p.canal?.handles?.[HANDLE[r]];
    if (v !== null && v !== handleDe(r)) e('E10', `handle ${HANDLE[r]}`);
    if (p.plataformas?.[r]?.ativo && !v) e('E10', `${r} ativo sem handle`);
  }
  if (!REDES.some(r => p.plataformas?.[r]?.ativo)) e('E08', 'nenhuma plataforma ativa');
  if (p.plataformas?.x?.ativo && [...p.legenda].length > 280) e('E11', 'X passa de 280 caracteres');
  if (p.plataformas?.youtube?.ativo && (!p.plataformas.youtube.titulo_video || p.plataformas.youtube.titulo_video.length > 100)) e('E11', 'titulo_video do YouTube');
  for (const r of REDES) { const pl = p.plataformas?.[r];
    if (!pl) e('E08', `falta ${r}`); else if (pl.ativo ? !FORMATOS[r].includes(pl.formato) : pl.formato !== null) e('E08', `formato ${r}`); }
  if (!existsSync(join(dir, 'legenda.txt')) || readFileSync(join(dir, 'legenda.txt'), 'utf8') !== p.legenda) e('E09', 'legenda.txt diferente');
  if (!p.titulo || p.titulo.length > 120) e('E11', 'titulo');
  if (!p.descricao || p.descricao === p.legenda) e('E11', 'descricao');
  if (p.hashtags.some(h => h.startsWith('#') || h !== h.toLowerCase()) || new Set(p.hashtags).size !== p.hashtags.length) e('E11', 'hashtags');
  const naPasta = readdirSync(join(dir, 'midias')).map(n => `midias/${n}`).sort();
  if (JSON.stringify(naPasta) !== JSON.stringify([...(p.midias?.ordem ?? [])].sort())) e('E07', 'midias órfãs ou faltando');
  if (p.midias.ordem.some((m, i) => !new RegExp(`^midias/${String(i + 1).padStart(2, '0')}\\.[a-z0-9]+$`).test(m) || !MIDIA_OK.includes(extname(m)))) e('E07', 'numeração/formato');
  if (p.midias.texto_alternativo.length !== p.midias.ordem.length) e('E07', 'texto_alternativo fora do tamanho');
  if (p.tipo === 'carrossel' && (p.midias.ordem.length < 2 || p.midias.ordem.length > 10)) e('E07', 'carrossel 2 a 10');
  if (['reel', 'video'].includes(p.tipo) && (p.midias.capa !== 'capa/capa.jpg' || !existsSync(join(dir, 'capa', 'capa.jpg')))) e('E12', 'sem capa');
  const ler = f => existsSync(f) ? readFileSync(f, 'utf8') : '';
  const ind = ler(join(DIR_CANAL, 'INDICE.md')), cal = ler(join(DIR_CANAL, 'CALENDARIO.md'));
  if (!ind.includes(`| ${data} | ${hora} |`) || !ind.includes(pasta) || !cal.includes(`, ${hora} — ${p.titulo}`)) e('E05', 'índice/calendário');
  if (p.aprovacao.necessaria && !p.aprovacao.aprovado_por && p.status !== 'aguardando_aprovacao') e('E01', 'aprovação pendente');
  return erros;
}

// ---------- execução ----------
if (args.validar) {
  let n = 0;
  for (const x of postsDaFila()) { const er = validar(x); if (er.length) n++; console.log(`${er.length ? 'ERRO' : 'OK  '} ${x.post.status.padEnd(24)} ${x.pasta}${er.length ? ': ' + er.join('; ') : ''}`); }
  console.log(n ? `${n} com erro` : 'fila toda válida'); process.exit(n ? 1 : 0);
}
const entregues = [], soma = r => r && entregues.push(r);
for (const id of (args.ids || '').split(',').filter(Boolean)) {
  const pac = ps('iniciar', `id=${id}`, 'quem=claude');
  soma(entregar({ ...pac, redeCodigo: REDE_APP[pac.rede] ?? pac.rede, id }));
}
if (args.pacote) for (const pac of [].concat(JSON.parse(readFileSync(args.pacote, 'utf8')))) soma(entregar({ ...pac, redeCodigo: pac.rede }));
if (args.codigo) {
  const codigos = args.codigo.split(','), redes = (args.redes || Object.keys(REDE).join(',')).split(',');
  const lib = ps('liberados').filter(l => codigos.includes(l.codigo) && redes.includes(l.rede));
  if (!lib.length) console.log('Nada liberado para esses códigos e redes.');
  for (const l of lib) soma(entregar({ ...ps('iniciar', `id=${l.id}`, 'quem=claude'), redeCodigo: l.rede, id: l.id }));
}
refazerIndices();
let falhas = 0;
for (const x of postsDaFila()) {
  const nova = entregues.find(e => e.pasta === x.pasta);
  if (!nova && x.post.status !== 'rascunho') continue;   // congelado: não mexo
  const ativa = Object.keys(x.post.plataformas).find(r => x.post.plataformas[r].ativo);
  if (ESPERA.includes(ativa)) { if (nova) log('upload', x.pasta, `rascunho (${NOME[ativa]} em espera)`); continue; }
  const erros = validar(x);
  if (erros.length) { falhas++; console.log(`ERRO ${x.pasta}: ${erros.join('; ')}`); continue; }
  x.post.status = 'pronto_para_agendamento';
  writeFileSync(join(x.dir, 'post.json'), JSON.stringify(x.post, null, 2) + '\n');
  log('upload', x.pasta, 'pronto_para_agendamento');
  entrada(dirname(x.dir), x.pasta, 'Status rascunho → pronto_para_agendamento (validado)');
  console.log(`PRONTO ${x.pasta}`);
}
refazerIndices();
for (const x of postsDaFila().filter(x => x.post.status === 'pronto_para_agendamento' && entregues.some(e => e.pasta === x.pasta))) {
  const erros = validar(x);
  log('validacao', x.pasta, erros.length ? erros[0] : 'ok');
  if (erros.length) { falhas++; console.log(`ERRO pós-índice ${x.pasta}: ${erros.join('; ')}`); }
}
for (const e of entregues) console.log(`APP ${e.idApp} -> ${e.pasta}`);
if (entregues.length) {
  entrada(DIR_CANAL, 'INDICE.md, CALENDARIO.md', `Refez índice e calendário (${entregues.length} posts novos)`);
  log('upload', `lote ${args.lote || agora()}: ${entregues.length} posts`, falhas ? `lote concluído com ${falhas} erro(s)` : 'lote concluído, tudo pronto_para_agendamento');
}
console.log(falhas ? `${falhas} com erro` : 'tudo validado');
process.exit(falhas ? 1 : 0);
