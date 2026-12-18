// Starforge Duels — the rules engine. Pure state transitions, no DOM:
// main.js renders whatever this produces and animates the event list each
// action returns, so a whole duel can be simulated headlessly in tests.
//
// Turn structure (one round):
//   1. Player plays any cards they can afford into the three lanes.
//   2. End Turn -> the player's creatures strike, lane by lane.
//   3. The opponent draws, gains ember and plays (see ai.js).
//   4. The opponent's creatures strike.
//   5. A new round begins: both draw, ember refills one higher (cap 10),
//      Bloom heals, the Tide Lane refreshes Ward.
//
// Combat: a creature hits the creature across its lane, or the enemy hero
// when that lane is empty — unless a Guard stands anywhere on the defending
// board, which intercepts. Pierce sends excess damage to the hero, Venom
// destroys whatever it wounds, Frenzy strikes twice, Ward negates one hit.

import { CARD_BY_ID, LANES, OPPONENTS, PLAYER_DECK } from './data.js';

let uid = 1;

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function shuffled(ids, rng) {
  const a = ids.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function instantiate(cardId) {
  const def = CARD_BY_ID[cardId];
  return {
    uid: uid++, id: def.id, name: def.name, suit: def.suit, cost: def.cost,
    atk: def.atk, hp: def.hp, maxHp: def.hp, rarity: def.rarity,
    kw: def.kw.slice(), text: def.text, sigil: def.sigil, spell: def.spell || null,
    wardUp: def.kw.includes('ward'), justPlayed: false,
  };
}

function hero(name, hp) {
  return {
    name, hp, maxHp: hp, ember: 0, emberMax: 0,
    deck: [], hand: [], discard: [], board: [null, null, null], fatigue: 0,
  };
}

export function newCampaign(difficulty) {
  return {
    difficulty, duel: 0, score: 0, wins: 0,
    stats: { cardsPlayed: 0, damageDealt: 0, creaturesSlain: 0, rounds: 0, spellsCast: 0 },
  };
}

export function newDuel(campaign, seed, carryHp) {
  const opp = OPPONENTS[campaign.duel];
  const diff = campaign.difficulty;
  const rng = makeRng(seed);
  const player = hero('You, the Challenger', 30);
  if (carryHp) { player.hp = Math.min(30, carryHp); }
  const foe = hero(opp.name, Math.max(10, opp.hp + diff.foeHp));
  player.deck = shuffled(PLAYER_DECK, rng).map(instantiate);
  foe.deck = shuffled(opp.deck, rng).map(instantiate);
  const state = {
    campaign, opp, rng, seed, round: 1, phase: 'player', // player|combat|foe|won|lost
    player, foe, log: [], selected: null, winner: null,
  };
  for (let i = 0; i < 5; i++) drawCard(state, player); // challenger opens with five
  for (let i = 0; i < 4; i++) drawCard(state, foe);
  player.emberMax = 1; player.ember = 1;
  foe.emberMax = 1 + opp.emberBonus + diff.foeEmber;
  foe.ember = foe.emberMax;
  log(state, `Round 1 — ${opp.name} awaits. You hold ${player.hand.length} cards.`);
  return state;
}

export function log(state, text, kind = 'info') {
  state.log.push({ text, kind });
  if (state.log.length > 60) state.log.shift();
}

export function drawCard(state, who) {
  if (who.hand.length >= 8) { log(state, `${who.name}'s hand is full — a card burns away.`, 'warn'); return null; }
  if (!who.deck.length) {
    who.fatigue += 1;
    who.hp -= who.fatigue;
    log(state, `${who.name} draws from an empty deck — fatigue ${who.fatigue}!`, 'warn');
    return null;
  }
  const card = who.deck.pop();
  who.hand.push(card);
  return card;
}

export function laneAtk(card, lane) {
  return card.atk + (LANES[lane].id === 'ember' ? 1 : 0);
}

export function canPlay(state, side, handIndex, lane) {
  const who = state[side];
  const card = who.hand[handIndex];
  if (!card || card.cost > who.ember) return false;
  if (card.spell) return true;
  return lane >= 0 && lane < 3 && !who.board[lane];
}

// Play a card. Returns animation events: {type, side, lane, amount, text}
export function playCard(state, side, handIndex, lane) {
  const who = state[side];
  const foeSide = side === 'player' ? 'foe' : 'player';
  const foe = state[foeSide];
  const card = who.hand[handIndex];
  const events = [];
  who.hand.splice(handIndex, 1);
  who.ember -= card.cost;
  if (side === 'player') state.campaign.stats.cardsPlayed += 1;

  if (card.spell) {
    if (side === 'player') state.campaign.stats.spellsCast += 1;
    log(state, `${who.name} casts ${card.name}.`, 'spell');
    events.push({ type: 'spell', side, lane: 1, text: card.name });
    if (card.spell === 'bolt3') damageHero(state, foeSide, 3, events, card.name);
    if (card.spell === 'heal7draw') {
      who.hp = Math.min(who.maxHp, who.hp + 7);
      events.push({ type: 'heal', side, lane: 1, amount: 7 });
      drawCard(state, who);
    }
    if (card.spell === 'buffAll') {
      for (const c of who.board) if (c) { c.atk += 2; c.hp += 2; c.maxHp += 2; }
      events.push({ type: 'buff', side, lane: 1, text: '+2/+2' });
    }
    if (card.spell === 'starfall') {
      foe.board.forEach((c, i) => { if (c) damageCreature(state, foeSide, i, 3, events, card.name); });
    }
    who.discard.push(card);
    checkEnd(state);
    return events;
  }

  card.justPlayed = true;
  who.board[lane] = card;
  log(state, `${who.name} plays ${card.name} (${card.atk}/${card.hp}) to the ${LANES[lane].name}.`, side);
  events.push({ type: 'play', side, lane, text: card.name });

  if (card.kw.includes('draw')) { drawCard(state, who); events.push({ type: 'draw', side, lane, text: '+1 card' }); }
  const spark = card.kw.includes('spark3') ? 3 : card.kw.includes('spark2') ? 2 : 0;
  if (spark) {
    if (foe.board[lane]) damageCreature(state, foeSide, lane, spark, events, card.name);
    else damageHero(state, foeSide, spark, events, card.name);
  }
  checkEnd(state);
  return events;
}

export function damageHero(state, side, amount, events, source) {
  const who = state[side];
  who.hp -= amount;
  if (side === 'foe') {
    state.campaign.stats.damageDealt += amount;
    state.campaign.score += amount * 10;
  }
  log(state, `${source} strikes ${who.name} for ${amount} (${Math.max(0, who.hp)} health left).`, side === 'foe' ? 'good' : 'bad');
  events.push({ type: 'heroHit', side, lane: 1, amount });
}

export function damageCreature(state, side, lane, amount, events, source, venom = false) {
  const who = state[side];
  const card = who.board[lane];
  if (!card) return 0;
  if (card.wardUp && amount > 0) {
    card.wardUp = false;
    log(state, `${card.name}'s Ward shatters, negating the hit.`, 'info');
    events.push({ type: 'ward', side, lane, text: 'Ward!' });
    return 0;
  }
  card.hp -= amount;
  events.push({ type: 'hit', side, lane, amount });
  if (venom && card.hp > 0) { card.hp = 0; log(state, `Venom fells ${card.name}.`, 'warn'); }
  if (card.hp <= 0) {
    who.board[lane] = null;
    who.discard.push(card);
    if (side === 'foe') { state.campaign.stats.creaturesSlain += 1; state.campaign.score += 25; }
    log(state, `${card.name} is destroyed${source ? ` by ${source}` : ''}.`, side === 'foe' ? 'good' : 'bad');
    events.push({ type: 'death', side, lane, text: card.name });
  }
  return amount;
}

// One side's creatures strike, lane by lane. Guards intercept hero-bound
// attacks; Pierce spills over; Frenzy doubles the strike.
export function combatPhase(state, side) {
  const who = state[side];
  const foeSide = side === 'player' ? 'foe' : 'player';
  const foe = state[foeSide];
  const events = [];
  for (let lane = 0; lane < 3; lane++) {
    const attacker = who.board[lane];
    if (!attacker) continue;
    const strikes = attacker.kw.includes('frenzy') ? 2 : 1;
    for (let s = 0; s < strikes; s++) {
      if (!who.board[lane]) break; // died to a retaliation-free effect
      const atk = laneAtk(attacker, lane);
      events.push({ type: 'attack', side, lane, amount: atk });
      let targetLane = foe.board[lane] ? lane : -1;
      if (targetLane === -1) {
        const guardLane = foe.board.findIndex((c) => c && c.kw.includes('guard'));
        if (guardLane >= 0) {
          targetLane = guardLane;
          log(state, `${foe.board[guardLane].name} intercepts for ${foe.name}!`, 'info');
        }
      }
      if (targetLane >= 0) {
        const target = foe.board[targetLane];
        const hpBefore = target.hp;
        const dealt = damageCreature(state, foeSide, targetLane, atk, events, attacker.name, attacker.kw.includes('venom'));
        const excess = atk - hpBefore;
        if (attacker.kw.includes('pierce') && excess > 0 && dealt > 0 && !foe.board[targetLane]) {
          damageHero(state, foeSide, excess, events, `${attacker.name}'s Pierce`);
        }
      } else {
        damageHero(state, foeSide, atk, events, attacker.name);
      }
      if (checkEnd(state)) return events;
    }
  }
  return events;
}

// Start-of-round upkeep for both heroes after the foe's combat.
export function nextRound(state) {
  state.round += 1;
  state.campaign.stats.rounds = state.round;
  for (const side of ['player', 'foe']) {
    const who = state[side];
    who.emberMax = Math.min(10, who.emberMax + 1);
    who.ember = who.emberMax;
    drawCard(state, who);
    who.board.forEach((card, lane) => {
      if (!card) return;
      card.justPlayed = false;
      if (LANES[lane].id === 'tide') card.wardUp = true;
      const bloom = (card.kw.includes('bloom2') ? 2 : 0) + (LANES[lane].id === 'grove' ? 1 : 0);
      if (bloom && who.hp < who.maxHp) {
        who.hp = Math.min(who.maxHp, who.hp + bloom);
        log(state, `${card.name} blooms — ${who.name} restores ${bloom}.`, 'heal');
      }
    });
  }
  state.phase = 'player';
  log(state, `— Round ${state.round}: ${state.player.ember} ember. Your move. —`, 'round');
  checkEnd(state);
}

export function foeUpkeep(state) {
  const foe = state.foe;
  // The foe's ember for this round was set at round start; it draws on its
  // own turn so its hand visibly refills before it plays.
  if (state.round > 1) drawCard(state, foe);
}

export function checkEnd(state) {
  if (state.winner) return true;
  if (state.foe.hp <= 0) {
    state.winner = 'player'; state.phase = 'won';
    state.campaign.wins += 1;
    state.campaign.score += 200 + state.player.hp * 5;
    log(state, `${state.opp.name} falls! Victory is yours.`, 'good');
    return true;
  }
  if (state.player.hp <= 0) {
    state.winner = 'foe'; state.phase = 'lost';
    log(state, `You fall before ${state.opp.name}. The forge dims…`, 'bad');
    return true;
  }
  return false;
}

export function starsFor(state) {
  if (state.winner !== 'player') return 0;
  const frac = state.player.hp / state.player.maxHp;
  return frac > 0.6 ? 3 : frac > 0.3 ? 2 : 1;
}
