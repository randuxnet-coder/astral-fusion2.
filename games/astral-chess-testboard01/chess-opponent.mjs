// chess-opponent.mjs — kevyt paikallinen shakkivastustaja (mustat).
// ASTRAL-CHESS-TESTBOARD-20261210-01. Ei ulkoista AI-API:a, ei palvelinta,
// ei verkkoyhteyttä. Yhden puoli­siirron ahne arvio: materiaali + pieni
// nappulakohtainen sijaintibonus. Tasapisteissä satunnainen valinta, jotta
// peli vaihtelee. Vaikeustasot jätetty myöhempään (spec).

import {
  applyMove, isSquareAttacked, legalMoves, pieceColor, undoMove,
} from './chess-engine.mjs';

const VALUE = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };

// Pieni sijaintitaulukko valkoisen näkökulmasta (rivi 0 = 8. rivi).
// Mustalle peilataan. Arvot senttipawns-yksiköissä, tarkoituksella pienet:
// materiaali ratkaisee, sijainti vain tasoittaa.
const PST = {
  P: [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 5, 5, 5, 5, 5, 5, 5,
    1, 1, 2, 3, 3, 2, 1, 1,
    0, 0, 0, 2, 2, 0, 0, 0,
    0, 0, 0, -2, -2, 0, 0, 0,
    1, -1, -2, 0, 0, -2, -1, 1,
    1, 2, 2, -2, -2, 2, 2, 1,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  N: [
    -5, -4, -3, -3, -3, -3, -4, -5,
    -4, -2, 0, 0, 0, 0, -2, -4,
    -3, 0, 1, 1, 1, 1, 0, -3,
    -3, 0, 1, 2, 2, 1, 0, -3,
    -3, 0, 1, 2, 2, 1, 0, -3,
    -3, 0, 1, 1, 1, 1, 0, -3,
    -4, -2, 0, 0, 0, 0, -2, -4,
    -5, -4, -3, -3, -3, -3, -4, -5,
  ],
  B: [
    -2, -1, -1, -1, -1, -1, -1, -2,
    -1, 0, 0, 0, 0, 0, 0, -1,
    -1, 0, 1, 1, 1, 1, 0, -1,
    -1, 1, 1, 1, 1, 1, 1, -1,
    -1, 0, 1, 1, 1, 1, 0, -1,
    -1, 1, 1, 1, 1, 1, 1, -1,
    -1, 1, 0, 0, 0, 0, 1, -1,
    -2, -1, -1, -1, -1, -1, -1, -2,
  ],
  R: [
    0, 0, 0, 0, 0, 0, 0, 0,
    1, 1, 1, 1, 1, 1, 1, 1,
    -1, 0, 0, 0, 0, 0, 0, -1,
    -1, 0, 0, 0, 0, 0, 0, -1,
    -1, 0, 0, 0, 0, 0, 0, -1,
    -1, 0, 0, 0, 0, 0, 0, -1,
    -1, 0, 0, 0, 0, 0, 0, -1,
    0, 0, 0, 1, 1, 0, 0, 0,
  ],
  Q: [
    -2, -1, -1, 0, 0, -1, -1, -2,
    -1, 0, 0, 0, 0, 0, 0, -1,
    -1, 0, 1, 1, 1, 1, 0, -1,
    0, 0, 1, 1, 1, 1, 0, 0,
    0, 0, 1, 1, 1, 1, 0, 0,
    -1, 0, 1, 1, 1, 1, 0, -1,
    -1, 0, 0, 0, 0, 0, 0, -1,
    -2, -1, -1, 0, 0, -1, -1, -2,
  ],
  K: [
    -3, -4, -4, -5, -5, -4, -4, -3,
    -3, -4, -4, -5, -5, -4, -4, -3,
    -3, -4, -4, -5, -5, -4, -4, -3,
    -3, -4, -4, -5, -5, -4, -4, -3,
    -2, -3, -3, -4, -4, -3, -3, -2,
    -1, -2, -2, -2, -2, -2, -2, -1,
    2, 2, 0, 0, 0, 0, 2, 2,
    2, 3, 1, 0, 0, 1, 3, 2,
  ],
};

// Aseman arvio mustan näkökulmasta (senttipawns). Positiivinen = musta johdossa.
export function evaluateForBlack(state) {
  let score = 0;
  for (let sq = 0; sq < 64; sq++) {
    const piece = state.board[sq];
    if (!piece) continue;
    const type = piece.toUpperCase();
    const table = PST[type];
    const pst = table
      ? (pieceColor(piece) === 'w' ? table[sq] : table[63 - sq])
      : 0;
    const value = VALUE[type] + pst;
    score += pieceColor(piece) === 'b' ? value : -value;
  }
  return score;
}

// Valitsee mustan siirron. `random` on Math.random-tyylinen funktio.
// Palauttaa laillisen siirron tai null, jos siirtoja ei ole.
export function chooseMove(state, random = Math.random) {
  const moves = legalMoves(state);
  if (moves.length === 0) return null;
  let best = -Infinity;
  let bestMoves = [];
  for (const move of moves) {
    const undo = applyMove(state, move);
    // Matti vastustajalle on aina paras; patti vältetään isolla rangaistuksella.
    let score = evaluateForBlack(state);
    if (legalMoves(state).length === 0) {
      // Vastustajalla ei siirtoja: shakki = matti, muuten patti.
      const inCheck = isSquareAttacked(state, findWhiteKing(state), 'b');
      score += inCheck ? 100000 : -50000;
    }
    undoMove(state, undo);
    if (score > best) { best = score; bestMoves = [move]; }
    else if (score === best) { bestMoves.push(move); }
  }
  return bestMoves[Math.floor(random() * bestMoves.length)];
}

function findWhiteKing(state) {
  for (let i = 0; i < 64; i++) if (state.board[i] === 'K') return i;
  return -1;
}
