// Promoções. Regras e datas são conferidas no banco.
const M = { live: null, stars: null, d: null, edit: '' };
const when = t => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const promoCard = x => `<a class="store" href="#cat-${x.store_id}">${pic(photo(x), 'logo-s')}<div><h3>${esc(x.title)}</h3><small>${esc(x.product)}, ${esc(x.store)}</small><br><s>${money(x.original_cents)}</s> <b>${money(x.promo_cents)}</b><br><small>Até ${when(x.ends_at)}${x.quantity ? `, quantidade: ${x.quantity}` : ''}</small></div></a>`;
function liveHtml(all) {
  const l = (M.live || []).filter(x => new Date(x.ends_at) > new Date()), shown = all ? l : l.filter((x, i) => x.featured || i < 3);
  const banners = [...new Set(l.map(x => x.campaign).filter(Boolean))].map(c => `<a class="box alert" style="display:block" href="#promocoes">📣 ${esc(c)}</a>`).join('');
  const stars = all || !M.stars ? '' : M.stars.map(s => `<a class="store" href="#cat-${s.to}">${pic(s, 'logo-s')}<div><h3>${esc(s.name)}</h3><small>${esc(s.sub)}</small></div></a>`).join('');
  return banners + (shown.length ? `<h2>Promoções</h2><div class="grid">${shown.map(promoCard).join('')}</div>${all ? '' : '<p><a href="#promocoes">Ver todas as promoções</a></p>'}` : all ? '<div class="empty">Nenhuma promoção ativa agora.</div>' : '') + (stars ? `<h2>Destaques do bairro</h2><div class="grid">${stars}</div>` : '');
}
async function loadLive() {
  const [l, s, p] = await Promise.all([sb.rpc('live_promos'), sb.from('stores').select('id,name,hood').eq('featured', true).eq('active', true), sb.from('products').select('store_id,name,price_cents,image_path,stores(name,active)').eq('featured', true).eq('available', true)]);
  M.live = l.data || [];
  M.stars = [...(s.data || []).map(x => ({ to: x.id, name: x.name, sub: x.hood, icon: '🏪' })), ...(p.data || []).filter(x => x.stores?.active).map(x => ({ ...photo(x), to: x.store_id, name: x.name, sub: `${x.stores.name}, ${money(x.price_cents)}` }))];
  put('live', liveHtml(route() === 'promocoes'));
}
function promoHome(all) {
  if (!sb) return all ? '<div class="empty">Promoções indisponíveis no momento.</div>' : '';
  if (!M.live) { M.live = []; loadLive(); }
  return `${all ? '<h1>Promoções</h1>' : ''}<div id="live">${liveHtml(all)}</div>`;
}
async function loadPanel() {
  const user = (await sb.auth.getSession()).data.session?.user;
  if (!user) { M.d = { out: true }; return put('pm', panel()); }
  const [a, m, s, p, x, c] = await Promise.all([sb.from('platform_admins').select('user_id').eq('user_id', user.id), sb.from('store_members').select('store_id').eq('user_id', user.id), sb.from('stores').select('id,name,featured'), sb.from('products').select('id,name,price_cents,store_id,featured'), sb.from('promotions').select('*').order('starts_at', { ascending: false }), sb.from('campaigns').select('*')]);
  const admin = !!a.data?.length, mine = (m.data || []).map(i => i.store_id), can = id => admin || mine.includes(id);
  M.d = { admin, mine, stores: (s.data || []).filter(i => can(i.id)), prods: (p.data || []).filter(i => can(i.store_id)), list: x.data || [], camps: c.data || [], err: x.error };
  put('pm', panel());
}
const pb = (k, label, v = '', ver = '') => `<button class="ghost" data-m="${k}" data-v="${v}" data-n="${ver}">${label}</button>`;
const local = t => t ? new Date(new Date(t) - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
const fin = (id, label, v = '', type = 'text') => `<label>${label}<input id="${id}" type="${type}" value="${esc(v)}" maxlength="60"></label>`;
function panel() {
  const d = M.d;
  if (!d) return '<div class="empty">Carregando…</div>';
  if (d.out) return '<div class="empty"><a href="#conta">Entre na sua conta</a></div>';
  if (d.err) return '<div class="empty">Não foi possível carregar. Rode o etapa3.sql e confira a internet.</div>';
  if (!d.admin && !d.mine.length) return '<div class="empty">Vincule uma loja para solicitar promoções.</div>';
  const e = d.list.find(x => x.id === M.edit) || {}, store = id => d.stores.find(s => s.id === id)?.name || '';
  const status = x => x.refused ? 'Recusada' : new Date(x.ends_at) <= new Date() ? 'Encerrada' : d.prods.find(p => p.id === x.product_id)?.price_cents !== x.original_cents ? 'Preço mudou: edite' : !x.merchant_ok ? 'Aguardando lojista' : !x.published ? 'Aguardando publicação' : !x.available || x.quantity === 0 ? 'Pausada ou esgotada' : new Date(x.starts_at) > new Date() ? 'Agendada' : 'Ativa';
  const form = `<div class="box"><h2>${e.id ? 'Editar promoção' : d.admin ? 'Nova promoção' : 'Solicitar promoção'}</h2><label>Produto<select id="mp">${d.prods.map(p => `<option value="${p.id}" ${p.id === e.product_id ? 'selected' : ''}>${esc(p.name)}, ${money(p.price_cents)} (${esc(store(p.store_id))})</option>`).join('')}</select></label>${fin('mt', 'Título', e.title)}${fin('mv', 'Preço promocional (R$)', e.id ? (e.promo_cents / 100).toFixed(2).replace('.', ',') : '')}${fin('ms', 'Início', local(e.starts_at), 'datetime-local')}${fin('me', 'Encerramento', local(e.ends_at), 'datetime-local')}${fin('mq', 'Quantidade promocional (opcional)', e.quantity ?? '', 'number')}<p class="err" id="merr" role="alert"></p><button class="wide" data-m="save">Salvar</button>${e.id ? pb('cancel', 'Cancelar') : ''}</div>`;
  const list = d.list.map(x => { const mine = d.mine.includes(x.store_id), v = x.version; return `<div class="box"><div class="row"><b>${esc(x.title)}</b><span class="tag">${status(x)}</span></div><small>${esc(d.prods.find(p => p.id === x.product_id)?.name)}, ${esc(store(x.store_id))}<br><s>${money(x.original_cents)}</s> ${money(x.promo_cents)}<br>${when(x.starts_at)} até ${when(x.ends_at)}<br>Quantidade: ${x.quantity ?? 'não informada'}</small><div class="row">${mine && !x.merchant_ok && !x.refused ? pb('approve', 'Aprovar condições', x.id, v) : ''}${pb('edit', 'Editar', x.id)}${x.refused ? '' : pb('refuse', 'Recusar', x.id, v)}${mine ? pb(x.available ? 'pause' : 'resume', x.available ? 'Pausar' : 'Retomar', x.id, v) : ''}${d.admin ? pb(x.published ? 'unpublish' : 'publish', x.published ? 'Tirar do ar' : 'Publicar', x.id, v) + pb('star', x.featured ? 'Tirar destaque' : 'Destacar', x.id) : ''}</div>${d.admin ? `<label>Campanha<select data-camp="${x.id}"><option value="">Nenhuma</option>${d.camps.map(c => `<option value="${c.id}" ${c.id === x.campaign_id ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}</select></label>` : ''}</div>`; }).join('');
  const admin = d.admin ? `<h2>Campanhas</h2><div class="box">${fin('ct', 'Nome (sem preços)')}${fin('cs', 'Início', '', 'datetime-local')}${fin('ce', 'Encerramento', '', 'datetime-local')}${pb('camp', 'Criar campanha')}</div>${d.camps.map(c => `<div class="box row"><b>${esc(c.title)}</b>${pb('cpub', c.published ? 'Tirar do ar' : 'Publicar', c.id)}</div>`).join('')}<h2>Destaques</h2>${[...d.stores.map(s => ['store', s]), ...d.prods.map(p => ['product', p])].map(([k, i]) => `<div class="box row"><span>${k === 'store' ? 'Loja' : 'Produto'}: ${esc(i.name)}</span>${pb('h-' + k, i.featured ? 'Tirar destaque' : 'Destacar', i.id)}</div>`).join('')}` : '';
  return (d.prods.length ? form : '<div class="box">Cadastre um produto antes.</div>') + list + admin;
}
function promoPanel() {
  if (!sb) return '<div class="empty">Indisponível no momento.</div>';
  if (!M.d) loadPanel();
  return `<h1>Gerenciar promoções</h1><div id="pm">${panel()}</div>`;
}
async function promoAct(k, v, ver) {
  const d = M.d, val = id => document.getElementById(id).value.trim(), iso = id => val(id) ? new Date(val(id)).toISOString() : null;
  const fail = m => { put('merr', esc(m)); toast(m); };
  if (k === 'edit' || k === 'cancel') { M.edit = k === 'edit' ? v : ''; put('pm', panel()); return scrollTo(0, 0); }
  let r;
  if (k === 'save') {
    const price = cents(val('mv'));
    if (val('mt').length < 3 || !price || !iso('ms') || !iso('me')) return fail('Preencha título, preço, início e encerramento.');
    r = await sb.rpc('save_promo', { p_id: M.edit || null, p_product: val('mp'), p_title: val('mt'), p_promo: price, p_start: iso('ms'), p_end: iso('me'), p_qty: val('mq') ? Number(val('mq')) : null });
  } else if (k === 'camp') r = await sb.from('campaigns').insert({ title: val('ct'), starts_at: iso('cs'), ends_at: iso('ce') });
  else if (k === 'cpub') r = await sb.from('campaigns').update({ published: !d.camps.find(c => c.id === v).published }).eq('id', v);
  else if (k === 'campaign') r = await sb.rpc('admin_show', { p_kind: 'campaign', p_id: v, p_on: true, p_campaign: ver || null });
  else if (k === 'star' || k.startsWith('h-')) { const kind = k === 'star' ? 'promo' : k.slice(2), i = (kind === 'promo' ? d.list : kind === 'store' ? d.stores : d.prods).find(x => x.id === v); r = await sb.rpc('admin_show', { p_kind: kind, p_id: v, p_on: !i.featured }); }
  else r = await sb.rpc('promo_action', { p_id: v, p_action: k, p_version: Number(ver) });
  if (r.error) return fail('Não foi possível: ' + r.error.message);
  M.edit = ''; toast('Salvo'); await loadPanel();
}
document.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b || b.disabled) return; b.disabled = true; promoAct(b.dataset.m, b.dataset.v, b.dataset.n).catch(() => toast('Falha. Tente novamente.')).finally(() => b.disabled = false); });
document.addEventListener('change', e => { const c = e.target.dataset.camp; if (c) promoAct('campaign', c, e.target.value); });
addEventListener('hashchange', () => Object.assign(M, { live: null, stars: null, d: null, edit: '' }));
