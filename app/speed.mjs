// Comando da Speed Post (Claude e Codex) para falar com o Speed Post.
// node speed.mjs <comando> [chave=valor ...] [@arquivo.json]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORTA = process.env.SPEED_PORTA ?? 5188, URL_ = `http://127.0.0.1:${PORTA}`, AQUI = import.meta.dirname;
const AJUDA = `Comandos:
  ligar [abrir=sim]        liga o app escondido; abrir=sim mostra a tela (perfil do Chrome do config, senão o navegador padrão);
                           claude=sim (só o ícone usa) chama o Claude se o app estava desligado
  conta id=meu-canal nome="Meu Canal" redes=ig,tt,yt [sigla=MC] [cor=#ffad7e]
                           questionário: cria ou atualiza a conta de um canal (id = nome da pasta do canal)
  resumo [conta=..]        pedidos, ajustes, liberados e pendências; com conta, mostra os dias prontos e vazios
  pedir-dia conta=meu-canal [dias=3] [pecas=3 | reel=1 post=1 carrossel=1] [data=AAAA-MM-DD] [mais=sim] [de=14:00]
                           "crie um dia todo / 3 dias / uma semana": um pedido por dia, nos próximos dias vazios.
                           Sem pecas nem tipos: o padrão do perfil (página Padrão; aparece no resumo conta=..)
                           "completa o dia": data=... completar=sim (só os horários livres, sem repetir a fila)
                           "resto do dia": data=... mais=sim de=14:00
  agenda [de=AAAA-MM-DD] [ate=AAAA-MM-DD] [conta=meu-canal]
  pegar-pedido id=.. quem=..
  nova @peca.json          entrega peça pronta para Aprovações
                           {pedido?, ideia?, codigo, tipo, titulo, midias:[caminhos], legenda, legendas?:{ig:..}, altTexto?, tag?}
                           sem pedido, também: conta, redes:[ig,tt..], data, hora
  ajustes [conta=..]       o que a pessoa pediu para mudar
  corrigir @correcao.json  {peca, resposta, midias?, legenda?, legendas?, titulo?, altTexto?}
  liberados [conta=..]     o que pode ser agendado ou postado
  iniciar id=.. quem=..    OBRIGATÓRIO antes de cada postagem; devolve o pacote exato
  resultado id=.. quem=.. status=agendado|publicado|falhou [link=..] [motivo=..]
Aprovar, autorizar e pausar só existem na tela.`;
const vivo = async () => { try { const r = await fetch(URL_ + '/api/saude', { signal: AbortSignal.timeout(1500) }); return (await r.json()).app === 'speed-post-app'; } catch { return false; } };
async function ligar() {
  if (await vivo()) return false;
  fs.mkdirSync(path.join(AQUI, 'dados'), { recursive: true });
  const log = fs.openSync(path.join(AQUI, 'dados', 'servidor.log'), 'a');
  spawn(process.execPath, [path.join(AQUI, 'servidor', 'servidor.ts')], { cwd: AQUI, detached: true, windowsHide: true, stdio: ['ignore', log, log] }).unref();
  for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 250)); if (await vivo()) return true; }
  throw new Error(`O app não ligou na porta ${PORTA}. Veja dados/servidor.log.`);
}
/** dados/config.json da skill: trabalho (pasta das peças) e chrome (perfil do Chrome só para as redes, opcional). */
const config = () => { try { return JSON.parse(fs.readFileSync(path.join(AQUI, '..', 'dados', 'config.json'), 'utf8')); } catch { return {}; } };
const abrirLink = link => spawn('rundll32.exe', ['url.dll,FileProtocolHandler', link], { detached: true, windowsHide: true, stdio: 'ignore' }).unref();
/** Abre a tela no perfil do Chrome das redes, se o questionário gravou um; senão, no navegador padrão. */
function abrirTela() {
  const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe', perfil = config().chrome;
  if (perfil && fs.existsSync(chrome)) spawn(chrome, [`--profile-directory=${perfil}`, `http://localhost:${PORTA}/`], { detached: true, stdio: 'ignore' }).unref();
  else abrirLink(`http://localhost:${PORTA}/`);
}
/** Abre uma conversa nova no app do Claude com o comando pronto. A pessoa só envia. */
function chamarClaude() {
  const pasta = config().trabalho;
  abrirLink('claude://code/new?' + new URLSearchParams({ q: 'Use a skill speedpost.' + String.fromCharCode(10) + 'Roda a fila do app.', ...(pasta ? { folder: pasta } : {}) }).toString().replaceAll('+', '%20'));
}
const lerDados = async () => (await fetch(URL_ + '/api/dados')).json();
async function api(comando, corpo) {
  const r = await fetch(`${URL_}/api/skill/${comando}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-speed': 'skill' }, body: JSON.stringify(corpo) });
  const v = await r.json();
  if (!r.ok) throw new Error(v.erro);
  return v;
}
const [cmd, ...resto] = process.argv.slice(2);
try {
  if (!cmd || cmd === 'ajuda') { console.log(AJUDA); process.exit(0); }
  const corpo = {};
  for (const a of resto) {
    if (a.startsWith('@')) Object.assign(corpo, JSON.parse(fs.readFileSync(a.slice(1), 'utf8').replace(/^﻿/, '')));
    else { const i = a.indexOf('='); if (i < 1) throw new Error(`Argumento inválido: ${a}`); corpo[a.slice(0, i)] = a.slice(i + 1); }
  }
  const estavaDesligado = await ligar();
  if (cmd === 'ligar') {
    if (corpo.abrir) abrirTela();
    if (corpo.claude && estavaDesligado) chamarClaude();
    console.log(`Speed Post no ar: http://localhost:${PORTA}`);
  }
  else {
    const v = await api(cmd, corpo);
    console.log(JSON.stringify(v, null, 2));
  }
} catch (e) { console.error('RECUSADO: ' + e.message); process.exitCode = 1; }
