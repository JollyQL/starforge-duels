// Starforge Duels — rendering, input and the duel flow.
//
// The screen is rebuilt from engine state on every change; combat plays out
// as a short event animation (floating numbers, shakes, banners) over the
// already-resolved board, so the rules in engine.js stay the single truth.
//
// Controls: click a card, then a glowing lane (spells cast at once);
// keys 1-8 select, Q/W/E choose a lane, Space ends the turn, H help, M mute.

import { CARD_BY_ID, DIFFICULTIES, KEYWORD_LABEL, LANES, OPPONENTS, SUITS } from './data.js';
import {
  canPlay, combatPhase, instantiate, laneAtk, newCampaign, newDuel, nextRound,
  playCard, starsFor,
} from './engine.js';
import { foeTurn } from './ai.js';
import { portraitSvg, sigilSvg } from './art.js';
import { sfx } from './audio.js';

const app = document.getElementById('app');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261218);

let screen = 'title';           // title | duel
let difficulty = DIFFICULTIES[1];
let campaign = null;
let state = null;
let selected = -1;              // hand index of the chosen card
let busy = false;               // combat animation running
let showHelp = false;
let endOverlay = null;          // 'won' | 'lost' | null (shown after animation)

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- cards
function cardHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const kw = card.kw.map((k) => KEYWORD_LABEL[k]).join(' · ');
  const stats = card.spell
    ? '<span class="spell-tag">✦ Spell</span><span class="spell-tag">✦</span>'
    : `<span class="stat atk" title="Attack">${card.atk + (opts.lane === 0 ? 1 : 0)}</span>
       <span class="stat hp${card.hp < card.maxHp ? ' hurt' : ''}" title="Health">${card.hp}</span>`;
  return `<div class="card rarity-${card.rarity}${card.wardUp ? ' warded' : ''}${card.justPlayed ? ' just-played' : ''}${opts.cls || ''}"
      style="--hue:${suit.hue};--deep:${suit.deep}" ${opts.attrs || ''} role="button"
      aria-label="${esc(card.name)}, cost ${card.cost}${card.spell ? ', spell' : `, ${card.atk} attack, ${card.hp} health`}. ${esc(card.text)}">
    <span class="cost">${card.cost}</span>
    <span class="suit-tag">${suit.glyph} ${suit.label}</span>
    <div class="cname">${esc(card.name)}</div>
    <div class="art" style="color:${suit.hue}">${sigilSvg(card.sigil)}</div>
    <div class="ctext">${kw ? `<span class="kw">${kw}.</span> ` : ''}${esc(card.text)}</div>
    <div class="stats">${stats}</div>
    ${opts.keyHint ? `<span class="key-hint">${opts.keyHint}</span>` : ''}
  </div>`;
}

function heroBar(side) {
  const who = state[side];
  const isFoe = side === 'foe';
  const orbs = Array.from({ length: Math.max(who.emberMax, 1) }, (_, i) =>
    `<span class="orb${i < who.ember ? ' on' : ''}"></span>`).join('');
  const pct = Math.max(0, Math.min(100, (who.hp / who.maxHp) * 100));
  return `<div class="hero-bar">
    <div class="portrait${isFoe ? ' foe' : ''}" style="--accent:${state.opp.accent}">
      ${portraitSvg(isFoe ? state.opp.portrait : 'player')}</div>
    <div class="hero-meta">
      <div class="hero-name">${esc(who.name)}</div>
      <div class="hero-title">${isFoe ? esc(state.opp.title) : 'Challenger of the Starforge'}</div>
      <div class="hp-row"><span class="hp-heart">♥</span>
        <span class="hp-bar"><span class="hp-fill" style="display:block;width:${pct}%"></span></span>
        <span class="hp-num">${Math.max(0, who.hp)} / ${who.maxHp}</span></div>
      <div class="ember-row">Ember ${orbs} <b>${who.ember}/${who.emberMax}</b></div>
    </div>
    ${isFoe ? `<div class="foe-hand" title="Opponent's hand">${who.hand.map(() => '<span class="card-back">★</span>').join('')}</div>` : ''}
    <div class="piles">
      <div class="pile"><b>${who.deck.length}</b>Deck</div>
      <div class="pile"><b>${who.hand.length}</b>Hand</div>
      <div class="pile"><b>${who.discard.length}</b>Discard</div>
    </div>
  </div>`;
}

