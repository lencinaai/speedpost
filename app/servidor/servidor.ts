// Servidor local do Speed Post. Só atende esta máquina.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { caminho, ENVIADOS, Erro, ler, ouvir, PASTA, TIPOS } from './banco.ts';
import { skill, tela } from './acoes.ts';
import { plano } from './plano.ts';

const PORTA = Number(process.env.SPEED_PORTA ?? 5188);
const DIST = path.join(import.meta.dirname, '..', 'dist'), MINI = path.join(PASTA, 'mini');
fs.mkdirSync(MINI, { recursive: true });
const FFMPEG = [path.join(os.homedir(), '.raea', 'bin', 'ffmpeg.exe')].find(f => fs.existsSync(f)) ?? 'ffmpeg';
const hosts = new Set([`localhost:${PORTA}`, `127.0.0.1:${PORTA}`, 'localhost:5189', '127.0.0.1:5189']);
const WEB: Record<string, string> = { ...TIPOS, '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };

const json = (r: http.ServerResponse, codigo: number, v: unknown) => r.writeHead(codigo, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(v ?? { ok: true }));
async function corpo(q: http.IncomingMessage) {
  const partes: Buffer[] = []; let n = 0;
  for await (const p of q) { n += p.length; if (n > 8e6) throw new Erro(413, 'Pedido grande demais.'); partes.push(p as Buffer); }
  try { const v = JSON.parse(Buffer.concat(partes).toString('utf8') || '{}'); if (v && typeof v === 'object') return v; } catch { /* cai no erro abaixo */ }
  throw new Erro(400, 'JSON inválido.');
}
/** Com Range, para o player de vídeo conseguir avançar. */
function arquivo(q: http.IncomingMessage, r: http.ServerResponse, p: string, cache: string) {
  const total = fs.statSync(p).size, m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range ?? '');
  const h: http.OutgoingHttpHeaders = { 'content-type': WEB[path.extname(p).toLowerCase()] ?? 'application/octet-stream', 'accept-ranges': 'bytes', 'cache-control': cache, 'x-content-type-options': 'nosniff' };
  let de = 0, ate = total - 1;
  if (m && (m[1] || m[2])) {
    de = m[1] ? +m[1] : Math.max(0, total - +m[2]); if (m[1] && m[2]) ate = Math.min(+m[2], ate);
    if (de > ate) { r.writeHead(416, { 'content-range': `bytes */${total}` }).end(); return; }
    h['content-range'] = `bytes ${de}-${ate}/${total}`;
  }
  r.writeHead(h['content-range'] ? 206 : 200, { ...h, 'content-length': total ? ate - de + 1 : 0 });
  if (q.method === 'HEAD' || !total) { r.end(); return; }
  fs.createReadStream(p, { start: de, end: ate }).on('error', () => r.destroy()).pipe(r);
}
const fila = new Map<string, Promise<string>>();
/** Miniatura de 480 px, feita uma vez só. Sem ffmpeg, devolve o original. */
function miniatura(p: string) {
  const s = fs.statSync(p), alvo = path.join(MINI, createHash('sha1').update(`${p}|${s.size}|${s.mtimeMs}`).digest('hex') + '.jpg');
  if (fs.existsSync(alvo)) return Promise.resolve(alvo);
  if (!fila.has(alvo)) fila.set(alvo, new Promise<string>(ok => {
    const tmp = alvo.replace('.jpg', '.tmp.jpg');
    execFile(FFMPEG, ['-v', 'error', '-y', '-i', p, '-frames:v', '1', '-vf', 'scale=480:-2', '-q:v', '5', tmp], { windowsHide: true, timeout: 20000 }, e => {
      if (!e && fs.existsSync(tmp)) { fs.renameSync(tmp, alvo); ok(alvo); } else ok(p);
    });
  }).finally(() => fila.delete(alvo)));
  return fila.get(alvo)!;
}

http.createServer(async (q, r) => {
  try {
    if (!hosts.has(q.headers.host ?? '') || (q.headers.origin && !hosts.has(q.headers.origin.replace(/^http:\/\//, '')))) throw new Erro(403, 'Origem não permitida.');
    const u = new URL(q.url ?? '/', 'http://x'), rota = decodeURIComponent(u.pathname), ref = u.searchParams.get('ref') ?? '';
    if (q.method === 'POST') {
      // O cabeçalho próprio impede que um site aberto no navegador mande comandos para cá.
      const quem = q.headers['x-speed'], m = /^\/api\/(tela|skill)\/([a-z-]+)$/.exec(rota);
      if (!m || quem !== m[1]) throw new Erro(403, 'Pedido não permitido.');
      if (m[1] === 'tela' && m[2] === 'arquivo') {
        const nome = u.searchParams.get('nome') ?? '';
        if (!/^[\w-]+\.\w+$/.test(nome) || !TIPOS[path.extname(nome).toLowerCase()]) throw new Erro(400, 'Tipo de arquivo não aceito. Use JPG, PNG, WEBP, GIF, MP4, MOV ou WEBM.');
        const alvo = path.join(ENVIADOS, nome), tmp = alvo + '.tmp';
        try { await pipeline(q, fs.createWriteStream(tmp)); fs.renameSync(tmp, alvo); } catch (e) { fs.rmSync(tmp, { force: true }); throw e; }
        return json(r, 200, null);
      }
      const acoes = m[1] === 'tela' ? tela : skill;
      if (!Object.hasOwn(acoes, m[2])) throw new Erro(404, 'Comando desconhecido.');
      const saida = acoes[m[2]](await corpo(q));
      return json(r, 200, m[1] === 'tela' ? { saida, dados: ler() } : saida);
    }
    if (q.method !== 'GET' && q.method !== 'HEAD') throw new Erro(405, 'Método não permitido.');
    if (rota === '/api/saude') return json(r, 200, { app: 'speed-post-app', rev: ler().rev });
    if (rota === '/api/dados') return json(r, 200, ler());
    if (rota === '/api/plano') return json(r, 200, plano());
    if (rota === '/api/eventos') {
      r.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' }).write(`data: ${ler().rev}\n\n`);
      const parar = ouvir(rev => r.write(`data: ${rev}\n\n`)), t = setInterval(() => r.write(': vivo\n\n'), 25000);
      q.on('close', () => { parar(); clearInterval(t); });
      return;
    }
    if (rota === '/arq' || rota === '/mini') {
      const p = caminho(ref); if (!p) throw new Erro(404, 'Mídia não encontrada.');
      return arquivo(q, r, rota === '/mini' ? await miniatura(p) : p, 'no-cache');
    }
    const p = path.join(DIST, rota === '/' ? 'index.html' : rota);
    if (!p.startsWith(DIST + path.sep) || !fs.existsSync(p) || !fs.statSync(p).isFile()) throw new Erro(404, 'Não encontrado.');
    arquivo(q, r, p, rota === '/' ? 'no-store' : 'no-cache');
  } catch (e) {
    const x = e as Error & { codigo?: number };
    if (!x.codigo) console.error(new Date().toISOString(), x);
    if (!r.headersSent) json(r, x.codigo ?? 500, { erro: x.codigo ? x.message : 'Erro no servidor: ' + x.message }); else r.destroy();
  }
}).listen(PORTA, '127.0.0.1', () => console.log(`Speed Post em http://localhost:${PORTA}`));
