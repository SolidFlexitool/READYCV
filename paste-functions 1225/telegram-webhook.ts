import { createClient } from 'npm:@supabase/supabase-js@2';

/* ===== resume.js ===== */
/* Single source of truth for templates, prices, resume data rules and resume rendering.
   The browser (web/resume.js) and the Supabase functions (supabase/functions/_shared/resume.js)
   use the same file. After you edit it, run:  cp supabase/functions/_shared/resume.js web/resume.js
   Prices are always read from here on the server, never from the browser. */

/* ---------- Templates ----------
   style: Traditional | Creative | Contemporary | ATS      (the Style filter)
   photo: true | false                                      (the Photo filter)
   layout: col1 = 1 column, anything else = 2 columns        (the Columns filter)
   Layouts: col1, side (left sidebar), sideR (right sidebar), sideLight (light left sidebar), topSplit (header, then main + narrow column)
   Looks:  head (col1 header: center, left, photoRight, photoLeft, band, card), h (section titles: caps, rule, bar, under, plain, box),
           nm (name: base, display, caps), sk (skills: chips, inline, grid), dn (density: normal, compact, roomy),
           ac (accent), sd (sidebar colour), sx (sidebar text), tint (light fill), shape (photo: circle or square), serif. */
const STYLES = ['Traditional', 'Creative', 'Contemporary', 'ATS'];
function T(id, name, style, price, o){
  var t = {id:id, name:name, style:style, price:price, layout:'col1', head:'center', h:'caps', nm:'base', sk:'chips', dn:'normal', shape:'circle', serif:false};
  for (var k in o) t[k] = o[k];
  t.photo = !!t.photo;
  t.cols = t.layout === 'col1' ? 1 : 2;
  if (!t.desc) t.desc = describe(t);
  return t;
}
/* The one-paragraph description shown under each template. Write your own with desc:'...' in the template options. */
function colourName(h){
  var r = parseInt(h.substr(1,2),16)/255, g = parseInt(h.substr(3,2),16)/255, b = parseInt(h.substr(5,2),16)/255;
  var mx = Math.max(r,g,b), mn = Math.min(r,g,b), l = (mx+mn)/2, d = mx-mn;
  if (d < .08) return l < .2 ? 'black' : 'charcoal';
  var hue = mx === r ? ((g-b)/d + (g < b ? 6 : 0)) : mx === g ? (b-r)/d + 2 : (r-g)/d + 4; hue *= 60;
  if (d/(1-Math.abs(2*l-1)) < .25) return 'slate';
  var n = hue < 15 || hue >= 345 ? 'red' : hue < 40 ? 'orange' : hue < 65 ? 'amber' : hue < 90 ? 'lime' : hue < 165 ? 'green' : hue < 190 ? 'teal' : hue < 215 ? 'sky blue' : hue < 250 ? 'blue' : hue < 275 ? 'indigo' : hue < 300 ? 'purple' : hue < 345 ? 'pink' : 'red';
  if (hue >= 10 && hue < 40 && l < .3) n = 'brown';
  if (l < .27 && (n === 'blue' || n === 'sky blue')) return 'navy';
  return (l < .27 && n !== 'brown' ? 'dark ' : '') + n;
}
function describe(t){
  var shape = {
    center:'Centered header above a single column',
    left:'Left-aligned header above a single column',
    photoRight:'Header with your photo on the right, then a single column',
    photoLeft:'Header with your photo on the left, then a single column',
    band:'Bold coloured header band above a single column',
    card:'Soft tinted header panel above a single column'
  }[t.head];
  if (t.layout === 'side') shape = 'Dark sidebar on the left for contact details and skills';
  if (t.layout === 'sideR') shape = 'Sidebar on the right for contact details and skills';
  if (t.layout === 'sideLight') shape = 'Light tinted sidebar on the left for contact details and skills';
  if (t.layout === 'topSplit') shape = 'Header on top, then a wide main column and a narrow side column';
  var titles = {caps:'small capital section titles', rule:'ruled section titles', bar:'accent-bar section titles', under:'underlined section titles', plain:'plain bold section titles', box:'coloured label section titles'}[t.h];
  var type = (t.serif ? 'a serif typeface' : 'a clean sans-serif typeface') + (t.nm === 'display' ? ' and an elegant display name' : t.nm === 'caps' ? ' and a capitalised name' : '');
  var use = {
    ATS:'Built for online applications: no photo, plain text and standard headings that job portals read correctly.',
    Traditional:'A classic, formal look for banking, government, law, teaching and office jobs.',
    Contemporary:'A modern, balanced look that suits most office, tech and corporate roles.',
    Creative:'A bold look for design, marketing, media, sales and customer-facing roles.'
  }[t.style];
  var extra = t.dn === 'compact' ? ' Compact spacing fits more on a page.' : t.dn === 'roomy' ? ' Roomy spacing keeps it easy to read.' : '';
  return 'Colour: ' + colourName(t.ac) + '. ' + shape + ', with ' + titles + ' in ' + type + '. ' + use + (t.style !== 'ATS' ? (t.photo ? ' Has a photo.' : ' No photo.') : '') + extra;
}
const TEMPLATES = [
  /* ATS: one column, no photo, plain headings and plain text, the layout recruiters' software reads best */
  T('plain',   'Plain',   'ATS', 49, {head:'left',   h:'rule',  sk:'inline', ac:'#111111'}),
  T('margin',  'Margin',  'ATS', 49, {head:'left',   h:'rule',  sk:'inline', ac:'#1f3a8a', serif:true}),
  T('clarity', 'Clarity', 'ATS', 49, {head:'center', h:'plain', sk:'inline', ac:'#111111'}),
  T('standard','Standard','ATS', 49, {head:'left',   h:'caps',  sk:'inline', ac:'#222222', serif:true}),
  T('linear',  'Linear',  'ATS', 49, {head:'left',   h:'under', sk:'inline', ac:'#0f3d6b'}),
  T('ground',  'Ground',  'ATS', 49, {head:'center', h:'rule',  sk:'inline', ac:'#333333', serif:true}),
  T('direct',  'Direct',  'ATS', 49, {head:'left',   h:'plain', sk:'inline', ac:'#000000', dn:'compact'}),
  T('tidy',    'Tidy',    'ATS', 49, {head:'center', h:'caps',  sk:'inline', ac:'#1d4d3a', dn:'roomy'}),
  T('index',   'Index',   'ATS', 49, {head:'left',   h:'rule',  sk:'inline', ac:'#4a2c7a', dn:'roomy'}),
  T('outline', 'Outline', 'ATS', 49, {head:'left',   h:'bar',   sk:'inline', ac:'#1f2937', serif:true}),

  /* Traditional */
  T('ledger',   'Ledger',   'Traditional', 49, {head:'center', h:'rule',  sk:'inline', ac:'#222222', serif:true}),
  T('charter',  'Charter',  'Traditional', 49, {head:'center', h:'rule',  sk:'inline', ac:'#6b1f2a', serif:true, photo:true}),
  T('hallmark', 'Hallmark', 'Traditional', 49, {head:'center', h:'under', sk:'inline', ac:'#1e3a5f', serif:true, photo:true, nm:'display'}),
  T('quill',    'Quill',    'Traditional', 49, {head:'left',   h:'caps',  sk:'inline', ac:'#4a3b2a', serif:true, nm:'display'}),
  T('parchment','Parchment','Traditional', 49, {head:'card',   h:'rule',  sk:'inline', ac:'#7a4b1e', serif:true, nm:'display', photo:true, tint:'#f6efe2'}),
  T('regent',   'Regent',   'Traditional', 49, {layout:'sideLight', h:'rule',  ac:'#1e3a5f', serif:true, nm:'display', photo:true, tint:'#eceff5'}),
  T('chancery', 'Chancery', 'Traditional', 49, {layout:'topSplit',  h:'rule',  ac:'#5b2333', serif:true, nm:'display'}),
  T('heritage', 'Heritage', 'Traditional', 49, {layout:'sideR',     h:'rule',  ac:'#3b2f2f', sd:'#3b2f2f', serif:true, photo:true}),
  T('statesman','Statesman','Traditional', 49, {layout:'topSplit',  h:'caps',  ac:'#1f3a2e', serif:true, nm:'caps', photo:true}),
  T('almanac',  'Almanac',  'Traditional', 49, {layout:'sideLight', h:'under', ac:'#7a4b1e', serif:true, tint:'#f3ecdd'}),

  /* Contemporary */
  T('harbor',   'Harbor',   'Contemporary', 69, {layout:'side',      h:'caps',  ac:'#1e3a8a', sd:'#14213f', photo:true}),
  T('meridian', 'Meridian', 'Contemporary', 69, {head:'photoRight', h:'caps',  ac:'#2446e8', photo:true, shape:'square'}),
  T('northwind','Northwind','Contemporary', 69, {head:'left',       h:'bar',   ac:'#0e7490'}),
  T('sage',     'Sage',     'Contemporary', 69, {layout:'sideLight', h:'caps',  ac:'#3f6b52', tint:'#e8f0ea', photo:true}),
  T('slate',    'Slate',    'Contemporary', 69, {layout:'side',      h:'bar',   ac:'#334155', sd:'#334155'}),
  T('lumen',    'Lumen',    'Contemporary', 69, {layout:'topSplit',  h:'caps',  ac:'#2563eb', photo:true, shape:'square'}),
  T('fjord',    'Fjord',    'Contemporary', 69, {layout:'sideR',     h:'caps',  ac:'#0b3954', sd:'#0b3954', photo:true}),
  T('terrace',  'Terrace',  'Contemporary', 69, {head:'card',       h:'under', ac:'#b45309', tint:'#fdf0e1'}),
  T('cobalt',   'Cobalt',   'Contemporary', 69, {layout:'topSplit',  h:'box',   ac:'#1d4ed8'}),
  T('vesper',   'Vesper',   'Contemporary', 69, {layout:'sideLight', h:'bar',   ac:'#6d28d9', tint:'#efe9f7'}),

  /* Creative */
  T('poster',   'Poster',   'Creative', 89, {head:'band',     h:'caps',  ac:'#d6401f', photo:true}),
  T('spruce',   'Spruce',   'Creative', 89, {layout:'side',      h:'caps',  ac:'#0f766e', sd:'#0f766e', photo:true}),
  T('marigold', 'Marigold', 'Creative', 89, {layout:'side',      h:'bar',   ac:'#b45309', sd:'#f5b83d', sx:'#2a1e00', photo:true, shape:'square'}),
  T('canvas',   'Canvas',   'Creative', 89, {head:'band',     h:'box',   ac:'#7c3aed', nm:'display'}),
  T('prism',    'Prism',    'Creative', 89, {layout:'sideR',     h:'box',   ac:'#7c3aed', sd:'#7c3aed', photo:true}),
  T('mosaic',   'Mosaic',   'Creative', 89, {layout:'topSplit',  h:'box',   ac:'#db2777', photo:true, shape:'square'}),
  T('flare',    'Flare',    'Creative', 89, {layout:'side',      h:'bar',   ac:'#dc2626', sd:'#dc2626', nm:'caps', photo:true}),
  T('orchid',   'Orchid',   'Creative', 89, {layout:'sideLight', h:'under', ac:'#be185d', tint:'#fbe8f3', nm:'display', photo:true, shape:'square'}),
  T('tangerine','Tangerine','Creative', 89, {layout:'topSplit',  h:'bar',   ac:'#ea580c', nm:'caps', photo:true}),
  T('riso',     'Riso',     'Creative', 89, {layout:'sideR',     h:'box',   ac:'#be185d', sd:'#f472b6', sx:'#3b0a24', photo:true}),
  /* ---- more ATS ---- */
  T('basic',   'Basic',   'ATS', 49, {head:'left',   h:'plain', sk:'inline', ac:'#1e40af'}),
  T('format',  'Format',  'ATS', 49, {head:'center', h:'rule',  sk:'inline', ac:'#111827', dn:'compact'}),
  T('prime',   'Prime',   'ATS', 49, {head:'left',   h:'under', sk:'inline', ac:'#065f46', serif:true}),
  T('simple',  'Simple',  'ATS', 49, {head:'center', h:'plain', sk:'inline', ac:'#222222', serif:true, dn:'roomy'}),
  T('crisp',   'Crisp',   'ATS', 49, {head:'left',   h:'caps',  sk:'inline', ac:'#7c2d12'}),
  T('neutral', 'Neutral', 'ATS', 49, {head:'left',   h:'bar',   sk:'inline', ac:'#475569', dn:'compact'}),
  T('formal',  'Formal',  'ATS', 49, {head:'center', h:'caps',  sk:'inline', ac:'#1f2937', serif:true}),
  T('compact', 'Compact', 'ATS', 49, {head:'left',   h:'rule',  sk:'inline', ac:'#0f172a', dn:'compact', serif:true}),
  T('legacy',  'Legacy',  'ATS', 49, {head:'left',   h:'under', sk:'inline', ac:'#4c1d95', dn:'roomy', serif:true}),
  T('focus',   'Focus',   'ATS', 49, {head:'center', h:'bar',   sk:'inline', ac:'#9f1239'}),

  /* ---- more Traditional ---- */
  T('dossier',   'Dossier',   'Traditional', 49, {head:'center',    h:'rule',  sk:'inline', ac:'#2f3e46', serif:true, photo:true}),
  T('gazette',   'Gazette',   'Traditional', 49, {head:'left',      h:'caps',  sk:'inline', ac:'#1a1a1a', serif:true, nm:'display'}),
  T('oxford',    'Oxford',    'Traditional', 49, {head:'photoLeft', h:'under', sk:'inline', ac:'#14365d', serif:true, photo:true, nm:'display'}),
  T('sterling',  'Sterling',  'Traditional', 49, {head:'center',    h:'caps',  sk:'inline', ac:'#4b5563', serif:true, nm:'caps'}),
  T('foundry',   'Foundry',   'Traditional', 49, {head:'card',      h:'rule',  sk:'inline', ac:'#334e68', serif:true, tint:'#eef1f6', photo:true}),
  T('sovereign', 'Sovereign', 'Traditional', 49, {layout:'sideLight', h:'caps',  ac:'#6b1f2a', serif:true, tint:'#f5e9ea', photo:true, nm:'display'}),
  T('cambridge', 'Cambridge', 'Traditional', 49, {layout:'topSplit',  h:'under', ac:'#1d3b2f', serif:true, photo:true, nm:'display'}),
  T('monarch',   'Monarch',   'Traditional', 49, {layout:'side',      h:'rule',  ac:'#5b2333', sd:'#5b2333', serif:true, photo:true}),
  T('archive',   'Archive',   'Traditional', 49, {layout:'sideR',     h:'rule',  ac:'#4a3b2a', sd:'#4a3b2a', serif:true}),
  T('vintage',   'Vintage',   'Traditional', 49, {layout:'topSplit',  h:'caps',  ac:'#7a4b1e', serif:true, nm:'display'}),

  /* ---- more Contemporary ---- */
  T('aurora',   'Aurora',   'Contemporary', 69, {head:'photoLeft', h:'bar',   ac:'#0f766e', photo:true, shape:'square'}),
  T('pulse',    'Pulse',    'Contemporary', 69, {head:'left',      h:'box',   ac:'#2563eb'}),
  T('summit',   'Summit',   'Contemporary', 69, {head:'card',      h:'under', ac:'#1e3a8a', tint:'#e8eefc'}),
  T('ember',    'Ember',    'Contemporary', 69, {layout:'side',      h:'caps',  ac:'#7c2d12', sd:'#7c2d12', photo:true}),
  T('tide',     'Tide',     'Contemporary', 69, {layout:'sideR',     h:'bar',   ac:'#155e75', sd:'#155e75', photo:true, shape:'square'}),
  T('glacier',  'Glacier',  'Contemporary', 69, {layout:'sideLight', h:'under', ac:'#0369a1', tint:'#e6f2fa', photo:true}),
  T('granite',  'Granite',  'Contemporary', 69, {layout:'side',      h:'rule',  ac:'#1f2937', sd:'#1f2937'}),
  T('orbit',    'Orbit',    'Contemporary', 69, {layout:'topSplit',  h:'bar',   ac:'#4f46e5', photo:true}),
  T('mint',     'Mint',     'Contemporary', 69, {layout:'sideLight', h:'caps',  ac:'#047857', tint:'#e3f5ee'}),
  T('copper',   'Copper',   'Contemporary', 69, {layout:'topSplit',  h:'under', ac:'#9a3412'}),

  /* ---- more Creative ---- */
  T('neon',      'Neon',      'Creative', 89, {head:'band', h:'box', ac:'#be185d', photo:true, nm:'caps'}),
  T('blush',     'Blush',     'Creative', 89, {head:'card', h:'box', ac:'#be185d', tint:'#fde8f1', nm:'display'}),
  T('jungle',    'Jungle',    'Creative', 89, {layout:'side',      h:'bar',   ac:'#166534', sd:'#166534', photo:true}),
  T('sunset',    'Sunset',    'Creative', 89, {layout:'sideR',     h:'box',   ac:'#c2410c', sd:'#c2410c', photo:true, shape:'square'}),
  T('berry',     'Berry',     'Creative', 89, {layout:'sideLight', h:'bar',   ac:'#9d174d', tint:'#fbe4ee', photo:true, nm:'display'}),
  T('pixel',     'Pixel',     'Creative', 89, {layout:'topSplit',  h:'box',   ac:'#4338ca', photo:true, shape:'square'}),
  T('coral',     'Coral',     'Creative', 89, {layout:'side',      h:'under', ac:'#be123c', sd:'#e11d48', photo:true, nm:'caps'}),
  T('lavender',  'Lavender',  'Creative', 89, {layout:'sideLight', h:'box',   ac:'#6d28d9', tint:'#f1e9ff', photo:true}),
  T('ocean',     'Ocean',     'Creative', 89, {layout:'sideR',     h:'under', ac:'#0369a1', sd:'#0369a1', photo:true, nm:'display'}),
  T('zest',      'Zest',      'Creative', 89, {layout:'topSplit',  h:'bar',   ac:'#65a30d', photo:true, nm:'caps'}),

  /* ---- 80 more: 20 in each style ---- */
  T('clean', 'Clean', 'ATS', 49, {head:'center', h:'rule', sk:'inline', ac:'#0b5394', dn:'normal'}),
  T('neat', 'Neat', 'ATS', 49, {head:'left', h:'under', sk:'inline', ac:'#44403c', serif:true, dn:'normal'}),
  T('trim', 'Trim', 'ATS', 49, {head:'left', h:'plain', sk:'inline', ac:'#7b1e3a', dn:'compact'}),
  T('level', 'Level', 'ATS', 49, {head:'center', h:'caps', sk:'inline', ac:'#2d3748', serif:true, dn:'compact'}),
  T('sharp', 'Sharp', 'ATS', 49, {head:'left', h:'bar', sk:'inline', ac:'#5a3e2b', dn:'roomy'}),
  T('steady', 'Steady', 'ATS', 49, {head:'left', h:'rule', sk:'inline', ac:'#0f766e', serif:true, dn:'roomy'}),
  T('solid', 'Solid', 'ATS', 49, {head:'center', h:'under', sk:'inline', ac:'#1d4ed8', dn:'normal'}),
  T('brief', 'Brief', 'ATS', 49, {head:'left', h:'plain', sk:'inline', ac:'#3f3f46', serif:true, dn:'normal'}),
  T('anchor', 'Anchor', 'ATS', 49, {head:'left', h:'caps', sk:'inline', ac:'#831843', dn:'compact'}),
  T('frame', 'Frame', 'ATS', 49, {head:'center', h:'bar', sk:'inline', ac:'#14532d', serif:true, dn:'compact'}),
  T('core', 'Core', 'ATS', 49, {head:'left', h:'rule', sk:'inline', ac:'#1e3a5f', dn:'roomy'}),
  T('point', 'Point', 'ATS', 49, {head:'left', h:'under', sk:'inline', ac:'#4a044e', serif:true, dn:'roomy'}),
  T('bare', 'Bare', 'ATS', 49, {head:'center', h:'plain', sk:'inline', ac:'#92400e', dn:'normal'}),
  T('orderly', 'Orderly', 'ATS', 49, {head:'left', h:'caps', sk:'inline', ac:'#134e4a', serif:true, dn:'normal'}),
  T('staple', 'Staple', 'ATS', 49, {head:'left', h:'bar', sk:'inline', ac:'#312e81', dn:'compact'}),
  T('fixed', 'Fixed', 'ATS', 49, {head:'center', h:'rule', sk:'inline', ac:'#7f1d1d', serif:true, dn:'compact'}),
  T('strait', 'Strait', 'ATS', 49, {head:'left', h:'under', sk:'inline', ac:'#0c4a6e', dn:'roomy'}),
  T('pillar', 'Pillar', 'ATS', 49, {head:'left', h:'plain', sk:'inline', ac:'#3a3a3a', serif:true, dn:'roomy'}),
  T('keystone', 'Keystone', 'ATS', 49, {head:'center', h:'caps', sk:'inline', ac:'#365314', dn:'normal'}),
  T('baseline', 'Baseline', 'ATS', 49, {head:'left', h:'bar', sk:'inline', ac:'#581c87', serif:true, dn:'normal'}),
  T('albany', 'Albany', 'Traditional', 49, {head:'center', h:'rule', sk:'inline', ac:'#1b3a57', serif:true, photo:true}),
  T('bristol', 'Bristol', 'Traditional', 49, {head:'left', h:'caps', sk:'inline', ac:'#5b2333', serif:true}),
  T('chester', 'Chester', 'Traditional', 49, {head:'card', h:'under', sk:'inline', ac:'#3d5a40', tint:'#eff2f0', serif:true, photo:true}),
  T('durham', 'Durham', 'Traditional', 49, {head:'photoRight', h:'rule', sk:'inline', ac:'#4a3b2a', serif:true, nm:'display', photo:true}),
  T('exeter', 'Exeter', 'Traditional', 49, {head:'photoLeft', h:'caps', sk:'inline', ac:'#1f2d4d', serif:true, photo:true}),
  T('windsor', 'Windsor', 'Traditional', 49, {head:'center', h:'under', sk:'inline', ac:'#6b1f2a', serif:true, nm:'caps'}),
  T('kingston', 'Kingston', 'Traditional', 49, {head:'left', h:'rule', sk:'inline', ac:'#2f3e46', serif:true, nm:'display', photo:true}),
  T('lancaster', 'Lancaster', 'Traditional', 49, {layout:'sideLight', h:'rule', ac:'#1e3a5f', tint:'#edeff2', serif:true, photo:true}),
  T('manor', 'Manor', 'Traditional', 49, {layout:'topSplit', h:'caps', ac:'#6b1f2a', serif:true, nm:'caps', photo:true}),
  T('newport', 'Newport', 'Traditional', 49, {layout:'side', h:'under', ac:'#1f3a5f', sd:'#1f3a5f', serif:true, photo:true}),
  T('preston', 'Preston', 'Traditional', 49, {layout:'sideR', h:'caps', ac:'#3b2f2f', sd:'#3b2f2f', serif:true, photo:true}),
  T('regency', 'Regency', 'Traditional', 49, {layout:'sideLight', h:'caps', ac:'#7a4b1e', tint:'#f4f1ed', serif:true, nm:'display'}),
  T('trinity', 'Trinity', 'Traditional', 49, {layout:'topSplit', h:'rule', ac:'#1d3b2f', serif:true, photo:true}),
  T('whitman', 'Whitman', 'Traditional', 49, {layout:'side', h:'rule', ac:'#4b5563', sd:'#4b5563', serif:true}),
  T('york', 'York', 'Traditional', 49, {layout:'sideR', h:'caps', ac:'#5b2333', sd:'#5b2333', serif:true, photo:true}),
  T('ashford', 'Ashford', 'Traditional', 49, {layout:'sideLight', h:'under', ac:'#2f3e46', tint:'#eef0f0', serif:true, photo:true}),
  T('bedford', 'Bedford', 'Traditional', 49, {layout:'topSplit', h:'under', ac:'#4a3b2a', serif:true}),
  T('carlton', 'Carlton', 'Traditional', 49, {layout:'side', h:'caps', ac:'#1e3a8a', sd:'#1e3a8a', serif:true, photo:true}),
  T('dorset', 'Dorset', 'Traditional', 49, {layout:'sideR', h:'under', ac:'#14532d', sd:'#14532d', serif:true}),
  T('elmwood', 'Elmwood', 'Traditional', 49, {layout:'topSplit', h:'rule', ac:'#3d2c3f', serif:true}),
  T('axis', 'Axis', 'Contemporary', 69, {head:'left', h:'bar', sk:'inline', ac:'#115e59'}),
  T('beacon', 'Beacon', 'Contemporary', 69, {head:'photoRight', h:'caps', sk:'inline', ac:'#0284c7', photo:true, shape:'square'}),
  T('bridge', 'Bridge', 'Contemporary', 69, {head:'card', h:'under', sk:'inline', ac:'#0369a1', tint:'#ebf3f7'}),
  T('canyon', 'Canyon', 'Contemporary', 69, {head:'photoLeft', h:'bar', sk:'inline', ac:'#b45309', photo:true}),
  T('delta', 'Delta', 'Contemporary', 69, {head:'center', h:'box', sk:'inline', ac:'#0f766e', photo:true}),
  T('echo', 'Echo', 'Contemporary', 69, {head:'left', h:'box', sk:'inline', ac:'#1d4ed8', photo:true}),
  T('flux', 'Flux', 'Contemporary', 69, {head:'card', h:'caps', sk:'inline', ac:'#7c3aed', tint:'#f5effe', photo:true}),
  T('gravity', 'Gravity', 'Contemporary', 69, {layout:'side', h:'caps', ac:'#172554', sd:'#172554', photo:true}),
  T('horizon', 'Horizon', 'Contemporary', 69, {layout:'topSplit', h:'bar', ac:'#0369a1', photo:true, shape:'square'}),
  T('ion', 'Ion', 'Contemporary', 69, {layout:'sideR', h:'bar', ac:'#0f766e', sd:'#0a534d', photo:true}),
  T('jade', 'Jade', 'Contemporary', 69, {layout:'sideLight', h:'caps', ac:'#047857', tint:'#ebf4f2', photo:true}),
  T('kite', 'Kite', 'Contemporary', 69, {layout:'topSplit', h:'box', ac:'#2563eb', photo:true}),
  T('lagoon', 'Lagoon', 'Contemporary', 69, {layout:'side', h:'under', ac:'#155e75', sd:'#155e75', photo:true, shape:'square'}),
  T('nimbus', 'Nimbus', 'Contemporary', 69, {layout:'sideLight', h:'bar', ac:'#475569', tint:'#f0f1f3'}),
  T('opal', 'Opal', 'Contemporary', 69, {layout:'sideR', h:'caps', ac:'#6d28d9', sd:'#6d28d9', photo:true}),
  T('pioneer', 'Pioneer', 'Contemporary', 69, {layout:'topSplit', h:'under', ac:'#0b3954'}),
  T('quartz', 'Quartz', 'Contemporary', 69, {layout:'side', h:'rule', ac:'#334155', sd:'#334155'}),
  T('ridge', 'Ridge', 'Contemporary', 69, {layout:'sideLight', h:'under', ac:'#9a3412', tint:'#f7efec'}),
  T('spark', 'Spark', 'Contemporary', 69, {layout:'topSplit', h:'caps', ac:'#ea580c', photo:true}),
  T('vertex', 'Vertex', 'Contemporary', 69, {layout:'sideR', h:'rule', ac:'#1e40af', sd:'#1e40af'}),
  T('bloom', 'Bloom', 'Creative', 89, {head:'band', h:'caps', sk:'inline', ac:'#db2777', photo:true}),
  T('carnival', 'Carnival', 'Creative', 89, {head:'card', h:'box', sk:'inline', ac:'#7c3aed', tint:'#f5effe', nm:'display', photo:true}),
  T('dazzle', 'Dazzle', 'Creative', 89, {head:'band', h:'bar', sk:'inline', ac:'#ea580c', photo:true}),
  T('fiesta', 'Fiesta', 'Creative', 89, {head:'band', h:'box', sk:'inline', ac:'#0891b2', photo:true}),
  T('glow', 'Glow', 'Creative', 89, {head:'card', h:'under', sk:'inline', ac:'#be185d', tint:'#faedf2', nm:'display'}),
  T('haze', 'Haze', 'Creative', 89, {head:'left', h:'box', sk:'inline', ac:'#4338ca'}),
  T('jelly', 'Jelly', 'Creative', 89, {layout:'side', h:'bar', ac:'#7c3aed', sd:'#5729a6', photo:true}),
  T('kaleido', 'Kaleido', 'Creative', 89, {layout:'topSplit', h:'box', ac:'#c026d3', photo:true, shape:'square'}),
  T('lollipop', 'Lollipop', 'Creative', 89, {layout:'sideR', h:'box', ac:'#be123c', sd:'#850d2a', photo:true}),
  T('mango', 'Mango', 'Creative', 89, {layout:'sideLight', h:'bar', ac:'#ea580c', tint:'#fdf2ec', nm:'display', photo:true}),
  T('nectar', 'Nectar', 'Creative', 89, {layout:'side', h:'under', ac:'#0f766e', sd:'#0a534d', nm:'caps', photo:true}),
  T('origami', 'Origami', 'Creative', 89, {layout:'topSplit', h:'bar', ac:'#0369a1', photo:true}),
  T('pop', 'Pop', 'Creative', 89, {layout:'sideR', h:'bar', ac:'#4d7c0f', sd:'#36570a', photo:true}),
  T('quirk', 'Quirk', 'Creative', 89, {layout:'sideLight', h:'box', ac:'#0891b2', tint:'#ebf6f9', photo:true}),
  T('rumba', 'Rumba', 'Creative', 89, {layout:'side', h:'box', ac:'#c2410c', sd:'#882e08', photo:true, shape:'square'}),
  T('splash', 'Splash', 'Creative', 89, {layout:'topSplit', h:'under', ac:'#7e22ce', nm:'caps', photo:true}),
  T('tropic', 'Tropic', 'Creative', 89, {layout:'sideR', h:'under', ac:'#047857', sd:'#03543d'}),
  T('ultra', 'Ultra', 'Creative', 89, {layout:'side', h:'caps', ac:'#1d4ed8', sd:'#143797'}),
  T('vibe', 'Vibe', 'Creative', 89, {layout:'sideLight', h:'under', ac:'#be185d', tint:'#faedf2'}),
  T('wave', 'Wave', 'Creative', 89, {layout:'topSplit', h:'box', ac:'#0e7490'})
];

