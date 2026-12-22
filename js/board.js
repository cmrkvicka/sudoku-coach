/**
 * Sudoku Coach — Core Board Model, Coordinates, Bitmasks & Validator
 * Mirrors SudokuWiki.org conventions (A1-J9 skipping 'I', plus rYcX toggle).
 */
(function (global) {
  'use strict';

  const ROW_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J']; // SudokuWiki omits 'I'
  const ALL_CANDS = 0x3FE; // bits 1..9 set (0b11_1111_1110)

  // Precompute houses (rows, cols, boxes) and peer sets
  const ROWS = Array.from({ length: 9 }, (_, r) =>
    Array.from({ length: 9 }, (_, c) => r * 9 + c)
  );
  const COLS = Array.from({ length: 9 }, (_, c) =>
    Array.from({ length: 9 }, (_, r) => r * 9 + c)
  );
  const BOXES = Array.from({ length: 9 }, (_, b) => {
    const br = Math.floor(b / 3) * 3;
    const bc = (b % 3) * 3;
    const cells = [];
    for (let dr = 0; dr < 3; dr++) {
      for (let dc = 0; dc < 3; dc++) {
        cells.push((br + dr) * 9 + (bc + dc));
      }
    }
    return cells;
  });

  const ALL_UNITS = [
    ...ROWS.map((cells, index) => ({ type: 'row', index, cells })),
    ...COLS.map((cells, index) => ({ type: 'col', index, cells })),
    ...BOXES.map((cells, index) => ({ type: 'box', index, cells })),
  ];

  const PEERS = Array.from({ length: 81 }, (_, i) => {
    const r = Math.floor(i / 9);
    const c = i % 9;
    const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
    const set = new Set([...ROWS[r], ...COLS[c], ...BOXES[b]]);
    set.delete(i);
    return Array.from(set).sort((a, b2) => a - b2);
  });

  const PEER_SETS = PEERS.map((arr) => new Set(arr));

  function rowOf(cell) { return Math.floor(cell / 9); }
  function colOf(cell) { return cell % 9; }
  function boxOf(cell) { return Math.floor(rowOf(cell) / 3) * 3 + Math.floor(colOf(cell) / 3); }

  function sees(a, b) {
    return a !== b && PEER_SETS[a].has(b);
  }

  function commonPeers(cells) {
    if (!cells.length) return [];
    let result = PEERS[cells[0]];
    for (let k = 1; k < cells.length; k++) {
      const pSet = PEER_SETS[cells[k]];
      result = result.filter((c) => pSet.has(c));
    }
    return result;
  }

  function bit(d) { return 1 << d; }

  function popcount(mask) {
    let n = mask;
    let count = 0;
    while (n) {
      n &= n - 1;
      count++;
    }
    return count;
  }

  function maskToDigits(mask) {
    const out = [];
    for (let d = 1; d <= 9; d++) {
      if (mask & (1 << d)) out.push(d);
    }
    return out;
  }

  function digitsToMask(digits) {
    let m = 0;
    for (const d of digits) m |= 1 << d;
    return m;
  }

  function formatCell(cell, style) {
    const r = rowOf(cell);
    const c = colOf(cell);
    if (style === 'rc') return `r${r + 1}c${c + 1}`;
    return `${ROW_LETTERS[r]}${c + 1}`;
  }

  function formatCells(cells, style) {
    return cells.map((c) => formatCell(c, style)).join(', ');
  }

  function formatUnit(type, index, style) {
    if (type === 'row') {
      return style === 'rc' ? `Row ${index + 1}` : `Row ${ROW_LETTERS[index]}`;
    }
    if (type === 'col') return `Column ${index + 1}`;
    return `Box ${index + 1}`;
  }

  /**
   * Create a fresh board state from an 81-char string (or 81-int array)
   * givens: boolean[81] (optional; defaults to all non-zero digits)
   */
  function createBoard(input, givensInput) {
    const values = new Int8Array(81);
    const givens = new Uint8Array(81);
    if (typeof input === 'string') {
      const cleaned = input.replace(/[^0-9.]/g, '');
      for (let i = 0; i < 81 && i < cleaned.length; i++) {
        const ch = cleaned[i];
        const v = ch === '.' ? 0 : parseInt(ch, 10);
        values[i] = v >= 1 && v <= 9 ? v : 0;
        givens[i] = givensInput ? (givensInput[i] ? 1 : 0) : (values[i] ? 1 : 0);
      }
    } else if (input && input.length === 81) {
      for (let i = 0; i < 81; i++) {
        const v = input[i] | 0;
        values[i] = v >= 1 && v <= 9 ? v : 0;
        givens[i] = givensInput ? (givensInput[i] ? 1 : 0) : (values[i] ? 1 : 0);
      }
    }
    const candidates = new Int16Array(81);
    const board = { values, givens, candidates };
    recomputeCandidates(board);
    return board;
  }

  function cloneBoard(board) {
    return {
      values: new Int8Array(board.values),
      givens: new Uint8Array(board.givens),
      candidates: new Int16Array(board.candidates),
    };
  }

  function recomputeCandidates(board) {
    for (let i = 0; i < 81; i++) {
      if (board.values[i] !== 0) {
        board.candidates[i] = 0;
        continue;
      }
      let mask = ALL_CANDS;
      const peers = PEERS[i];
      for (let p = 0; p < peers.length; p++) {
        const pv = board.values[peers[p]];
        if (pv) mask &= ~(1 << pv);
      }
      board.candidates[i] = mask;
    }
    return board;
  }

  /**
   * Place a digit and automatically prune it from peer candidates
   */
  function placeDigit(board, cell, digit) {
    board.values[cell] = digit;
    board.candidates[cell] = 0;
    const b = ~(1 << digit);
    const peers = PEERS[cell];
    for (let p = 0; p < peers.length; p++) {
      board.candidates[peers[p]] &= b;
    }
  }

  function eliminateCandidate(board, cell, digit) {
    const mask = 1 << digit;
    if (board.candidates[cell] & mask) {
      board.candidates[cell] &= ~mask;
      return true;
    }
    return false;
  }

  function isSolved(board) {
    for (let i = 0; i < 81; i++) {
      if (board.values[i] === 0) return false;
    }
    return findConflicts(board).length === 0;
  }

  function findConflicts(board) {
    const conflicts = new Set();
    for (let i = 0; i < 81; i++) {
      const v = board.values[i];
      if (!v) continue;
      const peers = PEERS[i];
      for (let p = 0; p < peers.length; p++) {
        if (board.values[peers[p]] === v) {
          conflicts.add(i);
          conflicts.add(peers[p]);
        }
      }
    }
    return Array.from(conflicts).sort((a, b) => a - b);
  }

  function toBoardString(board) {
    let s = '';
    for (let i = 0; i < 81; i++) s += board.values[i] ? String(board.values[i]) : '0';
    return s;
  }

  /**
   * Fast backtracking solver with MRV heuristic.
   * Returns { count, solution } where count is capped at maxSolutions (default 2).
   */
  function solveExact(valuesInput, maxSolutions) {
    const limit = maxSolutions || 2;
    const grid = new Int8Array(81);
    const rowMask = new Int16Array(9);
    const colMask = new Int16Array(9);
    const boxMask = new Int16Array(9);

    for (let i = 0; i < 81; i++) {
      const v = valuesInput[i] | 0;
      if (v < 0 || v > 9) return { count: 0, solution: null };
      grid[i] = v;
      if (v !== 0) {
        const b = 1 << v;
        const r = rowOf(i), c = colOf(i), bx = boxOf(i);
        if ((rowMask[r] & b) || (colMask[c] & b) || (boxMask[bx] & b)) {
          return { count: 0, solution: null };
        }
        rowMask[r] |= b;
        colMask[c] |= b;
        boxMask[bx] |= b;
      }
    }

    let count = 0;
    let firstSolution = null;

    function dfs() {
      if (count >= limit) return;

      // Find empty cell with fewest candidates (MRV)
      let bestCell = -1;
      let bestMask = 0;
      let bestCount = 10;

      for (let i = 0; i < 81; i++) {
        if (grid[i] !== 0) continue;
        const r = rowOf(i), c = colOf(i), bx = boxOf(i);
        const mask = ALL_CANDS & ~(rowMask[r] | colMask[c] | boxMask[bx]);
        if (mask === 0) return; // dead end
        const cnt = popcount(mask);
        if (cnt < bestCount) {
          bestCount = cnt;
          bestCell = i;
          bestMask = mask;
          if (cnt === 1) break;
        }
      }

      if (bestCell === -1) {
        count++;
        if (!firstSolution) firstSolution = new Int8Array(grid);
        return;
      }

      const r = rowOf(bestCell), c = colOf(bestCell), bx = boxOf(bestCell);
      let m = bestMask;
      while (m) {
        const lsb = m & -m;
        m ^= lsb;
        const d = Math.clz32(lsb) ^ 31; // digit 1..9
        grid[bestCell] = d;
        rowMask[r] |= lsb;
        colMask[c] |= lsb;
        boxMask[bx] |= lsb;
        dfs();
        grid[bestCell] = 0;
        rowMask[r] ^= lsb;
        colMask[c] ^= lsb;
        boxMask[bx] ^= lsb;
        if (count >= limit) return;
      }
    }

    dfs();
    return { count, solution: firstSolution };
  }

  /**
   * Check user entries & pencil marks against the puzzle's unique solution (from givens).
   */
  function auditAgainstSolution(board) {
    const givensGrid = new Int8Array(81);
    let givenCount = 0;
    for (let i = 0; i < 81; i++) {
      if (board.givens[i] && board.values[i]) {
        givensGrid[i] = board.values[i];
        givenCount++;
      }
    }
    const baseCheck = givenCount > 0 ? solveExact(givensGrid, 2) : solveExact(board.values, 2);
    if (baseCheck.count === 0) {
      return { status: 'invalid', message: 'The starting clues have no valid solution.' };
    }
    if (baseCheck.count > 1) {
      // Check current board too
      const curCheck = solveExact(board.values, 2);
      return {
        status: curCheck.count === 1 ? 'unique_current' : 'multiple',
        solution: curCheck.solution,
        wrongValues: [],
        missingCandidates: [],
        message: 'Board currently has multiple solutions (may be missing a scanned digit).',
      };
    }

    const sol = baseCheck.solution;
    const wrongValues = [];
    const missingCandidates = [];
    for (let i = 0; i < 81; i++) {
      if (board.values[i] !== 0 && board.values[i] !== sol[i]) {
        wrongValues.push({ cell: i, placed: board.values[i], expected: sol[i] });
      } else if (board.values[i] === 0 && !(board.candidates[i] & (1 << sol[i]))) {
        missingCandidates.push({ cell: i, digit: sol[i] });
      }
    }
    return {
      status: 'unique',
      solution: sol,
      wrongValues,
      missingCandidates,
      message: wrongValues.length === 0 && missingCandidates.length === 0
        ? 'Board is valid with a unique solution.'
        : 'Found mistakes compared to the unique solution.',
    };
  }

  // Curated puzzles including the user's exact Mar 23 Master screenshot!
  const SAMPLE_PUZZLES = [
    {
      id: 'mar23-master',
      name: 'Mar 23 — Master (Your Screenshot)',
      source: 'Sudoku a Day',
      grid: '000420000000003080905008006000060059000050300004700010010006700000000600002910004',
    },
    {
      id: 'tough-xwing-ywing',
      name: 'Tough — X-Wing & Y-Wing',
      source: 'Practice',
      grid: '309000400200709000087000000750060230600904008028050041000000590000106007006000104',
    },
    {
      id: 'tough-colouring',
      name: 'Tough — Simple Colouring',
      source: 'Practice',
      grid: '000014000030000200070000000000900030601000000000008020000010400005060000070800000',
    },
    {
      id: 'diabolical-xychain',
      name: 'Diabolical — XY-Chain & Y-Wing',
      source: 'Practice',
      grid: '480300000000000071020000000705000060000200800000000000001076000300000400000050000',
    },
  ];

  global.SudokuBoard = {
    ROW_LETTERS,
    ALL_CANDS,
    ROWS,
    COLS,
    BOXES,
    ALL_UNITS,
    PEERS,
    PEER_SETS,
    rowOf,
    colOf,
    boxOf,
    sees,
    commonPeers,
    bit,
    popcount,
    maskToDigits,
    digitsToMask,
    formatCell,
    formatCells,
    formatUnit,
    createBoard,
    cloneBoard,
    recomputeCandidates,
    placeDigit,
    eliminateCandidate,
    isSolved,
    findConflicts,
    toBoardString,
    solveExact,
    auditAgainstSolution,
    SAMPLE_PUZZLES,
  };
})(typeof window !== 'undefined' ? window : globalThis);
