// ===== ผู้ช่วย AI =====
// กดปุ่มแล้ว AI ของครูเขียนร่างลงในหน้าต่างแชทให้เลย ช่องละไม่เกิน 3 ครั้งต่อวัน นักเรียนอ่านคัดกรองแล้วกดใส่ในช่อง
// ถ้าครูยังไม่เปิด AI หรือใช้ครบแล้ว ใช้วิธีคัดลอกคำสั่งไปถาม AI ของตัวเองแทน (aiManual)
// k: text = ย่อหน้า, list = 1 บรรทัดต่อ 1 ข้อ, rows = แยกเป็นแถวในตาราง, read = อ่านอย่างเดียว ไม่ใส่ในเล่ม
const AI_BLANK = /\[\s*เติม[^\]]*\]/g;
const AI_SPECS = [
  [/^cover\.titleTh$/, { k: 'list', pick: 1, ask: 'เสนอชื่อโครงการภาษาไทย 5 ชื่อ แต่ละชื่อบอกว่าทำอะไร กับอะไร ด้วยวิธีใด ความยาวไม่เกิน 2 บรรทัด', note: 'งานที่ทำตอนฝึกงาน ปัญหาที่เจอ และสิ่งที่อยากทำ' }],
  [/^cover\.titleEn$/, { k: 'list', pick: 1, ask: 'แปลชื่อโครงการภาษาไทยเป็นภาษาอังกฤษ 3 แบบ ใช้ตัวพิมพ์ใหญ่ขึ้นต้นคำสำคัญ', note: 'คำเฉพาะที่อยากให้ใช้' }],
  [/^ack\.text$/, { k: 'text', ask: 'ร่างกิตติกรรมประกาศ 3 ย่อหน้า: ขอบคุณสถานประกอบการ ขอบคุณครูที่ปรึกษาและครูฝึก ขอบคุณผู้ให้ข้อมูลและครอบครัว', note: 'อยากขอบคุณใครเป็นพิเศษ เรื่องอะไร' }],
  [/^abs\.text$/, { k: 'text', res: 1, ask: 'ร่างบทคัดย่อไม่เกิน 1 หน้า เรียงเป็น วัตถุประสงค์ วิธีการ ผลที่ได้', note: 'ผลที่อยากเน้น' }],
  [/^abs\.keywords$/, { k: 'line', ask: 'เสนอคำสำคัญ 5 คำ เขียนบรรทัดเดียว คั่นด้วยเครื่องหมายจุลภาค', note: 'คำที่ต้องมี' }],
  [/^ch1\.bg$/, { k: 'text', ask: 'ร่างที่มาและความสำคัญของโครงการ 3 ย่อหน้าแบบกรวยคว่ำ: 1) สถานประกอบการและงานที่ทำ 2) ปัญหาที่พบพร้อมตัวเลขยืนยันและผลกระทบ 3) ขึ้นต้นว่า “ดังนั้น คณะผู้จัดทำจึง”', note: 'บริษัททำอะไร เราทำหน้าที่อะไร ปัญหาที่เจอ เกิดบ่อยแค่ไหน' }],
  [/^ch1\.obj$/, { k: 'list', to: 1, ask: 'เสนอวัตถุประสงค์ 3 ข้อที่วัดผลได้ ขึ้นต้นด้วยคำกริยา เช่น ลด พัฒนา ศึกษา เปรียบเทียบ โดยไม่ต้องมีคำว่า “เพื่อ”', note: 'อยากให้อะไรดีขึ้น วัดจากอะไร' }],
  [/^ch1\.scopeContent$/, { k: 'text', ask: 'ร่างขอบเขตด้านเนื้อหา 1 ย่อหน้าสั้น บอกว่าโครงการทำเรื่องอะไรและใช้หลักการใด', note: 'ทำถึงไหน ไม่ทำอะไรบ้าง' }],
  [/^ch1\.place$/, { k: 'text', ask: 'เรียบเรียงข้อมูลสถานที่ที่ให้มาเป็นขอบเขตด้านสถานที่ 1 ประโยค ห้ามเดาที่อยู่', note: 'ชื่อสถานประกอบการ แผนก อำเภอ จังหวัด' }],
  [/^ch1\.population$/, { k: 'text', ask: 'เรียบเรียงข้อมูลเป็นประโยคบอกประชากร ว่าเป็นใครและมีกี่คน', note: 'ใครเกี่ยวข้องบ้าง ทั้งหมดกี่คน' }],
  [/^ch1\.sample$/, { k: 'text', ask: 'เรียบเรียงข้อมูลเป็นประโยคบอกกลุ่มตัวอย่าง ว่าเป็นใครและมีกี่คน โดยต้องเป็นส่วนหนึ่งของประชากร', note: 'ใครตอบแบบสอบถามจริง กี่คน' }],
  [/^ch1\.sampling$/, { k: 'text', ask: 'เลือกวิธีได้มาของกลุ่มตัวอย่างที่ตรงกับข้อมูล แล้วเขียนเหตุผล 1 ประโยค', note: 'เลือกคนตอบอย่างไร เพราะอะไร' }],
  [/^ch1\.expected$/, { k: 'list', ask: 'เขียนผลที่คาดว่าจะได้รับให้ตรงกับวัตถุประสงค์ทีละข้อ จำนวนข้อเท่ากัน เขียนเป็นผลลัพธ์', note: 'ใครได้ประโยชน์อะไร' }],
  [/^ch1\.defs$/, { k: 'rows', ask: 'เสนอนิยามศัพท์เฉพาะ 4 คำที่ใช้ในโครงการนี้และคนทั่วไปอาจเข้าใจไม่ตรงกัน', fmt: 'คำศัพท์ | ความหมายในโครงการนี้', note: 'คำที่อยากให้อธิบาย', row: a => ({ term: a[0], mean: a[1] || '' }), empty: x => !has(x.term) && !has(x.mean) }],
  [/^ch2\.theories$/, { k: 'rows', ask: 'เสนอชื่อแนวคิดหรือทฤษฎี 3 เรื่องที่ใช้กับโครงการนี้ได้จริง เอาเฉพาะชื่อ', fmt: 'ชื่อหัวข้อ', note: 'เครื่องมือหรือวิธีที่ใช้ทำงานจริง', row: a => ({ title: a[0], body: '', img: null, cap: '', src: '' }), empty: x => !has(x.title) && !has(x.body) }],
  [/^ch2\.theories\.\d+\.body$/, { k: 'text', of: 'title', ask: 'อธิบายแนวคิดนี้ 2–3 ย่อหน้าด้วยภาษาง่าย และบอกว่านำมาใช้กับโครงการนี้อย่างไร ตรงที่ต้องอ้างอิงให้เว้นเป็น [เติม: ผู้แต่ง, ปี]', note: 'วางข้อความจากหนังสือหรือเว็บที่อ่านมา ให้ AI ช่วยสรุป' }],
  [/^ch2\.research$/, { k: 'read', ask: 'เสนอคำค้น 6 ชุดทั้งภาษาไทยและอังกฤษ สำหรับค้นงานวิจัยที่เกี่ยวข้องใน ThaiJO และ Google Scholar พร้อมบอกว่าควรดูอะไรในบทคัดย่อ ห้ามแต่งชื่องานวิจัยหรือชื่อผู้วิจัยขึ้นมา', note: 'หัวข้อที่อยากค้นเพิ่ม', label: 'AI ช่วยหาคำค้น' }],
  [/^ch2\.research\.\d+\.text$/, { k: 'text', must: 1, ask: 'สรุปบทคัดย่อที่ให้มาเป็น 1 ย่อหน้า ตามรูปแบบ: ชื่อผู้วิจัย (ปี) ศึกษาเรื่อง … มีวัตถุประสงค์เพื่อ … กลุ่มตัวอย่าง … ผลการศึกษาพบว่า … ใช้เฉพาะข้อมูลในบทคัดย่อ', note: 'วางบทคัดย่อของงานวิจัยจริง พร้อมชื่อผู้วิจัยและปี' }],
  [/^ch2\.researchSum$/, { k: 'text', ask: 'เขียนย่อหน้าสรุปว่างานวิจัยที่ให้มาเกี่ยวข้องกับโครงการนี้อย่างไร', ctx: () => state.ch2.research.map(r => r.text).join('\n'), note: 'เรานำอะไรจากงานเหล่านั้นมาใช้' }],
  [/^ch2\.fw\.input$/, { k: 'text', ask: 'สรุปปัญหาของโครงการสำหรับช่อง Input ของกรอบแนวคิด 1–2 บรรทัด', note: 'ปัญหาหลัก' }],
  [/^ch2\.fw\.process$/, { k: 'list', ask: 'เขียนกระบวนการทำโครงการ 4–5 ข้อสำหรับช่อง Process ของกรอบแนวคิด', note: 'ขั้นตอนที่ทำจริง' }],
  [/^ch2\.fw\.output$/, { k: 'list', ask: 'เขียนผลลัพธ์ 2–4 ข้อสำหรับช่อง Output ของกรอบแนวคิด ให้ตรงกับวัตถุประสงค์', note: 'สิ่งที่ได้จากโครงการ' }],
  [/^ch3\.study$/, { k: 'text', ask: 'ร่างหัวข้อการศึกษาข้อมูล 2 ย่อหน้า: ข้อมูลสถานประกอบการโดยย่อ และวิธีที่ใช้ศึกษาปัญหา', note: 'ศึกษาปัญหาด้วยวิธีใด เช่น สังเกต สอบถาม เก็บสถิติ' }],
  [/^ch3\.toolSteps$/, { k: 'list', ask: 'เขียนขั้นตอนการสร้างแบบสอบถาม 5 ขั้น ตั้งแต่ศึกษาเอกสารจนนำไปใช้จริง', note: 'ใครช่วยตรวจแบบสอบถาม' }],
  [/^ch3\.timeline\.acts$/, { k: 'rows', ask: 'เสนอกิจกรรมในแผนการดำเนินงาน 6 กิจกรรม เรียงตามลำดับเวลา', fmt: 'ชื่อกิจกรรม', note: 'ช่วงเวลาทำโครงการ', row: a => ({ name: a[0], m: [] }), empty: x => !has(x.name) }],
  [/^ch4\.fishText$/, { k: 'text', ask: 'เรียบเรียงผลการวิเคราะห์สาเหตุของปัญหาตามแผนผังก้างปลา แยกด้านคน วิธีการ อุปกรณ์ และสภาพแวดล้อม ใช้เฉพาะสาเหตุที่ให้มา ด้านที่ไม่มีข้อมูลให้เว้นเป็น [เติม: สาเหตุ]', note: 'สาเหตุที่พบจริงแต่ละด้าน' }],
  [/^ch4\.pdca\.p$/, { k: 'text', ask: 'เรียบเรียงขั้น Plan ว่าวางแผนอะไรบ้าง 1 ย่อหน้าสั้น', note: 'วางแผนทำอะไร' }],
  [/^ch4\.pdca\.d$/, { k: 'text', ask: 'เรียบเรียงขั้น Do ว่าลงมือทำอะไรบ้าง 1 ย่อหน้าสั้น', note: 'ลงมือทำอะไรจริง' }],
  [/^ch4\.pdca\.c$/, { k: 'text', res: 1, ask: 'เรียบเรียงขั้น Check ว่าตรวจสอบผลอย่างไรและพบอะไร 1 ย่อหน้าสั้น', note: 'ตรวจผลอย่างไร ได้ผลอะไร' }],
  [/^ch4\.pdca\.a$/, { k: 'text', ask: 'เรียบเรียงขั้น Act ว่าปรับปรุงหรือทำเป็นมาตรฐานอย่างไร 1 ย่อหน้าสั้น', note: 'ปรับอะไรต่อจากผลที่ได้' }],
  [/^ch4\.ba\.rows$/, { k: 'rows', ask: 'เสนอตัวชี้วัด 3 รายการที่เก็บตัวเลขก่อนและหลังทำโครงการได้จริง ใส่หน่วยในวงเล็บ ห้ามใส่ค่าตัวเลข', fmt: 'รายการ (หน่วย)', note: 'มีข้อมูลอะไรที่นับได้', row: a => ({ label: a[0], before: '', after: '' }), empty: x => !has(x.label) && !has(x.before) && !has(x.after) }],
  [/^ch4\.demo$/, { k: 'rows', ask: 'เสนอหัวข้อข้อมูลทั่วไปของผู้ตอบแบบสอบถาม 3 หัวข้อพร้อมตัวเลือก ห้ามใส่จำนวนคน', fmt: 'หัวข้อ | ตัวเลือกที่ 1, ตัวเลือกที่ 2, ตัวเลือกที่ 3', note: 'ผู้ตอบเป็นใคร', row: a => ({ title: a[0], rows: (a[1] || '').split(/[,，、]/).map(s => s.trim()).filter(Boolean).map(s => ({ label: s, n: '' })) }), empty: x => x.rows.every(r => !has(r.n)) && x.rows.filter(r => has(r.label)).length < 1 }],
  [/^ch4\.sides\.\d+\.items$/, { k: 'rows', of: '../name', ask: 'เสนอข้อคำถามความพึงพอใจ 5 ข้อของด้านนี้ แต่ละข้อถามเรื่องเดียวและตอบเป็นระดับ 1–5 ได้ ห้ามใส่คะแนน', fmt: 'ข้อคำถาม', note: 'อยากรู้ความเห็นเรื่องอะไร', row: a => ({ t: a[0], c: ['', '', '', '', ''] }), empty: x => !has(x.t) && x.c.every(c => !has(c)) }],
  [/^ch4\.comments$/, { k: 'list', must: 1, ask: 'จัดกลุ่มความคิดเห็นจริงที่ให้มา รวมข้อที่ความหมายเหมือนกันและนับจำนวนคนใส่ในวงเล็บ ห้ามเพิ่มความเห็นใหม่', note: 'วางความคิดเห็นจริงจากแบบสอบถามทั้งหมด' }],
  [/^ch5\.summary$/, { k: 'list', res: 1, ask: 'สรุปผลโครงการให้ตรงกับวัตถุประสงค์ทีละข้อ โดยใช้ตัวเลขที่ให้มาเท่านั้น', note: 'ผลที่อยากเน้น' }],
  [/^ch5\.discuss$/, { k: 'text', res: 1, ask: 'ร่างอภิปรายผล 2 ย่อหน้า: ผลเป็นอย่างไร เพราะอะไร และสอดคล้องกับทฤษฎีหรืองานวิจัยในบทที่ 2 ที่ให้มาอย่างไร อ้างได้เฉพาะแหล่งที่อยู่ในข้อมูล', ctx: () => [...state.ch2.theories.map(t => t.title), ...state.ch2.research.map(r => r.text)].join('\n'), note: 'คิดว่าผลออกมาแบบนี้เพราะอะไร' }],
  [/^ch5\.problems$/, { k: 'list', ask: 'เรียบเรียงปัญหาและอุปสรรคที่ให้มาเป็นข้อ ๆ ถ้าไม่มีข้อมูล ให้เขียนเป็นคำถาม 4 ข้อช่วยให้นึกออก ขึ้นต้นทุกข้อด้วย [เติม: …]', note: 'อะไรทำให้งานติดขัด' }],
  [/^ch5\.sugUse$/, { k: 'list', res: 1, ask: 'เสนอข้อเสนอแนะในการนำผลไปใช้ 3 ข้อ ขึ้นต้นด้วย “สถานประกอบการควร” และมาจากผลของโครงการ', note: 'อยากให้สถานประกอบการทำอะไรต่อ' }],
  [/^ch5\.sugNext$/, { k: 'list', res: 1, ask: 'เสนอข้อเสนอแนะในการทำโครงการครั้งต่อไป 3 ข้อ ขึ้นต้นด้วย “ควรศึกษา”', note: 'ถ้าทำต่อ อยากเพิ่มอะไร' }],
  [/^bib\.text$/, { k: 'list', must: 1, ask: 'จัดรูปแบบบรรณานุกรมแบบ APA ภาษาไทย จากข้อมูลแหล่งอ้างอิงที่ให้มาเท่านั้น ข้อมูลที่ขาดให้เว้นเป็น [เติม: …]', note: 'วางชื่อผู้แต่ง ปี ชื่อเรื่อง และลิงก์ของแหล่งที่ใช้จริง' }],
];
const aiSpec = (p) => { const m = AI_SPECS.find(x => x[0].test(p)); return m && m[1]; };
const AI_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3l1.900 5.600L18.500 10.500l-5.600 1.900L11 18l-1.900-5.600L3.500 10.500l5.600-1.900zM18.500 15l.9 2.600 2.600.9-2.600.9-.9 2.600-.9-2.600-2.600-.9 2.600-.9z" fill="currentColor"/></svg>';
/** ครูเปิด AI ในระบบแล้ว */
const aiOn = () => !!(G && G.ai && G.ai.on);
/** ชื่อหัวข้อที่ใช้นับครั้ง ; '?' = ถามวิธีทำของขั้นที่เปิดอยู่ */
const aiField = (p) => p === '?' ? `?${LEVELS[view.lv].id}.${view.card}` : p;
const aiLeft = (p) => Math.max(0, G.ai.max - (G.ai.used[aiField(p)] || 0));
/** ปุ่มข้างชื่อช่อง ช่องที่เป็นข้อเท็จจริงส่วนตัว เช่น ชื่อ วันที่ จำนวนคน จะไม่มีปุ่ม */
const aiBtn = (p) => { const s = aiSpec(p); if (!s) return ''; const v = get(p); return `<button type="button" class="aib ${typeof v === 'string' && !has(v) ? 'hot' : ''}" data-ai="${esc(p)}">${AI_ICON}${s.label || 'AI ช่วยคิด'}${aiCountTag(p)}</button>`; };
const aiCountTag = (p) => aiOn() ? `<em>${aiLeft(p) ? 'เหลือ ' + aiLeft(p) : 'ครบแล้ววันนี้'}</em>` : '';
const aiMark = () => $$('[data-ai]').forEach(b => { const e = $('em', b); if (e) e.outerHTML = aiCountTag(b.dataset.ai); });

