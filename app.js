// ===== ไอคอน =====
const ICON = Object.fromEntries(Object.entries({
  flag: '<path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/>', bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.200v-.2c0-.8.4-1.500 1-2A6 6 0 0 0 12 3z"/>',
  books: '<path d="M4 4h4v16H4zM10 4h4v16h-4zM16.500 5l3.400-.8L22 19l-3.400.8z"/>', flask: '<path d="M9 3h6M10 3v6l-5.500 9A2 2 0 0 0 6.200 21h11.600a2 2 0 0 0 1.700-3L14 9V3M7.500 15h9"/>',
  chart: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>', check: '<path d="M6 3h12v18H6zM9 12l2.200 2.200L15.500 10"/>', heart: '<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1.500A4 4 0 0 1 20 9c0 6-8 11-8 11z"/>',
  mark: '<path d="M7 3h10v18l-5-4-5 4z"/>', cup: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4c0 3 1.500 5 4 5M16 6h4c0 3-1.500 5-4 5M12 14v4M8 21h8"/>',
}).map(([k, v]) => [k, `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${v}</svg>`]));
const bossSvg = (ch) => { const i = +ch.slice(2) - 1, c = ['#8a4fbf', '#2f9e6e', '#d9702a', '#c23a56', '#4a6fb5'][i], horn = i % 2 ? 'M52 52 34 18l34 20M148 52l18-34-34 20' : 'M60 44 44 12l32 18M140 44l16-32-32 18';
  return `<svg viewBox="0 0 200 180" role="img" aria-label="บอส"><path d="${horn}" fill="#f3d9a4"/><path d="M100 28c50 0 74 34 74 76 0 22 6 34 12 50-14 6-22-6-32-4-8 2-10 16-24 14-12-2-16-12-30-12s-18 10-30 12c-14 2-16-12-24-14-10-2-18 10-32 4 6-16 12-28 12-50 0-42 24-76 74-76z" fill="${c}"/><circle cx="76" cy="84" r="15" fill="#fff"/><circle cx="126" cy="84" r="15" fill="#fff"/><circle cx="80" cy="87" r="7"/><circle cx="121" cy="87" r="7"/><path d="M58 64l30 8M144 64l-30 8" stroke="#1b0b0b" stroke-width="6" stroke-linecap="round"/><path d="M68 118h66l-8 14-9-10-9 12-9-12-9 12-9-12-8 8z" fill="#fff"/></svg>`; };

// ===== เหรียญ และความคืบหน้า =====
const REVIEW = { ch1: 1, ch2: 1, ch3: 1, ch4: 1, ch5: 1, all: 1 }; // ส่วนที่ต้องส่งครูตรวจ
const STEPS = LEVELS.reduce((a, L) => a + L.cards.length, 0);
function badges() {
  const st = (id) => levelScore(LEVELS[LV(id)]).stars === 3, passed = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5'].filter(k => (G.review[k] || {}).st === 'pass').length;
  return [['ตั้งทีม', 'ทำด่านทีมและปกครบ', st('cover')], ['นักสืบงานวิจัย', 'เพิ่มงานวิจัย 3 เรื่อง', state.ch2.research.filter(r => has(r.text) && !/\.\.\./.test(r.text)).length >= 3],
    ['นักสถิติ', 'ทำบทที่ 4 ครบ', st('ch4')], ['ผู้พิชิตบอส', 'ชนะบอสครบ 5 บท', ['ch1', 'ch2', 'ch3', 'ch4', 'ch5'].every(k => (G.quiz[k] || {}).best >= 4)],
    ['ก้าวแรกผ่านแล้ว', 'ครูให้ผ่าน 1 บท', passed >= 1], ['ครบ 5 บท', 'ครูให้ผ่านทั้ง 5 บท', passed === 5], ['เล่มสมบูรณ์', 'ครูให้ผ่านทั้งเล่ม', (G.review.all || {}).st === 'pass']];
}
function hud() {
  if (!G) return;
  $('#gName').textContent = G.name;
  $('#gSteps').textContent = `ทำแล้ว ${LEVELS.reduce((a, L) => a + levelScore(L).d, 0)}/${STEPS} ขั้น`;
}

