// Catálogo no Supabase. As permissões são aplicadas no banco (RLS).
const C = { r: '', d: null, stores: null, edit: '', del: '' };
const photo = p => ({ image: p.image_path ? sb.storage.from('produtos').getPublicUrl(p.image_path).data.publicUrl : '', icon: '🍽️' });
const put = (id, html) => { const e = document.getElementById(id); if (e) e.innerHTML = html; };
const vitList = () => { const l = (C.stores || []).filter(s => !ui.hood || s.hood === ui.hood); return l.length ? `<h2>Lojas cadastradas</h2><div class="grid">${l.map(s => `<a class="store" href="#cat-${s.id}"><div class="logo-s" style="--c:#ffc531">🏪</div><div><h3>${esc(s.name)}</h3><small>${esc(s.hood)}<br>Ver produtos</small></div></a>`).join('')}</div>` : ''; };
function vitrine() {
  if (!sb) return '';
  if (!C.stores) { C.stores = []; sb.from('stores').select('id,name,hood').eq('active', true).order('name').then(r => { C.stores = r.data || []; put('vit', vitList()); }); }
  return `<div id="vit">${vitList()}</div>`;
}
async function loadCat(r) {
  const id = r.slice(r.indexOf('-') + 1);
  const [s, p, c, pm] = await Promise.all([sb.from('stores').select('id,name,hood,description,active,delivery').eq('id', id).maybeSingle(), sb.from('products').select('*').eq('store_id', id).order('category').order('name'), sb.rpc('can_manage', { s: id }), sb.rpc('store_promos', { p_store: id })]);
  if (C.r !== r) return;
  C.d = { s: s.data, list: p.data || [], can: c.data === true, promos: pm.data || [], err: s.error || p.error };
  put('cat', catBody());
}
function catBody() {
  const d = C.d;
  if (!d) return '<div class="empty">Carregando…</div>';
  if (d.err || !d.s) return '<div class="empty">Não foi possível abrir a loja. Verifique a internet.<p><a href="#inicio">Voltar</a></p></div>';
  const s = d.s, head = `<p><a href="#inicio">‹ Voltar</a></p><h1>${esc(s.name)}</h1><p>${esc(s.hood)}<br>${esc(s.description)}</p>`;
  const row = (p, extra) => `<div class="box item">${pic(photo(p), 'thumb')}<div><b>${esc(p.name)}</b><br><small>${esc(p.description)}</small><br><b>${money(p.price_cents)}</b> <small>${p.available ? '' : 'Indisponível'}</small>${extra}</div></div>`;
  if (!C.r.startsWith('gerir-')) {
    const cats = [...new Set(d.list.map(p => p.category))];
    return head + (d.can ? `<a class="btn wide" href="#gerir-${s.id}">Gerenciar produtos</a>` : '') + (cats.map(c => `<h2>${esc(c)}</h2><div class="grid">${d.list.filter(p => p.category === c).map(p => row(p, qtyBtns(p))).join('')}</div>`).join('') || '<div class="empty">Catálogo em atualização.</div>') + orderForm(d);
  }
  if (!d.can) return head + '<div class="empty">Você não tem permissão para gerenciar esta loja.</div>';
  const e = d.list.find(p => p.id === C.edit) || {};
  const inp = (id, label, v, extra = '') => `<label>${label}<input id="${id}" value="${esc(v)}" ${extra}></label>`;
  const b = (k, label, v = '', cls = 'ghost') => `<button class="${cls}" data-p="${k}" data-v="${v}">${label}</button>`;
  return head + `<div class="box"><h2>${e.id ? 'Editar produto' : 'Novo produto'}</h2>${inp('pn', 'Nome', e.name, 'maxlength="80"')}${inp('pd', 'Descrição', e.description, 'maxlength="300"')}${inp('pp', 'Preço (R$)', e.id ? (e.price_cents / 100).toFixed(2).replace('.', ',') : '', 'inputmode="decimal"')}${inp('pc', 'Categoria', e.category, 'maxlength="40"')}<label>Foto${e.image_path ? ' (envie só para trocar)' : ''}<input id="pf" type="file" accept="image/*"></label><label><input id="pa" type="checkbox" ${e.id && !e.available ? '' : 'checked'}>Disponível</label><p class="err" id="pmsg" role="alert"></p>${b('save', 'Salvar produto', '', 'wide')}${e.id ? b('cancel', 'Cancelar', '', 'ghost wide') : ''}</div>` +
    d.list.map(p => row(p, `<div class="row">${b('edit', 'Editar', p.id)}${b('avail', p.available ? 'Pausar' : 'Ativar', p.id)}${b('del', C.del === p.id ? 'Confirmar exclusão' : 'Excluir', p.id)}</div>`)).join('');
}
function catalogoView(r) {
  if (!sb) return '<div class="empty">Catálogo indisponível no momento.</div>';
  if (C.r !== r) { Object.assign(C, { r, d: null, edit: '', del: '' }); loadCat(r); }
  return `<div id="cat">${catBody()}</div>`;
}
// Reduz a foto no celular antes de enviar.
async function shrink(file) {
  const bmp = await createImageBitmap(file), k = Math.min(1, 800 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = bmp.width * k; c.height = bmp.height * k;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.8));
}
async function catAct(k, v) {
  const d = C.d, p = d.list.find(x => x.id === v);
  const fail = m => { const e = document.getElementById('pmsg'); if (e) e.textContent = m; toast(m); };
  const check = r => { if (r.error || !r.data?.length) { fail('Não foi possível salvar. Verifique a permissão e a internet.'); return false; } return true; };
  const reload = async () => { C.edit = C.del = ''; await loadCat(C.r); };
  if (k === 'edit' || k === 'cancel') { C.edit = k === 'edit' ? v : ''; put('cat', catBody()); return scrollTo(0, 0); }
  if (k === 'del' && C.del !== v) { C.del = v; return put('cat', catBody()); }
  if (k === 'del') { if (!check(await sb.from('products').delete().eq('id', v).select('id'))) return; if (p.image_path) await sb.storage.from('produtos').remove([p.image_path]); toast('Produto excluído'); return reload(); }
  if (k === 'avail') { if (check(await sb.from('products').update({ available: !p.available }).eq('id', v).select('id'))) await reload(); return; }
  const val = id => document.getElementById(id).value.trim(), old = d.list.find(x => x.id === C.edit), file = document.getElementById('pf').files[0];
  const row = { name: val('pn'), description: val('pd'), price_cents: cents(val('pp')), category: val('pc') || 'Outros', available: document.getElementById('pa').checked };
  if (row.name.length < 2 || !row.price_cents) return fail('Informe o nome e um preço como 12,50.');
  if (file) {
    const path = `${d.s.id}/${crypto.randomUUID()}.jpg`;
    const up = await sb.storage.from('produtos').upload(path, await shrink(file), { contentType: 'image/jpeg' });
    if (up.error) return fail('Não foi possível enviar a foto.');
    row.image_path = path;
  }
  const r = old ? await sb.from('products').update(row).eq('id', old.id).select('id') : await sb.from('products').insert({ ...row, store_id: d.s.id }).select('id');
  if (!check(r)) { if (row.image_path) await sb.storage.from('produtos').remove([row.image_path]); return; }
  if (row.image_path && old?.image_path) await sb.storage.from('produtos').remove([old.image_path]);
  toast('Produto salvo'); await reload();
}
document.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b || b.disabled) return; b.disabled = true; catAct(b.dataset.p, b.dataset.v).catch(() => toast('Falha. Tente novamente.')).finally(() => b.disabled = false); });
addEventListener('hashchange', () => { C.r = ''; C.stores = null; });
