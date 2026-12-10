// chess-engine.mjs — pieni, riippuvuudeton shakin sääntömoottori.
// ASTRAL-CHESS-TESTBOARD-20261210-01. Ei verkkoyhteyttä, ei riippuvuuksia.
// Lauta: 64 ruudun taulukko, indeksi = rivi*8 + sarake; rivi 0 = 8. rivi,
// sarake 0 = a-linja. Valkoinen liikkuu rivinumeron pienentyessä.
// Nappulat: 'P','N','B','R','Q','K' = valkoinen, pienet = musta, null = tyhjä.

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const KNIGHT_D = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KING_D = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const BISHOP_D = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ROOK_D = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export function fileOf(sq) { return sq % 8; }
export function rankOf(sq) { return Math.floor(sq / 8); } // 0 = 8. rivi
export function square(file, rank) { return rank * 8 + file; }
export function onBoard(file, rank) { return file >= 0 && file < 8 && rank >= 0 && rank < 8; }
export function squareName(sq) {
  return 'abcdefgh'[fileOf(sq)] + String(8 - rankOf(sq));
}
export function parseSquare(name) {
  if (!/^[a-h][1-8]$/.test(name)) return -1;
  return square(name.charCodeAt(0) - 97, 8 - Number(name[1]));
}
export function pieceColor(piece) {
  if (!piece) return null;
  return piece === piece.toUpperCase() ? 'w' : 'b';
}
export function otherColor(color) { return color === 'w' ? 'b' : 'w'; }

export function parseFEN(fen) {
  const parts = fen.trim().split(/\s+/);
  if (parts.length < 4) throw new Error('Virheellinen FEN: ' + fen);
  const board = new Array(64).fill(null);
  const rows = parts[0].split('/');
  if (rows.length !== 8) throw new Error('Virheellinen FEN-lauta: ' + fen);
  for (let r = 0; r < 8; r++) {
    let f = 0;
    for (const ch of rows[r]) {
      if (/[1-8]/.test(ch)) { f += Number(ch); }
      else if (/[pnbrqkPNBRQK]/.test(ch)) {
        if (f >= 8) throw new Error('Virheellinen FEN-rivi: ' + fen);
        board[square(f, r)] = ch;
        f++;
      } else throw new Error('Virheellinen FEN-merkki: ' + ch);
    }
    if (f !== 8) throw new Error('Virheellinen FEN-rivi (pituus): ' + fen);
  }
  const turn = parts[1];
  if (turn !== 'w' && turn !== 'b') throw new Error('Virheellinen FEN-vuoro: ' + fen);
  const castling = {
    K: parts[2].includes('K'), Q: parts[2].includes('Q'),
    k: parts[2].includes('k'), q: parts[2].includes('q'),
  };
  const ep = parts[3] === '-' ? -1 : parseSquare(parts[3]);
  const halfmove = parts.length > 4 ? Number(parts[4]) : 0;
  const fullmove = parts.length > 5 ? Number(parts[5]) : 1;
  return { board, turn, castling, ep, halfmove, fullmove };
}

export function createGame(fen = START_FEN) {
  return parseFEN(fen);
}

export function boardToFEN(state) {
  let fen = '';
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = state.board[square(f, r)];
      if (!p) { empty++; continue; }
      if (empty) { fen += empty; empty = 0; }
      fen += p;
    }
    if (empty) fen += empty;
    if (r < 7) fen += '/';
  }
  let c = '';
  if (state.castling.K) c += 'K';
  if (state.castling.Q) c += 'Q';
  if (state.castling.k) c += 'k';
  if (state.castling.q) c += 'q';
  fen += ' ' + state.turn + ' ' + (c || '-') + ' ';
  fen += (state.ep >= 0 ? squareName(state.ep) : '-') + ' ';
  fen += state.halfmove + ' ' + state.fullmove;
  return fen;
}

export function findKing(state, color) {
  const target = color === 'w' ? 'K' : 'k';
  for (let i = 0; i < 64; i++) if (state.board[i] === target) return i;
  return -1;
}