// ===== หน้าจอ =====
let view = { name: 'map' };
function go(v) { view = v; render(); scrollTo(0, 0); if (v.name !== 'level') PDFSYNC.queue(3000); HELPCHAT.moved(); }
function render() {
  const a = document.activeElement, keep = a && a.id && $('#view').contains(a) ? { id: a.id, s: a.selectionStart, e: a.selectionEnd } : null;
  const v = $('#view');
  v.innerHTML = { map: mapView, level: levelView, hub: hubView, boss: bossView, final: finalView }[view.name]();
  if (G.admin) v.insertAdjacentHTML('afterbegin', `<p class="adminbar"><b>โหมดแอดมิน</b> กำลังแก้ข้อมูลของกลุ่ม “${esc(G.name)}” ระบบบันทึกให้อัตโนมัติ</p>`);
  calc(); hud(); lazyImages(); document.body.dataset.v = view.name;
  if (keep) { const el = document.getElementById(keep.id); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(keep.s, keep.e); } catch { /* ช่องชนิดนี้ไม่มีเคอร์เซอร์ */ } } }
}
const dueKey = (id) => id === 'all' ? 'กำหนดส่งเล่มสมบูรณ์' : 'กำหนดส่งบทที่ ' + id.slice(2);
function dueTag(id) {
  const d = SET[dueKey(id)], r = G.review[id];
  if (!REVIEW[id] || !/^\d{4}-\d\d-\d\d$/.test(d || '') || (r && r.st !== 'fix')) return '';
  const [y, m, dd] = d.split('-').map(Number), left = Math.ceil((new Date(y, m - 1, dd, 23, 59) - Date.now()) / 864e5) - 1;
  const th = new Date(y, m - 1, dd).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
  return left < 0 ? `<span class="tag late">เลยกำหนด ${th}</span>` : `<span class="tag ${left <= 7 ? 'soon' : ''}">ส่งภายใน ${th}${left === 0 ? ' (วันนี้)' : left <= 7 ? ` (อีก ${left} วัน)` : ''}</span>`;
}
const RV = { sent: 'รอครูตรวจ', pass: 'ครูให้ผ่าน', fix: 'ครูให้แก้ไข' };
const rvTag = (id) => { const r = G.review[id]; return r ? `<span class="tag ${r.st}">${RV[r.st]}</span>` : ''; };
function nextStep() {
  if (aiOn() && !aiKnows() && !has(state.cover.titleTh)) return { t: 'เริ่มง่าย ๆ เล่างานฝึกงานสั้น ๆ', d: 'ตอบ 2–3 ข้อครั้งเดียว แล้วให้ AI ช่วยร่างได้ทุกช่อง', b: 'เริ่มเลย', a: 'data-brief' };
  for (const k of Object.keys(REVIEW)) if ((G.review[k] || {}).st === 'fix') return { t: `ครูให้แก้ไข ${STAGE_META[k].short}`, d: G.review[k].note, b: 'ดูและแก้ไข', a: k === 'all' ? 'data-final' : `data-hub="${LV(k)}"` };
  for (let i = 0; i < LEVELS.length; i++) {
    const L = LEVELS[i], s = levelScore(L);
    if (s.d < s.n) { const c = L.cards.findIndex((_, j) => !cardDone(L, j)); return { t: `ด่าน ${i + 1}: ${STAGE_META[L.id].short}`, d: `ขั้นต่อไป: ${L.cards[c].t}`, b: s.d ? 'ทำต่อ' : 'เริ่มด่านนี้', a: `data-go="${i},${c}"` }; }
    if (REVIEW[L.id] && !G.review[L.id]) return { t: `ด่าน ${i + 1}: ${STAGE_META[L.id].short}`, d: 'กรอกครบแล้ว เหลือสู้บอสและส่งครูตรวจ', b: 'ไปส่งงาน', a: `data-hub="${i}"` };
  }
  if ((G.review.all || {}).st === 'pass') return { t: 'ภารกิจสำเร็จทั้งเล่ม', d: 'ครูให้ผ่านเล่มสมบูรณ์แล้ว ดาวน์โหลดไฟล์ไปพิมพ์ได้เลย', b: 'เปิดไฟล์เล่ม', a: 'data-final' };
  return { t: 'ด่านสุดท้าย: รวมเล่มสมบูรณ์', d: G.review.all ? 'ส่งเล่มแล้ว รอครูตรวจ' : 'กรอกครบทุกด่านแล้ว ตรวจทั้งเล่มและส่งครู', b: 'ไปรวมเล่ม', a: 'data-final' };
}
function mapView() {
  const n = nextStep(), firstOpen = LEVELS.findIndex(L => levelScore(L).d < L.cards.length);
  const order = [0, 1, 2, 5, 4, 3, 6, 7, 8], dir = ['R', 'R', 'D', 'L', 'L', 'D', 'R', 'R', 'end'];
  const node = (i) => {
    const last = i === LEVELS.length, id = last ? 'all' : LEVELS[i].id, M = STAGE_META[id], s = last ? null : levelScore(LEVELS[i]), pass = (G.review[id] || {}).st === 'pass', full = s && s.d === s.n;
    return `<button class="lv ${dir[i]} ${i === firstOpen ? 'cur' : ''} ${pass ? 'pass' : full ? 'full' : s && s.d ? 'go' : ''} ${last ? 'end' : ''}" style="--o:${i}" ${last ? 'data-final' : `data-level="${i}"`}>
      <span class="no">${ICON[M.icon]}</span><b>${i + 1}. ${M.short}</b><span class="st">${last ? 'ตรวจทั้งเล่ม สร้างไฟล์ และส่งครู' : `${starsHtml(s.stars)} ${s.d}/${s.n} ขั้น`}</span>${rvTag(id) || dueTag(id) ? `<span class="tagrow" style="grid-column:1/3">${rvTag(id)} ${dueTag(id)}</span>` : ''}</button>`;
  };
  const B = badges(), pc = Math.round(LEVELS.reduce((x, L) => x + levelScore(L).d, 0) / STEPS * 100), nf = G.files.length;
  return `${has(SET['ประกาศจากครู']) ? `<p class="note"><b>ประกาศจากครู:</b> ${esc(SET['ประกาศจากครู'])}</p>` : ''}
  <div class="next"><div><h2>${esc(n.t)}</h2><p>${esc(n.d)}</p><div class="pbarx" role="img" aria-label="ทำแล้ว ${pc}%"><i style="width:${pc}%"></i></div><small>ทั้งเล่มเสร็จ ${pc}%</small></div><button class="btn gold big" ${n.a}>${n.b}</button></div>
  <div class="map">${order.map(node).join('')}</div>
  <details class="panel more"><summary>ไฟล์ของกลุ่ม ${nf ? nf + ' ไฟล์' : ''}</summary>${filesBox()}</details>
  <details class="panel more"><summary>เหรียญความสำเร็จ ${B.filter(b => b[2]).length}/${B.length}</summary><div class="badges">${B.map(b => `<div class="bdg ${b[2] ? 'on' : ''}"><b>${b[0]}</b>${b[2] ? 'ได้แล้ว' : b[1]}</div>`).join('')}</div></details>
  ${aiOn() && briefOk() ? '<p><button class="lnk" data-brief>แก้ข้อมูลที่เล่าให้ AI ฟัง</button></p>' : ''}`;
}
const isPdf = (f) => /\.pdf$/i.test(f.name);
function fileRow(f) {
  const see = f.pdf ? `<button class="btn sm" data-pdf="${esc(f.ch)}">ดู</button>` : isPdf(f) ? `<button class="btn sm" data-seefile="${esc(f.id)}">ดู</button>` : '';
  return `<li><span class="n">${esc(f.name)}<small>${esc(STAGE_META[f.ch] ? STAGE_META[f.ch].short : '')} · ${esc(f.at)}${f.pdf ? ' · อัปเดตเอง' : ''}</small></span>${see}<button class="btn sm ghost" data-dl="${esc(f.id)}">ดาวน์โหลด</button>${f.auto ? '' : `<button class="ic" aria-label="ลบไฟล์" title="ลบไฟล์" data-delfile="${esc(f.id)}">✕</button>`}</li>`;
}
function filesBox(ch) {
  const fs = G.files.filter(f => !ch || f.ch === ch).sort((a, b) => Object.keys(STAGE_META).indexOf(a.ch) - Object.keys(STAGE_META).indexOf(b.ch));
  return `<div class="panel files"><h3>${ch ? 'ไฟล์ของบทนี้' : 'ไฟล์ของกลุ่ม'}</h3>${fs.length ? `<ul class="flist">${fs.map(fileRow).join('')}</ul>` : '<p class="mut">ยังไม่มีไฟล์ เมื่อเริ่มกรอกข้อมูล ระบบทำ PDF ให้เอง ไฟล์ Word และไฟล์แนบก็เก็บแยกตามบทที่นี่</p>'}</div>`;
}
let GROUPS = [];
const head = (t) => `<div class="lhead"><button class="btn ghost sm" data-map>‹ แผนที่</button><h2>${t}</h2></div>`;
const dots = (L, on) => `<div class="dots">${L.cards.map((c, i) => `<button class="${i === on ? 'on' : ''} ${cardDone(L, i) ? 'ok' : ''}" data-card="${i}" title="${esc(c.t)}" aria-label="ขั้นที่ ${i + 1} ${esc(c.t)}">${i + 1}</button>`).join('')}<button class="${on < 0 ? 'on' : ''}" data-hub="${view.lv}">${REVIEW[L.id] ? 'บอสและส่งงาน' : 'สรุปด่าน'}</button></div>`;
/** ปุ่มไปต่อ: ทำขั้นนี้เสร็จแล้วเป็นสีทอง ยังไม่เสร็จก็ข้ามได้ */
const nextBtn = (L, i) => { const ok = cardDone(L, i), end = i === L.cards.length - 1; return `<button class="btn ${ok ? 'gold' : 'ghost'}" id="nextB" ${end ? `data-hub="${LV(L.id)}"` : `data-card="${i + 1}"`}>${ok ? (end ? 'เสร็จแล้ว ไปส่งงาน ›' : 'เสร็จแล้ว ไปต่อ ›') : 'ข้ามไปก่อน ›'}</button>`; };
function levelView() {
  const L = LEVELS[view.lv], i = view.card, c = L.cards[i], E = exampleOf(L, i), r = G.review[L.id];
  return `${head(`ด่าน ${view.lv + 1}: ${STAGE_META[L.id].short}`)}${dots(L, i)}
  ${r && r.st === 'fix' ? `<p class="warn"><b>ครูให้แก้:</b> ${esc(r.note)}</p>` : ''}${r && r.st === 'pass' ? '<p class="note">บทนี้ครูให้ผ่านแล้ว ถ้าแก้ไขเพิ่ม ให้สร้างไฟล์ Word ใหม่ด้วย</p>' : ''}
  <div class="card"><p class="stepn">ขั้นที่ ${i + 1} จาก ${L.cards.length}</p><h3>${c.t}</h3><p class="why">${c.why}</p><p class="warn" data-samplewarn ${isSample(L, i) ? '' : 'hidden'}>ขั้นนี้ยังเป็นข้อความตัวอย่าง แก้เป็นข้อมูลของกลุ่มเองก่อน จึงจะนับว่าทำเสร็จ</p><div class="howrow"><button type="button" class="lnk" data-ai="?">ไม่เข้าใจ ถาม AI วิธีทำ</button>${E ? ex(E) : ''}</div>${c.body()}</div>
  <div class="nav stick">${i ? `<button class="btn ghost" data-card="${i - 1}" aria-label="ย้อนกลับ">‹</button>` : '<button class="btn ghost" data-map aria-label="กลับแผนที่">‹</button>'}${nextBtn(L, i)}</div>`;
}
const quest = (ok, no, t, d, act) => `<div class="quest ${ok ? 'ok' : ''}"><span class="q">${ok ? '✓' : no}</span><div><b>${t}</b><p>${d}</p></div>${act || ''}</div>`;
/** สิ่งเดียวที่ควรทำต่อของด่านนี้ */
function hubNext(L, miss, q, r, nx) {
  const go1 = nx ? { b: `ไป${STAGE_META[nx.id].short} ›`, a: `data-level="${view.lv + 1}"` } : { b: 'ไปรวมเล่ม ›', a: 'data-final' };
  if (miss.length) return { t: `เหลืออีก ${miss.length} ขั้น`, d: miss[0][0].t, b: 'ทำต่อ', a: `data-card="${miss[0][1]}"` };
  if (!REVIEW[L.id] || G.admin) return { t: 'ด่านนี้ครบแล้ว', d: 'ไปด่านต่อไปได้เลย', ...go1 };
  if (r && r.st === 'pass') return { t: 'ครูให้ผ่านแล้ว', d: 'ไปด่านต่อไปได้เลย', ...go1 };
  if (r && r.st === 'fix') return { t: 'ครูให้แก้ไข', d: r.note || 'แก้แล้วกดส่งใหม่', b: 'แก้แล้ว ส่งใหม่', a: `data-submit="${L.id}"` };
  if (r) return { t: 'ส่งแล้ว รอครูตรวจ', d: 'ระหว่างรอ ทำด่านต่อไปได้เลย', ...go1 };
  if (!q || q.best < 4) return { t: 'เหลือสู้บอส 5 ข้อ', d: 'ตอบถูก 4 ข้อขึ้นไปจึงชนะ สู้ซ้ำได้', b: q ? 'สู้อีกครั้ง' : 'สู้บอส', a: `data-boss="${L.id}"` };
  return { t: 'พร้อมส่งครูแล้ว', d: 'กดครั้งเดียว ระบบทำไฟล์และส่งให้', b: 'ส่งครู', a: `data-submit="${L.id}"` };
}
function hubView() {
  const L = LEVELS[view.lv], id = L.id, s = levelScore(L), miss = L.cards.map((c, i) => [c, i]).filter(([, i]) => !cardDone(L, i)), r = G.review[id], q = G.quiz[id], nx = LEVELS[view.lv + 1], ad = G.admin;
  const doc = G.files.find(f => f.ch === id && f.auto && !f.pdf), pp = L.part || 'front', H1 = hubNext(L, miss, q, r, nx), un = (t) => H1.a.startsWith(t);
  let n = 1;
  return `${head(`ด่าน ${view.lv + 1}: ${STAGE_META[id].short}`)}
  <div class="next"><div><h2>${esc(H1.t)}</h2><p>${esc(H1.d)}</p></div><button class="btn gold big" ${H1.a}>${esc(H1.b)}</button></div><p class="status" id="mkst" role="status"></p>
  <div class="card">${quest(s.d === s.n, n++, `กรอกข้อมูล ${s.d}/${s.n} ขั้น ${starsHtml(s.stars)}`, miss.length ? `ยังขาด ${miss.map(([c, i]) => `<button class="lnk" data-card="${i}">${esc(c.t)}</button>`).join(' · ')}` : `ครบทุกขั้นแล้ว <button class="lnk" data-card="0">เปิดแก้ไข</button>`)}
  ${REVIEW[id] ? quest(q && q.best >= 4, n++, 'สู้บอสประจำบท', q ? `ดีที่สุด ${q.best}/5 ข้อ สู้ไปแล้ว ${q.tries} ครั้ง` : 'ตอบ 5 ข้อ ถูก 4 ข้อขึ้นไปจึงชนะ สู้ซ้ำได้', ad || un('data-boss') ? '' : `<button class="btn ghost" data-boss="${id}">${q ? 'สู้อีกครั้ง' : 'สู้บอส'}</button>`) : ''}
  ${REVIEW[id] ? quest(r && r.st === 'pass', n++, 'ส่งครูตรวจ', r ? `<span class="tag ${r.st}">${RV[r.st]}</span> ${esc(r.at)}${r.score !== '' && r.score != null ? ` · คะแนน ${esc(r.score)}` : ''}${r.note ? `<br>ความเห็นครู: ${esc(r.note)}` : ''}` : dueTag(id) || 'กรอกครบแล้วกดส่งได้เลย',
    ad || un('data-submit') || (r && r.st === 'pass') ? '' : `<button class="btn ghost" data-submit="${id}" ${s.d < s.n ? 'disabled' : ''}>${r ? 'ส่งใหม่' : 'ส่งครู'}</button>`) : ''}
  <div class="quest"><span class="q">PDF</span><div><b>ดูหน้าเล่มจริง</b><p>${s.d ? 'อัปเดตเองเมื่อแก้ข้อมูล' : 'เริ่มกรอกข้อมูลแล้วระบบทำให้เอง'}</p></div><button class="btn ghost" data-pdf="${pp}">ดู PDF</button></div></div>
  <details class="panel more"><summary>ไฟล์ Word และแนบไฟล์</summary>${L.part ? `<p class="mut">${doc ? `สร้าง Word ล่าสุด ${esc(doc.at)}` : 'ตอนกดส่งครู ระบบสร้าง Word ให้เอง'}</p><button class="btn sm ghost" data-make="${L.part}">${doc ? 'สร้าง Word ใหม่' : 'สร้าง Word ตอนนี้'}</button>` : ''}
  <p class="mut">แนบรูปงาน แบบสอบถามที่สแกน หรือไฟล์ประกอบ (PDF, Word, PowerPoint, Excel, JPG, PNG ไม่เกิน 10 MB)</p><label class="btn sm ghost">เลือกไฟล์<input type="file" class="vh" data-up-ch="${id}" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png"></label>
  ${filesBox(id)}</details>${un('data-level') || un('data-final') ? '' : `<div class="nav"><span></span>${nx ? `<button class="btn ghost" data-level="${view.lv + 1}">ข้ามไป${STAGE_META[nx.id].short} ›</button>` : '<button class="btn ghost" data-final>ข้ามไปรวมเล่ม ›</button>'}</div>`}`;
}
function finalView() {
  const w = checks(), r = G.review.all, doc = G.files.find(f => f.ch === 'all' && f.auto && !f.pdf);
  return `${head('ด่านสุดท้าย: รวมเล่มสมบูรณ์')}
  <div class="card">${w.length ? `<h3>ตรวจพบ ${w.length} จุดที่ควรแก้</h3><ul class="checks">${w.map(([l, c, t]) => `<li><button class="lnk" data-go="${l},${c}">${esc(t)}</button></li>`).join('')}</ul>` : '<h3>ข้อมูลครบและตรงกันทั้งเล่ม พร้อมส่งครู</h3>'}</div>
  <div class="card">${fS('font', 'ฟอนต์ในไฟล์ Word', ['TH SarabunPSK', 'TH Sarabun New'])}
  ${quest(LEVELS.some(L => levelScore(L).d > 0), 1, 'เล่มสมบูรณ์แบบ PDF', 'รวมทุกบท อัปเดตเองเมื่อแก้ข้อมูล ดูได้ทั้งมือถือ ไอแพด และคอม', '<button class="btn" data-pdf="all">ดู PDF ทั้งเล่ม</button>')}
  ${quest(!!doc, 2, 'สร้างเล่ม Word', doc ? `สร้างล่าสุด ${esc(doc.at)}` : 'รวมปก สารบัญ 5 บท บรรณานุกรม ภาคผนวก และประวัติ', `<button class="btn ghost" data-make="all">${doc ? 'สร้างใหม่' : 'สร้างเล่ม'}</button>`)}
  ${quest(r && r.st === 'pass', 3, 'ส่งเล่มให้ครูตรวจ', r ? `<span class="tag ${r.st}">${RV[r.st]}</span> ${esc(r.at)}${r.score !== '' && r.score != null ? ` · คะแนน ${esc(r.score)}` : ''}${r.note ? `<br>ความเห็นครู: ${esc(r.note)}` : ''}` : dueTag('all') || 'ทำด่านปกและบทที่ 1–5 ให้ครบก่อนส่ง', G.admin || (r && r.st === 'pass') ? '' : `<button class="btn gold" data-submit="all" ${LEVELS.slice(0, 6).some(L => levelScore(L).d < L.cards.length) ? 'disabled title="ทำด่านปกและบทที่ 1–5 ให้ครบก่อน"' : ''}>ส่งเล่ม</button>`)}
  <p class="status" id="mkst" role="status"></p>
  <p class="why"><b>ก่อนพิมพ์:</b> พิมพ์จาก PDF ได้เลย ถ้าพิมพ์จากไฟล์ Word ให้เปิดใน Microsoft Word ถ้า Word ถามเรื่องอัปเดตฟิลด์ ให้กด Yes เพื่อให้เลขหน้าในสารบัญขึ้นครบ (หรือกด Ctrl + A แล้ว F9)</p>
  <details class="ex"><summary>ดู PDF แยกทีละส่วน</summary><div style="white-space:normal;background:none;padding:0"><div class="partbtns">${DOC_PARTS.filter(p => p[0] !== 'all').map(([k, n]) => `<button class="btn ghost" data-pdf="${k}">${esc(n)}</button>`).join('')}</div></div></details>
  <details class="ex"><summary>สร้าง Word แยกทีละส่วน</summary><div style="white-space:normal;background:none;padding:0"><div class="partbtns">${DOC_PARTS.filter(p => p[0] !== 'all').map(([k, n]) => `<button class="btn ghost" data-make="${k}">${esc(n)}</button>`).join('')}</div></div></details></div>${filesBox()}`;
}

