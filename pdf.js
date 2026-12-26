// ===== PDF: หน้าดูในเว็บ และอัปเดตไฟล์ใน Drive อัตโนมัติ =====
const PDFJS = { base: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/',
  main: 'sha384-OemFRmhjDZwhIKuUld0HJozkF2YErsgDaCL41trxGQZt4/WgnopJQqQl2DvDZ07Z', worker: 'sha384-sS8B4COeBqzQV9DaPpp5cbpF+xz2jPcFbN3L8FL3/dx0RMC6WLUwTUOFm0iFb1lw' };
const partName = (p) => DOC_PARTS.find(x => x[0] === p)[1];
const u8Of = (b64) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
const b64OfU8 = (u) => b64Of(new Blob([u]));
const once = (fn) => { let p = null; return () => p || (p = fn().catch(e => { p = null; throw e; })); }; // โหลดครั้งเดียว ถ้าพลาดให้ลองใหม่ได้

const PDF = {
  assets: once(async () => {
    const [r, b] = await run('pdfFonts'), B = {};
    for (const [k, v] of Object.entries(BUILTIN)) B[k] = v && v.src ? { ...v, src: await PDF.jpeg(v.src) } : v;
    return { F: { r: PDFGEN.parseFont(u8Of(r)), b: PDFGEN.parseFont(u8Of(b)) }, B };
  }),
  jpeg: (src) => new Promise((ok, bad) => { const im = new Image(); im.onerror = () => bad(new Error('อ่านรูปในเล่มไม่ได้')); im.onload = () => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0); ok(c.toDataURL('image/jpeg', 0.94)); }; im.src = src; }),
  /** อักษรที่ TH SarabunPSK ไม่มี (อีโมจิ ภาษาอื่น): วาดเป็นภาพด้วยฟอนต์ของเครื่อง */
  glyphs: {},
  glyph(ch, bold) {
    const k = ch + (bold ? 1 : 0); if (k in PDF.glyphs) return PDF.glyphs[k];
    const c = document.createElement('canvas'), x = c.getContext('2d'), S = 72, font = `${bold ? 700 : 400} ${S * .72}px system-ui,sans-serif`; x.font = font;
    const w = Math.ceil(x.measureText(ch).width); if (!w) return PDF.glyphs[k] = null;
    c.width = w + 2; c.height = Math.ceil(S * 1.05); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; x.font = font; x.fillText(ch, 1, S * .78);
    return PDF.glyphs[k] = { data: u8Of(c.toDataURL('image/jpeg', .9).split(',')[1]), w: c.width / S, h: c.height / S, d: (c.height - S * .78) / S };
  },
  async data(src, g) { // ข้อมูลเล่มที่พร้อมทำ PDF (รูปทุกรูปเป็น JPEG)
    const d = await hydrate(src, g), jobs = [];
    (function walk(o) { if (!o || typeof o !== 'object') return; if (typeof o.src === 'string' && /^data:image\/(?!jpe?g)/.test(o.src)) jobs.push(PDF.jpeg(o.src).then(s => { o.src = s; })); else Object.values(o).forEach(walk); })(d);
    await Promise.all(jobs); return d;
  },
  async layout(part, d) { const A = await PDF.assets(); return PDFGEN.layout(buildDoc(PDFX, d, A.B, part), A.F, { glyph: PDF.glyph }); },
  async bytes(L, part, d) { const A = await PDF.assets(); return PDFGEN.write(L, A.F, { title: `${partName(part)} – ${lines(d.cover.titleTh).join('')}`, author: d.cover.members.map(m => m.name).filter(Boolean).join(', ') }); },
  async make(part, src = state, g = G) { const d = await PDF.data(src, g), L = await PDF.layout(part, d); return PDF.bytes(L, part, d); },
};

