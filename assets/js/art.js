export function avatarSvg(author) {
  const initials = author.name
    .replace(/\./g, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return `<svg class="avatar-svg" viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeAttr(author.name)}">
    <rect width="160" height="160" rx="40" fill="${author.accent}"/>
    <text x="80" y="101" text-anchor="middle" font-family="'Manrope', sans-serif" font-size="54" font-weight="700" fill="#ffffff">${escapeXml(initials)}</text>
  </svg>`;
}

const coverThemes = {
  print: { bg: '#221a38', bg2: '#111014', accent: '#8b5cf6', soft: '#5b21b6', ink: '#ede9fe' },
  money: { bg: '#261b3d', bg2: '#121016', accent: '#a78bfa', soft: '#6d28d9', ink: '#f5f3ff' },
  software: { bg: '#1c1938', bg2: '#0f0f14', accent: '#818cf8', soft: '#4338ca', ink: '#eef2ff' },
  craft: { bg: '#291a40', bg2: '#121016', accent: '#c084fc', soft: '#7e22ce', ink: '#faf5ff' },
  practice: { bg: '#231a37', bg2: '#111014', accent: '#7c3aed', soft: '#4c1d95', ink: '#f5f3ff' }
};

function coverMotif(name, p) {
  switch (name) {
    case 'isometric':
      return `
        <polygon points="310,320 450,230 590,320 450,410" fill="${p.soft}" fill-opacity=".45"/>
        <polygon points="350,312 450,252 550,312 450,372" fill="${p.accent}" fill-opacity=".38"/>
        <path d="M310 320v36l140 90 140-90v-36" fill="none" stroke="${p.ink}" stroke-opacity=".26"/>`;
    case 'tablet':
      return `
        <g transform="rotate(-7 450 250)" fill="none">
          <rect x="318" y="152" width="264" height="196" rx="22" fill="${p.soft}" fill-opacity=".4" stroke="${p.ink}" stroke-opacity=".28"/>
          <rect x="342" y="176" width="216" height="148" rx="12" stroke="${p.accent}" stroke-opacity=".75"/>
          <circle cx="450" cy="250" r="34" fill="${p.accent}" fill-opacity=".28" stroke="${p.accent}" stroke-opacity=".65"/>
          <path d="M416 250h68M450 216v68" stroke="${p.accent}" stroke-opacity=".55"/>
        </g>`;
    case 'chart': {
      const bars = [120, 168, 142, 208, 186, 246];
      return `
        <path d="M300 414h360" stroke="${p.ink}" stroke-opacity=".2"/>
        ${bars.map((h, i) => `<rect x="${318 + i * 54}" y="${404 - h}" width="30" height="${h}" rx="4" fill="${i === 5 ? p.accent : p.soft}" fill-opacity="${i === 5 ? '.75' : '.55'}"/>`).join('')}
        <path d="M333 316 387 286 441 298 495 252 549 266 603 214" fill="none" stroke="${p.accent}" stroke-width="2.4" stroke-opacity=".85"/>`;
    }
    case 'document':
      return `
        <g transform="rotate(-4 450 250)">
          <rect x="352" y="120" width="228" height="278" rx="6" fill="${p.soft}" fill-opacity=".28" stroke="${p.ink}" stroke-opacity=".28"/>
          ${[166, 194, 222, 250, 278].map((y, i) => `<path d="M382 ${y}h${i === 0 ? 120 : 168}" stroke="${p.ink}" stroke-opacity="${i === 0 ? '.5' : '.2'}" stroke-width="${i === 0 ? 3 : 1}"/>`).join('')}
          <circle cx="520" cy="330" r="42" fill="none" stroke="${p.accent}" stroke-opacity=".75"/>
          <circle cx="520" cy="330" r="31" fill="none" stroke="${p.accent}" stroke-opacity=".45" stroke-dasharray="2 5"/>
        </g>`;
    case 'grid':
      return `
        <g stroke="${p.ink}" stroke-opacity=".12">
          ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M300 ${136 + i * 45}h360"/>`).join('')}
          ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M300 ${136 + i * 60}v270"/>`).join('')}
        </g>
        <rect x="420" y="226" width="120" height="90" fill="${p.accent}" fill-opacity=".16" stroke="${p.accent}" stroke-opacity=".6"/>
        <rect x="300" y="136" width="360" height="270" fill="none" stroke="${p.ink}" stroke-opacity=".18"/>`;
    case 'frames':
      return `
        <rect x="330" y="150" width="250" height="200" rx="16" fill="none" stroke="${p.accent}" stroke-opacity=".45"/>
        <rect x="368" y="184" width="250" height="200" rx="16" fill="${p.soft}" fill-opacity=".18" stroke="${p.ink}" stroke-opacity=".26"/>
        <rect x="406" y="218" width="250" height="200" rx="16" fill="${p.accent}" fill-opacity=".12" stroke="${p.accent}" stroke-opacity=".7"/>`;
    case 'wheel': {
      const spokes = Array.from({ length: 12 }, (_, i) => {
        const a = (Math.PI / 6) * i;
        return `<path d="M${450 + Math.cos(a) * 26} ${250 + Math.sin(a) * 26}L${450 + Math.cos(a) * 118} ${250 + Math.sin(a) * 118}" stroke="${p.ink}" stroke-opacity=".22"/>`;
      }).join('');
      return `
        <circle cx="450" cy="250" r="120" fill="none" stroke="${p.ink}" stroke-opacity=".26"/>
        <circle cx="450" cy="250" r="72" fill="${p.soft}" fill-opacity=".35"/>
        ${spokes}
        <circle cx="450" cy="250" r="17" fill="${p.accent}" fill-opacity=".7"/>`;
    }
    case 'wave':
      return `
        <path d="M280 300c70-86 150 86 220 0s150 86 220 0" fill="none" stroke="${p.accent}" stroke-width="2.6" stroke-opacity=".7"/>
        <path d="M280 340c70-86 150 86 220 0s150 86 220 0" fill="none" stroke="${p.ink}" stroke-opacity=".2"/>
        <path d="M280 260c70-86 150 86 220 0s150 86 220 0" fill="none" stroke="${p.soft}" stroke-opacity=".6"/>`;
    case 'panel':
      return `
        <rect x="330" y="150" width="220" height="230" rx="18" fill="${p.soft}" fill-opacity=".32" stroke="${p.ink}" stroke-opacity=".24"/>
        <rect x="378" y="190" width="220" height="230" rx="18" fill="${p.accent}" fill-opacity=".16" stroke="${p.accent}" stroke-opacity=".55"/>
        <rect x="426" y="230" width="220" height="230" rx="18" fill="${p.bg2}" fill-opacity=".55" stroke="${p.ink}" stroke-opacity=".22"/>`;
    default:
      return `
        <circle cx="430" cy="250" r="118" fill="${p.accent}" fill-opacity=".26"/>
        <circle cx="362" cy="292" r="118" fill="${p.soft}" fill-opacity=".5"/>
        <circle cx="482" cy="300" r="96" fill="${p.accent}" fill-opacity=".16"/>
        <circle cx="430" cy="258" r="156" fill="none" stroke="${p.ink}" stroke-opacity=".2" stroke-dasharray="3 9"/>
        <path d="M430 66v44M430 396v44M252 250h-44M608 250h44" stroke="${p.ink}" stroke-opacity=".28"/>`;
  }
}

export function materialCoverSvg(material, topic) {
  const p = coverThemes[material.topic] || coverThemes.print;
  const id = String(material.id).replace(/[^a-z0-9-]/gi, '');
  const label = topic ? topic.short : 'Материал';
  return `<svg class="cover-svg" viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Обложка: ${escapeAttr(material.title)}" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="cover-${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${p.bg}"/>
        <stop offset="1" stop-color="${p.bg2}"/>
      </linearGradient>
      <pattern id="dots-${id}" width="12" height="12" patternUnits="userSpaceOnUse">
        <circle cx="1.4" cy="1.4" r=".9" fill="${p.ink}" fill-opacity=".1"/>
      </pattern>
    </defs>
    <rect width="800" height="500" fill="url(#cover-${id})"/>
    <rect width="800" height="500" fill="url(#dots-${id})"/>
    ${coverMotif(material.coverMotif, p)}
    <g fill="none" stroke="${p.ink}" stroke-opacity=".22">
      <path d="M18 50V18h32M750 18h32v32M782 450v32h-32M50 482H18v-32"/>
    </g>
    <g font-family="'JetBrains Mono', ui-monospace, monospace" fill="${p.ink}">
      <text x="48" y="56" font-size="11" letter-spacing="2.4" fill-opacity=".7">ARTIFLEX / ${escapeXml(label.toUpperCase())}</text>
      <text x="752" y="456" font-size="10" letter-spacing="1.8" text-anchor="end" fill-opacity=".4">2026</text>
    </g>
  </svg>`;
}

export function logoSvg(size = 34) {
  return `<svg viewBox="0 0 40 40" width="${size}" height="${size}" fill="none" aria-hidden="true">
    <rect width="40" height="40" rx="10" fill="#8b5cf6"/>
    <path d="M11 30 20 10l9 20" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M15 23h10" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`;
}

function escapeXml(s) {
  return String(s).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
}
function escapeAttr(s) {
  return escapeXml(s);
}
