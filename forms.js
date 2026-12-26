// ===== เครื่องมือกลาง =====
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const get = (p, o = state) => p.split('.').reduce((a, k) => a == null ? a : a[k], o);
const set = (p, v) => { const ks = p.split('.'); let o = state; ks.slice(0, -1).forEach(k => o = o[k]); o[ks.at(-1)] = v; };
const idOf = (p) => 'f_' + p.replace(/[^\w]/g, '_');
const has = (s) => !!String(s ?? '').trim();
const PH = /ชื่อ–นามสกุล|\.\.\.\.|^\s*\.\.\.\s*$/;
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* เครื่องไม่อนุญาตให้เก็บข้อมูล */ } };
const errText = (e) => String((e && e.message) || e).replace(/^(Error|Exception|ScriptError):\s*/, '');
const toast = (t, ms = 3800) => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), ms); };
/** เรียกฟังก์ชันใน Code.gs */
const run = (fn, ...args) => new Promise((res, rej) => google.script.run.withSuccessHandler(res).withFailureHandler(e => rej(new Error(errText(e))))[fn](...args));

let state = null;   // เนื้อหาในเล่มของกลุ่ม
let G = null;       // กลุ่มที่เปิดอยู่ { id, key, name, cls, rev, done, quiz, review, files, chat, admin }
let SET = {};       // ตั้งค่าจากครู
let H = {};         // ข้อมูลในตัวช่วยเขียน (ไม่บันทึก)
const IMGS = {};    // รูปที่โหลดแล้ว { รหัสรูป: dataURL }

// ===== เล่มเปล่าสำหรับกลุ่มใหม่ =====
function applySettings(b) {
  const C = b.cover;
  C.college = SET['ชื่อวิทยาลัย'] || C.college; C.major = SET['สาขาวิชา'] || C.major;
  C.term = SET['ภาคเรียน'] || C.term; C.year = SET['ปีการศึกษา'] || C.year;
  C.advisors[0] = { name: SET['ครูที่ปรึกษา'] || '', pos: SET['ตำแหน่งครูที่ปรึกษา'] || '' };
  return b;
}
function makeBlank(members, cls, level) {
  const b = applySettings(clone(SAMPLE)), C = b.cover;
  Object.assign(C, { titleTh: '', titleEn: '', level, members: members.map(n => ({ name: n, cls, sid: '', birth: '', addr: '', email: '', edu: '', photo: null })) });
  C.advisors[1] = { name: '', pos: '(ครูฝึกในสถานประกอบการ)' };
  b.ack = { text: '', date: '' }; b.abs = { text: '', keywords: '' };
  b.ch1 = { bg: '', obj: '', scopeContent: '', population: '', sample: '', sampling: '', place: '', start: '', end: '', expected: '', defs: [{ term: '', mean: '' }, { term: '', mean: '' }] };
  b.ch2 = { theories: [{ title: '', body: '', img: null, cap: '', src: '' }], research: [], researchSum: '', fw: { on: true, input: '', process: '', output: '' } };
  Object.assign(b.ch3, { study: '', distributed: '', returned: '', collectDate: '' });
  b.ch3.timeline = { year: C.year, months: '', acts: SAMPLE.ch3.timeline.acts.map(a => ({ name: a.name, m: [] })) };
  b.ch4 = { fishText: '', fish: null, fishCap: 'แผนผังก้างปลาวิเคราะห์สาเหตุของปัญหา', pdca: { p: '', d: '', c: '', a: '' },
    ba: { on: true, title: 'ผลการเปรียบเทียบก่อนและหลังดำเนินโครงการ', beforeLabel: 'ก่อนดำเนินโครงการ', afterLabel: 'หลังดำเนินโครงการ', rows: [{ label: '', before: '', after: '' }] },
    demo: [{ title: 'เพศ', rows: [{ label: 'ชาย', n: '' }, { label: 'หญิง', n: '' }] }, { title: 'อายุ', rows: [{ label: '', n: '' }] }],
    sides: [{ name: 'ด้าน', items: [1, 2, 3].map(() => ({ t: '', c: ['', '', '', '', ''] })) }], comments: '' };
  b.ch5 = { summary: '', discuss: '', problems: '', sugUse: '', sugNext: '' };
  b.bib = { text: '', sort: true };
  b.app = { proposal: [], photos: [{ img: null, cap: '' }], works: [], slides: [], questionnaire: true };
  return b;
}

