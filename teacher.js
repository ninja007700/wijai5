// ===== หน้าแอดมิน (ครู) =====
let TK = null, TD = null, TF = { q: '', st: '', arch: false }, AV = { tab: 'home' }, ABOX = null;
const RCH = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'all'];
const ARCH = 'เก็บแล้ว', dlg = $('#dlg'), TEACH = $('#teach');
function openDlg(html) { dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); }
dlg.addEventListener('click', e => { if (!$('#rekey') && (e.target === dlg || e.target.closest('[data-close]'))) dlg.close(); });
dlg.addEventListener('cancel', e => { if ($('#rekey')) e.preventDefault(); });
const bad = (sel, e) => { const m = $(sel); if (m) m.innerHTML = `<span class="warn">${esc(errText(e))}</span>`; };
const grp = (id) => TD.groups.find(g => g.id === id);
const live = () => TD.groups.filter(g => g.status !== ARCH);
const sentOf = (g) => RCH.filter(c => (g.review[c] || {}).st === 'sent');
const stepsOf = (g) => LEVELS.reduce((a, L) => a + Math.min(L.cards.length, g.done[L.id] || 0), 0);
const chShort = (c) => c === 'all' ? 'เล่ม' : 'บท ' + c.slice(2);

$('#bTeacher').onclick = () => {
  if (OWNER || TK) return openAdmin();
  openDlg(`<h2>เข้าหน้าแอดมิน</h2><form id="tf"><label class="f"><span>รหัสแอดมิน</span><small>PIN ตัวเลข 4 ตัว ครบแล้วเข้าให้เอง</small><input id="tc" class="pin6" type="password" inputmode="numeric" maxlength="4" autocomplete="off"></label><p id="tm" role="alert"></p><div class="dact"><button class="btn">เข้าใช้งาน</button><button type="button" class="btn ghost" data-close>ยกเลิก</button></div></form>`);
  $('#tc').oninput = () => { if (/^\d{4}$/.test($('#tc').value)) $('#tf').requestSubmit(); };
  $('#tf').onsubmit = async (e) => { e.preventDefault(); const b = $('#tf .btn'); if (b.disabled) return; if (!/^\d{4}$/.test($('#tc').value)) return bad('#tm', 'ใส่ตัวเลขให้ครบ 4 ตัว'); b.disabled = true; try { TK = await run('teacherLogin', $('#tc').value); dlg.close(); openAdmin(); } catch (er) { bad('#tm', er); b.disabled = false; $('#tc').value = ''; $('#tc').focus(); } };
};
async function openAdmin(v) {
  if (v) AV = v;
  show('teach');
  if (!TD) TEACH.innerHTML = '<div class="wrap"><p style="padding:40px 0">กำลังโหลดข้อมูลทุกกลุ่ม…</p></div>'; else drawAdmin();
  try { if (!TK) TK = await run('teacherLogin', ''); await loadAdmin(); drawAdmin(); ADMINLIVE.start(); }
  catch (e) { TK = null; TD = null; show('gate'); toast(errText(e), 6000); }
}
async function loadAdmin() { TD = await run('teacherData', TK); }
function nav(v) { AV = v; drawAdmin(); scrollTo(0, 0); }

// ---------- โครงหน้า ----------
function drawAdmin() {
  const wait = live().filter(g => g.chat.t).length, on = AV.tab === 'group' ? 'home' : AV.tab;
  if (ABOX) { ABOX.dead = true; ABOX = null; }
  TEACH.innerHTML = `<div class="bar"><div class="wrap awrap"><img class="logo" alt="" src="${BUILTIN.logo.src}"><div class="who"><b>หน้าแอดมิน</b><small>ภารกิจวิจัย 5 บท</small></div>
    <nav class="anav">${[['home', 'ภาพรวม'], ['msg', 'ข้อความ'], ['set', 'ตั้งค่า']].map(([k, t]) => `<button data-tab="${k}" ${on === k ? 'aria-current="page"' : ''}>${t}${k === 'msg' ? `<i class="cnt" id="navN" ${wait ? '' : 'hidden'}>${wait}</i>` : ''}</button>`).join('')}</nav>
    <button class="btn sm line" data-t="out">ออก</button></div></div><div class="wrap awrap" id="abody"></div>`;
  if (AV.tab === 'group' && !grp(AV.id)) AV = { tab: 'home' };
  ({ home: homeView, msg: msgView, group: groupView, set: setView })[AV.tab]();
}

// ---------- สรุปทุกกลุ่ม ----------
// ลิงก์ตรงของ Google เปิดไม่ได้ในบางเครื่องที่ล็อกอินหลายบัญชี จึงให้ใส่ลิงก์หน้าเปิดเว็บแทนได้ที่ ตั้งค่า
const LINK0 = 'https://script.google.com/macros/s/AKfycbwbhkEcpxdimyLSAg6ZYU2Ewpk-FoxvQa9ZxknBx75nrXii7ZYvPvvmpwqHZL4HDxwwhQ/exec';
const share = () => TD.settings['ลิงก์สำหรับส่งนักเรียน'] || LINK0;
const CH5 = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5'];
const memOf = (g) => String(g.members || '').split(',').map(s => s.trim()).filter(Boolean);
const pctOf = (g) => Math.round(stepsOf(g) / STEPS * 100);
const fullCh = (g) => CH5.filter(c => (g.done[c] || 0) >= LEVELS[LV(c)].cards.length);
function sumOf() {
  const a = live().sort((x, y) => x.name.localeCompare(y.name, 'th', { numeric: true }));
  return { a, people: a.reduce((n, g) => n + memOf(g).length, 0), avg: a.length ? Math.round(a.reduce((n, g) => n + pctOf(g), 0) / a.length) : 0 };
}
const chTxt = (g) => { const f = fullCh(g); return `กรอกครบ ${f.length}/5 บท${f.length ? ` (บท ${f.map(c => c.slice(2)).join(', ')})` : ''} · ครูให้ผ่าน ${g.passed}/5 บท`; };
function sumPanel() {
  const s = sumOf();
  return `<section class="panel gsum"><div class="ahead" style="margin:0"><h3>สรุปทุกกลุ่ม</h3><div class="dact" style="margin:0"><button class="btn sm gold" data-t="png">บันทึกเป็นรูป PNG</button><button class="btn sm ghost" data-t="sum">คัดลอกสรุป</button></div></div><p class="big">ตอนนี้มี ${s.a.length} กลุ่ม นักเรียน ${s.people} คน ทำไปแล้วเฉลี่ย ${s.avg}%</p>
  ${s.a.map(g => `<div class="gs"><div><button class="gname" data-g="${g.id}">${esc(g.name)}</button> <small>${esc(g.cls)}</small><p>สมาชิก ${memOf(g).length} คน: ${esc(memOf(g).join(', ')) || 'ยังไม่ใส่ชื่อ'}</p></div><div class="gr"><b>${pctOf(g)}%</b><div class="mini"><i style="width:${pctOf(g)}%"></i></div><small>${chTxt(g)}</small></div></div>`).join('') || '<p class="mut">ยังไม่มีกลุ่ม</p>'}</section>
  <section class="panel"><h3>ลิงก์สำหรับส่งนักเรียน</h3><p class="mut">ถ้าเครื่องไหนขึ้นว่า “ไม่สามารถเปิดไฟล์ได้” ให้เปิดลิงก์ในแท็บส่วนตัว (Private)</p><div class="linkrow"><code>${esc(share())}</code><button class="btn sm" data-t="link">คัดลอกลิงก์</button></div></section>`;
}
function sumText() {
  const s = sumOf();
  return [`สรุปภารกิจวิจัย 5 บท (${new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })})`, `มี ${s.a.length} กลุ่ม นักเรียน ${s.people} คน ทำไปแล้วเฉลี่ย ${s.avg}%`, ...s.a.map((g, i) => `\n${i + 1}. ${g.name} (${g.cls})\nสมาชิก: ${memOf(g).join(', ') || '-'}\nทำไปแล้ว ${pctOf(g)}% ${chTxt(g)}`)].join('\n');
}

