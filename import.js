/* Reads an existing resume (PDF, Word .docx or text) in the customer's own browser and turns it into resume data.
   Nothing is uploaded anywhere. The result is a best guess, so the customer always reviews it in the editor. */
import { JOB_CATEGORIES } from './jobs.js';

var MAX_BYTES = 8 * 1024 * 1024;

/* ---------- 1. Get plain text out of the file ---------- */
export async function extractLines(file, onStatus){
  var say = typeof onStatus === 'function' ? onStatus : function(){};
  if (!file) throw new Error('Choose a file first.');
  if (file.size > MAX_BYTES) throw new Error('That file is too big. Please choose one under 8 MB.');
  var name = (file.name || '').toLowerCase(), type = file.type || '';
  if (/\.pdf$/.test(name) || type === 'application/pdf'){
    var got = await pdfLines(file);
    if (got.join('').replace(/\s/g, '').length >= 40) return got;
    say('This PDF is a picture, so we are reading it like a photo. This can take a minute…');
    return ocrPdf(file, say);
  }
  if (/\.(jpe?g|png|webp|bmp|gif)$/.test(name) || /^image\/(jpeg|png|webp|bmp|gif)$/.test(type)){
    say('Reading the photo of your resume. This can take a minute…');
    return ocrCanvas(await imageToCanvas(file), say);
  }
  if (/\.(heic|heif)$/.test(name) || /heic|heif/.test(type)) throw new Error('That photo format (HEIC) cannot be read here. Please take a screenshot of it, or save it as JPG or PNG, and try again.');
  if (/\.docx$/.test(name)) return docxLines(file);
  if (/\.doc$/.test(name)) throw new Error('Old .doc files cannot be read. Please save it as .docx or PDF and try again.');
  if (/\.(txt|md)$/.test(name) || /^text\//.test(type)) return textLines(await file.text());
  throw new Error('Please choose a PDF, Word (.docx), text file, or a photo (JPG or PNG) of your resume.');
}


/* ---------- Reading photos and scanned pages (OCR) ---------- */
var OCR_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
function loadTesseract(){
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  return new Promise(function(res, rej){
    var s = document.createElement('script'); s.src = OCR_URL;
    s.onload = function(){ window.Tesseract ? res(window.Tesseract) : rej(new Error('x')); };
    s.onerror = function(){ rej(new Error('The photo reader could not load. Please check your internet connection and try again, or upload a PDF or Word file.')); };
    document.head.appendChild(s);
  });
}
async function imageToCanvas(file){
  var url = URL.createObjectURL(file);
  try {
    var img = await new Promise(function(res, rej){ var i = new Image(); i.onload = function(){ res(i); }; i.onerror = function(){ rej(new Error('That picture could not be opened.')); }; i.src = url; });
    var max = 2400, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    var c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}
async function ocrCanvases(canvases, say){
  var T = await loadTesseract(), out = [], n = 0;
  var worker = await T.createWorker('eng', 1, { logger: function(m){
    if (m && m.status === 'recognizing text') say('Reading page ' + Math.min(n + 1, canvases.length) + ' of ' + canvases.length + '… ' + Math.round((m.progress || 0) * 100) + '%');
  }});
  try {
    for (n = 0; n < canvases.length; n++){
      var r = await worker.recognize(canvases[n]);
      out = out.concat(textLines(r.data.text));
    }
  } finally { try { await worker.terminate(); } catch (e) {} }
  return out;
}
async function ocrCanvas(c, say){ return ocrCanvases([c], say); }
async function ocrPdf(file, say){
  var pdfjs = await import(new URL('vendor/pdf.min.mjs', document.baseURI).href);
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.min.mjs', document.baseURI).href;
  var doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise, cs = [];
  for (var p = 1; p <= Math.min(doc.numPages, 3); p++){
    var page = await doc.getPage(p), vp = page.getViewport({ scale: 2.2 });
    var c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: g, viewport: vp }).promise; cs.push(c);
  }
  return ocrCanvases(cs, say);
}

function textLines(t){
  return String(t || '').replace(/\u00a0/g, ' ').split(/\r?\n/).map(function(s){ return s.replace(/\s+$/,''); }).filter(function(s){ return s.trim(); });
}

var ZONE = '\u0001ZONE';