// ---------- เก็บไฟล์ PDF ใน Drive ให้ตรงกับข้อมูลล่าสุดเสมอ ----------
const PDFSYNC = {
  t: 0, busy: false, full: false,
  /** ทำ PDF เฉพาะส่วนที่เริ่มกรอกแล้ว */
  want(part) { const d = (id) => levelScore(LEVELS[LV(id)]).d > 0; return part === 'front' ? d('cover') || d('front') : part === 'all' ? LEVELS.some(L => d(L.id)) : d(part); },
  queue(ms = 12000, full = view.name !== 'level') { if (!G) return; PDFSYNC.full = PDFSYNC.full || full; clearTimeout(PDFSYNC.t); PDFSYNC.t = setTimeout(PDFSYNC.run, ms); },
  async run() {
    if (!G) return;
    if (PDFSYNC.busy || dirty || saving) return PDFSYNC.queue(6000);
    const g = G, rev = G.rev, full = PDFSYNC.full, moved = () => G !== g || G.rev !== rev || dirty; let made = 0;
    PDFSYNC.busy = true; PDFSYNC.full = false;
    try {
      const d = await PDF.data(state, g);
      for (const [part, name] of DOC_PARTS) { // เล่มสมบูรณ์อยู่ท้ายสุด
        if (!PDFSYNC.want(part) || (part === 'all' && !full)) continue;
        await new Promise(r => setTimeout(r, 60)); // คืนจังหวะให้หน้าจอ
        if (moved()) { if (G === g) PDFSYNC.queue(12000, full); return; }
        const L = await PDF.layout(part, d), old = g.files.find(f => f.pdf && f.ch === part);
        if (old && old.sig === L.sig) continue;
        setSt('กำลังอัปเดต PDF…');
        const b = await b64OfU8(await PDF.bytes(L, part, d)), r = await run('savePdf', g.id, g.key, part, name, b, L.sig, rev);
        if (G !== g) return;
        if (r.stale) return; // เพื่อนเพิ่งบันทึก เครื่องของเพื่อนจะอัปเดตให้
        mergeMe(r.me); made++;
      }
      if (!full) PDFSYNC.queue(60000, true);
    } catch (e) { if (G === g && !pinChanged(e)) PDFSYNC.queue(60000, full); console.warn('PDF', errText(e)); }
    finally {
      PDFSYNC.busy = false;
      if (G === g && made) { if (!dirty) setSt('PDF เป็นปัจจุบันแล้ว'); if (['map', 'hub', 'final'].includes(view.name) && !$('#view').contains(document.activeElement)) render(); }
    }
  },
};

