// ===== ตัวสร้าง PDF เล่มโครงงาน (ใช้ได้ทั้งในเบราว์เซอร์และ Node) =====
// ใช้เนื้อหาชุดเดียวกับไฟล์ Word: ส่ง PDFX เข้า buildDoc แทนไลบรารี docx แล้วจัดหน้าเองตามระยะของ Word
// ฟอนต์ TH SarabunPSK ฝังในไฟล์ ทุกเครื่องจึงเห็นเหมือนกัน
const PDFX = (() => {
  const E = (...n) => Object.fromEntries(n.map(k => [k, k]));
  const mk = (k) => class { constructor(o) { this.k = k; this.o = o || {}; } };
  return {
    Paragraph: mk('p'), TextRun: mk('r'), Table: mk('t'), TableRow: mk('tr'), TableCell: mk('tc'), ImageRun: mk('img'), Bookmark: mk('bm'),
    PageReference: mk('ref'), PageBreak: mk('pb'), Header: mk('hd'), Document: mk('doc'),
    WidthType: E('DXA'), AlignmentType: E('CENTER', 'RIGHT', 'LEFT', 'THAI_DISTRIBUTE'), BorderStyle: E('SINGLE', 'NONE', 'DASHED'), VerticalAlign: E('CENTER', 'TOP'),
    ShadingType: E('CLEAR'), TabStopType: E('LEFT', 'RIGHT'), TableLayoutType: E('FIXED'), HeightRule: E('EXACT'), LineRuleType: E('AUTO'),
    PageNumber: E('CURRENT'), NumberFormat: E('THAI_LETTERS', 'DECIMAL'), SectionType: E('NEXT_PAGE'), HeadingLevel: E('HEADING_1', 'HEADING_2', 'HEADING_3'),
  };
})();

