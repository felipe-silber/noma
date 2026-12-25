// Regenera icon.png e adaptive-icon.png a partir da geometria do wordmark (src/ui/Brand.tsx).
// Uso: node scripts/build-brand-icons.mjs
import { Resvg } from '@resvg/resvg-js';
import { writeFileSync } from 'node:fs';

const C = '#5d1223';
const BODY = (c) => `
<defs><mask id="b" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="200">
<rect width="600" height="200" fill="#fff"/><circle cx="248" cy="74" r="17" fill="#000"/>
<circle cx="233.5" cy="52.5" r="17" fill="#000"/><circle cx="211" cy="39" r="17" fill="#000"/></mask></defs>
<g fill="none" stroke="${c}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round">
<path d="M20 51V140M20 91A40 40 0 0 1 100 91V140"/>
<circle cx="192.5" cy="95.5" r="44.5" mask="url(#b)"/>
<circle cx="192.5" cy="95.5" r="15" fill="${c}" stroke="none"/>
<path d="M285 51V140M285 86A35 35 0 0 1 355 86V140M355 86A35 35 0 0 1 425 86V140"/>
<circle cx="517.5" cy="95.5" r="44.5"/><path d="M562 51V140"/></g>`;

function canvas(widthFrac, bg) {
  const S = 1024, w = S * widthFrac, h = (w * 126) / 582;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
${bg ? `<rect width="${S}" height="${S}" fill="${bg}"/>` : ''}
<svg x="${(S - w) / 2}" y="${(S - h) / 2}" width="${w}" height="${h}" viewBox="0 30 582 126">${BODY(C)}</svg></svg>`;
  return new Resvg(svg, { fitTo: { mode: 'width', value: S } }).render().asPng();
}

writeFileSync('assets/icon.png', canvas(0.91, '#ffffff'));
writeFileSync('assets/adaptive-icon.png', canvas(0.66, null));
console.log('ok');