// ---------- รูปสรุป PNG ----------
/** วาดสรุปทุกกลุ่มลงแคนวาส คืนค่า canvas ; ไม่มีรหัสกลุ่มหรือ PIN อยู่ในรูป */
async function sumCanvas() {
  const S = sumOf(), W = 1080, M = 56, IN = W - M * 2, K = (w, s) => `${w} ${s}px Kanit, sans-serif`, T = (w, s) => `${w} ${s}px Sarabun, sans-serif`;
  await Promise.all([K(600, 40), K(500, 24), T(400, 26), T(600, 26)].map(f => document.fonts.load(f, 'สรุปกลุ่ม 0123 abc').catch(() => 0)));
  const logo = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = BUILTIN.logo.src; });
  const cv = document.createElement('canvas'); let x = cv.getContext('2d');
  const seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
  const wrap = (t, font, w) => { x.font = font; const out = []; let l = ''; for (const p of seg ? [...seg.segment(t)].map(s => s.segment) : t.split(/(?<= )/)) { if (l && x.measureText(l + p).width > w) { out.push(l.trim()); l = p.trimStart(); } else l += p; while (x.measureText(l).width > w && l.length > 1) { let n = l.length - 1; while (n > 1 && x.measureText(l.slice(0, n)).width > w) n--; out.push(l.slice(0, n)); l = l.slice(n); } } if (l.trim()) out.push(l.trim()); return out; };
  const TX = M + 250, TW = W - M - 36 - TX, HEAD = 640;
  // จัดตำแหน่งก่อน เพื่อรู้ความสูงของรูป
  let y = HEAD; const cards = S.a.map(g => {
    const name = wrap(g.name, K(600, 38), TW), mem = (memOf(g).length ? memOf(g) : ['ยังไม่ใส่ชื่อสมาชิก']).flatMap(m => wrap(m, T(600, 27), TW - 26).map((t, i) => ({ t, dot: !i })));
    const top = 34 + name.length * 48 + 36 + 14 + mem.length * 38 + 14, h = Math.max(top, 268) + 126, c = { g, name, mem, y, h }; y += h + 26; return c;
  });
  if (!cards.length) y += 120;
  const H = y + 96, z = Math.min(1.5, Math.sqrt(16e6 / (W * H)), 15000 / H); cv.width = Math.round(W * z); cv.height = Math.round(H * z); x = cv.getContext('2d'); x.scale(z, z); x.textBaseline = 'alphabetic';
  const box = (a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
  const glow = (a, b, r, c, o) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(${c},${o})`); g.addColorStop(.5, `rgba(${c},${o * .35})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); };
  const text = (t, a, b, font, color, al = 'left') => { x.font = font; x.fillStyle = color; x.textAlign = al; x.fillText(t, a, b); };
  // พื้นหลังและแสงออร่า
  let g0 = x.createLinearGradient(0, 0, W * .5, H); g0.addColorStop(0, '#3b0a12'); g0.addColorStop(.45, '#260713'); g0.addColorStop(1, '#14040d'); x.fillStyle = g0; x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'lighter'; glow(W / 2, 150, 620, '229,168,43', .42); glow(60, 420, 520, '200,30,70', .4); glow(W - 40, 330, 520, '225,90,30', .34);
  for (let i = 0, k = HEAD + 380; k < H + 200; k += 720, i++) glow(i % 2 ? 0 : W, k, 560, i % 2 ? '190,40,110' : '229,140,40', .2);
  x.save(); x.translate(W / 2, 150); for (let i = 0; i < 28; i++) { x.rotate(Math.PI / 14); const r = x.createLinearGradient(0, -90, 0, -430); r.addColorStop(0, 'rgba(255,214,120,.16)'); r.addColorStop(1, 'rgba(255,214,120,0)'); x.fillStyle = r; x.beginPath(); x.moveTo(-5, -90); x.lineTo(i % 2 ? -26 : -14, -430); x.lineTo(i % 2 ? 26 : 14, -430); x.lineTo(5, -90); x.fill(); } x.restore();
  let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 46 + H / 40; i++) { x.fillStyle = `rgba(255,226,160,${.15 + rnd() * .5})`; x.beginPath(); x.arc(rnd() * W, rnd() * H, .8 + rnd() * 2, 0, 7); x.fill(); }
  x.globalCompositeOperation = 'source-over';
  // หัวเรื่อง
  x.save(); x.shadowColor = 'rgba(255,196,80,.95)'; x.shadowBlur = 60 * z; x.fillStyle = '#fff'; x.beginPath(); x.arc(W / 2, 150, 82, 0, 7); x.fill(); x.restore(); x.lineWidth = 5; x.strokeStyle = '#f3c04d'; x.beginPath(); x.arc(W / 2, 150, 86, 0, 7); x.stroke();
  if (logo) { x.save(); x.beginPath(); x.arc(W / 2, 150, 80, 0, 7); x.clip(); x.drawImage(logo, W / 2 - 80, 70, 160, 160); x.restore(); }
  x.save(); x.shadowColor = 'rgba(255,190,70,.75)'; x.shadowBlur = 34 * z; text('ภารกิจวิจัย 5 บท', W / 2, 322, K(700, 68), '#fff', 'center'); x.restore();
  const at = new Date().toLocaleString('th-TH', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  text(`สรุปความคืบหน้าทุกกลุ่ม · ${at} น.`, W / 2, 372, T(600, 28), '#ffdf9a', 'center');
  // ตัวเลขใหญ่ 3 ช่อง
  [[S.a.length, 'กลุ่มในระบบ'], [S.people, 'นักเรียน'], [S.avg + '%', 'คืบหน้าเฉลี่ย']].forEach(([n, l], i) => {
    const w = (IN - 48) / 3, a = M + i * (w + 24), b = 412; box(a, b, w, 178, 28); const f = x.createLinearGradient(0, b, 0, b + 178); f.addColorStop(0, 'rgba(255,255,255,.17)'); f.addColorStop(1, 'rgba(255,255,255,.05)'); x.fillStyle = f; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(255,214,120,.55)'; x.stroke();
    x.save(); x.shadowColor = 'rgba(255,190,70,.8)'; x.shadowBlur = 26 * z; text(String(n), a + w / 2, b + 104, K(700, 84), '#ffd46b', 'center'); x.restore(); text(l, a + w / 2, b + 150, K(500, 28), '#fff', 'center');
  });
  // การ์ดแต่ละกลุ่ม
  cards.forEach(({ g, name, mem, y: b, h }) => {
    x.save(); x.shadowColor = 'rgba(255,150,60,.35)'; x.shadowBlur = 34 * z; box(M, b, IN, h, 32); x.fillStyle = '#3a0d18'; x.fill(); x.restore();
    box(M, b, IN, h, 32); const f = x.createLinearGradient(M, b, W - M, b + h); f.addColorStop(0, 'rgba(255,255,255,.13)'); f.addColorStop(1, 'rgba(255,255,255,.03)'); x.fillStyle = f; x.fill(); x.lineWidth = 2; const e = x.createLinearGradient(M, b, W - M, b + h); e.addColorStop(0, '#f3c04d'); e.addColorStop(.5, 'rgba(243,192,77,.25)'); e.addColorStop(1, '#e4573d'); x.strokeStyle = e; x.stroke();
    // วงแหวน %
    const p = pctOf(g), cx = M + 126, cy = b + 138, R = 80; x.lineCap = 'round'; x.lineWidth = 19; x.strokeStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
    if (p) { const r = x.createLinearGradient(cx - R, cy + R, cx + R, cy - R); r.addColorStop(0, '#e4573d'); r.addColorStop(1, '#ffd46b'); x.save(); x.shadowColor = 'rgba(255,180,60,.9)'; x.shadowBlur = 24 * z; x.strokeStyle = r; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, p / 100)); x.stroke(); x.restore(); }
    text(p + '%', cx, cy + 17, K(700, 48), '#fff', 'center'); text('ทำไปแล้ว', cx, cy + 122, K(500, 24), '#ffdf9a', 'center');
    let ty = b + 34; name.forEach(l => { ty += 48; text(l, TX, ty - 10, K(600, 38), '#fff'); });
    ty += 36; text(`${g.cls ? g.cls + ' · ' : ''}สมาชิก ${memOf(g).length} คน`, TX, ty - 8, K(500, 25), '#ffdf9a'); ty += 14;
    mem.forEach(l => { ty += 38; if (l.dot) { x.fillStyle = '#e4573d'; x.beginPath(); x.arc(TX + 8, ty - 18, 6, 0, 7); x.fill(); } text(l.t, TX + 26, ty - 9, T(600, 27), '#fff'); });
    // 5 บท
    const by = b + h - 104, w = (IN - 60 - 4 * 14) / 5; CH5.forEach((c, i) => {
      const n = LEVELS[LV(c)].cards.length, d = Math.min(n, g.done[c] || 0), ok = (g.review[c] || {}).st === 'pass', a = M + 30 + i * (w + 14);
      box(a, by, w, 78, 18); x.fillStyle = ok ? '#1f7a45' : 'rgba(0,0,0,.32)'; x.fill(); if (d >= n && !ok) { x.lineWidth = 2.5; x.strokeStyle = '#ffd46b'; x.stroke(); }
      text(`บท ${i + 1}`, a + 16, by + 34, K(600, 25), '#fff'); text(ok ? 'ผ่าน' : d >= n ? 'ครบ' : `${d}/${n}`, a + w - 16, by + 34, K(600, 24), ok ? '#fff' : '#ffd46b', 'right');
      box(a + 16, by + 50, w - 32, 11, 5.5); x.fillStyle = 'rgba(255,255,255,.18)'; x.fill(); if (d) { box(a + 16, by + 50, Math.max(11, (w - 32) * d / n), 11, 5.5); x.fillStyle = ok ? '#fff' : '#ffc247'; x.fill(); }
    });
    text(`ทำครบ ${fullCh(g).length}/5 บท  ·  ครูให้ผ่าน ${g.passed}/5 บท`, W - M - 30, by - 14, K(500, 22), '#ffdf9a', 'right');
  });
  if (!cards.length) text('ยังไม่มีกลุ่มในระบบ', W / 2, HEAD + 60, K(600, 38), '#fff', 'center');
  text(SET['ชื่อวิทยาลัย'] || '', W / 2, H - 44, K(500, 26), 'rgba(255,255,255,.8)', 'center');
  return cv;
}
async function sumPng(btn) {
  const t0 = btn.textContent; btn.disabled = true; btn.textContent = 'กำลังทำรูป…';
  try {
    const cv = await sumCanvas(), blob = await new Promise((r, j) => cv.toBlob(b => b ? r(b) : j(new Error('ทำรูปไม่สำเร็จ ลองใหม่อีกครั้ง')), 'image/png')), url = URL.createObjectURL(blob), d = new Date(), name = `สรุปวิจัย5บท_${d.getFullYear() + 543}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.png`;
    openDlg(`<h2>รูปสรุปทุกกลุ่ม</h2><div class="dact" style="margin:4px 0 10px"><a class="btn gold" id="pngA" target="_self">บันทึกเป็น PNG</a><button type="button" class="btn ghost" data-close>ปิด</button></div><p class="mut">บนมือถือ กดค้างที่รูปแล้วเลือกบันทึกลงรูปภาพได้เลย ในรูปมีชื่อนักเรียน ส่งเฉพาะคนที่เกี่ยวข้อง</p><img id="pngI" alt="รูปสรุปความคืบหน้าทุกกลุ่ม" style="width:100%;border-radius:14px;display:block">`);
    $('#pngI').src = url; const a = $('#pngA'); a.href = url; a.download = name; dlg.scrollTop = 0; dlg.addEventListener('close', () => setTimeout(() => URL.revokeObjectURL(url), 60000), { once: true });
  } catch (e) { toast(errText(e)); }
  btn.disabled = false; btn.textContent = t0;
}

