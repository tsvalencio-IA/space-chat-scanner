/** Funções puras da Central: sem Firebase, sem rede e sem permissões novas. */
export function normalizeWatermark(value) {
  const ts = Number(value?.ts);
  return { ts: Number.isFinite(ts) && ts >= 0 ? ts : 0, ids: Array.isArray(value?.ids) ? [...new Set(value.ids.filter(id => typeof id === 'string'))] : [] };
}
export function watermarkOf(messages, uid) {
  const others = messages.filter(m => m.uid !== uid && Number.isFinite(m.ts) && m.ts > 0);
  const ts = others.reduce((n,m) => Math.max(n,m.ts),0);
  return { ts, ids: others.filter(m => m.ts === ts).map(m => m.id) };
}
export function mergeWatermarks(a,b) {
  a=normalizeWatermark(a); b=normalizeWatermark(b);
  if(a.ts>b.ts) return a;
  if(b.ts>a.ts) return b;
  return {ts:a.ts,ids:[...new Set([...a.ids,...b.ids])]};
}
export function unreadCount(messages, uid, watermark) {
  const w=normalizeWatermark(watermark), ids=new Set(w.ids);
  return messages.filter(m=>m.uid!==uid && Number.isFinite(m.ts) && m.ts>0 && (m.ts>w.ts || (m.ts===w.ts && !ids.has(m.id)))).length;
}
export function messageCopyText(message, formatTime) {
  const value=String(message?.text??'');
  const attachment=value.match(/^\[ARQUIVO:([^\]]+)\]\s*(?:data:[\s\S]*)$/);
  // Anexos não são copiados em base64: representação legível, mantém texto do balão.
  return [String(message?.name||'Participante'),formatTime(message?.ts)].filter(Boolean).join(' · ')+'\n'+(attachment?'[Anexo: '+attachment[1]+']':value);
}
export function attachmentKind(file) {
  // Clipboard fornece arquivos reais; não carregamos HTML/URLs de terceiros.
  return /^image\/(png|jpe?g|webp|gif|bmp|avif|heic|heif)$/i.test(file.type||'') || /\.(png|jpe?g|webp|gif|bmp|avif|heic|heif)$/i.test(file.name||'') ? 'image' : 'file';
}
export function acceptedAttachment(file) {
  if(!file || !Number.isFinite(file.size) || file.size<=0) return 'Arquivo vazio.';
  if(attachmentKind(file)==='image') return file.size<=30*1024*1024 ? '' : 'Imagem maior que 30 MB.';
  return file.size<=600000 ? '' : 'Arquivo maior que 600 KB.';
}
export function clipboardImages(items) {
  return [...(items||[])].filter(item=>item.kind==='file' && /^image\//i.test(item.type||'')).map(item=>item.getAsFile()).filter(Boolean);
}