/* ---------- What a resume contains, and how much of it is allowed ---------- */
const TEXT_FIELDS = {
  name:80, title:120, email:120, phone:40, location:120,
  linkedin:120, portfolio:120, website:120,
  summary:1500, achievements:1500, skills:1000, languages:400,
  pack:6,      /* what is being bought: '' resume only, 'bundle' resume + cover letter, 'letter' cover letter only */
  lcompany:100, lposition:120, lmanager:80, ltext:2000,   /* cover letter; empty ltext means written from the resume details */
  color:7   /* optional colour the customer picked, like #1e3a8a; empty means the template's own colours */
};
const COLOR_RE = /^#[0-9a-f]{6}$/i;
const COLORS = ['#1e3a8a','#2563eb','#0e7490','#0f766e','#15803d','#b45309','#c2410c','#be123c','#7c3aed','#334155','#111111'];
/* Sections made of repeatable entries. Empty entries are dropped. */
const LIST_SECTIONS = {
  experience:     { max:8, fields:{ position:100, company:100, dates:40, details:1200 } },
  education:      { max:6, fields:{ degree:120, school:120, dates:40, details:600 } },
  volunteer:      { max:5, fields:{ role:100, organization:100, dates:40, details:600 } },
  projects:       { max:6, fields:{ name:100, link:120, description:700 } },
  certifications: { max:8, fields:{ name:120, issuer:100, date:40 } },
  references:     { max:4, fields:{ name:80, position:100, contact:120 } }
};
const PHOTO_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const PHOTO_MAX = 300000;

