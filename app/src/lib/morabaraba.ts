/**
 * Morabaraba game engine and AI.
 * Follows Mind Sports South Africa Generally Accepted Rules:
 *  - 24 junctions across 3 concentric squares.
 *  - 20 straight lines of 3 (12 on square sides, 4 crosses, 4 corner diagonals).
 *  - 12 cows each (Dark = 1, Light = 2). Dark plays first.
 *  - Stage 1: Placing (12 cows each).
 *  - Stage 2: Moving (along connected lines).
 *  - Stage 3: Flying (when a player has exactly 3 cows left).
 *  - Mills: 3 in a line. Shooting removes an opponent cow not in a mill (unless all are).
 *  - Win: opponent reduced to 2 cows or has no legal moves.
 */

export type Player = 1 | 2; // 1 = Dark (Player), 2 = Light (Opponent / CPU)
export type BoardPoint = 0 | 1 | 2; // 0 = empty

export interface PointDef {
  id: string; // e.g. 'E1', 'A4', 'R7'
  name: string;
  x: number; // 0..6
  y: number; // 0..6
}

// 24 points: 0..7 = E (outer), 8..15 = A (middle), 16..23 = R (inner)
export const POINTS: PointDef[] = [
  // Outer square (E)
  { id: 'E1', name: 'Outer Top-Left', x: 0, y: 0 },
  { id: 'E2', name: 'Outer Top-Mid', x: 3, y: 0 },
  { id: 'E3', name: 'Outer Top-Right', x: 6, y: 0 },
  { id: 'E4', name: 'Outer Mid-Right', x: 6, y: 3 },
  { id: 'E5', name: 'Outer Bot-Right', x: 6, y: 6 },
  { id: 'E6', name: 'Outer Bot-Mid', x: 3, y: 6 },
  { id: 'E7', name: 'Outer Bot-Left', x: 0, y: 6 },
  { id: 'E8', name: 'Outer Mid-Left', x: 0, y: 3 },
  // Middle square (A)
  { id: 'A1', name: 'Middle Top-Left', x: 1, y: 1 },
  { id: 'A2', name: 'Middle Top-Mid', x: 3, y: 1 },
  { id: 'A3', name: 'Middle Top-Right', x: 5, y: 1 },
  { id: 'A4', name: 'Middle Mid-Right', x: 5, y: 3 },
  { id: 'A5', name: 'Middle Bot-Right', x: 5, y: 5 },
  { id: 'A6', name: 'Middle Bot-Mid', x: 3, y: 5 },
  { id: 'A7', name: 'Middle Bot-Left', x: 1, y: 5 },
  { id: 'A8', name: 'Middle Mid-Left', x: 1, y: 3 },
  // Inner square (R)
  { id: 'R1', name: 'Inner Top-Left', x: 2, y: 2 },
  { id: 'R2', name: 'Inner Top-Mid', x: 3, y: 2 },
  { id: 'R3', name: 'Inner Top-Right', x: 4, y: 2 },
  { id: 'R4', name: 'Inner Mid-Right', x: 4, y: 3 },
  { id: 'R5', name: 'Inner Bot-Right', x: 4, y: 4 },
  { id: 'R6', name: 'Inner Bot-Mid', x: 3, y: 4 },
  { id: 'R7', name: 'Inner Bot-Left', x: 2, y: 4 },
  { id: 'R8', name: 'Inner Mid-Left', x: 2, y: 3 },
];

/** Adjacency list: for each point, indices of neighbouring connected points. */
export const ADJACENT: number[][] = [
  /* 0: E1 */ [1, 7, 8],
  /* 1: E2 */ [0, 2, 9],
  /* 2: E3 */ [1, 3, 10],
  /* 3: E4 */ [2, 4, 11],
  /* 4: E5 */ [3, 5, 12],
  /* 5: E6 */ [4, 6, 13],
  /* 6: E7 */ [5, 7, 14],
  /* 7: E8 */ [6, 0, 15],
  /* 8: A1 */ [0, 9, 15, 16],
  /* 9: A2 */ [1, 8, 10, 17],
  /* 10: A3 */ [2, 9, 11, 18],
  /* 11: A4 */ [3, 10, 12, 19],
  /* 12: A5 */ [4, 11, 13, 20],
  /* 13: A6 */ [5, 12, 14, 21],
  /* 14: A7 */ [6, 13, 15, 22],
  /* 15: A8 */ [7, 14, 8, 23],
  /* 16: R1 */ [8, 17, 23],
  /* 17: R2 */ [9, 16, 18],
  /* 18: R3 */ [10, 17, 19],
  /* 19: R4 */ [11, 18, 20],
  /* 20: R5 */ [12, 19, 21],
  /* 21: R6 */ [13, 20, 22],
  /* 22: R7 */ [14, 21, 23],
  /* 23: R8 */ [15, 22, 16],
];