// ---------- ภาพรวม ----------
function homeView() {
  const act = live(), sent = act.reduce((a, g) => a + sentOf(g).length, 0), ask = act.filter(g => g.chat.t), done = act.filter(g => g.passed === 5).length;
  const tile = (n, t, f, hot) => `<button class="tile ${hot && n ? 'hot' : ''}" data-f="${f}"><b>${n}</b><span>${t}</span></button>`;
  const todo = [...ask.map(g => `<li><span class="n"><b>${esc(g.name)}</b> ถามมา<small>“${esc(g.chat.last || '')}” · ${esc(g.chat.at || '')}</small></span><button class="btn sm" data-chat="${g.id}">ตอบ</button></li>`),
    ...act.flatMap(g => sentOf(g).map(c => `<li><span class="n"><b>${esc(g.name)}</b> ส่ง${esc(STAGE_META[c].short)}<small>${esc(g.review[c].at)} · ส่งครั้งที่ ${g.review[c].n}</small></span><button class="btn sm" data-rv="${g.id}|${c}">ตรวจ</button></li>`))];
  $('#abody').innerHTML = `<div class="tiles">${tile(act.length, 'กลุ่มทั้งหมด', '')}${tile(ask.length, 'กลุ่มรอคำตอบ', 'ask', 1)}${tile(sent, 'งานรอตรวจ', 'sent', 1)}${tile(done, 'ผ่านครบ 5 บท', 'done')}</div>
  <section class="panel"><h3>ต้องทำตอนนี้</h3>${todo.length ? `<ul class="flist">${todo.slice(0, 12).join('')}</ul>${todo.length > 12 ? `<p class="mut">และอีก ${todo.length - 12} รายการ ดูได้ในตารางด้านล่าง</p>` : ''}` : '<p class="mut">ไม่มีงานค้าง ตอบคำถามและตรวจงานครบแล้ว</p>'}</section>
  ${sumPanel()}
  <div class="ahead"><h2>ผลลัพธ์แต่ละกลุ่ม แต่ละบท</h2><span><a href="${esc(TD.root)}">โฟลเดอร์งานทั้งหมด</a> · <a href="${esc(TD.db)}">Google Sheet ฐานข้อมูล</a></span></div>
  <div class="filters"><input id="tq" placeholder="ค้นหากลุ่ม สมาชิก หรือชื่อโครงการ" aria-label="ค้นหากลุ่ม" value="${esc(TF.q)}"><select id="ts" aria-label="กรองสถานะ">${[['', 'ทุกกลุ่ม'], ['ask', 'รอคำตอบ'], ['sent', 'มีงานรอตรวจ'], ['fix', 'รอนักเรียนแก้ไข'], ['none', 'ยังไม่เคยส่งงาน'], ['done', 'ผ่านครบ 5 บท']].map(([k, t]) => `<option value="${k}" ${TF.st === k ? 'selected' : ''}>${t}</option>`).join('')}</select><label class="chk"><input type="checkbox" id="ta" ${TF.arch ? 'checked' : ''}> แสดงกลุ่มที่เก็บแล้ว</label></div>
  <div class="tw" id="tw"></div><p class="mut legend"><span class="chip">2/7</span> กรอกแล้ว 2 จาก 7 ขั้น <span class="chip sent">รอตรวจ</span> <span class="chip fix">ให้แก้</span> <span class="chip pass">ผ่าน 80</span> ผ่าน ได้ 80 คะแนน</p>`;
  $('#tq').oninput = (e) => { TF.q = e.target.value; tRows(); }; $('#ts').onchange = (e) => { TF.st = e.target.value; tRows(); }; $('#ta').onchange = (e) => { TF.arch = e.target.checked; tRows(); };
  tRows();
}
function tRows() {
  const q = TF.q.trim().toLowerCase(), F = { '': () => true, ask: g => g.chat.t, sent: g => sentOf(g).length, fix: g => RCH.some(c => (g.review[c] || {}).st === 'fix'), none: g => !RCH.some(c => g.review[c]), done: g => g.passed === 5 }[TF.st];
  const list = TD.groups.filter(g => (TF.arch || g.status !== ARCH) && (!q || `${g.name} ${g.cls} ${g.members} ${g.title}`.toLowerCase().includes(q)) && F(g)).sort((a, b) => a.name.localeCompare(b.name, 'th', { numeric: true }));
  $('#tw').innerHTML = list.length ? `<table class="tt"><thead><tr><th>กลุ่ม</th>${RCH.map(c => `<th>${chShort(c)}</th>`).join('')}<th>กรอกทั้งเล่ม</th><th class="num">คะแนนรวม</th><th></th></tr></thead><tbody>${list.map(g => {
    const pc = Math.round(stepsOf(g) / STEPS * 100);
    return `<tr><td><button class="gname" data-g="${g.id}">${esc(g.name)}</button>${g.status === ARCH ? ' <span class="tag">เก็บแล้ว</span>' : ''}<small>${esc(g.cls)} · ${esc(g.members)}</small><small>${esc(g.title || 'ยังไม่ตั้งชื่อโครงการ')}</small><small>แก้ไข ${esc(g.updated)}</small>${pinBtn(g)}</td>${RCH.map(c => `<td data-l="${chShort(c)}">${chip(g, c)}</td>`).join('')}
      <td data-l="ทั้งเล่ม"><div class="mini"><i style="width:${pc}%"></i></div>${pc}%</td><td class="num" data-l="คะแนน">${g.score}</td><td class="ract"><button class="btn sm" data-g="${g.id}">ดูและแก้ไข</button><button class="btn sm ghost" data-chat="${g.id}">${g.chat.t ? 'ตอบคำถาม' : 'แชท'}</button></td></tr>`; }).join('')}</tbody></table>` : `<p style="padding:20px">${TD.groups.length ? 'ไม่มีกลุ่มที่ตรงกับตัวกรอง' : 'ยังไม่มีกลุ่ม ส่งลิงก์หน้านี้ให้นักเรียนตั้งกลุ่มได้เลย'}</p>`;
}
/** รหัสกลุ่มปิดไว้ก่อน กดแล้วจึงแสดง กันคนข้างหลังเห็นตอนฉายจอ */
const pinBtn = (g) => `<button class="lnk pinb" data-pin="${g.id}">ดูรหัสกลุ่ม</button>`;
const NOPIN = 'ยังไม่มีรหัสให้ดู';
function chip(g, c) {
  const r = g.review[c], n = g.done[c] || 0, m = c === 'all' ? 0 : LEVELS[LV(c)].cards.length;
  return `<button class="chip ${r ? r.st : n ? 'go' : ''}" data-rv="${g.id}|${c}" aria-label="${esc(g.name)} ${esc(STAGE_META[c].short)}">${r ? { sent: 'รอตรวจ', pass: 'ผ่าน', fix: 'ให้แก้' }[r.st] + (r.score !== '' && r.score != null ? ` ${esc(r.score)}` : '') : m ? `${n}/${m}` : 'ยังไม่ส่ง'}</button>`;
}

