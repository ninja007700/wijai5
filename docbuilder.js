// ===== ตัวสร้างไฟล์ Word เล่มโครงงาน 5 บท (ใช้ได้ทั้งในเบราว์เซอร์และ Node) =====
// buildDoc(docx, D, BUILTIN) -> docx.Document

// ---------- สถิติ ----------
const STAT = {
  num: (x) => { const n = parseFloat(String(x ?? '').replace(/,/g, '')); return isFinite(n) ? n : 0; },
  level: (m) => m >= 4.5 ? 'มากที่สุด' : m >= 3.5 ? 'มาก' : m >= 2.5 ? 'ปานกลาง' : m >= 1.5 ? 'น้อย' : 'น้อยที่สุด',
  // c = [จำนวนคนที่ตอบ 5,4,3,2,1]
  sums(c) {
    let n = 0, s = 0, s2 = 0;
    [5, 4, 3, 2, 1].forEach((k, i) => { const f = STAT.num(c[i]); n += f; s += k * f; s2 += k * k * f; });
    return { n, s, s2 };
  },
  fromSums({ n, s, s2 }) {
    const mean = n ? s / n : 0;
    const sd = n > 1 ? Math.sqrt(Math.max(0, (n * s2 - s * s) / (n * (n - 1)))) : 0;
    return { n, mean, sd, level: STAT.level(mean) };
  },
  item(c) { return STAT.fromSums(STAT.sums(c)); },
  group(items) {
    const t = { n: 0, s: 0, s2: 0 };
    items.forEach(it => { const x = STAT.sums(it.c); t.n += x.n; t.s += x.s; t.s2 += x.s2; });
    return STAT.fromSums(t);
  },
  f2: (x) => (Math.round(x * 100) / 100).toFixed(2),
  f1: (x) => (Math.round(x * 10) / 10).toFixed(1),
  comma: (x) => STAT.num(x).toLocaleString('en-US', { maximumFractionDigits: 2 }),
};

// ผลก่อน-หลัง: รองรับทั้งลดลง เพิ่มขึ้น และเท่าเดิม
const CHG = {
  name: (r) => String(r.label || '').replace(/\s*\(.*\)\s*$/, ''),
  pct: (r) => { const b = STAT.num(r.before), a = STAT.num(r.after); return b ? Math.abs(b - a) / b * 100 : 0; },
  short: (r) => { const b = STAT.num(r.before), a = STAT.num(r.after); return a === b ? 'เท่าเดิม' : (a < b ? 'ลดลง ' : 'เพิ่มขึ้น ') + (b ? STAT.f1(CHG.pct(r)) : '-'); },
  text: (r) => { const b = STAT.num(r.before), a = STAT.num(r.after);
    if (a === b) return `${CHG.name(r)}เท่าเดิม (${STAT.comma(a)})`;
    return `${CHG.name(r)}${a < b ? 'ลดลง' : 'เพิ่มขึ้น'}จาก ${STAT.comma(b)} ${a < b ? 'เหลือ' : 'เป็น'} ${STAT.comma(a)}${b ? ' คิดเป็นร้อยละ ' + STAT.f1(CHG.pct(r)) : ''}`; },
};

const lines = (t) => String(t || '').split(/\n/).map(s => s.trim()).filter(Boolean);