function emptyEntry(name){
  var o = {}; for (var f in LIST_SECTIONS[name].fields) o[f] = ''; return o;
}
function blankResume(){
  var d = {};
  for (var k in TEXT_FIELDS) d[k] = '';
  for (var n in LIST_SECTIONS) d[n] = [];
  d.experience = [emptyEntry('experience')];
  d.education = [emptyEntry('education')];
  d.photo = '';
  return d;
}

const SAMPLE = {
  name:'Maria Santos', title:'Customer Service Representative',
  email:'maria.santos@email.com', phone:'+63 917 000 0000', location:'Quezon City, Metro Manila',
  linkedin:'linkedin.com/in/mariasantos', portfolio:'', website:'',
  achievements:'',
  summary:'Friendly and reliable support agent with 4 years of experience in call center and retail. Calm under pressure, quick to learn new tools, and focused on solving the problem on the first contact.',
  experience:[
    {position:'Customer Service Representative', company:'Northgate BPO', dates:'2022 – Present',
     details:'Resolved about 60 inbound calls per shift with a 94% satisfaction score\nTrained 8 new hires on the ticketing system'},
    {position:'Sales Associate', company:'Fairview Retail', dates:'2020 – 2022',
     details:'Handled cash and card payments for 150+ customers a day\nMet the monthly sales target 14 months in a row'}
  ],
  education:[
    {degree:'BS Business Administration', school:'Polytechnic University of the Philippines', dates:'2016 – 2020', details:'Dean’s Lister, 4 semesters'}
  ],
  skills:'Customer support, Zendesk, Data entry, MS Excel, Typing 65 WPM, Time management',
  languages:'Filipino (native), English (fluent)',
  projects:[],
  volunteer:[],
  certifications:[{name:'Contact Center Services NC II', issuer:'TESDA', date:'2021'}],
  references:[],
  pack:'', lcompany:'', lposition:'', lmanager:'', ltext:'',
  color:'',
  photo:''
};

