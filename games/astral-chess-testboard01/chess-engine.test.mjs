// chess-engine.test.mjs — shakin sääntömoottorin testit.
// Ajo: node --test games/astral-chess-testboard01/chess-engine.test.mjs
// Perft-vertailuarvot ovat vakiintuneita, julkisesti tunnettuja
// siirtomääriä (chessprogramming-wiki: perft-tulokset).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  START_FEN, applyMove, boardToFEN, createGame, findLegalMove, gameStatus,
  isInCheck, legalMoves, parseSquare, perft, squareName, toSAN, undoMove,
} from './chess-engine.mjs';

function movesNamed(state) {
  return legalMoves(state).map((m) => squareName(m.from) + squareName(m.to)
    + (m.promotion ? m.promotion.toLowerCase() : ''));
}

function playSAN(state, sans) {
  // Pelaa siirrot SAN-muodossa (yksinkertainen haku laillisista siirroista).
  for (const want of sans) {
    const move = legalMoves(state).find((m) => toSAN(state, m) === want);
    assert.ok(move, `siirtoa ${want} ei löytynyt, FEN=${boardToFEN(state)}`);
    applyMove(state, move);
  }
  return state;
}

describe('aloitusasetelma', () => {
  it('20 laillista siirtoa, valkoisen vuoro, FEN täsmää', () => {
    const g = createGame();
    assert.equal(boardToFEN(g), START_FEN);
    assert.equal(g.turn, 'w');
    assert.equal(legalMoves(g).length, 20);
    assert.equal(isInCheck(g, 'w'), false);
    assert.equal(gameStatus(g).status, 'ongoing');
  });
});

describe('lailliset ja virheelliset siirrot', () => {
  it('e2-e4 on laillinen, e2-e5 ei', () => {
    const g = createGame();
    assert.ok(findLegalMove(g, parseSquare('e2'), parseSquare('e4')));
    assert.equal(findLegalMove(g, parseSquare('e2'), parseSquare('e5')), null);
  });
  it('vastustajan nappulaa ei voi siirtää', () => {
    const g = createGame();
    assert.equal(findLegalMove(g, parseSquare('e7'), parseSquare('e5')), null);
  });
  it('kiinnitettyä nappulaa ei voi siirtää kuninkaan alta pois', () => {
    // Valkoinen torni e2 on kiinnitetty: musta torni e8 uhkaa kuningasta e1.
    const g = createGame('4r3/8/8/8/8/8/4R3/4K3 w - - 0 1');
    assert.equal(findLegalMove(g, parseSquare('e2'), parseSquare('f2')), null);
    assert.ok(findLegalMove(g, parseSquare('e2'), parseSquare('e8')));
  });
  it('kuningasta ei voi siirtää shakkiin', () => {
    const g = createGame('8/8/8/8/8/8/5r2/4K3 w - - 0 1');
    assert.equal(findLegalMove(g, parseSquare('e1'), parseSquare('f1')), null);
    assert.ok(findLegalMove(g, parseSquare('e1'), parseSquare('d1')));
  });
});

describe('vuorojärjestys', () => {
  it('vuoro vaihtuu joka siirrolla eikä sama väri voi pelata kahdesti', () => {
    const g = createGame();
    const m1 = findLegalMove(g, parseSquare('e2'), parseSquare('e4'));
    applyMove(g, m1);
    assert.equal(g.turn, 'b');
    assert.equal(findLegalMove(g, parseSquare('d2'), parseSquare('d4')), null);
    const m2 = findLegalMove(g, parseSquare('e7'), parseSquare('e5'));
    applyMove(g, m2);
    assert.equal(g.turn, 'w');
    assert.equal(g.fullmove, 2);
  });
  it('undo palauttaa aseman täsmälleen', () => {
    const g = createGame();
    const before = boardToFEN(g);
    const m = findLegalMove(g, parseSquare('g1'), parseSquare('f3'));
    const undo = applyMove(g, m);
    undoMove(g, undo);
    assert.equal(boardToFEN(g), before);
  });
});

