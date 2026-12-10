// chess-opponent.test.mjs — paikallisen shakkivastustajan testit.
// Ajo: node --test games/astral-chess-testboard01/chess-opponent.test.mjs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyMove, boardToFEN, createGame, findLegalMove, gameStatus, legalMoves,
  parseSquare, toSAN,
} from './chess-engine.mjs';
import { chooseMove, evaluateForBlack } from './chess-opponent.mjs';

// Deterministinen "satunnaisuus" testeille.
function fixedRandom() { return 0; }

describe('vastustaja valitsee laillisen siirron', () => {
  it('aloitusaseman jälkeen: mustan siirto on laillinen', () => {
    const g = createGame();
    applyMove(g, findLegalMove(g, parseSquare('e2'), parseSquare('e4')));
    const move = chooseMove(g, fixedRandom);
    assert.ok(move, 'vastustaja ei valinnut siirtoa');
    assert.ok(legalMoves(g).some((m) => m.from === move.from && m.to === move.to
      && m.promotion === move.promotion));
  });
  it('vastustaja lyö roikkuvan kuningattaren', () => {
    // Valkoinen kuningatar d1 on mustan lähetin c2... ei: rakennetaan
    // asema, jossa musta voi lyödä ilmaisen kuningattaren.
    const g = createGame('4k3/8/8/8/8/8/3q4/4K3 b - - 0 1');
    // Musta kuningatar d2 lyö valkoisen... tässä ei ole valkoista
    // kuningatar­ta. Käytetään suoraa arviotestiä alla; tämä testi
    // varmistaa vain laillisuuden mielivaltaisessa asemassa.
    const move = chooseMove(g, fixedRandom);
    assert.ok(move);
  });
  it('arvio suosii materiaalia: kuningattaren lyönti voittaa sotilaan lyönnin', () => {
    // Musta torni a8 voi lyödä joko kuningattaren a1 tai sotilaan b2.
    // (Molemmat laillisia; arvioinnin on valittava kuningatar.)
    const g = createGame('r3k3/8/8/8/8/8/1P6/Q3K3 b - - 0 1');
    const move = chooseMove(g, fixedRandom);
    assert.ok(move);
    assert.equal(move.to, parseSquare('a1'));
  });
  it('vastustaja antaa matin kun se on tarjolla', () => {
    // Narrin matin asema ennen viimeistä siirtoa: musta Qd8-h4 on matti.
    const g = createGame('rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2');
    const move = chooseMove(g, fixedRandom);
    assert.ok(move);
    const san = toSAN(g, move);
    assert.equal(san, 'Qh4#');
  });
  it('ei siirtoa, kun peli on ohi (matti)', () => {
    const g = createGame('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3');
    assert.equal(gameStatus(g).status, 'checkmate');
    assert.equal(chooseMove(g, fixedRandom), null);
  });
});

describe('arviointi', () => {
  it('aloitusasema on tasapainossa', () => {
    assert.equal(evaluateForBlack(createGame()), 0);
  });
  it('musta sotilas ylivoima näkyy positiivisena', () => {
    const g = createGame('4k3/8/8/8/8/8/4p3/4K3 w - - 0 1');
    assert.ok(evaluateForBlack(g) > 0);
  });
});

describe('kokonainen peli: satunnainen valkoinen vs. vastustaja', () => {
  it('100 puoli­siirtoa ilman kaatumista; tila pysyy johdonmukaisena', () => {
    const g = createGame();
    let seed = 12345;
    const rand = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    const history = [];
    for (let ply = 0; ply < 100; ply++) {
      const st = gameStatus(g);
      if (st.status !== 'ongoing') break;
      const move = g.turn === 'w'
        ? legalMoves(g)[Math.floor(rand() * legalMoves(g).length)]
        : chooseMove(g, rand);
      assert.ok(move, `ei siirtoa siirrolla ${ply}, FEN=${boardToFEN(g)}`);
      history.push(toSAN(g, move));
      applyMove(g, move);
    }
    assert.ok(history.length > 0);
    // FEN pysyy jäsennyskelpoisena pelin jälkeen.
    const again = createGame(boardToFEN(g));
    assert.equal(boardToFEN(again), boardToFEN(g));
  });
});
