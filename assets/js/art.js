const palettes = {
  print: { bg: '#E7E0F6', ink: '#241C44', accent: '#5B4BE0', alt: '#D9512C', soft: '#CFC5EF', paper: '#F8F5FC' },
  money: { bg: '#EFE6D2', ink: '#3B2D14', accent: '#9A6A12', alt: '#1F7A5A', soft: '#DCCBA2', paper: '#FBF7ED' },
  software: { bg: '#DDE8EE', ink: '#162A33', accent: '#2E6F8F', alt: '#5B4BE0', soft: '#B8D1DC', paper: '#F5FAFC' },
  craft: { bg: '#E3EDE4', ink: '#1A3226', accent: '#1F7A5A', alt: '#C1543B', soft: '#C1D7C7', paper: '#F6FBF7' },
  practice: { bg: '#F1E1DC', ink: '#3A201B', accent: '#C1543B', alt: '#5B4BE0', soft: '#E1BFB5', paper: '#FCF5F2' }
};

function paletteFor(material) {
  return palettes[material.topic] || palettes.print;
}

function frame(id, p, label, sublabel) {
  return `
    <rect width="800" height="500" fill="${p.bg}"/>
    <rect width="800" height="500" fill="url(#dots-${id})" opacity=".55"/>
    <g fill="none" stroke="${p.ink}" stroke-opacity=".32" stroke-width="1">
      <path d="M18 52V18h34M748 18h34v34M782 448v34h-34M52 482H18v-34"/>
    </g>
    <rect x="34" y="34" width="732" height="432" fill="none" stroke="${p.ink}" stroke-opacity=".14"/>
    <g font-family="'JetBrains Mono', ui-monospace, monospace" fill="${p.ink}">
      <text x="52" y="66" font-size="11" letter-spacing="2.2">ARTIFLEX / ${label}</text>
      <text x="748" y="66" font-size="11" letter-spacing="1.8" text-anchor="end">${sublabel}</text>
      <text x="52" y="454" font-size="10" letter-spacing="1.6" opacity=".62">TECH LIBRARY / VERIFIED</text>
      <text x="748" y="454" font-size="10" letter-spacing="1.6" text-anchor="end" opacity=".62">REV. 2026</text>
    </g>`;
}

function defs(id, p) {
  return `
    <defs>
      <pattern id="dots-${id}" width="11" height="11" patternUnits="userSpaceOnUse">
        <circle cx="1.4" cy="1.4" r=".8" fill="${p.ink}" opacity=".16"/>
      </pattern>
      <pattern id="hatch-${id}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="8" stroke="${p.ink}" stroke-opacity=".25" stroke-width="1"/>
      </pattern>
    </defs>`;
}

