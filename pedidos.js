// Pedidos no Supabase. O banco calcula os preços e confere as permissões.
const K = { store: '', qty: {}, f: {}, d: null };
const unit = (p, q) => Math.min(...C.d.promos.filter(x => x.product_id === p.id && (x.quantity === null || x.quantity >= q)).map(x => x.promo_cents), Infinity);
const priceOf = (p, q) => { const v = unit(p, q); return v === Infinity ? p.price_cents : v; };
const ob = (k, label, v = '', extra = '', cls = 'ghost') => `<button class="${cls}" data-o="${k}" data-v="${v}" data-x="${extra}">${label}</button>`;
function qtyBtns(p) {
  if (!p.available) return '';
  const q = K.qty[p.id] || 0, now = priceOf(p, q || 1);
  return (now < p.price_cents ? `<br><b>Promoção: ${money(now)}</b>` : '') + `<div class="row">${q ? ob('dec', '−', p.id) + `<b>${q}</b>` + ob('inc', '+', p.id) : ob('inc', 'Adicionar', p.id)}</div>`;
}
const chosen = () => C.d.list.filter(p => p.available && K.qty[p.id]).map(p => ({ p, qty: K.qty[p.id] }));
function orderForm(d) {
  const items = chosen(), total = items.reduce((t, i) => t + priceOf(i.p, i.qty) * i.qty, 0);
  if (!items.length) return '';
  if (!A.user) return `<div class="box"><b>Total: ${money(total)}</b><a class="btn wide" href="#conta">Entre na conta para pedir</a></div>`;
  const fl = (k, label, type = 'text') => `<label>${label}<input type="${type}" data-f="${k}" value="${esc(K.f[k] ?? (k === 'name' ? A.name : ''))}" maxlength="200"></label>`;
  const mode = d.s.delivery ? K.f.mode || 'Retirada' : 'Retirada';
  return `<div class="box"><h2>Seu pedido</h2>${items.map(i => `${i.qty}x ${esc(i.p.name)}: ${money(priceOf(i.p, i.qty) * i.qty)}`).join('<br>')}<p><b>Total: ${money(total)}</b>${mode === 'Entrega' ? '<br><small>Taxa de entrega a combinar com a loja.</small>' : ''}</p><div class="row">${ob('mode', 'Retirada', 'Retirada', '', mode === 'Retirada' ? 'ghost on' : 'ghost')}${d.s.delivery ? ob('mode', 'Entrega', 'Entrega', '', mode === 'Entrega' ? 'ghost on' : 'ghost') : ''}</div>${fl('name', 'Seu nome')}${fl('phone', 'Telefone com DDD', 'tel')}${mode === 'Entrega' ? fl('address', 'Endereço') : ''}${fl('notes', 'Observações')}<p class="err" id="oerr" role="alert"></p>${ob('send', 'Enviar pedido', total, mode, 'wide')}</div>`;
}
const LABEL = { novo: 'Aguardando a loja', aceito: 'Aceito', preparo: 'Em preparo', pronto: 'Pronto', concluido: 'Concluído', recusado: 'Recusado' };
const STEP = { novo: [['aceito', 'Aceitar'], ['recusado', 'Recusar']], aceito: [['preparo', 'Iniciar preparo']], preparo: [['pronto', 'Marcar como pronto']], pronto: [['concluido', 'Concluir']] };
async function loadOrders(r) {
  const user = (await sb.auth.getSession()).data.session?.user;
  if (!user) { K.d = { out: true }; return put('ord', ordersBody(r)); }
  let q = sb.from('orders').select('*, order_items(name,qty,price_cents), stores(name)').order('created_at', { ascending: false }).limit(50), allowed = true, stores = [];
  if (r === 'meus') q = q.eq('user_id', user.id);
  else {
    const [a, m, s] = await Promise.all([sb.from('platform_admins').select('user_id').eq('user_id', user.id), sb.from('store_members').select('store_id').eq('user_id', user.id), sb.from('stores').select('id,name,delivery')]);
    const admin = !!a.data?.length, mine = (m.data || []).map(x => x.store_id);
    allowed = admin || !!mine.length; stores = (s.data || []).filter(x => admin || mine.includes(x.id));
    if (!admin) q = q.in('store_id', mine);
  }
  const o = allowed ? await q : { data: [] };
  K.d = { r, list: o.data || [], err: o.error, allowed, stores };
  put('ord', ordersBody(r));
}
function ordersBody(r) {
  const d = K.d;
  if (!d) return '<div class="empty">Carregando…</div>';
  if (d.out) return '<div class="empty"><a href="#conta">Entre na sua conta</a></div>';
  if (d.err) return '<div class="empty">Não foi possível carregar os pedidos.</div>';
  if (!d.allowed) return '<div class="empty">Você não tem acesso a esta área.</div>';
  const shop = r === 'recebidos';
  return ob('refresh', 'Atualizar', r) + d.stores.map(s => `<div class="box row"><small>${esc(s.name)}: ${s.delivery ? 'faz entrega' : 'só retirada'}</small>${ob('delivery', s.delivery ? 'Desligar entrega' : 'Ligar entrega', s.id, s.delivery ? '' : '1')}</div>`).join('') +
    (d.list.map(o => `<div class="box"><div class="row"><b>${esc(o.stores?.name || 'Loja')}</b><span class="tag">${LABEL[o.status]}</span></div><small>${new Date(o.created_at).toLocaleString('pt-BR')}</small><p>${o.order_items.map(i => `${i.qty}x ${esc(i.name)}: ${money(i.price_cents * i.qty)}`).join('<br>')}</p><b>${money(o.total_cents)}</b><br><small>${o.mode} ${esc(o.address)}${shop ? `<br>${esc(o.customer_name)}, ${esc(o.phone)}` : ''}${o.notes ? '<br>Obs.: ' + esc(o.notes) : ''}</small>${shop ? `<div class="row">${(STEP[o.status] || []).map(([st, label]) => ob('status', label, o.id, st)).join('')}</div>` : ''}</div>`).join('') || '<div class="empty">Nenhum pedido ainda.</div>');
}
function ordersView(r) {
  if (!sb) return '<div class="empty">Indisponível no momento.</div>';
  if (K.d?.r !== r) { K.d = null; loadOrders(r); }
  return `<h1>${r === 'meus' ? 'Meus pedidos' : 'Pedidos recebidos'}</h1><div id="ord">${ordersBody(r)}</div>`;
}
async function orderAct(k, v, x) {
  if (k === 'inc' || k === 'dec') {
    if (K.store !== C.d.s.id) Object.assign(K, { store: C.d.s.id, qty: {} });
    K.qty[v] = Math.max(0, Math.min(99, (K.qty[v] || 0) + (k === 'inc' ? 1 : -1))); return put('cat', catBody());
  }
  if (k === 'mode') { K.f.mode = v; return put('cat', catBody()); }
  if (k === 'refresh') return loadOrders(v);
  if (k === 'send') {
    const f = K.f, name = (f.name ?? A.name).trim(), phone = (f.phone || '').replace(/\D/g, '');
    if (name.length < 2 || !/^\d{10,11}$/.test(phone) || (x === 'Entrega' && (f.address || '').trim().length < 5)) return put('oerr', 'Informe nome, telefone com DDD e, na entrega, o endereço.');
    const r = await sb.rpc('create_order', { p_store: C.d.s.id, p_items: chosen().map(i => ({ id: i.p.id, qty: i.qty })), p_mode: x, p_name: name, p_phone: phone, p_address: f.address || '', p_notes: f.notes || '', p_total: Number(v) });
    if (r.error) return put('oerr', 'Não foi possível: ' + esc(r.error.message));
    K.qty = {}; K.d = null; toast('Pedido enviado'); location.hash = 'meus'; return;
  }
  const r = k === 'status' ? await sb.rpc('order_status', { p_id: v, p_status: x }) : await sb.rpc('set_delivery', { p_store: v, p_on: x === '1' });
  if (r.error) toast('Não foi possível: ' + r.error.message);
  await loadOrders('recebidos');
}
document.addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (!b || b.disabled) return; b.disabled = true; orderAct(b.dataset.o, b.dataset.v, b.dataset.x).catch(() => toast('Falha de conexão.')).finally(() => b.disabled = false); });
document.addEventListener('input', e => { const k = e.target.dataset.f; if (k) K.f[k] = e.target.value; });
addEventListener('hashchange', () => K.d = null);
