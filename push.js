// Notificações deste aparelho. A chave pública vem do config.js.
const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const pushSub = async () => (await (await navigator.serviceWorker.ready).pushManager.getSubscription());
const keyBytes = k => Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((k.length + 3) % 4)), c => c.charCodeAt(0));
async function pushDraw() {
  const box = document.getElementById('push'); if (!box) return;
  const show = html => box.innerHTML = `<h2>Notificações</h2><div class="box">${html}</div>`;
  const ios = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
  if (!CONFIG.VAPID_PUBLIC_KEY) return show('Notificações ainda não configuradas.');
  if (ios) return show('No iPhone (iOS 16.4 ou mais novo), adicione o Conecta à Tela de Início e abra por lá para ativar.');
  if (!pushOk()) return show('Este navegador não oferece notificações.');
  if (Notification.permission === 'denied') return show('As notificações estão bloqueadas. Libere nas permissões do site no navegador.');
  const sub = await pushSub();
  const row = sub ? (await sb.from('push_subscriptions').select('promos').eq('endpoint', sub.endpoint).maybeSingle()).data : null;
  show(`${row ? 'Ativadas neste aparelho.' : 'Receba avisos dos seus pedidos, mesmo com o app fechado.'}<label><input type="checkbox" id="promos" ${row?.promos ? 'checked' : ''}>Também quero promoções e campanhas</label><button class="wide" data-q="on">${row ? 'Salvar preferência' : 'Ativar notificações'}</button>${row ? '<button class="ghost wide" data-q="off">Desativar neste aparelho</button>' : ''}`);
}
async function pushOn() {
  const promos = document.getElementById('promos').checked;
  if (await Notification.requestPermission() !== 'granted') return pushDraw();
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(CONFIG.VAPID_PUBLIC_KEY) });
  const j = sub.toJSON();
  const r = await sb.rpc('save_push', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_promos: promos });
  toast(r.error ? 'Não foi possível ativar.' : 'Notificações salvas'); await pushDraw();
}
async function pushOff() {
  if (!pushOk() || !await navigator.serviceWorker.getRegistration()) return;
  const sub = await pushSub(); if (!sub) return;
  await sb.rpc('delete_push', { p_endpoint: sub.endpoint }); await sub.unsubscribe();
}
const pushBox = () => { setTimeout(() => pushDraw().catch(() => {})); return '<div id="push"></div>'; };
document.addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (!b) return; b.disabled = true; (b.dataset.q === 'on' ? pushOn() : pushOff().then(pushDraw)).catch(() => toast('Falha nas notificações.')).finally(() => b.disabled = false); });