// ---------- ตรวจงาน ----------
function reviewDlg(g, c) {
  const r = g.review[c], fs = g.files.filter(f => f.ch === c);
  openDlg(`<h2>${esc(g.name)}: ${STAGE_META[c].short}</h2><p class="mut">${esc(g.title)}</p>
  <div class="dact" style="margin:0 0 10px"><button class="btn" id="rpdf">ดู PDF ล่าสุด</button><button class="btn ghost" id="redit">แก้ไขข้อมูล</button><button class="btn ghost" id="rchat">แนะนำในแชท</button></div>
  ${fs.length ? `<ul class="flist">${fs.map(f => `<li><span class="n">${esc(f.name)}<small>${esc(f.at)}${f.auto ? (f.pdf ? ' · อัปเดตเอง' : ' · ไฟล์จากระบบ') : ' · ไฟล์แนบ'}</small></span><a class="btn sm ghost" href="https://drive.google.com/file/d/${esc(f.id)}/view">เปิดใน Drive</a></li>`).join('')}</ul>` : ''}
  ${g.quiz[c] ? `<p>ผลสู้บอส: ดีที่สุด ${g.quiz[c].best}/5 (${g.quiz[c].tries} ครั้ง)</p>` : ''}
  ${r ? `<p><span class="tag ${r.st}">${RV[r.st]}</span> ${esc(r.at)} · ส่งครั้งที่ ${r.n}</p>
  <label class="f"><span>คะแนน (0–100 เว้นว่างได้)</span><input id="rs" inputmode="decimal" value="${esc(r.score ?? '')}"></label><label class="f"><span>ความเห็นถึงนักเรียน</span><small>เด้งเข้าแชทของกลุ่มทันที</small><textarea id="rn" rows="4" placeholder="บอกจุดที่ดี และจุดที่ต้องแก้ให้ชัด">${esc(r.note || '')}</textarea></label><p id="rm" role="alert"></p>
  <div class="dact"><button class="btn ok" data-do="pass">ให้ผ่าน</button><button class="btn" data-do="fix">ให้แก้ไข</button><button class="btn ghost" data-close>ปิด</button></div>` : `<p class="note">กลุ่มนี้ยังไม่ได้ส่งส่วนนี้ให้ตรวจ จะให้คะแนนได้เมื่อนักเรียนกดส่ง</p><div class="dact"><button class="btn ghost" data-close>ปิด</button></div>`}`);
  $('#rpdf').onclick = () => VIEW.group(g, 'T:' + TK, c);
  $('#redit').onclick = (e) => editGroup(g.id, aboutView(c), e.target);
  $('#rchat').onclick = () => { dlg.close(); nav({ tab: 'msg', id: g.id }); ABOX.set(c); };
  $$('[data-do]', dlg).forEach(b => { b.onclick = async () => {
    $$('[data-do]', dlg).forEach(x => { x.disabled = true; });
    try { await run('reviewChapter', TK, g.id, c, b.dataset.do, $('#rs').value.trim(), $('#rn').value); dlg.close(); toast('บันทึกผลตรวจ และส่งเข้าแชทของกลุ่มแล้ว'); openAdmin(); }
    catch (e) { bad('#rm', e); $$('[data-do]', dlg).forEach(x => { x.disabled = false; }); }
  }; });
}
/** เข้าไปแก้เนื้อหาในเล่มของกลุ่ม ใช้หน้ากรอกเดียวกับนักเรียน */
async function editGroup(id, at, btn) {
  if (btn) btn.disabled = true;
  try { const k = 'T:' + TK, r = await run('openGroup', id, k); if (dlg.open) dlg.close(); ADMINLIVE.stop(); if (ABOX) { ABOX.dead = true; ABOX = null; } enter(r, k, true, at.name === 'hub' ? { name: 'level', lv: at.lv, card: 0 } : at); }
  catch (e) { toast(errText(e), 6000); if (btn) btn.disabled = false; }
}