function buildDoc(d, D, BUILTIN, part = 'all') {
  const ALL = part === 'all';
  const { Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, VerticalAlign,
    ShadingType, TabStopType, TableLayoutType, HeightRule, LineRuleType, ImageRun, Bookmark, PageReference,
    Header, PageNumber, NumberFormat, SectionType, HeadingLevel, Document } = d;

  const FONT = D.font || 'TH SarabunPSK';
  const FF = { ascii: FONT, hAnsi: FONT, cs: FONT, eastAsia: FONT };
  const LANG = { value: 'en-US', eastAsia: 'th-TH', bidirectional: 'th-TH' };
  const SZ = 32, PAGE_W = 8306, IND = 851;
  const C0 = D.cover, TITLE = lines(C0.titleTh).join('');

  // ---------- ตัดคำไทยด้วย Zero-Width Space ----------
  const THAI = /[\u0E00-\u0E7F]/;
  const seg = (typeof Intl !== 'undefined' && Intl.Segmenter) ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
  const zw = (s) => {
    s = String(s ?? '').replace(/\u200B/g, '');
    if (!seg || !THAI.test(s)) return s;
    let out = '', prev = '';
    for (const { segment } of seg.segment(s)) {
      if (prev && THAI.test(prev.slice(-1)) && THAI.test(segment[0])) out += '\u200B';
      out += segment; prev = segment;
    }
    return out;
  };

  // ---------- ตัวช่วย ----------
  const R = (text, o = {}) => new TextRun({ text: zw(text), font: FF, language: LANG, size: o.size || SZ, bold: o.bold, italics: o.italics, break: o.break });
  // ข้อความ: string, หรือ array ของ string / [text, {bold}] / TextRun
  const runs = (x, o = {}) => (Array.isArray(x) ? x : [x]).flatMap(it => {
    if (it == null) return [];
    if (typeof it === 'string') return [R(it, o)];
    if (Array.isArray(it)) return [R(it[0], { ...o, ...it[1] })];
    return [it];
  });
  const P = (x, o = {}) => new Paragraph({
    children: o.children || runs(x, o),
    alignment: o.align === 'c' ? AlignmentType.CENTER : o.align === 'r' ? AlignmentType.RIGHT : o.align === 'j' ? AlignmentType.THAI_DISTRIBUTE : AlignmentType.LEFT,
    spacing: { before: o.before || 0, after: o.after || 0, line: 240, lineRule: LineRuleType.AUTO },
    indent: (o.indent != null || o.hanging != null || o.first != null || o.right != null) ? { left: o.indent || 0, hanging: o.hanging, firstLine: o.first, right: o.right } : undefined,
    keepNext: o.keepNext, keepLines: o.keepLines, pageBreakBefore: o.pageBreak, tabStops: o.tabs, heading: o.heading,
  });
  const B = (t, o = {}) => P(t, { align: 'j', first: IND, ...o });
  const BL = (text, o) => lines(text).map(t => B(t, o));
  const L = (num, text, o = {}) => {
    const base = o.base ?? IND, hang = o.hang || (String(num).length > 3 ? 567 : 397);
    return P([num + '\t', ...(Array.isArray(text) ? text : [text])], { align: 'j', ...o, indent: base + hang, hanging: hang, tabs: [{ type: TabStopType.LEFT, position: base + hang }] });
  };
  const NL = (text, o) => lines(text).map((t, i) => L(`${i + 1}.`, t, o));
  const C = (t, o = {}) => P(t, { align: 'c', ...o });
  const SP = (n = 1) => Array.from({ length: n }, () => P(''));

  // bookmarks + สารบัญ
  let bmN = 0;
  const TOC = [], LOT = [], LOF = [], FRONT = [];
  const mark = (list, text, lvl = 0) => { const id = `bm${++bmN}`; list.push({ text, id, lvl }); return id; };
  const BM = (id, kids) => new Bookmark({ id, children: kids });

  const H1 = (n, title, o = {}) => {
    const id = mark(TOC, `บทที่ ${n} ${title}`, 0);
    return new Paragraph({
      heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, pageBreakBefore: o.pageBreak !== false, keepNext: true,
      spacing: { before: 0, after: 240, line: 240, lineRule: LineRuleType.AUTO },
      children: [BM(id, [R(`บทที่ ${n}`, { size: 40, bold: true })]), R('', { break: 1, size: 40 }), R(title, { size: 40, bold: true })],
    });
  };
  const TITLEPAGE = (title, list = TOC, o = {}) => {
    const id = list ? mark(list, title, 0) : null;
    return new Paragraph({
      heading: o.heading ? HeadingLevel.HEADING_1 : undefined, alignment: AlignmentType.CENTER, pageBreakBefore: o.pageBreak !== false, keepNext: true,
      spacing: { before: o.before || 0, after: o.after ?? 240, line: 240, lineRule: LineRuleType.AUTO },
      children: id ? [BM(id, [R(title, { size: o.size || 40, bold: true })])] : [R(title, { size: o.size || 40, bold: true })],
    });
  };
  const H2 = (t, o = {}) => {
    const id = mark(TOC, t, 1);
    return new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, spacing: { before: o.before ?? 200, after: 60, line: 240, lineRule: LineRuleType.AUTO },
      children: [BM(id, [R(t, { size: 36, bold: true })])] });
  };
  const H3 = (t, o = {}) => P(t, { bold: true, keepNext: true, before: o.before ?? 80, heading: HeadingLevel.HEADING_3 });

  // ตาราง
  const bd = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
  const nob = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const cell = (spec, w, o = {}) => {
    if (spec == null) spec = '';
    if (typeof spec !== 'object' || Array.isArray(spec)) spec = { t: spec };
    const sz = spec.sz || o.sz || 30;
    const ls = Array.isArray(spec.t) ? spec.t : [spec.t];
    const kids = spec.kids || ls.map(l => P(l ?? '', { size: sz, bold: spec.b ?? o.b, align: spec.a || o.a, keepNext: o.keep }));
    const B4 = o.noBorder ? { top: nob, bottom: nob, left: nob, right: nob } : { top: bd, bottom: bd, left: bd, right: bd };
    return new TableCell({
      children: kids, width: { size: w, type: WidthType.DXA }, columnSpan: spec.cs, rowSpan: spec.rs, borders: B4,
      verticalAlign: (spec.v || o.v) === 'c' ? VerticalAlign.CENTER : VerticalAlign.TOP,
      shading: spec.sh ? { fill: spec.sh, type: ShadingType.CLEAR, color: 'auto' } : undefined,
      margins: { top: 20, bottom: 20, left: 80, right: 80 },
    });
  };
  const T = (rows, widths, o = {}) => {
    const occ = {};
    const trs = rows.map((r, ri) => {
      const head = ri < (o.header || 0);
      let col = 0;
      const cells = r.map(sp => {
        const s = (sp && typeof sp === 'object' && !Array.isArray(sp)) ? sp : { t: sp };
        while (occ[ri] && occ[ri][col]) col++;
        const cs = s.cs || 1, w = widths.slice(col, col + cs).reduce((a, b) => a + b, 0);
        if (s.rs > 1) for (let k = 1; k < s.rs; k++) { occ[ri + k] = occ[ri + k] || {}; for (let c = col; c < col + cs; c++) occ[ri + k][c] = 1; }
        const a = head ? 'c' : (s.a || (o.aligns || [])[col]);
        col += cs;
        return cell(s, w, { sz: o.sz, noBorder: o.noBorder, b: head ? true : undefined, a, v: head ? 'c' : o.v, keep: o.keep });
      });
      return new TableRow({ children: cells, tableHeader: head, cantSplit: o.cantSplit ?? true });
    });
    return new Table({ rows: trs, width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths,
      layout: TableLayoutType.FIXED, alignment: AlignmentType.CENTER,
      borders: o.noBorder ? { top: nob, bottom: nob, left: nob, right: nob, insideHorizontal: nob, insideVertical: nob } : undefined });
  };

  // รูปภาพ
  const b64 = (s) => {
    const raw = s.split(',')[1] || '';
    if (typeof atob === 'function') { const bin = atob(raw), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
    return Buffer.from(raw, 'base64');
  };
  const IMG = (im, maxW = 520, maxH = 560, o = {}) => {
    const k = Math.min(maxW / im.w, maxH / im.h, o.noUp ? 1 : 99);
    return new Paragraph({ alignment: AlignmentType.CENTER, keepNext: o.keepNext, spacing: { before: 60, after: 60 },
      children: [new ImageRun({ type: /png/.test(im.src.slice(0, 30)) ? 'png' : 'jpg', data: b64(im.src), transformation: { width: Math.round(im.w * k), height: Math.round(im.h * k) } })] });
  };
  const BOXFIG = (text, h = 2600, w = 6000) => new Table({
    width: { size: w, type: WidthType.DXA }, columnWidths: [w], layout: TableLayoutType.FIXED, alignment: AlignmentType.CENTER,
    rows: [new TableRow({ height: { value: h, rule: HeightRule.EXACT }, cantSplit: true, children: [new TableCell({
      width: { size: w, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER,
      borders: Object.fromEntries(['top', 'bottom', 'left', 'right'].map(k => [k, { style: BorderStyle.DASHED, size: 4, color: '000000' }])),
      children: [C(text, { size: 28 })] })] })],
  });
  const figNo = {};
  const FIG = (ch, im, cap, src, o = {}) => {
    if (!im && !o.box) return [];
    figNo[ch] = (figNo[ch] || 0) + 1;
    const no = `${ch}${/^\d/.test(ch) ? '.' : '.'}${figNo[ch]}`;
    const id = mark(LOF, `${no} ${cap || ''}`);
    return [
      im ? IMG(im, o.maxW, o.maxH, { keepNext: true }) : BOXFIG('วางรูปภาพ', o.h || 2600, o.w || 6000),
      new Paragraph({ alignment: AlignmentType.CENTER, keepNext: !!src, spacing: { before: 60, after: src ? 0 : 160 },
        children: [BM(id, [R(`ภาพที่ ${no}`, { bold: true })]), R(cap ? ` ${cap}` : '')] }),
      ...(src ? [C(`ที่มา: ${src}`, { size: 28, after: 160 })] : []),
    ];
  };
  const tabNo = {};
  const CAP = (ch, cap) => {
    tabNo[ch] = (tabNo[ch] || 0) + 1;
    const no = `${ch}.${tabNo[ch]}`;
    const id = mark(LOT, `${no} ${cap}`);
    return { no, p: new Paragraph({ keepNext: true, spacing: { before: 140, after: 40 }, indent: { left: 1300, hanging: 1300 },
      children: [BM(id, [R(`ตารางที่ ${no}`, { bold: true })]), R(` ${cap}`)] }) };
  };
  const sig = (role, name) => [`ลงชื่อ ......................................`, `( ${name || '......................................'} )`, role];
  const SIGT = (a, b) => T([[{ t: a, a: 'c' }, { t: b, a: 'c' }]], [4153, 4153], { noBorder: true, sz: 32 });

  // ---------- ข้อมูลที่ใช้ซ้ำ ----------
  const mem = C0.members.filter(m => (m.name || '').trim());
  const adv = C0.advisors.filter(a => (a.name || a.pos || '').trim());
  const objs = lines(D.ch1.obj);
  const sides = D.ch4.sides.filter(s => s.items.length);
  const allItems = sides.flatMap(s => s.items);
  const overall = STAT.group(allItems);
  const ba = D.ch4.ba, baRows = ba.on ? ba.rows.filter(r => r.label) : [];
  const demo = D.ch4.demo.filter(g => g.rows.length);
  const nResp = demo.length ? demo[0].rows.reduce((a, r) => a + STAT.num(r.n), 0) : (allItems[0] ? STAT.item(allItems[0].c).n : 0);

  // ---------- ปก ----------
  const logo = C0.logo || BUILTIN.logo;
  const cover = () => [
    IMG(logo, 175, 175),
    P('', { after: 120 }),
    C('โครงการ', { size: 40, bold: true }),
    ...lines(C0.titleTh).map(t => C(t, { size: 40, bold: true })),
    ...lines(C0.titleEn).map((t, i, a) => C(`${i === 0 ? '(' : ''}${t}${i === a.length - 1 ? ')' : ''}`, { size: 36, bold: true, after: i === a.length - 1 ? 400 : 0 })),
    C('คณะผู้จัดทำโครงการ', { size: 36, bold: true }),
    T(mem.map(m => [m.name, m.cls ? `ระดับชั้น ${m.cls}` : '']), [4300, 2300], { noBorder: true, sz: 32 }),
    C(`สาขาวิชา${C0.major}`, { after: 400 }),
    C('ที่ปรึกษาโครงการ', { size: 36, bold: true }),
    ...adv.map((a, i) => C(`${a.name}${a.pos ? ' ตำแหน่ง ' + a.pos : ''}`, { after: i === adv.length - 1 ? 400 : 0 })),
    C(`โครงการนี้เป็นส่วนหนึ่งของการศึกษาตามหลักสูตร${C0.level}`, { bold: true }),
    C(`สาขาวิชา${C0.major}`, { bold: true }),
    ...(C0.showTerm ? [C(`ภาคเรียนที่ ${C0.term} ปีการศึกษา ${C0.year}`, { bold: true })] : []),
    C(C0.college, { bold: true }),
    C('สำนักงานคณะกรรมการการอาชีวศึกษา กระทรวงศึกษาธิการ', { bold: true }),
  ];
  const coverSec = [...cover()];
  if (C0.innerCover) coverSec.push(new Paragraph({ children: [new d.PageBreak()] }), ...cover());
  if (C0.approval) {
    const S = C0.signers;
    const adv1 = adv[0] ? adv[0].name : '';
    coverSec.push(
      TITLEPAGE('ใบรับรองโครงการ', null),
      B(`${C0.college} อนุมัติให้นับโครงการเรื่อง “${TITLE}” เป็นส่วนหนึ่งของการศึกษาตามหลักสูตร${C0.level} สาขาวิชา${C0.major} ประจำภาคเรียนที่ ${C0.term} ปีการศึกษา ${C0.year}`, { after: 360 }),
      C('คณะกรรมการตรวจโครงการ', { bold: true, after: 120 }),
      SIGT(sig('ประธานกรรมการ', S.chair), sig('กรรมการ', S.c1)), P('', { after: 120 }),
      SIGT(sig('กรรมการ', S.c2), sig('ครูที่ปรึกษาโครงการ', adv1)), P('', { after: 240 }),
      SIGT(sig(`หัวหน้าแผนกวิชา${C0.major}`, S.head), sig('รองผู้อำนวยการฝ่ายวิชาการ', S.deputy)),
    );
  }

  // ---------- บทที่ 1 ----------
  const PARTS = { ch1: [], ch2: [], ch3: [], ch4: [], ch5: [], back: [] };
  let cur = 'ch1';
  const add = (...x) => PARTS[cur].push(...x.flat());
  const pb = () => ALL;   // ขึ้นหน้าใหม่เฉพาะตอนรวมเล่ม
  add(H1(1, 'บทนำ', { pageBreak: false }));
  add(H2('1.1 ที่มาและความสำคัญของโครงการ', { before: 0 }), BL(D.ch1.bg));
  add(H2('1.2 วัตถุประสงค์ของโครงการ'), objs.map((t, i) => L(`${i + 1}.`, /^เพื่อ/.test(t) ? t : 'เพื่อ' + t)));
  add(H2('1.3 ขอบเขตของโครงการ'));
  add(H3('1.3.1 ขอบเขตด้านเนื้อหา'), B(D.ch1.scopeContent));
  add(H3('1.3.2 ขอบเขตด้านประชากรและกลุ่มตัวอย่าง'), B([['ประชากร', { bold: true }], ` ได้แก่ ${D.ch1.population}`]),
    B([['กลุ่มตัวอย่าง', { bold: true }], ` ได้แก่ ${D.ch1.sample}${D.ch1.sampling ? ' ได้มาโดย' + D.ch1.sampling : ''}`]));
  add(H3('1.3.3 ขอบเขตด้านสถานที่'), B(D.ch1.place));
  add(H3('1.3.4 ขอบเขตด้านระยะเวลา'), B(`ระหว่างวันที่ ${D.ch1.start} ถึงวันที่ ${D.ch1.end}`));
  add(H2('1.4 ผลที่คาดว่าจะได้รับ'), NL(D.ch1.expected));
  const defs = D.ch1.defs.filter(x => x.term);
  if (defs.length) add(H2('1.5 นิยามศัพท์เฉพาะ'), defs.map((x, i) => L(`${i + 1}.`, [[x.term, { bold: true }], ` หมายถึง ${x.mean}`])));

  // ---------- บทที่ 2 ----------
  const th = D.ch2.theories.filter(t => t.title);
  let n2 = 0;
  const sec2 = [...th.map(t => t.title)];
  const res = D.ch2.research.filter(r => (r.text || '').trim());
  if (res.length) sec2.push('งานวิจัยที่เกี่ยวข้อง');
  if (D.ch2.fw.on) sec2.push('กรอบแนวคิดของโครงการ');
  cur = 'ch2'; add(H1(2, 'แนวคิด ทฤษฎี และงานวิจัยที่เกี่ยวข้อง', { pageBreak: pb() }));
  add(B(`ในการจัดทำโครงการ “${TITLE}” คณะผู้จัดทำได้ศึกษาเอกสาร แนวคิด ทฤษฎี และงานวิจัยที่เกี่ยวข้อง ดังนี้`));
  add(sec2.map((t, i) => L(`2.${i + 1}`, t)));
  th.forEach(t => {
    add(H2(`2.${++n2} ${t.title}`), BL(t.body));
    if (t.img) add(P('', { after: 40 }), FIG('2', t.img, t.cap, t.src, { maxH: 380 }));
  });
  if (res.length) {
    add(H2(`2.${++n2} งานวิจัยที่เกี่ยวข้อง`), res.map(r => B(r.text)));
    if (D.ch2.researchSum) add(B(D.ch2.researchSum));
  }
  if (D.ch2.fw.on) {
    const fw = D.ch2.fw;
    add(H2(`2.${++n2} กรอบแนวคิดของโครงการ`), P('', { after: 60 }));
    add(T([
      ['ปัญหา (Input)', '', 'กระบวนการ (Process)', '', 'ผลลัพธ์ (Output)'],
      [{ t: lines(fw.input), v: 'c' }, { t: '►', a: 'c', v: 'c' }, { t: lines(fw.process).map((x, i) => `${i + 1}. ${x}`) }, { t: '►', a: 'c', v: 'c' }, { t: lines(fw.output) }],
    ], [2300, 400, 2906, 400, 2300], { header: 1, sz: 28 }));
    figNo['2'] = (figNo['2'] || 0) + 1;
    const no = `2.${figNo['2']}`, id = mark(LOF, `${no} กรอบแนวคิดของโครงการ`);
    add(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60, after: 120 }, children: [BM(id, [R(`ภาพที่ ${no}`, { bold: true })]), R(' กรอบแนวคิดของโครงการ')] }));
  }

  // ---------- บทที่ 3 ----------
  const sec3 = ['การศึกษาข้อมูล', 'ประชากรและกลุ่มตัวอย่าง', 'เครื่องมือที่ใช้ในการศึกษา', 'ขั้นตอนการสร้างเครื่องมือ', 'การเก็บรวบรวมข้อมูล', 'การวิเคราะห์ข้อมูล', 'สถิติที่ใช้ในการวิเคราะห์ข้อมูล', 'ระยะเวลาและแผนการดำเนินงาน'];
  cur = 'ch3'; add(H1(3, 'วิธีดำเนินโครงการ', { pageBreak: pb() }));
  add(B(`การดำเนินโครงการ “${TITLE}” คณะผู้จัดทำมีขั้นตอนการดำเนินงาน ดังนี้`), sec3.map((t, i) => L(`3.${i + 1}`, t)));
  add(H2('3.1 การศึกษาข้อมูล'), BL(D.ch3.study));
  add(H2('3.2 ประชากรและกลุ่มตัวอย่าง'), B([['ประชากร', { bold: true }], ` ได้แก่ ${D.ch1.population}`]),
    B([['กลุ่มตัวอย่าง', { bold: true }], ` ได้แก่ ${D.ch1.sample}${D.ch1.sampling ? ' ได้มาโดย' + D.ch1.sampling : ''}`]));
  add(H2('3.3 เครื่องมือที่ใช้ในการศึกษา'));
  add(B('เครื่องมือที่ใช้ในการเก็บรวบรวมข้อมูล ได้แก่ แบบสอบถามความพึงพอใจ ซึ่งคณะผู้จัดทำสร้างขึ้น แบ่งออกเป็น 3 ตอน ดังนี้'));
  const t31 = CAP('3', 'เกณฑ์การให้คะแนนแบบสอบถาม');
  add(L('ตอนที่ 1', `ข้อมูลทั่วไปของผู้ตอบแบบสอบถาม ได้แก่ ${demo.map(g => g.title).join(' และ') || '...'} ลักษณะเป็นแบบตรวจสอบรายการ (Checklist)`, { hang: 1000 }));
  add(L('ตอนที่ 2', `ความพึงพอใจต่อโครงการ “${TITLE}” จำนวน ${sides.length} ด้าน ${allItems.length} ข้อ ลักษณะเป็นแบบมาตราส่วนประมาณค่า (Rating Scale) 5 ระดับ ตามแบบของลิเคิร์ต (Likert) มีเกณฑ์การให้คะแนนดังตารางที่ ${t31.no}`, { hang: 1000 }));
  add(L('ตอนที่ 3', 'ความคิดเห็นและข้อเสนอแนะเพิ่มเติม ลักษณะเป็นแบบปลายเปิด (Open-ended)', { hang: 1000 }));
  add(t31.p, T([['คะแนน', 'ระดับความพึงพอใจ'], ['5', 'มากที่สุด'], ['4', 'มาก'], ['3', 'ปานกลาง'], ['2', 'น้อย'], ['1', 'น้อยที่สุด']], [2000, 3000], { header: 1, aligns: ['c', 'c'] }));
  add(H2('3.4 ขั้นตอนการสร้างเครื่องมือ'), NL(D.ch3.toolSteps));
  add(H2('3.5 การเก็บรวบรวมข้อมูล'));
  const dist = STAT.num(D.ch3.distributed), ret = STAT.num(D.ch3.returned);
  add(L('1.', 'ชี้แจงวัตถุประสงค์ของโครงการให้กลุ่มตัวอย่างทราบ และขอความร่วมมือในการตอบแบบสอบถามตามความเป็นจริง'));
  add(L('2.', `แจกแบบสอบถามจำนวน ${dist} ชุด ${D.ch3.collectDate ? 'ระหว่างวันที่ ' + D.ch3.collectDate + ' ' : ''}ได้รับคืน ${ret} ชุด คิดเป็นร้อยละ ${dist ? STAT.f1(ret / dist * 100) : '0.0'}`));
  add(L('3.', 'ตรวจสอบความสมบูรณ์ของแบบสอบถาม แล้วนำมาวิเคราะห์ข้อมูลทางสถิติ'));
  add(H2('3.6 การวิเคราะห์ข้อมูล'));
  const t32 = CAP('3', 'เกณฑ์การแปลความหมายค่าเฉลี่ย');
  add(B(`คณะผู้จัดทำนำข้อมูลมาวิเคราะห์ด้วยโปรแกรม ${D.ch3.software || 'Microsoft Excel'} โดยตอนที่ 1 วิเคราะห์ด้วยความถี่และร้อยละ ตอนที่ 2 วิเคราะห์ด้วยค่าเฉลี่ยและส่วนเบี่ยงเบนมาตรฐาน แล้วแปลความหมายค่าเฉลี่ยตามเกณฑ์ในตารางที่ ${t32.no} และตอนที่ 3 สรุปเป็นความเรียง`));
  add(t32.p, T([['ค่าเฉลี่ย', 'ระดับความพึงพอใจ'], ['4.50 – 5.00', 'มากที่สุด'], ['3.50 – 4.49', 'มาก'], ['2.50 – 3.49', 'ปานกลาง'], ['1.50 – 2.49', 'น้อย'], ['1.00 – 1.49', 'น้อยที่สุด']], [2500, 3000], { header: 1, aligns: ['c', 'c'] }));
  add(H2('3.7 สถิติที่ใช้ในการวิเคราะห์ข้อมูล'));
  add(H3('3.7.1 ค่าร้อยละ (Percentage)'), IMG(BUILTIN.pct, BUILTIN.pct.w * 0.45, 999), B('เมื่อ  P แทน ค่าร้อยละ,  f แทน ความถี่ของข้อมูลที่ต้องการหาร้อยละ,  N แทน จำนวนทั้งหมด'));
  add(H3('3.7.2 ค่าเฉลี่ย (Mean)'), IMG(BUILTIN.mean, BUILTIN.mean.w * 0.45, 999), B('เมื่อ  x̄ แทน ค่าเฉลี่ย,  Σx แทน ผลรวมของคะแนนทั้งหมด,  n แทน จำนวนผู้ตอบแบบสอบถาม'));
  add(H3('3.7.3 ส่วนเบี่ยงเบนมาตรฐาน (Standard Deviation)'), IMG(BUILTIN.sd, BUILTIN.sd.w * 0.45, 999), B('เมื่อ  S.D. แทน ส่วนเบี่ยงเบนมาตรฐาน,  Σx² แทน ผลรวมของคะแนนแต่ละตัวยกกำลังสอง,  (Σx)² แทน ผลรวมของคะแนนทั้งหมดยกกำลังสอง,  n แทน จำนวนผู้ตอบแบบสอบถาม'));
  add(H2('3.8 ระยะเวลาและแผนการดำเนินงาน'));
  const tl = D.ch3.timeline, months = tl.months.split(/[,،]/).map(s => s.trim()).filter(Boolean);
  const t33 = CAP('3', 'แผนการดำเนินงานโครงการ');
  add(B(`ดำเนินโครงการระหว่างวันที่ ${D.ch1.start} ถึงวันที่ ${D.ch1.end} ตามแผนในตารางที่ ${t33.no}`, { keepNext: true }), t33.p);
  if (months.length) {
    const mw = Math.min(800, Math.floor(3800 / months.length)), aw = PAGE_W - 500 - mw * months.length;
    add(T([
      [{ t: 'ที่', rs: 2 }, { t: 'กิจกรรม', rs: 2 }, { t: `ปี พ.ศ. ${tl.year}`, cs: months.length }],
      months,
      ...tl.acts.filter(a => a.name).map((a, i) => [{ t: String(i + 1), a: 'c' }, a.name, ...months.map((_, k) => a.m.includes(k) ? { t: '', sh: 'BFBFBF' } : '')]),
    ], [500, aw, ...months.map(() => mw)], { header: 2, sz: 28 }));
  }

  // ---------- บทที่ 4 ----------
  cur = 'ch4'; add(H1(4, 'ผลการดำเนินโครงการ', { pageBreak: pb() }));
  add(B(`การดำเนินโครงการ “${TITLE}” คณะผู้จัดทำนำเสนอผลการวิเคราะห์ข้อมูลตามลำดับ ดังนี้`));
  add(H2('4.1 สัญลักษณ์ที่ใช้ในการวิเคราะห์ข้อมูล', { before: 120 }));
  add(T([['x̄', 'แทน', 'ค่าเฉลี่ย (Mean)'], ['S.D.', 'แทน', 'ส่วนเบี่ยงเบนมาตรฐาน (Standard Deviation)'], ['n', 'แทน', 'จำนวนผู้ตอบแบบสอบถาม']], [1300, 700, 5000], { noBorder: true, sz: 32, aligns: ['c', 'c', 'l'] }));
  add(H2('4.2 ลำดับขั้นในการเสนอผลการวิเคราะห์'));
  add(L('1.', 'ผลการวิเคราะห์สาเหตุและการแก้ไขปัญหา'));
  add(L('2.', 'ผลการวิเคราะห์แบบสอบถาม แบ่งเป็น 3 ตอน ได้แก่ ตอนที่ 1 ข้อมูลทั่วไปของผู้ตอบแบบสอบถาม ตอนที่ 2 ความพึงพอใจต่อการดำเนินโครงการ และตอนที่ 3 ความคิดเห็นและข้อเสนอแนะเพิ่มเติม'));
  add(H2('4.3 ผลการวิเคราะห์สาเหตุและการแก้ไขปัญหา'), BL(D.ch4.fishText));
  if (D.ch4.fish) add(FIG('4', D.ch4.fish, D.ch4.fishCap, '', { maxH: 420 }));
  const pd = D.ch4.pdca;
  [['Plan (วางแผน)', pd.p], ['Do (ปฏิบัติ)', pd.d], ['Check (ตรวจสอบ)', pd.c], ['Act (ปรับปรุง)', pd.a]].filter(x => (x[1] || '').trim())
    .forEach(([k, v], i) => add(L(`${i + 1}.`, [[k, { bold: true }], ` ${v}`])));
  let baRed = null;
  if (baRows.length) {
    const tb = CAP('4', ba.title || 'ผลการเปรียบเทียบก่อนและหลังดำเนินโครงการ');
    const rows = baRows;
    baRed = rows[0];
    add(tb.p, T([['รายการ', ba.beforeLabel || 'ก่อนดำเนินโครงการ', ba.afterLabel || 'หลังดำเนินโครงการ', 'เปลี่ยนแปลง (ร้อยละ)'],
      ...rows.map(r => [r.label, STAT.comma(r.before), STAT.comma(r.after), CHG.short(r)])], [2606, 1700, 1700, 2300], { header: 1, aligns: ['l', 'c', 'c', 'c'] }));
    add(B(`จากตารางที่ ${tb.no} พบว่า หลังดำเนินโครงการ ${rows.map(r => CHG.text(r)).join(' และ')}`, { before: 120 }));
  }
  add(H2('4.4 ผลการวิเคราะห์แบบสอบถาม'));
  add(H3('ตอนที่ 1 ข้อมูลทั่วไปของผู้ตอบแบบสอบถาม'));
  const demoSum = [];
  demo.forEach(g => {
    const tot = g.rows.reduce((a, r) => a + STAT.num(r.n), 0);
    const tb = CAP('4', `จำนวนและร้อยละของผู้ตอบแบบสอบถาม จำแนกตาม${g.title}`);
    const rows = g.rows.map(r => ({ label: r.label, n: STAT.num(r.n), p: tot ? STAT.num(r.n) / tot * 100 : 0 }));
    add(tb.p, T([[g.title, 'จำนวน (คน)', 'ร้อยละ'], ...rows.map(r => [r.label, String(r.n), STAT.f1(r.p)]), [{ t: 'รวม', b: true }, { t: String(tot), b: true }, { t: '100.0', b: true }]],
      [3700, 2300, 2306], { header: 1, aligns: ['l', 'c', 'c'] }));
    const s = [...rows].sort((a, b) => b.n - a.n);
    const desc = (r) => `${g.title === 'เพศ' ? 'เพศ' + r.label.replace(/^เพศ/, '') : r.label} จำนวน ${r.n} คน คิดเป็นร้อยละ ${STAT.f1(r.p)}`;
    let txt = `จากตารางที่ ${tb.no} พบว่า ผู้ตอบแบบสอบถามส่วนใหญ่${g.title === 'เพศ' ? 'เป็น' : g.title === 'อายุ' ? 'มีอายุ ' : 'เป็น'}${desc(s[0])}`;
    if (s[1]) txt += ` รองลงมาคือ${g.title === 'อายุ' ? 'อายุ ' : ''}${desc(s[1])}`;
    if (s.length > 2) txt += ` และ${s.slice(2).map(r => (g.title === 'อายุ' ? 'อายุ ' : '') + desc(r)).join(' ')} ตามลำดับ`;
    add(B(txt, { before: 120 }));
    demoSum.push(`${g.title}${g.title === 'อายุ' ? ' ' : ''}${s[0].label.replace(/^เพศ/, '')} ร้อยละ ${STAT.f1(s[0].p)}`);
  });
  add(H3('ตอนที่ 2 ความพึงพอใจต่อการดำเนินโครงการ', { before: 160 }));
  const ts = CAP('4', `ค่าเฉลี่ยและส่วนเบี่ยงเบนมาตรฐานของความพึงพอใจต่อโครงการ${TITLE} (n = ${nResp})`);
  const sr = [['รายการประเมิน', 'x̄', 'S.D.', 'ระดับความพึงพอใจ']];
  const sideStats = sides.map((s, si) => {
    sr.push([{ t: `ด้านที่ ${si + 1} ${s.name.replace(/^ด้าน/, '')}`, cs: 4, b: true }]);
    const its = s.items.map((it, i) => { const st = STAT.item(it.c); sr.push([`${i + 1}. ${it.t}`, { t: STAT.f2(st.mean), a: 'c' }, { t: STAT.f2(st.sd), a: 'c' }, { t: st.level, a: 'c' }]); return { t: it.t, ...st }; });
    const g = STAT.group(s.items);
    sr.push([{ t: `รวมด้านที่ ${si + 1}`, a: 'c', b: true }, { t: STAT.f2(g.mean), a: 'c', b: true }, { t: STAT.f2(g.sd), a: 'c', b: true }, { t: g.level, a: 'c', b: true }]);
    return { name: s.name, its, g };
  });
  sr.push([{ t: 'รวมทุกด้าน', a: 'c', b: true }, { t: STAT.f2(overall.mean), a: 'c', b: true }, { t: STAT.f2(overall.sd), a: 'c', b: true }, { t: overall.level, a: 'c', b: true }]);
  add(ts.p, T(sr, [4906, 900, 900, 1600], { header: 1 }));
  add(B(`จากตารางที่ ${ts.no} พบว่า ผู้ตอบแบบสอบถามมีความพึงพอใจต่อโครงการโดยรวมอยู่ในระดับ${overall.level} (x̄ = ${STAT.f2(overall.mean)}, S.D. = ${STAT.f2(overall.sd)}) เมื่อพิจารณาเป็นรายด้าน พบว่า`, { before: 120 }));
  sideStats.forEach(s => {
    const top = [...s.its].sort((a, b) => b.mean - a.mean).slice(0, 3);
    const low = [...s.its].sort((a, b) => a.mean - b.mean)[0];
    let t = `โดยรวมอยู่ในระดับ${s.g.level} (x̄ = ${STAT.f2(s.g.mean)}) ข้อที่มีค่าเฉลี่ยสูงสุด ได้แก่ ${top[0].t} (x̄ = ${STAT.f2(top[0].mean)})`;
    if (top[1]) t += ` รองลงมาคือ ${top[1].t} (x̄ = ${STAT.f2(top[1].mean)})`;
    if (top[2]) t += ` และ${top[2].t} (x̄ = ${STAT.f2(top[2].mean)}) ตามลำดับ`;
    if (low && s.its.length > 3) t += ` ส่วนข้อที่มีค่าเฉลี่ยต่ำสุด คือ ${low.t} (x̄ = ${STAT.f2(low.mean)})`;
    add(B([[s.name, { bold: true }], ' ' + t]));
  });
  add(H3('ตอนที่ 3 ความคิดเห็นและข้อเสนอแนะเพิ่มเติม', { before: 160 }));
  const cm = lines(D.ch4.comments);
  add(cm.length ? NL(D.ch4.comments) : [B('ไม่มีผู้ตอบแบบสอบถามให้ข้อเสนอแนะเพิ่มเติม')]);

  // ---------- บทที่ 5 ----------
  cur = 'ch5'; add(H1(5, 'สรุปผล อภิปรายผล และข้อเสนอแนะ', { pageBreak: pb() }));
  add(B(`การดำเนินโครงการ “${TITLE}” มีวัตถุประสงค์เพื่อ ${objs.map((o, i) => `${i + 1}) ${o.replace(/^เพื่อ/, '')}`).join(' ')} กลุ่มตัวอย่าง ได้แก่ ${D.ch1.sample} เครื่องมือที่ใช้คือแบบสอบถามความพึงพอใจ สรุปผลได้ดังนี้`));
  add(H2('5.1 สรุปผลการดำเนินโครงการ'));
  if ((D.ch5.summary || '').trim()) add(NL(D.ch5.summary));
  else {
    const auto = [];
    if (demoSum.length) auto.push([['ข้อมูลทั่วไป', { bold: true }], ` ผู้ตอบแบบสอบถามส่วนใหญ่เป็น${demoSum.join(' และ')}`]);
    if (baRed) auto.push([['ผลการแก้ไขปัญหา', { bold: true }], ` ${CHG.text(baRed)}`]);
    auto.push([['ความพึงพอใจ', { bold: true }], ` ผู้ตอบแบบสอบถามมีความพึงพอใจต่อโครงการโดยรวมอยู่ในระดับ${overall.level} (x̄ = ${STAT.f2(overall.mean)}, S.D. = ${STAT.f2(overall.sd)}) ${sideStats.map(s => `${s.name} (x̄ = ${STAT.f2(s.g.mean)}) อยู่ในระดับ${s.g.level}`).join(' และ')}`]);
    auto.forEach((a, i) => add(L(`${i + 1}.`, a)));
  }
  add(H2('5.2 อภิปรายผล'), BL(D.ch5.discuss));
  add(H2('5.3 ปัญหาและอุปสรรคในการดำเนินงาน'), NL(D.ch5.problems));
  add(H2('5.4 ข้อเสนอแนะ'));
  add(H3('5.4.1 ข้อเสนอแนะในการนำผลไปใช้'), NL(D.ch5.sugUse));
  add(H3('5.4.2 ข้อเสนอแนะในการทำโครงการครั้งต่อไป'), NL(D.ch5.sugNext));

  // ---------- บรรณานุกรม ----------
  let bib = lines(D.bib.text);
  if (D.bib.sort) {
    const isTh = (s) => THAI.test(s[0]);
    bib = [...bib.filter(isTh).sort((a, b) => a.localeCompare(b, 'th')), ...bib.filter(s => !isTh(s)).sort((a, b) => a.localeCompare(b, 'en'))];
  }
  cur = 'back'; add(TITLEPAGE('บรรณานุกรม', TOC, { pageBreak: pb() }), bib.map(t => P(t, { indent: 720, hanging: 720, after: 60 })));

  // ---------- ภาคผนวก ----------
  const A = D.app;
  const divider = (key, sub) => { const id = mark(TOC, sub ? `${key} ${sub}` : key, sub ? 1 : 0);
    return [P('', { pageBreak: true, after: 4400 }), new Paragraph({ alignment: AlignmentType.CENTER, children: [BM(id, [R(key, { size: 44, bold: true })])] }), ...(sub ? [C(sub, { size: 40, bold: true })] : [])]; };
  const apps = [];
  const photos = (arr) => arr.filter(p => p.img || p.cap);
  const prop = A.proposal.filter(Boolean), sld = A.slides.filter(Boolean);
  if (prop.length) apps.push(['แบบเสนอขออนุมัติโครงการ', () => prop.map((im, i) => [P('', { pageBreak: true }), IMG(im, 553, 820)]).flat()]);
  if (photos(A.photos).length) apps.push(['ภาพถ่ายขณะปฏิบัติงาน', (L) => photoPages(photos(A.photos), L)]);
  if (photos(A.works).length) apps.push(['ผลงานที่จัดทำ', (L) => photoPages(photos(A.works), L)]);
  if (A.questionnaire && allItems.length) apps.push(['แบบสอบถามความพึงพอใจ', () => questionnaire()]);
  if (sld.length) apps.push(['เอกสารประกอบการนำเสนอ', () => sld.map((im, i) => [...(i % 2 === 0 ? [P('', { pageBreak: true })] : []), IMG(im, 500, 360), P('', { after: 120 })]).flat()]);
  function photoPages(arr, Lt) {
    const out = [];
    arr.forEach((p, i) => {
      if (i % 2 === 0) out.push(P('', { pageBreak: true }));
      out.push(...FIG(Lt, p.img, p.cap, '', { box: true, maxW: 480, maxH: 330, h: 4300, w: 6800 }));
    });
    return out;
  }
  function questionnaire() {
    const out = [C('แบบสอบถามความพึงพอใจ', { bold: true, pageBreak: true }), C(`ต่อโครงการ${TITLE}`, { bold: true, after: 120 }),
      P([['คำชี้แจง', { bold: true }], ' แบบสอบถามมี 3 ตอน โปรดทำเครื่องหมาย ✓ ลงในช่องที่ตรงกับความคิดเห็นของท่านมากที่สุด ข้อมูลนี้ใช้เพื่อการศึกษาเท่านั้น'], { align: 'j', after: 120, size: 30 }),
      P('ตอนที่ 1 ข้อมูลทั่วไปของผู้ตอบแบบสอบถาม', { bold: true, keepNext: true })];
    demo.forEach((g, i) => out.push(P(`${i + 1}. ${g.title}   ${g.rows.map(r => `(   ) ${r.label}`).join('   ')}`, { indent: 425, after: 40 })));
    out.push(P('ตอนที่ 2 ความพึงพอใจต่อโครงการ (5 = มากที่สุด, 4 = มาก, 3 = ปานกลาง, 2 = น้อย, 1 = น้อยที่สุด)', { bold: true, keepNext: true, before: 120 }));
    const rows = [[{ t: 'ข้อ', rs: 2 }, { t: 'รายการประเมิน', rs: 2 }, { t: 'ระดับความพึงพอใจ', cs: 5 }], ['5', '4', '3', '2', '1']];
    sides.forEach((s, si) => { rows.push([{ t: `ด้านที่ ${si + 1} ${s.name.replace(/^ด้าน/, '')}`, cs: 7, b: true }]); s.items.forEach((it, i) => rows.push([{ t: String(i + 1), a: 'c' }, it.t, '', '', '', '', ''])); });
    out.push(T(rows, [600, 4706, 600, 600, 600, 600, 600], { header: 2 }));
    out.push(P('ตอนที่ 3 ความคิดเห็นและข้อเสนอแนะเพิ่มเติม', { bold: true, before: 160, keepNext: true }));
    out.push(...[1, 2].map(() => P('.'.repeat(140), { size: 30, keepNext: true })), C('ขอขอบคุณที่ให้ความร่วมมือในการตอบแบบสอบถาม  คณะผู้จัดทำ', { before: 80 }));
    return out;
  }
  if (apps.length) {
    const LET = 'กขคงจฉชซ';
    add(divider('ภาคผนวก'));
    apps.forEach(([name, fn], i) => { add(divider(`ภาคผนวก ${LET[i]}`, name)); add(fn(LET[i])); });
  }

  // ---------- ประวัติผู้จัดทำ ----------
  mem.forEach((m, i) => {
    add(TITLEPAGE('ประวัติผู้จัดทำ', i === 0 ? TOC : null, { after: 160 }));
    add(m.photo ? IMG(m.photo, 113, 151) : new Table({ width: { size: 1700, type: WidthType.DXA }, columnWidths: [1700], alignment: AlignmentType.CENTER,
      rows: [new TableRow({ height: { value: 2150, rule: HeightRule.EXACT }, children: [cell({ t: ['รูปถ่าย', '1.5 นิ้ว'], a: 'c', v: 'c', sz: 28 }, 1700)] })] }));
    add(P('', { after: 160 }), P('ประวัติส่วนตัว', { bold: true, keepNext: true }));
    add(T([['ชื่อ–นามสกุล', m.name], ['รหัสประจำตัว', m.sid], ['ระดับชั้น', m.cls], ['สาขาวิชา', C0.major], ['วัน เดือน ปีเกิด', m.birth], ['ที่อยู่ที่ติดต่อได้', m.addr], ['อีเมล', m.email]]
      .filter(r => (r[1] || '').trim()), [2300, 6006], { noBorder: true, sz: 32 }));
    const edu = lines(m.edu).map(l => l.split('|').map(s => s.trim()));
    if (edu.length) add(P('ประวัติการศึกษา', { bold: true, before: 200, keepNext: true }), T([['ปี พ.ศ.', 'ระดับการศึกษา / สถานศึกษา'], ...edu.map(e => [e[0] || '', e[1] || ''])], [2300, 6006], { header: 1, sz: 32 }));
  });

  // ---------- ส่วนนำ ----------
  const front = [];
  front.push(TITLEPAGE('กิตติกรรมประกาศ', FRONT, { pageBreak: false }), ...BL(D.ack.text), P('คณะผู้จัดทำ', { align: 'r', before: 360, right: 600 }), P(D.ack.date || '', { align: 'r', right: 600 }));
  // บทคัดย่อ
  const absText = (D.abs.text || '').trim() ? D.abs.text : autoAbstract(D);
  front.push(TITLEPAGE('บทคัดย่อ', FRONT, { after: 160 }));
  const ir = (k, v) => [{ t: k, b: true }, ':', { t: v }];
  front.push(T([ir('ชื่อโครงการ', TITLE), ir('ชื่อผู้จัดทำ', mem.map(m => m.name)), ir('สาขาวิชา', C0.major), ir('ที่ปรึกษาโครงการ', adv.map((a, i) => `${i + 1}. ${a.name}`)), ir('ปีการศึกษา', C0.year)],
    [2000, 300, 6006], { noBorder: true, sz: 32 }), P('', { after: 80 }), ...BL(absText));
  if (D.abs.keywords) front.push(P([['คำสำคัญ: ', { bold: true }], D.abs.keywords], { before: 120 }));
  if (ALL) {
  const tocLine = (e, o = {}) => new Paragraph({
    indent: { left: (e.lvl || 0) * 567 }, tabStops: [{ type: TabStopType.RIGHT, position: PAGE_W, leader: 'dot' }],
    spacing: { line: 240, lineRule: LineRuleType.AUTO },
    children: [R(e.text, { bold: o.bold }), new TextRun({ text: '\t', font: FF }), new TextRun({ children: [new PageReference(e.id)], font: FF, size: SZ })],
  });
  const tocHead = (a, b) => new Paragraph({ tabStops: [{ type: TabStopType.RIGHT, position: PAGE_W }], spacing: { after: 60 }, children: [R(a, { bold: true }), new TextRun({ text: '\t', font: FF }), R(b, { bold: true })] });
  front.push(TITLEPAGE('สารบัญ', null, { after: 120 }), tocHead('เรื่อง', 'หน้า'));
  const lotId = LOT.length ? `bm${++bmN}` : null, lofId = LOF.length ? `bm${++bmN}` : null;
  const tocEntries = [];
  tocEntries.push(...FRONT);
  if (lotId) tocEntries.push({ text: 'สารบัญตาราง', id: lotId, lvl: 0 });
  if (lofId) tocEntries.push({ text: 'สารบัญภาพ', id: lofId, lvl: 0 });
  tocEntries.push(...TOC);
  tocEntries.forEach(e => front.push(tocLine(e, { bold: e.lvl === 0 && /^(บทที่|บรรณานุกรม|ภาคผนวก$|ประวัติ)/.test(e.text) })));
  if (lotId) {
    front.push(new Paragraph({ alignment: AlignmentType.CENTER, pageBreakBefore: true, spacing: { after: 120 }, children: [BM(lotId, [R('สารบัญตาราง', { size: 40, bold: true })])] }), tocHead('ตารางที่', 'หน้า'));
    LOT.forEach(e => front.push(tocLine(e)));
  }
  if (lofId) {
    front.push(new Paragraph({ alignment: AlignmentType.CENTER, pageBreakBefore: true, spacing: { after: 120 }, children: [BM(lofId, [R('สารบัญภาพ', { size: 40, bold: true })])] }), tocHead('ภาพที่', 'หน้า'));
    LOF.forEach(e => front.push(tocLine(e)));
  }

  }
  const hdr = () => new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ children: [PageNumber.CURRENT], font: FF, size: SZ })] })] });
  const PAGE = { size: { width: 11906, height: 16838 }, margin: { top: 2160, bottom: 1440, left: 2160, right: 1440, header: 1080, footer: 709 } };
  const st = (id, name, size, o = {}) => ({ id, name, basedOn: 'Normal', next: 'Normal', quickFormat: true,
    run: { font: FONT, size, bold: true, color: '000000' }, paragraph: { spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.AUTO }, ...o } });
  return new Document({
    creator: mem.map(m => m.name).join(', '), title: TITLE, description: 'เล่มโครงงาน 5 บท',
    features: { updateFields: true },
    styles: {
      default: { document: { run: { font: FONT, size: SZ }, paragraph: { spacing: { line: 240, lineRule: LineRuleType.AUTO } } } },
      paragraphStyles: [st('Heading1', 'Heading 1', 40, { alignment: AlignmentType.CENTER }), st('Heading2', 'Heading 2', 36), st('Heading3', 'Heading 3', 32)],
    },
    sections: part === 'all' ? [
      { properties: { page: PAGE }, children: coverSec },
      { properties: { page: { ...PAGE, pageNumbers: { start: 1, formatType: NumberFormat.THAI_LETTERS } }, type: SectionType.NEXT_PAGE }, headers: { default: hdr() }, children: front },
      { properties: { page: { ...PAGE, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } }, type: SectionType.NEXT_PAGE }, headers: { default: hdr() }, children: Object.values(PARTS).flat() },
    ] : part === 'front' ? [
      { properties: { page: PAGE }, children: coverSec },
      { properties: { page: { ...PAGE, pageNumbers: { start: 1, formatType: NumberFormat.THAI_LETTERS } }, type: SectionType.NEXT_PAGE }, headers: { default: hdr() }, children: front },
    ] : [
      { properties: { page: { ...PAGE, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } } }, headers: { default: hdr() }, children: PARTS[part].length ? PARTS[part] : [P('')] },
    ],
  });
}