// ===== ช่องกรอก =====
const hint = (h) => h ? `<small>${h}</small>` : '';
const fT = (p, label, h, o = {}) => `<label class="f ${o.cls || ''}" for="${idOf(p)}"><span class="lb">${label}${aiBtn(p)}</span>${hint(h)}<input id="${idOf(p)}" data-p="${p}" value="${esc(get(p))}" placeholder="${esc(o.ph || '')}" ${o.num ? 'inputmode="numeric"' : ''}></label>`;
const fA = (p, label, h, rows = 4, o = {}) => `<label class="f" for="${idOf(p)}"><span class="lb">${label}${aiBtn(p)}</span>${hint(h)}<textarea id="${idOf(p)}" data-p="${p}" rows="${rows}" placeholder="${esc(o.ph || '')}">${esc(get(p))}</textarea></label>`;
const fC = (p, label) => `<label class="chk"><input type="checkbox" id="${idOf(p)}" data-p="${p}" ${get(p) ? 'checked' : ''}> ${label}</label>`;
const fS = (p, label, opts) => `<label class="f"><span>${label}</span><select id="${idOf(p)}" data-p="${p}">${[...new Set([...opts, get(p)])].filter(Boolean).map(x => `<option ${get(p) === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`;
const fI = (p, label, h) => { const im = get(p), src = im && (im.src || IMGS[im.id]);
  return `<div class="f"><span>${label}</span>${hint(h)}<div class="imgrow">${im ? (src ? `<img src="${src}" alt="">` : `<div class="noimg" data-lazy="${esc(im.id)}">กำลังโหลดรูป</div>`) : '<div class="noimg">ยังไม่มีรูป</div>'}
  <label class="btn sm ghost">เลือกรูป<input type="file" accept="image/*" data-img="${p}" class="vh"></label>${im ? `<button class="btn sm ghost" data-clearimg="${p}">ลบรูป</button>` : ''}</div></div>`; };
const rep = (p, title, item, blank, o = {}) => `<div class="rep"><div class="rephead"><b>${title}</b>${aiBtn(p)}<button class="btn sm ghost" data-add="${p}" data-blank='${esc(JSON.stringify(blank))}'>+ เพิ่ม${o.addLabel || ''}</button></div>
  ${get(p).map((_, i) => `<div class="repitem"><div class="repno">${i + 1}</div><div class="repbody">${item(`${p}.${i}`, i)}</div>
  <div class="repctl"><button class="ic" title="เลื่อนขึ้น" aria-label="เลื่อนขึ้น" data-up="${p}" data-i="${i}">↑</button><button class="ic" title="ลบ" aria-label="ลบ" data-del="${p}" data-i="${i}">✕</button></div></div>`).join('')}</div>`;
const hT = (k, label, ph) => `<label class="f"><span>${label}</span><input id="h_${k}" data-h="${k}" value="${esc(H[k] || '')}" placeholder="${esc(ph || '')}"></label>`;
const helper = (title, inner, btn, act) => aiOn() && act !== 'hRes' ? `<details class="helper"><summary>ไม่ใช้ AI: เติมคำในช่องว่างให้ระบบเรียบเรียง</summary><div class="g2">${inner}</div><button class="btn gold sm" data-act="${act}">${btn}</button></details>` : `<div class="helper"><b>ตัวช่วยเขียน: ${title}</b><div class="g2">${inner}</div><button class="btn gold sm" data-act="${act}">${btn}</button></div>`;
const ex = (t) => `<details class="ex"><summary>ดูตัวอย่าง</summary><div>${esc(t)}</div></details>`;
const TITLE = () => lines(state.cover.titleTh).join('');
const advTxt = () => state.cover.advisors.filter(a => has(a.name)).map(a => `${a.name}${a.pos ? ' ' + a.pos.replace(/[().]/g, '').trim() : ''}`).join(' และ ');

// ===== ด่าน =====  t = ชื่อขั้น, why = คำแนะนำ, body = ช่องกรอก, done = ผ่านเมื่อ
const LEVELS = [
  { id: 'cover', name: 'ทีมและปกโครงการ', d: 'ชื่อโครงการ สมาชิก ที่ปรึกษา', part: null, cards: [
    { t: 'ตั้งชื่อโครงการ', why: 'ชื่อที่ดีบอก “ทำอะไร กับอะไร ด้วยวิธีใด” ไม่เกิน 2 บรรทัด กด Enter ตรงจุดที่อยากให้ขึ้นบรรทัดใหม่บนปก',
      body: () => `${fA('cover.titleTh', 'ชื่อโครงการภาษาไทย', '', 2)}${fA('cover.titleEn', 'ชื่อโครงการภาษาอังกฤษ', 'ไม่ต้องใส่วงเล็บ ระบบใส่ให้', 2)}`,
      done: () => has(state.cover.titleTh) && has(state.cover.titleEn) },
    { t: 'สมาชิกในกลุ่ม', why: 'ชื่อ–นามสกุลเต็ม มีคำนำหน้า (นาย/นางสาว) ระดับชั้น เช่น ปวช. 3/1',
      body: () => rep('cover.members', 'คณะผู้จัดทำ', (b) => `<div class="g2">${fT(b + '.name', 'ชื่อ–นามสกุล', '', { ph: 'นายสมชาย ใจดี' })}${fT(b + '.cls', 'ระดับชั้น')}</div>`,
        { name: '', cls: 'ปวช. 3/1', sid: '', birth: '', addr: '', email: '', edu: '', photo: null }, { addLabel: 'สมาชิก' }),
      done: () => state.cover.members.length && state.cover.members.every(m => has(m.name) && !PH.test(m.name)) },
    { t: 'ที่ปรึกษาโครงการ', why: 'ครูที่ปรึกษาตั้งไว้ให้แล้ว เพิ่มชื่อและตำแหน่งของครูฝึกในสถานประกอบการ',
      body: () => rep('cover.advisors', 'ที่ปรึกษา', (b) => `<div class="g2">${fT(b + '.name', 'ชื่อ–นามสกุล')}${fT(b + '.pos', 'ตำแหน่ง')}</div>`, { name: '', pos: '' }, { addLabel: 'ที่ปรึกษา' }),
      done: () => state.cover.advisors.every(a => has(a.name) && !PH.test(a.name + a.pos)) },
    { t: 'ข้อมูลหลักสูตรและวิทยาลัย', why: 'ตั้งค่าไว้ให้แล้ว ตรวจดูให้ถูก ถ้าไม่ต้องแก้ กด “ถัดไป” ได้เลย',
      body: () => `<div class="g2">${fS('cover.level', 'หลักสูตร', ['ประกาศนียบัตรวิชาชีพ', 'ประกาศนียบัตรวิชาชีพชั้นสูง'])}${fT('cover.major', 'สาขาวิชา', 'ไม่ต้องพิมพ์คำว่า “สาขาวิชา”')}${fT('cover.college', 'วิทยาลัย')}${fT('cover.year', 'ปีการศึกษา')}${fT('cover.term', 'ภาคเรียนที่')}</div>
        ${fC('cover.showTerm', 'แสดงภาคเรียน/ปีการศึกษาบนปก')}${fC('cover.innerCover', 'มีปกใน')}${fC('cover.approval', 'มีหน้าใบรับรองโครงการ')}
        ${state.cover.approval ? `<details class="ex"><summary>ชื่อผู้ลงนามในใบรับรอง (เว้นว่างได้)</summary><div class="g2" style="background:none;white-space:normal">${fT('cover.signers.chair', 'ประธานกรรมการ')}${fT('cover.signers.c1', 'กรรมการ')}${fT('cover.signers.c2', 'กรรมการ')}${fT('cover.signers.head', 'หัวหน้าแผนกวิชา')}${fT('cover.signers.deputy', 'รองผู้อำนวยการฝ่ายวิชาการ')}</div></details>` : ''}
        ${fI('cover.logo', 'โลโก้บนปก', 'ไม่เลือก = ใช้โลโก้วิทยาลัยการอาชีพพุทธมณฑล')}`,
      done: () => has(state.cover.titleTh) && has(state.cover.major) && has(state.cover.college) && has(state.cover.year) },
  ] },
  { id: 'front', name: 'กิตติกรรมประกาศและบทคัดย่อ', d: 'คำขอบคุณ และย่อทั้งเล่มใน 1 หน้า', part: 'front', cards: [
    { t: 'กิตติกรรมประกาศ', why: 'หน้าขอบคุณผู้ช่วยให้โครงการสำเร็จ 3 ย่อหน้า ไม่เกิน 1 หน้า กดให้ AI ร่าง หรือเติมคำในช่องว่างให้ระบบเรียบเรียง',
      body: () => `${helper('กิตติกรรมประกาศ', hT('org', 'ชื่อสถานประกอบการที่ฝึกงาน', 'ศูนย์กระจายสินค้า... บริษัท... จำกัด') + hT('start', 'ฝึกงานตั้งแต่วันที่', state.ch1.start || '25 มีนาคม พ.ศ. 2569') + hT('end', 'ถึงวันที่', state.ch1.end || '21 สิงหาคม พ.ศ. 2569'), 'เรียบเรียงกิตติกรรมประกาศให้', 'hAck')}
        ${fA('ack.text', 'ข้อความกิตติกรรมประกาศ', 'Enter = ขึ้นย่อหน้าใหม่ แก้ไขเพิ่มได้', 10)}${fT('ack.date', 'เดือน ปี ท้ายหน้า', '', { ph: 'สิงหาคม 2569' })}`,
      done: () => has(state.ack.text) && has(state.ack.date) },
    { t: 'บทคัดย่อ', why: 'ย่อทั้งเล่มใน 1 หน้า: วัตถุประสงค์ › วิธีการ › ผลเป็นตัวเลข ควรทำหลังผ่านด่านบทที่ 4 แล้ว ถ้าเว้นว่างไว้ ระบบเขียนให้อัตโนมัติตอนสร้างไฟล์',
      body: () => `<button class="btn gold" data-act="autoabs">ให้ระบบเขียนร่างบทคัดย่อจากข้อมูลที่กรอก</button>${fA('abs.text', 'บทคัดย่อ', 'Enter = ขึ้นย่อหน้าใหม่', 10)}${fT('abs.keywords', 'คำสำคัญ', 'คั่นด้วยเครื่องหมายจุลภาค 3–5 คำ', { ph: 'คำที่ 1, คำที่ 2, คำที่ 3' })}`,
      done: () => has(state.abs.keywords) },
  ] },
  { id: 'ch1', name: 'บทที่ 1 บทนำ', d: 'ที่มา วัตถุประสงค์ ขอบเขต', part: 'ch1', cards: [
    { t: 'ที่มาและความสำคัญ', why: 'เล่าแบบกรวยคว่ำ 3 ย่อหน้า: สถานประกอบการ › ปัญหาที่พบพร้อมตัวเลข › “ดังนั้น คณะผู้จัดทำจึง...” กดให้ AI ร่าง หรือเติมคำในช่องว่างให้ระบบเรียบเรียง',
      body: () => `${helper('ที่มาและความสำคัญ', hT('org', 'สถานประกอบการ', 'บริษัท... จำกัด') + hT('biz', 'ประกอบธุรกิจ', 'ร้านค้าสะดวกซื้อ / รับออกแบบสื่อสิ่งพิมพ์') + hT('dept', 'แผนกที่ฝึกงาน', 'แผนกกราฟิก') + hT('duty', 'มีหน้าที่', 'ออกแบบป้ายโฆษณาให้ลูกค้า') + hT('prob', 'ปัญหาที่พบ', 'งานออกแบบถูกแก้ไขหลายรอบ') + hT('num', 'ตัวเลขยืนยันปัญหา', 'เฉลี่ย 4 รอบต่องาน') + hT('impact', 'ผลกระทบ', 'ส่งงานล่าช้า ลูกค้าไม่พอใจ') + hT('plan', 'โครงการนี้จะทำเพื่อ', 'ลดจำนวนรอบการแก้ไขงาน'), 'เรียบเรียงที่มาให้', 'hBg')}
        ${fA('ch1.bg', '1.1 ที่มาและความสำคัญของโครงการ', 'Enter = ย่อหน้าใหม่ แก้ไขเพิ่มได้', 10)}`,
      done: () => lines(state.ch1.bg).length >= 2 },
    { t: 'วัตถุประสงค์', why: '1 บรรทัด = 1 ข้อ 2–4 ข้อ ไม่ต้องพิมพ์คำว่า “เพื่อ” ระบบเติมให้ ทุกข้อต้องวัดผลได้ (ใช้คำว่า ลด เพิ่ม พัฒนา ศึกษา เปรียบเทียบ)',
      body: () => `${fA('ch1.obj', '1.2 วัตถุประสงค์', '', 5)}`, done: () => lines(state.ch1.obj).length >= 2 },
    { t: 'ขอบเขตด้านเนื้อหาและสถานที่', why: 'บอกว่าโครงการทำเรื่องอะไร ใช้หลักการใด และทำที่ไหน',
      body: () => `${fA('ch1.scopeContent', 'ขอบเขตด้านเนื้อหา', '', 3)}${fA('ch1.place', 'ขอบเขตด้านสถานที่', 'ชื่อและที่อยู่สถานประกอบการ ถึงอำเภอ จังหวัด', 2)}`,
      done: () => has(state.ch1.scopeContent) && has(state.ch1.place) },
    { t: 'ประชากรและกลุ่มตัวอย่าง', why: 'ประชากร = ทุกคนที่เกี่ยวข้อง กลุ่มตัวอย่าง = คนที่ตอบแบบสอบถามจริง (ต้องเป็นส่วนหนึ่งของประชากร) ใส่จำนวนคนด้วย',
      body: () => `${fA('ch1.population', 'ประชากร', 'ใคร + จำนวนกี่คน', 2)}${fA('ch1.sample', 'กลุ่มตัวอย่าง', 'ใคร + จำนวนกี่คน', 2)}${fA('ch1.sampling', 'วิธีได้มาของกลุ่มตัวอย่าง', 'เช่น การเลือกแบบเฉพาะเจาะจง (Purposive Sampling) เนื่องจาก...', 2)}`,
      done: () => /\d/.test(state.ch1.population) && /\d/.test(state.ch1.sample) },
    { t: 'ระยะเวลา', why: 'วันเริ่มและวันสิ้นสุดของโครงการ (ระบบนำไปใช้ในบทที่ 3 ด้วย)',
      body: () => `<div class="g2">${fT('ch1.start', 'วันเริ่ม', '', { ph: '25 มีนาคม พ.ศ. 2569' })}${fT('ch1.end', 'วันสิ้นสุด', '', { ph: '21 สิงหาคม พ.ศ. 2569' })}</div>`,
      done: () => has(state.ch1.start) && has(state.ch1.end) },
    { t: 'ผลที่คาดว่าจะได้รับ', why: 'เขียนเป็นผลลัพธ์ให้ตรงกับวัตถุประสงค์ทีละข้อ เช่น “เพื่อลดความเสียหาย” › “ความเสียหายลดลง”',
      body: () => `<button class="btn ghost sm" data-act="copyObj">คัดลอกวัตถุประสงค์มาแก้เป็นผลลัพธ์</button>${fA('ch1.expected', '1.4 ผลที่คาดว่าจะได้รับ', '1 บรรทัด = 1 ข้อ', 5)}`,
      done: () => lines(state.ch1.expected).length >= 2 },
    { t: 'นิยามศัพท์เฉพาะ', why: 'อธิบายคำเฉพาะในโครงการที่คนทั่วไปอาจเข้าใจไม่ตรงกัน 3–6 คำ',
      body: () => rep('ch1.defs', '1.5 นิยามศัพท์เฉพาะ', (b) => `<div class="g13">${fT(b + '.term', 'คำศัพท์')}${fT(b + '.mean', 'หมายถึง')}</div>`, { term: '', mean: '' }, { addLabel: 'คำ' }),
      done: () => state.ch1.defs.filter(x => has(x.term) && has(x.mean)).length >= 2 },
  ] },
  { id: 'ch2', name: 'บทที่ 2 ทฤษฎี/งานวิจัย', d: 'ความรู้ที่ใช้ และงานที่เคยมีคนทำ', part: 'ch2', cards: [
    { t: 'แนวคิดและทฤษฎีที่ใช้', why: 'เขียนเฉพาะเรื่องที่ใช้จริงในโครงการ สรุปด้วยภาษาตัวเอง และใส่ (ชื่อผู้แต่ง, ปี) ท้ายข้อความ ระบบใส่เลขหัวข้อ 2.1 2.2 ให้เอง',
      body: () => rep('ch2.theories', 'แนวคิด/ทฤษฎี', (b) => `${fT(b + '.title', 'ชื่อหัวข้อ', '', { ph: 'ทฤษฎีแผนผังก้างปลา (Fishbone Diagram)' })}${fA(b + '.body', 'เนื้อหา', 'Enter = ย่อหน้าใหม่', 6)}
        ${fI(b + '.img', 'ภาพประกอบ (ถ้ามี)')}<div class="g2">${fT(b + '.cap', 'ชื่อภาพ')}${fT(b + '.src', 'ที่มาของภาพ')}</div>`, { title: '', body: '', img: null, cap: '', src: '' }, { addLabel: 'หัวข้อ' }),
      done: () => state.ch2.theories.some(t => has(t.title) && has(t.body)) },
    { t: 'งานวิจัยที่เกี่ยวข้อง', why: 'ค้น 3–5 เรื่องจาก ThaiJO หรือ Google Scholar (ต้องมีอยู่จริง) เติมข้อมูลในตัวช่วยเขียน แล้วกด “เพิ่มงานวิจัยนี้” ทีละเรื่อง',
      body: () => `${helper('งานวิจัย 1 เรื่อง', hT('ra', 'ชื่อ–นามสกุลผู้วิจัย') + hT('ry', 'ปี พ.ศ.') + hT('rt', 'ชื่อเรื่อง') + hT('rp', 'วัตถุประสงค์เพื่อ') + hT('rs', 'กลุ่มตัวอย่าง (ถ้ามี)') + hT('rr', 'ผลการศึกษาพบว่า'), 'เพิ่มงานวิจัยนี้', 'hRes')}
        ${rep('ch2.research', 'งานวิจัยที่เพิ่มแล้ว (แก้ไขได้)', (b) => fA(b + '.text', 'ย่อหน้า', '', 3), { text: '' }, { addLabel: 'เอง' })}
        ${fA('ch2.researchSum', 'ย่อหน้าสรุปงานวิจัย', 'งานวิจัยเหล่านี้เกี่ยวกับโครงการเราอย่างไร', 3)}`,
      done: () => state.ch2.research.filter(r => has(r.text) && !/\.\.\./.test(r.text)).length >= 2 },
    { t: 'กรอบแนวคิดของโครงการ', why: 'ภาพรวม 3 ช่อง: ปัญหา › สิ่งที่ทำ › ผลลัพธ์ ระบบวาดเป็นตารางให้',
      body: () => `${fC('ch2.fw.on', 'ใส่กรอบแนวคิด')}${state.ch2.fw.on ? `<div class="g3">${fA('ch2.fw.input', 'ปัญหา (Input)', '', 4)}${fA('ch2.fw.process', 'กระบวนการ (Process)', '1 บรรทัด = 1 ข้อ', 4)}${fA('ch2.fw.output', 'ผลลัพธ์ (Output)', '1 บรรทัด = 1 ข้อ', 4)}</div>` : ''}`,
      done: () => !state.ch2.fw.on || (has(state.ch2.fw.input) && has(state.ch2.fw.process) && has(state.ch2.fw.output)) },
  ] },
  { id: 'ch3', name: 'บทที่ 3 วิธีดำเนินการ', d: 'ทำอย่างไร เก็บข้อมูลอย่างไร', part: 'ch3', cards: [
    { t: 'การศึกษาข้อมูล', why: 'เล่าข้อมูลสถานประกอบการสั้น ๆ และวิธีศึกษาปัญหา (สังเกต สอบถาม เก็บสถิติ) ประชากร เครื่องมือ สูตรสถิติ ระบบใส่ให้เอง',
      body: () => `${fA('ch3.study', '3.1 การศึกษาข้อมูล', 'Enter = ย่อหน้าใหม่', 7)}`, done: () => has(state.ch3.study) },
    { t: 'ขั้นตอนการสร้างแบบสอบถาม', why: '1 บรรทัด = 1 ขั้นตอน (ตั้งไว้ให้แล้ว แก้ได้)', body: () => fA('ch3.toolSteps', '3.4 ขั้นตอนการสร้างเครื่องมือ', '', 5), done: () => has(state.ch3.study) && lines(state.ch3.toolSteps).length >= 2 },
    { t: 'การเก็บรวบรวมข้อมูล', why: 'แจกแบบสอบถามกี่ชุด ได้คืนกี่ชุด เมื่อไร ระบบคำนวณร้อยละให้',
      body: () => `<div class="g3">${fT('ch3.distributed', 'แจก (ชุด)', '', { num: 1 })}${fT('ch3.returned', 'ได้คืน (ชุด)', '', { num: 1 })}${fT('ch3.collectDate', 'ช่วงวันที่เก็บ', '', { ph: '1–7 สิงหาคม 2569' })}</div>${fT('ch3.software', 'โปรแกรมที่ใช้วิเคราะห์ข้อมูล')}`,
      done: () => STAT.num(state.ch3.distributed) > 0 && STAT.num(state.ch3.returned) > 0 },
    { t: 'แผนการดำเนินงาน', why: 'พิมพ์ชื่อเดือนคั่นด้วยจุลภาค แล้วติ๊กเดือนที่ทำแต่ละกิจกรรม ระบบแรเงาตารางให้',
      body: () => { const tl = state.ch3.timeline, months = tl.months.split(',').map(s => s.trim()).filter(Boolean);
        return `<div class="g3">${fT('ch3.timeline.year', 'ปี พ.ศ.')}<label class="f" style="grid-column:span 2"><span>เดือน (คั่นด้วย ,)</span><input id="f_months" data-p="ch3.timeline.months" data-rerender value="${esc(tl.months)}" placeholder="มี.ค., เม.ย., พ.ค., มิ.ย."></label></div>
        ${rep('ch3.timeline.acts', 'กิจกรรม', (b) => `${fT(b + '.name', 'กิจกรรม')}<div class="months">${months.map((m, k) => `<label class="mo"><input type="checkbox" data-month="${b}" data-k="${k}" ${get(b).m.includes(k) ? 'checked' : ''}>${esc(m)}</label>`).join('')}</div>`, { name: '', m: [] }, { addLabel: 'กิจกรรม' })}`; },
      done: () => state.ch3.timeline.acts.filter(a => has(a.name) && a.m.length).length >= 3 },
  ] },
  { id: 'ch4', name: 'บทที่ 4 ผลการดำเนินการ', d: 'ผลแก้ปัญหา และผลแบบสอบถาม', part: 'ch4', cards: [
    { t: 'ผลการวิเคราะห์สาเหตุ', why: 'สาเหตุหลักของปัญหาคืออะไร ใส่ภาพแผนผังก้างปลาที่วาดใน Canva หรือ PowerPoint',
      body: () => `${fA('ch4.fishText', 'ผลการวิเคราะห์สาเหตุ', 'Enter = ย่อหน้าใหม่', 5)}${fI('ch4.fish', 'ภาพแผนผังก้างปลาของโครงการ')}${fT('ch4.fishCap', 'ชื่อภาพ')}`,
      done: () => has(state.ch4.fishText) },
    { t: 'การแก้ปัญหาตามวงจร PDCA', why: 'เล่าว่าทำอะไรในแต่ละขั้น (ถ้าไม่ได้ใช้ PDCA ให้เขียนขั้นตอนที่ทำจริงใส่ช่อง Plan–Act ตามลำดับ)',
      body: () => `<div class="g2">${fA('ch4.pdca.p', 'Plan (วางแผน)', '', 3)}${fA('ch4.pdca.d', 'Do (ปฏิบัติ)', '', 3)}${fA('ch4.pdca.c', 'Check (ตรวจสอบ)', '', 3)}${fA('ch4.pdca.a', 'Act (ปรับปรุง)', '', 3)}</div>`,
      done: () => ['p', 'd', 'c', 'a'].filter(k => has(state.ch4.pdca[k])).length >= 3 },
    { t: 'ผลก่อน–หลังทำโครงการ', why: 'หลักฐานที่ดีที่สุดว่าแก้ปัญหาได้จริง ใส่เฉพาะตัวเลขจริง ระบบคำนวณร้อยละที่เปลี่ยนแปลงให้ ถ้าค่าหลังสูงกว่า ระบบเขียนว่าเพิ่มขึ้นให้เอง ถ้าไม่มีข้อมูล เอาเครื่องหมายถูกออก',
      body: () => `${fC('ch4.ba.on', 'ใส่ตารางก่อน–หลัง')}${state.ch4.ba.on ? `${fT('ch4.ba.title', 'ชื่อตาราง')}<div class="g2">${fT('ch4.ba.beforeLabel', 'หัวคอลัมน์ “ก่อน”')}${fT('ch4.ba.afterLabel', 'หัวคอลัมน์ “หลัง”')}</div>
        ${rep('ch4.ba.rows', 'รายการ', (b) => `<div class="g31">${fT(b + '.label', 'รายการ (หน่วย)', '', { ph: 'จำนวนงานที่แก้ไข (ครั้ง/เดือน)' })}${fT(b + '.before', 'ก่อน', '', { num: 1 })}${fT(b + '.after', 'หลัง', '', { num: 1 })}<output class="calc" data-ba="${b}"></output></div>`, { label: '', before: '', after: '' }, { addLabel: 'รายการ' })}` : ''}`,
      done: () => !state.ch4.ba.on || state.ch4.ba.rows.some(r => has(r.label) && STAT.num(r.before) > 0) },
    { t: 'ข้อมูลทั่วไปของผู้ตอบแบบสอบถาม', why: 'นับจากแบบสอบถามตอนที่ 1 ว่าแต่ละตัวเลือกมีกี่คน ระบบคิดร้อยละและเขียนคำบรรยายตารางให้',
      body: () => `${rep('ch4.demo', 'หัวข้อ (เพศ อายุ ตำแหน่ง ...)', (b) => `${fT(b + '.title', 'จำแนกตาม', '', { ph: 'เพศ' })}
        ${rep(b + '.rows', 'ตัวเลือก', (r) => `<div class="g21">${fT(r + '.label', 'ตัวเลือก')}${fT(r + '.n', 'จำนวน (คน)', '', { num: 1 })}<output class="calc" data-pct="${r}"></output></div>`, { label: '', n: '' }, { addLabel: 'ตัวเลือก' })}
        <p class="sum" data-demosum="${b}"></p>`, { title: '', rows: [{ label: '', n: '' }] }, { addLabel: 'หัวข้อ' })}`,
      done: () => state.ch4.demo.length && state.ch4.demo.every(g => g.rows.reduce((a, r) => a + STAT.num(r.n), 0) > 0) },
    { t: 'ความพึงพอใจ (นับคะแนน)', why: 'แต่ละข้อ ใส่จำนวนคนที่ตอบระดับ 5 (มากที่สุด) 4 3 2 1 ระบบคำนวณค่าเฉลี่ย S.D. และระดับให้ทันที',
      body: () => `${rep('ch4.sides', 'ด้าน', (b) => `${fT(b + '.name', 'ชื่อด้าน', '', { ph: 'ด้านการออกแบบ' })}
        ${rep(b + '.items', 'ข้อคำถาม', (r) => `${fT(r + '.t', 'ข้อคำถาม')}<div class="likert">${[5, 4, 3, 2, 1].map((k, j) => fT(`${r}.c.${j}`, `ระดับ ${k}`, '', { num: 1 })).join('')}<output class="calc" data-item="${r}"></output></div>`, { t: '', c: ['', '', '', '', ''] }, { addLabel: 'ข้อ' })}
        <p class="sum" data-side="${b}"></p>`, { name: 'ด้าน', items: [{ t: '', c: ['', '', '', '', ''] }] }, { addLabel: 'ด้าน' })}<p class="sum" data-overall style="font-size:19px"></p>`,
      done: () => { const its = state.ch4.sides.flatMap(s => s.items); return its.length >= 3 && its.every(it => has(it.t) && STAT.item(it.c).n > 0); } },
    { t: 'ข้อเสนอแนะจากแบบสอบถาม', why: '1 บรรทัด = 1 ข้อ บอกจำนวนคนในวงเล็บ ถ้าไม่มีให้เว้นว่าง',
      body: () => fA('ch4.comments', 'ความคิดเห็นและข้อเสนอแนะ', '', 4), done: () => cardDone(LEVELS[LV('ch4')], 4) },
  ] },
  { id: 'ch5', name: 'บทที่ 5 สรุปผล', d: 'สรุป อภิปราย ข้อเสนอแนะ', part: 'ch5', cards: [
    { t: 'สรุปผล', why: 'เว้นว่างได้เลย ระบบสรุปจากบทที่ 4 ให้อัตโนมัติ (ข้อมูลทั่วไป ผลก่อน–หลัง ความพึงพอใจ) ถ้าอยากเขียนเอง 1 บรรทัด = 1 ข้อ',
      body: () => fA('ch5.summary', '5.1 สรุปผล (ไม่บังคับ)', '', 4), done: () => has(state.ch5.summary) || cardDone(LEVELS[LV('ch4')], 4) },
    { t: 'อภิปรายผล', why: 'อธิบายว่าทำไมผลจึงออกมาเป็นแบบนี้ แล้วเชื่อมกับทฤษฎี/งานวิจัยในบทที่ 2 ด้วยคำว่า “สอดคล้องกับ...” ใช้ตัวช่วยเขียนทีละย่อหน้า',
      body: () => `${helper('อภิปรายผล 1 ย่อหน้า', hT('dr', 'ผลที่ได้', 'ความพึงพอใจอยู่ในระดับมากที่สุด') + hT('dw', 'ทั้งนี้อาจเป็นเพราะ', 'คณะผู้จัดทำวิเคราะห์สาเหตุก่อนแก้ปัญหา') + hT('dref', 'สอดคล้องกับ (ชื่อผู้แต่ง/ผู้วิจัย ปี)', 'Ishikawa (1986)') + hT('dsay', 'ที่กล่าวว่า / ที่พบว่า', 'แผนผังก้างปลาช่วยหาสาเหตุที่แท้จริง'), 'เพิ่มย่อหน้านี้', 'hDis')}
        ${fA('ch5.discuss', '5.2 อภิปรายผล', 'Enter = ย่อหน้าใหม่', 8)}`,
      done: () => has(state.ch5.discuss) },
    { t: 'ปัญหาและอุปสรรค', why: 'สิ่งที่ทำให้งานติดขัด 1 บรรทัด = 1 ข้อ', body: () => fA('ch5.problems', '5.3 ปัญหาและอุปสรรค', '', 4), done: () => lines(state.ch5.problems).length >= 1 },
    { t: 'ข้อเสนอแนะ', why: 'ต้องมาจากผลของโครงการ 1 บรรทัด = 1 ข้อ',
      body: () => `${fA('ch5.sugUse', '5.4.1 ข้อเสนอแนะในการนำผลไปใช้', 'สถานประกอบการควร...', 3)}${fA('ch5.sugNext', '5.4.2 ข้อเสนอแนะในการทำโครงการครั้งต่อไป', 'ควรศึกษา...เพิ่มเติม', 3)}`,
      done: () => has(state.ch5.sugUse) && has(state.ch5.sugNext) },
  ] },
  { id: 'back', name: 'บรรณานุกรม ภาคผนวก ประวัติ', d: 'ส่วนท้ายของเล่ม', part: 'back', cards: [
    { t: 'บรรณานุกรม', why: 'เลือกประเภทแหล่งข้อมูล เติมช่อง แล้วกด “เพิ่มรายการ” ระบบจัดรูปแบบ APA และเรียงตามตัวอักษรให้',
      body: () => `<div class="helper"><b>ตัวช่วยเขียน: บรรณานุกรม 1 รายการ</b>
        <label class="f"><span>ประเภท</span><select data-h="bt">${['เว็บไซต์', 'หนังสือ', 'บทความวารสาร', 'งานวิจัย/โครงการ'].map(x => `<option ${H.bt === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
        <div class="g2">${hT('ba', 'ผู้แต่ง / หน่วยงาน', 'สมชาย ใจดี') + hT('by', 'ปี พ.ศ.', '2566') + hT('bti', 'ชื่อเรื่อง / ชื่อบทความ') + hT('bp', 'สำนักพิมพ์ / ชื่อวารสาร ปีที่(ฉบับที่) หน้า / สถานศึกษา') + hT('bu', 'ลิงก์ URL (เว็บไซต์)') + hT('bd', 'วันที่สืบค้น (เว็บไซต์)', '10 กุมภาพันธ์ 2569')}</div>
        <button class="btn gold sm" data-act="hBib">เพิ่มรายการ</button></div>
        ${fA('bib.text', 'รายการบรรณานุกรม (1 บรรทัด = 1 รายการ)', '', 8)}${fC('bib.sort', 'เรียงให้อัตโนมัติ (ไทย ก–ฮ ก่อน แล้วอังกฤษ A–Z)')}`,
      done: () => lines(state.bib.text).length >= 3 },
    { t: 'ภาคผนวก', why: 'อัปโหลดรูป ระบบจัดเป็นภาคผนวก ก ข ค ให้ แบบสอบถามสร้างจากข้อคำถามในบทที่ 4 อัตโนมัติ',
      body: () => `${rep('app.proposal', 'แบบเสนอขออนุมัติโครงการ (รูปสแกน)', (b) => fI(b, 'รูป'), null, { addLabel: 'หน้า' })}
        ${rep('app.photos', 'ภาพถ่ายขณะปฏิบัติงาน', (b) => `${fI(b + '.img', 'รูป')}${fT(b + '.cap', 'ชื่อภาพ')}`, { img: null, cap: '' }, { addLabel: 'ภาพ' })}
        ${rep('app.works', 'ผลงานที่จัดทำ', (b) => `${fI(b + '.img', 'รูป')}${fT(b + '.cap', 'ชื่อภาพ')}`, { img: null, cap: '' }, { addLabel: 'ภาพ' })}
        ${fC('app.questionnaire', 'ใส่แบบสอบถามความพึงพอใจ')}${rep('app.slides', 'สไลด์นำเสนอ (รูป)', (b) => fI(b, 'รูป'), null, { addLabel: 'สไลด์' })}`,
      done: () => state.app.photos.some(p => p.img) },
    { t: 'ประวัติผู้จัดทำ', why: 'ไม่ต้องใส่เลขบัตรประชาชน บ้านเลขที่ หรือเบอร์โทร ที่อยู่ใส่ถึงอำเภอ จังหวัดก็พอ',
      body: () => state.cover.members.map((m, i) => `<div class="rep"><b>${esc(m.name || 'สมาชิกคนที่ ' + (i + 1))}</b>
        <div class="g2">${fT(`cover.members.${i}.sid`, 'รหัสประจำตัว')}${fT(`cover.members.${i}.birth`, 'วัน เดือน ปีเกิด')}${fT(`cover.members.${i}.addr`, 'ที่อยู่ที่ติดต่อได้')}${fT(`cover.members.${i}.email`, 'อีเมล')}</div>
        ${fA(`cover.members.${i}.edu`, 'ประวัติการศึกษา', '1 บรรทัด = 1 ระดับ รูปแบบ: ปี | ระดับการศึกษา สถานศึกษา', 3)}${fI(`cover.members.${i}.photo`, 'รูปถ่ายหน้าตรง')}</div>`).join(''),
      done: () => state.cover.members.every(m => has(m.edu) && !/\.\.\./.test(m.edu)) },
  ] },
];