function forecastHtml() {
  if (!state || state.winner) return '<b>The duel is decided.</b>';
  const card = selected >= 0 ? state.player.hand[selected] : null;
  if (card) {
    if (card.spell) return `<b>${esc(card.name)}</b> — click again to cast. ${esc(card.text)}`;
    const lanes = LANES.map((lane, i) => {
      if (state.player.board[i]) return null;
      const foe = state.foe.board[i];
      const atk = laneAtk(card, i);
      return `<b>${lane.name}</b>: ${foe ? `strikes ${esc(foe.name)} for ${atk}${atk >= foe.hp ? ' — destroys it' : ''}` : `strikes ${esc(state.opp.name)} for ${atk}`}`;
    }).filter(Boolean);
    return `<b>${esc(card.name)}</b> (${card.atk}/${card.hp}) — choose a glowing lane.<br>${lanes.join('<br>')}`;
  }
  // End-turn forecast: what your board will do, and what comes back.
  let out = 0; let into = 0;
  state.player.board.forEach((c, i) => {
    if (!c) return;
    const strikes = c.kw.includes('frenzy') ? 2 : 1;
    if (!state.foe.board[i] && !state.foe.board.some((f) => f && f.kw.includes('guard'))) out += laneAtk(c, i) * strikes;
  });
  state.foe.board.forEach((c, i) => {
    if (!c) return;
    const strikes = c.kw.includes('frenzy') ? 2 : 1;
    if (!state.player.board[i] && !state.player.board.some((f) => f && f.kw.includes('guard'))) into += laneAtk(c, i) * strikes;
  });
  return `<b>End Turn forecast:</b> your creatures deal <b>${out}</b> to ${esc(state.opp.name)}; `
    + `theirs answer for <b>${into}</b> to you. Play cards, or press <b>Space</b>.`;
}

function sidebarHtml() {
  const ladder = OPPONENTS.map((opp, i) => {
    const cls = i < campaign.duel || (i === campaign.duel && state.winner === 'player') ? 'beaten'
      : i === campaign.duel ? 'current' : '';
    const mark = cls === 'beaten' ? '★' : cls === 'current' ? '⚔' : '·';
    return `<div class="rung ${cls}"><span>${i + 1}. ${esc(opp.name)}</span><span class="mark">${mark}</span></div>`;
  }).join('');
  const logHtml = state.log.slice(-26).map((e) => `<div class="${e.kind}">${esc(e.text)}</div>`).join('');
  return `<div class="side-title">⚔ The Ashen Court ⚔</div>
    <div class="ladder">${ladder}</div>
    <div class="score-row">
      <div class="score-box"><b>${state.round}</b><span>Round</span></div>
      <div class="score-box"><b>${campaign.score}</b><span>Score</span></div>
      <div class="score-box"><b>${campaign.wins}/3</b><span>Duels won</span></div>
    </div>
    <div id="forecast">${forecastHtml()}</div>
    <div id="log">${logHtml}</div>
    <div class="side-btns">
      <button class="btn" id="end-turn" ${busy || state.winner ? 'disabled' : ''}>End Turn ⏎</button>
      <button class="btn ghost" id="help-btn" title="How to play (H)">?</button>
      <button class="btn ghost" id="mute-btn" title="Sound on/off (M)">${sfx.muted ? '🔇' : '🔊'}</button>
    </div>`;
}