// ---------- หน้าของกลุ่ม ----------
function chapterRows(g) {
  return [...LEVELS.map(L => L.id), 'all'].map(c => {
    const r = g.review[c], L = LEVELS[LV(c)], n = L ? Math.min(L.cards.length, g.done[c] || 0) : 0, m = L ? L.cards.length : 0, q = g.quiz[c], pdf = L ? L.part || 'front' : 'all';
    return `<div class="crow"><div class="cinfo"><b>${esc(STAGE_META[c].short)}</b>${m ? `<div class="mini"><i style="width:${n / m * 100}%"></i></div>` : ''}<small>${m ? `กรอกแล้ว ${n}/${m} ขั้น` : 'ทั้งเล่ม'}${q ? ` · บอส ${q.best}/5` : ''}${r && r.note ? ` · ความเห็น: ${esc(r.note.length > 70 ? r.note.slice(0, 70) + '…' : r.note)}` : ''}</small></div>
      <div class="cst">${r ? `<span class="tag ${r.st}">${{ sent: 'รอตรวจ', pass: 'ผ่าน', fix: 'ให้แก้ไข' }[r.st]}</span>${r.score !== '' && r.score != null ? `<b>${esc(r.score)} คะแนน</b>` : ''}` : RCH.includes(c) ? '<span class="tag">ยังไม่ส่ง</span>' : ''}</div>
      <div class="cbtn">${r ? `<button class="btn sm ${r.st === 'sent' ? '' : 'ghost'}" data-rv="${g.id}|${c}">${r.st === 'sent' ? 'ตรวจ' : 'แก้ผลตรวจ'}</button>` : ''}<button class="btn sm ghost" data-gpdf="${pdf}">ดู PDF</button>${L ? `<button class="btn sm ghost" data-edit="${c}">แก้ไข</button>` : ''}<button class="btn sm ghost" data-advise="${c}">แนะนำ</button></div></div>`; }).join('');
}
function groupHead(g) { return `${esc(g.cls)} · ${esc(g.title || 'ยังไม่ตั้งชื่อโครงการ')} · กรอกแล้ว ${Math.round(stepsOf(g) / STEPS * 100)}% · คะแนนรวม ${g.score} · แก้ไขล่าสุด ${esc(g.updated)}`; }
const pinNow = (g) => g.pin ? `<p class="pinnow">รหัสที่ใช้อยู่ <b class="bigpin">${esc(g.pin)}</b></p><p class="mut">นักเรียนลืมรหัส บอกรหัสนี้ได้เลย</p>` : `<p class="note"><b>${NOPIN}</b> กลุ่มนี้ตั้งก่อนมีระบบดูรหัส รหัสจะขึ้นเองเมื่อนักเรียนเข้ากลุ่มครั้งถัดไป ถ้านักเรียนลืมรหัส ให้ตั้งใหม่ด้านล่าง</p>`;
function groupView() {
  const g = grp(AV.id), arch = g.status === ARCH;
  $('#abody').innerHTML = `<div class="lhead"><button class="btn ghost sm" data-tab="home">‹ ภาพรวม</button><h2>${esc(g.name)}</h2>${arch ? '<span class="tag">เก็บแล้ว</span>' : ''}</div><p class="mut" id="ghead">${groupHead(g)}</p>
  <div class="agrid"><div>
    <section class="panel"><h3>ผลและข้อมูลแต่ละบท</h3><div id="gch">${chapterRows(g)}</div></section>
    <section class="panel"><h3>ข้อมูลกลุ่ม</h3><div id="ginfo"><p class="mut">กำลังโหลด…</p></div></section>
    <section class="panel"><h3>รหัสเข้ากลุ่ม</h3><div id="pnow">${pinNow(g)}</div><p class="mut" style="margin-top:12px">ตั้งรหัสใหม่ให้กลุ่มนี้ รหัสเดิมจะใช้ไม่ได้ทันที</p><form id="pf" class="inl"><input id="pin" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="ตัวเลข 4–6 หลัก" aria-label="รหัสกลุ่มใหม่"><button class="btn">ตั้งรหัสนี้</button><button type="button" class="btn ghost" id="prnd">สุ่มให้</button></form><div id="pm" role="status"></div></section>
    <section class="panel"><h3>จัดการกลุ่ม</h3><div class="dact" style="margin-top:6px"><a class="btn ghost" href="${esc(g.url)}">โฟลเดอร์ใน Drive</a><button class="btn ghost" id="garch">${arch ? 'นำกลับมาใช้งาน' : 'เก็บกลุ่ม (ซ่อนจากหน้าแรก ไม่ลบงาน)'}</button></div></section>
  </div><section class="panel chatp"><h3>แชทกับกลุ่มนี้</h3><div id="gchat"></div></section></div>`;
  ABOX = adminBox($('#gchat'), g.id); ABOX.load();
  loadInfo(g);
  const setPin = async (want, b) => { b.disabled = true; try { const p = await run('resetPin', TK, g.id, want); g.pin = p; $('#pin').value = ''; $('#pnow').innerHTML = pinNow(g); $('#pm').innerHTML = '<p class="note">เปลี่ยนรหัสแล้ว บอกรหัสด้านบนกับนักเรียนได้เลย</p>'; } catch (e) { bad('#pm', e); } b.disabled = false; };
  $('#pf').onsubmit = (e) => { e.preventDefault(); const v = $('#pin').value.trim(); if (!/^\d{4,6}$/.test(v)) return bad('#pm', 'รหัสกลุ่มต้องเป็นตัวเลข 4–6 หลัก'); setPin(v, $('#pf .btn')); };
  $('#prnd').onclick = (e) => setPin('', e.target);
  $('#garch').onclick = async (e) => { e.target.disabled = true; try { await run('archiveGroup', TK, g.id, !arch); toast(arch ? 'นำกลุ่มกลับมาแล้ว' : 'เก็บกลุ่มแล้ว'); openAdmin({ tab: 'home' }); } catch (er) { toast(errText(er)); e.target.disabled = false; } };
}
async function loadInfo(g) {
  let r; const at = AV;
  try { r = await run('openGroup', g.id, 'T:' + TK); } catch (e) { if (AV === at) bad('#ginfo', e); return; }
  if (AV !== at || !$('#ginfo')) return;
  const C = r.data.cover, row = (m, i) => `<div class="mrow" data-i="${i}"><input aria-label="ชื่อสมาชิก" maxlength="80" value="${esc(m.name)}"><button type="button" class="ic" data-mdel aria-label="ลบสมาชิก" title="ลบสมาชิก">✕</button></div>`;
  $('#ginfo').innerHTML = `<form id="gf"><div class="g2"><label class="f"><span>ชื่อกลุ่ม</span><input id="gfN" maxlength="60" value="${esc(r.me.name)}"></label><label class="f"><span>ระดับชั้น/ห้อง</span><input id="gfC" maxlength="30" value="${esc(r.me.cls)}"></label></div>
    <label class="f"><span>ชื่อโครงการ (ภาษาไทย)</span><textarea id="gfT" rows="2" maxlength="300">${esc(C.titleTh)}</textarea></label><div class="f"><span>สมาชิก</span><div id="gfM">${(C.members || []).map(row).join('')}</div><button type="button" class="btn sm ghost" id="gfA" style="align-self:start">เพิ่มสมาชิก</button></div>
    <p id="gfE" role="alert"></p><button class="btn gold">บันทึกข้อมูลกลุ่ม</button></form>`;
  $('#gfA').onclick = () => { if ($$('.mrow').length >= 10) return toast('ใส่สมาชิกได้ไม่เกิน 10 คน'); $('#gfM').insertAdjacentHTML('beforeend', row({ name: '' }, -1)); $('.mrow:last-child input').focus(); };
  $('#gfM').onclick = (e) => { const b = e.target.closest('[data-mdel]'); if (b && sure(b)) b.closest('.mrow').remove(); };
  $('#gf').onsubmit = async (e) => {
    e.preventDefault(); const b = $('#gf .btn.gold'); b.disabled = true; b.textContent = 'กำลังบันทึก…';
    try {
      await run('updateGroup', TK, g.id, { name: $('#gfN').value, cls: $('#gfC').value, title: $('#gfT').value, members: $$('.mrow').map(x => ({ i: +x.dataset.i, name: $('input', x).value })) }, r.me.rev);
      toast('บันทึกข้อมูลกลุ่มแล้ว'); openAdmin();
    } catch (er) { bad('#gfE', er); b.disabled = false; b.textContent = 'บันทึกข้อมูลกลุ่ม'; }
  };
}