// Onko ruutu `sq` värin `by` nappuloiden uhkaama?
export function isSquareAttacked(state, sq, by) {
  const f = fileOf(sq);
  const r = rankOf(sq);
  const pawn = by === 'w' ? 'P' : 'p';
  const pawnDir = by === 'w' ? 1 : -1; // sotilas, joka uhkaa, on yhden rivin "takana"
  for (const df of [-1, 1]) {
    const pf = f + df, pr = r + pawnDir;
    if (onBoard(pf, pr) && state.board[square(pf, pr)] === pawn) return true;
  }
  const knight = by === 'w' ? 'N' : 'n';
  for (const [df, dr] of KNIGHT_D) {
    if (onBoard(f + df, r + dr) && state.board[square(f + df, r + dr)] === knight) return true;
  }
  const king = by === 'w' ? 'K' : 'k';
  for (const [df, dr] of KING_D) {
    if (onBoard(f + df, r + dr) && state.board[square(f + df, r + dr)] === king) return true;
  }
  const upper = (p) => (by === 'w' ? p.toUpperCase() : p.toLowerCase());
  for (const [df, dr] of BISHOP_D) {
    let nf = f + df, nr = r + dr;
    while (onBoard(nf, nr)) {
      const p = state.board[square(nf, nr)];
      if (p) {
        if (p === upper('B') || p === upper('Q')) return true;
        break;
      }
      nf += df; nr += dr;
    }
  }
  for (const [df, dr] of ROOK_D) {
    let nf = f + df, nr = r + dr;
    while (onBoard(nf, nr)) {
      const p = state.board[square(nf, nr)];
      if (p) {
        if (p === upper('R') || p === upper('Q')) return true;
        break;
      }
      nf += df; nr += dr;
    }
  }
  return false;
}

export function isInCheck(state, color) {
  const k = findKing(state, color);
  return k >= 0 && isSquareAttacked(state, k, otherColor(color));
}

function pushMove(moves, state, from, to, extra = {}) {
  const piece = state.board[from];
  moves.push({
    from, to, piece,
    captured: state.board[to] || null,
    promotion: extra.promotion || null,
    isDouble: !!extra.isDouble,
    isEnPassant: !!extra.isEnPassant,
    castle: extra.castle || null,
  });
}

function pawnMoves(moves, state, from) {
  const color = state.turn;
  const dir = color === 'w' ? -1 : 1;
  const startRank = color === 'w' ? 6 : 1;
  const promoRank = color === 'w' ? 0 : 7;
  const f = fileOf(from);
  const r = rankOf(from);
  const oneR = r + dir;
  // Eteenpäin
  if (onBoard(f, oneR) && !state.board[square(f, oneR)]) {
    const to = square(f, oneR);
    if (oneR === promoRank) {
      for (const pr of ['Q', 'R', 'B', 'N']) {
        pushMove(moves, state, from, to, {
          promotion: color === 'w' ? pr : pr.toLowerCase(),
        });
      }
    } else {
      pushMove(moves, state, from, to);
      if (r === startRank) {
        const twoR = r + 2 * dir;
        if (!state.board[square(f, twoR)]) {
          pushMove(moves, state, from, square(f, twoR), { isDouble: true });
        }
      }
    }
  }
  // Lyönnit ja ohestalyönti
  for (const df of [-1, 1]) {
    const nf = f + df;
    if (!onBoard(nf, oneR)) continue;
    const to = square(nf, oneR);
    const target = state.board[to];
    if (target && pieceColor(target) !== color) {
      // Kuningasta ei voi lyödä: vastustaja ei koskaan jätä kuningastaan
      // lyötäväksi laillisessa pelissä; rajaus suojaa myös mielivaltaisia
      // FEN-asemia (esim. testit) vastaan.
      if (target.toUpperCase() !== 'K') {
        if (oneR === promoRank) {
          for (const pr of ['Q', 'R', 'B', 'N']) {
            pushMove(moves, state, from, to, {
              promotion: color === 'w' ? pr : pr.toLowerCase(),
            });
          }
        } else {
          pushMove(moves, state, from, to);
        }
      }
    } else if (!target && to === state.ep) {
      pushMove(moves, state, from, to, { isEnPassant: true });
    }
  }
}