/* Checks resume data sent by the browser. Used by the server before anything is saved. */
function sanitizeResume(input){
  if (!input || typeof input !== 'object') return {ok:false, error:'Resume data is missing.'};
  var out = {}, k, v;
  for (k in TEXT_FIELDS){
    v = input[k]; if (v == null) v = '';
    if (typeof v !== 'string') return {ok:false, error:'Invalid value for ' + k + '.'};
    if (v.length > TEXT_FIELDS[k]) return {ok:false, error:'The ' + k + ' field is too long.'};
    out[k] = v;
  }
  for (var name in LIST_SECTIONS){
    var spec = LIST_SECTIONS[name], arr = input[name];
    if (arr == null) arr = [];
    if (!Array.isArray(arr) || arr.length > spec.max) return {ok:false, error:'Too many entries in ' + name + '.'};
    out[name] = [];
    for (var i = 0; i < arr.length; i++){
      var e = arr[i];
      if (!e || typeof e !== 'object') return {ok:false, error:'Invalid entry in ' + name + '.'};
      var item = {}, any = false;
      for (var f in spec.fields){
        var fv = e[f]; if (fv == null) fv = '';
        if (typeof fv !== 'string') return {ok:false, error:'Invalid value in ' + name + '.'};
        if (fv.length > spec.fields[f]) return {ok:false, error:'A ' + f + ' in ' + name + ' is too long.'};
        item[f] = fv; if (fv.trim()) any = true;
      }
      if (any) out[name].push(item);
    }
  }
  if (out.color !== '' && !COLOR_RE.test(out.color)) return {ok:false, error:'Invalid colour.'};
  if (PACKS.indexOf(out.pack) < 0) return {ok:false, error:'Invalid package.'};
  var photo = input.photo == null ? '' : input.photo;
  if (typeof photo !== 'string') return {ok:false, error:'Invalid photo.'};
  if (photo !== '' && (photo.length > PHOTO_MAX || !PHOTO_RE.test(photo))) return {ok:false, error:'The photo must be a JPEG under about 200 KB.'};
  out.photo = photo;
  return {ok:true, data:out};
}

/* ---------- Prices for the cover letter ----------
   LETTER_PRICE is the letter on its own; BUNDLE_LETTER is what it adds to a resume (the bundle discount is the difference). */
const LETTER_PRICE = 29;
const BUNDLE_LETTER = 19;
const PACKS = ['', 'bundle', 'letter'];
const PACK_NAMES = {'':'Resume', bundle:'Resume + cover letter', letter:'Cover letter'};
function priceOf(t, d){
  var p = d && d.pack;
  return p === 'letter' ? LETTER_PRICE : p === 'bundle' ? t.price + BUNDLE_LETTER : t.price;
}

/* The photo frame follows the template: a circle, or a rounded square. */
function photoShape(t){ return t.shape === 'square' ? 'square' : 'circle'; }

/* ---------- Customer colour ----------
   The customer can swap a template's colour. Colours too light for white text are darkened so the resume stays readable. */
function rgb(h){ return [1,3,5].map(function(i){ return parseInt(h.substr(i,2),16); }); }
function hex(a){ return '#'+a.map(function(v){ return ('0'+Math.round(v).toString(16)).slice(-2); }).join(''); }
function lum(a){ var l = a.map(function(v){ v /= 255; return v <= .03928 ? v/12.92 : Math.pow((v+.055)/1.055, 2.4); }); return .2126*l[0]+.7152*l[1]+.0722*l[2]; }
function readable(h){ var a = rgb(h), n = 0; while (lum(a) > .3 && n++ < 40) a = a.map(function(v){ return v*.92; }); return hex(a); }
function lighten(h, k){ return hex(rgb(h).map(function(v){ return v + (255-v)*k; })); }
function themed(t, d){
  var c = d && typeof d.color === 'string' && COLOR_RE.test(d.color) ? readable(d.color) : '';
  if (!c) return t;
  var o = {}; for (var k in t) o[k] = t[k];
  o.ac = c;
  if (t.layout === 'side' || t.layout === 'sideR'){ o.sd = c; delete o.sx; }
  if (t.layout === 'sideLight' || t.head === 'card') o.tint = lighten(c, .9);
  return o;
}

/* ---------- Rendering ---------- */
function esc(s){
  return String(s==null?'':s).replace(/[&<>"']/g, function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
  });
}
function list(text){ return String(text||'').split(/[,\n]/).map(function(s){ return s.trim(); }).filter(Boolean); }
function lines(text){ return String(text||'').split('\n').map(function(s){ return s.trim().replace(/^[-•*]\s*/,''); }).filter(Boolean); }
function initials(n){ return String(n||'').split(/\s+/).filter(Boolean).slice(0,2).map(function(w){ return w[0].toUpperCase(); }).join('') || '?'; }

