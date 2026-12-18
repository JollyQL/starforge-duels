// Starforge Duels — the Ashen Court's duelling brain.
//
// The AI scores every legal play (card value, lane fit, lethal awareness,
// Guard coverage, spell timing) and greedily plays the best line it can
// afford, up to its per-turn play cap. Later courtiers simply play more
// cards with better decks, which reads clearly across the ladder.

import { canPlay, laneAtk, log, playCard } from './engine.js';

function cardValue(card) {
  if (card.spell) {
    return { bolt3: 5, heal7draw: 6, buffAll: 4, starfall: 7 }[card.spell] || 4;
  }
  let v = card.atk * 1.15 + card.hp;
  if (card.kw.includes('guard')) v += 2.2;
  if (card.kw.includes('pierce')) v += 1.6;
  if (card.kw.includes('ward')) v += 1.8;
  if (card.kw.includes('venom')) v += 2.4;
  if (card.kw.includes('frenzy')) v += 2.6;
  if (card.kw.includes('draw')) v += 1.8;
  if (card.kw.includes('spark2')) v += 2;
  if (card.kw.includes('spark3')) v += 3;
  if (card.kw.includes('bloom2')) v += 1.6;
  return v;
}

function laneScore(state, card, lane) {
  const foe = state.foe;
  const player = state.player;
  let score = cardValue(card) - card.cost * 0.55;
  const across = player.board[lane];
  if (lane === 0) score += 0.9;                       // Ember Lane: +1 attack
  if (lane === 1 && !card.kw.includes('ward')) score += 0.8; // Tide Lane ward
  if (lane === 2 && card.hp >= 5) score += 0.7;       // Grove Lane bloom tank
  if (across) {
    // Favour trades we win: kill theirs, survive the reply.
    if (laneAtk(card, lane) >= across.hp) score += 2.4;
    if (across.atk < card.hp) score += 1.2;
    if (card.kw.includes('venom') && across.hp >= 5) score += 2.5;
    if (card.kw.includes('spark2') || card.kw.includes('spark3')) {
      const spark = card.kw.includes('spark3') ? 3 : 2;
      if (spark >= across.hp) score += 2.8;
    }
  } else {
    score += 1.4; // an open lane threatens the hero directly
    if (card.kw.includes('pierce')) score += 0.6;
  }
  // If the player threatens lethal through an open lane, plug it with a Guard.
  const incoming = player.board.reduce((sum, c, i) => sum + (c && !foe.board[i] ? laneAtk(c, i) : 0), 0);
  if (incoming >= foe.hp && card.kw.includes('guard')) score += 6;
  if (incoming >= foe.hp - 4 && !across) score += 1.5;
  return score;
}

function spellScore(state, card) {
  const foe = state.foe;
  const player = state.player;
  if (card.spell === 'bolt3') return player.hp <= 3 ? 99 : 4.2; // hold for lethal-ish value
  if (card.spell === 'heal7draw') return foe.hp <= foe.maxHp - 6 ? 6.5 : 2.2;
  if (card.spell === 'buffAll') return foe.board.filter(Boolean).length >= 2 ? 7 : 1.5;
  if (card.spell === 'starfall') {
    const targets = player.board.filter((c) => c && c.hp <= 3).length;
    return targets >= 2 ? 9 : targets === 1 ? 4.5 : 1.2;
  }
  return 3;
}

// Play the foe's whole turn. Returns the combined animation events.
export function foeTurn(state) {
  const foe = state.foe;
  const events = [];
  const cap = state.opp.playsPerTurn;
  let played = 0;
  log(state, `${state.opp.name} considers the table…`, 'foe');
  while (played < cap && !state.winner) {
    let best = null;
    foe.hand.forEach((card, handIndex) => {
      if (card.cost > foe.ember) return;
      if (card.spell) {
        const score = spellScore(state, card);
        if (!best || score > best.score) best = { handIndex, lane: 1, score };
      } else {
        for (let lane = 0; lane < 3; lane++) {
          if (!canPlay(state, 'foe', handIndex, lane)) continue;
          const score = laneScore(state, card, lane);
          if (!best || score > best.score) best = { handIndex, lane, score };
        }
      }
    });
    if (!best || best.score < 1.0) break;
    events.push(...playCard(state, 'foe', best.handIndex, best.lane));
    played += 1;
  }
  if (!played) log(state, `${state.opp.name} holds their cards and watches.`, 'foe');
  return events;
}
