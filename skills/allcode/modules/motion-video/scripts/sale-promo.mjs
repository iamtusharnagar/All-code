#!/usr/bin/env node
/**
 * Generate an editable HyperFrames sale promo from offer.json.
 * Usage:
 *   node sale-promo.mjs --check offer.json
 *   node sale-promo.mjs offer.json out/ [--aspect 9:16|4:5|1:1|16:9] [--duration 10|15] [--credit "..."] [--gsap path]
 */
import path from 'node:path';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  SIZES,
  esc,
  width,
  money,
  minorDigits,
  price,
  theme,
  checkImage,
  project,
  readData,
  credit,
  parseDate,
  validISO,
  fit,
  tape,
  badge,
  echo,
} from './sale-shared.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (n) => {
  const i = args.indexOf(n);
  if (i < 0) return null;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const bool = (n) => {
  const i = args.indexOf(n);
  if (i < 0) return false;
  args.splice(i, 1);
  return true;
};

const checkOnly = bool('--check');
const creditLabel = flag('--credit');
const gsapArg = flag('--gsap');
const aspectArg = flag('--aspect');
const durArg = flag('--duration');
const [input, outDir] = args;
if (!input || (!checkOnly && !outDir)) {
  console.error('Usage: node sale-promo.mjs [--check] offer.json [out/] [--aspect 9:16] [--duration 10|15] [--credit "..."] [--gsap path]');
  process.exit(2);
}
const inputDir = path.dirname(path.resolve(input));
const data = await readData(input);

const errors = [];
const aspect = aspectArg || data.aspect || '9:16';
if (!SIZES[aspect]) errors.push(`aspect must be one of ${Object.keys(SIZES).join(', ')}`);
const dur = Number(durArg || data.duration || 10);
if (![10, 15].includes(dur)) errors.push('duration must be 10 or 15 seconds');
if (!data.brand?.name) errors.push('brand.name is required');
else if (width(data.brand.name) > 24) errors.push(`brand.name "${data.brand.name}" is longer than 24 characters`);
if (!data.occasion) errors.push('occasion is required (e.g. "Black Friday")');
else if (width(data.occasion) > 18) errors.push(`occasion "${data.occasion}" is longer than 18 characters`);
if (!data.product?.name) errors.push('product.name is required');
else if (width(data.product.name) > 30) errors.push(`product.name "${data.product.name}" is longer than 30 characters`);
checkImage(data.product?.image, inputDir, 'product.image', errors);
const p = data.product ? price(data.product, 'product', errors, data.currency || 'USD') : null;
try {
  new Intl.NumberFormat(data.locale || 'en-US', { style: 'currency', currency: data.currency || 'USD' });
} catch {
  errors.push(`currency "${data.currency}" or locale "${data.locale}" is not valid`);
}
if (!data.code) errors.push('code is required: the promo code shown on screen');
else if (!/^[A-Z0-9-]{3,16}$/.test(data.code)) errors.push(`code "${data.code}" must be 3-16 capital letters, digits or hyphens`);
const dl = data.deadline || {};
if (!dl.label) errors.push('deadline.label is required, e.g. "Ends Mon, Dec 1 · 11:59 pm ET"');
else if (width(dl.label) > 34) errors.push(`deadline.label is ${width(dl.label)} characters; keep it under 34`);
if (!validISO(dl.date || '')) errors.push('deadline.date must be an ISO date-time with an offset, e.g. 2026-12-01T23:59:00-05:00');
if (data.postDate && validISO(dl.date || '') && parseDate(data.postDate) != null && parseDate(data.postDate) >= parseDate(dl.date)) {
  errors.push('deadline.date is not after postDate: the offer would already be over');
}
if (data.postDate != null && !validISO(data.postDate)) errors.push('postDate must be a real ISO date-time with an offset');
if (!data.cta) errors.push('cta is required, e.g. "Shop now"');
else if (width(data.cta) > 18) errors.push(`cta "${data.cta}" is longer than 18 characters`);
if (data.url && width(data.url) > 32) errors.push(`url "${data.url}" is longer than 32 characters`);
if (errors.length) {
  console.error(errors.map((e) => 'ERR ' + e).join('\n'));
  process.exit(1);
}

const cur = data.currency || 'USD';
const loc = data.locale || 'en-US';
const $ = (v) => money(v, cur, loc);
if (checkOnly) {
  console.log(`OK ${data.brand.name} · ${data.product.name}: ${$(p.was)} -> ${$(p.now)} (${p.percent}% off, save ${$(p.save)}), code ${data.code}, ${aspect}, ${dur} s`);
  process.exit(0);
}

