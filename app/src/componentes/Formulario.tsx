import { useState, type FormEvent } from 'react';
import { Upload, X } from 'lucide-react';
import type { Conta, Formato, Midia, Post, Rede } from '../dados/tipos.ts';
import { formatos, listaContas, redes, tagsBase } from '../config/catalogo.ts';
import { avisoMidia, midiasPara } from '../dados/regras.ts';
import { gravarArquivos, prepararArquivo } from '../dados/armazenamento.ts';
import { useApp } from '../dados/loja.tsx';
import { BotaoIcone, IconeRede, Quadro, Setas } from './Base.tsx';
import { Dialogo } from './Janelas.tsx';

/** Sem id cria uma versão por rede marcada. Com id edita só aquela versão. */
export function Formulario({ id }: { id?: string }) {
  const { posts, conta: atual, agora, tela, filtros, canais, mudarPosts, abrir, fechar } = useApp();
  const post = posts.find(p => p.id === id);
  const conta: Conta = post?.conta ?? (atual === 'geral' ? listaContas[0] : atual);
  const disponiveis = (Object.keys(redes) as Rede[]).filter(r => (canais[conta][r] && canais[conta][r] !== 'setup') || r === post?.rede);
  const [v, setV] = useState(() => ({ titulo: post?.titulo ?? '', legenda: post?.legenda ?? '', tag: post?.tag ?? '', data: post?.data ?? (tela.dia < agora.data ? agora.data : tela.dia), hora: post?.hora ?? '18:00' }));
  const [escolhas, setEscolhas] = useState<Partial<Record<Rede, Formato>>>(() => {
    const r = post?.rede ?? ((filtros.rede as Rede) || disponiveis[0]);
    return r ? { [r]: post?.formato ?? formatos[r][0] } : {};
  });
  const [midias, setMidias] = useState<Midia[]>(post?.midias ?? []);
  const [mudou, setMudou] = useState(false);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const marcadas = disponiveis.filter(r => escolhas[r]);
  const campo = (c: Partial<typeof v>) => { setV({ ...v, ...c }); setMudou(true); };
  const escolher = (r: Rede, f?: Formato) => { setMudou(true); setEscolhas(post ? { [r]: f ?? formatos[r][0] } : { ...escolhas, [r]: f }); };
  const trocar = (a: number, b: number) => { const m = [...midias]; [m[a], m[b]] = [m[b], m[a]]; setMidias(m); setMudou(true); };
  const receber = (l: FileList | null) => {
    const todos = [...(l ?? [])], bons = todos.filter(f => /^(image|video)\//.test(f.type));
    setErro(bons.length < todos.length ? 'Só entram imagens e vídeos.' : '');
    if (bons.length) { setMidias([...midias, ...bons.map(prepararArquivo)]); setMudou(true); }
  };
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (salvando) return;
    if (!v.titulo.trim()) return setErro('Escreva um título.');
    if (!marcadas.length) return setErro('Marque pelo menos uma rede.');
    if (post?.status === 'scheduled' && v.data + v.hora < agora.data + agora.hora) return setErro('Esse horário já passou. Escolha outro para manter agendado.');
    setSalvando(true);
    const base = { ...v, titulo: v.titulo.trim(), legenda: v.legenda.trim(), tag: v.tag.trim().replace(/^#/, '') };
    const peca = crypto.randomUUID();
    const prontas = marcadas.map(rede => ({ ...base, rede, formato: escolhas[rede]!, midias: midiasPara(escolhas[rede]!, midias) }));
    try { await gravarArquivos(prontas.flatMap(p => p.midias)); }
    catch { setSalvando(false); return setErro('Não consegui guardar a mídia. Confira o espaço livre no disco.'); }
    const ok = await mudarPosts(
      l => post ? l.map(p => (p.id === post.id ? { ...p, ...prontas[0] } : p)) : [...l, ...prontas.map((p): Post => ({ ...p, id: crypto.randomUUID(), pecaId: peca, conta, status: 'draft' }))],
      post ? 'Publicação atualizada.' : prontas.length > 1 ? prontas.length + ' rascunhos salvos.' : 'Rascunho salvo.');
    setSalvando(false);
    if (!ok) return setErro('Não consegui salvar. Confira o espaço livre no disco.');
    if (post) abrir({ tipo: 'post', id: post.id }); else fechar();
  };
  return (
    <Dialogo titulo={post ? (post.status === 'scheduled' ? 'Editar agendamento' : 'Editar publicação') : 'Nova publicação'} podeFechar={() => !mudou || confirm('Descartar as alterações?')}>
      <form className="campos" onSubmit={salvar} noValidate>
        <label>Título<input className="field" maxLength={90} autoFocus value={v.titulo} onChange={e => campo({ titulo: e.target.value })} /></label>
        <fieldset><legend>{post ? 'Rede e formato' : 'Redes e formatos'}</legend><div className="redes">{disponiveis.map(r => (
          <div key={r} className="rede-linha"><label className="checkbox"><input type={post ? 'radio' : 'checkbox'} name="rede" checked={!!escolhas[r]} onChange={e => escolher(r, e.target.checked ? formatos[r][0] : undefined)} /><IconeRede rede={r} />{redes[r].nome}</label>
            {escolhas[r] && <select className="select" aria-label={'Formato em ' + redes[r].nome} value={escolhas[r]} onChange={e => escolher(r, e.target.value as Formato)}>{formatos[r].map(f => <option key={f}>{f}</option>)}</select>}</div>))}</div></fieldset>
        <fieldset><legend>Mídia</legend>
          <label className="soltar" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); receber(e.dataTransfer.files); }}><Upload />Escolher ou arrastar fotos e vídeos<input className="sr" type="file" accept="image/*,video/*" multiple onChange={e => { receber(e.target.files); e.target.value = ''; }} /></label>
          {midias.length > 0 && <ol className="midias">{midias.map((m, i) => <li key={m.ref}><Quadro midia={m} conta={conta} /><span className="muted">{i + 1}</span>
            <BotaoIcone icone={Setas.E} rotulo={`Mover item ${i + 1} para trás`} desligado={i === 0} onClick={() => trocar(i, i - 1)} /><BotaoIcone icone={Setas.D} rotulo={`Mover item ${i + 1} para frente`} desligado={i === midias.length - 1} onClick={() => trocar(i, i + 1)} />
            <BotaoIcone icone={X} rotulo={`Remover item ${i + 1}`} onClick={() => { setMidias(midias.filter(x => x !== m)); setMudou(true); }} /></li>)}</ol>}
          {marcadas.map(r => { const a = avisoMidia(escolhas[r]!, midias); return a && <p key={r} className="muted">{redes[r].nome}: {a}</p>; })}</fieldset>
        <label>Legenda<textarea className="field" rows={5} value={v.legenda} onChange={e => campo({ legenda: e.target.value })} /></label>
        <div className="trio"><label>Data<input type="date" className="field" required value={v.data} onChange={e => e.target.value && campo({ data: e.target.value })} /></label>
          <label>Horário<input type="time" className="field" required value={v.hora} onChange={e => e.target.value && campo({ hora: e.target.value })} /></label>
          <label>Tag<input className="field" maxLength={30} list="tags" value={v.tag} onChange={e => campo({ tag: e.target.value })} /></label></div>
        <datalist id="tags">{tagsBase.map(t => <option key={t} value={t} />)}</datalist>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="cluster"><button className="action primary" disabled={salvando}>{salvando ? 'Salvando…' : post ? 'Salvar alterações' : 'Salvar rascunho'}</button></div>
      </form>
    </Dialogo>
  );
}