// ---------- ข้อความ ----------
function adminBox(el, id) {
  const B = chatBox(el, { id, key: () => 'T:' + TK, admin: true, jump: (a) => editGroup(id, aboutView(a)), changed: (c) => { const g = TD && grp(id); if (!g) return; g.chat = c; const n = live().filter(x => x.chat.t).length, b = $('#navN'); if (b) { b.hidden = !n; b.textContent = n; } if (AV.tab === 'msg') { inbox(); const d = $('#cdone'); if (d) d.hidden = !c.t; } } });
  return B;
}
function inbox() {
  const list = live().sort((a, b) => !!b.chat.t - !!a.chat.t || chatTime(b) - chatTime(a) || a.name.localeCompare(b.name, 'th', { numeric: true }));
  $('#ibox').innerHTML = list.length ? list.map(g => `<button class="ib" data-chat="${g.id}" ${g.id === AV.id ? 'aria-current="true"' : ''}><b>${esc(g.name)}</b>${g.chat.t ? `<i class="cnt">${g.chat.t}</i>` : ''}<small>${g.chat.n ? `${{ 'นักเรียน': '', 'แอดมิน': 'คุณ: ', 'ผลตรวจ': 'ผลตรวจ: ' }[g.chat.who] || ''}${esc(g.chat.last)}` : 'ยังไม่มีข้อความ'}</small>${g.chat.n ? `<small>${g.chat.t ? 'รอคำตอบ · ' : ''}${esc(g.chat.at)}</small>` : ''}</button>`).join('') : '<p class="mut" style="padding:14px">ยังไม่มีกลุ่ม</p>';
}
const chatTime = (g) => { const m = /^(\d+)\/(\d+)\/(\d+) (\d+):(\d+)$/.exec(g.chat.at || ''); return m ? Date.UTC(m[3], m[2] - 1, m[1], m[4], m[5]) : 0; };
function msgView() {
  const g = AV.id && grp(AV.id);
  $('#abody').innerHTML = `<div class="ahead"><h2>ข้อความจากนักเรียน</h2><span class="mut">กลุ่มที่รอคำตอบอยู่บนสุด</span></div><div class="mgrid ${g ? 'has' : ''}"><div class="ibox" id="ibox"></div><section class="panel chatp">${g ? `<div class="mhead"><button class="btn sm ghost back" data-tab="msg">‹ ทุกกลุ่ม</button><h3>${esc(g.name)}</h3><button class="lnk" id="cdone" ${g.chat.t ? '' : 'hidden'}>ไม่ต้องตอบ</button><button class="btn sm ghost" data-g="${g.id}">ดูงานกลุ่มนี้</button></div><div id="gchat"></div>` : '<div class="cempty"><b>เลือกกลุ่มทางซ้าย</b><p>เพื่ออ่านคำถาม ตอบ หรือส่งคำแนะนำ</p></div>'}</section></div>`;
  inbox();
  if (!g) return;
  ABOX = adminBox($('#gchat'), g.id); ABOX.load().then(() => { if (ABOX) ABOX.end(); });
  $('#cdone').onclick = async (e) => { e.target.disabled = true; try { await run('chatDone', TK, g.id); await loadAdmin(); drawAdmin(); } catch (er) { toast(errText(er)); e.target.disabled = false; } };
}