const motifs = {
  plates(id, p) {
    return `
      <g>
        <circle cx="330" cy="248" r="138" fill="${p.accent}" opacity=".50"/>
        <circle cx="408" cy="212" r="138" fill="${p.alt}" opacity=".44"/>
        <circle cx="478" cy="262" r="138" fill="#E8B23A" opacity=".52"/>
        <circle cx="392" cy="300" r="138" fill="${p.ink}" opacity=".26"/>
        <circle cx="400" cy="250" r="196" fill="none" stroke="${p.ink}" stroke-opacity=".35" stroke-dasharray="4 7"/>
        <g stroke="${p.ink}" stroke-opacity=".55" stroke-width="1">
          <path d="M400 30v34M400 436v34M196 250h-34M638 250h-34"/>
          <circle cx="400" cy="250" r="10" fill="none"/>
          <path d="M390 250h20M400 240v20"/>
        </g>
        <g font-family="'JetBrains Mono', monospace" fill="${p.ink}">
          <text x="560" y="130" font-size="12" letter-spacing="3" opacity=".75">CMYK / 04</text>
          <text x="560" y="152" font-size="10" letter-spacing="1.5" opacity=".55">TAC ≤ 300%</text>
        </g>
      </g>`;
  },
  isometric(id, p) {
    return `
      <g>
        <polygon points="120,348 400,196 680,348 400,500" fill="${p.soft}" opacity=".85"/>
        <polygon points="290,236 520,236 566,302 336,302" fill="${p.paper}" stroke="${p.ink}" stroke-width="1.5"/>
        <polygon points="300,246 510,246 548,300 338,300" fill="${p.accent}" opacity=".58"/>
        <polygon points="336,302 566,302 540,336 310,336" fill="${p.paper}" stroke="${p.ink}" stroke-width="1"/>
        <polygon points="342,308 560,308 546,328 328,328" fill="#ffffff" opacity=".9"/>
        <path d="M272 222h280l60 92H332Z" fill="none" stroke="${p.ink}" stroke-width="1.4" stroke-dasharray="7 6"/>
        <g stroke="${p.ink}" stroke-width="1.2">
          <path d="M292 198v-26M292 185h96M520 198v-26M520 185h-96" stroke-opacity=".6"/>
          <path d="m282 172 10-10 10 10M510 172l10-10 10 10" fill="none" stroke-opacity=".6"/>
        </g>
        <text x="356" y="176" font-family="'JetBrains Mono', monospace" font-size="11" fill="${p.ink}" opacity=".75">2 мм</text>
        <g font-family="'JetBrains Mono', monospace" fill="${p.ink}">
          <text x="590" y="322" font-size="11" letter-spacing="1.6" opacity=".8">WHITE INK</text>
          <path d="M586 316c-22-10-44-8-58 4" fill="none" stroke="${p.ink}" stroke-opacity=".6" marker-end="url(#arrow-${id})"/>
          <text x="98" y="402" font-size="10" letter-spacing="1.6" opacity=".6">MOQ × LAYERS</text>
        </g>
        <defs>
          <marker id="arrow-${id}" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0l8 4-8 4z" fill="${p.ink}" opacity=".6"/>
          </marker>
        </defs>
      </g>`;
  },
  chart(id, p) {
    const bars = [92, 128, 108, 168, 146, 196, 224];
    return `
      <g>
        <g stroke="${p.ink}" stroke-opacity=".14">
          ${[130, 190, 250, 310, 370].map((y) => `<path d="M120 ${y}h560"/>`).join('')}
        </g>
        ${bars.map((h, i) => `<rect x="${140 + i * 78}" y="${400 - h}" width="38" height="${h}" rx="3" fill="${i === 5 ? p.accent : p.soft}" opacity="${i === 5 ? .95 : .9}"/>`).join('')}
        <path d="M159 318 237 284 315 296 393 244 471 258 549 206 627 182" fill="none" stroke="${p.alt}" stroke-width="2.4"/>
        ${[318, 284, 296, 244, 258, 206, 182].map((y, i) => `<circle cx="${159 + i * 78}" cy="${y}" r="4.5" fill="${p.paper}" stroke="${p.alt}" stroke-width="2"/>`).join('')}
        <text x="96" y="122" font-family="'Fraunces', Georgia, serif" font-size="58" fill="${p.accent}">₸</text>
        <g font-family="'JetBrains Mono', monospace" fill="${p.ink}">
          <text x="612" y="122" font-size="11" letter-spacing="1.8" text-anchor="end" opacity=".75">RATE / HOUR</text>
          <text x="612" y="142" font-size="10" letter-spacing="1.4" text-anchor="end" opacity=".5">TAX + COSTS + RESERVE</text>
          <text x="140" y="428" font-size="9" opacity=".55">Q1</text>
          <text x="607" y="428" font-size="9" opacity=".55" text-anchor="end">Q4</text>
        </g>
      </g>`;
  },
  document(id, p) {
    return `
      <g transform="rotate(-3 400 250)">
        <rect x="244" y="82" width="330" height="352" rx="4" fill="${p.paper}" stroke="${p.ink}" stroke-opacity=".6"/>
        <rect x="244" y="82" width="330" height="352" rx="4" fill="url(#hatch-${id})" opacity=".22"/>
        <g stroke="${p.ink}" stroke-opacity=".55">
          <path d="M276 130h180" stroke-width="6"/>
          <path d="M276 160h235" stroke-opacity=".25"/>
          <path d="M276 176h210" stroke-opacity=".25"/>
          <path d="M276 192h228" stroke-opacity=".25"/>
          <path d="M276 230h96" stroke-width="2"/>
          <path d="M276 246h238" stroke-opacity=".22"/>
          <path d="M276 262h214" stroke-opacity=".22"/>
          <path d="M276 300h110" stroke-width="2"/>
          <path d="M276 316h230" stroke-opacity=".22"/>
          <path d="M276 332h190" stroke-opacity=".22"/>
          <path d="M276 372h140" stroke-opacity=".4"/>
        </g>
        <circle cx="500" cy="352" r="52" fill="none" stroke="${p.alt}" stroke-width="2.5" opacity=".8"/>
        <circle cx="500" cy="352" r="43" fill="none" stroke="${p.alt}" stroke-width="1" opacity=".6" stroke-dasharray="3 4"/>
        <text x="500" y="348" font-family="'JetBrains Mono', monospace" font-size="16" letter-spacing="3" fill="${p.alt}" text-anchor="middle">NDA</text>
        <text x="500" y="366" font-family="'JetBrains Mono', monospace" font-size="8" letter-spacing="1.6" fill="${p.alt}" text-anchor="middle" opacity=".8">SIGNED</text>
        <path d="M322 64c0-12 18-16 24-4 5 10-4 19-13 17-8-2-7-14 3-16" fill="none" stroke="${p.ink}" stroke-width="2" opacity=".5"/>
      </g>
      <g font-family="'JetBrains Mono', monospace" fill="${p.ink}">
        <text x="600" y="148" font-size="11" letter-spacing="1.8" opacity=".7">7 CLAUSES</text>
        <text x="600" y="170" font-size="10" letter-spacing="1.4" opacity=".5">RIGHTS / REVISIONS</text>
      </g>`;
  },
  grid(id, p) {
    return `
      <g>
        <g stroke="${p.ink}" stroke-opacity=".13">
          ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M120 ${130 + i * 46}h540"/>`).join('')}
          ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<path d="M120 ${130 + i * 34.5}v276"/>`).join('')}
        </g>
        <rect x="120" y="214" width="540" height="46" fill="${p.soft}" opacity=".7"/>
        <rect x="120" y="260" width="540" height="46" fill="${p.accent}" opacity=".10"/>
        <g font-family="'JetBrains Mono', monospace" fill="${p.ink}">
          <text x="140" y="174" font-size="10" letter-spacing="1.4" opacity=".55">РЕЖИМ</text>
          <text x="420" y="174" font-size="10" letter-spacing="1.4" opacity=".55">СТАВКА</text>
          <text x="560" y="174" font-size="10" letter-spacing="1.4" opacity=".55">ЛИМИТ</text>
          <text x="140" y="242" font-size="11">САМОЗАНЯТОСТЬ</text>
          <text x="420" y="242" font-size="11">3%</text>
          <text x="560" y="242" font-size="11">ДА</text>
          <text x="140" y="288" font-size="11">ИП / УПРОЩЁНКА</text>
          <text x="420" y="288" font-size="11">4%</text>
          <text x="560" y="288" font-size="11">ДА</text>
          <text x="140" y="334" font-size="11">ТОО</text>
          <text x="420" y="334" font-size="11">20%</text>
          <text x="560" y="334" font-size="11">НЕТ</text>
        </g>
        <text x="566" y="126" font-family="'Fraunces', Georgia, serif" font-size="54" fill="${p.accent}">6%</text>
        <g font-family="'JetBrains Mono', monospace" fill="${p.ink}" opacity=".55">
          <text x="600" y="126" font-size="9" text-anchor="end">KZ</text>
          <text x="600" y="146" font-size="9" text-anchor="end">2026</text>
        </g>
      </g>`;
  },
  frames(id, p) {
    return `
      <g>
        <g transform="rotate(-6 340 250)">
          <rect x="160" y="138" width="240" height="220" rx="8" fill="${p.paper}" stroke="${p.ink}" stroke-opacity=".5"/>
          <rect x="180" y="158" width="200" height="120" rx="3" fill="${p.soft}"/>
          <path d="M196 254h72M196 270h110" stroke="${p.ink}" stroke-opacity=".35"/>
          <text x="180" y="310" font-family="'JetBrains Mono', monospace" font-size="10" fill="${p.ink}" letter-spacing="1.6">CASE 01</text>
        </g>
        <g transform="rotate(2 430 260)">
          <rect x="286" y="120" width="240" height="220" rx="8" fill="${p.paper}" stroke="${p.ink}" stroke-opacity=".55"/>
          <rect x="306" y="140" width="200" height="120" rx="3" fill="${p.accent}" opacity=".62"/>
          <circle cx="406" cy="200" r="34" fill="${p.paper}" opacity=".85"/>
          <path d="M322 236h72M322 252h110" stroke="${p.ink}" stroke-opacity=".35"/>
          <text x="306" y="292" font-family="'JetBrains Mono', monospace" font-size="10" fill="${p.ink}" letter-spacing="1.6">CASE 02</text>
        </g>
        <g transform="rotate(7 540 280)">
          <rect x="430" y="150" width="240" height="220" rx="8" fill="${p.paper}" stroke="${p.ink}" stroke-opacity=".5"/>
          <rect x="450" y="170" width="200" height="120" rx="3" fill="${p.soft}"/>
          <path d="M450 208h200M450 238h200M450 268h130" stroke="${p.ink}" stroke-opacity=".18"/>
          <text x="450" y="322" font-family="'JetBrains Mono', monospace" font-size="10" fill="${p.ink}" letter-spacing="1.6">CASE 03</text>
        </g>
        <path d="M596 382l30 52 8-20 20-8z" fill="${p.ink}" opacity=".8"/>
        <g font-family="'JetBrains Mono', monospace" fill="${p.ink}">
          <text x="120" y="420" font-size="10" letter-spacing="1.6" opacity=".6">TASK / LIMITS / RESULT</text>
        </g>
      </g>`;
  },
  wheel(id, p) {
    const colors = ['#E2503A', '#E07A2E', '#E8B23A', '#8FAE3C', '#2E8B62', '#257C8C', '#2E5FA3', '#4B4BB7', '#6B49B8', '#9A4AA8', '#C2478C', '#D34A63'];
    let wedges = '';
    colors.forEach((c, i) => {
      const a1 = (i / colors.length) * Math.PI * 2 - Math.PI / 2;
      const a2 = ((i + 1) / colors.length) * Math.PI * 2 - Math.PI / 2;
      const R = 168;
      const x1 = 400 + R * Math.cos(a1);
      const y1 = 246 + R * Math.sin(a1);
      const x2 = 400 + R * Math.cos(a2);
      const y2 = 246 + R * Math.sin(a2);
      wedges += `<path d="M400 246L${x1.toFixed(1)} ${y1.toFixed(1)}A${R} ${R} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}Z" fill="${c}" opacity=".72"/>`;
    });
    return `
      <g>
        ${wedges}
        <circle cx="400" cy="246" r="168" fill="url(#halo-${id})"/>
        <circle cx="400" cy="246" r="86" fill="${p.paper}"/>
        <circle cx="400" cy="246" r="168" fill="none" stroke="${p.ink}" stroke-opacity=".45" stroke-width="1.5"/>
        <circle cx="400" cy="246" r="196" fill="none" stroke="${p.ink}" stroke-opacity=".25" stroke-dasharray="4 8"/>
        <path d="M280 130 352 202" stroke="${p.ink}" stroke-width="2" marker-end="url(#arrow2-${id})" opacity=".8"/>
        <text x="400" y="238" text-anchor="middle" font-family="'Fraunces', Georgia, serif" font-size="30" fill="${p.ink}">light</text>
        <text x="400" y="262" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="9" letter-spacing="2" fill="${p.ink}" opacity=".6">SHADOW ≠ BLACK</text>
        <g font-family="'JetBrains Mono', monospace" fill="${p.ink}" opacity=".7">
          <text x="620" y="150" font-size="10" letter-spacing="1.6">KEY</text>
          <text x="620" y="168" font-size="10" letter-spacing="1.6">FILL</text>
          <text x="620" y="186" font-size="10" letter-spacing="1.6">ACCENT</text>
        </g>
        <defs>
          <radialGradient id="halo-${id}" cx="38%" cy="32%" r="70%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity=".55"/>
            <stop offset="55%" stop-color="#ffffff" stop-opacity="0"/>
            <stop offset="100%" stop-color="${p.ink}" stop-opacity=".28"/>
          </radialGradient>
          <marker id="arrow2-${id}" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0l8 4-8 4z" fill="${p.ink}"/>
          </marker>
        </defs>
      </g>`;
  },
  wave(id, p) {
    return `
      <g>
        <g stroke="${p.ink}" stroke-opacity=".12">
          <path d="M110 156h580M110 246h580M110 336h580"/>
        </g>
        <path d="M110 232c60-52 96 58 152 26s74-110 138-92 74 92 128 76 52-82 108-74" fill="none" stroke="${p.alt}" stroke-width="2" opacity=".5"/>
        <path d="M110 258c58-70 98 34 154-6s76-92 140-72 66 78 122 58 54-64 108-52" fill="none" stroke="${p.ink}" stroke-width="2.2" opacity=".75"/>
        <path d="M110 292c56-44 100 12 150-12s78-58 138-42 70 50 124 34 58-40 112-28" fill="none" stroke="${p.accent}" stroke-width="2" opacity=".55"/>
        <path d="M110 336h580" stroke="${p.accent}" stroke-width="2.5"/>
        <g font-family="'JetBrains Mono', monospace" fill="${p.ink}" opacity=".6">
          <text x="110" y="366" font-size="9">0h</text>
          <text x="290" y="366" font-size="9">24h</text>
          <text x="470" y="366" font-size="9">48h</text>
          <text x="668" y="366" font-size="9" text-anchor="end">72h</text>
        </g>
        <circle cx="690" cy="336" r="13" fill="${p.accent}"/>
        <path d="m684 336 4 4 7-8" fill="none" stroke="#fff" stroke-width="2"/>
        <text x="604" y="130" font-family="'JetBrains Mono', monospace" font-size="11" letter-spacing="1.6" fill="${p.ink}" opacity=".7">LOAD ↓ / HAND ↑</text>
      </g>`;
  },
  tablet(id, p) {
    return `
      <g>
        <rect x="258" y="52" width="296" height="396" rx="30" fill="${p.ink}"/>
        <rect x="276" y="70" width="260" height="360" rx="16" fill="${p.paper}"/>
        <rect x="276" y="70" width="260" height="360" rx="16" fill="url(#hatch-${id})" opacity=".12"/>
        <circle cx="352" cy="188" r="42" fill="${p.accent}" opacity=".75"/>
        <circle cx="404" cy="214" r="42" fill="${p.alt}" opacity=".6"/>
        <circle cx="374" cy="252" r="42" fill="#E8B23A" opacity=".65"/>
        <path d="M308 322c34-28 56 20 92-6s62 8 96-18" fill="none" stroke="${p.ink}" stroke-width="2.4" opacity=".7"/>
        <path d="M308 344c30-18 62 14 96-4" fill="none" stroke="${p.ink}" stroke-width="1.2" opacity=".35"/>
        <rect x="292" y="92" width="86" height="26" rx="13" fill="${p.accent}"/>
        <text x="335" y="109" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.4" fill="#fff" text-anchor="middle">300 DPI</text>
        <text x="510" y="110" font-family="'JetBrains Mono', monospace" font-size="10" fill="${p.ink}" opacity=".55" text-anchor="end">A6 / CMYK</text>
        <path d="M588 380l54-86 12 6-54 86z" fill="${p.ink}" opacity=".85"/>
        <path d="M594 390l44-70 10 6-44 70z" fill="${p.paper}" stroke="${p.ink}" stroke-opacity=".4"/>
        <g font-family="'JetBrains Mono', monospace" fill="${p.ink}" opacity=".62">
          <text x="120" y="150" font-size="10" letter-spacing="1.4">HAND</text>
          <text x="120" y="168" font-size="10" letter-spacing="1.4">→ PRINT</text>
        </g>
      </g>`;
  },
  panel(id, p) {
    return `
      <g>
        <rect x="206" y="76" width="388" height="348" rx="10" fill="${p.paper}" stroke="${p.ink}" stroke-opacity=".55"/>
        <rect x="206" y="76" width="388" height="40" rx="10" fill="${p.ink}" opacity=".9"/>
        <circle cx="228" cy="96" r="4" fill="${p.paper}" opacity=".7"/>
        <circle cx="242" cy="96" r="4" fill="${p.paper}" opacity=".5"/>
        <text x="270" y="100" font-family="'JetBrains Mono', monospace" font-size="9" letter-spacing="1.6" fill="${p.paper}" opacity=".8">PREFLIGHT / ACTIONS</text>
        <g font-family="'JetBrains Mono', monospace" fill="${p.ink}">
          <text x="228" y="150" font-size="10" letter-spacing="1.4" opacity=".55">LAYERS</text>
          <rect x="228" y="164" width="12" height="12" rx="2" fill="${p.accent}"/>
          <text x="252" y="175" font-size="11">overprint / text</text>
          <rect x="228" y="194" width="12" height="12" rx="2" fill="${p.paper}" stroke="${p.ink}" stroke-opacity=".4"/>
          <text x="252" y="205" font-size="11">cut contour</text>
          <rect x="228" y="224" width="12" height="12" rx="2" fill="${p.paper}" stroke="${p.ink}" stroke-opacity=".4"/>
          <text x="252" y="235" font-size="11">white ink</text>
        </g>
        <rect x="228" y="268" width="220" height="1" fill="${p.ink}" opacity=".18"/>
        <rect x="228" y="292" width="140" height="34" rx="17" fill="${p.accent}" opacity=".18"/>
        <circle cx="262" cy="309" r="13" fill="${p.accent}"/>
        <text x="292" y="314" font-family="'JetBrains Mono', monospace" font-size="10" fill="${p.ink}">TAC CHECK</text>
        <rect x="228" y="346" width="220" height="6" rx="3" fill="${p.ink}" opacity=".12"/>
        <rect x="228" y="346" width="168" height="6" rx="3" fill="${p.accent}"/>
        <text x="228" y="378" font-family="'JetBrains Mono', monospace" font-size="9" fill="${p.ink}" opacity=".55">268% / 300%</text>
        <g>
          <rect x="506" y="150" width="72" height="72" fill="url(#hatch-${id})" stroke="${p.ink}" stroke-opacity=".35"/>
          <rect x="506" y="238" width="72" height="72" fill="${p.soft}" stroke="${p.ink}" stroke-opacity=".35"/>
          <text x="542" y="334" font-family="'JetBrains Mono', monospace" font-size="9" fill="${p.ink}" text-anchor="middle" opacity=".55">PLATES</text>
        </g>
      </g>`;
  }
};