function pseudoLegalMoves(state) {
  const moves = [];
  const color = state.turn;
  for (let from = 0; from < 64; from++) {
    const piece = state.board[from];
    if (!piece || pieceColor(piece) !== color) continue;
    const f = fileOf(from);
    const r = rankOf(from);
    const type = piece.toUpperCase();
    if (type === 'P') { pawnMoves(moves, state, from); continue; }
    const dirs = type === 'N' ? KNIGHT_D
      : type === 'K' ? KING_D
      : type === 'B' ? BISHOP_D
      : type === 'R' ? ROOK_D
      : [...BISHOP_D, ...ROOK_D];
    const sliding = type === 'B' || type === 'R' || type === 'Q';
    for (const [df, dr] of dirs) {
      let nf = f + df, nr = r + dr;
      while (onBoard(nf, nr)) {
        const to = square(nf, nr);
        const target = state.board[to];
        if (!target) { pushMove(moves, state, from, to); }
        else {
          // Kuningasta ei voi lyödä (ks. pawnMoves).
          if (pieceColor(target) !== color && target.toUpperCase() !== 'K') {
            pushMove(moves, state, from, to);
          }
          break;
        }
        if (!sliding) break;
        nf += df; nr += dr;
      }
    }
  }
  // Linnoitus
  const kingSq = findKing(state, color);
  if (kingSq >= 0 && !isInCheck(state, color)) {
    const enemy = otherColor(color);
    const homeRank = color === 'w' ? 7 : 0;
    const kSide = color === 'w' ? 'K' : 'k';
    const qSide = color === 'w' ? 'Q' : 'q';
    const rookK = color === 'w' ? 'R' : 'r';
    const rookQ = rookK;
    if (state.castling[kSide] && state.board[square(7, homeRank)] === rookK
      && !state.board[square(5, homeRank)] && !state.board[square(6, homeRank)]
      && !isSquareAttacked(state, square(5, homeRank), enemy)
      && !isSquareAttacked(state, square(6, homeRank), enemy)) {
      pushMove(moves, state, kingSq, square(6, homeRank), { castle: kSide });
    }
    if (state.castling[qSide] && state.board[square(0, homeRank)] === rookQ
      && !state.board[square(1, homeRank)] && !state.board[square(2, homeRank)]
      && !state.board[square(3, homeRank)]
      && !isSquareAttacked(state, square(3, homeRank), enemy)
      && !isSquareAttacked(state, square(2, homeRank), enemy)) {
      pushMove(moves, state, kingSq, square(2, homeRank), { castle: qSide });
    }
  }
  return moves;
}

// Tekee siirron ja palauttaa kumous­tiedot. Ei tarkista laillisuutta.
export function applyMove(state, move) {
  const undo = {
    move,
    captured: state.board[move.to],
    capturedEpSquare: -1,
    castling: { ...state.castling },
    ep: state.ep,
    halfmove: state.halfmove,
    fullmove: state.fullmove,
  };
  const color = state.turn;
  const piece = state.board[move.from];
  state.board[move.from] = null;
  if (move.isEnPassant) {
    const capSq = square(fileOf(move.to), rankOf(move.from));
    undo.captured = state.board[capSq];
    undo.capturedEpSquare = capSq;
    state.board[capSq] = null;
  }
  state.board[move.to] = move.promotion || piece;
  if (move.castle) {
    const homeRank = color === 'w' ? 7 : 0;
    if (move.castle === 'K' || move.castle === 'k') {
      state.board[square(5, homeRank)] = state.board[square(7, homeRank)];
      state.board[square(7, homeRank)] = null;
    } else {
      state.board[square(3, homeRank)] = state.board[square(0, homeRank)];
      state.board[square(0, homeRank)] = null;
    }
  }
  // Linnoitusoikeudet
  if (piece.toUpperCase() === 'K') {
    if (color === 'w') { state.castling.K = false; state.castling.Q = false; }
    else { state.castling.k = false; state.castling.q = false; }
  }
  if (move.from === square(0, 7) || move.to === square(0, 7)) state.castling.Q = false;
  if (move.from === square(7, 7) || move.to === square(7, 7)) state.castling.K = false;
  if (move.from === square(0, 0) || move.to === square(0, 0)) state.castling.q = false;
  if (move.from === square(7, 0) || move.to === square(7, 0)) state.castling.k = false;
  // Ohestalyöntiruutu
  state.ep = move.isDouble
    ? square(fileOf(move.from), (rankOf(move.from) + rankOf(move.to)) / 2)
    : -1;
  // Puolisiirtolaskuri
  if (piece.toUpperCase() === 'P' || move.captured || move.isEnPassant) state.halfmove = 0;
  else state.halfmove++;
  if (color === 'b') state.fullmove++;
  state.turn = otherColor(color);
  return undo;
}