// ===== บอสประจำบท =====
let QZ = null;
async function startBoss(ch) { try { toast('บอสกำลังมา…', 1500); QZ = { ch, ...(await run('getQuiz', ch)), ans: [], res: null, hp: 5 }; go({ name: 'boss', lv: LV(ch) }); } catch (e) { toast(errText(e)); } }
function bossView() {
  const z = QZ;
  return `${head(`บอส${STAGE_META[z.ch].short}`)}<div class="boss" id="bossBox"><div>${bossSvg(z.ch)}</div><div><h3>${esc(z.boss)}</h3><div class="hp" aria-label="พลังของบอส">${[0, 1, 2, 3, 4].map(i => `<i class="${i >= z.hp ? 'x' : ''}"></i>`).join('')}</div>
    <p id="bossSay" role="status">${z.res ? (z.got >= 4 ? `ชนะแล้ว! ตอบถูก ${z.got}/5 ข้อ` : `ตอบถูก ${z.got}/5 ข้อ บอสยังไม่แพ้ อ่านคำอธิบายแล้วสู้ใหม่ได้`) : 'ตอบถูก 1 ข้อ บอสเสียพลัง 1 ขีด ถูก 4 ข้อขึ้นไปจึงชนะ'}</p></div></div>
  <div class="card">${z.items.map((q, i) => { const r = z.res && z.res[i]; return `<fieldset class="qz"><legend>${i + 1}. ${esc(q.q)}</legend>${q.c.map((c, j) => `<label class="opt ${r ? (j === r.a ? 'good' : j === z.ans[i] ? 'bad' : '') : ''}"><input type="radio" name="q${i}" data-q="${i}" value="${j}" ${z.ans[i] === j ? 'checked' : ''} ${r ? 'disabled' : ''}>${esc(c)}</label>`).join('')}${r ? `<p><b>${r.ok ? 'ถูกต้อง' : 'ยังไม่ถูก'}</b> ${esc(r.why)}</p>` : ''}</fieldset>`; }).join('')}
  ${z.res ? `<button class="btn ghost" data-boss="${z.ch}">สู้อีกครั้ง</button> <button class="btn" data-hub="${LV(z.ch)}">กลับไปส่งงาน ›</button>` : '<button class="btn gold big" id="atk">โจมตี!</button>'}</div>`;
}
async function attack(btn) {
  const z = QZ, n = z.items.findIndex((_, i) => z.ans[i] === undefined);
  if (n >= 0) return toast(`ยังไม่ได้ตอบข้อ ${n + 1}`);
  btn.disabled = true; btn.textContent = 'กำลังโจมตี…';
  try {
    const r = await run('submitQuiz', G.id, G.key, z.ch, z.ans);
    mergeMe(r.me); scrollTo({ top: 0, behavior: 'smooth' });
    const box = $('#bossBox');
    for (let i = 0; i < 5 && QZ === z && view.name === 'boss'; i++) {
      box.className = 'boss'; void box.offsetWidth; box.classList.add(r.res[i].ok ? 'hit' : 'miss');
      if (r.res[i].ok) { z.hp--; $$('.hp i', box)[z.hp].classList.add('x'); }
      $('#bossSay').textContent = r.res[i].ok ? `ข้อ ${i + 1} โดนเต็ม ๆ!` : `ข้อ ${i + 1} พลาด บอสสวนกลับ`;
      await new Promise(s => setTimeout(s, 650));
    }
    z.res = r.res; z.got = r.got;
    if (QZ === z && view.name === 'boss') { render(); if (r.got >= 4) confetti(); } else hud();
  } catch (e) { toast(errText(e)); btn.disabled = false; btn.textContent = 'โจมตี!'; }
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'confetti';
  box.innerHTML = Array.from({ length: 60 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${['#e5a82b', '#7b1e22', '#1f7a45', '#f0c45a'][i % 4]};animation-delay:${Math.random() * .6}s"></i>`).join('');
  document.body.appendChild(box); setTimeout(() => box.remove(), 3200);
}

// ===== บันทึกอัตโนมัติ และรวมงานของเพื่อน =====
let saveT, saving = null, dirty = false, base = null;
const setSt = (t) => { $('#saveSt').textContent = t; };
const bk = () => (G.admin ? 'v5b-draft-admin-' : 'v5b-draft-') + G.id;
function mergeMe(me) { const { rev, ...x } = me; Object.assign(G, x); }
const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
/** รวมงาน 3 ทาง: b = ก่อนแก้, l = ของเรา, s = ของเพื่อนที่บันทึกแล้ว */
function merge3(b, l, s) {
  if (same(l, b)) return s;
  if (same(s, b) || same(l, s)) return l;
  if (isObj(l) && isObj(s)) { const o = {}; new Set([...Object.keys(s), ...Object.keys(l)]).forEach(k => { const v = k in l ? (k in s ? merge3((b || {})[k], l[k], s[k]) : l[k]) : s[k]; if (v !== undefined) o[k] = v; }); return o; }
  if (Array.isArray(l) && Array.isArray(s) && Array.isArray(b)) {
    if (l.length === s.length && l.length === b.length) return l.map((v, i) => merge3(b[i], v, s[i]));
    if (l.length >= b.length && s.length >= b.length) return [...b.map((v, i) => merge3(v, l[i], s[i])), ...s.slice(b.length), ...l.slice(b.length)];
  }
  return l;
}
function queueSave() {
  dirty = true; setSt('มีการแก้ไข…'); clearTimeout(saveT); saveT = setTimeout(saveNow, 3500);
  lsSet(bk(), JSON.stringify({ base, state }));
}
function saveNow() { if (!saving) saving = doSave().finally(() => { saving = null; }); return saving; }
async function doSave() {
  clearTimeout(saveT);
  for (let i = 0; dirty && G && i < 5; i++) {
    dirty = false; setSt('กำลังบันทึก…');
    const snap = clone(state);
    try {
      const r = await run('saveData', G.id, G.key, JSON.stringify(snap), G.rev, doneMap());
      G.rev = r.me.rev; mergeMe(r.me);
      if (r.conflict) { state = merge3(base, state, r.data); base = r.data; dirty = true; render(); toast('รวมงานที่เพื่อนเพิ่งบันทึกเข้ามาให้แล้ว'); continue; }
      base = snap;
      if (!dirty) { PDFSYNC.queue(); lsSet(bk(), null); setSt('บันทึกแล้ว ' + r.me.updated.split(' ')[1]); }
    } catch (e) {
      dirty = true;
      if (pinChanged(e)) { setSt('รอใส่รหัสใหม่'); return false; }
      setSt('บันทึกไม่สำเร็จ จะลองใหม่'); clearTimeout(saveT); saveT = setTimeout(saveNow, 9000);
      toast(errText(e)); return false;
    }
  }
  return !dirty;
}
/** ครูเปลี่ยนรหัสกลุ่มระหว่างใช้งาน: ให้ใส่รหัสใหม่แล้วทำงานต่อ งานที่ยังไม่บันทึกไม่หาย */
function pinChanged(e) {
  if (!G || G.admin || !/รหัสกลุ่มไม่ถูกต้อง/.test(errText(e))) return false;
  if ($('#rekey')) return true;
  const g = G;
  openDlg(`<h2>รหัสกลุ่มถูกเปลี่ยน</h2><form id="rekey" data-lock><p>ถามรหัสใหม่จากครูหรือเพื่อนในกลุ่ม งานที่พิมพ์ไว้ยังอยู่ครบ</p><label class="f"><span>รหัสกลุ่มใหม่</span>${pinBox('rkI', 'รหัสกลุ่มใหม่', 1)}</label><p id="rkM" role="alert"></p><div class="dact"><button class="btn">ทำงานต่อ</button></div></form>`);
  $('#rkI').addEventListener('input', () => { if (PIN4.test($('#rkI').value)) $('#rekey').requestSubmit(); });
  $('#rekey').onsubmit = async (ev) => {
    ev.preventDefault(); const pin = $('#rkI').value.trim(), b = $('#rekey .btn'); if (!pin || b.disabled) return; b.disabled = true;
    try { await run('openGroup', g.id, pin); g.key = pin; if ((kept() || {}).id === g.id) lsSet(KEEP, JSON.stringify({ id: g.id, pin })); dlg.innerHTML = ''; dlg.close(); if (G === g) { if (dirty) saveNow(); else syncNow(); } }
    catch (er) { $('#rkM').innerHTML = `<span class="warn">${esc(errText(er))}</span>`; b.disabled = false; $('#rkI').value = ''; pinDraw($('#rkI')); $('#rkI').focus(); }
  };
  return true;
}
/** ดึงงานของเพื่อน งานที่แอดมินแก้ และผลตรวจของครู มารวมในหน้าที่เปิดอยู่ (ไม่ทำระหว่างพิมพ์) */
let lastSync = Date.now();
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastSync > 60000) syncNow(); });
async function syncNow() {
  const f = document.activeElement;
  if (!G || dirty || saving || (f && $('#view').contains(f) && f.matches('input,textarea,select'))) return;
  lastSync = Date.now();
  const id = G.id, rev = G.rev;
  try {
    const r = await run('openGroup', id, G.key);
    if (!G || G.id !== id || G.rev !== rev || saving) return;
    state = merge3(base, state, r.data); base = r.data; G.rev = r.me.rev; mergeMe(r.me);
    if (view.name !== 'boss') render();
    VIEW.refresh();
  } catch (e) { pinChanged(e); /* ออฟไลน์อยู่ ไว้ครั้งหน้า */ }
}
addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

