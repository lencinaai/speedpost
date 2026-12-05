import { useLayoutEffect, useRef, useState } from 'react';
import type { Metrica } from '../dados/tipos.ts';

export const valor = (v: number, m: Metrica, curto = false) =>
  m === 'retention' ? v + '%' : new Intl.NumberFormat('pt-BR', curto ? { notation: 'compact', maximumFractionDigits: 1 } : {}).format(v);

/** Uma série só. Mouse, toque ou setas do teclado mostram o valor do ponto mais próximo. */
export function Grafico({ dados, metrica, rotulo }: { dados: [string, number][]; metrica: Metrica; rotulo: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [[w, h], setTam] = useState([600, 184]);
  const [i, setI] = useState<number | null>(null);
  useLayoutEffect(() => {
    const o = new ResizeObserver(([e]) => setTam([Math.max(e.contentRect.width, 220), e.contentRect.height || 184]));
    o.observe(ref.current!);
    return () => o.disconnect();
  }, []);
  const e = 46, d = 14, t = 13, b = h - 24, ult = dados.length - 1, max = Math.max(...dados.map(p => p[1]), 1);
  const x = (n: number) => e + (w - e - d) * n / Math.max(1, ult), y = (v: number) => b - (b - t) * v / max;
  const prende = (n: number) => Math.min(ult, Math.max(0, n));
  const linha = dados.map((p, n) => `${x(n)},${y(p[1])}`).join(' ');
  const sel = i !== null && i <= ult ? i : null;
  return (<>
    <svg ref={ref} className="trend" viewBox={`0 0 ${w} ${h}`} tabIndex={0} role="img" aria-label={`${rotulo}. ${dados.map(p => `${p[0]}: ${valor(p[1], metrica)}`).join('; ')}`}
      onPointerMove={ev => setI(prende(Math.round((ev.clientX - ev.currentTarget.getBoundingClientRect().left - e) / (w - e - d) * ult)))}
      onPointerDown={ev => setI(prende(Math.round((ev.clientX - ev.currentTarget.getBoundingClientRect().left - e) / (w - e - d) * ult)))}
      onPointerLeave={ev => { if (ev.pointerType === 'mouse') setI(null); }} onBlur={() => setI(null)}
      onKeyDown={ev => {
        const n = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
        if (n) { ev.preventDefault(); setI(sel === null ? (n > 0 ? 0 : ult) : prende(sel + n)); }
      }}>
      {[0, .5, 1].map(r => <g key={r}><line x1={e} x2={w - d} y1={y(max * r)} y2={y(max * r)} /><text x={e - 5} y={y(max * r) + 4} textAnchor="end">{valor(Math.round(max * r), metrica, true)}</text></g>)}
      <polygon fill="#fbebdf" points={`${x(0)},${b} ${linha} ${x(ult)},${b}`} />
      <polyline fill="none" stroke="#b64d2c" strokeWidth="2.2" strokeLinejoin="round" points={linha} />
      {sel !== null && <line className="mira" x1={x(sel)} x2={x(sel)} y1={t} y2={b} />}
      {dados.map((p, n) => <circle key={n} cx={x(n)} cy={y(p[1])} r={n === sel ? 5.5 : 4} fill={n === sel ? '#b64d2c' : '#fffaf3'} stroke="#b64d2c" strokeWidth="2" />)}
      {[...new Set([0, Math.floor(ult / 2), ult])].map(n => <text key={n} x={x(n)} y={h - 5} textAnchor={n === 0 ? 'start' : n === ult ? 'end' : 'middle'}>{dados[n][0]}</text>)}
    </svg>
    <p className="chart-readout muted" aria-live="polite">{sel !== null ? <><strong>{valor(dados[sel][1], metrica)}</strong> · {dados[sel][0]}</> : rotulo}</p>
  </>);
}