const [W, H] = SIZES[aspect];
const t = theme(data);
const wide = W > H;
const portrait = H / W > 1.5;
const u = Math.min(W, H) / 1080;
const px = (n) => Math.round(n * u);
const k = dur / 10;
const B = { hook: 0, disc: 1.7 * k, price: 4.0 * k, code: 7.0 * k, cta: 8.6 * k, end: dur };
const img = data.product.image;
const L = { off: 'OFF', useCode: 'Use code', save: 'Save', ends: 'Ends', ...(data.labels || {}) };
const occWords = String(data.occasion).toUpperCase().split(/\s+/);
const big = p.framing === 'percent' ? `${p.percent}%` : $(p.save).replace(/\.00$/, '');
const textW = wide ? W * 0.44 : W * 0.88;
const occSize = fit(occWords.reduce((a, b) => (a.length > b.length ? a : b)), textW, px(wide ? 300 : 330), 0.57);
const bigSize = fit(big, wide ? W * 0.5 : W * 0.86, px(wide ? 520 : 560), 0.64);
const nowSize = fit($(p.now), wide || !portrait ? W * 0.42 : W * 0.86, px(wide ? 230 : 250), 0.62);
const endSize = fit(String(data.occasion), W * 0.86, px(wide ? 200 : 210), 0.57);
const codeSize = fit(data.code, (wide || !portrait ? W * 0.42 : W * 0.86) - px(110), px(130), 0.62);
const cardBox = wide ? [0.05, 0.09, 0.43, 0.75] : portrait ? [0.09, 0.07, 0.82, 0.53] : [0.06, 0.07, 0.44, 0.71];
const col = wide
  ? { left: W * 0.52, top: H * 0.16, w: W * 0.43, align: 'left' }
  : portrait
    ? { left: W * 0.06, top: H * 0.61, w: W * 0.88, align: 'left' }
    : { left: W * 0.53, top: H * 0.16, w: W * 0.42, align: 'left' };
const tapeText = `${data.occasion} · ${big} ${L.off} · ${L.useCode} ${data.code}`;
const shade = `rgba(${t.shade},`;

const css = `
#bg{position:absolute;inset:0;background:${t.bg}}
#ph{position:absolute;inset:0;overflow:hidden}
#phi{position:absolute;inset:0;background:${img ? `${t.bg} center/cover no-repeat` : `radial-gradient(120% 90% at 70% 20%,${t.accent} 0,${t.bg} 70%)`};transform-origin:50% 45%}
#shade{position:absolute;inset:0;background:linear-gradient(180deg,${shade}.55) 0,${shade}.05) 35%,${shade}.15) 55%,${shade}.9) 100%)}
#veil{position:absolute;inset:0;background:${shade}.55);opacity:0}
.brand{position:absolute;top:${px(54)}px;left:${px(54)}px;font-weight:600;font-size:${px(30)}px;letter-spacing:.22em;text-transform:uppercase;color:${t.ink}}
.mask{overflow:hidden}
.col{position:absolute;color:${t.ink}}
.pname{font-weight:600;font-size:${px(44)}px;letter-spacing:.02em;opacity:.9}
.was{position:relative;display:inline-block;font-size:${px(64)}px;color:${t.sub};margin-top:${px(10)}px}
.strike{position:absolute;left:-4%;right:-4%;top:50%;height:${px(8)}px;background:${t.accent};transform:scaleX(0);transform-origin:left center}
.tag{position:absolute;border-radius:50%;background:${t.accent};color:${t.accentInk};display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.chip{display:inline-block;border:${px(6)}px dashed ${t.ink};border-radius:${px(22)}px;padding:${px(14)}px ${px(40)}px ${px(6)}px;background:${shade}.35)}
.cta{display:inline-block;background:${t.ink};color:${t.bg};font-weight:700;font-size:${px(64)}px;padding:${px(26)}px ${px(64)}px;border-radius:${px(999)}px}
`;
const echoes = (id, words, size) =>
  words.map((w, i) => `<div class="mask" style="height:${Math.round(size * 0.9)}px"><div id="${id}${i}">${echo(`${id}${i}x`, w, size, t, { copies: 0, align: wide ? 'left' : 'center' })}</div></div>`).join('');