/* Find a clear vertical gutter (a sidebar) and split the page items into columns, widest first. */
function splitZones(items){
  if (items.length < 12) return [items];
  var minX = Infinity, maxX = -Infinity;
  items.forEach(function(i){ minX = Math.min(minX, i.x); maxX = Math.max(maxX, i.x + i.w); });
  var span = maxX - minX; if (span < 200) return [items];
  var iv = items.map(function(i){ return [i.x, i.x + Math.max(i.w, 1)]; }).sort(function(a, b){ return a[0] - b[0]; });
  var best = null, reach = iv[0][1];
  for (var k = 1; k < iv.length; k++){
    if (iv[k][0] - reach >= 10){
      var cut = (iv[k][0] + reach) / 2, frac = (cut - minX) / span;
      if (frac > 0.18 && frac < 0.82){
        var left = items.filter(function(i){ return i.x + i.w / 2 < cut; }).length, right = items.length - left;
        var share = Math.min(left, right) / items.length;
        if (share >= 0.22 && (!best || iv[k][0] - reach > best.gap)) best = { cut: cut, gap: iv[k][0] - reach, left: left, right: right, frac: frac };
      }
    }
    reach = Math.max(reach, iv[k][1]);
  }
  if (!best) return [items];
  var L = items.filter(function(i){ return i.x + i.w / 2 < best.cut; }), R = items.filter(function(i){ return i.x + i.w / 2 >= best.cut; });
  /* the wider column is the main one and is read first */
  return best.frac >= 0.5 ? [L, R] : [R, L];
}

function groupRows(items, out){
  items.sort(function(a, b){ return b.y - a.y || a.x - b.x; });
  var rows = [];
  items.forEach(function(it){
    var r = rows[rows.length - 1];
    if (r && Math.abs(r.y - it.y) <= Math.max(2, it.h * 0.35)) r.items.push(it);
    else rows.push({ y: it.y, items: [it] });
  });
  rows.forEach(function(r){
    r.items.sort(function(a, b){ return a.x - b.x; });
    var line = '', end = null, h = r.items[0].h;
    r.items.forEach(function(it){
      if (end !== null){
        var gap = it.x - end;
        if (gap > h * 2.2) line += '   ';
        else if (gap > h * 0.15 && !/\s$/.test(line) && !/^\s/.test(it.s)) line += ' ';
      }
      line += it.s; end = it.x + it.w;
    });
    if (line.trim()) out.push(line.replace(/\s+$/, ''));
  });
}

async function pdfLines(file){
  var pdfjs = await import(new URL('vendor/pdf.min.mjs', document.baseURI).href);
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.min.mjs', document.baseURI).href;
  var doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  var out = [];
  for (var p = 1; p <= Math.min(doc.numPages, 6); p++){
    var page = await doc.getPage(p), content = await page.getTextContent();
    var items = content.items.filter(function(i){ return i.str && i.str.trim(); }).map(function(i){
      return { s: i.str, x: i.transform[4], y: i.transform[5], w: i.width || 0, h: Math.abs(i.transform[3]) || 10 };
    });
    var zones = splitZones(items);
    zones.forEach(function(zone, zi){
      if (zi > 0) out.push(ZONE);
      groupRows(zone, out);
    });
  }
  return out;
}

async function loadJSZip(){
  if (window.JSZip) return window.JSZip;
  await new Promise(function(res, rej){
    var s = document.createElement('script'); s.src = new URL('vendor/jszip.min.js', document.baseURI).href;
    s.onload = res; s.onerror = function(){ rej(new Error('Could not load the Word reader.')); }; document.head.appendChild(s);
  });
  return window.JSZip;
}
async function docxLines(file){
  var JSZip = await loadJSZip();
  var zip = await JSZip.loadAsync(await file.arrayBuffer());
  var f = zip.file('word/document.xml');
  if (!f) throw new Error('That Word file could not be read.');
  var xml = new DOMParser().parseFromString(await f.async('string'), 'application/xml');
  var out = [];
  Array.prototype.forEach.call(xml.getElementsByTagName('w:p'), function(p){
    var t = '';
    Array.prototype.forEach.call(p.getElementsByTagName('*'), function(n){
      if (n.nodeName === 'w:t') t += n.textContent;
      else if (n.nodeName === 'w:tab') t += '   ';
      else if (n.nodeName === 'w:br') t += '\n';
    });
    t.split('\n').forEach(function(x){ if (x.trim()) out.push(x.replace(/\s+$/, '')); });
  });
  return out;
}

