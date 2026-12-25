// Camada de dados: troque estas funções por chamadas ao Supabase (ver README).
const KEY = 'conecta-mantena-v2';
let db;
try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!db) db = seed();
else if (db.version !== DATA_VERSION) db = { ...seed(), orders: db.orders };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} };
const getStore = id => db.stores.find(s => s.id === id);
const getProduct = id => db.products.find(p => p.id === id);
const money = c => c == null ? 'Preço a confirmar' : (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cartLines = () => Object.entries(db.cart.items).map(([id, qty]) => ({ p: getProduct(id), qty })).filter(l => l.p && l.p.price != null);
const subtotal = () => cartLines().reduce((t, l) => t + l.p.price * l.qty, 0);
function isOpen(s) {
  if (!s.open || !s.close) return null;
  const t = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Sao_Paulo' });
  return s.open <= s.close ? t >= s.open && t < s.close : t >= s.open || t < s.close;
}
