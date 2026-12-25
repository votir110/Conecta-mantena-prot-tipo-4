// Contas e vínculo de lojas. Toda permissão é conferida no banco (RLS e funções).
const sb = CONFIG.SUPABASE_URL && window.supabase ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY) : null;
const A = { user: null, name: '', admin: false, mine: [], stores: [], invites: [], msg: '', code: '', signup: false };
const redraw = () => { if (typeof route === 'function' && route() === 'conta') render(); };
const say = m => { A.msg = m; const e = document.getElementById('cmsg'); if (e) e.textContent = m; };
async function load(user) {
  Object.assign(A, { user, name: '', admin: false, mine: [], stores: [], invites: [], members: [], code: '' });
  if (user) {
    const [p, a, m] = await Promise.all([
      sb.from('profiles').select('name').eq('id', user.id).maybeSingle(),
      sb.from('platform_admins').select('user_id').eq('user_id', user.id),
      sb.from('store_members').select('stores(id,name,hood,description,active)').eq('user_id', user.id)]);
    if (p.error || a.error || m.error) A.msg = 'Não foi possível carregar a conta. Verifique a internet e o SQL.';
    A.name = p.data?.name || ''; A.admin = !!a.data?.length; A.mine = (m.data || []).map(x => x.stores);
    if (A.admin) {
      const [s, i, mb] = await Promise.all([sb.from('stores').select('id,name,hood,active').order('name'), sb.from('invite_codes').select('id,store_id,expires_at,used_at,revoked_at').order('created_at', { ascending: false }), sb.rpc('admin_members')]);
      if (s.error || mb.error) A.msg = 'Rode o etapa1b.sql no Supabase.';
      A.members = mb.data || [];
      A.stores = s.data || []; A.invites = i.data || [];
    }
  }
  redraw();
}
// setTimeout: o supabase-js não permite consultas dentro deste aviso.
sb?.auth.onAuthStateChange((ev, session) => { if (ev !== 'TOKEN_REFRESHED' && !(ev === 'SIGNED_IN' && A.user?.id === session?.user.id)) setTimeout(() => load(session?.user || null)); });
const field = (id, label, type = 'text', v = '', extra = '') => `<label>${label}<input id="${id}" type="${type}" value="${esc(v)}" ${extra}></label>`;
const btn = (k, label, v = '', cls = 'wide') => `<button class="${cls}" data-k="${k}" data-v="${v}">${label}</button>`;
const state = i => i.used_at ? 'Usado' : i.revoked_at ? 'Revogado' : new Date(i.expires_at) < new Date() ? 'Vencido' : 'Ativo';
function conta() {
  if (!sb) return '<h1>Minha conta</h1><div class="empty">As contas ainda não estão disponíveis. Você pode continuar navegando.</div>';
  const msg = `<p class="err" id="cmsg" role="alert">${esc(A.msg)}</p>`;
  if (!A.user) return `<h1>${A.signup ? 'Criar conta' : 'Entrar'}</h1>${A.signup ? field('cname', 'Seu nome', 'text', '', 'maxlength="80"') : ''}${field('cmail', 'E-mail', 'email')}${field('cpass', 'Senha (mínimo 8 caracteres)', 'password')}${msg}${btn('auth', A.signup ? 'Criar conta' : 'Entrar')}${btn('mode', A.signup ? 'Já tenho conta' : 'Criar uma conta', '', 'ghost wide')}`;
  return `<h1>Olá, ${esc(A.name || 'cliente')}</h1><p>${esc(A.user.email)}</p><a class="btn wide" href="#inicio">Comprar nas lojas</a>${msg}
<a class="btn wide" href="#meus">Meus pedidos</a>${A.mine.length || A.admin ? '<a class="btn wide" href="#recebidos">Pedidos recebidos</a>' : ''}
${A.mine.length || A.admin ? '<a class="btn wide" href="#promos">Promoções e campanhas</a>' : ''}<h2>Minhas lojas</h2>${A.mine.map(s => `<div class="box"><b>${esc(s.name)}</b><br><small>${esc(s.hood)}${s.active === false ? ', desativada' : ''}</small>${field('d-' + s.id, 'Descrição da loja', 'text', s.description, 'maxlength="300"')}${btn('desc', 'Salvar', s.id)}<a class="btn ghost wide" href="#gerir-${s.id}">Gerenciar produtos</a></div>`).join('') || '<p class="mute">Nenhuma loja vinculada.</p>'}
<div class="box"><h3>Vincular minha loja</h3>${field('ccode', 'Código de acesso', 'text', '', 'autocomplete="off" maxlength="20"')}${btn('redeem', 'Vincular')}</div>
${A.admin ? `<h2>Administração da plataforma</h2><div class="box">${field('sname', 'Nome da nova loja')}<label>Bairro<select id="shood">${HOODS.map(h => `<option>${h}</option>`).join('')}</select></label>${btn('store', 'Cadastrar loja')}</div>
${field('cdays', 'Validade dos novos códigos (dias)', 'number', 7, 'min="1" max="90"')}${A.code ? `<div class="box alert">Copie agora, ele não aparece de novo:<br><b>${A.code}</b></div>` : ''}
${A.stores.map(s => `<div class="box"><b>${esc(s.name)}</b> <small>${s.active ? 'Ativa' : 'Desativada'}</small>${field('n-' + s.id, 'Nome', 'text', s.name)}${field('h-' + s.id, 'Bairro', 'text', s.hood)}${btn('edit', 'Salvar', s.id)}${btn('toggle', s.active ? 'Desativar loja' : 'Reativar loja', s.id, 'ghost wide')}
<a class="btn ghost wide" href="#gerir-${s.id}">Gerenciar produtos</a><h3>Lojistas</h3>${A.members.filter(m => m.store_id === s.id).map(m => `<div class="row"><small>${esc(m.email)}</small>${btn('unlink', 'Desvincular', s.id + ':' + m.user_id, 'ghost')}</div>`).join('') || '<small>Nenhum.</small>'}
${field('e-' + s.id, 'Vincular pelo e-mail da conta', 'email')}${btn('link', 'Vincular', s.id)}
<h3>Códigos</h3>${s.active ? btn('invite', 'Gerar código', s.id) : ''}${A.invites.filter(i => i.store_id === s.id).map(i => `<div class="row"><small>${state(i)}, até ${new Date(i.expires_at).toLocaleDateString('pt-BR')}</small>${state(i) === 'Ativo' ? btn('revoke', 'Revogar', i.id, 'ghost') : ''}</div>`).join('')}</div>`).join('')}` : ''}
${pushBox()}
${btn('out', 'Sair', '', 'ghost wide')}`;
}
async function act(k, v) {
  const val = id => document.getElementById(id)?.value.trim() || '';
  const done = async (r, ok) => { if (r.error) return say('Não foi possível concluir. ' + r.error.message); A.msg = ok; const code = A.code; await load(A.user); A.code = code; redraw(); };
  if (k === 'mode') { A.signup = !A.signup; A.msg = ''; return redraw(); }
  if (k === 'auth') {
    const email = val('cmail'), password = document.getElementById('cpass').value, name = val('cname');
    if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8 || (A.signup && name.length < 2)) return say('Preencha nome, e-mail válido e senha com 8 caracteres ou mais.');
    say('Aguarde…'); A.msg = '';
    const r = A.signup ? await sb.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: location.origin + location.pathname } }) : await sb.auth.signInWithPassword({ email, password });
    if (r.error) return say(A.signup ? 'Não foi possível criar a conta. ' + r.error.message : 'E-mail ou senha incorretos, ou e-mail não confirmado.');
    if (!r.data.session) say('Confira seu e-mail para confirmar a conta.');
  }
  if (k === 'out') { A.msg = ''; await pushOff().catch(() => {}); await sb.auth.signOut(); }
  if (k === 'redeem') {
    const r = await sb.rpc('redeem_invite', { p_code: val('ccode') });
    if (!r.error && r.data !== 'ok') return say(r.data === 'aguarde' ? 'Muitas tentativas. Aguarde 15 minutos.' : 'Código inválido, vencido, usado ou revogado.');
    await done(r, 'Loja vinculada.');
  }
  if (k === 'desc') await done(await sb.from('stores').update({ description: val('d-' + v) }).eq('id', v), 'Loja salva.');
  if (k === 'store') { if (val('sname').length < 2) return say('Informe o nome da loja.'); await done(await sb.from('stores').insert({ name: val('sname'), hood: val('shood') }), 'Loja cadastrada.'); }
  if (k === 'edit' || k === 'toggle') { const s = A.stores.find(x => x.id === v); await done(await sb.rpc('admin_update_store', { p_id: v, p_name: k === 'edit' ? val('n-' + v) : s.name, p_hood: k === 'edit' ? val('h-' + v) : s.hood, p_active: k === 'edit' ? s.active : !s.active }), 'Loja atualizada.'); }
  if (k === 'link') await done(await sb.rpc('admin_link', { p_store: v, p_email: val('e-' + v) }), 'Lojista vinculado.');
  if (k === 'unlink') { const [store, user] = v.split(':'); await done(await sb.from('store_members').delete().eq('store_id', store).eq('user_id', user), 'Lojista desvinculado.'); }
  if (k === 'invite') { const r = await sb.rpc('create_invite', { p_store: v, p_days: Number(val('cdays')) }); A.code = r.data || ''; await done(r, 'Código gerado.'); }
  if (k === 'revoke') await done(await sb.rpc('revoke_invite', { p_id: v }), 'Código revogado.');
}
document.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b || b.disabled) return; b.disabled = true; act(b.dataset.k, b.dataset.v).catch(() => say('Falha de conexão.')).finally(() => b.disabled = false); });
