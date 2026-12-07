// Vigia do app: olha a cada N segundos e sai (acordando quem chamou) quando aparece pedido, ajuste,
// aprovação nova ou a fila de liberados zera. Rodar em segundo plano.
// Uso: node scripts/vigiar.mjs [conta=<id>] [intervalo=60]
// Sem conta: o único canal de dados/config.json; sem config, todas as contas do app.
// Saída 0 = algo a fazer (ou fila vazia); 2 = app não respondeu.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILL = dirname(dirname(fileURLToPath(import.meta.url)));
const args = Object.fromEntries(process.argv.slice(2).map(a => [a.split('=')[0], a.split('=').slice(1).join('=')]));
const canais = (() => { try { return Object.keys(JSON.parse(readFileSync(join(SKILL, 'dados', 'config.json'), 'utf8')).canais ?? {}); } catch { return []; } })();
const conta = args.conta || (canais.length === 1 ? canais[0] : '');
const seg = Number(args.intervalo || 60);
mkdirSync(join(SKILL, 'dados'), { recursive: true });
const vistos = join(SKILL, 'dados', `vigia-${conta || 'todas'}.json`);

const ps = (...a) => JSON.parse(execFileSync('node', [join(SKILL, 'app', 'speed.mjs'), ...a, ...(conta ? [`conta=${conta}`] : [])], { encoding: 'utf8' }));
const conhecidos = new Set(existsSync(vistos) ? JSON.parse(readFileSync(vistos, 'utf8')) : []);

for (;;) {
  let r, lib;
  try { r = ps('resumo'); lib = ps('liberados'); }
  catch (e) { console.log(`ERRO ao ler o app: ${e.message}`); process.exit(2); }
  const novos = lib.filter(l => !conhecidos.has(l.id));
  const hora = new Date().toLocaleTimeString('pt-BR');
  if (r.ajustes > 0) { console.log(`${hora} AJUSTE: ${r.ajustes} pedido(s) de ajuste no app`); process.exit(0); }
  if (r.pedidos?.length) { console.log(`${hora} PEDIDO: ${r.pedidos.length} pedido(s) novo(s) no app`); process.exit(0); }
  if (novos.length) {
    lib.forEach(l => conhecidos.add(l.id));
    writeFileSync(vistos, JSON.stringify([...conhecidos]));
    console.log(`${hora} APROVADO: ${novos.length} agendamento(s) novo(s): ${[...new Set(novos.map(n => n.codigo))].join(', ')}`);
    process.exit(0);
  }
  if (lib.length === 0 && !r.semResultado?.length) { console.log(`${hora} FIM: nada para agendar, tudo registrado`); process.exit(0); }
  console.log(`${hora} nada novo (${lib.length} na fila)`);
  await new Promise(res => setTimeout(res, seg * 1000));
}