// ---------- AI ช่วยคิด ----------
const AIM = { haiku: ['Haiku 5.5 ประหยัดสุด', 'ราว 0.02–0.05 บาทต่อครั้ง'], sonnet: ['Sonnet 5.6 ตัวกลาง', 'ราว 0.5–1 บาทต่อครั้ง ภาษาละเอียดกว่า'] };
function aiPanel() {
  const A = TD.ai; if (!A) return '';
  return `<section class="panel" id="aiPan" style="margin-top:22px"><h3>AI ช่วยคิด</h3><p>${A.has ? (A.on ? '<span class="tag pass">เปิดใช้อยู่</span>' : '<span class="tag">ปิดอยู่</span>') : '<span class="tag fix">ยังไม่ได้ใส่คีย์</span>'} วันนี้ใช้ ${A.today}/${A.cap} ครั้ง · เดือนนี้ ${A.month} ครั้ง ประมาณ $${A.usd.toFixed(A.usd < 1 ? 4 : 2)}</p>
  <p class="mut">นักเรียนใช้ได้หัวข้อละ ${A.max} ครั้งต่อกลุ่มต่อวัน คำตอบทั้งหมดดูย้อนหลังได้ในแท็บ “ประวัติ AI” ของฐานข้อมูล</p>
  <form id="aiF"><label class="f"><span>คีย์ Claude API</span><small>สร้างได้ที่ <a href="https://platform.claude.com/keys/api-keys" target="_blank" rel="noopener">หน้า API keys ของ Claude Console</a> วางครั้งเดียว ระบบเก็บไว้และไม่แสดงอีก ห้ามส่งคีย์ให้ใคร</small><input id="aiKy" type="password" autocomplete="off" spellcheck="false" placeholder="${A.has ? 'มีคีย์แล้ว เว้นว่าง = ใช้คีย์เดิม' : 'sk-ant-…'}"></label>
  <fieldset class="qz" style="margin:0"><legend>โมเดล</legend>${Object.entries(AIM).map(([k, v]) => `<label class="opt"><input type="radio" name="aiMd" value="${k}" ${A.model === k ? 'checked' : ''}><span><b>${v[0]}</b><br><small class="mut">${v[1]}</small></span></label>`).join('')}</fieldset>
  <div class="g2"><label class="f"><span>ใช้ได้ทั้งระบบต่อวัน (ครั้ง)</span><input id="aiCp" inputmode="numeric" value="${A.cap}"></label><label class="chk"><input type="checkbox" id="aiOnB" ${A.on ? 'checked' : ''}> เปิดให้นักเรียนใช้</label></div>
  <div class="dact"><button class="btn gold">บันทึก AI</button><button type="button" class="btn ghost" id="aiTs" ${A.has ? '' : 'disabled'}>ทดสอบ AI</button>${A.has ? '<button type="button" class="btn ghost" id="aiDr">ลบคีย์</button>' : ''}</div><div id="aiMg" role="status"></div></form></section>`;
}
function aiBind() {
  if (!TD.ai) return;
  const redo = (msg) => { $('#aiPan').outerHTML = aiPanel(); aiBind(); $('#aiMg').innerHTML = `<p class="note">${esc(msg)}</p>`; };
  const save = async (b, drop) => { b.disabled = true; try { TD.ai = await run('aiSetup', TK, { key: drop ? '' : $('#aiKy').value.trim(), model: ($('[name=aiMd]:checked') || {}).value, cap: $('#aiCp').value, on: $('#aiOnB').checked, drop }); redo(drop ? 'ลบคีย์แล้ว นักเรียนกลับไปใช้วิธีคัดลอกคำสั่ง' : 'บันทึกแล้ว กด “ทดสอบ AI” เพื่อดูว่าใช้ได้จริง'); } catch (e) { bad('#aiMg', e); b.disabled = false; } };
  $('#aiF').onsubmit = (e) => { e.preventDefault(); save($('#aiF .btn.gold')); };
  if ($('#aiDr')) $('#aiDr').onclick = (e) => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'กดอีกครั้งเพื่อลบคีย์'; return; } save(b, true); };
  $('#aiTs').onclick = async (e) => { const b = e.target; b.disabled = true; $('#aiMg').innerHTML = '<p class="mut">กำลังถาม AI…</p>'; try { const r = await run('aiTest', TK); TD.ai = r.ai; redo('ใช้ได้แล้ว AI ตอบว่า: ' + r.text); } catch (er) { bad('#aiMg', er); b.disabled = false; } };
}

