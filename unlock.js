'use strict';
const field = document.getElementById('pass');
const submit = document.getElementById('unlock');
const errorBox = document.getElementById('error');
document.getElementById('form').addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  if (!crypto.subtle || !window.DecompressionStream) {
    errorBox.textContent = '请使用新版 Chrome、Edge 或 Safari，通过 HTTPS 打开工作台。';
    return;
  }
  submit.disabled = true;
  submit.textContent = '正在解锁…';
  errorBox.textContent = '';
  let errorMessage = '资料下载失败，请检查网络后重试。';
  try {
    const raw = new TextEncoder().encode(field.value.trim());
    field.value = '';
    const material = await crypto.subtle.importKey('raw', raw, 'PBKDF2', false, ['deriveKey']);
    raw.fill(0);
    const response = await fetch('./desk.bin', {cache:'no-store',credentials:'omit'});
    if (!response.ok) throw new Error();
    const data = new Uint8Array(await response.arrayBuffer());
    if (data.length<48 || data[0]!==1) throw new Error();
    const key = await crypto.subtle.deriveKey({
      name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:data.subarray(1,17)
    },material,{name:'AES-GCM',length:256},false,['decrypt']);
    errorMessage = '口令不正确或资料已更新，请确认团队口令后重试。';
    const packed = await crypto.subtle.decrypt({name:'AES-GCM',iv:data.subarray(17,29)},key,data.subarray(29));
    errorMessage = '资料加载失败，请刷新后重试。';
    const output = new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'));
    const html = await new Response(output).text();
    if (!html.startsWith('<!doctype html>')) throw new Error();
    document.open();
    document.write(html);
    document.close();
  } catch {
    errorBox.textContent = errorMessage;
    submit.disabled=false;
    submit.textContent='重新进入';
    field.focus();
  }
});
