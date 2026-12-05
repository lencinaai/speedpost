import { useState } from 'react';
import { MessageSquare } from 'lucide-react';
import type { Post } from '../dados/tipos.ts';
import { pedirAjuste } from '../dados/regras.ts';
import { useApp } from '../dados/loja.tsx';

const relogio = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Onde a pessoa diz o que está errado. O texto vai para a skill do jeito que foi escrito. */
export function CaixaAjuste({ ids, video, aoEnviar, pegarTempo }: { ids: string[]; video?: boolean; aoEnviar?: () => void; pegarTempo?: () => number | undefined }) {
  const { mudarPosts } = useApp();
  const [texto, setTexto] = useState(''), [tempo, setTempo] = useState(''), [indo, setIndo] = useState(false);
  const tempoRuim = !!tempo && !/^\d{1,2}:[0-5]\d$/.test(tempo);
  return (
    <form className="campos caixa" onSubmit={async e => {
      e.preventDefault();
      if (!texto.trim() || tempoRuim || indo) return;
      setIndo(true);
      const ok = await mudarPosts(l => pedirAjuste(l, ids, { id: crypto.randomUUID(), em: new Date().toISOString(), texto: texto.trim(), tempo: tempo || undefined }), 'Ajuste pedido. A skill vai ler daqui.');
      setIndo(false);
      if (ok) { setTexto(''); setTempo(''); aoEnviar?.(); }
    }}>
      <label>O que está errado e o que mudar<textarea className="field" rows={3} maxLength={2000} value={texto} onChange={e => setTexto(e.target.value)} placeholder="Ex.: a legenda cobre o rosto. Subir o texto e trocar a cor." /></label>
      <div className="cluster">
        {video && <label className="tempo">Segundo do vídeo<input className="field" inputMode="numeric" placeholder="0:07" value={tempo} onChange={e => setTempo(e.target.value)} aria-invalid={tempoRuim} /></label>}
        {video && pegarTempo && <button type="button" className="action" onClick={() => { const s = pegarTempo(); if (s !== undefined) setTempo(relogio(s)); }}>Usar onde parei</button>}
        <button className="action" disabled={!texto.trim() || !ids.length || tempoRuim || indo}><MessageSquare />Pedir ajuste</button>
      </div>
      {tempoRuim && <p className="erro">Escreva o tempo como 0:07.</p>}
    </form>
  );
}
export function Historico({ post }: { post: Post }) {
  if (!post.ajustes?.length) return null;
  return <details className="historico" open={post.ajustes.some(a => !a.resolvidoEm)}><summary>Ajustes ({post.ajustes.length}) · versão {post.versao ?? 1}</summary>
    <ol>{post.ajustes.map(a => <li key={a.id}><strong>{a.tempo && a.tempo + ' · '}{a.texto}</strong><span className="muted">{a.resolvidoEm ? 'Resolvido: ' + a.resposta : 'Esperando a skill'}</span></li>)}</ol></details>;
}