function bullets(text){ var l = lines(text); return l.length ? '<ul>'+l.map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('')+'</ul>' : ''; }
function link(v){
  v = String(v||'').trim(); if (!v) return '';
  if (/\s/.test(v)) return esc(v);
  var shown = v.replace(/^https?:\/\//i,'').replace(/\/$/,'');
  var href = /^https?:\/\//i.test(v) ? v : 'https://' + v;
  return '<a href="'+esc(href)+'">'+esc(shown)+'</a>';
}
function entries(d, name){
  var keys = Object.keys(LIST_SECTIONS[name].fields);
  return (Array.isArray(d[name]) ? d[name] : []).filter(function(e){
    return e && keys.some(function(k){ return String(e[k]||'').trim(); });
  });
}
function head2(a, b, cls){ return '<div class="eh"><b>'+esc(a)+'</b>'+(b ? '<span'+(cls?' class="'+cls+'"':'')+'>'+(cls ? b : esc(b))+'</span>' : '')+'</div>'; }
var BLOCK = {
  experience: function(e){ return '<div class="e">'+head2(e.position, e.dates)+(e.company ? '<div class="org">'+esc(e.company)+'</div>' : '')+bullets(e.details)+'</div>'; },
  education: function(e){ return '<div class="e">'+head2(e.degree, e.dates)+(e.school ? '<div class="org">'+esc(e.school)+'</div>' : '')+bullets(e.details)+'</div>'; },
  projects: function(e){
    return '<div class="e">'+head2(e.name, link(e.link), 'lk')+lines(e.description).map(function(x){ return '<p>'+esc(x)+'</p>'; }).join('')+'</div>';
  },
  volunteer: function(e){ return '<div class="e">'+head2(e.role, e.dates)+(e.organization ? '<div class="org">'+esc(e.organization)+'</div>' : '')+bullets(e.details)+'</div>'; },
  certifications: function(e){ return '<div class="e">'+head2(e.name, e.date)+(e.issuer ? '<div class="org">'+esc(e.issuer)+'</div>' : '')+'</div>'; },
  references: function(e){
    return '<div class="e"><b>'+esc(e.name)+'</b>'+(e.position ? '<div class="org">'+esc(e.position)+'</div>' : '')+(e.contact ? '<div class="org">'+esc(e.contact)+'</div>' : '')+'</div>';
  }
};
/* Section titles. ATS templates use the exact words recruiter software looks for. */
var TITLES = {achievements:'Key Achievements', volunteer:'Volunteer Experience', summary:'Profile', experience:'Experience', education:'Education', projects:'Projects', certifications:'Certifications', references:'References', skills:'Skills', languages:'Languages'};
function title(t, key){
  if (t.style === 'ATS'){
    if (key === 'summary') return 'Professional Summary';
    if (key === 'experience') return 'Work Experience';
  }
  return TITLES[key];
}
function listSection(t, d, name){
  var arr = entries(d, name); if (!arr.length) return '';
  var inner = arr.map(BLOCK[name]).join('');
  if (name === 'references') inner = '<div class="refs">'+inner+'</div>';
  return '<h2>'+title(t, name)+'</h2>'+inner;
}
function achievementsBlock(t, d){
  var b = bullets(d.achievements); return b ? '<h2>'+title(t,'achievements')+'</h2>'+b : '';
}
function sep(t){ return t.style === 'ATS' ? ', ' : '  ·  '; }
function skillsBlock(t, skills, force){
  if (!skills.length) return '';
  var mode = force || t.sk || 'chips', h = '<h2>'+title(t,'skills')+'</h2>';
  if (mode === 'inline') return h+'<p>'+esc(skills.join(sep(t)))+'</p>';
  if (mode === 'list') return h+'<ul class="skl">'+skills.map(function(s){ return '<li>'+esc(s)+'</li>'; }).join('')+'</ul>';
  if (mode === 'grid') return h+'<ul class="skg">'+skills.map(function(s){ return '<li>'+esc(s)+'</li>'; }).join('')+'</ul>';
  return h+'<div class="chips">'+skills.map(function(s){ return '<span>'+esc(s)+'</span>'; }).join('')+'</div>';
}
function langsBlock(t, langs, asList){
  if (!langs.length) return '';
  var h = '<h2>'+title(t,'languages')+'</h2>';
  return asList ? h+'<ul class="skl">'+langs.map(function(s){ return '<li>'+esc(s)+'</li>'; }).join('')+'</ul>' : h+'<p>'+esc(langs.join(sep(t)))+'</p>';
}

/* ---------- Cover letter ----------
   Written only from what the customer typed, so it never claims anything they did not. They can edit every word. */
function joinList(a){ return a.length > 1 ? a.slice(0,-1).join(', ') + ' and ' + a[a.length-1] : (a[0] || ''); }
function clipWords(s, n){ s = String(s||'').trim(); return s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, '') + '…'; }
function letterDraft(d){
  d = d || {};
  var pos = String(d.lposition||d.title||'').trim(), co = String(d.lcompany||'').trim();
  var job = entries(d,'experience')[0], school = entries(d,'education')[0];
  var out = ['I am writing to apply for ' + (pos ? 'the ' + pos + ' position' : 'an open position') + (co ? ' at ' + co : ' at your company') + '. My resume has the full details of my background.'];
  if (job && job.position) out.push((/present|current|now/i.test(job.dates||'') ? 'I currently work as ' : 'I most recently worked as ') + (/^[aeiou]/i.test(job.position) ? 'an ' : 'a ') + job.position + (job.company ? ' at ' + job.company : '') + '.');
  else if (school && school.degree) out.push('My background is in ' + school.degree + (school.school ? ' from ' + school.school : '') + '.');
  var high = lines(d.achievements);
  if (!high.length && job) high = lines(job.details);
  high = high.slice(0,3).map(function(x){ return '- ' + clipWords(x, 150); });
  if (high.length) out.push('Some highlights of my work:\n' + high.join('\n'));
  var skills = list(d.skills).slice(0,5);
  if (skills.length) out.push('My skills include ' + clipWords(joinList(skills), 250) + '.');
  out.push('I would welcome the chance to talk about how I can contribute to ' + (co || 'your team') + '. Thank you for your time and consideration.');
  return out.join('\n\n').slice(0, TEXT_FIELDS.ltext);
}
function letterBody(text){
  return String(text).split(/\n\s*\n/).map(function(block){
    var html = '', items = [];
    function flush(){ if (items.length){ html += '<ul>'+items.join('')+'</ul>'; items = []; } }
    block.split('\n').forEach(function(l){
      l = l.trim(); if (!l) return;
      if (/^[-•*]\s+/.test(l)) items.push('<li>'+esc(l.replace(/^[-•*]\s+/,''))+'</li>');
      else { flush(); html += '<p>'+esc(l)+'</p>'; }
    });
    flush(); return html;
  }).join('');
}
var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
function letterDate(){ var x = new Date(Date.now() + 8*3600*1000); return MONTHS[x.getUTCMonth()] + ' ' + x.getUTCDate() + ', ' + x.getUTCFullYear(); }
/* Same colours, fonts and layout family as the chosen resume template, so the two look like one set. */
function letterHTML(t, d){
  t = themed(t, d);
  var lightSide = t.layout === 'sideLight';
  var style = '--ac:'+t.ac+';--pbg:'+paperBg(t)+';--rf:'+(t.serif ? "'Source Serif 4',Georgia,serif" : "'DM Sans',system-ui,sans-serif")+';' +
    '--tn:'+(t.tint || '#f3f4f7')+';--sx:'+(t.sx || (lightSide ? '#1b1f2a' : '#fff'))+';';
  var cts = [d.email, d.phone, d.location].filter(Boolean).map(esc).concat([d.linkedin, d.portfolio, d.website].map(link).filter(Boolean));
  var head = '<h1>'+esc(d.name||'Your Name')+'</h1>'+(d.title ? '<div class="role">'+esc(d.title)+'</div>' : '');
  var to = [String(d.lmanager||'').trim() || 'Hiring Manager', String(d.lcompany||'').trim()].filter(Boolean).map(esc).join('<br>');
  var body = '<div class="lt"><p>'+letterDate()+'</p><p>'+to+'</p><p>Dear '+esc(String(d.lmanager||'').trim() || 'Hiring Manager')+',</p>'+
    letterBody(String(d.ltext||'').trim() || letterDraft(d))+
    '<p class="sign">Sincerely,<br><br><b>'+esc(d.name||'Your Name')+'</b></p></div>';
  var cls = 'paper letter l-'+t.layout+' n-'+t.nm;
  if (t.layout === 'side' || t.layout === 'sideR' || t.layout === 'sideLight'){
    return '<div class="'+cls+'" style="'+style+'"><aside><h4>Contact</h4>'+cts.map(function(c){ return '<p>'+c+'</p>'; }).join('')+'</aside><main>'+head+body+'</main></div>';
  }
  var ct = '<div class="ct">'+cts.map(function(c){ return '<span>'+c+'</span>'; }).join('')+'</div>';
  if (t.layout === 'topSplit') return '<div class="'+cls+'" style="'+style+'"><header><div class="ht">'+head+ct+'</div></header><div class="body">'+body+'</div></div>';
  var hd = t.head === 'photoRight' || t.head === 'photoLeft' ? 'left' : t.head;
  return '<div class="'+cls+' hd-'+hd+'" style="'+style+'"><header><div class="ht">'+head+ct+'</div></header><div class="body">'+body+'</div></div>';
}

/* Background of the whole page. A sidebar colour runs down every page. */
function sideColor(t){ return t.layout === 'sideLight' ? (t.tint || '#eef0f5') : (t.sd || t.ac); }
function paperBg(t){
  if (t.layout === 'side' || t.layout === 'sideLight') return 'linear-gradient(to right,'+sideColor(t)+' 250px,#fff 250px)';
  if (t.layout === 'sideR') return 'linear-gradient(to left,'+sideColor(t)+' 250px,#fff 250px)';
  return '#fff';
}

function resumeHTML(t, d){
  t = themed(t, d);
  var cts = [d.email, d.phone, d.location].filter(Boolean).map(esc);
  var links = [d.linkedin, d.portfolio, d.website].map(link).filter(Boolean);
  var skills = list(d.skills), langs = list(d.languages);
  var okPhoto = typeof d.photo === 'string' && d.photo.length <= PHOTO_MAX && PHOTO_RE.test(d.photo);
  var ph = t.photo ? '<div class="ph'+(photoShape(t)==='square' ? ' sq' : '')+'">'+(okPhoto ? '<img alt="" src="'+d.photo+'">' : esc(initials(d.name)))+'</div>' : '';
  var summary = String(d.summary||'').trim() ? '<h2>'+title(t,'summary')+'</h2><p>'+esc(String(d.summary).trim())+'</p>' : '';
  var lightSide = t.layout === 'sideLight';
  var style = '--ac:'+t.ac+';--pbg:'+paperBg(t)+';--rf:'+(t.serif ? "'Source Serif 4',Georgia,serif" : "'DM Sans',system-ui,sans-serif")+';' +
    '--tn:'+(t.tint || '#f3f4f7')+';--sx:'+(t.sx || (lightSide ? '#1b1f2a' : '#fff'))+';--phb:'+((lightSide || t.sx) ? 'rgba(0,0,0,.1)' : 'rgba(255,255,255,.18)')+';';
  var cls = 'paper l-'+t.layout+' h-'+t.h+' n-'+t.nm+' d-'+t.dn;
  var head = '<h1>'+esc(d.name||'Your Name')+'</h1>'+(d.title ? '<div class="role">'+esc(d.title)+'</div>' : '');
  var ct = '<div class="ct">'+cts.concat(links).map(function(c){ return '<span>'+c+'</span>'; }).join('')+'</div>';
  var refs = listSection(t,d,'references');

  if (t.layout === 'side' || t.layout === 'sideR' || t.layout === 'sideLight') {
    var side = ph+
      '<h4>Contact</h4>'+cts.map(function(c){ return '<p>'+c+'</p>'; }).join('')+
      (links.length ? '<h4>Links</h4>'+links.map(function(c){ return '<p>'+c+'</p>'; }).join('') : '')+
      (skills.length ? '<h4>'+title(t,'skills')+'</h4><ul>'+skills.map(function(s){ return '<li>'+esc(s)+'</li>'; }).join('')+'</ul>' : '')+
      (langs.length ? '<h4>'+title(t,'languages')+'</h4><ul>'+langs.map(function(s){ return '<li>'+esc(s)+'</li>'; }).join('')+'</ul>' : '');
    var main = achievementsBlock(t,d)+listSection(t,d,'experience')+listSection(t,d,'education')+listSection(t,d,'volunteer')+listSection(t,d,'projects')+listSection(t,d,'certifications');
    return '<div class="'+cls+'" style="'+style+'"><aside>'+side+'</aside><main>'+head+summary+main+refs+'</main></div>';
  }
  if (t.layout === 'topSplit') {
    var mn = summary+achievementsBlock(t,d)+listSection(t,d,'experience')+listSection(t,d,'volunteer')+listSection(t,d,'projects')+refs;
    var as = listSection(t,d,'education')+skillsBlock(t,skills,'list')+langsBlock(t,langs,true)+listSection(t,d,'certifications');
    return '<div class="'+cls+'" style="'+style+'"><header><div class="ht">'+head+ct+'</div>'+ph+'</header>'+
      '<div class="cols"><div class="mn">'+mn+'</div><div class="as">'+as+'</div></div></div>';
  }
  /* col1: one column */
  var hd = t.head, text = head+ct, header;
  if (hd === 'center' || hd === 'left') header = '<header>'+ph+text+'</header>';
  else if (hd === 'photoLeft') header = '<header>'+ph+'<div class="ht">'+text+'</div></header>';
  else header = '<header><div class="ht">'+text+'</div>'+ph+'</header>';
  var body = summary+achievementsBlock(t,d)+listSection(t,d,'experience')+listSection(t,d,'education')+listSection(t,d,'volunteer')+listSection(t,d,'projects')+listSection(t,d,'certifications')+
    skillsBlock(t,skills)+langsBlock(t,langs,false)+refs;
  return '<div class="'+cls+' hd-'+hd+' s-'+t.sk+'" style="'+style+'">'+header+'<div class="body">'+body+'</div></div>';
}