// ---------- คำสั่งที่ส่งให้ AI ----------
/** ตัดชื่อสมาชิกและที่ปรึกษาออกก่อนส่งออกนอกระบบ */
function aiHide(t) {
  const C = state.cover;
  [...C.members, ...C.advisors].forEach(m => { const full = String(m.name || '').trim(), bare = full.replace(/^(นางสาว|นาง|นาย|น\.ส\.|ว่าที่ร้อยตรี|ด\.ช\.|ด\.ญ\.)\s*/, ''); [full, bare].forEach(n => { if (n.length > 3) t = t.split(n).join('[ชื่อบุคคล]'); }); });
  return t.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[อีเมล]').replace(/\b0\d[\d-]{7,10}\b/g, '[เบอร์โทร]');
}
const aiCut = (t, n) => { t = String(t || '').trim(); return t.length > n ? t.slice(0, n) + '…' : t; };
function aiContext(p, s, skipNow) {
  const S = state, own = (k) => { const v = get(k); return has(v) && !same(v, get(k, SAMPLE)) ? v : ''; }, out = [];
  const add = (l, v, n = 500) => { if (has(v)) out.push(`${l}: ${aiCut(v, n)}`); };
  const B = S.brief || {}; add('งานที่ทำตอนฝึกงาน', B.job); add('ปัญหาที่เจอ', B.prob); add('สิ่งที่จะทำ', B.fix);
  add('ชื่อโครงการ', lines(own('cover.titleTh')).join('')); add('สาขาวิชา', S.cover.major); add('ระดับ', S.cover.level);
  if (p !== 'ch1.bg') add('ที่มาและปัญหา', own('ch1.bg'), 900);
  if (p !== 'ch1.obj') add('วัตถุประสงค์', own('ch1.obj'));
  [['ch1.scopeContent', 'ขอบเขตเนื้อหา'], ['ch1.place', 'สถานที่'], ['ch1.population', 'ประชากร'], ['ch1.sample', 'กลุ่มตัวอย่าง']].forEach(([k, l]) => { if (k !== p) add(l, own(k), 300); });
  if (s.res) { let r = ''; try { r = autoAbstract(S); } catch { /* ยังไม่มีผลบทที่ 4 */ } if (cardDone(LEVELS[LV('ch4')], 4) || cardDone(LEVELS[LV('ch4')], 2)) add('ผลที่ระบบคำนวณจากข้อมูลจริง', r, 2000); else out.push('ผลของโครงการ: ยังไม่มีข้อมูล ห้ามสมมติผล'); }
  if (s.of) { const v = s.of === '../name' ? get(p.replace(/\.items$/, '.name')) : get(p.replace(/\.\w+$/, '.' + s.of)); add('หัวข้อของช่องนี้', v); }
  if (s.ctx) add('ข้อมูลประกอบ', s.ctx(), 2500);
  const now = p === '?' || skipNow ? null : get(p); if (typeof now === 'string') add('ข้อความเดิมในช่องนี้ (ปรับปรุงจากนี้ได้)', own(p), 1500);
  return out.join('\n');
}
const aiFmt = (s) => ({ text: 'เขียนเป็นย่อหน้า ขึ้นบรรทัดใหม่เมื่อขึ้นย่อหน้าใหม่ ไม่ต้องมีหัวข้อ', list: '1 บรรทัดต่อ 1 ข้อ ไม่ต้องใส่เลขข้อหรือขีดนำหน้า', line: 'เขียนบรรทัดเดียว', read: 'เขียนเป็นข้อสั้น ๆ อ่านง่าย', rows: `1 บรรทัดต่อ 1 รายการ ตามรูปแบบนี้: ${s.fmt}` })[s.k];
function aiPrompt(p, s, note) {
  return aiHide(`ช่วยเป็นพี่เลี้ยงให้นักเรียนอาชีวศึกษาที่กำลังทำโครงการวิจัย 5 บทจากการฝึกงาน

สิ่งที่ให้ช่วย: ${s.ask}

ข้อมูลของกลุ่ม
${aiContext(p, s) || '(ยังไม่มีข้อมูล)'}${has(note) ? `\nข้อมูลเพิ่มจากนักเรียน: ${note.trim()}` : ''}

กติกา
- ใช้ภาษาไทยสุภาพ อ่านง่าย เหมาะกับรายงานระดับอาชีวศึกษา
- ใช้เฉพาะข้อมูลที่ให้มา ห้ามแต่งตัวเลข ชื่อคน ชื่อบริษัท งานวิจัย หรือแหล่งอ้างอิงขึ้นเอง
- ตรงไหนขาดข้อมูล ให้เขียนว่า [เติม: สิ่งที่ต้องหา]
- ${aiFmt(s)}
- ตอบเฉพาะเนื้อหาที่นำไปใช้ได้ ไม่ต้องมีคำเกริ่น คำลงท้าย หรือเครื่องหมาย Markdown`);
}
/** ถามวิธีทำของขั้นที่เปิดอยู่ ใช้ได้ทุกขั้น */
function aiCardSpec() {
  const c = LEVELS[view.lv].cards[view.card];
  return { k: 'read', title: c.t, ask: `อธิบายวิธีทำขั้น “${c.t}” ของ${STAGE_META[LEVELS[view.lv].id].short} ให้เข้าใจง่าย บอกเป็นขั้นตอนไม่เกิน 6 ข้อ พร้อมยกตัวอย่างสั้น ๆ 1 ตัวอย่าง และบอกข้อผิดพลาดที่พบบ่อย คำแนะนำของครูคือ: ${c.why.replace(/<[^>]+>/g, '')}`, note: 'ไม่เข้าใจตรงไหน' };
}

