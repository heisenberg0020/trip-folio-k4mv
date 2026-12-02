const form = document.querySelector('#unlock');
const field = document.querySelector('#pass');
const button = form.querySelector('button');
const notice = document.querySelector('#notice');
const cacheName = 'trip-folio-k4mv-offline-v3';
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./offline.js').catch(() => {});
}
let packed;
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (button.disabled) return;
  button.disabled = true;
  button.textContent = '正在打开…';
  notice.textContent = '';
  try {
    if (!window.crypto?.subtle) throw new Error('请用微信右上角菜单在 Safari 中打开此链接。');
    if (!packed) {
      button.textContent = '正在读取地图（约 8 MB）…';
      const response = await fetch('./map-r3.bin');
      if (!response.ok) throw new Error('地图下载失败，请稍后重试。');
      packed = new Uint8Array(await response.arrayBuffer());
    }
    const base = await crypto.subtle.importKey('raw',new TextEncoder().encode(field.value.trim()),'PBKDF2',false,['deriveKey']);
    const key = await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:packed.subarray(0,16),iterations:600000},base,{name:'AES-GCM',length:256},false,['decrypt']);
    let decoded;
    try {
      decoded = await crypto.subtle.decrypt({name:'AES-GCM',iv:packed.subarray(16,28)},key,packed.subarray(28));
    } catch {
      field.select();
      throw new Error('密码不正确，请重新输入。');
    }
    // Only the encrypted bundle is retained. Each new visit still requires the password.
    try {
      if ('serviceWorker' in navigator && 'caches' in window) {
        const cache = await caches.open(cacheName);
        const key = new URL('./map-r3.bin', location.href).href;
        if (!(await cache.match(key))) await cache.put(key, new Response(packed));
      }
    } catch { /* Reading the map also works when storage is unavailable. */ }
    field.value = '';
    document.open();
    document.write(new TextDecoder().decode(decoded));
    document.close();
  } catch (error) {
    notice.textContent = error instanceof TypeError ? '网络连接中断，请重试。' : error.message;
    button.textContent = '打开地图';
    button.disabled = false;
  }
});
