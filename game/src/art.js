// Starforge Duels — hand-drawn inline SVG art: a bold sigil for every card
// and a medallion portrait for every duellist. No image files, no network;
// everything recolours from the card's suit via currentColor.

const SIGILS = {
  flame: '<path d="M50 6 C58 26 78 34 78 58 a28 28 0 1 1 -56 0 C22 38 40 30 44 14 c4 8 8 12 12 14 C52 20 50 12 50 6Z"/><path d="M50 44 c6 8 12 12 12 20 a12 12 0 1 1 -24 0 c0-8 6-12 12-20Z" fill="#fff3d6" opacity=".85"/>',
  lance: '<path d="M50 4 L60 34 L54 34 L54 78 L64 92 L50 84 L36 92 L46 78 L46 34 L40 34Z"/><circle cx="50" cy="46" r="6" fill="#fff3d6"/>',
  wing: '<path d="M8 62 C26 30 52 14 92 8 C84 30 74 44 58 52 C72 52 82 56 90 62 C70 76 40 80 8 62Z"/><path d="M20 70 C40 60 62 60 84 70 C64 84 38 84 20 70Z" opacity=".65"/>',
  sword: '<path d="M50 4 L58 16 L56 58 L66 58 L66 68 L56 68 L56 84 L62 96 L50 90 L38 96 L44 84 L44 68 L34 68 L34 58 L44 58 L42 16Z"/>',
  mount: '<path d="M6 88 L38 30 L50 48 L62 22 L94 88Z"/><path d="M62 22 L72 40 L62 46 L54 38Z" fill="#fff3d6" opacity=".8"/>',
  bolt: '<path d="M56 4 L20 56 L44 56 L36 96 L80 40 L54 40Z"/>',
  drop: '<path d="M50 6 C62 30 80 44 80 64 a30 30 0 1 1 -60 0 C20 44 38 30 50 6Z"/><ellipse cx="38" cy="64" rx="7" ry="11" fill="#e8fbff" opacity=".75"/>',
  shell: '<path d="M50 12 a38 38 0 0 1 38 38 L50 88 L12 50 a38 38 0 0 1 38-38Z"/><path d="M50 26 a24 24 0 0 1 24 24 L50 74 L26 50 a24 24 0 0 1 24-24Z" fill="#e8fbff" opacity=".55"/>',
  eye: '<path d="M4 50 C24 22 76 22 96 50 C76 78 24 78 4 50Z"/><circle cx="50" cy="50" r="17" fill="#0b2233"/><circle cx="50" cy="50" r="8" fill="#e8fbff"/>',
  wave: '<path d="M4 66 C20 40 36 40 50 58 C64 40 82 38 96 56 L96 72 C82 56 66 56 52 72 C38 56 20 56 4 74Z"/><path d="M4 44 C20 18 38 18 52 36 C66 18 84 18 96 34 L96 48 C82 32 66 34 52 50 C38 34 20 34 4 50Z" opacity=".6"/>',
  sun: '<circle cx="50" cy="50" r="20"/><g stroke="currentColor" stroke-width="7" stroke-linecap="round"><path d="M50 6v14M50 80v14M6 50h14M80 50h14M19 19l10 10M71 71l10 10M81 19L71 29M29 71L19 81"/></g>',
  leaf: '<path d="M84 14 C44 16 18 42 16 84 C58 82 84 56 84 14Z"/><path d="M24 76 C40 52 58 36 78 24" stroke="#eaffea" stroke-width="5" fill="none" stroke-linecap="round"/>',
  thorn: '<path d="M50 96 C46 64 46 34 50 6 C54 34 54 64 50 96Z"/><path d="M50 62 C34 58 22 46 18 30 C34 34 46 44 50 62Z"/><path d="M50 44 C66 40 78 28 82 12 C66 16 54 26 50 44Z"/>',
  tree: '<path d="M50 6 L76 44 L62 44 L84 74 L16 74 L38 44 L24 44Z"/><rect x="44" y="74" width="12" height="20" rx="3"/>',
  oak: '<circle cx="50" cy="38" r="30"/><circle cx="26" cy="52" r="18" opacity=".8"/><circle cx="74" cy="52" r="18" opacity=".8"/><path d="M44 60 h12 l4 34 H40Z"/>',
  vine: '<path d="M14 90 C14 50 50 66 50 38 C50 16 78 22 84 8" stroke="currentColor" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="30" cy="66" r="10"/><circle cx="66" cy="34" r="10"/><circle cx="50" cy="52" r="8" opacity=".7"/>',
  comet: '<circle cx="68" cy="34" r="17"/><path d="M56 44 L10 88 L34 84 L24 96 L62 56Z" opacity=".75"/><path d="M48 30 L8 44 L44 46Z" opacity=".5"/>',
  moon: '<path d="M66 8 a42 42 0 1 0 26 66 A34 34 0 0 1 66 8Z"/><path d="M74 22 l4 10 10 1 -8 7 2 10 -9-6 -9 6 2-10 -8-7 10-1Z" fill="#fff7d6"/>',
  scales: '<path d="M50 8 v64 M22 22 h56" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M22 22 L8 52 a16 9 0 0 0 28 0Z"/><path d="M78 22 L64 52 a16 9 0 0 0 28 0Z"/><rect x="34" y="80" width="32" height="9" rx="4"/><circle cx="50" cy="14" r="7"/>',
  nova: '<path d="M50 2 L59 38 L96 30 L64 50 L96 72 L59 62 L50 98 L41 62 L4 72 L36 50 L4 30 L41 38Z"/><circle cx="50" cy="50" r="11" fill="#fff7d6"/>',
  fall: '<g><path d="M28 8 l4 12 12 1 -10 8 3 12 -10-7 -10 7 3-12 -10-8 12-1Z"/><path d="M72 34 l3 10 10 1 -8 6 2 10 -8-6 -8 6 2-10 -8-6 10-1Z" opacity=".8"/><path d="M46 62 l3 10 10 1 -8 6 2 10 -8-6 -8 6 2-10 -8-6 10-1Z" opacity=".65"/></g>',
};