function boardHtml() {
  return LANES.map((lane, i) => {
    const foeCard = state.foe.board[i];
    const myCard = state.player.board[i];
    const chosen = selected >= 0 ? state.player.hand[selected] : null;
    const targetable = chosen && !chosen.spell && !myCard && !busy && !state.winner;
    return `<section class="lane" data-lane="${i}">
      <div class="lane-head">
        <div class="lane-name" style="color:${lane.tint}">${lane.icon} ${lane.name} ${lane.icon}</div>
        <div class="lane-bonus">${lane.bonus}</div>
      </div>
      <div class="slot" data-slot="foe-${i}">${foeCard
        ? cardHtml(foeCard, { lane: i })
        : `<div class="slot empty" style="width:100%;height:100%">— ${esc(state.opp.name.split(',')[0])}'s lane —</div>`}</div>
      <div class="vs-divider">⚔</div>
      <div class="slot" data-slot="player-${i}">${myCard
        ? cardHtml(myCard, { lane: i })
        : `<div class="slot empty${targetable ? ' targetable' : ''}" data-lane-target="${i}" style="width:100%;height:100%">
             ${targetable ? `Play ${esc(chosen.name)} here<br>(${['Q', 'W', 'E'][i]})` : 'Your lane —<br>empty'}</div>`}</div>
    </section>`;
  }).join('');
}

function handHtml() {
  const cards = state.player.hand.map((card, i) => {
    const affordable = card.cost <= state.player.ember && !busy && !state.winner;
    return cardHtml(card, {
      keyHint: String(i + 1),
      cls: `${affordable ? ' playable' : ' unaffordable'}${i === selected ? ' selected' : ''}`,
      attrs: `data-hand="${i}" tabindex="0"`,
    });
  }).join('');
  return `<div class="player-side">${heroBar('player')}</div><div id="hand">${cards || '<p style="color:#cbb8ff;font-style:italic">Your hand is empty — end the turn to draw.</p>'}</div>`;
}

function endOverlayHtml() {
  const won = endOverlay === 'won';
  const final = won && campaign.duel === OPPONENTS.length - 1;
  const stars = starsFor(state);
  const starHtml = won
    ? `<div class="stars">${'★'.repeat(stars)}<span class="dim">${'★'.repeat(3 - stars)}</span></div>` : '';
  const stats = campaign.stats;
  return `<div class="overlay"><div class="end-panel${won ? '' : ' lost'}">
    <div class="end-word">${final ? 'CHAMPION' : won ? 'VICTORY' : 'DEFEAT'}</div>
    <div class="end-sub">${final
      ? 'Seraphine kneels. The Starforge is yours, and the Ashen Court bows to its new sovereign.'
      : won
        ? `${esc(state.opp.name)} yields the table. ${state.opp.taunt} The forge mends you to full health before the next duel.`
        : `${esc(state.opp.name)} sweeps your cards from the table. ${state.opp.taunt} The forge remembers — try again.`}</div>
    ${starHtml}
    <div class="end-stats">
      <div class="score-box"><b>${campaign.score}</b><span>Score</span></div>
      <div class="score-box"><b>${state.round}</b><span>Rounds</span></div>
      <div class="score-box"><b>${stats.damageDealt}</b><span>Hero damage</span></div>
      <div class="score-box"><b>${stats.creaturesSlain}</b><span>Creatures slain</span></div>
      <div class="score-box"><b>${Math.max(0, state.player.hp)}</b><span>Health left</span></div>
    </div>
    <div class="end-btns">
      ${won && !final ? '<button class="btn start-btn" id="next-duel">Next Duel ⚔</button>' : ''}
      ${!won ? '<button class="btn start-btn" id="retry-duel">Retry Duel ⚔</button>' : ''}
      <button class="btn ghost" id="to-title" style="font-size:17px;padding:15px 26px">${final ? 'Play Again' : 'Title Screen'}</button>
    </div>
  </div></div>`;
}

function helpHtml() {
  return `<div class="overlay"><div class="end-panel help-panel">
    <h2>How to duel</h2>
    <p>Win three duels against the Ashen Court. Each round you gain <b>ember</b> (one more
    every round, up to 10) — spend it to play cards from your hand into the three lanes.</p>
    <ul>
      <li><b>Combat is automatic:</b> when you end your turn, your creatures strike the card
      across their lane, or the enemy hero if that lane is empty. Then your opponent plays and strikes back.</li>
      <li><b>Lanes bless their occupants:</b> Ember Lane +1 attack, Tide Lane refreshes Ward,
      Grove Lane restores 1 health each round.</li>
      <li><b>Keywords:</b> Guard intercepts hero-bound attacks · Pierce spills excess damage to
      the hero · Ward negates one hit · Venom destroys what it wounds · Frenzy strikes twice ·
      Spark burns on arrival · Bloom heals its hero.</li>
      <li><b>Spells</b> cast the moment you click them. You draw a card each round; an empty
      deck means fatigue damage.</li>
    </ul>
    <p>Mouse: click a card, then a glowing lane. Keys: <kbd>1</kbd>–<kbd>8</kbd> select,
    <kbd>Q</kbd><kbd>W</kbd><kbd>E</kbd> lanes, <kbd>Space</kbd> end turn, <kbd>H</kbd> help, <kbd>M</kbd> mute.</p>
    <div class="end-btns" style="margin-top:16px"><button class="btn" id="close-help">Back to the table</button></div>
  </div></div>`;
}

function titleHtml() {
  const fan = ['nova-herald', 'ashwing', 'leviathan-calf'].map((id) => cardHtml(instantiate(id))).join('');
  const diffs = DIFFICULTIES.map((d) =>
    `<button class="diff${d === difficulty ? ' chosen' : ''}" data-diff="${d.id}">${d.label}<small>${d.note}</small></button>`).join('');
  const ladder = OPPONENTS.map((o, i) => `<div><b>Duel ${i + 1}:</b> ${esc(o.name)} — ${o.hp} health · ${esc(o.taunt)}</div>`).join('');
  return `<div class="overlay"><div class="title-wrap">
    <div>
      <div class="game-logo">STAR<span class="forge">FORGE</span><br>DUELS</div>
      <p class="tagline">Cards of the Ashen Court — a three-lane card game of ember, tide,
      thorn and star. Outplay three duellists and take the Starforge crown.</p>
      <p class="how">Play creatures into <b>three blessed lanes</b>, cast spells, and end your turn:
      your board strikes on its own — <b>Guard, Pierce, Ward, Venom, Frenzy, Spark and Bloom</b>
      decide who is left standing. Mouse or keyboard; every duel is a fresh shuffle.</p>
      <div class="diff-row">${diffs}</div>
      <button class="btn start-btn" id="start-btn">⚔ Begin the Duels</button>
      <div class="title-ladder">${ladder}</div>
    </div>
    <div class="title-fan">${fan}</div>
  </div></div>`;
}

function render() {
  if (screen === 'title') {
    app.innerHTML = titleHtml();
    wireTitle();
    status.textContent = 'Starforge Duels title screen. Choose a difficulty and begin.';
    return;
  }
  app.innerHTML = `
    <div id="topbar">${heroBar('foe')}</div>
    <div id="board">${boardHtml()}</div>
    <div id="handbar">${handHtml()}</div>
    <aside id="sidebar">${sidebarHtml()}</aside>
    ${showHelp ? helpHtml() : ''}
    ${endOverlay ? endOverlayHtml() : ''}`;
  const logEl = document.getElementById('log');
  if (logEl) logEl.scrollTop = logEl.scrollHeight;
  wireDuel();
  status.textContent = `Round ${state.round}. You ${Math.max(0, state.player.hp)} health, `
    + `${state.opp.name} ${Math.max(0, state.foe.hp)} health, ${state.player.ember} ember.`;
}

// ---------------------------------------------------------------- flow
function startCampaign() {
  campaign = newCampaign(difficulty);
  state = newDuel(campaign, seed + campaign.duel * 7919);
  screen = 'duel';
  selected = -1; endOverlay = null; busy = false;
  sfx.unlock();
  banner(`DUEL 1 — ${state.opp.name.toUpperCase()}`);
  render();
}

function nextDuel() {
  campaign.duel += 1;
  const carry = 30; // the forge mends the challenger between duels
  state = newDuel(campaign, seed + campaign.duel * 7919 + campaign.score, carry);
  selected = -1; endOverlay = null;
  banner(`DUEL ${campaign.duel + 1} — ${state.opp.name.toUpperCase()}`);
  render();
}

function retryDuel() {
  // Score earned in the lost duel is kept; the duel itself restarts fresh.
  state = newDuel(campaign, seed + campaign.duel * 7919 + Math.floor(Math.random() * 1e6));
  selected = -1; endOverlay = null;
  banner(`DUEL ${campaign.duel + 1} — ${state.opp.name.toUpperCase()}`);
  render();
}

function banner(text) {
  const el = document.createElement('div');
  el.className = 'banner';
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

function floater(side, lane, text, cls = '') {
  const slot = document.querySelector(`[data-slot="${side}-${lane}"]`);
  const anchor = slot || document.getElementById('board');
  if (!anchor) return;
  const r = anchor.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `floater ${cls}`;
  el.textContent = text;
  el.style.left = `${r.left + r.width / 2}px`;
  el.style.top = `${r.top + r.height / 2}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

async function animateEvents(events) {
  for (const ev of events) {
    if (ev.type === 'attack') { sfx.attack(); floater(ev.side, ev.lane, '⚔', 'info'); await sleep(240); }
    else if (ev.type === 'hit') {
      sfx.hit(); floater(ev.side, ev.lane, `-${ev.amount}`);
      const slot = document.querySelector(`[data-slot="${ev.side}-${ev.lane}"] .card`);
      if (slot) slot.classList.add('shaking');
      await sleep(330);
    } else if (ev.type === 'heroHit') {
      sfx.heroHit(); floater(ev.side, 1, `-${ev.amount} ♥`); await sleep(400);
    } else if (ev.type === 'death') { sfx.death(); floater(ev.side, ev.lane, '✕', 'info'); await sleep(330); }
    else if (ev.type === 'play') { sfx.play(); await sleep(260); }
    else if (ev.type === 'spell') { sfx.spell(); floater(ev.side, 1, ev.text, 'info'); await sleep(420); }
    else if (ev.type === 'heal') { sfx.heal(); floater(ev.side, 1, `+${ev.amount} ♥`, 'heal'); await sleep(360); }
    else if (ev.type === 'ward') { sfx.ward(); floater(ev.side, ev.lane, 'WARD!', 'info'); await sleep(320); }
    else if (ev.type === 'buff') { sfx.spell(); floater(ev.side, 1, ev.text, 'heal'); await sleep(360); }
    else if (ev.type === 'draw') { sfx.draw(); await sleep(160); }
  }
}

async function finishIfEnded() {
  if (!state.winner) return false;
  await sleep(650);
  endOverlay = state.winner === 'player' ? 'won' : 'lost';
  if (endOverlay === 'won') sfx.win(); else sfx.lose();
  render();
  return true;
}

async function endTurn() {
  if (busy || state.winner || screen !== 'duel') return;
  busy = true; selected = -1;
  sfx.endTurn();
  banner('YOUR CREATURES STRIKE');
  render();
  await sleep(520);
  let events = combatPhase(state, 'player');
  render();
  await animateEvents(events);
  if (await finishIfEnded()) { busy = false; render(); return; }

  banner(`${state.opp.name.split(',')[0].toUpperCase()} ANSWERS`);
  await sleep(520);
  events = foeTurn(state);
  render();
  await animateEvents(events);
  if (await finishIfEnded()) { busy = false; render(); return; }

  events = combatPhase(state, 'foe');
  render();
  await animateEvents(events);
  if (await finishIfEnded()) { busy = false; render(); return; }

  nextRound(state);
  busy = false;
  render();
}

async function castOrSelect(index) {
  if (busy || state.winner) return;
  const card = state.player.hand[index];
  if (!card || card.cost > state.player.ember) return;
  sfx.unlock();
  if (card.spell) {
    if (selected === index) {          // second click confirms the cast
      selected = -1; busy = true;
      const events = playCard(state, 'player', index, 1);
      render();
      await animateEvents(events);
      busy = false;
      if (!(await finishIfEnded())) render();
    } else {
      selected = index; sfx.select(); render();
    }
    return;
  }
  selected = selected === index ? -1 : index;
  sfx.select();
  render();
}

async function playToLane(lane) {
  if (busy || selected < 0 || state.winner) return;
  if (!canPlay(state, 'player', selected, lane)) return;
  const index = selected;
  selected = -1; busy = true;
  const events = playCard(state, 'player', index, lane);
  render();
  await animateEvents(events);
  busy = false;
  if (!(await finishIfEnded())) render();
}

// ---------------------------------------------------------------- wiring
function wireTitle() {
  document.querySelectorAll('[data-diff]').forEach((el) => {
    el.addEventListener('click', () => {
      difficulty = DIFFICULTIES.find((d) => d.id === el.dataset.diff);
      sfx.unlock(); sfx.select();
      render();
    });
  });
  document.getElementById('start-btn').addEventListener('click', startCampaign);
}

function wireDuel() {
  document.querySelectorAll('[data-hand]').forEach((el) => {
    el.addEventListener('click', () => castOrSelect(Number(el.dataset.hand)));
  });
  document.querySelectorAll('[data-lane-target]').forEach((el) => {
    el.addEventListener('click', () => playToLane(Number(el.dataset.laneTarget)));
  });
  const end = document.getElementById('end-turn');
  if (end) end.addEventListener('click', endTurn);
  const help = document.getElementById('help-btn');
  if (help) help.addEventListener('click', () => { showHelp = true; render(); });
  const mute = document.getElementById('mute-btn');
  if (mute) mute.addEventListener('click', () => { sfx.toggleMute(); render(); });
  const close = document.getElementById('close-help');
  if (close) close.addEventListener('click', () => { showHelp = false; render(); });
  const next = document.getElementById('next-duel');
  if (next) next.addEventListener('click', nextDuel);
  const retry = document.getElementById('retry-duel');
  if (retry) retry.addEventListener('click', retryDuel);
  const title = document.getElementById('to-title');
  if (title) title.addEventListener('click', () => { screen = 'title'; endOverlay = null; render(); });
}

document.addEventListener('keydown', (e) => {
  if (screen === 'title') {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startCampaign(); }
    return;
  }
  if (e.key === 'h' || e.key === 'H') { showHelp = !showHelp; render(); return; }
  if (e.key === 'm' || e.key === 'M') { sfx.toggleMute(); render(); return; }
  if (showHelp) { if (e.key === 'Escape') { showHelp = false; render(); } return; }
  if (endOverlay) {
    if (e.key === 'Enter') {
      if (endOverlay === 'won' && campaign.duel < 2) nextDuel();
      else if (endOverlay === 'lost') retryDuel();
      else { screen = 'title'; endOverlay = null; render(); }
    }
    return;
  }
  if (busy) return;
  const num = Number(e.key);
  if (num >= 1 && num <= 8) castOrSelect(num - 1);
  else if (['q', 'w', 'e'].includes(e.key.toLowerCase())) playToLane(['q', 'w', 'e'].indexOf(e.key.toLowerCase()));
  else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); endTurn(); }
  else if (e.key === 'Escape') { selected = -1; render(); }
});