// ---------- หน้าดู PDF ----------
const VIEW = (() => {
  const box = $('#pdfd'); let src = null, doc = null, bytes = null, zoom = 1, ob = null, job = 0, ratios = [], sizeT, name = '', own = false, read = true;
  const lib = once(async () => {
    if (!window.pdfjsLib) await new Promise((ok, bad) => { const s = document.createElement('script'); s.src = PDFJS.base + 'pdf.min.js'; s.integrity = PDFJS.main; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => bad(new Error('โหลดตัวอ่าน PDF ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่')); document.head.appendChild(s); });
    const w = await fetch(PDFJS.base + 'pdf.worker.min.js', { integrity: PDFJS.worker });
    pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([await w.arrayBuffer()], { type: 'text/javascript' }));
    return pdfjsLib;
  });
  box.innerHTML = `<div class="pbar"><b id="pdT"></b><span id="pdN" aria-live="off"></span><div class="pz"><button class="ic" id="pdO" aria-label="ย่อ" title="ย่อ">−</button><button class="ic" id="pdF" title="พอดีจอ">พอดีจอ</button><button class="ic" id="pdI" aria-label="ขยาย" title="ขยาย">+</button></div><button class="btn sm gold" id="pdD">ดาวน์โหลด</button><button class="btn sm line" id="pdX">ปิด</button></div><div class="pview" id="pdV" tabindex="0"><p id="pdM" role="status"></p><div class="pages" id="pdP"></div></div>`;
  const V = $('#pdV'), P = $('#pdP');
  const msg = (t) => { $('#pdM').textContent = t; $('#pdM').hidden = !t; };
  const phone = () => V.clientWidth < 600, crop = () => own && read && zoom === 1 && phone(); // อ่านง่าย: ซ่อนขอบกระดาษซ้ายขวา ข้อความเต็มจอ
  const CUT = 94 / 595.3, KEEP = 443 / 595.3; // ส่วนที่มีข้อความของหน้า A4 ในเล่ม
  /** ความกว้างหน้าตามอุปกรณ์: มือถือข้อความเต็มจอ แท็บเล็ตพอดีจอ จอกว้างวาง 2 หน้าคู่กัน */
  function fit() {
    if (crop()) return Math.floor(V.clientWidth / KEEP);
    const W = V.clientWidth, pad = W < 600 ? 12 : 40, two = W >= 1100 && ratios.length > 1 && zoom === 1;
    return Math.floor((two ? Math.min((W - pad - 18) / 2, 760) : Math.min(W - pad, 860)) * zoom);
  }
  function size() {
    if (!doc) return;
    const at = V.scrollHeight ? (V.scrollTop + V.clientHeight / 2) / V.scrollHeight : 0, w = fit(), c = crop();
    [...P.children].forEach((d, i) => { d.style.width = (c ? Math.floor(w * KEEP) : w) + 'px'; d.style.height = w * ratios[i] + 'px'; d.dataset.pw = w; if (d.firstChild) place(d); });
    P.classList.toggle('wide', !c && w > V.clientWidth - 8);
    $('#pdF').textContent = !phone() || !own || zoom !== 1 ? 'พอดีจอ' : read ? 'เต็มหน้า' : 'อ่านง่าย';
    V.scrollTop = at * V.scrollHeight - V.clientHeight / 2;
    watch(); num();
  }
  function place(d) { const w = +d.dataset.pw, s = d.firstChild.style; s.width = w + 'px'; s.height = d.style.height; s.marginLeft = crop() ? -w * CUT + 'px' : 0; }
  function watch() {
    if (ob) ob.disconnect();
    ob = new IntersectionObserver(es => es.forEach(e => { const d = e.target; if (e.isIntersecting) paint(d); else if (d.firstChild) { d.replaceChildren(); delete d.dataset.w; } }), { root: V, rootMargin: '900px 0px' });
    [...P.children].forEach(d => ob.observe(d));
  }
  async function paint(d) {
    const w = +d.dataset.pw, my = job; if (+d.dataset.w === w) return;
    d.dataset.w = w;
    try {
      const p = await doc.getPage(+d.dataset.i + 1); if (my !== job || +d.dataset.w !== w) return;
      const v1 = p.getViewport({ scale: 1 }), k = Math.min(w * Math.min(devicePixelRatio || 1, 3), 2600) / v1.width, vp = p.getViewport({ scale: k }), c = document.createElement('canvas');
      c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      await p.render({ canvasContext: c.getContext('2d', { alpha: false }), viewport: vp }).promise;
      if (my === job && +d.dataset.w === w) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', `หน้า ${+d.dataset.i + 1}`); d.replaceChildren(c); place(d); }
    } catch (e) { if (my === job) { delete d.dataset.w; console.warn('PDF', e); } }
  }
  function num() {
    if (!doc) return; const m = V.getBoundingClientRect(), y = m.top + m.height / 2, x = m.left + m.width / 4; let n = 1;
    [...P.children].forEach((d, i) => { const r = d.getBoundingClientRect(); if (r.top <= y && (r.left <= x || r.width > m.width / 2)) n = i + 1; });
    $('#pdN').textContent = `หน้า ${n}/${P.children.length}`;
  }
  async function load(keep) {
    const my = ++job, top = V.scrollTop;
    try {
      if (!keep) msg('กำลังจัดหน้า PDF…');
      const [L, b] = await Promise.all([lib(), src()]); if (my !== job) return;
      const next = await L.getDocument({ data: b.slice(), isEvalSupported: false }).promise; if (my !== job) return next.destroy();
      const rs = []; for (let i = 1; i <= next.numPages; i++) { const v = (await next.getPage(i)).getViewport({ scale: 1 }); rs.push(v.height / v.width); }
      if (my !== job) return next.destroy();
      if (doc) doc.destroy(); doc = next; bytes = b; ratios = rs;
      P.innerHTML = rs.map((_, i) => `<div class="pg" data-i="${i}"></div>`).join(''); msg(''); $('#pdD').disabled = false;
      size(); V.scrollTop = keep ? top : 0; num();
    } catch (e) { if (my === job && !keep) msg('เปิด PDF ไม่ได้: ' + errText(e)); }
  }
  function open(title, file, get, mine = true) {
    own = mine; name = file; src = get; zoom = 1; bytes = null; ratios = []; if (doc) { doc.destroy(); doc = null; } P.innerHTML = '';
    $('#pdT').textContent = title; $('#pdN').textContent = ''; $('#pdD').disabled = true;
    if (!box.open) box.showModal(); V.focus(); load();
  }
  const zoomTo = (z) => { zoom = Math.max(.5, Math.min(4, z)); size(); };
  $('#pdI').onclick = () => zoomTo(zoom * 1.25); $('#pdO').onclick = () => zoomTo(zoom / 1.25); $('#pdF').onclick = () => { if (zoom === 1 && phone() && own) read = !read; zoomTo(1); };
  $('#pdX').onclick = () => box.close();
  $('#pdD').onclick = async () => { if (bytes) download(name + '.pdf', 'application/pdf', await b64OfU8(bytes)); };
  box.addEventListener('close', () => { job++; src = null; if (ob) ob.disconnect(); if (doc) doc.destroy(); doc = null; bytes = null; P.innerHTML = ''; });
  V.addEventListener('scroll', () => { clearTimeout(num.t); num.t = setTimeout(num, 80); }, { passive: true });
  new ResizeObserver(() => { clearTimeout(sizeT); sizeT = setTimeout(size, 120); }).observe(V); // หมุนจอ/ย่อหน้าต่าง
  return {
    /** PDF ของกลุ่มที่เปิดอยู่ สร้างจากข้อมูลล่าสุดทุกครั้ง */
    part(part) { open(partName(part), partName(part), () => PDF.make(part)); },
    /** ครูเปิดจากหน้าครู: ดึงข้อมูลล่าสุดของกลุ่มก่อน */
    group(g, key, part) { open(`${g.name}: ${partName(part)}`, `${g.name} ${partName(part)}`, async () => PDF.make(part, (await run('openGroup', g.id, key)).data, { id: g.id, key })); },
    file(g, key, f) { open(f.name, f.name.replace(/\.pdf$/i, ''), async () => u8Of((await run('getFile', g.id, key, f.id)).b64), !!f.pdf); },
    refresh() { if (box.open && src) load(true); },
  };
})();