/** All 20 straight lines of 3 points (mills). */
export const MILLS: [number, number, number][] = [
  // Outer square
  [0, 1, 2],
  [2, 3, 4],
  [4, 5, 6],
  [6, 7, 0],
  // Middle square
  [8, 9, 10],
  [10, 11, 12],
  [12, 13, 14],
  [14, 15, 8],
  // Inner square
  [16, 17, 18],
  [18, 19, 20],
  [20, 21, 22],
  [22, 23, 16],
  // Crosses (midpoints)
  [1, 9, 17],
  [3, 11, 19],
  [5, 13, 21],
  [7, 15, 23],
  // Corner diagonals (unique to Morabaraba)
  [0, 8, 16],
  [2, 10, 18],
  [4, 12, 20],
  [6, 14, 22],
];

export const TOTAL_COWS = 12;

export interface MorabarabaState {
  board: BoardPoint[]; // 24 entries
  turn: Player;
  phase: 'placing' | 'moving';
  unplaced: { 1: number; 2: number };
  cowsOnBoard: { 1: number; 2: number };
  shooting: boolean;
  winner?: Player | 'draw';
  message: string;
  history: string[];
}

export function initialGameState(): MorabarabaState {
  return {
    board: new Array(24).fill(0),
    turn: 1,
    phase: 'placing',
    unplaced: { 1: TOTAL_COWS, 2: TOTAL_COWS },
    cowsOnBoard: { 1: 0, 2: 0 },
    shooting: false,
    message: 'Dark places a cow (12 left)',
    history: [],
  };
}

/** Check if a point is part of any active mill for a player. */
export function isPointInMill(board: BoardPoint[], idx: number, player: Player): boolean {
  if (board[idx] !== player) return false;
  return MILLS.some(([a, b, c]) => (a === idx || b === idx || c === idx) && board[a] === player && board[b] === player && board[c] === player);
}

/** Count how many new mills were formed by placing / moving to point `idx`. */
export function millsFormedBy(board: BoardPoint[], idx: number, player: Player): number {
  return MILLS.filter(([a, b, c]) => (a === idx || b === idx || c === idx) && board[a] === player && board[b] === player && board[c] === player).length;
}

/** All valid points a player can shoot from their opponent. */
export function shootablePoints(board: BoardPoint[], opponent: Player): number[] {
  const opponentPieces: number[] = [];
  board.forEach((val, i) => {
    if (val === opponent) opponentPieces.push(i);
  });
  if (opponentPieces.length === 0) return [];
  // MSSA rule: a cow in a mill cannot be shot unless ALL opponent cows are in mills
  const notInMill = opponentPieces.filter((i) => !isPointInMill(board, i, opponent));
  return notInMill.length > 0 ? notInMill : opponentPieces;
}

/** Check if a player can move (in moving/flying phase). */
export function canPlayerMove(board: BoardPoint[], player: Player, flying: boolean): boolean {
  const playerPieces: number[] = [];
  board.forEach((val, i) => {
    if (val === player) playerPieces.push(i);
  });
  if (playerPieces.length === 0) return false;
  if (flying) {
    return board.some((val) => val === 0);
  }
  return playerPieces.some((from) => ADJACENT[from].some((to) => board[to] === 0));
}