/* ---------- 2. Understand the text ---------- */
var MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?,?\\s*';
var DATE = '(?:(?:\\d{1,2}[\\/.])|(?:' + MONTH + '))?(?:19|20)\\d{2}';
var RANGE_RE = new RegExp('(' + DATE + ')\\s*(?:-|–|—|to|until)\\s*(' + DATE + '|present|current|now|ongoing|today|to date)', 'i');
var YEAR_RE = /\b(?:19|20)\d{2}\b/;
var EMAIL_RE = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
var PHONE_RE = /(?:\+?63|0)[\s-]?\(?9\d{2}\)?[\s-]?\d{3}[\s-]?\d{4}|\+?\d[\d\s().-]{8,}\d/;
var LINKEDIN_RE = /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[\w%-]+\/?/i;
var URL_RE = /(?:https?:\/\/|www\.)[^\s|,;]+/i;
var BULLET_RE = /^\s*(?:[•●▪■◦○·‣⁃*►➤✓✔–—+«»~=°©®¢«-]|\d{1,2}[.)])\s+/;

var HEADINGS = [
  ['summary', /^(professional |career |personal )?(summary|profile|objective|statement)$|^about( me)?$|^career objective$|^summary of qualifications$/],
  ['experience', /^(work|professional|employment|relevant|related|job)? ?(experience|history)$|^employment( record)?$|^work history$|^experience$/],
  ['education', /^education(al)?( background| attainment)?$|^academic (background|qualifications)$|^education (and|&) training$/],
  ['skills', /^((key|technical|core|professional|computer|soft|special) )?skills( (and|&) (abilities|competencies|tools))?$|^core competencies$|^competencies$|^areas of expertise$|^expertise$|^skills summary$/],
  ['certifications', /^(licenses?|certifications?|certificates?)( (and|&) (licenses?|certifications?|trainings?))?$|^(trainings?|seminars?)( (and|&) (seminars?|trainings?|workshops?))?$|^trainings attended$|^professional (development|certifications?)$/],
  ['achievements', /^((key|major|notable) )?(achievements?|accomplishments?|highlights)$|^awards?( (and|&) (honors?|achievements?|recognitions?))?$|^honors?( (and|&) awards?)?$|^recognitions?$/],
  ['volunteer', /^(volunteer(ing)?( work| experience| activities)?|community (service|involvement)|extracurricular activities|activities|affiliations|civic involvement|leadership (and|&) activities)$/],
  ['languages', /^languages?( skills)?$/],
  ['projects', /^((key|personal|selected|academic) )?projects?$/],
  ['references', /^(character |professional )?references?$/],
  ['skip', /^(personal (information|details|data|profile)|contact( information| details)?|interests?|hobbies( and interests)?|declaration|other (information|details)|additional information)$/]
];
var SPACED = { summary:['summary','professionalsummary','careersummary','profile','professionalprofile','personalprofile','objective','careerobjective','aboutme','about'],
  experience:['experience','workexperience','professionalexperience','employmenthistory','workhistory','employment','relevantexperience'],
  education:['education','educationalbackground','academicbackground','educationandtraining'],
  skills:['skills','keyskills','coreskills','technicalskills','corecompetencies','competencies','areasofexpertise','expertise','professionalskills','computerskills'],
  certifications:['certifications','certificates','licenses','licensesandcertifications','trainings','seminars','trainingsandseminars','trainingsattended','certificationsandtrainings'],
  achievements:['achievements','keyachievements','accomplishments','awards','honors','awardsandrecognition','recognitions','highlights'],
  volunteer:['volunteer','volunteerwork','volunteerexperience','volunteering','communityservice','communityinvolvement','activities','extracurricularactivities','affiliations'],
  languages:['languages','languageskills'], projects:['projects','keyprojects','personalprojects','selectedprojects'],
  references:['references','characterreferences','professionalreferences'],
  skip:['contact','contactinformation','contactdetails','personalinformation','personaldetails','personaldata','interests','hobbies','hobbiesandinterests','declaration','additionalinformation'] };