// ลำดับด่านบนแผนที่ (กิตติกรรมประกาศ/บทคัดย่อ ทำหลังรู้ผลแล้ว)
const STAGE_META = {
  cover: { icon: 'flag', short: 'ทีมและปก' }, ch1: { icon: 'bulb', short: 'บทที่ 1 บทนำ' }, ch2: { icon: 'books', short: 'บทที่ 2 ทฤษฎีและงานวิจัย' },
  ch3: { icon: 'flask', short: 'บทที่ 3 วิธีดำเนินการ' }, ch4: { icon: 'chart', short: 'บทที่ 4 ผลการดำเนินการ' }, ch5: { icon: 'check', short: 'บทที่ 5 สรุปผล' },
  front: { icon: 'heart', short: 'กิตติกรรมประกาศและบทคัดย่อ' }, back: { icon: 'mark', short: 'บรรณานุกรมและภาคผนวก' }, all: { icon: 'cup', short: 'รวมเล่มสมบูรณ์' },
};
LEVELS.sort((a, b) => Object.keys(STAGE_META).indexOf(a.id) - Object.keys(STAGE_META).indexOf(b.id));
const LV = (id) => LEVELS.findIndex(L => L.id === id);

// ช่องที่ต้องเป็นงานของกลุ่มเอง ถ้ายังเหมือนโครงการตัวอย่าง จะยังไม่นับว่าผ่าน
const OWN = {
  cover: [['cover.titleTh', 'cover.titleEn']],
  ch1: [['ch1.bg'], ['ch1.obj'], ['ch1.scopeContent'], ['ch1.population', 'ch1.sample'], null, ['ch1.expected'], ['ch1.defs']],
  ch2: [['ch2.theories'], null, ['ch2.fw']],
  ch3: [['ch3.study'], null, null, ['ch3.timeline.acts']],
  ch4: [['ch4.fishText'], ['ch4.pdca'], ['ch4.ba'], ['ch4.demo'], ['ch4.sides']],
  ch5: [null, ['ch5.discuss'], ['ch5.problems'], ['ch5.sugUse', 'ch5.sugNext']],
  front: [['ack.text'], ['abs.keywords']],
  back: [['bib.text']],
};
const isSample = (L, i) => ((OWN[L.id] || [])[i] || []).some(p => { const v = get(p); return JSON.stringify(v).length > 6 && same(v, get(p, SAMPLE)); });
const cardDone = (L, i) => { try { return !!L.cards[i].done() && !isSample(L, i); } catch { return false; } };
/** ข้อความตัวอย่างของขั้นนั้น */
function exampleOf(L, i) {
  const out = [], walk = (v) => { if (typeof v === 'string') { if (has(v) && !/^\d+$/.test(v)) out.push(v); } else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  ((OWN[L.id] || [])[i] || []).forEach(p => walk(get(p, SAMPLE)));
  return out.join('\n');
}
const levelScore = (L) => { const n = L.cards.length, d = L.cards.filter((_, i) => cardDone(L, i)).length; return { d, n, stars: d === n ? 3 : d >= n * 0.66 ? 2 : d >= n * 0.33 ? 1 : 0 }; };
const doneMap = () => Object.fromEntries(LEVELS.map(L => [L.id, levelScore(L).d]));
const starsHtml = (s) => `<span class="stars" role="img" aria-label="${s} จาก 3 ดาว">${[0, 1, 2].map(i => i < s ? '<i>★</i>' : '★').join('')}</span>`;

// ===== คำนวณสดระหว่างกรอก =====
function calc() {
  $$('[data-pct]').forEach(o => { const p = o.dataset.pct, g = get(p.replace(/\.rows\.\d+$/, '')), t = g.rows.reduce((a, r) => a + STAT.num(r.n), 0); o.textContent = t ? `ร้อยละ ${STAT.f1(STAT.num(get(p).n) / t * 100)}` : ''; });
  $$('[data-demosum]').forEach(o => { const g = get(o.dataset.demosum); o.textContent = `รวม ${g.rows.reduce((a, r) => a + STAT.num(r.n), 0)} คน`; });
  $$('[data-item]').forEach(o => { const s = STAT.item(get(o.dataset.item).c); o.innerHTML = s.n ? `n = ${s.n} · x̄ ${STAT.f2(s.mean)} · S.D. ${STAT.f2(s.sd)} · <b>${s.level}</b>` : 'ยังไม่กรอก'; });
  $$('[data-side]').forEach(o => { const s = get(o.dataset.side), g = STAT.group(s.items); o.innerHTML = g.n ? `รวม${esc(s.name)}: x̄ ${STAT.f2(g.mean)} · S.D. ${STAT.f2(g.sd)} · <b>${g.level}</b>` : ''; });
  const ov = $('[data-overall]'); if (ov) { const g = STAT.group(state.ch4.sides.flatMap(s => s.items)); ov.innerHTML = g.n ? `รวมทุกด้าน: x̄ ${STAT.f2(g.mean)} · S.D. ${STAT.f2(g.sd)} · ระดับ<b>${g.level}</b>` : ''; }
  $$('[data-ba]').forEach(o => { const r = get(o.dataset.ba); o.textContent = STAT.num(r.before) ? CHG.short(r).replace(/ (?=\d)/, 'ร้อยละ ') : ''; });
}

/** ตรวจความสอดคล้องทั้งเล่ม คืนค่า [ด่าน, ขั้น, ข้อความ] */
function checks() {
  const w = [], S = state;
  LEVELS.forEach((L, li) => L.cards.forEach((c, ci) => { if (!cardDone(L, ci)) w.push([li, ci, `${STAGE_META[L.id].short} · ${c.t}${isSample(L, ci) ? ' (ยังเป็นข้อความตัวอย่าง)' : ''}`]); }));
  const c1 = LV('ch1'), c3 = LV('ch3'), c4 = LV('ch4'), c5 = LV('ch5'), bk = LV('back');
  const no = lines(S.ch1.obj).length, ne = lines(S.ch1.expected).length;
  if (ne && no !== ne) w.push([c1, 5, `วัตถุประสงค์ ${no} ข้อ แต่ผลที่คาดว่าจะได้รับ ${ne} ข้อ`]);
  const ret = STAT.num(S.ch3.returned), dist = STAT.num(S.ch3.distributed), tots = S.ch4.demo.map(g => g.rows.reduce((a, r) => a + STAT.num(r.n), 0));
  if (ret > dist) w.push([c3, 2, `ได้แบบสอบถามคืน ${ret} ชุด มากกว่าที่แจก ${dist} ชุด`]);
  if (new Set(tots).size > 1) w.push([c4, 3, `จำนวนคนรวมในข้อมูลทั่วไปไม่เท่ากัน (${tots.join(', ')} คน)`]);
  const nItem = S.ch4.sides.flatMap(s => s.items).map(it => STAT.item(it.c).n);
  if (tots[0] && nItem.some(n => n && n !== tots[0])) w.push([c4, 4, `บางข้อมีจำนวนผู้ตอบไม่เท่ากับ ${tots[0]} คน`]);
  if (ret && tots[0] && ret !== tots[0]) w.push([c3, 2, `ได้แบบสอบถามคืน ${ret} ชุด แต่ข้อมูลทั่วไปรวม ${tots[0]} คน`]);
  if (has(S.ch1.bg) && !/\d/.test(S.ch1.bg)) w.push([c1, 0, 'ที่มาฯ ยังไม่มีตัวเลขยืนยันปัญหา']);
  if (has(S.ch5.discuss) && !/สอดคล้อง/.test(S.ch5.discuss)) w.push([c5, 1, 'อภิปรายผลยังไม่ได้เชื่อมกับทฤษฎีหรืองานวิจัย (สอดคล้องกับ...)']);
  LEVELS.forEach((L, li) => { const n = (JSON.stringify({ cover: S.cover, ch1: S.ch1, ch2: S.ch2, ch3: S.ch3, ch4: S.ch4, ch5: S.ch5, front: [S.ack, S.abs], back: S.bib }[L.id] || '').match(AI_BLANK) || []).length; if (n) w.push([li, 0, `${STAGE_META[L.id].short} ยังมีช่อง [เติม: …] ที่ต้องใส่ข้อมูลจริง ${n} จุด`]); });
  // ปีที่อ้างในเล่ม ต้องมีในบรรณานุกรม
  const cited = [...new Set([S.ch2.theories.map(t => t.body).join(' '), S.ch2.research.map(r => r.text).join(' '), S.ch5.discuss].join(' ').match(/\((?:[^()]*,\s*)?(?:19|20|25)\d\d\)/g) || [])].map(x => x.match(/\d{4}/)[0]);
  const miss = [...new Set(cited)].filter(y => !S.bib.text.includes(y));
  if (has(S.bib.text) && miss.length) w.push([bk, 0, `อ้างอิงปี ${miss.join(', ')} ในเนื้อหา แต่ไม่พบในบรรณานุกรม`]);
  return w;
}

// ===== ตัวช่วยเขียน =====
const HELP = {
  hAck() {
    const org = H.org || '…', s = H.start || state.ch1.start || '…', e = H.end || state.ch1.end || '…';
    state.ack.text = [`โครงการเรื่อง “${TITLE()}” ฉบับนี้สำเร็จลุล่วงได้ด้วยดี ด้วยความอนุเคราะห์จาก${org} ซึ่งคณะผู้จัดทำได้เข้ารับการฝึกประสบการณ์วิชาชีพ ระหว่างวันที่ ${s} ถึงวันที่ ${e} และได้นำประสบการณ์จากการปฏิบัติงานจริงมาจัดทำเป็นโครงการนี้`,
      `คณะผู้จัดทำขอขอบพระคุณ ${advTxt()} ที่ปรึกษาโครงการ ที่กรุณาให้คำแนะนำ ตรวจทาน และแก้ไขข้อบกพร่องต่าง ๆ ด้วยความเอาใจใส่ตลอดการดำเนินงาน รวมทั้งขอขอบพระคุณครูทุกท่านในแผนกวิชา${state.cover.major} ${state.cover.college} ที่ประสิทธิ์ประสาทความรู้ให้แก่คณะผู้จัดทำ`,
      'ขอขอบคุณหัวหน้างาน พนักงาน และผู้ตอบแบบสอบถามทุกท่าน ที่ให้ข้อมูลและสละเวลาตอบแบบสอบถาม ตลอดจนครอบครัวที่ให้กำลังใจและสนับสนุนเสมอมา คณะผู้จัดทำหวังเป็นอย่างยิ่งว่าโครงการนี้จะเป็นประโยชน์ต่อสถานประกอบการและผู้ที่สนใจต่อไป'].join('\n');
  },
  hBg() {
    state.ch1.bg = [`${H.org || '…'} ประกอบธุรกิจ${H.biz || '…'} คณะผู้จัดทำได้เข้ารับการฝึกประสบการณ์วิชาชีพที่${H.dept || '…'} มีหน้าที่${H.duty || '…'}`,
      `จากการปฏิบัติงานพบว่า ${H.prob || '…'}${H.num ? ' โดย' + H.num : ''} ซึ่งส่งผลให้${H.impact || '…'}`,
      `ดังนั้น คณะผู้จัดทำจึงจัดทำโครงการ “${TITLE()}” เพื่อ${H.plan || '…'}`].join('\n');
  },
  hRes() {
    if (!H.ra || !H.rt) return toast('ใส่ชื่อผู้วิจัยและชื่อเรื่องก่อน');
    state.ch2.research.push({ text: `${H.ra} (${H.ry || '…'}) ศึกษาเรื่อง ${H.rt}${H.rp ? ' มีวัตถุประสงค์เพื่อ' + H.rp : ''}${H.rs ? ' กลุ่มตัวอย่าง ได้แก่ ' + H.rs : ''} ผลการศึกษาพบว่า ${H.rr || '…'}` });
    ['ra', 'ry', 'rt', 'rp', 'rs', 'rr'].forEach(k => H[k] = '');
  },
  hDis() {
    const p = `ผลการดำเนินโครงการพบว่า ${H.dr || '…'} ทั้งนี้อาจเป็นเพราะ${H.dw || '…'}${H.dref ? ' ซึ่งสอดคล้องกับ ' + H.dref + ' ที่' + (H.dsay || '…') : ''}`;
    state.ch5.discuss = [state.ch5.discuss.trim(), p].filter(Boolean).join('\n'); ['dr', 'dw', 'dref', 'dsay'].forEach(k => H[k] = '');
  },
  hBib() {
    const t = H.bt || 'เว็บไซต์', a = H.ba || '…', y = H.by || 'ม.ป.ป.', ti = H.bti || '…', p = H.bp || '';
    const line = t === 'เว็บไซต์' ? `${a}. (${y}). ${ti}. สืบค้นเมื่อ ${H.bd || '…'}, จาก ${H.bu || '…'}`
      : t === 'งานวิจัย/โครงการ' ? `${a}. (${y}). ${ti} [โครงการ/งานวิจัย]. ${p}.` : `${a}. (${y}). ${ti}. ${p}.`;
    state.bib.text = [state.bib.text.trim(), line].filter(Boolean).join('\n'); ['ba', 'by', 'bti', 'bp', 'bu', 'bd'].forEach(k => H[k] = '');
  },
  autoabs() { state.abs.text = autoAbstract(state); },
  copyObj() { state.ch1.expected = lines(state.ch1.obj).join('\n'); },
};