/** Apply a place action. */
export function placeCow(state: MorabarabaState, idx: number): MorabarabaState {
  if (state.phase !== 'placing' || state.shooting || state.winner || state.board[idx] !== 0) return state;
  const p = state.turn;
  const nextBoard = [...state.board];
  nextBoard[idx] = p;
  const nextUnplaced = { ...state.unplaced, [p]: state.unplaced[p] - 1 };
  const nextCowsOnBoard = { ...state.cowsOnBoard, [p]: state.cowsOnBoard[p] + 1 };
  const pointName = POINTS[idx].id;

  const formed = millsFormedBy(nextBoard, idx, p);
  const nextPhase = nextUnplaced[1] === 0 && nextUnplaced[2] === 0 ? 'moving' : 'placing';

  if (formed > 0) {
    const opp: Player = p === 1 ? 2 : 1;
    const targets = shootablePoints(nextBoard, opp);
    return {
      ...state,
      board: nextBoard,
      unplaced: nextUnplaced,
      cowsOnBoard: nextCowsOnBoard,
      phase: nextPhase,
      shooting: targets.length > 0,
      message: targets.length > 0 ? `${p === 1 ? 'Dark' : 'Light'} formed a mill! Shoot an opponent’s cow.` : `${p === 1 ? 'Dark' : 'Light'} formed a mill!`,
      history: [...state.history, `${p === 1 ? 'Dark' : 'Light'} placed on ${pointName} (Mill!)`],
    };
  }

  const nextTurn: Player = p === 1 ? 2 : 1;
  const unplacedLeft = nextUnplaced[nextTurn];
  const nextMsg =
    nextPhase === 'placing'
      ? `${nextTurn === 1 ? 'Dark' : 'Light'} places a cow (${unplacedLeft} left)`
      : `${nextTurn === 1 ? 'Dark' : 'Light'}’s turn to move`;

  return {
    ...state,
    board: nextBoard,
    turn: nextTurn,
    unplaced: nextUnplaced,
    cowsOnBoard: nextCowsOnBoard,
    phase: nextPhase,
    message: nextMsg,
    history: [...state.history, `${p === 1 ? 'Dark' : 'Light'} placed on ${pointName}`],
  };
}

/** Apply a move action (regular or flying). */
export function moveCow(state: MorabarabaState, from: number, to: number): MorabarabaState {
  if (state.phase !== 'moving' || state.shooting || state.winner) return state;
  const p = state.turn;
  if (state.board[from] !== p || state.board[to] !== 0) return state;

  const isFlying = state.cowsOnBoard[p] === 3;
  if (!isFlying && !ADJACENT[from].includes(to)) return state;

  const nextBoard = [...state.board];
  nextBoard[from] = 0;
  nextBoard[to] = p;

  const formed = millsFormedBy(nextBoard, to, p);
  const fromName = POINTS[from].id;
  const toName = POINTS[to].id;

  if (formed > 0) {
    const opp: Player = p === 1 ? 2 : 1;
    const targets = shootablePoints(nextBoard, opp);
    return {
      ...state,
      board: nextBoard,
      shooting: targets.length > 0,
      message: `${p === 1 ? 'Dark' : 'Light'} formed a mill! Shoot an opponent’s cow.`,
      history: [...state.history, `${p === 1 ? 'Dark' : 'Light'} ${isFlying ? 'flew' : 'moved'} ${fromName} → ${toName} (Mill!)`],
    };
  }

  const nextTurn: Player = p === 1 ? 2 : 1;
  const oppFlying = state.cowsOnBoard[nextTurn] === 3;
  const oppCanMove = canPlayerMove(nextBoard, nextTurn, oppFlying);

  if (!oppCanMove) {
    return {
      ...state,
      board: nextBoard,
      turn: nextTurn,
      winner: p,
      message: `${nextTurn === 1 ? 'Dark' : 'Light'} is blocked! ${p === 1 ? 'Dark' : 'Light'} wins!`,
      history: [...state.history, `${p === 1 ? 'Dark' : 'Light'} moved ${fromName} → ${toName} (Wins by block)`],
    };
  }

  return {
    ...state,
    board: nextBoard,
    turn: nextTurn,
    message: `${nextTurn === 1 ? 'Dark' : 'Light'}’s turn to move${oppFlying ? ' (Flying!)' : ''}`,
    history: [...state.history, `${p === 1 ? 'Dark' : 'Light'} ${isFlying ? 'flew' : 'moved'} ${fromName} → ${toName}`],
  };
}