describe('shakki, matti ja patti', () => {
  it('narrin matti: 1.f3 e5 2.g4 Qh4# — musta voittaa', () => {
    const g = createGame();
    playSAN(g, ['f3', 'e5', 'g4', 'Qh4#']);
    const st = gameStatus(g);
    assert.equal(st.status, 'checkmate');
    assert.equal(st.winner, 'b');
    assert.equal(legalMoves(g).length, 0);
  });
  it('oppineen matti: 1.e4 e5 2.Bc4 Nc6 3.Qh5 Nf6 4.Qxf7#', () => {
    const g = createGame();
    playSAN(g, ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#']);
    assert.equal(gameStatus(g).status, 'checkmate');
    assert.equal(gameStatus(g).winner, 'w');
  });
  it('shakki tunnistetaan mutta peli jatkuu', () => {
    // Valkoinen kuningatar e1 antaa shakin kuninkaalle e8; mustalla on siirtoja.
    const g = createGame('4k3/8/8/8/8/8/8/4QK2 b - - 0 1');
    assert.equal(isInCheck(g, 'b'), true);
    assert.ok(legalMoves(g).length > 0);
    assert.equal(gameStatus(g).status, 'ongoing');
  });
  it('patti: musta vuorossa, ei siirtoja, ei shakkia', () => {
    const g = createGame('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    assert.equal(legalMoves(g).length, 0);
    assert.equal(isInCheck(g, 'b'), false);
    assert.equal(gameStatus(g).status, 'stalemate');
  });
  it('riittämätön materiaali K+B vs K on tasapeli', () => {
    const g = createGame('8/8/8/8/8/8/5B2/4K2k w - - 0 1');
    assert.equal(gameStatus(g).status, 'draw-material');
  });
});

describe('linnoitus', () => {
  it('molemmat linnoitukset molemmilla väreillä tyhjällä laudalla', () => {
    const g = createGame('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    const names = movesNamed(g);
    assert.ok(names.includes('e1g1'), 'O-O puuttuu');
    assert.ok(names.includes('e1c1'), 'O-O-O puuttuu');
    assert.equal(legalMoves(g).length, 26);
    const g2 = createGame('r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1');
    const names2 = movesNamed(g2);
    assert.ok(names2.includes('e8g8'));
    assert.ok(names2.includes('e8c8'));
  });
  it('linnoitus siirtää myös tornin', () => {
    const g = createGame('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    const m = findLegalMove(g, parseSquare('e1'), parseSquare('g1'));
    applyMove(g, m);
    assert.equal(g.board[parseSquare('g1')], 'K');
    assert.equal(g.board[parseSquare('f1')], 'R');
    assert.equal(g.board[parseSquare('e1')], null);
    assert.equal(g.board[parseSquare('h1')], null);
  });
  it('linnoitus uhatun ruudun kautta on kielletty', () => {
    // Musta torni f8 uhkaa f1-ruutua: lyhyt linnoitus ei käy, pitkä käy.
    const g = createGame('5r2/8/8/8/8/8/8/R3K2R w KQ - 0 1');
    const names = movesNamed(g);
    assert.ok(!names.includes('e1g1'));
    assert.ok(names.includes('e1c1'));
  });
  it('linnoitus shakissa on kielletty', () => {
    const g = createGame('4r3/8/8/8/8/8/8/R3K2R w KQ - 0 1');
    const names = movesNamed(g);
    assert.ok(!names.includes('e1g1'));
    assert.ok(!names.includes('e1c1'));
  });
  it('linnoitusoikeus katoaa tornin liikuttua', () => {
    const g = createGame('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    const m = findLegalMove(g, parseSquare('h1'), parseSquare('h2'));
    applyMove(g, m);
    assert.equal(g.castling.K, false);
    assert.equal(g.castling.Q, true);
  });
});

describe('ohestalyönti', () => {
  it('e5xd6 e.p. on laillinen ja poistaa d5-sotilaan', () => {
    const g = createGame('rnbqkbnr/1pp1pppp/p7/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3');
    const names = movesNamed(g);
    assert.ok(names.includes('e5d6'), 'ohestalyönti puuttuu');
    const m = findLegalMove(g, parseSquare('e5'), parseSquare('d6'));
    assert.equal(m.isEnPassant, true);
    applyMove(g, m);
    assert.equal(g.board[parseSquare('d5')], null);
    assert.equal(g.board[parseSquare('d6')], 'P');
  });
  it('ohestalyöntiruutu syntyy vain kaksoisaskeleesta', () => {
    const g = createGame();
    const m = findLegalMove(g, parseSquare('e2'), parseSquare('e4'));
    applyMove(g, m);
    assert.equal(g.ep, parseSquare('e3'));
  });
  it('ohestalyönti ei ole laillinen, jos se paljastaa kuninkaan', () => {
    // Klassinen tapaus: valkoinen sotilas e5, musta d5, valkoinen kuningas
    // e1 ja musta torni e8 samalla rivillä — e.p. avaisi linjan.
    const g = createGame('4r3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
    assert.ok(!movesNamed(g).includes('e5d6'));
  });
});

describe('korotus', () => {
  it('a7-sotilaalla on neljä korotusvaihtoehtoa', () => {
    const g = createGame('8/P7/8/8/8/8/k6K/8 w - - 0 1');
    const promos = legalMoves(g).filter((m) => m.from === parseSquare('a7'));
    assert.equal(promos.length, 4);
    assert.deepEqual(
      promos.map((m) => m.promotion).sort(),
      ['B', 'N', 'Q', 'R'],
    );
  });
  it('korotus kuningattareksi vaihtaa nappulan', () => {
    const g = createGame('8/P7/8/8/8/8/k6K/8 w - - 0 1');
    const m = findLegalMove(g, parseSquare('a7'), parseSquare('a8'), 'Q');
    assert.ok(m);
    applyMove(g, m);
    assert.equal(g.board[parseSquare('a8')], 'Q');
    assert.equal(toSAN(createGame('8/P7/8/8/8/8/k6K/8 w - - 0 1'),
      findLegalMove(createGame('8/P7/8/8/8/8/k6K/8 w - - 0 1'),
        parseSquare('a7'), parseSquare('a8'), 'Q')), 'a8=Q+');
  });
  it('korotus lyömällä toimii', () => {
    const g = createGame('1r6/P7/8/8/8/8/k6K/8 w - - 0 1');
    const m = findLegalMove(g, parseSquare('a7'), parseSquare('b8'), 'N');
    assert.ok(m);
    applyMove(g, m);
    assert.equal(g.board[parseSquare('b8')], 'N');
  });
});

describe('SAN-merkintä', () => {
  it('e4, Nf3, O-O ja shakki-merkki', () => {
    const g = createGame();
    assert.equal(toSAN(g, findLegalMove(g, parseSquare('e2'), parseSquare('e4'))), 'e4');
    assert.equal(toSAN(g, findLegalMove(g, parseSquare('g1'), parseSquare('f3'))), 'Nf3');
    const g2 = createGame('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    assert.equal(toSAN(g2, findLegalMove(g2, parseSquare('e1'), parseSquare('g1'))), 'O-O');
    const g3 = createGame();
    playSAN(g3, ['e4', 'e5']);
    // Qh5 ei ole shakki (f7-sotilas on välissä), joten ei +-merkkiä.
    assert.equal(toSAN(g3, findLegalMove(g3, parseSquare('d1'), parseSquare('h5'))), 'Qh5');
    const g4 = createGame('4k3/8/8/8/8/8/8/3QK3 w - - 0 1');
    assert.equal(toSAN(g4, findLegalMove(g4, parseSquare('d1'), parseSquare('d7'))), 'Qd7+');
  });
});

describe('perft (siirtojen generoinnin oikeellisuus)', () => {
  it('aloitusasema syvyydet 1–4', () => {
    const g = createGame();
    assert.equal(perft(g, 1), 20);
    assert.equal(perft(g, 2), 400);
    assert.equal(perft(g, 3), 8902);
    assert.equal(perft(g, 4), 197281);
  });
  it('Kiwipete-asema syvyydet 1–3', () => {
    const g = createGame('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1');
    assert.equal(perft(g, 1), 48);
    assert.equal(perft(g, 2), 2039);
    assert.equal(perft(g, 3), 97862);
  });
  it('asema 3 (ohestalyönti/linnoitus) syvyydet 1–4', () => {
    const g = createGame('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1');
    assert.equal(perft(g, 1), 14);
    assert.equal(perft(g, 2), 191);
    assert.equal(perft(g, 3), 2812);
    assert.equal(perft(g, 4), 43238);
  });
  it('asema 4 (korotukset) syvyydet 1–3', () => {
    const g = createGame('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1');
    assert.equal(perft(g, 1), 6);
    assert.equal(perft(g, 2), 264);
    assert.equal(perft(g, 3), 9467);
  });
  it('asema 5 syvyydet 1–3', () => {
    const g = createGame('rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8');
    assert.equal(perft(g, 1), 44);
    assert.equal(perft(g, 2), 1486);
    assert.equal(perft(g, 3), 62379);
  });
});
