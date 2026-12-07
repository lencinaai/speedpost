// Instalador e questionário (ramos/instalacao.md). Tudo o que a pessoa responde vai para dados/config.json;
// nada fica no código. Uma pergunta por vez; resposta que falta não se inventa.
// Uso: node scripts/instalar.mjs conferir                 (ferramentas: o que tem e o que falta; JSON)
//      node scripts/instalar.mjs pergunta                 (a próxima pergunta sem resposta; JSON; {"fim":true} quando acabou)
//      node scripts/instalar.mjs responder <campo>=<valor>  (grava a resposta; campo de canal: canais.<id>.<campo>)
//      node scripts/instalar.mjs questionario             (o mesmo, perguntando no terminal)
//      node scripts/instalar.mjs pastas                   (cria <trabalho>/<canal>/identidade, pecas, fila e o CANAL.md)
//      node scripts/instalar.mjs estado                   (passo 9: o que ainda falta; sai 0 só se está tudo certo)
// Opcional: responder "nao" (ou vazio no terminal) grava null, e a pergunta não volta.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join, dirname, isAbsolute } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';

const SKILL = dirname(dirname(fileURLToPath(import.meta.url)));
const ARQ = join(SKILL, 'dados', 'config.json');
const ler = () => existsSync(ARQ) ? JSON.parse(readFileSync(ARQ, 'utf8')) : {};
const gravar = c => { mkdirSync(dirname(ARQ), { recursive: true }); writeFileSync(ARQ + '.tmp', JSON.stringify(c, null, 2) + '\n'); renameSync(ARQ + '.tmp', ARQ); };

const REDES = { ig: 'instagram', fb: 'facebook', th: 'threads', tt: 'tiktok', yt: 'youtube', x: 'x', kw: 'kwai' };
const DIAS = { dom: 'domingo', seg: 'segunda-feira', ter: 'terça-feira', qua: 'quarta-feira', qui: 'quinta-feira', sex: 'sexta-feira', sab: 'sábado' };
const NAO = v => /^(n|nao|não|)$/i.test(v.trim());
const erro = m => { throw new Error(m); };
const redes = v => { const r = v.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  r.forEach(s => REDES[s] || erro(`rede "${s}" desconhecida (use ${Object.keys(REDES).join(', ')})`)); return r.length ? r : erro('nenhuma rede'); };

// Tipos: cada um valida e converte o texto da resposta.
const TIPO = {
  texto: v => v.trim() || erro('resposta vazia'),
  pasta: v => isAbsolute(v.trim()) ? v.trim() : erro('caminho completo, começando pela unidade (ex.: C:\\...)'),
  pasta_existe: v => existsSync(TIPO.pasta(v)) ? v.trim() : erro('pasta não encontrada (o Google Drive está aberto?)'),
  simnao: v => /^s(im)?$/i.test(v.trim()) ? true : NAO(v) ? false : erro('responda sim ou nao'),
  ids: v => { const l = v.split(',').map(s => s.trim()).filter(Boolean);
    l.forEach(s => /^[a-z0-9][a-z0-9-]*$/.test(s) || erro(`id "${s}": só letras minúsculas, números e hífen`)); return l.length ? l : erro('nenhum canal'); },
  redes,
  handle: v => v.trim() || erro('handle vazio (confira na tela da rede)'),
  agenda: v => v.split(';').map(s => s.trim()).filter(Boolean).map(s => {
    const [d, h, formato, r] = s.split(/\s+/);
    if (!DIAS[d?.toLowerCase()]) erro(`dia "${d}": use ${Object.keys(DIAS).join(', ')}`);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(h ?? '')) erro(`horário "${h}": use HH:MM`);
    if (!formato) erro(`falta o formato em "${s}"`);
    return { dia: DIAS[d.toLowerCase()], hora: h, formato, ...(r ? { redes: redes(r) } : {}) };
  }),
  cta: v => ({ texto: v.trim() }),
};