export function coverSvg(material, opts = {}) {
  const p = paletteFor(material);
  const id = `c-${material.id}`;
  const motif = motifs[material.coverMotif] || motifs.plates;
  const code = String(material.id).slice(0, 12).toUpperCase();
  const label = opts.label || material.subtopic.toUpperCase();
  return `<svg class="cover-svg" viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeAttr(material.title)}">
    <title>${escapeXml(material.title)}</title>
    ${defs(id, p)}
    ${frame(id, p, code, label)}
    ${motif(id, p)}
  </svg>`;
}

export function packCoverSvg(pack) {
  const p = pack.motif === 'money' ? palettes.money : palettes.print;
  const id = `p-${pack.id}`;
  const title = pack.motif === 'money' ? 'FREELANCE KIT' : 'PRINT KIT';
  const cards = pack.materialIds.map((mid, i) => {
    const x = 150 + i * 56;
    const y = 132 + i * 22;
    return `<g transform="rotate(${(i - 1.5) * 3} ${x + 130} ${y + 100})">
      <rect x="${x}" y="${y}" width="250" height="170" rx="8" fill="${p.paper}" stroke="${p.ink}" stroke-opacity=".45"/>
      <rect x="${x + 16}" y="${y + 16}" width="218" height="94" rx="4" fill="${[p.accent, p.alt, p.soft, p.ink][i % 4]}" opacity="${i % 2 ? .55 : .8}"/>
      <text x="${x + 16}" y="${y + 136}" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.6" fill="${p.ink}" opacity=".7">MATERIAL 0${i + 1}</text>
      <text x="${x + 16}" y="${y + 154}" font-family="'JetBrains Mono', monospace" font-size="8" letter-spacing="1.2" fill="${p.ink}" opacity=".45">${String(pack.materialIds[i]).toUpperCase().slice(0, 18)}</text>
    </g>`;
  }).join('');
  return `<svg class="cover-svg" viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeAttr(pack.title)}">
    <title>${escapeXml(pack.title)}</title>
    <defs>
      <pattern id="dots-${id}" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="1.4" cy="1.4" r=".8" fill="${p.ink}" opacity=".14"/></pattern>
    </defs>
    <rect width="800" height="500" fill="${p.bg}"/>
    <rect width="800" height="500" fill="url(#dots-${id})" opacity=".5"/>
    <rect x="34" y="34" width="732" height="432" fill="none" stroke="${p.ink}" stroke-opacity=".16"/>
    <g fill="none" stroke="${p.ink}" stroke-opacity=".3"><path d="M18 52V18h34M748 18h34v34M782 448v34h-34M52 482H18v-34"/></g>
    <text x="52" y="66" font-family="'JetBrains Mono', monospace" font-size="11" letter-spacing="2.2" fill="${p.ink}">ARTIFLEX / ${title}</text>
    <text x="748" y="66" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.6" text-anchor="end" fill="${p.ink}" opacity=".6">${pack.materialIds.length} МАТЕРИАЛА</text>
    ${cards}
    <g font-family="'JetBrains Mono', monospace" fill="${p.ink}">
      <text x="52" y="442" font-size="10" letter-spacing="1.6" opacity=".6">PROCESS KIT / ${pack.filesCount} FILES</text>
      <text x="748" y="442" font-size="10" letter-spacing="1.6" text-anchor="end" opacity=".6">VERIFIED</text>
    </g>
  </svg>`;
}

