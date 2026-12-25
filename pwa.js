(() => {
  const box = document.querySelector('#pwa');
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  box.innerHTML = `<div id="off" class="note alert-off" role="status" hidden>Sem conexão. Você está vendo uma cópia salva: preços e horários podem estar desatualizados.</div>
<div id="upd" class="note" hidden>Nova versão disponível. <button id="upd-b">Atualizar</button></div>
<div id="ins" class="note" hidden><b>Instale o Conecta</b><br>Abra direto pela tela inicial, como um aplicativo.<br><button id="ins-b">Instalar</button> <button class="ghost" id="ins-x">Agora não</button></div>
${installed ? '' : '<details class="note"><summary>Como instalar no celular</summary>Android (Chrome): toque em ⋮ e em “Instalar app” ou “Adicionar à tela inicial”.<br>iPhone (Safari): toque em Compartilhar e em “Adicionar à Tela de Início”.</details>'}`;
  const $id = i => document.getElementById(i);
  let prompt;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; $id('ins').hidden = false; });
  addEventListener('appinstalled', () => $id('ins').hidden = true);
  $id('ins-x').onclick = () => $id('ins').hidden = true;
  $id('ins-b').onclick = () => { $id('ins').hidden = true; prompt?.prompt(); prompt = null; };
  // Testa a rede de verdade: endereços com "?" não passam pelo cache.
  const check = () => fetch('manifest.webmanifest?t=' + Date.now(), { cache: 'no-store' }).then(r => $id('off').hidden = r.ok, () => $id('off').hidden = false);
  ['online', 'offline', 'hashchange'].forEach(t => addEventListener(t, check));
  check();
  setInterval(() => { if (!$id('off').hidden) check(); }, 5000);
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  let asked = false;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    const offer = () => { if (reg.waiting && navigator.serviceWorker.controller) $id('upd').hidden = false; };
    offer();
    reg.addEventListener('updatefound', () => reg.installing.addEventListener('statechange', offer));
    $id('upd-b').onclick = () => { asked = true; reg.waiting?.postMessage('atualizar'); };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (asked) location.reload(); });
})();