// ---------------------------------------------------------------- shots
// Deterministic staged states for screenshots (?shot=title|battle|victory|defeat):
// real engine states with curated boards, so every pixel is the game's own.
function stageBattle() {
  campaign = newCampaign(DIFFICULTIES[1]);
  campaign.duel = 1; campaign.wins = 1; campaign.score = 640;
  campaign.stats = { cardsPlayed: 17, damageDealt: 19, creaturesSlain: 6, rounds: 9, spellsCast: 2 };
  state = newDuel(campaign, 4242);
  state.round = 9;
  const P = state.player; const F = state.foe;
  P.hp = 22; P.emberMax = 9; P.ember = 9;
  F.hp = 17; F.emberMax = 9; F.ember = 3;
  const put = (who, lane, id, hp) => {
    const c = instantiate(id);
    if (hp) c.hp = hp;
    c.justPlayed = false;
    who.board[lane] = c;
  };
  put(F, 0, 'pyre-knight', 4);
  put(F, 1, 'pearl-warden', 5);
  put(F, 2, 'void-duelist', 3);
  put(P, 0, 'ashwing', 4);
  put(P, 1, 'grove-mother', 5);
  // Grove lane left open with a selected finisher hovering over it.
  P.hand = ['nova-herald', 'kindling-bolt', 'ember-lancer', 'second-dawn', 'thorn-venomist'].map(instantiate);
  F.hand = ['starfall', 'comet-dancer', 'mist-sprite', 'astral-judge'].map(instantiate);
  P.deck = P.deck.slice(0, 13); F.deck = F.deck.slice(0, 12);
  P.discard = ['cinder-imp', 'mist-sprite', 'briar-squire', 'riptide-seer'].map(instantiate);
  F.discard = ['ember-lancer', 'comet-dancer', 'thorn-venomist'].map(instantiate);
  state.log = [
    { text: '— Round 9: 9 ember. Your move. —', kind: 'round' },
    { text: 'Corvin the Adept plays Void Duelist (4/4) to the Grove Lane.', kind: 'foe' },
    { text: 'Void Duelist strikes You, the Challenger for 4 (22 health left).', kind: 'bad' },
    { text: 'You play Grove Mother (3/6) to the Tide Lane.', kind: 'player' },
    { text: 'Grove Mother blooms — You, the Challenger restores 2.', kind: 'heal' },
    { text: 'Ashwing strikes Pyre Knight for 6 (Ember Lane) — it stands at 4 health.', kind: 'good' },
  ];
  selected = 0;
  screen = 'duel';
}

function stageEnd(won) {
  stageBattle();
  selected = -1;
  if (won) {
    campaign.duel = 2; campaign.wins = 3; campaign.score = 1480;
    state.opp = OPPONENTS[2];
    state.foe.name = OPPONENTS[2].name;
    state.foe.hp = 0; state.foe.maxHp = 31;
    state.player.hp = 19;
    state.winner = 'player'; state.phase = 'won';
    endOverlay = 'won';
  } else {
    state.player.hp = 0;
    state.foe.hp = 9;
    state.winner = 'foe'; state.phase = 'lost';
    endOverlay = 'lost';
  }
}

const shot = params.get('shot');
if (shot === 'battle') stageBattle();
else if (shot === 'victory') stageEnd(true);
else if (shot === 'defeat') stageEnd(false);
render();

// Exposed for headless playtests; harmless in the browser.
window.__starforge = {
  get state() { return state; },
  get campaign() { return campaign; },
  startCampaign, endTurn, castOrSelect, playToLane,
  cardDef: (id) => CARD_BY_ID[id],
};