const headTop = wide ? H * 0.2 : portrait ? H * 0.2 : H * 0.14;
const body = (src) => `<div id="bg"></div>
<div id="ph"><div id="phi"${img ? ` style="background-image:url('${src(img)}')"` : ''}></div></div>
${img ? `<div id="cimg" style="position:absolute;left:${Math.round(W * cardBox[0])}px;top:${Math.round(H * cardBox[1])}px;width:${Math.round(W * cardBox[2])}px;height:${Math.round(H * cardBox[3])}px;border-radius:${px(30)}px;background:url('${src(img)}') center 22%/cover no-repeat;opacity:0"></div>` : ''}
<div id="shade"></div><div id="veil"></div>
<div class="grain" id="grain"></div>
<div class="brand">${esc(data.brand.name)}</div>
<div id="hook" style="position:absolute;left:${wide ? W * 0.06 : 0}px;right:${wide ? W * 0.5 : 0}px;top:${headTop}px">${echoes('occ', occWords, occSize)}</div>
<div id="disc" style="opacity:0;position:absolute;left:0;right:0;top:${wide ? H * 0.18 : H * 0.24}px;text-align:center">
  <div class="mask" style="height:${Math.round(bigSize * 0.92)}px"><div id="big" class="d" style="font-size:${bigSize}px;color:${t.ink}">${esc(big)}</div></div>
  <div class="mask" style="height:${Math.round(bigSize * 0.42)}px"><div id="off" class="d" style="font-size:${Math.round(bigSize * 0.44)}px;color:${t.ink}">${esc(L.off)}</div></div>
</div>
<div id="pcol" class="col" style="left:${col.left}px;top:${col.top}px;width:${col.w}px;text-align:${col.align};opacity:0">
  <div class="pname">${esc(data.product.name)}</div>
  <div><span class="was">${esc($(p.was))}<span id="strike" class="strike"></span></span></div>
  <div class="mask" style="height:${Math.round(nowSize * 0.95)}px"><div id="now" class="d" style="font-size:${nowSize}px">${esc($(p.was))}</div></div>
</div>
<div id="tag" class="tag d" style="width:${px(230)}px;height:${px(230)}px;${wide ? `left:${W * 0.03}px;top:${H * 0.6}px` : portrait ? `right:${W * 0.05}px;top:${H * 0.05}px` : `left:${W * 0.03}px;top:${H * 0.6}px`};font-size:${px(78)}px;line-height:.9;opacity:0">${esc(big)}<span style="font-size:${px(34)}px">${esc(L.save)} ${esc($(p.save))}</span></div>
<div id="codeb" class="col" style="left:${col.left}px;top:${col.top}px;width:${col.w}px;opacity:0">
  <div style="font-size:${px(34)}px;letter-spacing:.2em;text-transform:uppercase;color:${t.sub};font-weight:600">${esc(L.useCode)}</div>
  <div id="chip" class="chip d" style="margin-top:${px(16)}px;font-size:${codeSize}px">${esc(data.code)}</div>
  <div style="margin-top:${px(22)}px;font-size:${px(34)}px;font-weight:600;color:${t.ink};opacity:.88">${esc(dl.label)}</div>
</div>
<div id="ctab" style="opacity:0;position:absolute;left:0;right:0;top:${wide ? H * 0.24 : portrait ? H * 0.28 : H * 0.22}px;text-align:center;color:${t.ink}">
  <div class="mask" style="height:${Math.round(endSize * 0.95)}px"><div id="endocc" class="d" style="font-size:${endSize}px">${esc(data.occasion)}</div></div>
  <div style="margin-top:${px(20)}px"><div id="cta" class="cta">${esc(data.cta)}</div></div>
  ${data.url ? `<div id="url" style="margin-top:${px(18)}px;font-size:${px(34)}px;font-weight:600;opacity:.85">${esc(data.url)}</div>` : ''}
</div>
${tape('tape', tapeText, t, W, H, { y: portrait ? 0.89 : 0.88, size: px(wide ? 54 : 62) })}
<div id="badgewrap" style="position:absolute;left:${wide ? W * 0.78 : W * 0.72}px;top:${px(42)}px;width:${px(210)}px;height:${px(210)}px">${badge('bdg', `${data.occasion} · ${big} ${L.off} · `, t, px(210))}</div>
${creditLabel ? credit(t, px(24), creditLabel).replace('opacity:.72', 'opacity:0') : ''}`;