/** Apply a shoot action. */
export function shootCow(state: MorabarabaState, idx: number): MorabarabaState {
  if (!state.shooting || state.winner) return state;
  const p = state.turn;
  const opp: Player = p === 1 ? 2 : 1;
  const targets = shootablePoints(state.board, opp);
  if (!targets.includes(idx)) return state;

  const nextBoard = [...state.board];
  nextBoard[idx] = 0;
  const nextCowsOnBoard = { ...state.cowsOnBoard, [opp]: state.cowsOnBoard[opp] - 1 };
  const targetName = POINTS[idx].id;

  // Check win condition in moving phase: opponent down to 2 cows
  if (state.phase === 'moving' && nextCowsOnBoard[opp] <= 2) {
    return {
      ...state,
      board: nextBoard,
      cowsOnBoard: nextCowsOnBoard,
      shooting: false,
      winner: p,
      message: `${opp === 1 ? 'Dark' : 'Light'} is down to 2 cows! ${p === 1 ? 'Dark' : 'Light'} wins!`,
      history: [...state.history, `${p === 1 ? 'Dark' : 'Light'} shot ${targetName} (Wins!)`],
    };
  }

  const nextTurn = opp;
  const inPlacing = state.phase === 'placing';
  let nextMsg = '';
  if (inPlacing) {
    nextMsg = `${nextTurn === 1 ? 'Dark' : 'Light'} places a cow (${state.unplaced[nextTurn]} left)`;
  } else {
    const oppFlying = nextCowsOnBoard[nextTurn] === 3;
    const oppCanMove = canPlayerMove(nextBoard, nextTurn, oppFlying);
    if (!oppCanMove) {
      return {
        ...state,
        board: nextBoard,
        cowsOnBoard: nextCowsOnBoard,
        shooting: false,
        turn: nextTurn,
        winner: p,
        message: `${nextTurn === 1 ? 'Dark' : 'Light'} has no legal moves! ${p === 1 ? 'Dark' : 'Light'} wins!`,
        history: [...state.history, `${p === 1 ? 'Dark' : 'Light'} shot ${targetName} (Wins by block)`],
      };
    }
    nextMsg = `${nextTurn === 1 ? 'Dark' : 'Light'}’s turn to move${oppFlying ? ' (Flying!)' : ''}`;
  }

  return {
    ...state,
    board: nextBoard,
    cowsOnBoard: nextCowsOnBoard,
    shooting: false,
    turn: nextTurn,
    message: nextMsg,
    history: [...state.history, `${p === 1 ? 'Dark' : 'Light'} shot ${targetName}`],
  };
}

// ---------------------------------------------------------------- AI Opponent

export type Difficulty = 'easy' | 'medium' | 'hard';

/** Pick the best computer move (for Player 2 = Light). */
export function computeAiMove(state: MorabarabaState, diff: Difficulty = 'medium'): MorabarabaState {
  if (state.turn !== 2 || state.winner) return state;

  if (state.shooting) {
    const targets = shootablePoints(state.board, 1);
    if (targets.length === 0) return { ...state, shooting: false, turn: 1 };
    // Hard: prioritize shooting cows that break an opponent mill or block a potential mill
    let pick = targets[0];
    if (diff !== 'easy') {
      const best = targets.find((t) => isPointInMill(state.board, t, 1)) ?? targets[0];
      pick = best;
    } else {
      pick = targets[Math.floor(Math.random() * targets.length)];
    }
    return shootCow(state, pick);
  }

  if (state.phase === 'placing') {
    const emptyIndices: number[] = [];
    state.board.forEach((v, i) => {
      if (v === 0) emptyIndices.push(i);
    });
    if (emptyIndices.length === 0) return state;

    if (diff !== 'easy') {
      // 1. Can we form a mill?
      for (const idx of emptyIndices) {
        const testBoard = [...state.board];
        testBoard[idx] = 2;
        if (millsFormedBy(testBoard, idx, 2) > 0) return placeCow(state, idx);
      }
      // 2. Can we block the opponent from forming a mill?
      for (const idx of emptyIndices) {
        const testBoard = [...state.board];
        testBoard[idx] = 1;
        if (millsFormedBy(testBoard, idx, 1) > 0) return placeCow(state, idx);
      }
      // 3. Medium/Hard: prefer high-connectivity junctions (midpoints and cross points)
      if (diff === 'hard') {
        emptyIndices.sort((a, b) => ADJACENT[b].length - ADJACENT[a].length);
        return placeCow(state, emptyIndices[0]);
      }
    }

    const randIdx = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    return placeCow(state, randIdx);
  }

  // Moving phase
  const cpuPieces: number[] = [];
  state.board.forEach((v, i) => {
    if (v === 2) cpuPieces.push(i);
  });
  const isFlying = state.cowsOnBoard[2] === 3;

  interface CandidateMove {
    from: number;
    to: number;
    makesMill: boolean;
  }
  const moves: CandidateMove[] = [];

  for (const from of cpuPieces) {
    const destinations = isFlying ? state.board.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0) : ADJACENT[from].filter((to) => state.board[to] === 0);
    for (const to of destinations) {
      const testBoard = [...state.board];
      testBoard[from] = 0;
      testBoard[to] = 2;
      const makesMill = millsFormedBy(testBoard, to, 2) > 0;
      moves.push({ from, to, makesMill });
    }
  }

  if (moves.length === 0) return state;

  if (diff !== 'easy') {
    const millMove = moves.find((m) => m.makesMill);
    if (millMove) return moveCow(state, millMove.from, millMove.to);
  }

  const chosen = moves[Math.floor(Math.random() * moves.length)];
  return moveCow(state, chosen.from, chosen.to);
}
