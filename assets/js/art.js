export function avatarSvg(author) {
  const initials = author.name
    .replace(/\./g, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('');
  return `<svg class="avatar-svg" viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeAttr(author.name)}">
    <rect width="160" height="160" rx="40" fill="${author.accent}"/>
    <text x="80" y="101" text-anchor="middle" font-family="'Manrope', sans-serif" font-size="54" font-weight="700" fill="#ffffff">${escapeXml(initials)}</text>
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