const PDFGEN = (() => {
  // ---------- ฟอนต์ ----------
  function parseFont(u8) {
    const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), T = {};
    for (let i = 0; i < v.getUint16(4); i++) { const p = 12 + i * 16; T[String.fromCharCode(...u8.subarray(p, p + 4))] = v.getUint32(p + 8); }
    const nH = v.getUint16(T.hhea + 34), cmap = new Map();
    let sub = 0;
    for (let i = 0; i < v.getUint16(T.cmap + 2); i++) { const p = T.cmap + 4 + i * 8, o = T.cmap + v.getUint32(p + 4); if (v.getUint16(p) === 3 && v.getUint16(o) === 4) sub = o; }
    const sc = v.getUint16(sub + 6) / 2;
    for (let i = 0; i < sc; i++) {
      const end = v.getUint16(sub + 14 + i * 2), st = v.getUint16(sub + 16 + sc * 2 + i * 2), dl = v.getUint16(sub + 16 + sc * 4 + i * 2), rp = sub + 16 + sc * 6 + i * 2, ro = v.getUint16(rp);
      for (let c = st; c <= end && c < 0xffff; c++) { let g = ro ? v.getUint16(rp + ro + (c - st) * 2) : c; if (g || !ro) g = (g + dl) & 0xffff; if (g) cmap.set(c, g); }
    }
    const adv = (g) => v.getUint16(T.hmtx + Math.min(g, nH - 1) * 4), I = (o) => v.getInt16(T.head + o);
    const nG = v.getUint16(T.maxp + 4), al = [], used = new Map();
    const alias = (g, uni) => { let i = al.findIndex(x => x[0] === g && x[1] === uni); if (i < 0) { i = al.length; al.push([g, uni]); } used.set(nG + i, uni); return nG + i; };
    return { data: u8, cmap, adv: (g) => adv(g >= nG ? al[g - nG][0] : g), bbox: [I(36), I(38), I(40), I(42)], used, alias,
      gidMap: () => { const m = new Uint8Array((nG + al.length) * 2); for (let i = 0; i < nG + al.length; i++) { const g = i < nG ? i : al[i - nG][0]; m[i * 2] = g >> 8; m[i * 2 + 1] = g & 255; } return m; } };
  }

  // ---------- เรียงสระและวรรณยุกต์ไทย (หลบหางพยัญชนะ และลดระดับวรรณยุกต์เมื่อไม่มีสระบน) ----------
  const SD = { 0xE48: 0xF70A, 0xE49: 0xF70B, 0xE4A: 0xF70C, 0xE4B: 0xF70D, 0xE4C: 0xF70E, 0xE38: 0xF718, 0xE39: 0xF719, 0xE3A: 0xF71A };
  const SDL = { 0xE48: 0xF705, 0xE49: 0xF706, 0xE4A: 0xF707, 0xE4B: 0xF708, 0xE4C: 0xF709 };
  const SL = { 0xE48: 0xF713, 0xE49: 0xF714, 0xE4A: 0xF715, 0xE4B: 0xF716, 0xE4C: 0xF717, 0xE31: 0xF710, 0xE34: 0xF701, 0xE35: 0xF702, 0xE36: 0xF703, 0xE37: 0xF704, 0xE47: 0xF712, 0xE4D: 0xF711 };
  const RD = { 0xE0D: 0xF70F, 0xE10: 0xF700 };
  const isTone = (c) => c >= 0xE48 && c <= 0xE4C, isBelow = (c) => c >= 0xE38 && c <= 0xE3A;
  const isMark = (c) => c === 0xE31 || (c >= 0xE34 && c <= 0xE3A) || (c >= 0xE47 && c <= 0xE4E) || (c >= 0x300 && c <= 0x36F);
  const isThai = (c) => c >= 0xE01 && c <= 0xE5B;
  /** พยัญชนะ + สระ/วรรณยุกต์ที่เกาะอยู่ → [[รหัสที่ใช้วาด, รหัสจริง], ...] */
  function shapeThai(cs) {
    const b = cs[0], tall = b === 0xE1B || b === 0xE1D || b === 0xE1F, out = [[b, b]];
    let above = tall ? 1 : 0, low = b === 0xE0E || b === 0xE0F;
    for (const c of cs.slice(1)) {
      let m = null;
      if (isBelow(c)) { if (RD[b]) out[0][0] = RD[b]; else if (low) m = SD; }
      else if (isTone(c)) { m = above === 0 ? SD : above === 1 ? SDL : above === 2 ? SL : null; above = above === 1 ? 2 : 3; }
      else if (isMark(c)) { m = above === 1 ? SL : null; above = above === 1 ? 2 : 3; }
      out.push([(m && m[c]) || c, c]);
    }
    return out;
  }

  // สัญลักษณ์ที่ TH SarabunPSK ไม่มี วาดเป็นเส้นเอง (หน่วย em) ที่เหลือให้เครื่องวาดเป็นภาพ
  const SHAPES = {
    0x25BA: { w: .62, f: [[.08, .02], [.08, .46], [.54, .24]] },
    0x2713: { w: .56, s: [[.08, .2], [.22, .04], [.5, .46]] },
    0x2611: { w: .6, s: [[.08, 0], [.08, .44], [.52, .44], [.52, 0], [.08, 0], null, [.17, .22], [.27, .1], [.44, .36]] },
    0x2610: { w: .6, s: [[.08, 0], [.08, .44], [.52, .44], [.52, 0], [.08, 0]] },
    0x3A3: { w: .5, s: [[.42, .36], [.42, .44], [.07, .44], [.25, .23], [.07, .02], [.44, .02], [.44, .1]] },
  };
  const n2 = (x) => String(Math.round(x * 100) / 100), hex4 = (n) => n.toString(16).padStart(4, '0');
  const THL = 'กขคงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสหฬอฮ';
  const LEAD = .03, ASC = .85, DESC = .25, LH = LEAD + ASC + DESC; // ระยะบรรทัดของ TH SarabunPSK ใน Word

  /** จัดหน้าเอกสาร → { pages:[{cs, imgs}], sig } ; F = { r, b } จาก parseFont ; host.glyph(ch) = ภาพของอักษรที่ฟอนต์ไม่มี */
  function layout(doc, F, host = {}) {
    const hasSeg = typeof Intl !== 'undefined' && !!Intl.Segmenter;
    const imgIds = new Map(), images = [], memo = new Map();
    const imgOf = (data) => { let i = imgIds.get(data); if (i === undefined) { i = images.length; images.push(data); imgIds.set(data, i); } return i; };

    // ข้อความ → กลุ่มอักษร (วาดและตัดบรรทัดทีละกลุ่ม)
    function shape(text, bold) {
      const key = (bold ? 'b' : 'r') + text, hit = memo.get(key); if (hit) return hit;
      const f = bold ? F.b : F.r, out = [];
      const cp = Array.from(String(text).replace(/([ปฝฟ]|[\u0E48-\u0E4B])\u0E33/g, (m, t) => /[ปฝฟ]/.test(t) ? t + '\u0E4D\u0E32' : '\u0E4D' + t + '\u0E32'), c => c.codePointAt(0));
      let brk = false;
      for (let i = 0; i < cp.length;) {
        const c = cp[i];
        if (c === 0x200B) { brk = true; i++; continue; }
        if (c < 32 || c === 0xFEFF || c === 0xFE0F || c === 0x200D) { i++; continue; }
        let j = i + 1; while (j < cp.length && isMark(cp[j])) j++;
        const am = j < cp.length && isThai(c) && ((cp[j] === 0xE32 && cp.slice(i, j).includes(0xE4D)) || cp[j] === 0xE33) ? cp[j] : 0;
        const cs = cp.slice(i, j), u = { g: [], w: 0, f, brk, sp: c === 32, c, last: c };
        if (!hasSeg && isThai(c) && out.length && isThai(out[out.length - 1].last) && !/[ะาๆฯๅ]/.test(String.fromCodePoint(c)) && !/[เแโใไ]/.test(String.fromCodePoint(out[out.length - 1].last))) u.brk = true;
        if (out.length && /[-–—]/.test(String.fromCodePoint(out[out.length - 1].c)) && /[A-Za-zก-๙]/.test(String.fromCodePoint(c))) u.brk = true;
        brk = false;
        for (const [d, real] of isThai(c) || isMark(c) ? shapeThai(cs) : cs.map(x => [x, x])) {
          const g = f.cmap.get(d) || f.cmap.get(real) || (real === 0xA0 && f.cmap.get(32));
          if (g) { f.used.set(g, f.used.get(g) || real); const a = isMark(real) ? 0 : f.adv(g) / 1000; u.g.push([g, a, f.adv(g) / 1000]); u.w += a; }
          else if (real === 0x304 || real === 0x305) u.bar = 1;
          else if (SHAPES[real]) { u.shape = SHAPES[real]; u.w += u.shape.w; }
          else if (!isMark(real)) { const im = host.glyph && host.glyph(String.fromCodePoint(...cs), bold); u.pic = im ? { ...im, i: imgOf(im.data) } : { box: 1, w: .5 }; u.w += u.pic.w; break; }
        }
        if (am) { // สระอำที่แยกวาด: ใช้รหัสสำรอง (ALIAS) เพื่อให้ค้นหาและคัดลอกคำจาก PDF ได้ตรง
          let g = f.cmap.get(am); const a = f.adv(g) / 1000;
          if (am === 0xE32) { const k = u.g.findIndex(x => f.used.get(x[0]) === 0xE4D); if (k > 0) { const [z] = u.g.splice(k, 1), al = f.alias(z[0], 0xE33); u.g.push([al, 0, z[2]]); } g = f.alias(g, 0x200B); } else f.used.set(g, am);
          u.g.push([g, a, a]); u.w += a; j++; u.last = 0xE32;
        }
        out.push(u); i = j;
      }
      memo.set(key, out); return out;
    }

    let labels = {}, needRef = false;
    // ย่อหน้า → หน่วยย่อย
    function atoms(kids, out, pn) {
      (kids || []).forEach(n => {
        if (n.k === 'bm') { out.push({ k: 'bm', id: n.o.id }); return atoms(n.o.children, out, pn); }
        if (n.k === 'pb') return out.push({ k: 'pb' });
        if (n.k === 'img') { const t = n.o.transformation; return out.push({ k: 'img', i: imgOf(n.o.data), w: t.width * .75, h: t.height * .75 }); }
        const sz = (n.o.size || 32) / 2, put = (s) => String(s).split('\t').forEach((x, i) => { if (i) out.push({ k: 'tab', sz }); shape(x, n.o.bold).forEach(u => out.push({ k: 'c', u, sz, w: u.w * sz })); });
        for (let i = 0; i < (n.o.break || 0); i++) out.push({ k: 'br' });
        if (n.o.children) n.o.children.forEach(c => { if (c === 'CURRENT') put(pn); else if (c && c.k === 'ref') { needRef = true; put(labels[c.o] || '0'); } });
        else if (n.o.text) put(n.o.text);
      });
      return out;
    }
    function para(p, W, pn) {
      const o = p.o, A = atoms(o.children, [], pn), ind = o.indent || {}, tw = (x) => (x || 0) / 20, L = tw(ind.left), R = W - tw(ind.right);
      const res = { lines: [], before: tw((o.spacing || {}).before), after: tw((o.spacing || {}).after), keepNext: !!o.keepNext, keepLines: !!o.keepLines, pbb: !!o.pageBreakBefore, pb: A.some(a => a.k === 'pb') };
      if (res.pb) return res;
      const stops = (o.tabStops || []).map(t => ({ x: tw(t.position), r: t.type === 'RIGHT', dot: t.leader === 'dot' })); if (ind.hanging) stops.push({ x: L });
      stops.sort((a, b) => a.x - b.x);
      let i = 0, first = true;
      const wid = (a) => a.k === 'c' || a.k === 'img' ? a.w : 0;
      do {
        const x0 = L + (first ? tw(ind.firstLine) - tw(ind.hanging) : 0); let x = x0, bk = -1, j = i, end = 'para'; const put = [];
        for (; j < A.length; j++) {
          const a = A[j];
          if (a.k === 'br') { end = 'br'; break; }
          if (a.k === 'tab') {
            const s = stops.find(t => t.x > x + .01) || { x: (Math.floor(x / 36 + .001) + 1) * 36 }; let w = s.x - x;
            if (s.r) for (let m = j + 1; m < A.length && A[m].k !== 'tab' && A[m].k !== 'br'; m++) w -= wid(A[m]);
            w = Math.max(0, w); put.push({ ...a, w, dot: s.dot }); x += w; bk = j + 1; continue;
          }
          if (a.k === 'c' && a.u.brk && j > i) bk = j;
          if (a.k === 'c' && !a.u.sp && x + a.w > R + TOL && j > i) { end = 'wrap'; break; }
          if (a.k === 'img' && x + a.w > R + .5 && j > i) { end = 'wrap'; break; }
          put.push(a); x += wid(a);
          if (a.k === 'c' && a.u.sp) bk = j + 1;
        }
        let nxt = j;
        if (end === 'wrap' && bk > i) { nxt = bk; put.length = bk - i; }
        if (end === 'br') nxt = j + 1;
        const it = put.slice(); while (it.length && it[it.length - 1].k === 'c' && it[it.length - 1].u.sp) it.pop();
        const tail = it.reduce((s, a) => s + wid(a) + (a.k === 'tab' ? a.w : 0), 0), free = R - x0 - tail;
        const sz = it.reduce((m, a) => a.k === 'c' || (a.k === 'tab' && it.length > 1) ? Math.max(m, a.sz) : m, 0), im = it.reduce((m, a) => a.k === 'img' ? Math.max(m, a.h) : m, 0);
        const ln = { x: x0, it, gap: 0, tabAt: it.findLastIndex(a => a.k === 'tab'), h: Math.max(im, (sz || (im ? 0 : 16)) * LH), marks: put.filter(a => a.k === 'bm').map(a => a.id) };
        ln.base = im ? Math.max(im, sz * (LEAD + ASC)) : (sz || 16) * (LEAD + ASC);
        const ex = it.reduce((m, a) => a.k === 'c' && !im ? Math.max(m, a.u.bar ? a.sz * .0595 : a.u.c === 0x3A3 ? a.sz * .0925 : 0) : m, 0); ln.h += ex; ln.base += ex;
        if (o.alignment === 'CENTER') ln.x += free / 2; else if (o.alignment === 'RIGHT') ln.x += free;
        else if (o.alignment === 'THAI_DISTRIBUTE' && end === 'wrap') { const n = it.filter((a, q) => a.k === 'c' && q > ln.tabAt).length - 1; if (n > 0) ln.gap = free / n; }
        res.lines.push(ln); i = nxt; first = false;
        while (end === 'wrap' && i < A.length && A[i].k === 'c' && A[i].u.sp) i++;
        if (end === 'para' || (i >= A.length && end !== 'br')) break;
      } while (true);
      return res;
    }

    // ---------- วาด ----------
    let pg = null; const H = 841.9, Y = (y) => H - y;
    const newPage = (S) => { pg = { cs: [], imgs: new Set(), S, no: S.n++, label: '' }; pages.push(pg); y = TOP; };
    function drawLine(ln, X, top) {
      const by = Y(top + ln.base), C = pg.cs; let x = X + ln.x, run = null;
      const flush = () => { if (run) { C.push(`BT /${run.f === F.b ? 'B' : 'R'} ${n2(run.sz)} Tf ${n2(run.x)} ${n2(by)} Td [${run.s}] TJ ET`); run = null; } };
      ln.it.forEach((a, q) => {
        if (a.k === 'bm') return;
        if (a.k === 'img') { flush(); pg.imgs.add(a.i); C.push(`q ${n2(a.w)} 0 0 ${n2(a.h)} ${n2(x)} ${n2(by)} cm /I${a.i} Do Q`); x += a.w; return; }
        if (a.k === 'tab') {
          flush();
          if (a.dot) { const dw = shape('.', false)[0].w * 16, k = Math.floor((a.w - .4) / dw); if (k > 0) { const g = hex4(F.r.cmap.get(46)); C.push(`BT /R 16 Tf ${n2(x + a.w - k * dw)} ${n2(by)} Td <${g.repeat(k)}> Tj ET`); } }
          x += a.w; return;
        }
        const u = a.u, z = a.sz, gap = q > ln.tabAt ? ln.gap : 0;
        if (u.g.length) {
          if (run && (run.f !== u.f || run.sz !== z)) flush();
          if (!run) run = { f: u.f, sz: z, x, s: '' };
          u.g.forEach(([g, w, real]) => { run.s += `<${hex4(g)}>`; const d = Math.round((real - w) * 1000); if (d) run.s += d; });
          if (gap) run.s += ` ${n2(-gap / z * 1000)} `;
        } else flush();
        if (u.bar) C.push(`${n2(z * .035)} w ${n2(x + z * .03)} ${n2(by + z * .35)} m ${n2(x + (u.w - .03) * z)} ${n2(by + z * .35)} l S`);
        if (u.shape) { const S = u.shape, P = (S.f || S.s); let pen = 0; C.push(`${n2(z * (u.f === F.b ? .06 : .04))} w 1 J 1 j ` + P.map(p => { if (!p) { pen = 0; return ''; } return `${n2(x + p[0] * z)} ${n2(by + p[1] * z)} ${pen++ ? 'l' : 'm'}`; }).join(' ') + (S.f ? ' f' : ' S') + ' 0 J 0 j'); }
        if (u.pic) { const s = u.pic; if (s.box) C.push(`.5 w ${n2(x + z * .06)} ${n2(by)} ${n2(z * .38)} ${n2(z * .44)} re S`); else { pg.imgs.add(s.i); C.push(`q ${n2(s.w * z)} 0 0 ${n2(s.h * z)} ${n2(x)} ${n2(by - s.d * z)} cm /I${s.i} Do Q`); } }
        x += a.w + gap;
      });
      flush();
      ln.marks.forEach(id => { bms[id] = pg; });
    }
    // ---------- ตาราง → แถว ----------
    function table(t, W) {
      const cw = t.o.columnWidths.map(w => w / 20), tw = cw.reduce((a, b) => a + b, 0), X = (W - tw) / 2, occ = {}, rows = [];
      t.o.rows.forEach((r, ri) => {
        let col = 0; const cells = [];
        r.o.children.forEach(c => {
          while (occ[ri] && occ[ri][col]) col++;
          const cs = c.o.columnSpan || 1, rs = c.o.rowSpan || 1, w = cw.slice(col, col + cs).reduce((a, b) => a + b, 0), M = c.o.margins || { left: 108, right: 108, top: 0, bottom: 0 };
          for (let k = 1; k < rs; k++) { occ[ri + k] = occ[ri + k] || {}; for (let q = col; q < col + cs; q++) occ[ri + k][q] = 1; }
          const ls = []; let keep = false;
          c.o.children.forEach(p => { if (p.k !== 'p') return; const z = para(p, w - (M.left + M.right) / 20); keep = keep || z.keepNext; z.lines.forEach((l, i) => ls.push({ l, pre: i ? 0 : z.before, post: i === z.lines.length - 1 ? z.after : 0 })); });
          const st = ((c.o.borders || {}).top || {}).style || 'NONE';
          cells.push({ x: X + cw.slice(0, col).reduce((a, b) => a + b, 0), w, rs, ls, keep, mt: M.top / 20, mb: M.bottom / 20, ml: M.left / 20, st, mid: c.o.verticalAlign === 'CENTER', sh: c.o.shading && c.o.shading.fill });
          col += cs;
        });
        const bw = cells.some(c => c.st !== 'NONE') ? .5 : 0, ht = r.o.height;
        const need = (c) => c.ls.reduce((s, z) => s + z.pre + z.l.h + z.post, 0) + c.mt + c.mb + bw;
        const mkRow = (cs, h) => ({ row: 1, cells: cs, bw, h, head: !!r.o.tableHeader, glue: cs.some(c => c.keep), before: 0, after: 0 });
        const h = ht ? ht.value / 20 : Math.max(0, ...cells.filter(c => c.rs === 1).map(need));
        if (!ht && h > BOT - TOP - 60) { // แถวสูงเกินหนึ่งหน้า: แบ่งเป็นหลายแถวตามบรรทัด
          const rest = cells.map(c => c.ls.slice());
          while (rest.some(a => a.length)) {
            const part = cells.map((c, k) => { const take = []; let q = 0; while (rest[k].length && (q + rest[k][0].l.h < BOT - TOP - 90 || !take.length)) { const z = rest[k].shift(); q += z.pre + z.l.h + z.post; take.push(z); } return { ...c, ls: take, rs: 1 }; });
            rows.push(mkRow(part, Math.max(...part.map(need))));
          }
        } else rows.push(mkRow(cells, h));
        rows[rows.length - 1].need = need;
      });
      rows.forEach((r, i) => r.cells.forEach(c => { if (c.rs > 1) { const span = rows.slice(i, i + c.rs), lack = r.need(c) - span.reduce((s, q) => s + q.h, 0); if (lack > 0) span[span.length - 1].h += lack; span.slice(0, -1).forEach(q => { q.glue = true; }); c.spanOf = span; } }));
      rows.forEach(r => { if (r.head) r.glue = true; });
      const heads = rows.filter(r => r.head); rows.forEach(r => { r.heads = r.head ? [] : heads; });
      if (rows.length) { rows[0].topOf = 1; rows[rows.length - 1].glue = false; rows[rows.length - 1].endOf = 1; }
      return rows;
    }
    function drawRow(r, top) {
      const C = pg.cs;
      r.cells.forEach(c => {
        const h = c.spanOf ? c.spanOf.reduce((s, q) => s + q.h, 0) : r.h, x = LEFT + c.x;
        if (c.sh) C.push(`${[0, 2, 4].map(i => n2(parseInt(c.sh.slice(i, i + 2), 16) / 255)).join(' ')} rg ${n2(x)} ${n2(Y(top + h))} ${n2(c.w)} ${n2(h)} re f 0 g`);
        if (c.st !== 'NONE') C.push(`${c.st === 'DASHED' ? '[3 2] 0 d ' : ''}.5 w ${n2(x)} ${n2(Y(top + h + r.bw / 2))} ${n2(c.w)} ${n2(h)} re S${c.st === 'DASHED' ? ' [] 0 d' : ''}`);
        const ch = c.ls.reduce((s, z) => s + z.pre + z.l.h + z.post, 0); let yy = top + r.bw + c.mt + (c.mid ? Math.max(0, (h - r.bw - c.mt - c.mb - ch) / 2) : 0);
        c.ls.forEach(z => { yy += z.pre; drawLine(z.l, x + c.ml, yy); yy += z.l.h + z.post; });
      });
    }

    // ---------- แบ่งหน้า ----------
    const TOL = 0.05; // เกินขอบได้เท่านี้ก่อนตัดบรรทัด (pt)
    const LEFT = 108, TOP = 108, BOT = 769.9, WID = 415.3;
    let pages, bms, y;
    function run() {
      pages = []; bms = {}; needRef = false;
      doc.o.sections.forEach(sec => {
        const pn = ((sec.properties || {}).page || {}).pageNumbers, S = { fmt: pn && pn.formatType, n: (pn && pn.start) || 1, head: !!sec.headers };
        const U = [];
        sec.children.forEach(b => {
          if (b.k === 't') { const r = table(b, WID); U.push(...r); if (r.length && r[0].cells.some(c => c.st !== 'NONE')) r[r.length - 1].after = .5; return; }
          const p = para(b, WID), n = p.lines.length;
          if (p.pb) return U.push({ pb: 1 });
          p.lines.forEach((l, i) => U.push({ l, h: l.h, before: i ? 0 : p.before, after: i === n - 1 ? p.after : 0, pbb: !i && p.pbb,
            glue: i === n - 1 ? p.keepNext : p.keepLines || i === 0 || i === n - 2 }));
        });
        newPage(S); let fresh = 'sec', gone = 0; // gone = ระยะหลังย่อหน้าก่อนที่ใช้ไปแล้ว (Word ใช้ค่าที่มากกว่า ไม่บวกกัน)
        const place = (u) => {
          if (fresh !== 'sec' && y === TOP) { /* ต้นหน้าที่ขึ้นเอง ไม่ใช้ระยะก่อนย่อหน้า (แบบ Word) */ } else y += Math.max(0, u.before - gone);
          if (u.row) drawRow(u, y); else drawLine(u.l, LEFT, y);
          y += u.h + u.after; gone = u.after; fresh = '';
        };
        for (let i = 0; i < U.length;) {
          const u = U[i];
          if (u.pb) { newPage(S); fresh = 'pb'; i++; continue; }
          if (u.pbb && !(y === TOP && fresh)) { newPage(S); fresh = 'pbb'; }
          let j = i, h = 0; // กลุ่มที่ต้องอยู่หน้าเดียวกัน
          for (; j < U.length; j++) { if (U[j].pb || (j > i && U[j].pbb)) break; h += (j > i || y > TOP ? Math.max(0, U[j].before - (j > i ? U[j - 1].after : gone)) : 0) + U[j].h + (U[j].glue ? U[j].after : 0); if (!U[j].glue) { j++; break; } }
          const fits = (k) => y + k <= BOT + .6;
          if (!fits(h) && y > TOP) { newPage(S); fresh = 'auto'; if (u.row && !u.topOf) u.heads.forEach(place); }
          if (fits(h)) { for (; i < j; i++) place(U[i]); continue; }
          for (; i < j; i++) { if (!fits(Math.max(0, U[i].before - gone) + U[i].h) && y > TOP) { newPage(S); fresh = 'auto'; if (U[i].row && !U[i].topOf) U[i].heads.forEach(place); } place(U[i]); }
        }
      });
      pages.forEach(p => { p.label = p.S.fmt === 'THAI_LETTERS' ? THL[(p.no - 1) % THL.length] : String(p.no); });
      Object.keys(bms).forEach(id => { bms[id] = bms[id].label; });
    }
    run();
    if (needRef) { labels = bms; run(); }
    pages.forEach(p => { if (!p.S.head) return; pg = p; const l = para({ o: { alignment: 'RIGHT', children: [{ k: 'r', o: { children: ['CURRENT'], size: 32 } }] } }, WID, p.label).lines[0]; drawLine(l, LEFT, 54); });
    // ลายนิ้วมือของเนื้อหา ใช้ดูว่าไฟล์ที่เก็บไว้ยังตรงกับข้อมูลล่าสุดหรือไม่
    let a = 0xdeadbeef, b = 0x41c6ce57; const mix = (n) => { a = Math.imul(a ^ n, 2654435761); b = Math.imul(b ^ n, 1597334677); };
    pages.forEach(p => { const s = p.cs.join('\n'); for (let i = 0; i < s.length; i++) mix(s.charCodeAt(i)); mix(7); });
    images.forEach(d => { mix(d.length); for (let i = 0; i < d.length; i += 97) mix(d[i]); });
    return { pages, images, sig: 'p1' + (a >>> 0).toString(36) + (b >>> 0).toString(36) };
  }

  // ---------- เขียนไฟล์ ----------
  const enc = (s) => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; };
  async function deflate(u8) {
    if (typeof CompressionStream === 'undefined') return null;
    try { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); } catch { return null; }
  }
  function jpegInfo(d) {
    for (let i = 2; i < d.length - 9;) { if (d[i] !== 0xFF) { i++; continue; } const m = d[i + 1]; if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { h: d[i + 5] << 8 | d[i + 6], w: d[i + 7] << 8 | d[i + 8], n: d[i + 9] }; i += m === 0xFF ? 1 : 2 + (d[i + 2] << 8 | d[i + 3]); }
    throw new Error('รูปในเล่มไม่ใช่ JPEG');
  }
  /** ASCII85: ให้ไฟล์มีแต่อักษร ASCII ระบบจึงเขียนทับไฟล์เดิมใน Drive ได้โดยลิงก์ไม่เปลี่ยน */
  function a85(u) {
    const o = new Uint8Array(Math.ceil(u.length / 4) * 5 + 2); let k = 0;
    for (let i = 0; i < u.length; i += 4) {
      const m = Math.min(4, u.length - i); let v = ((u[i] << 24) | ((u[i + 1] || 0) << 16) | ((u[i + 2] || 0) << 8) | (u[i + 3] || 0)) >>> 0;
      if (!v && m === 4) { o[k++] = 122; continue; }
      for (let j = 4; j >= 0; j--) { o[k + j] = v % 85 + 33; v = Math.floor(v / 85); }
      k += m + 1;
    }
    o[k++] = 126; o[k++] = 62; return o.subarray(0, k);
  }
  async function write(L, F, meta = {}) {
    const chunks = [], off = []; let len = 0, n = 0;
    const out = (x) => { const u = typeof x === 'string' ? enc(x) : x; chunks.push(u); len += u.length; };
    const id = () => ++n, obj = (i, s) => { off[i] = len; out(`${i} 0 obj\n${s}\nendobj\n`); };
    const stream = async (i, u8, d = '') => { const jpg = /DCT/.test(d), z = jpg ? null : await deflate(u8), b = a85(z || u8); off[i] = len; out(`${i} 0 obj\n<<${d.replace('/Filter/DCTDecode', '')}/Filter[/ASCII85Decode${jpg ? '/DCTDecode' : z ? '/FlateDecode' : ''}]/Length ${b.length}>>\nstream\n`); out(b); out('\nendstream\nendobj\n'); };
    const u16 = (s) => '<FEFF' + Array.from({ length: s.length }, (_, i) => hex4(s.charCodeAt(i))).join('') + '>';
    out('%PDF-1.7\n');
    const cat = id(), tree = id(), info = id(), fid = {};
    for (const [k, f, name] of [['R', F.r, 'THSarabunPSK'], ['B', F.b, 'THSarabunPSK-Bold']]) {
      const a = fid[k] = id(), c = id(), ds = id(), ff = id(), tu = id(), gm = id(), gs = [...f.used].sort((x, z) => x[0] - z[0]);
      obj(a, `<</Type/Font/Subtype/Type0/BaseFont/${name}/Encoding/Identity-H/DescendantFonts[${c} 0 R]/ToUnicode ${tu} 0 R>>`);
      obj(c, `<</Type/Font/Subtype/CIDFontType2/BaseFont/${name}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${ds} 0 R/DW 0/W[${gs.map(([g]) => `${g}[${f.adv(g)}]`).join('')}]/CIDToGIDMap ${gm} 0 R>>`);
      await stream(gm, f.gidMap());
      obj(ds, `<</Type/FontDescriptor/FontName/${name}/Flags 4/FontBBox[${f.bbox.join(' ')}]/ItalicAngle 0/Ascent 850/Descent -250/CapHeight 480/StemV ${k === 'B' ? 120 : 70}/FontFile2 ${ff} 0 R>>`);
      await stream(ff, f.data, `/Length1 ${f.data.length}`);
      let m = '/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CIDSystemInfo <</Registry(Adobe)/Ordering(UCS)/Supplement 0>> def /CMapName /Adobe-Identity-UCS def /CMapType 2 def 1 begincodespacerange <0000><ffff> endcodespacerange\n';
      for (let i = 0; i < gs.length; i += 100) { const p = gs.slice(i, i + 100); m += `${p.length} beginbfchar\n${p.map(([g, u]) => `<${hex4(g)}><${hex4(u)}>`).join('\n')}\nendbfchar\n`; }
      await stream(tu, enc(m + 'endcmap CMapName currentdict /CMap defineresource pop end end'));
    }
    const iid = [];
    for (const d of L.images) { const q = jpegInfo(d), i = id(); iid.push(i); await stream(i, d, `/Type/XObject/Subtype/Image/Width ${q.w}/Height ${q.h}/ColorSpace/${q.n === 1 ? 'DeviceGray' : q.n === 4 ? 'DeviceCMYK' : 'DeviceRGB'}/BitsPerComponent 8/Filter/DCTDecode`); }
    const kids = [];
    for (const p of L.pages) {
      const a = id(), c = id(); kids.push(a);
      obj(a, `<</Type/Page/Parent ${tree} 0 R/MediaBox[0 0 595.3 841.9]/Resources<</Font<</R ${fid.R} 0 R/B ${fid.B} 0 R>>${p.imgs.size ? `/XObject<<${[...p.imgs].map(i => `/I${i} ${iid[i]} 0 R`).join('')}>>` : ''}>>/Contents ${c} 0 R>>`);
      await stream(c, enc(p.cs.join('\n')));
    }
    obj(tree, `<</Type/Pages/Count ${kids.length}/Kids[${kids.map(k => k + ' 0 R').join(' ')}]>>`);
    obj(cat, `<</Type/Catalog/Pages ${tree} 0 R/Lang(th)/ViewerPreferences<</DisplayDocTitle true>>>>`);
    obj(info, `<</Title ${u16(meta.title || '')}/Author ${u16(meta.author || '')}>>`);
    const x = len;
    out(`xref\n0 ${n + 1}\n0000000000 65535 f \n${Array.from({ length: n }, (_, i) => String(off[i + 1]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${n + 1}/Root ${cat} 0 R/Info ${info} 0 R>>\nstartxref\n${x}\n%%EOF`);
    const all = new Uint8Array(len); let o = 0; chunks.forEach(c => { all.set(c, o); o += c.length; }); return all;
  }
  return { parseFont, layout, write };
})();