function spacedHeading(line){
  var toks = line.trim().split(/\s+/);
  if (toks.length < 4 || toks.filter(function(x){ return x.length <= 2; }).length < toks.length * 0.6) return null;
  var key = line.toLowerCase().replace(/[^a-z]/g, '');
  for (var k in SPACED) if (SPACED[k].indexOf(key) > -1) return k;
  return null;
}
function headingOf(line){
  var sp = spacedHeading(line); if (sp) return sp;
  var t = line.replace(/[:：]+\s*$/, '').trim();
  if (t.length > 42 || t.length < 4) return null;
  var key = t.toLowerCase().replace(/[^a-z& ]+/g, ' ').replace(/\s+/g, ' ').trim();
  for (var i = 0; i < HEADINGS.length; i++) if (HEADINGS[i][1].test(key)) return HEADINGS[i][0];
  return null;
}

function titleCase(s){
  return s.toLowerCase().replace(/(^|[\s'-])([a-z])/g, function(m, a, b){ return a + b.toUpperCase(); });
}
function clip(s, n){ s = String(s || '').trim(); return s.length > n ? s.slice(0, n - 1).trim() : s; }
function stripBullet(s){ return s.replace(BULLET_RE, '').trim(); }
function isBullet(s){ return BULLET_RE.test(s); }
function squash(s){ return s.replace(/\s{2,}/g, ' ').trim(); }

function pullDates(line){
  var m = line.match(RANGE_RE), dates = '';
  if (m){ dates = squash(m[0]).replace(/\s*(?:-|–|—|to|until)\s*/i, ' – '); line = line.replace(m[0], ' '); }
  return { dates: dates, rest: squash(line.replace(/[|•·,(\[]\s*[)\]]?\s*$/, '').replace(/^\s*[|•·,\-–—]+\s*/, '').replace(/\s*[|•·,\-–—(]+\s*$/, '')) };
}

var TITLE_WORDS = /\b(representative|manager|engineer|assistant|developer|specialist|officer|supervisor|agent|associate|analyst|coordinator|teacher|instructor|nurse|driver|clerk|technician|designer|accountant|administrator|director|lead|head|consultant|intern|cashier|staff|secretary|mechanic|chef|cook|barista|guard|operator|tutor|encoder|auditor|bookkeeper|writer|editor|executive|president|owner|volunteer|member|leader|captain|trainer|pharmacist|receptionist|attendant|worker|electrician|programmer|tester|support|sales|marketer|planner|inspector)\b/i;

function splitPair(line){
  var m = line.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i);
  if (m) return [m[1], m[2]];
  var parts = line.split(/\s+[|\-–—]\s+|\s{3,}|\s*\|\s*/).filter(Boolean);
  if (parts.length >= 2) return [parts[0], parts.slice(1).join(', ')];
  return [line, ''];
}

/* Splits the lines of one section into entries: header lines first, then bullet lines. */
function entryBlocks(lines){
  var blocks = [], cur = null;
  function headHasRange(c){ return c.head.some(function(h){ return RANGE_RE.test(h); }); }
  lines.forEach(function(raw, i){
    var bullet = isBullet(raw), t = stripBullet(raw);
    if (!t) return;
    var hasRange = RANGE_RE.test(t);
    var short = t.length <= 100 && !/[.!?]$/.test(t);
    var nextRange = i + 1 < lines.length && !isBullet(lines[i + 1]) && RANGE_RE.test(lines[i + 1]) && lines[i + 1].replace(RANGE_RE, '').replace(/[^A-Za-z]/g, '').length < 3 && !hasRange;
    if (cur && !bullet && short && nextRange && cur.body.length && headHasRange(cur)){ cur = { head: [], body: [] }; blocks.push(cur); }
    if (!cur || (!bullet && hasRange && headHasRange(cur) && short)){ cur = { head: [], body: [] }; blocks.push(cur); }
    if (bullet){ cur.body.push(t); return; }
    var room = cur.head.length < 2 || (cur.head.length < 3 && !headHasRange(cur));
    if (!cur.body.length && room && (short || hasRange)) cur.head.push(t);
    else cur.body.push(t);
  });
  return blocks.filter(function(b){ return b.head.length || b.body.length; });
}

function parseJobEntries(lines, keyA, keyB){
  return entryBlocks(lines).map(function(b){
    var dates = '', heads = [];
    b.head.forEach(function(h){
      var d = pullDates(h); if (d.dates && !dates) dates = d.dates; else if (d.dates) { /* keep the first range */ }
      if (d.rest) heads.push(d.rest);
    });
    if (heads.length === 1){ var p = splitPair(heads[0]); heads = p[1] ? [p[0], p[1]] : [p[0]]; }
    var a = heads[0] || '', c = heads[1] || '';
    if (heads.length >= 2 && !TITLE_WORDS.test(a) && TITLE_WORDS.test(c)){ var tmp = a; a = c; c = tmp; }
    var e = {}; e[keyA] = clip(a, 100); e[keyB] = clip(c, 100); e.dates = clip(dates, 40);
    return { e: e, body: b.body };
  });
}

function parseEducation(lines){
  var DEG = /\b(bachelor|b\.?\s?s\.?|b\.?\s?a\.?|bs|ba|master|m\.?\s?s\.?|m\.?\s?a\.?|mba|associate|diploma|doctor|ph\.?d|senior high|high school|secondary|elementary|vocational|tesda|certificate|course|undergraduate|college|bachelor's|licensure)\b/i;
  var SCH = /\b(university|college|school|institute|academy|polytechnic|univ\.?|seminary|center|centre|campus)\b/i;
  var out = [], cur = null;
  function fresh(){ cur = { degree: '', school: '', dates: '', details: [] }; out.push(cur); }
  lines.forEach(function(raw){
    var t = stripBullet(raw); if (!t) return;
    if (isBullet(raw) && cur){ cur.details.push(t); return; }
    var d = pullDates(t); t = d.rest;
    if (!cur) fresh();
    if (d.dates && !cur.dates) cur.dates = d.dates;
    else if (!d.dates && !isBullet(raw) && /^(?:19|20)\d{2}$/.test(t) && !cur.dates){ cur.dates = t; return; }
    if (!t) return;
    var yr = t.match(/^(.*?)(?:[\s,|-]+)((?:19|20)\d{2})$/);
    if (yr && !cur.dates){ cur.dates = yr[2]; t = yr[1]; }
    var pair = t.split(/\s*[|]\s*|\s+[-–—]\s+|,\s+(?=[A-Z])/).filter(Boolean);
    var parts = pair.length > 1 ? pair : [t];
    parts.forEach(function(part){
      if (SCH.test(part) && !cur.school) cur.school = part;
      else if (DEG.test(part) && !cur.degree) cur.degree = part;
      else if (SCH.test(part) && cur.school && cur.degree){ fresh(); cur.school = part; }
      else if (DEG.test(part) && cur.degree && cur.school){ fresh(); cur.degree = part; }
      else if (!cur.degree) cur.degree = part;
      else if (!cur.school) cur.school = part;
      else cur.details.push(part);
    });
  });
  return out.filter(function(e){ return e.degree || e.school; }).map(function(e){
    return { degree: clip(e.degree, 120), school: clip(e.school, 120), dates: clip(e.dates, 40), details: clip(e.details.join('\n'), 600) };
  });
}

var CERT_WORD = /certif|licen|\bnc\b|training|seminar|course|diploma|workshop|bootcamp|award|board|exam|passer/i;
function parseCerts(lines){
  var out = [];
  lines.forEach(function(raw){
    var bullet = isBullet(raw), t = stripBullet(raw); if (!t) return;
    var prev = out[out.length - 1];
    if (prev && !prev.issuer && !prev.bullet && !bullet && !/\d/.test(t) && t.split(/\s+/).length <= 5 && !CERT_WORD.test(t)){ prev.issuer = clip(t, 100); return; }
    var y = t.match(YEAR_RE), date = y ? y[0] : '';
    t = squash(t.replace(/\(?\b(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?,?\s*)?(?:19|20)\d{2}\b\)?/ig, ' ').replace(/[|,\-–—:]\s*$/, ''));
    var parts = t.split(/\s*[|]\s*|\s+[-–—]\s+|\s{3,}|,\s+(?=[A-Z])|\s+by\s+/i).filter(Boolean);
    out.push({ name: clip(parts[0] || t, 120), issuer: clip(parts.slice(1).join(', '), 100), date: clip(date, 40), bullet: bullet });
  });
  return out.map(function(e){ return { name: e.name, issuer: e.issuer, date: e.date }; }).filter(function(e){ return e.name; });
}

function listText(lines){
  var items = [];
  lines.forEach(function(raw){
    var t = stripBullet(raw).replace(/^[A-Za-z &/]{3,28}:\s*/, '');
    t.split(/\s*[,;•·|]\s*|\s{3,}/).forEach(function(x){ x = x.trim(); if (x && x.length <= 60) items.push(x); });
  });
  var seen = {}; return items.filter(function(x){ var k = x.toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; });
}

function parseHeader(lines){
  var d = { name: '', title: '', email: '', phone: '', location: '', linkedin: '', portfolio: '', website: '' };
  var rest = [];
  lines.forEach(function(line){
    var tokens = line.split(/\s*[|•·]\s*|\s{3,}/).map(function(s){ return s.trim(); }).filter(Boolean);
    var leftover = [];
    tokens.forEach(function(tk){
      var m;
      if (!d.email && (m = tk.match(EMAIL_RE))){ d.email = m[0]; tk = squash(tk.replace(m[0], '').replace(/^(?:e-?mail|email address)[:\s]*/i, '')); }
      if (!d.linkedin && (m = tk.match(LINKEDIN_RE))){ d.linkedin = m[0].replace(/^https?:\/\//i, '').replace(/\/$/, ''); tk = squash(tk.replace(m[0], '').replace(/^linkedin[:\s]*/i, '')); }
      if (!d.phone && (m = tk.match(PHONE_RE)) && m[0].replace(/\D/g, '').length >= 10){ d.phone = squash(m[0]); tk = squash(tk.replace(m[0], '').replace(/^(?:phone|mobile|contact(?: no\.?| number)?|cell(?:phone)?|tel)[:#.\s]*/i, '')); }
      if (!d.portfolio && (m = tk.match(URL_RE)) && !/linkedin/i.test(m[0])){ d.portfolio = m[0].replace(/^https?:\/\//i, '').replace(/\/$/, ''); tk = squash(tk.replace(m[0], '')); }
      tk = tk.replace(/^(?:address|location|city)[:\s]*/i, '').trim();
      if (tk && tk.length > 1 && !/^(?:e-?mail|phone|mobile|contact|linkedin|portfolio|website)[:.]?$/i.test(tk)) leftover.push(tk);
    });
    rest.push(leftover);
  });
  /* the name is the first short line of letters, the job title the next one */
  for (var i = 0; i < rest.length; i++){
    var t = (rest[i][0] || '');
    if (!d.name && rest[i].length === 1 && /^[A-Za-zÀ-ÿ.'’ -]{4,45}$/.test(t) && t.split(/\s+/).length >= 2 && t.split(/\s+/).length <= 5){
      d.name = /[a-z]/.test(t) ? t : titleCase(t); continue;
    }
    if (d.name && !d.title && rest[i].length === 1 && t.length <= 70 && !/\d/.test(t) && !/,/.test(t)){ d.title = /[a-z]/.test(t) ? t : titleCase(t); continue; }
    if (!d.location){
      var loc = rest[i].filter(function(x){ return /,|philippines|city|manila|cebu|davao|\bph\b/i.test(x) || /\d/.test(x); })[0];
      if (loc) d.location = loc;
    }
  }
  return d;
}

export function parseResume(lines){
  /* split into sections */
  lines = lines.filter(function(l){ return true; });
  var sec = { header: [] }, name = 'header';
  lines.forEach(function(line){
    if (line === ZONE){ name = 'side'; if (!sec.side) sec.side = []; return; }
    var h = headingOf(line.trim());
    if (h){ name = h; if (!sec[name]) sec[name] = []; return; }
    (sec[name] = sec[name] || []).push(line.trim());
  });
  var d = parseHeader(sec.header.slice(0, 14).concat(sec.skip || [], sec.side || []).slice(0, 30));
  /* a resume with no clear header: look for contact details anywhere near the top */
  if (!d.email){ var m = lines.slice(0, 40).join('\n').match(EMAIL_RE); if (m) d.email = m[0]; }
  if (!d.phone){ var ph = lines.slice(0, 40).join('\n').match(PHONE_RE); if (ph && ph[0].replace(/\D/g, '').length >= 10) d.phone = squash(ph[0]); }

  var data = { name: clip(d.name, 80), title: clip(d.title, 120), email: clip(d.email, 120), phone: clip(d.phone, 40), location: clip(d.location, 120),
    linkedin: clip(d.linkedin, 120), portfolio: clip(d.portfolio, 120), website: '' };
  data.summary = clip((sec.summary || []).map(stripBullet).join(' '), 1500);
  data.skills = clip(listText(sec.skills || []).join(', '), 1000);
  data.languages = clip(listText(sec.languages || []).join(', '), 400);
  data.achievements = clip((sec.achievements || []).map(stripBullet).join('\n'), 1500);

  data.experience = parseJobEntries(sec.experience || [], 'position', 'company').slice(0, 8).map(function(x){
    x.e.details = clip(x.body.join('\n'), 1200); return x.e;
  });
  data.volunteer = parseJobEntries(sec.volunteer || [], 'role', 'organization').slice(0, 5).map(function(x){
    x.e.details = clip(x.body.join('\n'), 600); return x.e;
  });
  data.projects = parseJobEntries(sec.projects || [], 'name', 'link').slice(0, 6).map(function(x){
    return { name: x.e.name, link: '', description: clip(x.body.concat(x.e.link ? [x.e.link] : []).join('\n'), 700) };
  });
  data.education = parseEducation(sec.education || []).slice(0, 6);
  data.certifications = parseCerts(sec.certifications || []).slice(0, 8);
  data.references = [];
  var ini = (data.name || '').split(/\s+/).map(function(w){ return w.charAt(0); }).join('');
  if (ini.length >= 2 && data.title.toUpperCase().indexOf(ini.toUpperCase() + ' ') === 0) data.title = data.title.slice(ini.length + 1).trim();
  if (!data.title && data.experience[0]) data.title = data.experience[0].position;

  var found = {
    name: !!data.name, contact: !!(data.email || data.phone), experience: data.experience.length, education: data.education.length,
    skills: data.skills ? data.skills.split(',').length : 0, certifications: data.certifications.length,
    achievements: data.achievements ? data.achievements.split('\n').length : 0, volunteer: data.volunteer.length
  };
  var any = found.experience + found.education + found.skills + found.certifications + (data.summary ? 1 : 0);
  return { data: data, found: found, readable: any > 0 || (data.name && data.email) };
}

/* ---------- 3. Match a job and a template style ---------- */
var CAT_WORDS = {
  cs: /customer|call cent|bpo|help ?desk|chat support|technical support|virtual assistant|client relations/,
  it: /developer|programmer|software|web|network|system|database|\bit\b|ui|ux|front.?end|back.?end|devops|cyber/,
  admin: /administrative|admin|clerk|secretary|receptionist|office|data entry|records|document control|executive assistant/,
  sales: /sales|marketing|brand|seo|social media|account manager|business development/,
  fin: /account|bookkeep|payroll|finance|financial|audit|billing|cpa/,
  health: /nurse|medical|pharmac|caregiver|healthcare|clinic|hospital|midwife|dental/,
  eng: /engineer|technician|mechanic|maintenance|inspector|safety|electronics|quality/,
  hosp: /hotel|waiter|waitress|barista|chef|cook|housekeeping|restaurant|travel|tour|front desk|bartender/,
  edu: /teacher|instructor|tutor|professor|teaching|academic|school|trainer|training|learning/,
  log: /warehouse|driver|forklift|logistics|procurement|construction|electrician|security guard|delivery|rider|welder|carpenter/
};
function words(s){ return String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(function(w){ return w.length > 2; }); }

export function guessJob(title, text){
  var t = String(title || '').toLowerCase().trim(), all = JOB_CATEGORIES;
  var i, k, best = null, bestScore = 0;
  for (i = 0; i < all.length; i++) for (k = 0; k < all[i].jobs.length; k++){
    var j = all[i].jobs[k].toLowerCase();
    var score = t === j ? 100 : (t && (t.indexOf(j) > -1 || j.indexOf(t) > -1) ? 60 : 0);
    if (!score && t){
      var jw = words(j), tw = words(t), hit = jw.filter(function(w){ return tw.indexOf(w) > -1; }).length;
      if (hit) score = hit * 10 / jw.length * Math.min(3, jw.length);
    }
    if (score > bestScore){ bestScore = score; best = { job: all[i].jobs[k], cat: all[i].id }; }
  }
  if (best && bestScore >= 15) return best;
  /* no close job title: find the field from keywords in the title, then in the text */
  var hay = [t, String(text || '').toLowerCase().slice(0, 4000)];
  for (var h = 0; h < hay.length; h++) for (var c in CAT_WORDS){
    if (hay[h] && CAT_WORDS[c].test(hay[h])){
      var cat = all.filter(function(x){ return x.id === c; })[0];
      var pick = cat.jobs[0], pw = words(t), top = 0;
      cat.jobs.forEach(function(jb){ var n = words(jb).filter(function(w){ return pw.indexOf(w) > -1; }).length; if (n > top){ top = n; pick = jb; } });
      return { job: pick, cat: c };
    }
  }
  return null;
}
