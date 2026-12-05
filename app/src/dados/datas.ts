import type { Agora } from './tipos.ts';

export const iso = (d: Date) => d.toISOString().slice(0, 10);
export const dia = (v: string) => new Date(v + 'T12:00:00Z');
export const somar = (v: string, n: number) => iso(new Date(+dia(v) + 864e5 * n));
export const somarMes = (v: string, n: number) => { const d = dia(v); return iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1, 12))); };
export const mesmoMes = (a: string, b: string) => a.slice(0, 7) === b.slice(0, 7);
export const curta = (v: string) => dia(v).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', timeZone: 'UTC' }).replace('.', '');
export const nomeMes = (v: string, ano = false) => {
  const t = dia(v).toLocaleDateString('pt-BR', { month: 'long', ...(ano ? { year: 'numeric' } : {}), timeZone: 'UTC' });
  return t[0].toUpperCase() + t.slice(1);
};
/** Data e hora de Brasília, qualquer que seja o fuso do computador. */
export const agoraBrasilia = (d = new Date()): Agora => {
  const [data, hora] = d.toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' }).split(' ');
  return { data, hora: hora.slice(0, 5) };
};
export function diasDe(atual: string, modo: 'semana' | 'mes') {
  const primeiro = modo === 'semana' ? atual : atual.slice(0, 8) + '01';
  const recuo = (dia(primeiro).getUTCDay() + 6) % 7;
  const total = new Date(Date.UTC(+atual.slice(0, 4), +atual.slice(5, 7), 0, 12)).getUTCDate();
  return Array.from({ length: modo === 'semana' ? 7 : Math.ceil((recuo + total) / 7) * 7 }, (_, i) => somar(primeiro, i - recuo));
}