export function sigilSvg(name) {
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${SIGILS[name] || SIGILS.nova}</svg>`;
}

// Medallion portraits: layered shapes, one silhouette per duellist.
const PORTRAITS = {
  player: `<circle cx="50" cy="38" r="20" fill="#f2c79b"/><path d="M18 96 C22 68 38 60 50 60 C62 60 78 68 82 96Z" fill="#2e6f8e"/>
    <path d="M30 34 C34 14 66 14 70 34 L62 26 C54 20 46 20 38 26Z" fill="#3a2a1c"/>
    <path d="M50 64 l5 10 11 1 -8 7 2 11 -10-6 -10 6 2-11 -8-7 11-1Z" fill="#ffd76a"/>`,
  mira: `<circle cx="50" cy="38" r="20" fill="#e8a87c"/><path d="M18 96 C22 68 38 60 50 60 C62 60 78 68 82 96Z" fill="#8e3b1c"/>
    <path d="M28 44 C24 16 76 16 72 44 L64 30 C56 22 44 22 36 30Z" fill="#5a2410"/>
    <path d="M50 62 c5 8 10 11 10 17 a10 10 0 1 1 -20 0 c0-6 5-9 10-17Z" fill="#ffb03c"/>`,
  corvin: `<circle cx="50" cy="38" r="20" fill="#c9d6e8"/><path d="M18 96 C22 68 38 60 50 60 C62 60 78 68 82 96Z" fill="#143d5c"/>
    <path d="M28 40 L50 12 L72 40 L62 30 L50 40 L38 30Z" fill="#0d2438"/>
    <path d="M28 82 C40 70 52 70 62 80 C72 70 80 72 86 78 L86 88 C74 78 62 80 52 90 C42 80 32 80 22 88 L22 78Z" fill="#39c2d7"/>`,
  seraphine: `<circle cx="50" cy="40" r="19" fill="#e6cdea"/><path d="M16 96 C20 66 38 58 50 58 C62 58 80 66 84 96Z" fill="#3b1a63"/>
    <path d="M30 30 L38 10 L47 26 L54 6 L61 26 L70 12 L70 34 C60 24 40 24 30 34Z" fill="#ffd76a"/>
    <path d="M50 64 l4 9 10 1 -7 6 2 10 -9-5 -9 5 2-10 -7-6 10-1Z" fill="#c792ff"/>`,
};

export function portraitSvg(id) {
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${PORTRAITS[id] || PORTRAITS.player}</svg>`;
}

// A decorative fan of card backs for the title screen.
export function cardBackSvg(suitGlyph) {
  return `<svg viewBox="0 0 100 140" aria-hidden="true">
    <rect x="4" y="4" width="92" height="132" rx="10" fill="none" stroke="rgba(255,215,106,.65)" stroke-width="2"/>
    <rect x="13" y="13" width="74" height="114" rx="7" fill="none" stroke="rgba(255,255,255,.28)"/>
    <text x="50" y="82" text-anchor="middle" font-size="42" fill="rgba(255,215,106,.9)">${suitGlyph}</text>
  </svg>`;
}