// ---------- ตั้งค่า ----------
function setView() {
  const S = TD.settings, val = (k) => esc(S[k] || ''), inp = (k, a = '') => `<label class="f"><span>${k}</span><input ${a} data-s="${k}" value="${val(k)}"></label>`;
  $('#abody').innerHTML = `<div class="ahead"><h2>ตั้งค่า</h2></div><form id="sf"><section class="panel"><h3>ประกาศและกำหนดส่ง</h3><label class="f"><span>ประกาศจากครู</span><small>ขึ้นบนแผนที่ของทุกกลุ่ม</small><textarea data-s="ประกาศจากครู" rows="2">${val('ประกาศจากครู')}</textarea></label>
  <div class="g3">${['กำหนดส่งบทที่ 1', 'กำหนดส่งบทที่ 2', 'กำหนดส่งบทที่ 3', 'กำหนดส่งบทที่ 4', 'กำหนดส่งบทที่ 5', 'กำหนดส่งเล่มสมบูรณ์'].map(k => inp(k, 'type="date"')).join('')}</div></section>
  <section class="panel"><h3>ข้อมูลที่ใช้กับกลุ่มใหม่</h3><div class="g2">${['ชื่อวิทยาลัย', 'สาขาวิชา', 'ครูที่ปรึกษา', 'ตำแหน่งครูที่ปรึกษา', 'ภาคเรียน', 'ปีการศึกษา'].map(k => inp(k)).join('')}
  <label class="f"><span>เปิดรับกลุ่มใหม่</span><select data-s="เปิดรับกลุ่มใหม่"><option ${S['เปิดรับกลุ่มใหม่'] !== 'ปิด' ? 'selected' : ''}>เปิด</option><option ${S['เปิดรับกลุ่มใหม่'] === 'ปิด' ? 'selected' : ''}>ปิด</option></select></label>${inp('ลิงก์วิดีโอสอนใช้งาน', 'type="url" placeholder="https://…"')}${inp('ลิงก์สำหรับส่งนักเรียน', 'type="url" placeholder="เว้นว่าง = ลิงก์ตรงของ Google"')}</div></section>
  <p id="sm" role="alert"></p><button class="btn gold big">บันทึกการตั้งค่า</button></form>
  <section class="panel" style="margin-top:22px"><h3>PIN แอดมิน</h3><p class="mut">ใช้เข้าหน้านี้จากเครื่องที่ไม่ได้เข้าสู่ระบบด้วยบัญชี Google เจ้าของ ห้ามบอกนักเรียน</p>${TD.adminPin ? '<p class="pinnow" id="apin"><button type="button" class="btn sm ghost" id="apb">ดู PIN ที่ใช้อยู่</button></p>' : ''}<form id="cf" class="inl">${OWNER ? '' : '<input id="cO" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="PIN เดิม" aria-label="PIN เดิม">'}<input id="cN" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="PIN ใหม่ ตัวเลข 4 ตัว" aria-label="PIN ใหม่"><button class="btn">เปลี่ยน PIN</button></form><div id="cm" role="status"></div></section>${aiPanel()}`;
  aiBind();
  $('#sf').onsubmit = async (e) => { e.preventDefault(); const b = $('#sf .btn.gold'); b.disabled = true; $('#sm').textContent = ''; try { TD.settings = SET = await run('saveSettings', TK, Object.fromEntries($$('[data-s]', TEACH).map(x => [x.dataset.s, x.value]))); toast('บันทึกการตั้งค่าแล้ว'); } catch (er) { bad('#sm', er); } b.disabled = false; };
  if ($('#apb')) $('#apb').onclick = () => { $('#apin').innerHTML = `PIN ที่ใช้อยู่ <b class="bigpin">${esc(TD.adminPin)}</b>`; };
  $('#cf').onsubmit = async (e) => { e.preventDefault(); const b = $('#cf .btn'), nw = $('#cN').value.trim(); if (!/^\d{4}$/.test(nw)) return bad('#cm', 'PIN แอดมินต้องเป็นตัวเลข 4 ตัว'); b.disabled = true; try { await run('setAdminCode', TK, OWNER ? '' : $('#cO').value, nw); if (TD.adminPin) { TD.adminPin = nw; $('#apin').innerHTML = `PIN ที่ใช้อยู่ <b class="bigpin">${esc(nw)}</b>`; } $('#cf').reset(); $('#cm').innerHTML = '<p class="note">เปลี่ยน PIN แอดมินแล้ว ครั้งต่อไปใช้ PIN ใหม่</p>'; } catch (er) { bad('#cm', er); } b.disabled = false; };
}

// ---------- ข้อมูลใหม่เด้งเอง ----------
const ADMINLIVE = (() => {
  let t = 0, sig = null, busy = false;
  async function tick() {
    if (!TK || !TD || TEACH.hidden || document.hidden || busy) return;
    busy = true;
    try {
      const s = await run('adminLive', TK); if (TEACH.hidden) return;
      if (sig !== null && s !== sig) {
        const old = Object.fromEntries(TD.groups.map(g => [g.id, g.chat.n])), at = AV; await loadAdmin(); if (TEACH.hidden) return;
        const ask = live().filter(g => g.chat.who === 'นักเรียน' && g.chat.n > (old[g.id] || 0));
        if (ask.length) toast(`${ask[0].name} ถามว่า “${ask[0].chat.last}”${ask.length > 1 ? ` และอีก ${ask.length - 1} กลุ่ม` : ''}`, 7000);
        if (AV === at) soft();
      }
      sig = s;
    } catch (e) { if (/หมดเวลา/.test(errText(e))) { stop(); TK = null; TD = null; if (dlg.open) dlg.close(); show('gate'); toast(errText(e), 6000); } } finally { busy = false; }
  }
  /** อัปเดตเฉพาะส่วนที่เปลี่ยน ไม่ล้างสิ่งที่กำลังพิมพ์ */
  function soft() {
    const n = live().filter(g => g.chat.t).length, b = $('#navN'); if (b) { b.hidden = !n; b.textContent = n; }
    if (AV.tab === 'home') { if (document.activeElement === $('#tq')) tRows(); else { const y = scrollY; homeView(); scrollTo(0, y); } }
    if (AV.tab === 'msg') inbox();
    if (AV.tab === 'group') { const g = grp(AV.id); if (g) { $('#gch').innerHTML = chapterRows(g); $('#ghead').textContent = ''; $('#ghead').innerHTML = groupHead(g); $('#pnow').innerHTML = pinNow(g); } }
    if (ABOX) ABOX.load();
  }
  const stop = () => clearInterval(t);
  return { start() { stop(); sig = null; tick(); t = setInterval(tick, 15000); }, stop };
})();

TEACH.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t || !TD) return;
  const D = t.dataset;
  if (D.tab) return nav({ tab: D.tab });
  if (D.pin) { const g = grp(D.pin), on = t.classList.toggle('on'); t.textContent = on ? (g.pin ? 'รหัส ' + g.pin : NOPIN) : 'ดูรหัสกลุ่ม'; return; }
  if (D.f !== undefined) { TF.st = D.f; TF.q = ''; homeView(); return $('.filters').scrollIntoView({ behavior: 'smooth' }); }
  if (D.rv) { const [id, c] = D.rv.split('|'); return reviewDlg(grp(id), c); }
  if (D.g) return nav({ tab: 'group', id: D.g });
  if (D.chat) return nav({ tab: 'msg', id: D.chat });
  if (D.gpdf) return VIEW.group(grp(AV.id), 'T:' + TK, D.gpdf);
  if (D.edit) return editGroup(AV.id, { name: 'hub', lv: LV(D.edit) }, t);
  if (D.advise) return ABOX.set(D.advise);
  if (D.t === 'png') return sumPng(t);
  if (D.t === 'sum' || D.t === 'link') { aiCopy(D.t === 'sum' ? sumText() : share()).then(ok => toast(ok ? 'คัดลอกแล้ว วางใน LINE ได้เลย' : 'เครื่องนี้คัดลอกเองไม่ได้ กดค้างที่ข้อความเพื่อคัดลอก')); return; }
  if (D.t === 'out') { ADMINLIVE.stop(); if (ABOX) { ABOX.dead = true; ABOX = null; } TK = null; TD = null; AV = { tab: 'home' }; show('gate'); loadGate(); }
});