// ===== รูปภาพ =====
function readImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const k = Math.min(1, 1200 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h);
      URL.revokeObjectURL(url); res({ src: c.toDataURL('image/jpeg', 0.82), w, h }); };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('อ่านรูปไม่ได้ ลองใช้ไฟล์ .jpg หรือ .png')); };
    im.src = url;
  });
}
const loadingImg = {};
function loadImg(id, g = G) { return IMGS[id] ? Promise.resolve(IMGS[id]) : (loadingImg[id] = loadingImg[id] || run('getImage', g.id, g.key, id).then(s => IMGS[id] = s).finally(() => delete loadingImg[id])); }
function lazyImages() { $$('[data-lazy]').forEach(o => loadImg(o.dataset.lazy).then(s => { if (o.isConnected) { const i = new Image(); i.src = s; i.alt = ''; o.replaceWith(i); } }).catch(() => { o.textContent = 'โหลดรูปไม่ได้'; })); }
/** สำเนาเนื้อหาที่ใส่รูปจริงแล้ว สำหรับสร้างไฟล์ Word และ PDF */
async function hydrate(src = state, g = G) {
  const d = clone(src), jobs = [];
  const walk = (o) => { if (!o || typeof o !== 'object') return; if (o.id && o.w && o.h && !o.src) jobs.push(loadImg(o.id, g).then(s => { o.src = s; })); else Object.values(o).forEach(walk); };
  walk(d); await Promise.all(jobs); return d;
}

