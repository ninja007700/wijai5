// ===== แชทขอความช่วยเหลือ: ใช้ร่วมกันทั้งฝั่งนักเรียนและแอดมิน =====
/** รหัสเรื่อง เช่น ch1:2 เป็นข้อความ */
function aboutText(a) {
  const [ch, c] = String(a || '').split(':'), M = STAGE_META[ch], L = LEVELS[LV(ch)];
  return M ? M.short + (L && c !== undefined && L.cards[c] ? ` ขั้นที่ ${+c + 1}: ${L.cards[c].t}` : '') : '';
}
/** ไปหน้าของเรื่องที่ถาม */
function aboutView(a) {
  const [ch, c] = String(a || '').split(':'), lv = LV(ch);
  return ch === 'all' ? { name: 'final' } : lv < 0 ? { name: 'map' } : c !== undefined && LEVELS[lv].cards[c] ? { name: 'level', lv, card: +c } : { name: 'hub', lv };
}
/**
 * กล่องแชท 1 กลุ่ม ; o = { id, key(), admin, about() เรื่องปัจจุบันของนักเรียน, jump(รหัสเรื่อง), changed(chat) }
 * n = เลขข้อความล่าสุดที่มีแล้ว
 */
function chatBox(el, o) {
  const B = { msgs: [], n: 0, dead: false }, me = o.admin ? 'แอดมิน' : 'นักเรียน'; let loading = null, noAbout = false;
  el.classList.add('cbox');
  el.innerHTML = `<div class="cmsgs" role="log" aria-live="polite" tabindex="0"><p class="mut">กำลังโหลดข้อความ…</p></div><form class="cform">
    ${o.admin ? `<label class="cabout"><span>เรื่อง</span><select>${['', ...Object.keys(STAGE_META)].map(k => `<option value="${k}">${k ? esc(STAGE_META[k].short) : 'ทั่วไป'}</option>`).join('')}</select></label>` : '<div class="cabout"></div>'}
    <div class="csend"><textarea rows="2" maxlength="1500" aria-label="ข้อความ" placeholder="${o.admin ? 'พิมพ์คำแนะนำหรือคำตอบ…' : 'สงสัยตรงไหน พิมพ์ถามได้เลย…'}"></textarea><button class="btn">ส่ง</button></div><small class="cerr" role="alert"></small></form>`;
  const M = $('.cmsgs', el), T = $('textarea', el), E = $('.cerr', el), S = $('select', el), S0 = $('.csend .btn', el);
  const who = { 'นักเรียน': o.admin ? 'นักเรียน' : 'กลุ่มเรา', 'แอดมิน': o.admin ? 'แอดมิน' : 'ครู', 'ผลตรวจ': 'ผลตรวจจากครู' };
  function draw() {
    const end = M.scrollHeight - M.scrollTop - M.clientHeight < 80;
    M.innerHTML = B.msgs.length ? B.msgs.map(m => `<div class="msg ${m.who === me || (o.admin && m.who === 'ผลตรวจ') ? 'me' : ''} ${m.who === 'ผลตรวจ' ? 'rev' : ''}"><small><b>${who[m.who] || esc(m.who)}</b> ${esc(m.at)}</small>${aboutText(m.about) ? `<button type="button" class="mabout" data-jump="${esc(m.about)}" title="เปิดหน้านี้">${esc(aboutText(m.about))} ›</button>` : ''}<p>${esc(m.text)}</p></div>`).join('')
      : `<div class="cempty"><b>${o.admin ? 'ยังไม่มีข้อความกับกลุ่มนี้' : 'มีข้อสงสัยตรงไหน ถามครูได้เลย'}</b><p>${o.admin ? 'พิมพ์คำแนะนำด้านล่าง ข้อความจะเด้งที่หน้าจอของนักเรียน' : 'พิมพ์คำถามด้านล่าง ครูตอบแล้วข้อความจะเด้งขึ้นที่นี่'}</p></div>`;
    if (end || !B.drawn) M.scrollTop = M.scrollHeight;
    B.drawn = true;
  }
  B.about = () => { if (o.admin) return; const a = noAbout ? '' : o.about(); $('.cabout', el).innerHTML = a ? `<span>เรื่อง: <b>${esc(aboutText(a))}</b></span><button type="button" class="lnk" data-noabout>ไม่เจาะจงเรื่อง</button>` : ''; };
  /** ดึงข้อความใหม่ ; read = เปิดอ่านอยู่ */
  B.load = (read) => loading || (loading = (async () => {
    try {
      const r = await run('chatGet', o.id, o.key(), B.n, !!read); if (B.dead) return [];
      const add = r.msgs.filter(m => m.n > B.n); B.msgs.push(...add); if (add.length) B.n = add.at(-1).n;
      E.textContent = ''; if (add.length || !B.drawn) draw();
      const ask = add.filter(m => m.who === 'นักเรียน').at(-1); if (o.admin && ask && r.chat.t && !T.value) S.value = ask.about.split(':')[0]; // ตอบเรื่องเดียวกับที่ถาม
      if (o.changed) o.changed(r.chat); return add;
    } catch (e) { if (!B.dead) { if (!B.drawn) M.innerHTML = ''; E.textContent = 'โหลดข้อความไม่ได้: ' + errText(e); if (o.fail) o.fail(e); } return []; }
    finally { loading = null; }
  })());
  B.set = (ch) => { S.value = ch; T.focus(); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  B.end = () => { M.scrollTop = M.scrollHeight; };
  B.focus = () => T.focus();
  T.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); $('form', el).requestSubmit(); } });
  $('form', el).onsubmit = async (e) => {
    e.preventDefault(); const text = T.value.trim(); if (!text || S0.disabled) return;
    S0.disabled = true; S0.textContent = 'กำลังส่ง…'; E.textContent = '';
    try {
      await run('chatSend', o.id, o.key(), text, o.admin ? S.value : noAbout ? '' : o.about());
      if (T.value.trim() === text) T.value = '';
      if (loading) await loading; await B.load(true); M.scrollTop = M.scrollHeight;
      if (!o.admin) E.textContent = 'ส่งถึงครูแล้ว ปิดหน้าต่างนี้ทำงานต่อได้ ครูตอบแล้วจะเด้งบอก';
    } catch (er) { E.textContent = 'ส่งไม่สำเร็จ: ' + errText(er); if (o.fail) o.fail(er); }
    S0.disabled = false; S0.textContent = 'ส่ง';
  };
  el.addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; if (t.dataset.jump) o.jump(t.dataset.jump); if (t.dataset.noabout !== undefined) { noAbout = true; B.about(); } });
  B.resetAbout = () => { noAbout = false; B.about(); };
  return B;
}

