// Starforge Duels — card pool, suits, lanes and the Ashen Court ladder.
// Every name, creature and rule here is original to this game.
//
// Suits are the four forges of the court:
//   Flame  — aggression, Spark (damage when played), Pierce
//   Tide   — card draw, Ward (negates the first hit), healing spells
//   Thorn  — Guard walls, Bloom (heals your hero), Venom
//   Star   — expensive finishers, Frenzy, board-wide spells
//
// A card is { id, name, suit, cost, atk, hp, rarity, kw, text, sigil }
// Spells have atk/hp null and a `spell` effect key instead of a body.

export const SUITS = {
  flame: { label: 'Flame', glyph: '▲', hue: '#ff7a3c', deep: '#7a1f08' },
  tide:  { label: 'Tide',  glyph: '●', hue: '#39c2d7', deep: '#0a3d52' },
  thorn: { label: 'Thorn', glyph: '◆', hue: '#7ed957', deep: '#1d4a14' },
  star:  { label: 'Star',  glyph: '★', hue: '#c792ff', deep: '#3b1a63' },
};

export const CARDS = [
  // ---- Flame -------------------------------------------------------------
  { id: 'cinder-imp',    name: 'Cinder Imp',      suit: 'flame', cost: 1, atk: 2, hp: 1, rarity: 'common', kw: [],            sigil: 'flame',  text: 'A grin made of sparks.' },
  { id: 'ember-lancer',  name: 'Ember Lancer',    suit: 'flame', cost: 2, atk: 3, hp: 2, rarity: 'common', kw: ['pierce'],    sigil: 'lance',  text: 'Excess damage strikes the hero.' },
  { id: 'ashwing',       name: 'Ashwing Drake',   suit: 'flame', cost: 4, atk: 5, hp: 4, rarity: 'rare',   kw: ['spark2'],    sigil: 'wing',   text: 'Deal 2 to the foe across its lane.' },
  { id: 'pyre-knight',   name: 'Pyre Knight',     suit: 'flame', cost: 5, atk: 6, hp: 5, rarity: 'rare',   kw: ['pierce'],    sigil: 'sword',  text: 'Her lance never cools.' },
  { id: 'magma-colossus',name: 'Magma Colossus',  suit: 'flame', cost: 8, atk: 9, hp: 9, rarity: 'epic',   kw: ['spark3'],    sigil: 'mount',  text: 'The mountain stands up.' },
  { id: 'kindling-bolt', name: 'Kindling Bolt',   suit: 'flame', cost: 2, atk: null, hp: null, rarity: 'common', kw: [], sigil: 'bolt', spell: 'bolt3', text: 'Deal 3 damage to the enemy hero.' },

  // ---- Tide --------------------------------------------------------------
  { id: 'mist-sprite',   name: 'Mist Sprite',     suit: 'tide', cost: 1, atk: 1, hp: 2, rarity: 'common', kw: ['draw'],      sigil: 'drop',   text: 'Draw a card when played.' },
  { id: 'pearl-warden',  name: 'Pearl Warden',    suit: 'tide', cost: 3, atk: 2, hp: 5, rarity: 'common', kw: ['guard', 'ward'], sigil: 'shell', text: 'Negates the first hit it takes.' },
  { id: 'riptide-seer',  name: 'Riptide Seer',    suit: 'tide', cost: 3, atk: 3, hp: 3, rarity: 'rare',   kw: ['draw'],      sigil: 'eye',    text: 'Draw a card. She reads the undertow.' },
  { id: 'leviathan-calf',name: 'Leviathan Calf',  suit: 'tide', cost: 6, atk: 6, hp: 8, rarity: 'epic',   kw: ['ward'],      sigil: 'wave',   text: 'Still growing. Still enormous.' },
  { id: 'second-dawn',   name: 'Second Dawn',     suit: 'tide', cost: 3, atk: null, hp: null, rarity: 'rare', kw: [], sigil: 'sun', spell: 'heal7draw', text: 'Restore 7 to your hero, draw a card.' },

  // ---- Thorn -------------------------------------------------------------
  { id: 'briar-squire',  name: 'Briar Squire',    suit: 'thorn', cost: 1, atk: 1, hp: 3, rarity: 'common', kw: ['guard'],     sigil: 'leaf',   text: 'Attackers must strike Guards first.' },
  { id: 'thorn-venomist',name: 'Thorn Venomist',  suit: 'thorn', cost: 2, atk: 1, hp: 3, rarity: 'rare',   kw: ['venom'],     sigil: 'thorn',  text: 'Destroys any creature it damages.' },
  { id: 'grove-mother',  name: 'Grove Mother',    suit: 'thorn', cost: 4, atk: 3, hp: 6, rarity: 'rare',   kw: ['bloom2'],    sigil: 'tree',   text: 'Restore 2 to your hero each turn.' },
  { id: 'elder-oakheart',name: 'Elder Oakheart',  suit: 'thorn', cost: 7, atk: 5, hp: 11, rarity: 'epic',  kw: ['guard', 'bloom2'], sigil: 'oak', text: 'Older than the court itself.' },
  { id: 'wild-overgrowth',name: 'Wild Overgrowth',suit: 'thorn', cost: 4, atk: null, hp: null, rarity: 'rare', kw: [], sigil: 'vine', spell: 'buffAll', text: 'Your creatures gain +2/+2.' },

  // ---- Star --------------------------------------------------------------
  { id: 'comet-dancer',  name: 'Comet Dancer',    suit: 'star', cost: 2, atk: 3, hp: 2, rarity: 'common', kw: [],            sigil: 'comet',  text: 'She arrives before her shadow.' },
  { id: 'void-duelist',  name: 'Void Duelist',    suit: 'star', cost: 4, atk: 4, hp: 4, rarity: 'rare',   kw: ['frenzy'],    sigil: 'moon',   text: 'Attacks twice each combat.' },
  { id: 'astral-judge',  name: 'Astral Judge',    suit: 'star', cost: 6, atk: 7, hp: 6, rarity: 'epic',   kw: ['pierce', 'ward'], sigil: 'scales', text: 'The verdict is final.' },
  { id: 'nova-herald',   name: 'Nova Herald',     suit: 'star', cost: 9, atk: 10, hp: 10, rarity: 'legendary', kw: ['spark3', 'pierce'], sigil: 'nova', text: 'Dawn, weaponised.' },
  { id: 'starfall',      name: 'Starfall',        suit: 'star', cost: 5, atk: null, hp: null, rarity: 'epic', kw: [], sigil: 'fall', spell: 'starfall', text: 'Deal 3 damage to every enemy creature.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// The player's 26-card duelling deck: a curve of cheap openers, mid-game
// keyword bodies and two finishers, with one spell per suit.
export const PLAYER_DECK = [
  'cinder-imp', 'cinder-imp', 'mist-sprite', 'briar-squire',
  'ember-lancer', 'ember-lancer', 'thorn-venomist', 'comet-dancer', 'kindling-bolt',
  'pearl-warden', 'riptide-seer', 'second-dawn',
  'ashwing', 'grove-mother', 'void-duelist', 'wild-overgrowth',
  'pyre-knight', 'starfall',
  'leviathan-calf', 'astral-judge',
  'elder-oakheart',
  'magma-colossus',
  'nova-herald',
  'ashwing', 'grove-mother', 'riptide-seer',
];

// The three lanes of the forge-table. Each lane blesses whoever stands in it,
// so placement is a decision, not a formality.
export const LANES = [
  { id: 'ember', name: 'Ember Lane', icon: '▲', bonus: '+1 attack',        tint: '#ff7a3c' },
  { id: 'tide',  name: 'Tide Lane',  icon: '●', bonus: 'Ward each round',  tint: '#39c2d7' },
  { id: 'grove', name: 'Grove Lane', icon: '◆', bonus: 'Bloom 1 each turn', tint: '#7ed957' },
];

// The Ashen Court ladder: three duels, rising hero health, sharper decks,
// and an AI that plays more of its hand each round.
export const OPPONENTS = [
  {
    id: 'mira', name: 'Mira the Novice', title: 'First Duel · Keeper of Cinders',
    hp: 22, emberBonus: 0, playsPerTurn: 2, portrait: 'mira', accent: '#ffb03c',
    taunt: '“Mind the sparks, challenger. They bite.”',
    deck: ['cinder-imp', 'cinder-imp', 'mist-sprite', 'briar-squire', 'ember-lancer',
      'comet-dancer', 'thorn-venomist', 'kindling-bolt', 'pearl-warden', 'ashwing',
      'grove-mother', 'pyre-knight', 'riptide-seer', 'ember-lancer', 'comet-dancer',
      'mist-sprite', 'briar-squire', 'void-duelist', 'second-dawn', 'ashwing',
      'pearl-warden', 'grove-mother', 'kindling-bolt', 'pyre-knight'],
  },
  {
    id: 'corvin', name: 'Corvin the Adept', title: 'Second Duel · The Tidebound Blade',
    hp: 28, emberBonus: 0, playsPerTurn: 3, portrait: 'corvin', accent: '#39c2d7',
    taunt: '“The tide always collects its debts.”',
    deck: ['mist-sprite', 'briar-squire', 'ember-lancer', 'comet-dancer', 'thorn-venomist',
      'pearl-warden', 'riptide-seer', 'ashwing', 'void-duelist', 'grove-mother',
      'kindling-bolt', 'pyre-knight', 'starfall', 'leviathan-calf', 'mist-sprite',
      'ember-lancer', 'riptide-seer', 'pearl-warden', 'void-duelist', 'wild-overgrowth',
      'astral-judge', 'comet-dancer', 'second-dawn', 'ashwing'],
  },
  {
    id: 'seraphine', name: 'Seraphine, Ashen Queen', title: 'Final Duel · Sovereign of the Starforge',
    hp: 31, emberBonus: 1, playsPerTurn: 3, portrait: 'seraphine', accent: '#c792ff',
    taunt: '“Kneel, or be reforged.”',
    deck: ['cinder-imp', 'mist-sprite', 'thorn-venomist', 'ember-lancer', 'comet-dancer',
      'pearl-warden', 'riptide-seer', 'ashwing', 'void-duelist', 'grove-mother',
      'pyre-knight', 'starfall', 'astral-judge', 'leviathan-calf', 'elder-oakheart',
      'magma-colossus', 'nova-herald', 'kindling-bolt', 'wild-overgrowth', 'void-duelist',
      'ashwing', 'riptide-seer', 'second-dawn', 'pyre-knight'],
  },
];

export const DIFFICULTIES = [
  { id: 'story',    label: 'Story',       note: 'Gentler court',   foeHp: -4, foeEmber: 0 },
  { id: 'standard', label: 'Standard',    note: 'The intended duel', foeHp: 0, foeEmber: 0 },
  { id: 'grand',    label: 'Grandmaster', note: '+1 ember, +4 health', foeHp: 4, foeEmber: 1 },
];

export const KEYWORD_LABEL = {
  guard: 'Guard', pierce: 'Pierce', ward: 'Ward', venom: 'Venom', frenzy: 'Frenzy',
  draw: 'Draw', spark2: 'Spark 2', spark3: 'Spark 3', bloom2: 'Bloom 2',
};