// ===== ไฟล์ =====
const b64Of = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result.split(',')[1] || ''); r.onerror = () => rej(new Error('อ่านไฟล์ไม่ได้')); r.readAsDataURL(file); });
function download(name, mime, b64) {
  const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([u], { type: mime })); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
}
const partCh = (p) => p; // ชื่อส่วนของเอกสารตรงกับชื่อด่าน
async function makeDoc(part) {
  const say = (t) => { const s = $('#mkst'); if (s) s.textContent = t; };
  if (typeof docx === 'undefined') { say('ตัวสร้างไฟล์ยังโหลดไม่เสร็จ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง'); return false; }
  const name = DOC_PARTS.find(p => p[0] === part)[1];
  try {
    if (!(await saveNow()) && dirty) throw new Error('ยังบันทึกข้อมูลไม่ได้ ลองใหม่อีกครั้ง');
    say(`กำลังสร้าง “${name}”…`);
    const b64 = await docx.Packer.toBase64String(buildDoc(docx, await hydrate(), BUILTIN, part));
    say('กำลังเก็บลง Google Drive…');
    const r = await run('saveDocx', G.id, G.key, partCh(part), name, b64);
    mergeMe(r.me); return r.file;
  } catch (e) { say(`สร้าง “${name}” ไม่สำเร็จ: ${errText(e)}`); return false; }
}
async function busy(btn, fn) { const t = btn.textContent; btn.disabled = true; try { return await fn(); } finally { if (btn.isConnected) { btn.disabled = false; btn.textContent = t; } } }