/* Resume paper styles. Fixed colours on purpose: it is a printed page.
   --pm is the page margin the preview draws itself (the PDF gets its margins from the PDF service). */
const PAPER_CSS = `
.paper{width:794px;background:var(--pbg,#fff);color:#1b1f2a;font:13px/1.5 var(--rf);position:relative;padding-block:var(--pm,0px)}
.paper *{box-sizing:border-box}
.paper.d-compact{font-size:12.5px;line-height:1.45}
.paper.d-roomy{font-size:13.5px;line-height:1.6}
.paper h1{margin:0;font-size:34px;line-height:1.1;letter-spacing:-.01em;font-weight:700;overflow-wrap:anywhere}
.paper.n-display h1{font-family:'Playfair Display',Georgia,serif;font-weight:700}
.paper.n-caps h1{text-transform:uppercase;letter-spacing:.06em;font-size:30px}
.paper h2{margin:18px 0 8px;font-size:11.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--ac);font-weight:700;break-after:avoid;page-break-after:avoid}
.paper.d-compact h2{margin-top:14px}
.paper.d-roomy h2{margin-top:22px}
.paper.h-rule h2{color:#1b1f2a;border-bottom:1px solid #d5d9e4;padding-bottom:4px}
.paper.h-bar h2{border-left:4px solid var(--ac);padding-left:9px;line-height:1.25}
.paper.h-under h2{text-transform:none;letter-spacing:.01em;font-size:15px;border-bottom:2px solid var(--ac);padding-bottom:3px}
.paper.h-plain h2{text-transform:none;letter-spacing:0;font-size:14px;color:#111}
.paper.h-box h2{display:table;background:var(--ac);color:#fff;padding:3px 10px;border-radius:3px}
.paper p{margin:0 0 6px;overflow-wrap:anywhere}
.paper ul{margin:4px 0 0;padding-left:17px}
.paper li{margin:2px 0;overflow-wrap:anywhere;break-inside:avoid}
.paper a{color:inherit;text-decoration:none}
.paper .role{font-size:15px;margin-top:4px;color:#4a5164;overflow-wrap:anywhere}
.paper .e{margin-bottom:11px;break-inside:avoid;page-break-inside:avoid}
.paper .eh{display:flex;justify-content:space-between;gap:12px;font-weight:700}
.paper .eh b{min-width:0;overflow-wrap:anywhere}
.paper .eh span{font-weight:400;color:#5a6172;white-space:nowrap;flex:none}
.paper .eh span.lk{white-space:normal;overflow-wrap:anywhere;text-align:right;flex:0 1 45%}
.paper .org{color:#4a5164;overflow-wrap:anywhere}
.paper .refs{display:grid;grid-template-columns:1fr 1fr;gap:0 24px}
.paper .ph{overflow:hidden;background:#d9deeb;display:flex;align-items:center;justify-content:center;color:#59607a;font-weight:700;font-size:30px;flex:none;border-radius:50%}
.paper .ph.sq{border-radius:12px}
.paper .ph img{width:100%;height:100%;object-fit:cover;display:block}
.paper .ct{display:flex;flex-wrap:wrap;gap:4px 18px;font-size:12.5px;margin-top:10px}
.paper .ct span{overflow-wrap:anywhere}
.paper .chips span{display:inline-block;padding:3px 10px;border:1px solid var(--ac);color:var(--ac);border-radius:99px;margin:0 6px 6px 0;font-size:12px}
.paper .skl{list-style:none;padding:0;margin:0}
.paper .skl li{margin:0 0 3px}
.paper .skg{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:1fr 1fr 1fr;gap:2px 16px}
.paper .skg li{margin:0}

/* sidebars: left, right, and light */
.l-side,.l-sideR,.l-sideLight{display:flex}
.l-sideR{flex-direction:row-reverse}
.paper aside{width:250px;flex:none;color:var(--sx,#fff);padding:0 26px}
.paper aside .ph{width:150px;height:150px;margin:0 auto 24px;background:var(--phb,rgba(255,255,255,.18));color:inherit}
.paper aside .ph.sq{border-radius:14px}
.paper aside h4{margin:20px 0 8px;font-size:11px;letter-spacing:.16em;text-transform:uppercase;opacity:.75;break-after:avoid}
.l-sideLight aside h4{color:var(--ac);opacity:1}
.paper aside p{margin:0 0 4px;font-size:12.5px;overflow-wrap:anywhere}
.paper aside ul{list-style:none;padding:0;margin:0}
.paper aside li{margin:0 0 4px;font-size:12.5px}
.l-side main,.l-sideR main,.l-sideLight main{flex:1;min-width:0;padding:0 40px}

/* header on top, then a wide column and a narrow column */
.l-topSplit header{display:flex;justify-content:space-between;align-items:center;gap:24px;margin:0 44px;padding-bottom:18px;border-bottom:3px solid var(--ac)}
.l-topSplit .ht{flex:1;min-width:0}
.l-topSplit header .ph{width:104px;height:104px}
.l-topSplit .cols{display:flex;gap:30px;padding:0 44px}
.l-topSplit .mn{flex:1;min-width:0}
.l-topSplit .as{width:215px;flex:none}
.l-topSplit .as .eh{display:block}
.l-topSplit .as .eh span{display:block;white-space:normal}

/* one column */
.l-col1 header{margin:0 52px;padding-bottom:16px;border-bottom:2px solid var(--ac)}
.l-col1 .body{padding:0 52px}
.hd-center header{text-align:center}
.hd-center .ct{justify-content:center}
.hd-center header .ph,.hd-left header .ph{width:96px;height:96px;margin:0 auto 14px}
.hd-left header .ph{margin:0 0 14px}
.hd-left header{border-bottom-width:1px}
.paper.hd-center:not(.n-display) h1{text-transform:uppercase;letter-spacing:.06em;font-size:32px}
.hd-photoRight header,.hd-photoLeft header{display:flex;align-items:center;gap:24px;margin:0 48px;padding-bottom:24px}
.hd-photoRight header{border-bottom-width:4px}
.hd-photoRight header .ph,.hd-photoLeft header .ph{width:118px;height:118px}
.l-col1 .ht{flex:1;min-width:0}
.hd-band header{display:flex;justify-content:space-between;align-items:center;gap:24px;background:var(--ac);color:#fff;margin:0 40px 6px;padding:30px 34px;border:0;border-radius:14px}
.hd-band .role{color:rgba(255,255,255,.85)}
.hd-band h1{font-size:38px}
.hd-band header .ph{width:128px;height:128px;border:5px solid #fff;background:rgba(255,255,255,.2);color:#fff}
.hd-card header{display:flex;align-items:center;justify-content:space-between;gap:24px;background:var(--tn,#f3f4f7);margin:0 40px 6px;padding:26px 32px;border:0;border-left:6px solid var(--ac);border-radius:6px}
.hd-card header .ph{width:110px;height:110px}

/* cover letter */
.paper.letter .lt{margin-top:26px;font-size:13.5px;line-height:1.6}
.paper.letter .lt p{margin:0 0 12px}
.paper.letter .lt ul{margin:-4px 0 12px}
.paper.letter .lt .sign{margin-top:22px;break-inside:avoid}
.paper.letter.l-topSplit .body{padding:0 44px}
.letterbreak{break-before:page;page-break-before:always}
`;

/* ---------- The PDF document (server side) ----------
   Real text, not a picture, so it can be selected and searched. Page margins (top and bottom) come from the
   PDF service settings in util.js. Entries are never split across pages, and the sidebar colour is painted on the
   page background so it continues on page two. */
const GOOGLE_FONTS_URL = 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Source+Serif+4:wght@400;600;700&family=Playfair+Display:wght@700&display=swap';
function documentHTML(t, d, fontCss){
  t = themed(t, d);
  var fonts = fontCss ? '<style>'+fontCss+'</style>' : '<link rel="stylesheet" href="'+GOOGLE_FONTS_URL+'">';
  var waitScript = '<script>window.__fonts=false;(function(){var done=function(){window.__fonts=true};' +
    'try{Promise.all([\'400 13px "DM Sans"\',\'500 13px "DM Sans"\',\'700 13px "DM Sans"\',\'400 13px "Source Serif 4"\',\'600 13px "Source Serif 4"\',\'700 13px "Source Serif 4"\',\'700 13px "Playfair Display"\']' +
    '.map(function(f){return document.fonts.load(f)})).then(done,done)}catch(e){done()}})();' +
    'window.fontsReady=function(){return window.__fonts===true};<\/script>';
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>'+esc(d.name||'Resume')+' - Resume</title>'+fonts+
    '<style>*{-webkit-print-color-adjust:exact;print-color-adjust:exact}html{background:'+paperBg(t)+'}body{margin:0;padding:0}'+PAPER_CSS+'.paper{width:210mm;background:transparent}</style>'+
    waitScript+'</head><body>'+(d.pack === 'letter' ? letterHTML(t, d) : resumeHTML(t, d) + (d.pack === 'bundle' ? '<div class="letterbreak">'+letterHTML(t, d)+'</div>' : ''))+'</body></html>';
}