export function undoMove(state, undo) {
  const move = undo.move;
  state.turn = otherColor(state.turn);
  state.board[move.from] = move.piece;
  state.board[move.to] = null;
  if (move.isEnPassant) {
    state.board[undo.capturedEpSquare] = undo.captured;
  } else if (undo.captured) {
    state.board[move.to] = undo.captured;
  }
  if (move.castle) {
    const color = pieceColor(move.piece);
    const homeRank = color === 'w' ? 7 : 0;
    if (move.castle === 'K' || move.castle === 'k') {
      state.board[square(7, homeRank)] = state.board[square(5, homeRank)];
      state.board[square(5, homeRank)] = null;
    } else {
      state.board[square(0, homeRank)] = state.board[square(3, homeRank)];
      state.board[square(3, homeRank)] = null;
    }
  }
  state.castling = undo.castling;
  state.ep = undo.ep;
  state.halfmove = undo.halfmove;
  state.fullmove = undo.fullmove;
}

export function legalMoves(state) {
  const result = [];
  for (const move of pseudoLegalMoves(state)) {
    const undo = applyMove(state, move);
    if (!isInCheck(state, otherColor(state.turn))) result.push(move);
    undoMove(state, undo);
  }
  return result;
}

// Etsii laillisen siirron ruuduista; promotion 'Q'|'R'|'B'|'N' (tai null).
export function findLegalMove(state, from, to, promotion = null) {
  const wanted = promotion
    ? (state.turn === 'w' ? promotion.toUpperCase() : promotion.toLowerCase())
    : null;
  for (const move of legalMoves(state)) {
    if (move.from !== from || move.to !== to) continue;
    if (move.promotion) {
      if (wanted && move.promotion === wanted) return move;
      if (!wanted && move.promotion.toUpperCase() === 'Q') return move;
    } else if (!wanted) {
      return move;
    }
  }
  return null;
}

export function isInsufficientMaterial(state) {
  const pieces = [];
  for (let i = 0; i < 64; i++) {
    const p = state.board[i];
    if (p && p.toUpperCase() !== 'K') pieces.push(p.toUpperCase());
  }
  if (pieces.length === 0) return true;
  if (pieces.length === 1 && (pieces[0] === 'B' || pieces[0] === 'N')) return true;
  return false;
}

// 'ongoing' | 'checkmate' | 'stalemate' | 'draw-fifty' | 'draw-material'
export function gameStatus(state) {
  const moves = legalMoves(state);
  const inCheck = isInCheck(state, state.turn);
  if (moves.length === 0) {
    return inCheck
      ? { status: 'checkmate', winner: otherColor(state.turn), inCheck: true }
      : { status: 'stalemate', winner: null, inCheck: false };
  }
  if (state.halfmove >= 100) return { status: 'draw-fifty', winner: null, inCheck };
  if (isInsufficientMaterial(state)) return { status: 'draw-material', winner: null, inCheck };
  return { status: 'ongoing', winner: null, inCheck };
}

// Perft-laskenta: lehtisolmujen määrä syvyydellä `depth`.
export function perft(state, depth) {
  if (depth === 0) return 1;
  let nodes = 0;
  for (const move of legalMoves(state)) {
    const undo = applyMove(state, move);
    nodes += perft(state, depth - 1);
    undoMove(state, undo);
  }
  return nodes;
}

const PIECE_LETTER = { K: 'K', Q: 'Q', R: 'R', B: 'B', N: 'N' };

export function toSAN(state, move) {
  if (move.castle) return (move.castle === 'K' || move.castle === 'k' ? 'O-O' : 'O-O-O')
    + suffix(state, move);
  const type = move.piece.toUpperCase();
  let san = '';
  if (type === 'P') {
    if (move.captured || move.isEnPassant) san += 'abcdefgh'[fileOf(move.from)] + 'x';
    san += squareName(move.to);
    if (move.promotion) san += '=' + move.promotion.toUpperCase();
  } else {
    san += PIECE_LETTER[type];
    const others = legalMoves(state).filter(
      (m) => m.piece === move.piece && m.to === move.to && m.from !== move.from,
    );
    if (others.length) {
      const sameFile = others.some((m) => fileOf(m.from) === fileOf(move.from));
      const sameRank = others.some((m) => rankOf(m.from) === rankOf(move.from));
      if (!sameFile) san += 'abcdefgh'[fileOf(move.from)];
      else if (!sameRank) san += String(8 - rankOf(move.from));
      else san += squareName(move.from);
    }
    if (move.captured) san += 'x';
    san += squareName(move.to);
  }
  return san + suffix(state, move);
}

function suffix(state, move) {
  const undo = applyMove(state, move);
  const status = gameStatus(state);
  undoMove(state, undo);
  if (status.status === 'checkmate') return '#';
  if (status.inCheck) return '+';
  return '';
}
