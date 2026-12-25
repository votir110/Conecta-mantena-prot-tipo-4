const $ = s => document.querySelector(s);
const icon = d => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="${d}"/></svg>`;
const route = () => location.hash.slice(1) || 'inicio';
let timer;
function toast(m) { const t = $('#toast'); t.textContent = m; t.className = 'show'; clearTimeout(timer); timer = setTimeout(() => t.className = '', 2200); }
function render() {
  const r = route(), n = Object.values(db.cart.items).reduce((a, b) => a + b, 0);
  $('header').innerHTML = `<div class="wrap"><div class="row"><a class="logo" href="#inicio"><b>📍</b> Conecta Mantena</a><span class="tag">Modo demonstração</span></div>${r === 'inicio' ? `<label for="hood-f">Seu bairro</label><select id="hood-f">${['', ...HOODS].map(h => `<option value="${h}" ${h === ui.hood ? 'selected' : ''}>${h || 'Todos os bairros'}</option>`).join('')}</select><input id="q" type="search" aria-label="Buscar lojas e produtos" placeholder="🔍 Buscar loja ou produto" value="${esc(ui.q)}">` : ''}</div>`;
  const left = [...document.querySelectorAll('.rail,.cats,.chips')].map(e => e.scrollLeft);
  $('#app').innerHTML = r === 'meus' || r === 'recebidos' ? ordersView(r) : r === 'promocoes' ? promoHome(true) : r === 'promos' ? promoPanel() : r.startsWith('cat-') || r.startsWith('gerir-') ? catalogoView(r) : r === 'conta' ? conta() : r === 'lojista' ? lojista() : r === 'carrinho' ? cart() : r === 'painel' && ADMIN_ON ? admin() : r.startsWith('loja-') ? shop(r.slice(5)) : home().replace('<div id="results">', () => promoHome() + vitrine() + '<div id="results">');
  document.querySelectorAll('.rail,.cats,.chips').forEach((e, i) => e.scrollLeft = left[i] || 0);
  $('#sheet').innerHTML = ui.pending ? '<div class="sheet" role="alertdialog"><div class="box"><h2>Você já tem um carrinho</h2><p>Cada pedido é de uma loja só. Finalize ou esvazie o carrinho atual para comprar em outra.</p><a class="btn wide" href="#carrinho">Ver carrinho atual</a><button class="ghost wide" data-a="swap">Esvaziar e adicionar</button><button class="ghost wide" data-a="keep">Cancelar</button></div></div>' : '';
  $('nav').innerHTML = [['inicio', 'Início', 'M3 11l9-8 9 8v10H3Z'], ['carrinho', `Carrinho (${n})`, 'M5 8h14l-1 13H6ZM9 8V6a3 3 0 0 1 6 0v2'], ['painel', 'Painel', 'M4 4h16v16H4ZM4 10h16M10 10v10'], ['conta', 'Conta', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c1-5 15-5 16 0']].filter(x => ADMIN_ON || x[0] !== 'painel')
    .map(([h, l, d]) => `<a href="#${h}" ${r === h ? 'aria-current="page"' : ''}>${icon(d)}${l}</a>`).join('');
}
function add(id) {
  const p = getProduct(id), c = db.cart;
  if (c.store_id && c.store_id !== p.store_id && cartLines().length) { ui.pending = id; return; }
  c.store_id = p.store_id; c.items[id] = Math.min((c.items[id] || 0) + 1, 99); toast(p.name + ' no carrinho');
}
function checkout() {
  const c = db.cart, s = getStore(c.store_id), lines = cartLines();
  const fail = m => { $('#err').textContent = m; };
  if (!s.demo && !s.whatsapp) return fail('Esta loja ainda não recebe pedidos pelo app.');
  if (!s.demo && !navigator.onLine) return fail('Sem internet. Conecte-se para confirmar preços e enviar.');
  if (!c.mode) return fail('Esta loja não está recebendo pedidos.');
  if (lines.some(l => !l.p.active)) return fail('Remova os itens indisponíveis.');
  if (c.name.trim().length < 2) return fail('Informe seu nome.');
  if (!/^\d{10,11}$/.test(c.phone.replace(/\D/g, ''))) return fail('Informe o telefone com DDD.');
  if (c.mode === 'Entrega' && c.address.trim().length < 5) return fail('Informe o endereço de entrega.');
  const total = subtotal() + (c.mode === 'Entrega' ? s.fee : 0), address = c.mode === 'Entrega' ? c.address : '';
  const items = lines.map(l => ({ product_id: l.p.id, name: l.p.name, price: l.p.price, qty: l.qty }));
  db.orders.unshift({ id: 'o' + Date.now(), store_id: s.id, customer: c.name, phone: c.phone, mode: c.mode, address, notes: c.notes, total, items, status: 'Novo', created_at: new Date().toISOString() });
  const msg = [s.demo ? '*PEDIDO DE EXEMPLO (não é real)*' : '*Novo pedido pelo Conecta Mantena*', s.name, '', '*Itens*', ...items.map(i => `${i.qty}x ${i.name}: ${money(i.price * i.qty)}`), '', `Subtotal: ${money(total - (c.mode === 'Entrega' ? s.fee : 0))}`, c.mode === 'Entrega' && `Entrega: ${money(s.fee)}`, `*Total: ${money(total)}*`, '', `${c.mode}${address ? ': ' + address : ''}`, `Cliente: ${c.name}, ${c.phone}`, c.notes && 'Obs.: ' + c.notes].filter(x => x === '' || x).join('\n');
  ui.sent = { msg, url: s.demo ? '' : `https://wa.me/${s.whatsapp}?text=${encodeURIComponent(msg)}` };
  Object.assign(c, { store_id: null, items: {}, notes: '' });
  save(); render(); scrollTo(0, 0);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const { a, v } = b.dataset, c = db.cart;
  if (['tab', 'toggle', 'newp', 'saveshop'].includes(a) && !ADMIN_ON) return;
  if (a === 'checkout') return checkout();
  if (a === 'hood' || a === 'cat' || a === 'pcat') ui[a] = v;
  if (a === 'clear') ui.q = ui.hood = ui.cat = '';
  if (a === 'add') add(v);
  if (a === 'swap') { c.items = {}; c.store_id = null; add(ui.pending); ui.pending = null; }
  if (a === 'empty') { c.items = {}; c.store_id = null; }
  if (a === 'next') { const o = db.orders.find(x => x.id === v); if (o && getStore(o.store_id)?.demo && NEXT[o.status]) o.status = NEXT[o.status][1]; }
  if (a === 'keep') ui.pending = null;
  if (a === 'inc') c.items[v] = Math.min(c.items[v] + 1, 99);
  if (a === 'dec' && --c.items[v] < 1) delete c.items[v];
  if (a === 'mode') c.mode = v;
  if (a === 'tab') ui.tab = v;
  if (a === 'toggle') getProduct(v).active = !getProduct(v).active;
  if (a === 'newp') {
    const name = $('#np').value.trim(), price = cents($('#npr').value);
    if (!name || ($('#npr').value.trim() && !price)) return toast('Informe o nome. Preço como 12,50 ou em branco');
    db.products.push({ id: 'p' + Date.now(), store_id: ui.admin, cat: $('#npc').value.trim(), desc: $('#npd').value.trim(), name, price, active: true }); toast('Produto cadastrado');
  }
  if (a === 'saveshop') {
    const s = getStore(ui.admin), f = {};
    ['name', 'description', 'address', 'hood', 'phone', 'whatsapp', 'open', 'close'].forEach(k => f[k] = $('#' + k).value.trim());
    f.whatsapp = f.whatsapp.replace(/\D/g, ''); f.fee = cents($('#fee').value);
    f.delivery = $('#delivery').checked; f.pickup = $('#pickup').checked;
    if (!f.name || !f.address || f.fee === null) return toast('Preencha nome, endereço e taxa');
    if (f.whatsapp && !/^55\d{10,11}$/.test(f.whatsapp)) return toast('WhatsApp: use 55 + DDD + número');
    Object.assign(s, f); toast('Loja salva');
  }
  save(); render();
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { ui.q = t.value; $('#results').innerHTML = results(); }
  if (t.dataset.c) { db.cart[t.dataset.c] = t.value; save(); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'hood-f') { ui.hood = t.value; render(); }
  if (t.id === 'adm') { ui.admin = t.value; render(); }
  if (t.dataset.status) { db.orders.find(o => o.id === t.dataset.status).status = t.value; save(); toast('Status atualizado'); }
  if (t.dataset.price) { const v = cents(t.value); if (v || !t.value.trim()) { getProduct(t.dataset.price).price = v; save(); toast('Preço salvo'); } else toast('Preço inválido'); }
});
addEventListener('hashchange', () => { ui.pending = null; ui.pcat = ''; if (route() !== 'carrinho') ui.sent = null; render(); scrollTo(0, 0); });
render();
// Atualiza quando outra aba do mesmo navegador salva um pedido.
addEventListener('storage', e => { if (e.key !== KEY || !e.newValue) return; db = JSON.parse(e.newValue); if (route() === 'lojista') { render(); navigator.vibrate?.(200); } });