/* Shop settings used by the page, the emails and the Telegram alerts.
   EDIT contact before you launch. */
const SHOP = {
  name: 'Ready CV by Digital Avenue',
  payee: 'LLOYD BALMEO',                      // the name shown on your QR code
  contact: 'digitalavenueofficialph@gmail.com or facebook.com/digitalavenuephp',    // where customers can reach you
  turnaround: 'within 2 hours, between 8:00 am and 10:00 pm (Manila time)',
  outsideHours: 'Receipts sent after 10:00 pm are checked the next morning from 8:00 am.',
  openHour: 8,            // Manila hour the shop starts checking payments
  closeHour: 22,          // Manila hour it stops (10 pm)
  remindAfterHours: 2,    // second Telegram alert if an order is still waiting
  refundHours: 24         // refund promise if payment cannot be confirmed
};
function termsList() {
  return [
    'Payments are checked by hand. Your resume is released ' + SHOP.turnaround + '. ' + SHOP.outsideHours,
    'Pay the exact amount shown. We match your payment by the reference number on your payment receipt, so type it exactly as it appears. Each reference number can be used once.',
    'If we cannot confirm your payment within ' + SHOP.refundHours + ' hours, we refund it in full.',
    'The PDF is made from the details shown in the preview. Please check your spelling and details before you pay.',
    'Your details and receipt are used only to make your resume and to confirm your payment.'
  ];
}

/* ===== util.js ===== */
// Shared helpers for all Edge Functions.

/* Service-role client. SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically. */
const sb = createClient(
  Deno.env.get('SUPABASE_URL'),
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  { auth: { persistSession: false } }
);

function siteUrl() { return (Deno.env.get('SITE_URL') || '').replace(/\/$/, ''); }

/* ---------- HTTP helpers ---------- */
function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': siteUrl() || '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Vary': 'Origin'
  };
}
function reply(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders(), 'Content-Type': 'application/json' } });
}
function preflight(req) {
  return req.method === 'OPTIONS' ? new Response(null, { status: 204, headers: corsHeaders() }) : null;
}
const TOKEN_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function template(id) { return TEMPLATES.find(function (t) { return t.id === id; }); }

/* ---------- Validate what the browser sends (rules live in resume.js) ---------- */
function cleanResume(input) { return sanitizeResume(input); }

/* Receipt screenshots arrive as a JPEG data URL (the page converts them). */
const RECEIPT_MAX = 700000;
function decodeDataUrl(url) {
  var bin = atob(url.slice(url.indexOf(',') + 1));
  var out = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/* ---------- Manila time (UTC+8, no daylight saving) ---------- */
function manilaTime(iso) {
  var d = new Date(new Date(iso).getTime() + 8 * 3600 * 1000);
  return d.toISOString().slice(0, 16).replace('T', ' ') + ' (Manila)';
}
function manilaHour() { return new Date(Date.now() + 8 * 3600 * 1000).getUTCHours(); }
function shopIsOpen() { var h = manilaHour(); return h >= SHOP.openHour && h < SHOP.closeHour; }

/* ---------- Maya Checkout helpers: not used by the QR version, kept so later-checkout/ works when you move it back ---------- */
function mayaBase() {
  return Deno.env.get('MAYA_ENV') === 'production' ? 'https://pg.maya.ph' : 'https://pg-sandbox.paymaya.com';
}
function basicAuth(key) { return 'Basic ' + btoa(key + ':'); }
async function mayaFetch(path, opts) {
  var res = await fetch(mayaBase() + path, {
    method: opts.method || 'GET',
    headers: { 'Authorization': basicAuth(opts.key), 'Content-Type': 'application/json' },
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  var text = await res.text();
  var json = null;
  try { json = JSON.parse(text); } catch (_) { /* not JSON */ }
  return { ok: res.ok, status: res.status, json: json, text: text };
}

/* ---------- PDF (PDFShift: HTML in, PDF out) ---------- */
/* Fonts are embedded in the document, so the PDF never depends on a font download at capture time. */
function toBase64(bytes) {
  var s = '', n = 0x8000;
  for (var i = 0; i < bytes.length; i += n) s += String.fromCharCode.apply(null, bytes.subarray(i, i + n));
  return btoa(s);
}
/* Takes Google's font stylesheet, keeps the Latin faces (English and Filipino text), and inlines each font file. */
async function buildFontCss(fetchText, fetchBytes) {
  var css = await fetchText(GOOGLE_FONTS_URL);
  var faces = [], re = /\/\*\s*([a-z-]+)\s*\*\/\s*(@font-face\s*\{[^}]*\})/g, m;
  while ((m = re.exec(css))) if (m[1] === 'latin' || m[1] === 'latin-ext') faces.push(m[2]);
  if (!faces.length) throw new Error('No font faces found');
  var data = {};
  for (var f of faces) {
    var u = /url\((https:[^)]+)\)/.exec(f);
    if (u && !(u[1] in data)) data[u[1]] = toBase64(await fetchBytes(u[1]));
  }
  return faces.map(function (f) {
    return f.replace(/url\((https:[^)]+)\)/, function (_, url) { return 'url(data:font/woff2;base64,' + data[url] + ')'; });
  }).join('\n');
}
var fontCache = '';
async function embeddedFonts() {
  if (fontCache) return fontCache;
  try {
    var ua = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36' };
    fontCache = await buildFontCss(
      async function (url) { return await (await fetch(url, { headers: ua })).text(); },
      async function (url) { return new Uint8Array(await (await fetch(url)).arrayBuffer()); }
    );
  } catch (e) {
    console.error('Could not embed fonts, the PDF will load them from Google instead', e);
  }
  return fontCache; // empty string means: fall back to a normal font link
}

async function htmlToPdf(html) {
  var res = await fetch('https://api.pdfshift.io/v3/convert/pdf', {
    method: 'POST',
    headers: { 'X-API-Key': Deno.env.get('PDF_API_KEY'), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      source: html,
      format: 'A4',
      /* Top and bottom margin on every page (about 14 mm). The layouts supply their own side spacing. */
      margin: { top: '53', bottom: '53', left: '0', right: '0' },
      use_print: true,
      wait_for: 'fontsReady', /* the document sets this once its fonts are ready */
      /* PDF_SANDBOX=true makes PDFShift return a watermarked test PDF without using credits. */
      sandbox: Deno.env.get('PDF_SANDBOX') === 'true'
    })
  });
  if (!res.ok) throw new Error('PDF service error ' + res.status + ': ' + (await res.text()).slice(0, 300));
  return new Uint8Array(await res.arrayBuffer());
}

/* Builds the PDF once per order, and only for a paid order. The claim step stops several requests from paying for the same PDF. */
async function ensurePdf(order) {
  if (order.status !== 'paid') return null; // the clean PDF never exists before payment is approved
  if (order.pdf_path) return order.pdf_path;
  var stale = new Date(Date.now() - 120000).toISOString();
  var claim = await sb.from('orders')
    .update({ pdf_started_at: new Date().toISOString() })
    .eq('id', order.id)
    .eq('status', 'paid')
    .is('pdf_path', null)
    .or('pdf_started_at.is.null,pdf_started_at.lt.' + stale)
    .select('*')
    .maybeSingle();
  if (!claim.data) return null; // someone else is already building it
  try {
    var t = template(order.template_id);
    var bytes = await htmlToPdf(documentHTML(t, order.resume, await embeddedFonts()));
    var path = order.id + '.pdf';
    var up = await sb.storage.from('resumes').upload(path, bytes, { contentType: 'application/pdf', upsert: true });
    if (up.error) throw up.error;
    await sb.from('orders').update({ pdf_path: path, updated_at: new Date().toISOString() }).eq('id', order.id);
    return path;
  } catch (e) {
    console.error('ensurePdf failed', e);
    await sb.from('orders').update({ pdf_started_at: null }).eq('id', order.id);
    return null;
  }
}

function fileSlug(name) {
  return String(name || 'resume').trim().replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'resume';
}

/* ---------- Email (Resend) ---------- */
async function sendMail(to, subject, inner) {
  if (!to) return;
  var html = '<div style="font-family:Arial,sans-serif;max-width:480px;line-height:1.5">' + inner +
    '<p style="color:#555;font-size:13px">Questions? Contact us: ' + esc(SHOP.contact) + '</p></div>';
  var payload = { from: Deno.env.get('EMAIL_FROM'), to: [to], subject: subject, html: html };
  if (Deno.env.get('REPLY_TO')) payload.reply_to = Deno.env.get('REPLY_TO');
  var res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + Deno.env.get('RESEND_API_KEY'), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) console.error('Email failed', res.status, await res.text());
}
function orderLink(order) { return siteUrl() + '/?order=' + order.token; }
function button(href, label) {
  return '<p><a href="' + href + '" style="background:#2446e8;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">' + label + '</a></p>';
}

/* Sent when the owner approves the payment. */
async function sendReceipt(order) {
  var t = template(order.template_id);
  await sendMail(order.email, 'Your resume is ready',
    '<h2>Your resume is ready</h2><p>Your payment is confirmed. Your ' + esc(t.name) + ' resume (PDF) is ready to download.</p>' +
    button(orderLink(order), 'Download my resume') +
    '<p style="color:#555;font-size:13px">Keep this email. The same link works any time you need the file again.<br>Amount paid: PHP ' + priceOf(t, order.resume) + '</p>');
}
/* Sent right after the customer submits a receipt. */
async function sendReceived(order) {
  var t = template(order.template_id);
  await sendMail(order.email, 'We received your receipt',
    '<h2>We received your receipt</h2><p>Thank you. We check every payment by hand. Your ' + esc(t.name) + ' resume will be emailed to you ' + esc(SHOP.turnaround) + '.</p>' +
    '<p style="color:#555;font-size:13px">' + esc(SHOP.outsideHours) + '</p>' +
    button(orderLink(order), 'See my order') +
    '<p style="color:#555;font-size:13px">Reference number you sent: ' + esc(order.maya_ref) + '</p>');
}
/* Sent when the owner cannot confirm the payment. */
async function sendRejected(order) {
  await sendMail(order.email, 'We could not confirm your payment',
    '<h2>We could not confirm your payment</h2><p>We could not find a payment that matches the receipt you sent. ' +
    'Please check that the reference number and the amount match your payment receipt, then send it again.</p>' +
    button(orderLink(order), 'Send my receipt again') +
    '<p style="color:#555;font-size:13px">If you were charged and need help, contact us and include your payment reference number.</p>');
}