const GERAIS = [
  { campo: 'trabalho', tipo: 'pasta', texto: 'Em que pasta ficam as peças? Sugestão: Área de Trabalho\\Speed Editor', ex: 'C:\\...\\Área de Trabalho\\Speed Editor' },
  { campo: 'chrome', tipo: 'texto', opcional: true, texto: 'Nome da pasta do perfil do Chrome só para as redes (nao, se não usa)', ex: 'Profile 2' },
  { campo: 'muse', tipo: 'simnao', texto: 'Usa o Muse da Meta para agendar? (sim/nao)' },
  { campo: 'drive', tipo: 'pasta_existe', se: c => c.muse === true, texto: 'Pasta-fila no Google Drive (caminho completo)', ex: 'G:\\Meu Drive\\Speed Post' },
  { campo: 'contas', tipo: 'ids', se: c => !c.canais, texto: 'Ids dos canais, curtos e sem espaço, separados por vírgula', ex: 'meu-canal' },
];
const DO_CANAL = c => [
  { campo: 'nome', tipo: 'texto', texto: 'Nome público do canal' },
  { campo: 'redes', tipo: 'redes', texto: `Redes do canal (${Object.keys(REDES).join(', ')}), separadas por vírgula`, ex: 'ig,tt,yt' },
  ...(c.redes ?? []).map(r => ({ campo: `handles.${REDES[r]}`, tipo: 'handle', texto: `Handle no ${REDES[r]}, conferido na tela`, ex: '@meucanal' })),
  { campo: 'aprovador', tipo: 'texto', texto: 'Quem aprova as peças no app?' },
  { campo: 'fuso', tipo: 'texto', texto: 'Fuso horário do canal', ex: 'America/Sao_Paulo' },
  { campo: 'agenda', tipo: 'agenda', texto: 'Agenda: dia hora formato [redes], separados por ;', ex: 'seg 18:00 reel; qua 12:00 carrossel ig,fb' },
  { campo: 'cta', tipo: 'cta', opcional: true, texto: 'Chamada para comentário no fim da legenda (nao, se não usa)', ex: 'Comenta aqui o que achou' },
  { campo: 'em_espera', tipo: 'redes', opcional: true, texto: 'Redes que ficam em rascunho por enquanto (nao, se nenhuma)', ex: 'kw' },
];

const pega = (o, k) => k.split('.').reduce((a, p) => a?.[p], o);
const tem = (o, k) => { const p = k.split('.'), u = p.pop(), a = p.length ? pega(o, p.join('.')) : o; return a != null && u in a; };
const poe = (o, k, v) => { const p = k.split('.'), u = p.pop(); let a = o; for (const s of p) a = a[s] ??= {}; a[u] = v; };

function proxima(c) {
  for (const q of GERAIS) if ((!q.se || q.se(c)) && !tem(c, q.campo)) return q;
  for (const [id, canal] of Object.entries(c.canais ?? {}))
    for (const q of DO_CANAL(canal)) if (!tem(canal, q.campo)) return { ...q, campo: `canais.${id}.${q.campo}`, canal: id };
  return null;
}

function responder(campo, valor) {
  const c = ler();
  const geral = GERAIS.find(q => q.campo === campo);
  const m = campo.match(/^canais\.([a-z0-9-]+)\.(.+)$/);
  const q = geral ?? (m && c.canais?.[m[1]] && DO_CANAL(c.canais[m[1]]).find(q => q.campo === m[2])) ?? erro(`campo "${campo}" desconhecido`);
  const v = q.opcional && NAO(valor) ? null : TIPO[q.tipo](valor);
  if (campo === 'contas') { c.canais = Object.fromEntries(v.map(id => [id, {}])); }
  else poe(c, campo, v);
  if (campo === 'muse' && v === false) delete c.drive;
  gravar(c);
  return v;
}

function conferir() {
  const tenta = (cmd, a) => { try { execFileSync(cmd, a, { stdio: 'ignore', timeout: 20000 }); return true; } catch { return false; } };
  // sem shell; no Windows, o que é .cmd/.bat (pip, npm) só se confere se está no PATH
  const roda = (cmd, ...a) => tenta(cmd, a) || (process.platform === 'win32' && tenta('where.exe', ['/q', cmd]));
  const chave = () => !!process.env.GEMINI_API_KEY || (process.platform === 'win32' && tenta('reg', ['query', 'HKCU\\Environment', '/v', 'GEMINI_API_KEY']));
  const skills = join(homedir(), '.claude', 'skills');
  return {
    node: true,
    python: roda('python', '--version') || roda('python3', '--version'),
    ffmpeg: roda(ler().ffmpeg || 'ffmpeg', '-version'),
    whisper: roda('whisper-cli', '--help'),
    edge_tts: roda('edge-tts', '--version'),
    gemini_api_key: chave(),   // só se existe; o valor nunca aparece
    content_principles: existsSync(join(skills, 'content-principles')),
    vendor: Object.fromEntries(['openmontage', 'sfx-kit', 'earshot', 'vyral-content-skills'].map(v => [v, existsSync(join(SKILL, 'vendor', v))])),
  };
}