// ---------- คำตอบที่วางกลับมา ----------
function aiClean(t, s) {
  let a = String(t || '').replace(/\r/g, '').replace(/```\w*/g, '').split('\n').map(x => x.replace(/^\s*#{1,6}\s*/, '').replace(/\*\*|__/g, '').replace(/^\s*[-*•–]\s+/, '').trim());
  if (s.k !== 'text' && s.k !== 'read') a = a.map(x => x.replace(/^(?:ข้อ(?:ที่)?\s*)?[\d๐-๙]{1,2}\s*[.)]\s+/, ''));
  a = a.filter(x => x && !/^\|?[\s:|-]+\|?$/.test(x));
  if (s.k === 'rows') a = a.map(x => x.replace(/^\|\s*|\s*\|$/g, '')).filter(x => x !== s.fmt);
  if (s.to) a = a.map(x => x.replace(/^เพื่อ\s*/, ''));
  return a.join(s.k === 'line' ? ', ' : '\n');
}
/** จุดที่ต้องตรวจเอง: ช่องว่าง อ้างอิง และตัวเลขที่ไม่มีในข้อมูลของกลุ่ม */
function aiFlags(t, note, p, s) {
  const th = (x) => x.replace(/[๐-๙]/g, d => '๐๑๒๓๔๕๖๗๘๙'.indexOf(d)), src = th(aiContext(p, s, true) + ' ' + (note || '')).replace(/,(?=\d{3})/g, ''), uniq = (a) => [...new Set(a)];
  const blank = uniq(t.match(AI_BLANK) || []), body = th(t.replace(AI_BLANK, ' '));
  const known = new Set(src.match(/\d+(?:\.\d+)?/g) || []);
  const cite = uniq((body.match(/[^\s()]+\s?\([^()]*(?:19|20|24|25)\d\d[^()]*\)|\([^()]*(?:19|20|24|25)\d\d[^()]*\)/g) || [])).filter(c => !src.includes(c));
  const rest = cite.reduce((a, c) => a.split(c).join(' '), body);
  return { blank, cite, num: uniq((rest.replace(/,(?=\d{3})/g, '').match(/\d+(?:\.\d+)?/g) || []).filter(n => !known.has(n))) };
}
function aiFlagHtml(t, note, p, s) {
  if (!has(t)) return '';
  const f = aiFlags(t, note, p, s), li = (l, a) => a.length ? `<li><b>${l}</b> ${a.slice(0, 8).map(x => `<mark>${esc(x)}</mark>`).join(' ')}${a.length > 8 ? ` และอีก ${a.length - 8} จุด` : ''}</li>` : '';
  const x = li('ช่องที่ต้องเติมเอง', f.blank) + li('ตัวเลขที่ไม่มีในข้อมูลของกลุ่ม', f.num) + li('อ้างอิงที่ต้องค้นว่ามีจริง', f.cite);
  return x ? `<div class="aiflag"><b>จุดที่ต้องตรวจ</b><ul>${x}</ul></div>` : '<p class="mut">ไม่พบตัวเลขหรืออ้างอิงแปลกปลอม แต่ยังต้องอ่านเองทุกบรรทัด</p>';
}
function aiCopy(t) {
  const x = document.createElement('textarea'); x.value = t; x.readOnly = true; x.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;font-size:16px'; (dlg.open ? dlg : document.body).appendChild(x);
  x.focus({ preventScroll: true }); x.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand('copy'); } catch { /* ลองอีกวิธีด้านล่าง */ } x.remove();
  if (ok) return Promise.resolve(true);
  return navigator.clipboard ? navigator.clipboard.writeText(t).then(() => true, () => false) : Promise.resolve(false);
}

// ---------- หน้าต่างผู้ช่วย ----------
const AID = {}; // ข้อความที่พิมพ์ค้างไว้ของแต่ละช่อง (วิธีคัดลอกเอง)
const AIBUSY = {}; // ช่องที่ AI กำลังเขียน
const aiKey = (p) => `r5-ai-${G.id}|${aiField(p)}`;
/** คำตอบเดิมเก็บในเครื่อง เปิดดูซ้ำได้โดยไม่เสียครั้ง */
const aiMem = (k) => { try { const d = JSON.parse(lsGet(k)); if (d && Array.isArray(d.log)) return d; } catch { /* ข้อมูลเดิมเสีย เริ่มใหม่ */ } return { log: [] }; };
const aiKeep = (k, d) => lsSet(k, JSON.stringify({ log: d.log.filter(m => !m.err).slice(-8), old: d.old }));
const briefOk = () => { const b = (state && state.brief) || {}; return has(b.job) && has(b.prob); };
/** มีข้อมูลพอให้ AI เขียนโดยไม่ต้องถามก่อน */
const aiKnows = () => briefOk() || lines(state.ch1.bg).length > 1 && !same(state.ch1.bg, SAMPLE.ch1.bg);
const BRIEF = [['job', 'ฝึกงานที่ไหน ทำหน้าที่อะไร', 'เช่น ร้านป้ายโฆษณา ทำหน้าที่ออกแบบป้ายไวนิล'], ['prob', 'เจอปัญหาอะไร', 'เช่น ลูกค้าแก้แบบหลายรอบ งานเสร็จช้า'], ['fix', 'จะทำอะไรเพื่อแก้', 'เช่น ทำแบบฟอร์มรับงานและคลังตัวอย่าง (ไม่แน่ใจ เว้นไว้ได้)']];
const briefForm = (b) => `<form id="brF"><b>เล่าสั้น ๆ ครั้งเดียว ใช้ได้ทุกช่อง</b>${BRIEF.map(([k, l, ph]) => `<label class="f"><span>${l}</span><textarea rows="2" maxlength="500" data-br="${k}" placeholder="${ph}">${esc(((state.brief || {})[k]) || '')}</textarea></label>`).join('')}<small>ห้ามใส่ชื่อคน เบอร์โทร หรือความลับของบริษัท</small><p id="brM" role="alert"></p><button class="btn gold">${b}</button></form>`;
function briefBind(next) {
  $('#brF').oninput = (e) => { const k = e.target.dataset.br; if (!k) return; state.brief = { job: '', prob: '', fix: '', ...state.brief, [k]: e.target.value }; queueSave(); };
  $('#brF').onsubmit = (e) => { e.preventDefault(); if (!briefOk()) { $('#brM').innerHTML = '<span class="warn" style="display:block">ตอบ 2 ข้อแรกก่อน พิมพ์สั้น ๆ ก็ได้</span>'; return $(`[data-br="${has((state.brief || {}).job) ? 'prob' : 'job'}"]`).focus(); } next(); };
}
/** เล่างานของกลุ่ม จากหน้าแผนที่ */
function briefOpen() {
  openDlg(`<h2>เล่างานของกลุ่มให้ AI ฟัง</h2>${briefForm('บันทึก แล้วเริ่มตั้งชื่อโครงการ')}<div class="dact"><button type="button" class="btn ghost" data-close>ไว้ก่อน</button></div>`);
  briefBind(() => { dlg.close(); go({ name: 'level', lv: 0, card: 0 }); aiOpen('cover.titleTh'); });
}
function aiTitle(p, s) { const from = $(`[data-ai="${CSS.escape(p)}"]`), box = from && from.closest('.f,.rep'); return s.title || (box && $('span,b', box) ? $('span,b', box).firstChild.textContent.trim() : 'ช่องนี้'); }
/** ใส่คำตอบลงในช่อง ; join = ต่อท้ายข้อความเดิม */
function aiPut(p, s, t, join) {
  if (s.k === 'rows') { const a = get(p), add = lines(t).map(l => s.row(l.split('|').map(x => x.trim()))); set(p, [...a.filter(x => !s.empty(x)), ...add]); }
  else set(p, join ? [get(p).trim(), t].join('\n') : t);
  dlg.close(); queueSave(); render();
  const n = (t.match(AI_BLANK) || []).length; toast(n ? `ใส่ให้แล้ว เหลือเติมเอง ${n} จุดที่เขียนว่า [เติม: …]` : 'ใส่ให้แล้ว อ่านทวนในช่องอีกครั้ง', 5000);
  const el = document.getElementById(idOf(p)); if (el) el.scrollIntoView({ block: 'center' });
}
function aiOpen(p) {
  const s = p === '?' ? aiCardSpec() : aiSpec(p); if (!s) return;
  if (!aiOn()) return aiManual(p);
  const g = G, k = aiKey(p), field = aiField(p), d = aiMem(k), read = s.k === 'read', name = aiTitle(p, s);
  openDlg(`<div class="aih"><h2>${read ? 'ถาม AI' : 'AI ช่วยคิด'}: ${esc(name)}</h2><button type="button" class="ic" data-close aria-label="ปิด">✕</button></div>
  <p class="aiwarn"><b>อ่านและคัดกรองก่อนนำไปใช้จริง</b> ผู้ตอบคือ AI ไม่ใช่คน อาจแต่งตัวเลข ชื่อ หรืองานวิจัยขึ้นเอง</p>
  <div class="cmsgs aichat" role="log" aria-live="polite" tabindex="0"></div>
  <form class="cform" id="aiForm"><div class="csend"><textarea id="aiN" rows="2" maxlength="1500" aria-label="บอก AI" placeholder="${s.must ? esc(s.note) : 'อยากให้ปรับอะไร พิมพ์บอกได้'}"></textarea><button class="btn">ส่ง</button></div>
  <div class="aifoot"><span id="aiLeft"></span><button type="button" class="lnk" id="aiMan">ใช้ AI ของตัวเอง</button>${d.old !== undefined ? '<button type="button" class="lnk" id="aiUndo">คืนข้อความเดิม</button>' : ''}</div></form>`);
  dlg.scrollTop = 0; dlg.dataset.ai = k;
  const M = $('.aichat', dlg), N = $('#aiN'), B = $('#aiForm .btn'), here = () => dlg.open && dlg.dataset.ai === k && M.isConnected;
  const cur = () => { const v = read ? '' : get(p); return typeof v === 'string' && has(v); };
  const quick = s.pick ? ['ขอชื่อแบบอื่น'] : s.must ? [] : s.k === 'text' ? ['สั้นลง', 'ละเอียดขึ้น', 'เขียนใหม่อีกแบบ'] : read ? [] : ['สั้นลง', 'ขอแบบอื่น'];
  const acts = (m, i) => s.pick ? '' : read ? '' : `<div class="dact"><button type="button" class="btn ${i ? 'ghost sm' : 'gold'}" data-use="${m.i}">${s.k === 'rows' ? 'อ่านแล้ว เพิ่มลงรายการ' : cur() ? 'อ่านแล้ว แทนข้อความเดิม' : 'อ่านแล้ว ใส่ในช่อง'}</button>${!i && cur() && s.k !== 'line' ? `<button type="button" class="btn ghost" data-use="${m.i}" data-join="1">ต่อท้าย</button>` : ''}</div>`;
  const last = () => d.log.filter(m => !m.me && !m.err).at(-1);
  function draw(ask) {
    if (!here()) return;
    const L = last(), left = aiLeft(p), busy = AIBUSY[k];
    M.innerHTML = d.log.map((m, i) => { m.i = i; if (m.me) return `<div class="msg me"><p>${esc(m.text)}</p></div>`; if (m.err) return `<div class="msg"><p class="warn">${esc(m.text)}</p></div>`;
      const old = m !== L, body = s.pick ? `<div class="aipick">${lines(m.text).map(t => `<button type="button" data-pick="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : `<p>${esc(m.text)}</p>`;
      return `<div class="msg ai"><small><b>AI</b>${s.pick ? ' แตะชื่อที่ชอบ ใส่ให้เลย' : ''}</small>${body}${m.cut ? '<p class="mut">ข้อความยาวเกิน ท้ายอาจไม่จบประโยค</p>' : ''}${old || read || s.pick ? '' : aiFlagHtml(m.text, d.log.filter(x => x.me).map(x => x.text).join(' '), p, s)}${acts(m, old ? 1 : 0)}</div>`; }).join('')
      + (busy ? '<div class="msg ai"><small><b>AI</b></small><p class="aidots">กำลังเขียนให้ <i></i><i></i><i></i></p></div>' : ask ? `<div class="msg ai wide"><small><b>AI</b></small>${ask}</div>` : L && left && quick.length ? `<div class="aiq">${quick.map(q => `<button type="button" class="aib" data-q="${q}">${q}</button>`).join('')}</div>` : '');
    $('#aiLeft').textContent = left ? `หัวข้อนี้เหลือ ${left}/${G.ai.max} ครั้งวันนี้` : `ใช้ครบ ${G.ai.max} ครั้งแล้ว พรุ่งนี้ใช้ได้ใหม่`;
    N.disabled = B.disabled = !!busy || !left || !!ask;
    const lastMsg = M.lastElementChild; if (lastMsg) M.scrollTop = Math.max(0, (busy ? M.scrollHeight : (L && !ask ? $$('.msg.ai', M).at(-1) : lastMsg).offsetTop - M.offsetTop - 8));
  }
  async function send(note) {
    if (AIBUSY[k] || G !== g) return;
    if (!aiLeft(p)) return draw();
    const L = last(), prev = note && L ? L.text : '', data = p === '?' && !note ? '' : aiHide(aiContext(p, s, !!prev));
    d.log = d.log.filter(m => !m.err); if (note) d.log.push({ me: 1, text: note });
    AIBUSY[k] = 1; draw();
    try {
      const r = await run('aiAsk', g.id, g.key, field, { ask: s.ask, data, note: aiHide(note), prev, k: s.k, fmt: aiFmt(s) });
      d.log.push({ text: aiClean(r.text, s) || r.text, cut: r.cut }); if (G === g) G.ai = r.ai; aiKeep(k, d); N.value = '';
      if (G === g) aiMark(); delete AIBUSY[k];
      if (here()) draw(); else if (G === g) toast('AI เขียนเสร็จแล้ว กดปุ่ม AI ของช่องเดิมเพื่ออ่าน', 5000);
    } catch (e) {
      delete AIBUSY[k]; if (note) { d.log.pop(); N.value = note; }
      const t = errText(e); if (/ครบ/.test(t) && G === g) syncNow();
      d.log.push({ err: 1, text: t }); if (here()) draw(); if (G === g) pinChanged(e);
    }
  }
  M.onclick = (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.q) return send(t.dataset.q);
    if (t.dataset.pick === undefined && t.dataset.use === undefined) return;
    if (s.k !== 'rows') { d.old = get(p); aiKeep(k, d); }
    if (t.dataset.pick !== undefined) aiPut(p, s, t.dataset.pick); else aiPut(p, s, d.log[+t.dataset.use].text, !!t.dataset.join);
  };
  $('#aiForm').onsubmit = (e) => { e.preventDefault(); const t = N.value.trim(); if (t) send(t); };
  N.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches && !s.must) { e.preventDefault(); $('#aiForm').requestSubmit(); } };
  $('#aiMan').onclick = () => aiManual(p);
  if ($('#aiUndo')) $('#aiUndo').onclick = () => { set(p, d.old); d.old = undefined; aiKeep(k, d); dlg.close(); queueSave(); render(); toast('คืนข้อความเดิมให้แล้ว'); };
  if (AIBUSY[k] || last() || !aiLeft(p)) return draw();
  if (s.must) { draw(`<p>${esc(s.note)} ในช่องด้านล่าง แล้วกดส่ง AI จะเรียบเรียงให้</p>`); N.disabled = B.disabled = false; return N.focus(); }
  if (!aiKnows() && p !== '?') { draw(briefForm('ให้ AI เขียนเลย')); return briefBind(() => send('')); }
  send('');
}
/** วิธีสำรอง: คัดลอกคำสั่งไปถาม AI ของตัวเอง แล้ววางคำตอบกลับมา */
function aiManual(p) {
  const s = p === '?' ? aiCardSpec() : aiSpec(p); if (!s) return; delete dlg.dataset.ai;
  const key = G.id + (p === '?' ? `?${view.lv}.${view.card}` : p), d = AID[key] = AID[key] || { note: '', ans: '' }, read = s.k === 'read', cur = p === '?' || read ? '' : get(p), old = typeof cur === 'string' ? has(cur) : false;
  const name = aiTitle(p, s);
  openDlg(`<h2>${read ? 'ถาม AI' : 'AI ช่วยคิด'}: ${esc(name)}</h2>
  <p class="aiwarn"><b>อ่านและคัดกรองก่อนนำไปใช้จริง</b> AI อาจแต่งตัวเลข ชื่อคน หรืองานวิจัยขึ้นมาเอง ต้องตรวจกับงานจริงของกลุ่ม แล้วแก้เป็นภาษาของตัวเอง</p>
  <div class="aistep"><b>1. บอกข้อมูลจริงของกลุ่ม</b><label class="f"><span class="vh">ข้อมูลเพิ่ม</span><textarea id="aiN" rows="3" placeholder="${esc(s.note)}">${esc(d.note)}</textarea></label><small>${s.must ? 'ช่องนี้ต้องใส่ข้อมูลจริงก่อน ' : 'ไม่บังคับ แต่ยิ่งบอกละเอียด คำตอบยิ่งตรง '}ห้ามใส่ชื่อคน เบอร์โทร หรือความลับของบริษัท</small></div>
  <div class="aistep"><b>2. คัดลอกคำสั่งไปถาม AI</b><p class="mut">ระบบรวมข้อมูลของกลุ่มไว้ในคำสั่งแล้ว เปิด AI วางในช่องแชท แล้วกดส่ง</p><div class="dact"><a class="btn" data-aigo href="https://gemini.google.com/app" target="_blank" rel="noopener">คัดลอกแล้วเปิด Gemini</a><a class="btn" data-aigo href="https://chatgpt.com/" target="_blank" rel="noopener">คัดลอกแล้วเปิด ChatGPT</a><button type="button" class="btn ghost" id="aiC">คัดลอกอย่างเดียว</button></div><p id="aiS" role="status"></p><details class="ex"><summary>ดูคำสั่งที่จะส่ง</summary><div id="aiP"></div></details></div>
  ${read ? '<div class="dact"><button type="button" class="btn ghost" data-close>ปิด</button></div>' : `<div class="aistep"><b>3. วางคำตอบกลับมา แล้วคัดกรอง</b><label class="f"><span class="vh">คำตอบจาก AI</span><textarea id="aiA" rows="7" placeholder="${s.pick ? 'วางคำตอบ แล้วลบให้เหลือชื่อที่เลือก' : 'วางคำตอบจาก AI ตรงนี้ แก้ไขได้เลย'}">${esc(d.ans)}</textarea></label><div id="aiF" role="status"></div>
  <label class="chk"><input type="checkbox" id="aiK"> อ่านครบแล้ว ตรวจตัวเลข ชื่อ และแหล่งอ้างอิงแล้ว</label><p id="aiM" role="alert"></p><div class="dact"><button type="button" class="btn gold" id="aiU" disabled>${s.k === 'rows' ? 'เพิ่มลงในรายการ' : old ? 'แทนข้อความเดิม' : 'ใส่ในช่อง'}</button>${old && s.k !== 'line' && !s.pick ? '<button type="button" class="btn ghost" id="aiJ" disabled>ต่อท้ายข้อความเดิม</button>' : ''}<button type="button" class="btn ghost" data-close>ปิด</button></div></div>`}`);
  dlg.scrollTop = 0;
  const N = $('#aiN'), A = $('#aiA'), say = (t, bad_) => { $('#aiS').innerHTML = `<span class="${bad_ ? 'warn' : 'note'}" style="display:block">${t}</span>`; };
  const prompt = () => aiPrompt(p, s, N.value), show = () => { $('#aiP').textContent = prompt(); };
  const ready = () => !s.must || has(N.value), copy = (e) => {
    if (!ready()) { e.preventDefault(); say('ใส่ข้อมูลจริงในข้อ 1 ก่อน AI จะได้ไม่แต่งเอง', 1); return N.focus(); }
    aiCopy(prompt()).then(ok => ok ? say(read ? 'คัดลอกแล้ว วางในช่องแชทของ AI แล้วกดส่งได้เลย' : 'คัดลอกแล้ว วางในช่องแชทของ AI แล้วกดส่ง ได้คำตอบแล้วคัดลอกกลับมาวางในข้อ 3') : (say('เครื่องนี้คัดลอกเองไม่ได้ เปิด “ดูคำสั่งที่จะส่ง” แล้วกดค้างเพื่อคัดลอก', 1), $('#aiP').parentElement.open = true));
  };
  show(); N.oninput = () => { d.note = N.value; show(); if (A) flag(); };
  $$('[data-aigo]', dlg).forEach(a => { a.onclick = copy; }); $('#aiC').onclick = copy;
  if (!A) return;
  const K = $('#aiK'), U = $('#aiU'), J = $('#aiJ'), flag = () => { $('#aiF').innerHTML = aiFlagHtml(aiClean(A.value, s), N.value, p, s); }, lock = () => { U.disabled = !(K.checked && has(A.value)); if (J) J.disabled = U.disabled; };
  A.oninput = () => { d.ans = A.value; K.checked = false; flag(); lock(); }; K.onchange = lock; flag();
  const use = (join) => {
    const t = aiClean(A.value, s); if (!has(t)) return;
    if (s.pick && lines(t).length > 2) { $('#aiM').innerHTML = '<span class="warn">เลือกมาชื่อเดียวก่อน ลบชื่ออื่นออก</span>'; return A.focus(); }
    delete AID[key]; aiPut(p, s, t, join);
  };
  U.onclick = () => use(false); if (J) J.onclick = () => use(true);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ai]'); if (!b || !state || !G) return; e.preventDefault(); b.focus({ preventScroll: true }); aiOpen(b.dataset.ai); });