/* Run work after the response is sent (Supabase background task). */
function background(promise) {
  if (typeof EdgeRuntime !== 'undefined' && EdgeRuntime.waitUntil) EdgeRuntime.waitUntil(promise);
  else promise.catch(function (e) { console.error(e); });
}

/* Everything that happens once a payment is approved. */
async function deliver(order) {
  await ensurePdf(order);
  await sendReceipt(order);
}

/* ===== telegram.js ===== */
// Telegram helpers: the owner gets each receipt as a photo with Approve and Reject buttons.

function base() { return 'https://api.telegram.org/bot' + Deno.env.get('TELEGRAM_BOT_TOKEN') + '/'; }
function configured() { return !!(Deno.env.get('TELEGRAM_BOT_TOKEN') && Deno.env.get('TELEGRAM_CHAT_ID')); }
/* Telegram user IDs allowed to press Approve or Reject. Comma separated. */
function approverIds() {
  return (Deno.env.get('TELEGRAM_APPROVER_IDS') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
}

async function tg(method, body) {
  var res = await fetch(base() + method, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  var json = await res.json().catch(function () { return { ok: false }; });
  if (!json.ok) console.error('Telegram ' + method + ' failed', JSON.stringify(json));
  return json;
}

function reviewRows(id) {
  return [[{ text: 'Approve', callback_data: 'ap:' + id }, { text: 'Reject', callback_data: 'rj:' + id }]];
}
/* A second tap is required, so one stray touch cannot release a PDF. */
function confirmRows(id, action, label) {
  return [[{ text: label, callback_data: action + ':' + id }], [{ text: 'Back', callback_data: 'bk:' + id }]];
}

function alertCaption(order) {
  var t = template(order.template_id);
  var name = order.resume && order.resume.name ? order.resume.name : '(no name)';
  return '<b>New payment to check</b>\n' +
    'Buying: <b>' + esc(PACK_NAMES[(order.resume && order.resume.pack) || '']) + '</b>\n' +
    'Template: ' + esc(t.name) + '  ·  <b>PHP ' + priceOf(t, order.resume) + '</b>\n' +
    'Name: ' + esc(name) + '\n' +
    'Email: ' + esc(order.email) + '\n' +
    'Payment reference: <b>' + esc(order.maya_ref) + '</b>\n' +
    'Sent: ' + esc(manilaTime(order.submitted_at)) + '\n\n' +
    'Open your GoTyme Bank app and match the reference number and the amount before you approve.';
}

async function tgPhoto(chatId, bytes, caption, rows, silent) {
  var form = new FormData();
  form.append('chat_id', String(chatId));
  form.append('caption', caption);
  form.append('parse_mode', 'HTML');
  form.append('reply_markup', JSON.stringify({ inline_keyboard: rows }));
  if (silent) form.append('disable_notification', 'true');
  form.append('photo', new Blob([bytes], { type: 'image/jpeg' }), 'receipt.jpg');
  var res = await fetch(base() + 'sendPhoto', { method: 'POST', body: form });
  var json = await res.json().catch(function () { return { ok: false }; });
  if (!json.ok) console.error('Telegram sendPhoto failed', JSON.stringify(json));
  return json;
}

/* Sends the receipt photo to the owner. Marks the order as alerted only when Telegram accepted it,
   so the reminder job retries any alert that did not go through. */
async function sendAlert(order, opts) {
  opts = opts || {};
  if (!configured()) { console.error('Telegram is not configured (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID).'); return false; }
  var chat = Deno.env.get('TELEGRAM_CHAT_ID');
  var bytes = opts.bytes;
  if (!bytes && order.receipt_path) {
    var dl = await sb.storage.from('receipts').download(order.receipt_path);
    if (dl.data) bytes = new Uint8Array(await dl.data.arrayBuffer());
    else console.error('Could not load receipt image', dl.error);
  }
  var json;
  if (bytes) json = await tgPhoto(chat, bytes, alertCaption(order), reviewRows(order.id), opts.silent);
  else json = await tg('sendMessage', {
    chat_id: chat, parse_mode: 'HTML', disable_notification: !!opts.silent,
    text: alertCaption(order) + '\n\n(The receipt image could not be loaded.)',
    reply_markup: { inline_keyboard: reviewRows(order.id) }
  });
  if (json && json.ok) {
    await sb.from('orders').update({ alerted_at: new Date().toISOString() }).eq('id', order.id);
    return true;
  }
  return false;
}

async function sendText(text, silent) {
  if (!configured()) return false;
  var json = await tg('sendMessage', { chat_id: Deno.env.get('TELEGRAM_CHAT_ID'), text: text, disable_notification: !!silent });
  return !!(json && json.ok);
}

/* ===== telegram-webhook ===== */
// Telegram calls this when the owner presses a button or sends a command to the bot.
//   Approve / Reject buttons under each receipt (two taps: button, then confirm)
//   /pending  resends every receipt that is still waiting
//   /start    shows the chat ID and user ID needed for setup
// Only Telegram user IDs listed in TELEGRAM_APPROVER_IDS can approve or reject anything.

Deno.serve(async (req) => {
  const secret = Deno.env.get('TELEGRAM_WEBHOOK_SECRET');
  if (!secret || req.headers.get('x-telegram-bot-api-secret-token') !== secret) return new Response('forbidden', { status: 403 });

  let update;
  try { update = await req.json(); } catch (_) { return new Response('ok'); }
  try {
    if (update.message) await onMessage(update.message);
    else if (update.callback_query) await onCallback(update.callback_query);
  } catch (e) {
    console.error('telegram-webhook error', e);
  }
  return new Response('ok'); // always 200, so Telegram does not keep retrying
});

async function onMessage(m: any) {
  const cmd = String(m.text || '').trim().split(/[\s@]/)[0];
  if (cmd === '/start') {
    await tg('sendMessage', {
      chat_id: m.chat.id,
      text: 'This chat ID: ' + m.chat.id + '\nYour user ID: ' + m.from.id +
        '\n\nPut the chat ID in TELEGRAM_CHAT_ID and your user ID in TELEGRAM_APPROVER_IDS.'
    });
    return;
  }
  if (cmd === '/pending') {
    if (!approverIds().includes(String(m.from.id))) { await tg('sendMessage', { chat_id: m.chat.id, text: 'You are not allowed to do that.' }); return; }
    const found = await sb.from('orders').select('*').eq('status', 'submitted').order('submitted_at', { ascending: true }).limit(10);
    const rows = found.data || [];
    if (!rows.length) { await tg('sendMessage', { chat_id: m.chat.id, text: 'Nothing is waiting for approval.' }); return; }
    await tg('sendMessage', { chat_id: m.chat.id, text: rows.length + ' payment(s) waiting, oldest first:' });
    for (const o of rows) await sendAlert(o);
  }
}

async function onCallback(cq: any) {
  const answer = (text?: string, alert?: boolean) =>
    tg('answerCallbackQuery', { callback_query_id: cq.id, text: text, show_alert: !!alert });

  if (!approverIds().includes(String(cq.from.id))) return answer('You are not allowed to approve orders.', true);

  const parts = String(cq.data || '').split(':');
  const action = parts[0], id = parts[1] || '';
  if (!TOKEN_RE.test(id)) return answer('Unknown action.');

  const chat_id = cq.message.chat.id, message_id = cq.message.message_id;
  const found = await sb.from('orders').select('*').eq('id', id).maybeSingle();
  const order = found.data;
  if (!order) return answer('Order not found.', true);

  const setButtons = (rows: any[]) => tg('editMessageReplyMarkup', { chat_id, message_id, reply_markup: { inline_keyboard: rows } });
  // Replaces the buttons with a result line, for both photo messages and plain messages.
  const finish = (label: string) => {
    const original = cq.message.caption !== undefined ? cq.message.caption : (cq.message.text || '');
    const text = esc(original) + '\n\n<b>' + esc(label) + '</b>';
    return cq.message.caption !== undefined
      ? tg('editMessageCaption', { chat_id, message_id, caption: text, parse_mode: 'HTML', reply_markup: { inline_keyboard: [] } })
      : tg('editMessageText', { chat_id, message_id, text, parse_mode: 'HTML', reply_markup: { inline_keyboard: [] } });
  };

  if (action === 'bk') { await setButtons(reviewRows(id)); return answer(); }
  if (action === 'ap') { await setButtons(confirmRows(id, 'cf', 'Yes, I matched it in GoTyme. Approve')); return answer('Check your GoTyme app, then confirm.'); }
  if (action === 'rj') { await setButtons(confirmRows(id, 'rf', 'Yes, reject this receipt')); return answer(); }

  if (action === 'cf' || action === 'rf') {
    if (order.status !== 'submitted') {
      await finish('Already ' + order.status);
      return answer('Already handled: ' + order.status, true);
    }
    const now = new Date().toISOString();
    const who = String(cq.from.first_name || 'approver');

    if (action === 'cf') {
      // Flip to paid exactly once, even if two people tap at the same moment.
      const flipped = await sb.from('orders')
        .update({ status: 'paid', paid_at: now, reviewed_at: now, approved_by: who, updated_at: now })
        .eq('id', id).eq('status', 'submitted').select('*').maybeSingle();
      if (!flipped.data) { await finish('Already handled'); return answer('Already handled.', true); }
      background(deliver(flipped.data));
      await finish('Approved by ' + who + ' at ' + manilaTime(now) + '. The PDF is being emailed.');
      return answer('Approved. The PDF is on its way.');
    }

    const rejected = await sb.from('orders')
      .update({ status: 'rejected', reviewed_at: now, reject_reason: 'Rejected by ' + who, updated_at: now })
      .eq('id', id).eq('status', 'submitted').select('*').maybeSingle();
    if (!rejected.data) { await finish('Already handled'); return answer('Already handled.', true); }
    background(sendRejected(rejected.data));
    await finish('Rejected by ' + who + ' at ' + manilaTime(now) + '. The customer was told to check the receipt and send it again.');
    return answer('Rejected. The customer was emailed.');
  }
  return answer('Unknown action.');
}