export function avatarSvg(author) {
  const initials = author.name
    .replace(/\./g, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('');
  return `<svg class="avatar-svg" viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeAttr(author.name)}">
    <rect width="160" height="160" rx="34" fill="${author.accent}"/>
    <g fill="none" stroke="#ffffff" stroke-opacity=".32">
      <circle cx="130" cy="30" r="46"/>
      <circle cx="26" cy="136" r="54"/>
      <path d="M-10 96c40-26 80 12 180-20" stroke-width="1.4"/>
      <path d="M-10 118c40-26 80 12 180-20" stroke-width="1.4"/>
    </g>
    <g fill="#ffffff" opacity=".18">
      <circle cx="28" cy="34" r="4"/><circle cx="44" cy="34" r="4"/><circle cx="60" cy="34" r="4"/>
      <circle cx="28" cy="50" r="4"/><circle cx="44" cy="50" r="4"/><circle cx="60" cy="50" r="4"/>
    </g>
    <text x="80" y="96" text-anchor="middle" font-family="'Fraunces', Georgia, serif" font-size="54" font-weight="500" fill="#ffffff">${escapeXml(initials)}</text>
  </svg>`;
}

export function logoSvg(size = 34) {
  return `<svg viewBox="0 0 40 40" width="${size}" height="${size}" fill="none" aria-hidden="true">
    <rect x="3.5" y="3.5" width="33" height="33" rx="8" stroke="currentColor" stroke-opacity=".5"/>
    <path d="M11 30 20 11l9 19" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M15.2 23h9.6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="20" cy="5.5" r="1.4" fill="currentColor"/>
    <path d="M5.5 13h3M5.5 27h3M31.5 13h3M31.5 27h3" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-opacity=".7"/>
  </svg>`;
}

function escapeXml(s) {
  return String(s).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
}
function escapeAttr(s) {
  return escapeXml(s);
}