// ===== เหตุการณ์ =====
let calcT;
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.h !== undefined) { H[t.dataset.h] = t.value; return; }
  if (t.dataset.q !== undefined) { QZ.ans[+t.dataset.q] = +t.value; return; }
  if (!state || !G) return;
  if (t.dataset.p) { set(t.dataset.p, t.type === 'checkbox' ? t.checked : t.value); queueSave(); if (t.type === 'checkbox') return render(); }
  else if (t.dataset.month) { const a = get(t.dataset.month).m, k = +t.dataset.k, i = a.indexOf(k); if (t.checked && i < 0) a.push(k); if (!t.checked && i >= 0) a.splice(i, 1); a.sort((x, y) => x - y); queueSave(); }
  else return;
  clearTimeout(calcT); calcT = setTimeout(() => {
    calc(); hud();
    if (view.name === 'level') { const L = LEVELS[view.lv]; $$('.dots [data-card]').forEach(b => b.classList.toggle('ok', cardDone(L, +b.dataset.card))); const w = $('[data-samplewarn]'); if (w) w.hidden = !isSample(L, view.card); const nb = $('#nextB'); if (nb) nb.outerHTML = nextBtn(L, view.card); }
  }, 150);
});
document.addEventListener('change', async e => {
  const t = e.target, file = t.files && t.files[0];
  if (t.hasAttribute('data-rerender')) return render();
  if (t.dataset.img && file) {
    const p = t.dataset.img; toast('กำลังเก็บรูป…', 15000);
    try { const im = await readImage(file), id = await run('saveImage', G.id, G.key, im.src.split(',')[1]); IMGS[id] = im.src; set(p, { id, w: im.w, h: im.h }); queueSave(); render(); toast('เก็บรูปแล้ว'); } catch (er) { toast(errText(er), 6000); }
  }
  if (t.dataset.upCh && file) {
    if (file.size > 10 * 1024 * 1024) return toast('ไฟล์ใหญ่เกิน 10 MB');
    toast('กำลังแนบไฟล์…', 30000);
    try { mergeMe((await run('uploadFile', G.id, G.key, t.dataset.upCh, file.name, await b64Of(file))).me); render(); toast('แนบไฟล์แล้ว'); } catch (er) { toast(errText(er), 6000); }
  }
});
document.addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t || !state || !G || !$('#app').contains(t)) return;
  const D = t.dataset;
  if (D.level !== undefined) { const L = LEVELS[+D.level], c = L.cards.findIndex((_, i) => !cardDone(L, i)); return go(c < 0 ? { name: 'hub', lv: +D.level } : { name: 'level', lv: +D.level, card: c }); }
  if (D.card !== undefined) return go({ name: 'level', lv: view.lv, card: +D.card });
  if (D.hub !== undefined) { go({ name: 'hub', lv: +D.hub }); saveNow(); return; }
  if (D.go) { const [l, c] = D.go.split(',').map(Number); return go({ name: 'level', lv: l, card: c }); }
  if (D.map !== undefined || t.id === 'bMap') return go({ name: 'map' });
  if (D.final !== undefined) return go({ name: 'final' });
  if (D.brief !== undefined) return briefOpen();
  if (D.boss) return startBoss(D.boss);
  if (t.id === 'atk') return attack(t);
  if (D.add) { get(D.add).push(clone(JSON.parse(D.blank))); queueSave(); return render(); }
  if (D.del) { if (!sure(t)) return; get(D.del).splice(+D.i, 1); queueSave(); return render(); }
  if (D.up) { const a = get(D.up), i = +D.i; if (i > 0) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; queueSave(); render(); } return; }
  if (D.clearimg) { set(D.clearimg, null); queueSave(); return render(); }
  if (D.act && HELP[D.act]) { HELP[D.act](); queueSave(); render(); return toast('เติมข้อความให้แล้ว อ่านทวนและแก้ไขในช่องได้'); }
  if (D.dl) return busy(t, async () => { t.textContent = 'กำลังโหลด…'; try { const f = await run('getFile', G.id, G.key, D.dl); download(f.name, f.mime, f.b64); } catch (er) { toast(errText(er)); } });
  if (D.pdf) return VIEW.part(D.pdf);
  if (D.seefile) return VIEW.file(G, G.key, G.files.find(f => f.id === D.seefile));
  if (D.delfile) { if (!sure(t)) return; try { mergeMe((await run('deleteFile', G.id, G.key, D.delfile)).me); render(); } catch (er) { toast(errText(er)); } return; }
  if (D.make) return busy(t, async () => { const at = view; if (await makeDoc(D.make)) { if (view === at) render(); toast('สร้างไฟล์และเก็บในโฟลเดอร์ของบทแล้ว กดดาวน์โหลดได้ด้านล่าง', 5000); } });
  if (D.submit) return busy(t, async () => {
    const at = view; t.textContent = 'กำลังส่ง…';
    if (!(await makeDoc(D.submit))) return;
    try { mergeMe((await run('submitChapter', G.id, G.key, D.submit)).me); PDFSYNC.queue(500, true); if (view === at) render(); confetti(); toast('ส่งครูแล้ว รอผลตรวจบนแผนที่ภารกิจ', 5000); } catch (er) { toast(errText(er), 6000); }
  });
  if (t.id === 'bOut') { t.disabled = true; await saveNow(); t.disabled = false; if (dirty && !confirm('ยังมีงานที่บันทึกไม่สำเร็จ ออกเลยหรือไม่')) return; dirty = false; leave(); }
});
function sure(btn) { // กดลบ 2 ครั้ง กันพลาด
  if (btn.dataset.sure) return true;
  btn.dataset.sure = '1'; btn.textContent = 'ลบ?'; setTimeout(() => { if (btn.isConnected) { delete btn.dataset.sure; btn.textContent = '✕'; } }, 2500);
  return false;
}

// ===== วิดีโอหน้าหลัก =====
let VIDURL = null;
async function playVideo() {
  const st = $('#vSt'), b = $('#vPlay'); if (b.disabled) return; b.disabled = true;
  try {
    if (!VIDURL) {
      st.textContent = 'กำลังโหลด…';
      const a = await run('homeVideo', 0), p = [a.b]; let nx = 1, ok = 1;
      const w = async () => { while (nx < a.n) { const i = nx++; p[i] = (await run('homeVideo', i)).b; st.textContent = `กำลังโหลด ${Math.round(++ok / a.n * 100)}%`; } };
      await Promise.all([w(), w(), w()]);
      const s = atob(p.join('')), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
      VIDURL = URL.createObjectURL(new Blob([u], { type: 'video/mp4' }));
    }
    const v = document.createElement('video'); v.controls = true; v.src = VIDURL; v.setAttribute('aria-label', 'วิดีโอสอนใช้งาน');
    $('#gvid').replaceChildren(v); v.focus(); v.play().catch(() => {}); // บางเครื่องต้องแตะเล่นเองอีกครั้ง
  } catch (e) { b.disabled = false; st.textContent = 'โหลดไม่ได้ แตะเพื่อลองใหม่'; }
}

$('#vPlay').onclick = playVideo;

