const ui = { pcat: '', q: '', hood: '', cat: '', pending: null, sent: null, admin: 's1', tab: 'pedidos' };
const chips = (act, list, cur) => `<div class="chips">${['', ...list].map(v => `<button class="ghost ${v === cur ? 'on' : ''}" aria-pressed="${v === cur}" data-a="${act}" data-v="${v}">${v || 'Todos'}</button>`).join('')}</div>`;
const openTag = s => isOpen(s) === null ? '<span class="mute">Horário a confirmar</span>' : isOpen(s) ? '<b>Aberto</b>' : '<span class="mute">Fechado agora</span>';
const place = s => s.demo ? 'Loja de exemplo' : s.hood || 'Bairro a confirmar';
const pic = (x, cls) => `<div class="${cls}" style="--c:${x.color || '#ffe2a8'}">${x.image ? `<img src="${esc(x.image)}" alt="" loading="lazy">` : x.icon || '🍽️'}</div>`;
const stepper = id => `<div class="row"><button class="ghost" aria-label="Diminuir" data-a="dec" data-v="${id}">−</button><b>${db.cart.items[id]}</b><button class="ghost" aria-label="Aumentar" data-a="inc" data-v="${id}">+</button></div>`;
const item = p => `<div class="box item">${pic(p, 'thumb')}<div><b>${esc(p.name)}</b><br><small>${esc(p.desc)}</small><div class="row"><b>${money(p.price)}</b>${!p.active || p.price == null ? '<small>Indisponível</small>' : db.cart.items[p.id] ? stepper(p.id) : `<button data-a="add" data-v="${p.id}">Adicionar</button>`}</div></div></div>`;
function catalog(id) {
  const all = db.products.filter(p => p.store_id === id), cats = [...new Set(all.map(p => p.cat || 'Produtos'))];
  if (!all.length) return '<div class="empty">Catálogo em atualização. Preços a confirmar.</div>';
  return (cats.length > 1 ? chips('pcat', cats.map(esc), ui.pcat) : '') + cats.filter(c => !ui.pcat || esc(c) === ui.pcat).map(c => `<h2>${esc(c)}</h2><div class="grid">${all.filter(p => (p.cat || 'Produtos') === c).map(item).join('')}</div>`).join('');
}
const cartBar = () => cartLines().length ? `<a class="btn bar" href="#carrinho"><span>Ver carrinho</span><span>${money(subtotal())}</span></a>` : '';
const demoTag = '<span class="tag">Demonstração</span>';
const card = (s, found) => `<a class="store" href="#loja-${s.id}">${pic(s, 'logo-s')}<div><h3>${esc(s.name)}</h3><small>${esc(s.type)}, ${place(s)}</small><br>${s.demo ? demoTag + ` <small>Entrega ${money(s.fee)}</small>` : openTag(s)}${found ? `<br><small>Tem ${esc(found)}</small>` : ''}</div></a>`;
const banner = s => `<div class="art" style="--c:${s.color}">${db.products.filter(p => p.store_id === s.id).slice(0, 3).map(p => `<span>${p.icon || s.icon}</span>`).join('') || `<span>${s.icon}</span>`}</div>`;
const big = s => `<a class="feat" href="#loja-${s.id}">${banner(s)}<div><h3>${esc(s.name)}</h3><small>${esc(s.description)}</small><br>${demoTag}</div></a>`;
function results() {
  const norm = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), q = norm(ui.q.trim());
  const match = p => p.active && norm(p.name).includes(q);
  const list = db.stores.filter(s => (!ui.hood || s.hood === ui.hood) && (!ui.cat || s.category === ui.cat)).map(s => {
    const hit = q && db.products.find(p => p.store_id === s.id && match(p));
    return { s, hit, ok: !q || norm(s.name + ' ' + s.type).includes(q) || !!hit };
  }).filter(x => x.ok);
  if (!list.length) return `<div class="empty">Nada encontrado${ui.cat ? ' nesta categoria ainda' : ''}.<p><button data-a="clear">Ver todas as lojas</button></p></div>`;
  const demo = list.filter(x => x.s.demo), real = list.filter(x => !x.s.demo);
  const stores = (t, l) => l.length ? `<h2>${t}</h2><div class="grid">${l.map(x => card(x.s, x.hit && x.hit.name)).join('')}</div>` : '';
  const ids = demo.map(x => x.s.id), browsing = !q && !ui.cat;
  const prods = db.products.filter(p => q ? match(p) && list.some(x => x.s.id === p.store_id) : browsing && p.active && ids.includes(p.store_id) && /-[02]$/.test(p.id)).slice(0, 12);
  const feat = browsing ? demo.filter(x => x.s.featured) : [];
  return (feat.length ? `<h2>Destaques</h2><div class="rail">${feat.map(x => big(x.s)).join('')}</div>` : '') +
    (prods.length ? `<h2>${q ? 'Produtos encontrados' : 'Produtos populares'}</h2><small>Itens e preços demonstrativos</small><div class="rail">${prods.map(p => `<div class="pop">${pic(p, 'thumb')}<b>${esc(p.name)}</b><small>${esc(getStore(p.store_id).name)}</small><b>${money(p.price)}</b><button data-a="add" data-v="${p.id}">Adicionar</button></div>`).join('')}</div>` : '') +
    stores('Lojas disponíveis', demo) + stores('Comércios reais, a confirmar', real) + (real.length ? '<small>Identificados em fontes públicas. Informações e participação ainda precisam ser confirmadas.</small>' : '');
}
const home = () => `<div class="cats">${Object.entries(CAT_ICONS).map(([c, i]) => `<button data-a="cat" data-v="${ui.cat === c ? '' : c}" aria-pressed="${ui.cat === c}"><span>${i}</span>${c}</button>`).join('')}</div><div id="results">${results()}</div>
<h2>Como pedir</h2><ol class="box"><li>Escolha uma loja.</li><li>Toque em Adicionar nos produtos.</li><li>Abra o carrinho e finalize.</li></ol><p><a href="#lojista">É comerciante? Veja a tela da loja</a></p>${cartBar()}`;
function shop(id) {
  const s = getStore(id);
  if (!s) return '<div class="empty">Loja não encontrada. <a href="#inicio">Voltar ao início</a></div>';
  const phone = s.whatsapp ? `<a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/${s.whatsapp}">WhatsApp</a>` : s.phone ? `<a class="btn ghost" href="tel:+55${s.phone.replace(/\D/g, '')}">Ligar ${esc(s.phone)}</a>` : '';
  return `<p><a href="#inicio">‹ Voltar às lojas</a></p>${banner(s)}<div class="info">${pic(s, 'logo-s')}<h1>${esc(s.name)}</h1><p>${esc(s.description)}</p>
<small>${esc(s.type)}, ${place(s)}<br>${s.demo ? place({ hood: s.hood }) + ' (bairro demonstrativo)<br>' : ''}${esc(s.address)}<br>${s.open ? `${s.open} às ${s.close}${s.demo ? ' (horário de exemplo)' : ''}` : 'Horário a confirmar'}${s.note ? '<br>' + esc(s.note) : ''}</small>
<p>${s.demo ? demoTag + ' <small>Entrega ou retirada. Nenhum pedido é enviado.</small>' : phone}</p></div>${catalog(id)}${cartBar()}`;
}
function cart() {
  if (ui.sent) return ui.sent.url ? `<h1>Falta só enviar</h1><p>O pedido só chega à loja depois do envio.</p><a class="btn wide" target="_blank" rel="noopener" href="${ui.sent.url}">Abrir WhatsApp</a>` : `<div class="empty"><h1>✅ Pedido simulado</h1><p>Nada foi enviado nem será cobrado. É assim que o resumo chegaria à loja:</p></div><pre class="box">${esc(ui.sent.msg)}</pre><a class="btn wide" href="#lojista">🔔 Ver o pedido chegando na loja</a><a class="btn ghost wide" href="#inicio">Testar outra loja</a>`;
  const c = db.cart, s = getStore(c.store_id), lines = cartLines();
  if (!s || !lines.length) return '<div class="empty">Seu carrinho está vazio.<p><a class="btn" href="#inicio">Ver lojas</a></p></div>';
  const modes = [s.delivery && 'Entrega', s.pickup && 'Retirada'].filter(Boolean);
  if (!modes.includes(c.mode)) c.mode = modes[0] || '';
  const fee = c.mode === 'Entrega' ? s.fee : 0;
  const field = (k, label, type = 'text') => `<label>${label}<input type="${type}" data-c="${k}" value="${esc(c[k])}" maxlength="120"></label>`;
  return `<h1>Seu carrinho</h1><p>${esc(s.name)} ${s.demo ? demoTag : ''}<br><a href="#loja-${s.id}">Adicionar mais itens</a></p>${lines.map(({ p, qty }) => `<div class="box row"><div><b>${esc(p.name)}</b><br>${money(p.price * qty)}${p.active ? '' : ' <span class="err">Indisponível</span>'}</div><div class="row"><button class="ghost" aria-label="Diminuir" data-a="dec" data-v="${p.id}">−</button><b>${qty}</b><button class="ghost" aria-label="Aumentar" data-a="inc" data-v="${p.id}">+</button></div></div>`).join('')}
<h2>Como quer receber?</h2><div class="row">${modes.map(m => `<button class="ghost ${m === c.mode ? 'on' : ''}" style="flex:1" aria-pressed="${m === c.mode}" data-a="mode" data-v="${m}">${m}</button>`).join('')}</div><h2>Seus dados</h2>${s.demo ? '<small>Demonstração: pode usar dados inventados.</small>' : ''}
${field('name', 'Seu nome')}${field('phone', 'Telefone com DDD', 'tel')}${c.mode === 'Entrega' ? field('address', 'Rua, número e referência em ' + s.hood) : ''}
<label>Observações<textarea data-c="notes" maxlength="300">${esc(c.notes)}</textarea></label>
<div class="box" style="margin-top:14px">Subtotal: ${money(subtotal())}<br>Taxa de entrega: ${money(fee)}<h2 style="margin:6px 0">Total: ${money(subtotal() + fee)}</h2></div>
<p class="err" id="err" role="alert"></p><button data-a="checkout" style="width:100%">${s.demo ? 'Simular pedido' : 'Finalizar pelo WhatsApp'}</button><p><button class="ghost" data-a="empty" style="width:100%">Esvaziar carrinho</button></p>`;
}
// Tela da loja: só pedidos de demonstração, guardados neste aparelho.
const NEXT = { 'Novo': ['Aceitar pedido', 'Em preparo'], 'Em preparo': ['Marcar como pronto', 'Pronto'], 'Pronto': ['Concluir', 'Concluído'] };
function lojista() {
  const list = db.orders.filter(o => getStore(o.store_id)?.demo), news = list.filter(o => o.status === 'Novo').length;
  return `<h1>Tela da loja</h1><p>${demoTag} <small>É o que o comerciante veria.</small></p>${news ? `<div class="box alert" role="alert">🔔 ${news > 1 ? news + ' pedidos novos' : 'Novo pedido!'}</div>` : ''}` +
    (list.map(o => `<div class="box"><div class="row"><b>${esc(getStore(o.store_id).name)}</b><span class="tag">${o.status}</span></div><p>${o.items.map(i => `${i.qty}x ${esc(i.name)}`).join('<br>')}</p><b>Total: ${money(o.total)}</b><br><small>${esc(o.customer)}, ${esc(o.phone)}<br>${o.mode} ${esc(o.address)}${o.notes ? '<br>Obs.: ' + esc(o.notes) : ''}</small>${NEXT[o.status] ? `<button class="wide" data-a="next" data-v="${o.id}">${NEXT[o.status][0]}</button>` : ''}</div>`).join('') || '<div class="empty">Nenhum pedido ainda. Faça um pedido em uma loja de demonstração.</div>') + '<a class="btn ghost wide" href="#inicio">Voltar ao app do cliente</a>';
}