// ===== ฝั่งนักเรียน: ปุ่มลอย "ขอความช่วยเหลือ" และหน้าต่างแชท =====
const HELPCHAT = (() => {
  const btn = $('#help'), pop = $('#hpop'), box = $('#hchat'); let B = null, t = 0, pinging = false, known = 0; // known = เลขข้อความล่าสุดที่แจ้งไปแล้ว
  const isOpen = () => !box.hidden, wide = () => innerWidth >= 1000;
  const about = () => view.name === 'level' ? `${LEVELS[view.lv].id}:${view.card}` : view.name === 'hub' || view.name === 'boss' ? LEVELS[view.lv].id : view.name === 'final' ? 'all' : '';
  const badge = () => { const n = (G && G.chat && G.chat.s) || 0, b = $('#helpN'); b.hidden = !n; b.textContent = n > 9 ? '9+' : n; btn.classList.toggle('new', !!n); };
  function open(focus = true) { box.hidden = false; btn.hidden = true; pop.hidden = true; document.body.classList.add('chatting'); B.resetAbout(); B.load(true).then(() => { if (!B) return; known = Math.max(known, B.n); B.end(); badge(); }); if (focus) B.focus(); }
  function close() { box.hidden = true; btn.hidden = false; document.body.classList.remove('chatting'); btn.focus({ preventScroll: true }); }
  /** ข้อความใหม่จากครู: จอกว้างเปิดหน้าต่างให้เลย มือถือขึ้นกล่องตัวอย่างเหนือปุ่ม ไม่บังงานที่พิมพ์อยู่ */
  function arrive(add) {
    const m = add.filter(x => x.who !== 'นักเรียน').at(-1); if (!m) return;
    if (m.who === 'ผลตรวจ') syncNow();
    if (isOpen()) return;
    if (wide() && !$('dialog[open]')) return open(false);
    pop.innerHTML = `<b>${m.who === 'ผลตรวจ' ? 'ผลตรวจจากครู' : 'ข้อความจากครู'}</b>${aboutText(m.about) ? `<small>${esc(aboutText(m.about))}</small>` : ''}<p>${esc(m.text.length > 140 ? m.text.slice(0, 140) + '…' : m.text)}</p><div><button class="btn sm" data-o>อ่านและตอบ</button><button class="btn sm ghost" data-c>ไว้ก่อน</button></div>`;
    pop.hidden = false; badge();
  }
  async function ping() {
    if (!G || G.admin || document.hidden || pinging) return;
    pinging = true; const g = G;
    try {
      const r = await run('chatPing', g.id); if (G !== g) return;
      if (r.c > Math.max(known, B.n)) { const k = known, add = await B.load(isOpen()); if (G !== g) return; known = Math.max(known, B.n); badge(); arrive(add.filter(m => m.n > k)); }
      if (r.rev > G.rev) syncNow();
    } catch { /* ออฟไลน์อยู่ ไว้รอบหน้า */ } finally { pinging = false; }
  }
  btn.onclick = () => open();
  $('#hchatX').onclick = close;
  box.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  pop.onclick = (e) => { if (e.target.closest('[data-o]')) open(); if (e.target.closest('[data-c]')) pop.hidden = true; };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ping(); });
  return {
    start() {
      const g = G; if (B) B.dead = true;
      const el = document.createElement('div'); $('#hchatB').replaceChildren(el);
      B = chatBox(el, { id: g.id, key: () => g.key, about, jump: (a) => { go(aboutView(a)); if (!wide()) close(); }, changed: (c) => { if (G === g) { G.chat = c; badge(); } }, fail: (e) => pinChanged(e) });
      box.hidden = true; pop.hidden = true; btn.hidden = false; document.body.classList.remove('chatting'); badge();
      known = ((G.chat || {}).n || 0) - ((G.chat || {}).s || 0); ping();
      clearInterval(t); t = setInterval(ping, 15000);
    },
    stop() { clearInterval(t); if (B) B.dead = true; B = null; box.hidden = pop.hidden = btn.hidden = true; document.body.classList.remove('chatting'); },
    moved() { if (B && isOpen()) B.resetAbout(); },
  };
})();