// ร่างบทคัดย่ออัตโนมัติ (ใช้ทั้งในหน้าเว็บและตอนสร้างไฟล์ถ้าผู้เรียนเว้นว่าง)
function autoAbstract(D) {
  const TITLE = lines(D.cover.titleTh).join('');
  const objs = lines(D.ch1.obj).map((o, i) => `${i + 1}) ${o.replace(/^เพื่อ/, '')}`).join(' ');
  const sides = D.ch4.sides.filter(s => s.items.length), all = sides.flatMap(s => s.items), ov = STAT.group(all);
  const th = D.ch2.theories.filter(t => t.title).slice(0, 2).map(t => t.title.replace(/^(ทฤษฎี|แนวคิด)/, '')).join(' และ');
  const ba = D.ch4.ba.on && D.ch4.ba.rows.find(r => r.label && STAT.num(r.before));
  let res = '';
  if (ba) res = `${CHG.text(ba)} และ`;
  return [
    `โครงการเรื่อง “${TITLE}” มีวัตถุประสงค์เพื่อ ${objs}`,
    `การดำเนินโครงการใช้${th || 'หลักการที่เกี่ยวข้อง'} ในการวิเคราะห์และแก้ไขปัญหา กลุ่มตัวอย่าง ได้แก่ ${D.ch1.sample}${D.ch1.sampling ? ' ได้มาโดย' + D.ch1.sampling.replace(/\s*เนื่องจาก.*$/, '') : ''} เครื่องมือที่ใช้คือแบบสอบถามความพึงพอใจแบบมาตราส่วนประมาณค่า 5 ระดับ สถิติที่ใช้ ได้แก่ ร้อยละ ค่าเฉลี่ย และส่วนเบี่ยงเบนมาตรฐาน`,
    `ผลการดำเนินโครงการพบว่า ${res}ผู้ตอบแบบสอบถามมีความพึงพอใจต่อโครงการโดยรวมอยู่ในระดับ${ov.level} (x̄ = ${STAT.f2(ov.mean)}, S.D. = ${STAT.f2(ov.sd)})`,
  ].join('\n');
}

const DOC_PARTS = [
  ['front', 'ส่วนนำ (ปก กิตติกรรมประกาศ บทคัดย่อ)'], ['ch1', 'บทที่ 1 บทนำ'], ['ch2', 'บทที่ 2 แนวคิด ทฤษฎี และงานวิจัยที่เกี่ยวข้อง'],
  ['ch3', 'บทที่ 3 วิธีดำเนินโครงการ'], ['ch4', 'บทที่ 4 ผลการดำเนินโครงการ'], ['ch5', 'บทที่ 5 สรุปผล อภิปรายผล และข้อเสนอแนะ'],
  ['back', 'ส่วนท้าย (บรรณานุกรม ภาคผนวก ประวัติผู้จัดทำ)'], ['all', 'เล่มสมบูรณ์ (รวมทุกบท)'],
];