function canalMd(id, k) {
  const linha = r => { const n = REDES[r] ?? r, h = k.handles?.[n]; return `| ${n} | ${h ?? ''} | ${h ? (k.em_espera ?? []).includes(r) ? 'em espera' : 'sim' : 'não'} |`; };
  return `# Canal: ${k.nome}\n\nGerado de dados/config.json por scripts/instalar.mjs. Para mudar, responder de novo e rodar "pastas".\n\n` +
    `| Campo | Valor |\n|---|---|\n| Slug | ${id} |\n| Fuso | ${k.fuso} |\n| Quem aprova | ${k.aprovador} |\n\n` +
    `## Redes\n| Rede | Handle | Ativa |\n|---|---|---|\n${Object.keys(REDES).map(linha).join('\n')}\n\n` +
    `## Agenda padrão\n| Dia | Horário | Formato | Redes |\n|---|---|---|---|\n${(k.agenda ?? []).map(a => `| ${a.dia} | ${a.hora} | ${a.formato} | ${(a.redes ?? k.redes).join(', ')} |`).join('\n')}\n`;
}

function pastas() {
  const c = ler(); if (!c.trabalho) erro('falta "trabalho" (rodar o questionário)');
  const feitas = [];
  for (const [id, k] of Object.entries(c.canais ?? {})) {
    for (const s of ['identidade', 'pecas', 'fila']) mkdirSync(join(c.trabalho, id, s), { recursive: true });
    if (k.nome && k.redes) { writeFileSync(join(c.trabalho, id, 'CANAL.md'), canalMd(id, k)); feitas.push(id); }
  }
  return feitas;
}

function estado() {
  const c = ler(), falta = [];
  const q = proxima(c); if (q) falta.push(`questionário: ${q.campo}`);
  if (c.trabalho) for (const id of Object.keys(c.canais ?? {})) if (!existsSync(join(c.trabalho, id, 'CANAL.md'))) falta.push(`CANAL.md de ${id} (rodar "pastas")`);
  if (c.muse && c.drive && !existsSync(c.drive)) falta.push('pasta do Drive não encontrada');
  const texto = existsSync(ARQ) ? readFileSync(ARQ, 'utf8') : '';
  if (/AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9]{20,}|api[_-]?key"\s*:/i.test(texto)) falta.push('parece haver segredo no config.json: tirar');
  return falta;
}

const [cmd, ...resto] = process.argv.slice(2);
try {
  if (cmd === 'conferir') console.log(JSON.stringify(conferir(), null, 2));
  else if (cmd === 'pergunta') { const q = proxima(ler()); console.log(JSON.stringify(q ? { campo: q.campo, pergunta: q.texto, exemplo: q.ex, opcional: !!q.opcional } : { fim: true })); }
  else if (cmd === 'responder') {
    const a = resto.join(' '), i = a.indexOf('='); if (i < 1) erro('uso: responder <campo>=<valor>');
    console.log(`OK ${a.slice(0, i)} = ${JSON.stringify(responder(a.slice(0, i), a.slice(i + 1)))}`);
  }
  else if (cmd === 'questionario') {
    const rl = createInterface({ input: process.stdin }), linhas = rl[Symbol.asyncIterator]();
    for (let q; (q = proxima(ler()));) {
      process.stdout.write(`${q.texto}${q.ex ? ` (ex.: ${q.ex})` : ''}\n> `);
      const { value, done } = await linhas.next();
      if (done) { console.log('\nParou antes do fim: o que já respondeu ficou gravado. Rodar de novo continua daqui.'); process.exit(1); }
      try { responder(q.campo, value); } catch (e) { console.log(`  ${e.message}`); }
    }
    rl.close(); console.log('Questionário completo. Próximo: node scripts/instalar.mjs pastas');
  }
  else if (cmd === 'pastas') console.log(`OK pastas e CANAL.md: ${pastas().join(', ') || 'nenhum canal completo'}`);
  else if (cmd === 'estado') { const f = estado(); console.log(f.length ? `FALTA:\n- ${f.join('\n- ')}` : 'TUDO CERTO'); process.exit(f.length ? 1 : 0); }
  else erro('comando: conferir | pergunta | responder | questionario | pastas | estado');
} catch (e) { console.log(`ERRO: ${e.message}`); process.exit(2); }