const f = (v) => v.toFixed(2);
const minor = minorDigits(cur);
const dec = Math.abs(p.now - Math.round(p.now)) < 0.5 / 10 ** minor ? 0 : minor;
const fmt = new Intl.NumberFormat(loc, { style: 'currency', currency: cur, minimumFractionDigits: dec, maximumFractionDigits: minor });
const script = `
const num = { v: ${p.was} }, fmt = new Intl.NumberFormat(${JSON.stringify(loc)}, { style: 'currency', currency: ${JSON.stringify(cur)}, minimumFractionDigits: ${dec}, maximumFractionDigits: ${minor} });
const nowEl = document.getElementById('now');
tl.fromTo('#grain',{x:0,y:0},{x:-40,y:30,duration:${f(dur)},ease:'steps(${Math.round(dur * 12)})'},0);
tl.fromTo('#tape-run',{xPercent:0},{xPercent:-50,duration:${f(dur)},ease:'none'},0);
tl.fromTo('#bdg',{rotation:0},{rotation:360 * ${k}},0);
tl.fromTo('#phi',{scale:1.08},{scale:1.18,duration:${f(B.price)},ease:'none'},0);
${occWords.map((_, i) => `tl.fromTo('#occ${i}',{yPercent:110},{yPercent:0,duration:${f(0.55 * k)},ease:'power4.out'},${f((0.08 + i * 0.14) * k)});`).join('\n')}
tl.to('#hook',{opacity:0,y:${-px(40)},duration:.3,ease:'power2.in'},${f(B.disc - 0.1)});
tl.to('#veil',{opacity:.7,duration:.3},${f(B.disc)});
tl.set('#disc',{opacity:1},${f(B.disc)});
tl.fromTo('#big',{yPercent:110},{yPercent:0,duration:${f(0.55 * k)},ease:'power4.out'},${f(B.disc)});
tl.fromTo('#off',{yPercent:110},{yPercent:0,duration:${f(0.5 * k)},ease:'power4.out'},${f(B.disc + 0.14 * k)});
tl.fromTo('#disc',{scale:1},{scale:1.05,duration:${f(1.4 * k)},ease:'none'},${f(B.disc + 0.5)});
tl.to('#disc',{opacity:0,scale:1.12,duration:.3,ease:'power2.in'},${f(B.price - 0.1)});
tl.to('#veil',{opacity:.25,duration:.4},${f(B.price)});
${img ? `tl.fromTo('#cimg',{opacity:0,scale:1.08},{opacity:1,scale:1,duration:.5,ease:'power3.out'},${f(B.price)});` : ''}
tl.set('#pcol',{opacity:1},${f(B.price)});
tl.fromTo('#pcol',{x:${px(60)},opacity:0},{x:0,opacity:1,duration:.45,ease:'power3.out'},${f(B.price + 0.15)});
tl.fromTo('#strike',{scaleX:0},{scaleX:1,duration:${f(0.4 * k)},ease:'power2.out'},${f(B.price + 0.65 * k)});
tl.fromTo(num,{v:${p.was}},{v:${p.now},duration:${f(0.95 * k)},ease:'power3.out',onUpdate(){nowEl.textContent=fmt.format(num.v);}},${f(B.price + 0.9 * k)});
tl.fromTo('#tag',{opacity:0,scale:0,rotation:-35},{opacity:1,scale:1,rotation:-8,duration:.45,ease:'back.out(2)'},${f(B.price + 1.2 * k)});
tl.to('#pcol',{opacity:0,y:${-px(30)},duration:.3,ease:'power2.in'},${f(B.code - 0.1)});
tl.set('#codeb',{opacity:1},${f(B.code)});
tl.fromTo('#codeb',{opacity:0,y:${px(30)}},{opacity:1,y:0,duration:.4,ease:'power3.out'},${f(B.code + 0.05)});
tl.fromTo('#chip',{scale:.92},{scale:1,duration:.35,ease:'back.out(1.8)'},${f(B.code + 0.1)});
tl.to('#codeb',{opacity:0,duration:.25},${f(B.cta - 0.1)});
tl.to('#tag',{opacity:0,scale:.7,duration:.25},${f(B.cta - 0.1)});
${img ? `tl.to('#cimg',{opacity:0,scale:1.06,duration:.35,ease:'power2.in'},${f(B.cta - 0.1)});` : ''}
tl.to('#veil',{opacity:.55,duration:.35},${f(B.cta)});
tl.set('#ctab',{opacity:1},${f(B.cta)});
tl.fromTo('#endocc',{yPercent:110},{yPercent:0,duration:.45,ease:'power4.out'},${f(B.cta + 0.05)});
tl.fromTo('#cta',{opacity:0,scale:.75},{opacity:1,scale:1,duration:.4,ease:'back.out(2)'},${f(B.cta + 0.2)});
${data.url ? `tl.fromTo('#url',{opacity:0},{opacity:.85,duration:.3},${f(B.cta + 0.35)});` : ''}
${creditLabel ? `tl.fromTo('#credit',{opacity:0},{opacity:.75,duration:.3},${f(B.cta + 0.45)});` : ''}
tl.set({}, {}, ${f(dur)});`;

const out = path.resolve(outDir);
const { total, src: copiedAs } = await project({
  here,
  out,
  inputDir,
  W,
  H,
  dur,
  title: `${data.brand.name} · ${data.occasion}`,
  css,
  body,
  script,
  images: img ? [img] : [],
  gsapPath: gsapArg,
});
await writeFile(
  path.join(out, 'offer.json'),
  JSON.stringify(
    {
      ...data,
      product: { ...data.product, image: copiedAs(img) || img },
      aspect,
      duration: dur,
      computed: { was: fmt.format(p.was), now: fmt.format(p.now), save: fmt.format(p.save), percentOff: p.percent },
    },
    null,
    2
  )
);
console.log(`OK ${data.brand.name} · ${data.product.name}: ${aspect}, ${total.toFixed(1)} s -> ${out}`);