// ===== เข้ากลุ่ม =====
const LAST = 'v5b-last', KEEP = 'v5b-keep'; // KEEP = เข้ากลุ่มเดิมได้ทันทีบนเครื่องส่วนตัว
const kept = () => { try { const k = JSON.parse(lsGet(KEEP)); return k && k.id && k.pin ? k : null; } catch { return null; } };
const show = (id) => ['gate', 'app', 'teach'].forEach(k => { $('#' + k).hidden = k !== id; });
function gateTab(isNew) { $('#cExist').setAttribute('aria-selected', !isNew); $('#cNew').setAttribute('aria-selected', !!isNew); $('#gExist').hidden = isNew; $('#gNew').hidden = !isNew; }
function drawGroups() {
  const q = $('#gq').value.trim().toLowerCase(), last = lsGet(LAST); $('#gate').classList.toggle('back', !!last); // เคยเข้าแล้ว ให้ช่องเข้ากลุ่มอยู่บนสุด
  const list = GROUPS.filter(g => !q || `${g.name} ${g.cls} ${g.title}`.toLowerCase().includes(q)).sort((a, b) => (b.id === last) - (a.id === last));
  const kp = !q && kept(), kg = kp && GROUPS.find(g => g.id === kp.id);
  $('#glist').innerHTML = (kg ? `<div class="resume"><button class="btn gold big" id="goKept">ทำต่อ: ${esc(kg.name)} ›</button><button class="lnk" id="noKept">ไม่ใช่กลุ่มฉัน ลืมรหัสในเครื่องนี้</button></div>` : '') + (list.length ? list.map(g => `<button class="gitem ${g.id === last ? 'last' : ''}" data-gid="${g.id}"><span><b>${esc(g.name)}</b><small>${esc(g.cls)}${g.title ? ' · ' + esc(g.title) : ''}</small><small>${g.id === last ? 'เข้าล่าสุดบนเครื่องนี้ · ' : ''}แก้ไข ${esc(g.updated)}</small></span><span class="tag ${g.passed === 5 ? 'pass' : ''}">ผ่าน ${g.passed}/5 บท</span></button>`).join('')
    : `<p class="mut">${GROUPS.length ? 'ไม่พบกลุ่มที่ค้นหา' : 'ยังไม่มีกลุ่ม กด “ตั้งกลุ่มใหม่” ด้านบน'}</p>`);
}
async function loadGate() {
  try { const r = await run('bootstrap'); GROUPS = r.groups; SET = r.settings; OWNER = r.owner; $('#gSub').textContent = `สำหรับนักเรียนนักศึกษาฝึกงาน ${SET['ชื่อวิทยาลัย'] || ''} ปีการศึกษา ${SET['ปีการศึกษา'] || ''}`; drawGroups(); if (!GROUPS.length) gateTab(true);
    const v = SET['ลิงก์วิดีโอสอนใช้งาน']; $('#gVid').hidden = !/^https:\/\//.test(v || ''); if (v) $('#gVid').href = v; }
  catch (e) { $('#glist').innerHTML = `<p class="warn">โหลดรายชื่อกลุ่มไม่ได้: ${esc(errText(e))}</p><button class="btn sm" id="reGate">ลองใหม่</button>`; }
}
let OWNER = false;
/** admin = แอดมินเข้ามาแก้ข้อมูล ; at = หน้าที่จะเปิด */
function enter(r, key, admin, at) {
  const vd = $('#gvid video'); if (vd) vd.pause();
  G = { ...r.me, key, admin }; state = r.data; base = clone(r.data); if (r.settings) SET = r.settings; if (!state.font) state.font = 'TH SarabunPSK';
  dirty = false; H = {}; setSt('บันทึกอัตโนมัติ'); $('#bOut').textContent = admin ? '‹ กลับหน้าแอดมิน' : 'ออก';
  if (!admin) lsSet(LAST, G.id);
  const d = lsGet(bk());
  if (d) try { const x = JSON.parse(d); state = merge3(x.base, x.state, r.data); if (!same(state, r.data)) { queueSave(); toast('กู้คืนงานที่ค้างอยู่ในเครื่องนี้ให้แล้ว', 5000); } else lsSet(bk(), null); } catch { lsSet(bk(), null); }
  show('app'); go(at || { name: 'map' });
  if (admin) HELPCHAT.stop(); else HELPCHAT.start();
}
function leave() { const back = G.admin && G.id; HELPCHAT.stop(); G = null; state = null; clearTimeout(saveT); clearTimeout(PDFSYNC.t); if (back) openAdmin({ tab: 'group', id: back }); else { show('gate'); gateTab(false); $('#glist').innerHTML = '<p class="mut">กำลังโหลดรายชื่อกลุ่ม…</p>'; loadGate(); } scrollTo(0, 0); }
$('#cExist').onclick = () => gateTab(false);
$('#cNew').onclick = () => gateTab(true);
$('#gq').oninput = drawGroups;
$('#nLevel').onchange = (e) => { const s = e.target.value.endsWith('ชั้นสูง'), c = $('#nCls'); if (/^ปว[ชส]\. \d$/.test(c.value.trim())) c.value = s ? 'ปวส. 2' : 'ปวช. 3'; };
$('#glist').addEventListener('click', e => {
  if (e.target.id === 'reGate') return loadGate();
  if (e.target.id === 'noKept') { lsSet(KEEP, null); return drawGroups(); }
  if (e.target.id === 'goKept') { const k = kept(), t = e.target; t.disabled = true; t.textContent = 'กำลังเปิด…'; run('openGroup', k.id, k.pin).then(r => { enter(r, k.pin); if (r.short) pinRenew(); }, er => { if (/รหัสกลุ่มไม่ถูกต้อง/.test(errText(er))) lsSet(KEEP, null); toast(errText(er), 6000); drawGroups(); }); return; }
  const b = e.target.closest('[data-gid]'); if (!b) return;
  drawGroups();
  const g = GROUPS.find(x => x.id === b.dataset.gid), old = g.lock === 'old', el = $(`[data-gid="${g.id}"]`);
  if (g.lock === 'new') return pinFirst(g);
  el.outerHTML = `<form class="gitem last" style="cursor:default" id="pinF"><span><b>${esc(g.name)}</b><label class="f"><span>${old ? 'รหัสเดิมของกลุ่ม' : 'รหัสกลุ่ม 4 ตัว'}</span>${old ? '<input id="pinIn" inputmode="numeric" maxlength="6" type="password" autocomplete="off"><small>กลุ่มนี้ใช้รหัสแบบเก่า ใส่รหัสเดิมครั้งนี้ แล้วระบบให้ตั้งใหม่เป็น 4 ตัว</small>' : pinBox('pinIn', 'รหัสกลุ่ม', 1)}</label><label class="chk"><input type="checkbox" id="pinKeep" ${matchMedia('(pointer:coarse)').matches ? 'checked' : ''}> เครื่องนี้ของฉัน ครั้งหน้าไม่ต้องใส่รหัส</label><small id="pinMsg" role="alert"></small></span><button class="btn">เข้ากลุ่ม</button></form>`;
  $('#pinIn').focus({ preventScroll: true }); $('#pinF').scrollIntoView({ block: 'center' }); if (!old) $('#pinIn').addEventListener('input', () => { if (PIN4.test($('#pinIn').value)) $('#pinF').requestSubmit(); });
  $('#pinF').onsubmit = async (ev) => {
    ev.preventDefault(); const pin = $('#pinIn').value.trim(), bt = $('#pinF button'); if (bt.disabled) return; if (!pin || !old && !PIN4.test(pin)) return $('#pinIn').focus();
    bt.disabled = true; bt.textContent = 'กำลังเปิด…';
    const keep = $('#pinKeep').checked;
    try { const r = await run('openGroup', g.id, pin); lsSet(KEEP, keep ? JSON.stringify({ id: g.id, pin }) : null); enter(r, pin); if (r.short) pinRenew(); }
    catch (er) { const m = $('#pinMsg'); if (m) { m.textContent = errText(er); m.style.color = 'var(--bad)'; bt.disabled = false; bt.textContent = 'เข้ากลุ่ม'; $('#pinIn').value = ''; pinDraw($('#pinIn')); $('#pinIn').focus(); } else toast(errText(er)); }
  };
});
// ---------- รหัส 4 ช่อง ----------
const PIN4 = /^\d{4}$/;
/** ช่องรหัส 4 ช่อง ใช้ช่องพิมพ์จริงช่องเดียววางทับ จึงวางรหัสและลบได้ปกติ ; hide = แสดงเป็นจุด */
function pinBox(id, label, hide) { return `<span class="pin4" ${hide ? 'data-hide' : ''}><input id="${id}" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="${label}"><i></i><i></i><i></i><i></i></span>`; }
function pinDraw(el) { const b = el.closest('.pin4'); if (!b) return; const v = el.value = el.value.replace(/[๐-๙]/g, c => '๐๑๒๓๔๕๖๗๘๙'.indexOf(c)).replace(/\D/g, '').slice(0, 4); $$('i', b).forEach((x, i) => { x.textContent = v[i] ? (b.dataset.hide !== undefined ? '●' : v[i]) : ''; x.classList.toggle('now', i === Math.min(v.length, 3)); }); }
document.addEventListener('input', (e) => { if (e.target.closest && e.target.closest('.pin4')) pinDraw(e.target); }, true);
document.addEventListener('focusin', (e) => { if (e.target.closest && e.target.closest('.pin4')) pinDraw(e.target); });
const keepBox = () => `<label class="chk"><input type="checkbox" id="pwK" ${matchMedia('(pointer:coarse)').matches ? 'checked' : ''}> เครื่องนี้ของฉัน ครั้งหน้าไม่ต้องใส่รหัส</label>`;
/** กลุ่มที่ตั้งแล้วแต่ยังไม่มีรหัส: ตั้งก่อนจึงเข้าได้ ทำครั้งเดียว */
function pinFirst(g) {
  openDlg(`<h2>ตั้งรหัสกลุ่มก่อนเริ่ม</h2><p>กลุ่ม <b>${esc(g.name)}</b> ยังไม่มีรหัส ตั้งครั้งเดียว ครั้งหน้าใช้รหัสนี้เข้ากลุ่มได้เลย</p><form id="pwF"><label class="f"><span>ชื่อสมาชิกในกลุ่ม 1 คน</span><small>พิมพ์ชื่อจริงของคุณ เพื่อยืนยันว่าอยู่กลุ่มนี้</small><input id="pwN" maxlength="80" autocomplete="off"></label><label class="f"><span>ตั้งรหัสใหม่ ตัวเลข 4 ตัว</span>${pinBox('pwP', 'รหัสกลุ่มใหม่')}</label>${keepBox()}<p id="pwM" role="alert"></p><div class="dact"><button class="btn gold">ตั้งรหัสและเข้ากลุ่ม</button><button type="button" class="btn ghost" data-close>ยกเลิก</button></div></form>`);
  $('#pwN').focus();
  $('#pwF').onsubmit = async (e) => {
    e.preventDefault(); const b = $('#pwF .btn'), who = $('#pwN').value.trim(), pin = $('#pwP').value, bad_ = (t) => { $('#pwM').innerHTML = `<span class="warn" style="display:block">${esc(t)}</span>`; };
    if (!who) { bad_('พิมพ์ชื่อสมาชิกในกลุ่มก่อน'); return $('#pwN').focus(); } if (!PIN4.test(pin)) { bad_('ใส่รหัสให้ครบ 4 ตัว'); return $('#pwP').focus(); }
    b.disabled = true; b.textContent = 'กำลังตั้งรหัส…'; const keep = $('#pwK').checked;
    try { const r = await run('claimPin', g.id, who, pin); g.lock = 'ok'; lsSet(KEEP, keep ? JSON.stringify({ id: g.id, pin }) : null); dlg.close(); enter(r, pin); toast('ตั้งรหัสแล้ว บอกรหัสนี้กับเพื่อนในกลุ่มด้วย', 6000); }
    catch (er) { bad_(errText(er)); b.disabled = false; b.textContent = 'ตั้งรหัสและเข้ากลุ่ม'; if (/ตั้งรหัสแล้ว/.test(errText(er))) loadGate(); }
  };
}
/** เข้าด้วยรหัสแบบเก่า 5–6 ตัว: ตั้งใหม่เป็น 4 ตัวก่อนทำงานต่อ */
function pinRenew() {
  const g = G;
  openDlg(`<h2>ตั้งรหัสกลุ่มใหม่เป็น 4 ตัว</h2><p>รหัสกลุ่มเปลี่ยนเป็นตัวเลข 4 ตัวแล้ว ตั้งครั้งเดียว แล้วบอกเพื่อนในกลุ่ม</p><form id="pwF" data-lock><label class="f"><span>รหัสใหม่</span>${pinBox('pwP', 'รหัสกลุ่มใหม่')}</label><p id="pwM" role="alert"></p><div class="dact"><button class="btn gold">บันทึกรหัส</button></div></form>`);
  $('#pwP').focus();
  $('#pwF').onsubmit = async (e) => {
    e.preventDefault(); const b = $('#pwF .btn'), pin = $('#pwP').value, bad_ = (t) => { $('#pwM').innerHTML = `<span class="warn" style="display:block">${esc(t)}</span>`; };
    if (!PIN4.test(pin)) { bad_('ใส่รหัสให้ครบ 4 ตัว'); return $('#pwP').focus(); }
    b.disabled = true;
    try { await run('changePin', g.id, g.key, pin); g.key = pin; if ((kept() || {}).id === g.id) lsSet(KEEP, JSON.stringify({ id: g.id, pin })); dlg.innerHTML = ''; dlg.close(); toast('เปลี่ยนรหัสแล้ว บอกรหัสใหม่กับเพื่อนในกลุ่มด้วย', 6000); }
    catch (er) { bad_(errText(er)); b.disabled = false; }
  };
}
$('#nCreate').onclick = async () => {
  const name = $('#nName').value.trim(), mem = lines($('#nMembers').value), cls = $('#nCls').value.trim(), pin = $('#nPin').value.trim(), msg = (t, bad) => { $('#nMsg').innerHTML = bad ? `<span class="warn" style="display:block">${esc(t)}</span>` : esc(t); };
  if (!name) return msg('กรุณาตั้งชื่อกลุ่ม', 1);
  if (!mem.length) return msg('กรุณาใส่ชื่อสมาชิกอย่างน้อย 1 คน', 1);
  if (mem.length > 10) return msg('ใส่สมาชิกได้ไม่เกิน 10 คน', 1);
  if (!PIN4.test(pin)) { msg('ใส่รหัสกลุ่มให้ครบ 4 ตัว', 1); return $('#nPin').focus(); }
  $('#nCreate').disabled = true; msg('กำลังตั้งกลุ่มและสร้างโฟลเดอร์แยก 5 บท ใช้เวลาประมาณ 10 วินาที…');
  try {
    const r = await run('createGroup', name, cls, pin, JSON.stringify(makeBlank(mem, cls, $('#nLevel').value)));
    GROUPS.push({ id: r.me.id, name: r.me.name, cls, title: '', passed: 0, lock: 'ok', updated: r.me.updated });
    ['nName', 'nMembers', 'nPin'].forEach(k => { $('#' + k).value = ''; }); pinDraw($('#nPin')); msg('');
    enter(r, pin); toast('ตั้งกลุ่มแล้ว จำรหัสกลุ่มไว้และบอกเพื่อนในกลุ่มด้วย', 6000);
  } catch (e) { msg(errText(e), 1); }
  $('#nCreate').disabled = false;
};
$$('.logo').forEach(i => { i.src = BUILTIN.logo.src; });
loadGate();
