/**
 * Sudoku Coach — Human-Style Deduction Engine
 * Aligned with SudokuWiki.org strategy taxonomy, naming, ordering, and visual conventions.
 */
(function (global) {
  'use strict';

  const B = global.SudokuBoard;

  const WIKI_BASE = 'https://www.sudokuwiki.org/';

  const STRATEGIES = [
    // Basic Tier
    { id: 'naked-single', name: 'Naked Single', tier: 'Basic', wikiUrl: WIKI_BASE + 'Getting_Started', defaultEnabled: true },
    { id: 'hidden-single', name: 'Hidden Single', tier: 'Basic', wikiUrl: WIKI_BASE + 'Getting_Started', defaultEnabled: true },
    { id: 'naked-pair', name: 'Naked Pair', tier: 'Basic', wikiUrl: WIKI_BASE + 'Naked_Candidates', defaultEnabled: true },
    { id: 'naked-triple', name: 'Naked Triple', tier: 'Basic', wikiUrl: WIKI_BASE + 'Naked_Candidates', defaultEnabled: true },
    { id: 'hidden-pair', name: 'Hidden Pair', tier: 'Basic', wikiUrl: WIKI_BASE + 'Hidden_Candidates', defaultEnabled: true },
    { id: 'hidden-triple', name: 'Hidden Triple', tier: 'Basic', wikiUrl: WIKI_BASE + 'Hidden_Candidates', defaultEnabled: true },
    { id: 'naked-quad', name: 'Naked Quad', tier: 'Basic', wikiUrl: WIKI_BASE + 'Naked_Candidates', defaultEnabled: true },
    { id: 'hidden-quad', name: 'Hidden Quad', tier: 'Basic', wikiUrl: WIKI_BASE + 'Hidden_Candidates', defaultEnabled: true },
    { id: 'pointing-pair', name: 'Pointing Pairs / Triples', tier: 'Basic', wikiUrl: WIKI_BASE + 'Intersection_Removal', defaultEnabled: true },
    { id: 'box-line', name: 'Box/Line Reduction', tier: 'Basic', wikiUrl: WIKI_BASE + 'Intersection_Removal', defaultEnabled: true },

    // Tough Tier
    { id: 'x-wing', name: 'X-Wing', tier: 'Tough', wikiUrl: WIKI_BASE + 'X_Wing_Strategy', defaultEnabled: true },
    { id: 'skyscraper', name: 'Skyscraper', tier: 'Tough', wikiUrl: WIKI_BASE + 'X_Cycles', defaultEnabled: true },
    { id: 'two-string-kite', name: '2-String Kite', tier: 'Tough', wikiUrl: WIKI_BASE + 'X_Cycles', defaultEnabled: true },
    { id: 'simple-colouring', name: 'Simple Colouring', tier: 'Tough', wikiUrl: WIKI_BASE + 'Singles_Chains', defaultEnabled: true },
    { id: 'y-wing', name: 'Y-Wing', tier: 'Tough', wikiUrl: WIKI_BASE + 'Y_Wing_Strategy', defaultEnabled: true },
    { id: 'w-wing', name: 'W-Wing', tier: 'Tough', wikiUrl: WIKI_BASE + 'W_Wing_Strategy', defaultEnabled: true },
    { id: 'swordfish', name: 'Swordfish', tier: 'Tough', wikiUrl: WIKI_BASE + 'Sword_Fish_Strategy', defaultEnabled: true },
    { id: 'xyz-wing', name: 'XYZ-Wing', tier: 'Tough', wikiUrl: WIKI_BASE + 'XYZ_Wing', defaultEnabled: true },
    { id: 'bug-plus-one', name: 'BUG+1', tier: 'Tough', wikiUrl: WIKI_BASE + 'BUG', defaultEnabled: true },

    // Diabolical Tier
    { id: 'x-cycles', name: 'X-Cycles', tier: 'Diabolical', wikiUrl: WIKI_BASE + 'X_Cycles', defaultEnabled: true },
    { id: 'medusa-3d', name: '3D Medusa', tier: 'Diabolical', wikiUrl: WIKI_BASE + '3D_Medusa', defaultEnabled: true },
    { id: 'xy-chain', name: 'XY-Chain', tier: 'Diabolical', wikiUrl: WIKI_BASE + 'XY_Chains', defaultEnabled: true },
    { id: 'finned-x-wing', name: 'Finned X-Wing', tier: 'Diabolical', wikiUrl: WIKI_BASE + 'Finned_X_Wing', defaultEnabled: true },
    { id: 'jellyfish', name: 'Jellyfish', tier: 'Diabolical', wikiUrl: WIKI_BASE + 'Jellyfish_Strategy', defaultEnabled: true },
    { id: 'unique-rectangle', name: 'Unique Rectangle', tier: 'Diabolical', wikiUrl: WIKI_BASE + 'Unique_Rectangles', defaultEnabled: true },
    { id: 'wxyz-wing', name: 'WXYZ-Wing', tier: 'Diabolical', wikiUrl: WIKI_BASE + 'WXYZ-Wing', defaultEnabled: true },
  ];

  const STRATEGY_MAP = Object.fromEntries(STRATEGIES.map((s) => [s.id, s]));

  function makeStep(strategyId, payload) {
    const meta = STRATEGY_MAP[strategyId];
    return {
      strategyId,
      strategyName: payload.subName ? `${meta.name} (${payload.subName})` : meta.name,
      baseName: meta.name,
      tier: meta.tier,
      wikiUrl: meta.wikiUrl,
      action: payload.placements && payload.placements.length ? 'place' : 'eliminate',
      placements: payload.placements || [],
      eliminations: payload.eliminations || [],
      highlights: {
        cells: (payload.highlights && payload.highlights.cells) || [],
        candidates: (payload.highlights && payload.highlights.candidates) || [],
        links: (payload.highlights && payload.highlights.links) || [],
        units: (payload.highlights && payload.highlights.units) || [],
      },
      patternHint: payload.patternHint, // function(coordStyle) -> string
      explanation: payload.explanation, // function(coordStyle) -> string
    };
  }

  function combinations(arr, k) {
    const out = [];
    const cur = [];
    function rec(start) {
      if (cur.length === k) {
        out.push(cur.slice());
        return;
      }
      for (let i = start; i <= arr.length - (k - cur.length); i++) {
        cur.push(arr[i]);
        rec(i + 1);
        cur.pop();
      }
    }
    rec(0);
    return out;
  }

  // =========================================================================
  // 1. BASIC STRATEGIES
  // =========================================================================

  function findNakedSingle(board) {
    for (let i = 0; i < 81; i++) {
      if (board.values[i] !== 0) continue;
      const mask = board.candidates[i];
      if (B.popcount(mask) === 1) {
        const d = B.maskToDigits(mask)[0];
        return makeStep('naked-single', {
          placements: [{ cell: i, digit: d }],
          highlights: {
            cells: [{ cell: i, role: 'target' }],
            candidates: [{ cell: i, digit: d, color: 'green' }],
          },
          patternHint: (st) => `Look closely at cell ${B.formatCell(i, st)} — it only has one candidate left.`,
          explanation: (st) =>
            `${B.formatCell(i, st)} has only a single remaining candidate (${d}), so ${d} must be placed there.`,
        });
      }
    }
    return null;
  }

  function findHiddenSingle(board) {
    for (const unit of B.ALL_UNITS) {
      for (let d = 1; d <= 9; d++) {
        const bit = 1 << d;
        let found = -1;
        let count = 0;
        let alreadyPlaced = false;
        for (const cell of unit.cells) {
          if (board.values[cell] === d) {
            alreadyPlaced = true;
            break;
          }
          if (board.values[cell] === 0 && (board.candidates[cell] & bit)) {
            found = cell;
            count++;
            if (count > 1) break;
          }
        }
        if (!alreadyPlaced && count === 1) {
          return makeStep('hidden-single', {
            placements: [{ cell: found, digit: d }],
            highlights: {
              cells: [{ cell: found, role: 'target' }],
              candidates: [{ cell: found, digit: d, color: 'green' }],
              units: [{ type: unit.type, index: unit.index }],
            },
            patternHint: (st) =>
              `Look in ${B.formatUnit(unit.type, unit.index, st)} for a digit that can only go in one cell.`,
            explanation: (st) =>
              `In ${B.formatUnit(unit.type, unit.index, st)}, candidate ${d} can only appear in ${B.formatCell(found, st)}, so ${B.formatCell(found, st)} must be ${d}.`,
          });
        }
      }
    }
    return null;
  }

  function findNakedSubset(board, size, strategyId) {
    const sizeNames = { 2: 'Pair', 3: 'Triple', 4: 'Quad' };
    for (const unit of B.ALL_UNITS) {
      const eligible = unit.cells.filter(
        (c) => board.values[c] === 0 && B.popcount(board.candidates[c]) >= 2 && B.popcount(board.candidates[c]) <= size
      );
      if (eligible.length < size) continue;

      const combos = combinations(eligible, size);
      for (const cells of combos) {
        let union = 0;
        for (const c of cells) union |= board.candidates[c];
        if (B.popcount(union) !== size) continue;

        // Find eliminations in remaining cells of the unit
        const cellSet = new Set(cells);
        const eliminations = [];
        const digits = B.maskToDigits(union);
        for (const other of unit.cells) {
          if (cellSet.has(other) || board.values[other] !== 0) continue;
          const overlap = board.candidates[other] & union;
          if (overlap) {
            for (const d of B.maskToDigits(overlap)) {
              eliminations.push({ cell: other, digit: d });
            }
          }
        }
        if (!eliminations.length) continue;

        const candHighlights = [];
        for (const c of cells) {
          for (const d of B.maskToDigits(board.candidates[c])) {
            candHighlights.push({ cell: c, digit: d, color: 'green' });
          }
        }
        for (const e of eliminations) {
          candHighlights.push({ cell: e.cell, digit: e.digit, color: 'red' });
        }

        return makeStep(strategyId, {
          eliminations,
          highlights: {
            cells: cells.map((c) => ({ cell: c, role: 'base' })),
            candidates: candHighlights,
            units: [{ type: unit.type, index: unit.index }],
          },
          patternHint: (st) =>
            `Look at cells ${B.formatCells(cells, st)} in ${B.formatUnit(unit.type, unit.index, st)}.`,
          explanation: (st) =>
            `Cells ${B.formatCells(cells, st)} in ${B.formatUnit(unit.type, unit.index, st)} form a Naked ${sizeNames[size]} on {${digits.join(', ')}}. ` +
            `Those ${size} digits are locked into those ${size} cells and can be removed from other cells in ${B.formatUnit(unit.type, unit.index, st)}: ` +
            eliminations.map((e) => `${e.digit} from ${B.formatCell(e.cell, st)}`).join(', ') + '.',
        });
      }
    }
    return null;
  }

  function findHiddenSubset(board, size, strategyId) {
    const sizeNames = { 2: 'Pair', 3: 'Triple', 4: 'Quad' };
    for (const unit of B.ALL_UNITS) {
      // Map each digit to the cells in this unit containing it
      const digitCells = {};
      const activeDigits = [];
      for (let d = 1; d <= 9; d++) {
        const bit = 1 << d;
        const cells = unit.cells.filter((c) => board.values[c] === 0 && (board.candidates[c] & bit));
        if (cells.length >= 2 && cells.length <= size) {
          digitCells[d] = cells;
          activeDigits.push(d);
        }
      }
      if (activeDigits.length < size) continue;

      const combos = combinations(activeDigits, size);
      for (const digits of combos) {
        const cellSet = new Set();
        for (const d of digits) {
          for (const c of digitCells[d]) cellSet.add(c);
        }
        if (cellSet.size !== size) continue;

        const cells = Array.from(cellSet).sort((a, b) => a - b);
        const keepMask = B.digitsToMask(digits);
        const eliminations = [];
        for (const c of cells) {
          const extra = board.candidates[c] & ~keepMask;
          if (extra) {
            for (const d of B.maskToDigits(extra)) {
              eliminations.push({ cell: c, digit: d });
            }
          }
        }
        if (!eliminations.length) continue;

        const candHighlights = [];
        for (const c of cells) {
          for (const d of B.maskToDigits(board.candidates[c] & keepMask)) {
            candHighlights.push({ cell: c, digit: d, color: 'green' });
          }
        }
        for (const e of eliminations) {
          candHighlights.push({ cell: e.cell, digit: e.digit, color: 'red' });
        }

        return makeStep(strategyId, {
          eliminations,
          highlights: {
            cells: cells.map((c) => ({ cell: c, role: 'base' })),
            candidates: candHighlights,
            units: [{ type: unit.type, index: unit.index }],
          },
          patternHint: (st) =>
            `In ${B.formatUnit(unit.type, unit.index, st)}, check where candidates {${digits.join(', ')}} can go.`,
          explanation: (st) =>
            `In ${B.formatUnit(unit.type, unit.index, st)}, digits {${digits.join(', ')}} only appear in cells ${B.formatCells(cells, st)}, forming a Hidden ${sizeNames[size]}. ` +
            `All other candidates in those cells can be eliminated: ` +
            eliminations.map((e) => `${e.digit} from ${B.formatCell(e.cell, st)}`).join(', ') + '.',
        });
      }
    }
    return null;
  }

  function findPointingPair(board) {
    // Locked Candidates Type 1: within a box, all occurrences of d lie in one row or one col
    for (let b = 0; b < 9; b++) {
      const boxCells = B.BOXES[b];
      for (let d = 1; d <= 9; d++) {
        const bit = 1 << d;
        const cells = boxCells.filter((c) => board.values[c] === 0 && (board.candidates[c] & bit));
        if (cells.length < 2 || cells.length > 3) continue;

        const rows = new Set(cells.map(B.rowOf));
        const cols = new Set(cells.map(B.colOf));

        if (rows.size === 1) {
          const r = cells.map(B.rowOf)[0];
          const eliminations = B.ROWS[r]
            .filter((c) => B.boxOf(c) !== b && board.values[c] === 0 && (board.candidates[c] & bit))
            .map((c) => ({ cell: c, digit: d }));
          if (eliminations.length) {
            return makeStep('pointing-pair', {
              subName: cells.length === 2 ? 'Pointing Pair' : 'Pointing Triple',
              eliminations,
              highlights: {
                cells: cells.map((c) => ({ cell: c, role: 'base' })),
                candidates: [
                  ...cells.map((c) => ({ cell: c, digit: d, color: 'green' })),
                  ...eliminations.map((e) => ({ cell: e.cell, digit: d, color: 'red' })),
                ],
                units: [
                  { type: 'box', index: b },
                  { type: 'row', index: r },
                ],
              },
              patternHint: (st) =>
                `Look at candidate ${d} inside ${B.formatUnit('box', b, st)} — notice how it aligns along ${B.formatUnit('row', r, st)}.`,
              explanation: (st) =>
                `In ${B.formatUnit('box', b, st)}, candidate ${d} is restricted to ${B.formatCells(cells, st)}, which all lie on ${B.formatUnit('row', r, st)}. ` +
                `Therefore ${d} must occur inside ${B.formatUnit('box', b, st)} on that row, eliminating ${d} from ${B.formatCells(eliminations.map((e) => e.cell), st)}.`,
            });
          }
        }

        if (cols.size === 1) {
          const col = cells.map(B.colOf)[0];
          const eliminations = B.COLS[col]
            .filter((c) => B.boxOf(c) !== b && board.values[c] === 0 && (board.candidates[c] & bit))
            .map((c) => ({ cell: c, digit: d }));
          if (eliminations.length) {
            return makeStep('pointing-pair', {
              subName: cells.length === 2 ? 'Pointing Pair' : 'Pointing Triple',
              eliminations,
              highlights: {
                cells: cells.map((c) => ({ cell: c, role: 'base' })),
                candidates: [
                  ...cells.map((c) => ({ cell: c, digit: d, color: 'green' })),
                  ...eliminations.map((e) => ({ cell: e.cell, digit: d, color: 'red' })),
                ],
                units: [
                  { type: 'box', index: b },
                  { type: 'col', index: col },
                ],
              },
              patternHint: (st) =>
                `Look at candidate ${d} inside ${B.formatUnit('box', b, st)} — notice how it aligns along ${B.formatUnit('col', col, st)}.`,
              explanation: (st) =>
                `In ${B.formatUnit('box', b, st)}, candidate ${d} is restricted to ${B.formatCells(cells, st)}, which all lie on ${B.formatUnit('col', col, st)}. ` +
                `Therefore ${d} must occur inside ${B.formatUnit('box', b, st)} on that column, eliminating ${d} from ${B.formatCells(eliminations.map((e) => e.cell), st)}.`,
            });
          }
        }
      }
    }
    return null;
  }

  function findBoxLineReduction(board) {
    // Locked Candidates Type 2: within a row or col, all occurrences of d lie in one box
    const lineUnits = [
      ...B.ROWS.map((cells, index) => ({ type: 'row', index, cells })),
      ...B.COLS.map((cells, index) => ({ type: 'col', index, cells })),
    ];
    for (const unit of lineUnits) {
      for (let d = 1; d <= 9; d++) {
        const bit = 1 << d;
        const cells = unit.cells.filter((c) => board.values[c] === 0 && (board.candidates[c] & bit));
        if (cells.length < 2 || cells.length > 3) continue;

        const boxes = new Set(cells.map(B.boxOf));
        if (boxes.size !== 1) continue;

        const b = B.boxOf(cells[0]);
        const cellSet = new Set(cells);
        const eliminations = B.BOXES[b]
          .filter((c) => !cellSet.has(c) && board.values[c] === 0 && (board.candidates[c] & bit))
          .map((c) => ({ cell: c, digit: d }));
        if (!eliminations.length) continue;

        return makeStep('box-line', {
          eliminations,
          highlights: {
            cells: cells.map((c) => ({ cell: c, role: 'base' })),
            candidates: [
              ...cells.map((c) => ({ cell: c, digit: d, color: 'green' })),
              ...eliminations.map((e) => ({ cell: e.cell, digit: d, color: 'red' })),
            ],
            units: [
              { type: unit.type, index: unit.index },
              { type: 'box', index: b },
            ],
          },
          patternHint: (st) =>
            `In ${B.formatUnit(unit.type, unit.index, st)}, all candidates for ${d} fall inside ${B.formatUnit('box', b, st)}.`,
          explanation: (st) =>
            `In ${B.formatUnit(unit.type, unit.index, st)}, candidate ${d} only appears in ${B.formatCells(cells, st)}, which are all in ${B.formatUnit('box', b, st)}. ` +
            `That locks ${d} to that line within ${B.formatUnit('box', b, st)}, eliminating ${d} from ${B.formatCells(eliminations.map((e) => e.cell), st)}.`,
        });
      }
    }
    return null;
  }

  // =========================================================================
  // 2. TOUGH STRATEGIES
  // =========================================================================

  function findFish(board, size, strategyId) {
    const fishName = size === 2 ? 'X-Wing' : size === 3 ? 'Swordfish' : 'Jellyfish';

    // Row-based fish (eliminating in columns) & Column-based fish (eliminating in rows)
    for (const orientation of ['row', 'col']) {
      const baseUnits = orientation === 'row' ? B.ROWS : B.COLS;
      const coverUnits = orientation === 'row' ? B.COLS : B.ROWS;
      const getCoverIdx = orientation === 'row' ? B.colOf : B.rowOf;

      for (let d = 1; d <= 9; d++) {
        const bit = 1 << d;
        const candidateLines = [];
        for (let i = 0; i < 9; i++) {
          const cells = baseUnits[i].filter((c) => board.values[c] === 0 && (board.candidates[c] & bit));
          if (cells.length >= 2 && cells.length <= size) {
            candidateLines.push({ index: i, cells, covers: cells.map(getCoverIdx) });
          }
        }
        if (candidateLines.length < size) continue;

        const combos = combinations(candidateLines, size);
        for (const lines of combos) {
          const coverSet = new Set();
          for (const line of lines) {
            for (const ci of line.covers) coverSet.add(ci);
          }
          if (coverSet.size !== size) continue;

          const baseCells = [];
          const baseSet = new Set();
          for (const line of lines) {
            for (const c of line.cells) {
              baseCells.push(c);
              baseSet.add(c);
            }
          }

          const coverIndices = Array.from(coverSet).sort((a, b) => a - b);
          const eliminations = [];
          for (const ci of coverIndices) {
            for (const c of coverUnits[ci]) {
              if (!baseSet.has(c) && board.values[c] === 0 && (board.candidates[c] & bit)) {
                eliminations.push({ cell: c, digit: d });
              }
            }
          }
          if (!eliminations.length) continue;

          const baseType = orientation;
          const coverType = orientation === 'row' ? 'col' : 'row';
          return makeStep(strategyId, {
            eliminations,
            highlights: {
              cells: baseCells.map((c) => ({ cell: c, role: 'base' })),
              candidates: [
                ...baseCells.map((c) => ({ cell: c, digit: d, color: 'green' })),
                ...eliminations.map((e) => ({ cell: e.cell, digit: d, color: 'red' })),
              ],
              units: [
                ...lines.map((l) => ({ type: baseType, index: l.index })),
                ...coverIndices.map((ci) => ({ type: coverType, index: ci })),
              ],
            },
            patternHint: (st) =>
              `Look at candidate ${d} across ${lines.map((l) => B.formatUnit(baseType, l.index, st)).join(' and ')}.`,
            explanation: (st) =>
              `Candidate ${d} forms a ${fishName} in ${lines.map((l) => B.formatUnit(baseType, l.index, st)).join(', ')} aligned on ` +
              `${coverIndices.map((ci) => B.formatUnit(coverType, ci, st)).join(', ')} (cells ${B.formatCells(baseCells, st)}). ` +
              `This eliminates ${d} from ${B.formatCells(eliminations.map((e) => e.cell), st)}.`,
          });
        }
      }
    }
    return null;
  }

  /**
   * Build strong-link adjacency list for a single digit d
   */
  function getStrongLinksForDigit(board, d) {
    const bit = 1 << d;
    const adj = new Map(); // cell -> Set of strongly linked cells
    const edges = []; // { a, b, unit }

    for (const unit of B.ALL_UNITS) {
      const cells = unit.cells.filter((c) => board.values[c] === 0 && (board.candidates[c] & bit));
      if (cells.length === 2) {
        const [a, b] = cells;
        if (!adj.has(a)) adj.set(a, new Set());
        if (!adj.has(b)) adj.set(b, new Set());
        if (!adj.get(a).has(b)) {
          adj.get(a).add(b);
          adj.get(b).add(a);
          edges.push({ a, b, unit });
        }
      }
    }
    return { adj, edges };
  }

  function findSimpleColouring(board) {
    for (let d = 1; d <= 9; d++) {
      const bit = 1 << d;
      const { adj } = getStrongLinksForDigit(board, d);
      if (adj.size < 4) continue;

      const visited = new Set();
      for (const start of adj.keys()) {
        if (visited.has(start)) continue;

        // BFS to build connected strong-link component and 2-color it
        const color = new Map(); // cell -> 0 (green) | 1 (blue)
        const treeLinks = [];
        const queue = [start];
        color.set(start, 0);
        visited.add(start);

        while (queue.length) {
          const u = queue.shift();
          const cu = color.get(u);
          for (const v of adj.get(u)) {
            if (!color.has(v)) {
              color.set(v, 1 - cu);
              visited.add(v);
              treeLinks.push({ fromCell: u, fromDigit: d, toCell: v, toDigit: d, type: 'strong' });
              queue.push(v);
            }
          }
        }

        if (color.size < 4) continue;

        const group0 = [];
        const group1 = [];
        for (const [cell, c] of color.entries()) {
          if (c === 0) group0.push(cell);
          else group1.push(cell);
        }

        // Rule 2: Twice in a Unit — two cells of the SAME color see each other
        for (const [badColor, badGroup, goodGroup] of [
          [0, group0, group1],
          [1, group1, group0],
        ]) {
          let conflictPair = null;
          for (let i = 0; i < badGroup.length && !conflictPair; i++) {
            for (let j = i + 1; j < badGroup.length; j++) {
              if (B.sees(badGroup[i], badGroup[j])) {
                conflictPair = [badGroup[i], badGroup[j]];
                break;
              }
            }
          }
          if (conflictPair) {
            const eliminations = badGroup.map((c) => ({ cell: c, digit: d }));
            const badName = badColor === 0 ? 'Green' : 'Blue';
            return makeStep('simple-colouring', {
              subName: 'Rule 2: Twice in a Unit',
              eliminations,
              highlights: {
                cells: [
                  ...goodGroup.map((c) => ({ cell: c, role: 'chain' })),
                  ...badGroup.map((c) => ({ cell: c, role: 'target' })),
                ],
                candidates: [
                  ...goodGroup.map((c) => ({ cell: c, digit: d, color: badColor === 0 ? 'blue' : 'green' })),
                  ...badGroup.map((c) => ({ cell: c, digit: d, color: 'red' })),
                ],
                links: treeLinks,
              },
              patternHint: (st) =>
                `Trace the strong-link chain for candidate ${d} starting at ${B.formatCell(start, st)} with alternating colours.`,
              explanation: (st) =>
                `Colouring the conjugate-pair chain for ${d} places two ${badName} cells (${B.formatCell(conflictPair[0], st)} and ${B.formatCell(conflictPair[1], st)}) in the same unit. ` +
                `Since both cannot be ${d}, all ${badName} cells in this chain are false — eliminating ${d} from ${B.formatCells(badGroup, st)}.`,
            });
          }
        }

        // Rule 4: Two Colours Elsewhere — an uncolored cell sees both a Green and a Blue cell
        const eliminations = [];
        const witnessLinks = [];
        for (let c = 0; c < 81; c++) {
          if (board.values[c] !== 0 || !(board.candidates[c] & bit) || color.has(c)) continue;
          const seen0 = group0.find((g) => B.sees(c, g));
          const seen1 = group1.find((g) => B.sees(c, g));
          if (seen0 !== undefined && seen1 !== undefined) {
            eliminations.push({ cell: c, digit: d });
            witnessLinks.push(
              { fromCell: seen0, fromDigit: d, toCell: c, toDigit: d, type: 'weak' },
              { fromCell: seen1, fromDigit: d, toCell: c, toDigit: d, type: 'weak' }
            );
          }
        }

        if (eliminations.length) {
          return makeStep('simple-colouring', {
            subName: 'Rule 4: Two Colours Elsewhere',
            eliminations,
            highlights: {
              cells: [
                ...group0.map((c) => ({ cell: c, role: 'chain' })),
                ...group1.map((c) => ({ cell: c, role: 'chain' })),
              ],
              candidates: [
                ...group0.map((c) => ({ cell: c, digit: d, color: 'green' })),
                ...group1.map((c) => ({ cell: c, digit: d, color: 'blue' })),
                ...eliminations.map((e) => ({ cell: e.cell, digit: d, color: 'red' })),
              ],
              links: [...treeLinks, ...witnessLinks],
            },
            patternHint: (st) =>
              `Colour the strong-link chain for ${d} (${B.formatCells([...group0, ...group1].slice(0, 4), st)}...) and look for a cell that sees both colours.`,
            explanation: (st) =>
              `In the strong-link chain for ${d}, either all Green cells (${B.formatCells(group0, st)}) or all Blue cells (${B.formatCells(group1, st)}) must contain ${d}. ` +
              `${B.formatCells(eliminations.map((e) => e.cell), st)} sees at least one Green and one Blue cell, so ${d} can be eliminated there.`,
          });
        }
      }
    }
    return null;
  }

  function findYWing(board) {
    const bivalues = [];
    for (let i = 0; i < 81; i++) {
      if (board.values[i] === 0 && B.popcount(board.candidates[i]) === 2) {
        bivalues.push(i);
      }
    }

    for (const pivot of bivalues) {
      const [a, b] = B.maskToDigits(board.candidates[pivot]);
      const peerBivalues = bivalues.filter((c) => B.sees(pivot, c));

      for (let i = 0; i < peerBivalues.length; i++) {
        const p1 = peerBivalues[i];
        const m1 = board.candidates[p1];
        // p1 must share exactly one digit with pivot (say a) and have another digit c
        const share1 = m1 & board.candidates[pivot];
        if (B.popcount(share1) !== 1) continue;
        const d1 = B.maskToDigits(share1)[0];
        const cDigit = B.maskToDigits(m1 & ~share1)[0];
        const otherPivotDigit = d1 === a ? b : a;
        const expectedP2Mask = (1 << otherPivotDigit) | (1 << cDigit);

        for (let j = i + 1; j < peerBivalues.length; j++) {
          const p2 = peerBivalues[j];
          if (board.candidates[p2] !== expectedP2Mask) continue;

          // Eliminate cDigit from cells seeing BOTH pincers p1 and p2 (excluding pivot)
          const common = B.commonPeers([p1, p2]).filter(
            (cell) => cell !== pivot && board.values[cell] === 0 && (board.candidates[cell] & (1 << cDigit))
          );
          if (!common.length) continue;

          const eliminations = common.map((cell) => ({ cell, digit: cDigit }));
          return makeStep('y-wing', {
            eliminations,
            highlights: {
              cells: [
                { cell: pivot, role: 'pivot' },
                { cell: p1, role: 'pincer' },
                { cell: p2, role: 'pincer' },
              ],
              candidates: [
                { cell: pivot, digit: a, color: 'green' },
                { cell: pivot, digit: b, color: 'green' },
                { cell: p1, digit: d1, color: 'green' },
                { cell: p1, digit: cDigit, color: 'blue' },
                { cell: p2, digit: otherPivotDigit, color: 'green' },
                { cell: p2, digit: cDigit, color: 'blue' },
                ...eliminations.map((e) => ({ cell: e.cell, digit: cDigit, color: 'red' })),
              ],
              links: [
                { fromCell: pivot, fromDigit: d1, toCell: p1, toDigit: d1, type: 'weak' },
                { fromCell: pivot, fromDigit: otherPivotDigit, toCell: p2, toDigit: otherPivotDigit, type: 'weak' },
              ],
            },
            patternHint: (st) =>
              `Look at the bi-value hinge cell ${B.formatCell(pivot, st)} and its two pincers ${B.formatCell(p1, st)} and ${B.formatCell(p2, st)}.`,
            explanation: (st) =>
              `Y-Wing with hinge ${B.formatCell(pivot, st)} {${a},${b}} and pincers ${B.formatCell(p1, st)} {${d1},${cDigit}} & ${B.formatCell(p2, st)} {${otherPivotDigit},${cDigit}}. ` +
              `Whichever digit goes in ${B.formatCell(pivot, st)}, one of the two pincers must be ${cDigit}, eliminating ${cDigit} from their common peers: ${B.formatCells(common, st)}.`,
          });
        }
      }
    }
    return null;
  }

  function findXYZWing(board) {
    const trivalues = [];
    const bivalues = [];
    for (let i = 0; i < 81; i++) {
      if (board.values[i] !== 0) continue;
      const cnt = B.popcount(board.candidates[i]);
      if (cnt === 3) trivalues.push(i);
      else if (cnt === 2) bivalues.push(i);
    }

    for (const pivot of trivalues) {
      const pMask = board.candidates[pivot];
      const peerBi = bivalues.filter((c) => B.sees(pivot, c) && (board.candidates[c] & pMask) === board.candidates[c]);
      if (peerBi.length < 2) continue;

      for (let i = 0; i < peerBi.length; i++) {
        for (let j = i + 1; j < peerBi.length; j++) {
          const p1 = peerBi[i], p2 = peerBi[j];
          const m1 = board.candidates[p1], m2 = board.candidates[p2];
          if ((m1 | m2) !== pMask) continue;
          const sharedMask = m1 & m2;
          if (B.popcount(sharedMask) !== 1) continue;

          const z = B.maskToDigits(sharedMask)[0];
          const common = B.commonPeers([pivot, p1, p2]).filter(
            (cell) => board.values[cell] === 0 && (board.candidates[cell] & (1 << z))
          );
          if (!common.length) continue;

          const eliminations = common.map((cell) => ({ cell, digit: z }));
          const pDigits = B.maskToDigits(pMask);
          const candHighlights = [];
          for (const d of pDigits) {
            candHighlights.push({ cell: pivot, digit: d, color: d === z ? 'blue' : 'green' });
          }
          for (const d of B.maskToDigits(m1)) {
            candHighlights.push({ cell: p1, digit: d, color: d === z ? 'blue' : 'green' });
          }
          for (const d of B.maskToDigits(m2)) {
            candHighlights.push({ cell: p2, digit: d, color: d === z ? 'blue' : 'green' });
          }
          for (const e of eliminations) {
            candHighlights.push({ cell: e.cell, digit: z, color: 'red' });
          }

          return makeStep('xyz-wing', {
            eliminations,
            highlights: {
              cells: [
                { cell: pivot, role: 'pivot' },
                { cell: p1, role: 'pincer' },
                { cell: p2, role: 'pincer' },
              ],
              candidates: candHighlights,
            },
            patternHint: (st) =>
              `Look at the 3-candidate pivot ${B.formatCell(pivot, st)} and bi-value pincers ${B.formatCell(p1, st)}, ${B.formatCell(p2, st)}.`,
            explanation: (st) =>
              `XYZ-Wing with pivot ${B.formatCell(pivot, st)} {${pDigits.join(',')}} and pincers ${B.formatCell(p1, st)} {${B.maskToDigits(m1).join(',')}} & ${B.formatCell(p2, st)} {${B.maskToDigits(m2).join(',')}}. ` +
              `In every case, one of those three cells must contain ${z}, eliminating ${z} from cells seeing all three: ${B.formatCells(common, st)}.`,
          });
        }
      }
    }
    return null;
  }

  function findSkyscraper(board) {
    for (const orientation of ['row', 'col']) {
      const baseUnits = orientation === 'row' ? B.ROWS : B.COLS;
      const getCoverIdx = orientation === 'row' ? B.colOf : B.rowOf;
      const coverType = orientation === 'row' ? 'col' : 'row';

      for (let d = 1; d <= 9; d++) {
        const bit = 1 << d;
        const pairs = [];
        for (let i = 0; i < 9; i++) {
          const cells = baseUnits[i].filter((c) => board.values[c] === 0 && (board.candidates[c] & bit));
          if (cells.length === 2) {
            pairs.push({ index: i, cells, covers: [getCoverIdx(cells[0]), getCoverIdx(cells[1])] });
          }
        }
        if (pairs.length < 2) continue;

        for (let i = 0; i < pairs.length; i++) {
          for (let j = i + 1; j < pairs.length; j++) {
            const l1 = pairs[i], l2 = pairs[j];
            // Find if exactly one cover index is shared (the base) and the other two differ (the roofs)
            let sharedIdx = -1;
            let b1 = -1, r1 = -1, b2 = -1, r2 = -1;
            for (let a = 0; a < 2; a++) {
              for (let b = 0; b < 2; b++) {
                if (l1.covers[a] === l2.covers[b]) {
                  if (sharedIdx !== -1) {
                    // Both covers match -> that's an X-Wing, not a Skyscraper
                    sharedIdx = -2;
                    break;
                  }
                  sharedIdx = l1.covers[a];
                  b1 = l1.cells[a];
                  r1 = l1.cells[1 - a];
                  b2 = l2.cells[b];
                  r2 = l2.cells[1 - b];
                }
              }
            }
            if (sharedIdx < 0) continue;

            const common = B.commonPeers([r1, r2]).filter(
              (c) => c !== b1 && c !== b2 && board.values[c] === 0 && (board.candidates[c] & bit)
            );
            if (!common.length) continue;

            const eliminations = common.map((cell) => ({ cell, digit: d }));
            return makeStep('skyscraper', {
              eliminations,
              highlights: {
                cells: [
                  { cell: b1, role: 'base' },
                  { cell: b2, role: 'base' },
                  { cell: r1, role: 'pincer' },
                  { cell: r2, role: 'pincer' },
                ],
                candidates: [
                  { cell: b1, digit: d, color: 'green' },
                  { cell: b2, digit: d, color: 'green' },
                  { cell: r1, digit: d, color: 'blue' },
                  { cell: r2, digit: d, color: 'blue' },
                  ...eliminations.map((e) => ({ cell: e.cell, digit: d, color: 'red' })),
                ],
                links: [
                  { fromCell: r1, fromDigit: d, toCell: b1, toDigit: d, type: 'strong' },
                  { fromCell: b1, fromDigit: d, toCell: b2, toDigit: d, type: 'weak' },
                  { fromCell: b2, fromDigit: d, toCell: r2, toDigit: d, type: 'strong' },
                ],
                units: [
                  { type: orientation, index: l1.index },
                  { type: orientation, index: l2.index },
                  { type: coverType, index: sharedIdx },
                ],
              },
              patternHint: (st) =>
                `Look at candidate ${d} in ${B.formatUnit(orientation, l1.index, st)} and ${B.formatUnit(orientation, l2.index, st)} — they share ${B.formatUnit(coverType, sharedIdx, st)} as a base.`,
              explanation: (st) =>
                `Skyscraper on ${d} with base ${B.formatCell(b1, st)}–${B.formatCell(b2, st)} in ${B.formatUnit(coverType, sharedIdx, st)} and roofs ${B.formatCell(r1, st)}, ${B.formatCell(r2, st)}. ` +
                `At least one of the two roof cells must be ${d}, eliminating ${d} from cells seeing both roofs: ${B.formatCells(common, st)}.`,
            });
          }
        }
      }
    }
    return null;
  }

  function findTwoStringKite(board) {
    for (let d = 1; d <= 9; d++) {
      const bit = 1 << d;
      const rowPairs = [];
      const colPairs = [];
      for (let i = 0; i < 9; i++) {
        const rCells = B.ROWS[i].filter((c) => board.values[c] === 0 && (board.candidates[c] & bit));
        if (rCells.length === 2) rowPairs.push({ index: i, cells: rCells });
        const cCells = B.COLS[i].filter((c) => board.values[c] === 0 && (board.candidates[c] & bit));
        if (cCells.length === 2) colPairs.push({ index: i, cells: cCells });
      }
      if (!rowPairs.length || !colPairs.length) continue;

      for (const rp of rowPairs) {
        for (const cp of colPairs) {
          const [ra, rb] = rp.cells;
          const [ca, cb] = cp.cells;
          if (ra === ca || ra === cb || rb === ca || rb === cb) continue;

          for (const [rIn, rOut] of [[ra, rb], [rb, ra]]) {
            for (const [cIn, cOut] of [[ca, cb], [cb, ca]]) {
              const boxIdx = B.boxOf(rIn);
              if (B.boxOf(cIn) !== boxIdx) continue;
              if (B.boxOf(rOut) === boxIdx || B.boxOf(cOut) === boxIdx) continue;

              const common = B.commonPeers([rOut, cOut]).filter(
                (c) => c !== rIn && c !== cIn && board.values[c] === 0 && (board.candidates[c] & bit)
              );
              if (!common.length) continue;

              const eliminations = common.map((cell) => ({ cell, digit: d }));
              return makeStep('two-string-kite', {
                eliminations,
                highlights: {
                  cells: [
                    { cell: rIn, role: 'base' },
                    { cell: cIn, role: 'base' },
                    { cell: rOut, role: 'pincer' },
                    { cell: cOut, role: 'pincer' },
                  ],
                  candidates: [
                    { cell: rIn, digit: d, color: 'green' },
                    { cell: cIn, digit: d, color: 'green' },
                    { cell: rOut, digit: d, color: 'blue' },
                    { cell: cOut, digit: d, color: 'blue' },
                    ...eliminations.map((e) => ({ cell: e.cell, digit: d, color: 'red' })),
                  ],
                  links: [
                    { fromCell: rOut, fromDigit: d, toCell: rIn, toDigit: d, type: 'strong' },
                    { fromCell: rIn, fromDigit: d, toCell: cIn, toDigit: d, type: 'weak' },
                    { fromCell: cIn, fromDigit: d, toCell: cOut, toDigit: d, type: 'strong' },
                  ],
                  units: [
                    { type: 'row', index: rp.index },
                    { type: 'col', index: cp.index },
                    { type: 'box', index: boxIdx },
                  ],
                },
                patternHint: (st) =>
                  `Look at candidate ${d} linked through ${B.formatUnit('box', boxIdx, st)} from ${B.formatUnit('row', rp.index, st)} and ${B.formatUnit('col', cp.index, st)}.`,
                explanation: (st) =>
                  `2-String Kite on ${d}: strong links ${B.formatCell(rOut, st)}==${B.formatCell(rIn, st)} (${B.formatUnit('row', rp.index, st)}) and ${B.formatCell(cIn, st)}==${B.formatCell(cOut, st)} (${B.formatUnit('col', cp.index, st)}) meet weakly in ${B.formatUnit('box', boxIdx, st)}. ` +
                  `Either ${B.formatCell(rOut, st)} or ${B.formatCell(cOut, st)} must be ${d}, eliminating ${d} from ${B.formatCells(common, st)}.`,
              });
            }
          }
        }
      }
    }
    return null;
  }

  function findWWing(board) {
    const bivalues = [];
    for (let i = 0; i < 81; i++) {
      if (board.values[i] === 0 && B.popcount(board.candidates[i]) === 2) {
        bivalues.push(i);
      }
    }
    if (bivalues.length < 2) return null;

    const strongEdgesByDigit = Array.from({ length: 10 }, (_, d) =>
      d >= 1 ? getStrongLinksForDigit(board, d).edges : []
    );

    for (let i = 0; i < bivalues.length; i++) {
      const c1 = bivalues[i];
      const mask = board.candidates[c1];
      for (let j = i + 1; j < bivalues.length; j++) {
        const c2 = bivalues[j];
        if (board.candidates[c2] !== mask || B.sees(c1, c2)) continue;

        const [dA, dB] = B.maskToDigits(mask);
        for (const [linkDigit, elimDigit] of [[dA, dB], [dB, dA]]) {
          const elimBit = 1 << elimDigit;
          const common = B.commonPeers([c1, c2]).filter(
            (c) => board.values[c] === 0 && (board.candidates[c] & elimBit)
          );
          if (!common.length) continue;

          for (const edge of strongEdgesByDigit[linkDigit]) {
            const { a: s1, b: s2, unit } = edge;
            if (s1 === c1 || s1 === c2 || s2 === c1 || s2 === c2) continue;

            let p1 = -1, p2 = -1;
            if (B.sees(c1, s1) && B.sees(c2, s2)) {
              p1 = s1; p2 = s2;
            } else if (B.sees(c1, s2) && B.sees(c2, s1)) {
              p1 = s2; p2 = s1;
            } else {
              continue;
            }

            const eliminations = common.map((cell) => ({ cell, digit: elimDigit }));
            return makeStep('w-wing', {
              eliminations,
              highlights: {
                cells: [
                  { cell: c1, role: 'pincer' },
                  { cell: c2, role: 'pincer' },
                  { cell: p1, role: 'base' },
                  { cell: p2, role: 'base' },
                ],
                candidates: [
                  { cell: c1, digit: linkDigit, color: 'green' },
                  { cell: c1, digit: elimDigit, color: 'blue' },
                  { cell: c2, digit: linkDigit, color: 'green' },
                  { cell: c2, digit: elimDigit, color: 'blue' },
                  { cell: p1, digit: linkDigit, color: 'green' },
                  { cell: p2, digit: linkDigit, color: 'green' },
                  ...eliminations.map((e) => ({ cell: e.cell, digit: elimDigit, color: 'red' })),
                ],
                links: [
                  { fromCell: c1, fromDigit: linkDigit, toCell: p1, toDigit: linkDigit, type: 'weak' },
                  { fromCell: p1, fromDigit: linkDigit, toCell: p2, toDigit: linkDigit, type: 'strong' },
                  { fromCell: p2, fromDigit: linkDigit, toCell: c2, toDigit: linkDigit, type: 'weak' },
                ],
                units: [{ type: unit.type, index: unit.index }],
              },
              patternHint: (st) =>
                `Look at the identical bi-value pair ${B.formatCell(c1, st)} and ${B.formatCell(c2, st)} {${dA},${dB}}, linked via ${linkDigit} in ${B.formatUnit(unit.type, unit.index, st)}.`,
              explanation: (st) =>
                `W-Wing on {${dA},${dB}} in ${B.formatCell(c1, st)} and ${B.formatCell(c2, st)}, connected by the strong link on ${linkDigit} between ${B.formatCell(p1, st)} and ${B.formatCell(p2, st)} in ${B.formatUnit(unit.type, unit.index, st)}. ` +
                `At least one of ${B.formatCell(c1, st)} or ${B.formatCell(c2, st)} must be ${elimDigit}, eliminating ${elimDigit} from their common peers: ${B.formatCells(common, st)}.`,
            });
          }
        }
      }
    }
    return null;
  }

  function findBugPlusOne(board) {
    let bugCell = -1;
    let emptyCount = 0;

    for (let i = 0; i < 81; i++) {
      if (board.values[i] !== 0) continue;
      emptyCount++;
      const cnt = B.popcount(board.candidates[i]);
      if (cnt === 2) continue;
      if (cnt === 3 && bugCell === -1) {
        bugCell = i;
      } else {
        return null;
      }
    }
    if (bugCell === -1 || emptyCount < 5) return null;

    const bugRow = B.rowOf(bugCell);
    const bugCol = B.colOf(bugCell);
    const bugBox = B.boxOf(bugCell);
    const bugDigits = B.maskToDigits(board.candidates[bugCell]);

    // Identify the unique candidate appearing 3 times in bugCell's row, col, and box
    let targetD = -1;
    for (const d of bugDigits) {
      const bit = 1 << d;
      const rCnt = B.ROWS[bugRow].filter((c) => board.values[c] === 0 && (board.candidates[c] & bit)).length;
      const cCnt = B.COLS[bugCol].filter((c) => board.values[c] === 0 && (board.candidates[c] & bit)).length;
      const bCnt = B.BOXES[bugBox].filter((c) => board.values[c] === 0 && (board.candidates[c] & bit)).length;
      if (rCnt === 3 && cCnt === 3 && bCnt === 3) {
        if (targetD !== -1) return null; // ambiguous
        targetD = d;
      }
    }
    if (targetD === -1) return null;

    // Verify the strict BUG+1 invariant across every unit and every digit on the board
    for (const unit of B.ALL_UNITS) {
      const isBugUnit =
        (unit.type === 'row' && unit.index === bugRow) ||
        (unit.type === 'col' && unit.index === bugCol) ||
        (unit.type === 'box' && unit.index === bugBox);

      for (let d = 1; d <= 9; d++) {
        const bit = 1 << d;
        let cnt = 0;
        for (const c of unit.cells) {
          if (board.values[c] === 0 && (board.candidates[c] & bit)) cnt++;
        }
        if (cnt === 0) continue;
        if (isBugUnit && d === targetD) {
          if (cnt !== 3) return null;
        } else {
          if (cnt !== 2) return null;
        }
      }
    }

    return makeStep('bug-plus-one', {
      placements: [{ cell: bugCell, digit: targetD }],
      highlights: {
        cells: [{ cell: bugCell, role: 'target' }],
        candidates: bugDigits.map((d) => ({
          cell: bugCell,
          digit: d,
          color: d === targetD ? 'green' : 'blue',
        })),
      },
      patternHint: (st) =>
        `Every unsolved cell except ${B.formatCell(bugCell, st)} has exactly 2 candidates — check which candidate in ${B.formatCell(bugCell, st)} breaks the deadly BUG pattern.`,
      explanation: (st) =>
        `BUG+1 (Bivalue Universal Grave): every remaining cell has 2 candidates except ${B.formatCell(bugCell, st)} {${bugDigits.join(',')}}. ` +
        `Candidate ${targetD} is the only digit appearing 3 times in ${B.formatCell(bugCell, st)}'s row, column, and box — removing it would leave a deadly multi-solution BUG, so ${B.formatCell(bugCell, st)} must be ${targetD}.`,
    });
  }

  // =========================================================================
  // 3. DIABOLICAL STRATEGIES
  // =========================================================================

  /**
   * X-Cycles (Single-digit alternating strong/weak link cycles)
   * Implements Rule 1 (Continuous Nice Loop), Rule 2 (Discontinuous Double-Strong -> Place),
   * and Rule 3 (Discontinuous Double-Weak -> Eliminate).
   */
  function findXCycles(board) {
    const MAX_LEN = 10; // keep cycles human-readable & fast

    for (let d = 1; d <= 9; d++) {
      const bit = 1 << d;
      const nodes = [];
      for (let i = 0; i < 81; i++) {
        if (board.values[i] === 0 && (board.candidates[i] & bit)) nodes.push(i);
      }
      if (nodes.length < 4) continue;

      const { adj: strongAdj } = getStrongLinksForDigit(board, d);
      if (strongAdj.size < 3) continue;

      const weakAdj = new Map();
      for (const u of nodes) {
        const set = new Set();
        for (const v of nodes) {
          if (u !== v && B.sees(u, v)) set.add(v);
        }
        weakAdj.set(u, set);
      }

      const isStrong = (a, b) => strongAdj.has(a) && strongAdj.get(a).has(b);
      const isWeak = (a, b) => weakAdj.has(a) && weakAdj.get(a).has(b);

      // Search shortest alternating paths from each start node
      for (const start of nodes) {
        // --- Rule 2: Discontinuous Double-Strong (start == ... == start, odd length >= 5) ---
        if (strongAdj.has(start) && strongAdj.get(start).size >= 2) {
          // BFS state: { node, lastType: 'S'|'W', path }
          const queue = [];
          const seenState = new Set();
          for (const nxt of strongAdj.get(start)) {
            queue.push({ node: nxt, lastType: 'S', path: [start, nxt] });
            seenState.add(`${nxt}:S`);
          }
          while (queue.length) {
            const cur = queue.shift();
            if (cur.path.length >= MAX_LEN) continue;
            const nextType = cur.lastType === 'S' ? 'W' : 'S';
            const neighbors = nextType === 'S' ? (strongAdj.get(cur.node) || []) : (weakAdj.get(cur.node) || []);

            for (const nxt of neighbors) {
              if (nxt === start && nextType === 'S' && cur.path.length >= 5 && cur.path.length % 2 === 1) {
                // Found Rule 2 cycle! start must be d.
                const cycle = [...cur.path, start];
                const links = [];
                for (let k = 0; k < cycle.length - 1; k++) {
                  links.push({
                    fromCell: cycle[k],
                    fromDigit: d,
                    toCell: cycle[k + 1],
                    toDigit: d,
                    type: k % 2 === 0 ? 'strong' : 'weak',
                  });
                }
                const uniqueCells = cur.path;
                return makeStep('x-cycles', {
                  subName: 'Rule 2: Discontinuous Double-Strong',
                  placements: [{ cell: start, digit: d }],
                  highlights: {
                    cells: uniqueCells.map((c) => ({ cell: c, role: c === start ? 'target' : 'chain' })),
                    candidates: uniqueCells.map((c, idx) => ({
                      cell: c,
                      digit: d,
                      color: c === start ? 'green' : idx % 2 === 1 ? 'blue' : 'green',
                    })),
                    links,
                  },
                  patternHint: (st) =>
                    `Look for an X-Cycle on candidate ${d} looping back to ${B.formatCell(start, st)} with two strong links.`,
                  explanation: (st) =>
                    `An alternating X-Cycle on ${d} (${cur.path.map((c) => B.formatCell(c, st)).join(' → ')} → ${B.formatCell(start, st)}) meets at ${B.formatCell(start, st)} with two strong links. ` +
                    `If ${B.formatCell(start, st)} were not ${d}, both adjacent strong links would force a contradiction — so ${B.formatCell(start, st)} must be ${d}.`,
                });
              }
              if (nxt === start || cur.path.includes(nxt)) continue;
              const key = `${nxt}:${nextType}`;
              if (!seenState.has(key)) {
                seenState.add(key);
                queue.push({ node: nxt, lastType: nextType, path: [...cur.path, nxt] });
              }
            }
          }
        }

        // --- Rule 3: Discontinuous Double-Weak (start - ... - start, odd length >= 5) ---
        if (weakAdj.get(start).size >= 2) {
          const queue = [];
          const seenState = new Set();
          for (const nxt of weakAdj.get(start)) {
            if (!strongAdj.has(nxt)) continue;
            queue.push({ node: nxt, lastType: 'W', path: [start, nxt] });
            seenState.add(`${nxt}:W`);
          }
          while (queue.length) {
            const cur = queue.shift();
            if (cur.path.length >= MAX_LEN) continue;
            const nextType = cur.lastType === 'S' ? 'W' : 'S';
            const neighbors = nextType === 'S' ? (strongAdj.get(cur.node) || []) : (weakAdj.get(cur.node) || []);

            for (const nxt of neighbors) {
              if (nxt === start && nextType === 'W' && cur.path.length >= 5 && cur.path.length % 2 === 1) {
                const cycle = [...cur.path, start];
                const links = [];
                for (let k = 0; k < cycle.length - 1; k++) {
                  links.push({
                    fromCell: cycle[k],
                    fromDigit: d,
                    toCell: cycle[k + 1],
                    toDigit: d,
                    type: k % 2 === 0 ? 'weak' : 'strong',
                  });
                }
                return makeStep('x-cycles', {
                  subName: 'Rule 3: Discontinuous Double-Weak',
                  eliminations: [{ cell: start, digit: d }],
                  highlights: {
                    cells: cur.path.map((c) => ({ cell: c, role: c === start ? 'target' : 'chain' })),
                    candidates: cur.path.map((c, idx) => ({
                      cell: c,
                      digit: d,
                      color: c === start ? 'red' : idx % 2 === 1 ? 'blue' : 'green',
                    })),
                    links,
                  },
                  patternHint: (st) =>
                    `Look for an X-Cycle on candidate ${d} returning to ${B.formatCell(start, st)} via two weak links.`,
                  explanation: (st) =>
                    `An alternating X-Cycle on ${d} (${cur.path.map((c) => B.formatCell(c, st)).join(' → ')} → ${B.formatCell(start, st)}) meets at ${B.formatCell(start, st)} with two weak links. ` +
                    `If ${B.formatCell(start, st)} were ${d}, both weak links would turn off the adjacent nodes and cause a contradiction — so ${d} is eliminated from ${B.formatCell(start, st)}.`,
                });
              }
              if (nxt === start || cur.path.includes(nxt)) continue;
              const key = `${nxt}:${nextType}`;
              if (!seenState.has(key)) {
                seenState.add(key);
                queue.push({ node: nxt, lastType: nextType, path: [...cur.path, nxt] });
              }
            }
          }
        }

        // --- Rule 1: Continuous Nice Loop (even length >= 4, alternating S - W - S - W) ---
        if (strongAdj.has(start)) {
          const queue = [];
          const seenState = new Set();
          for (const nxt of strongAdj.get(start)) {
            if (nxt < start) continue; // symmetry pruning
            queue.push({ node: nxt, lastType: 'S', path: [start, nxt] });
            seenState.add(`${nxt}:S`);
          }
          while (queue.length) {
            const cur = queue.shift();
            if (cur.path.length >= MAX_LEN) continue;
            const nextType = cur.lastType === 'S' ? 'W' : 'S';
            const neighbors = nextType === 'S' ? (strongAdj.get(cur.node) || []) : (weakAdj.get(cur.node) || []);

            for (const nxt of neighbors) {
              if (nxt === start && nextType === 'W' && cur.path.length >= 4 && cur.path.length % 2 === 0) {
                const cycle = [...cur.path, start];
                const cycleSet = new Set(cur.path);
                // Any non-cycle cell seeing both endpoints of a WEAK link (odd index k) loses d
                const elimSet = new Set();
                const links = [];
                for (let k = 0; k < cycle.length - 1; k++) {
                  const u = cycle[k], v = cycle[k + 1];
                  const linkType = k % 2 === 0 ? 'strong' : 'weak';
                  links.push({ fromCell: u, fromDigit: d, toCell: v, toDigit: d, type: linkType });
                  if (linkType === 'weak') {
                    for (const peer of B.commonPeers([u, v])) {
                      if (!cycleSet.has(peer) && board.values[peer] === 0 && (board.candidates[peer] & bit)) {
                        elimSet.add(peer);
                      }
                    }
                  }
                }
                if (elimSet.size > 0) {
                  const eliminations = Array.from(elimSet).sort((a, b) => a - b).map((c) => ({ cell: c, digit: d }));
                  return makeStep('x-cycles', {
                    subName: 'Rule 1: Continuous Loop',
                    eliminations,
                    highlights: {
                      cells: cur.path.map((c) => ({ cell: c, role: 'chain' })),
                      candidates: [
                        ...cur.path.map((c, idx) => ({ cell: c, digit: d, color: idx % 2 === 0 ? 'green' : 'blue' })),
                        ...eliminations.map((e) => ({ cell: e.cell, digit: d, color: 'red' })),
                      ],
                      links,
                    },
                    patternHint: (st) =>
                      `Trace the continuous alternating loop on candidate ${d} through ${B.formatCells(cur.path, st)}.`,
                    explanation: (st) =>
                      `Cells ${B.formatCells(cur.path, st)} form a continuous alternating X-Cycle on ${d}. ` +
                      `Every weak link in the loop effectively becomes a strong link, eliminating ${d} from external cells seeing both ends of a weak link: ${B.formatCells(eliminations.map((e) => e.cell), st)}.`,
                  });
                }
              }
              if (nxt <= start || cur.path.includes(nxt)) continue;
              const key = `${nxt}:${nextType}`;
              if (!seenState.has(key)) {
                seenState.add(key);
                queue.push({ node: nxt, lastType: nextType, path: [...cur.path, nxt] });
              }
            }
          }
        }
      }
    }
    return null;
  }

  /**
   * XY-Chain: alternating strong (within bi-value cell) and weak (between peers) links.
   * Starts with candidate d in cell C0, ends with candidate d in cell Ck (k >= 2).
   * Eliminates d from any common peer of C0 and Ck.
   */
  function findXYChain(board) {
    const MAX_CELLS = 7;
    const bivalues = [];
    const digitsOf = new Map();
    for (let i = 0; i < 81; i++) {
      if (board.values[i] === 0 && B.popcount(board.candidates[i]) === 2) {
        bivalues.push(i);
        digitsOf.set(i, B.maskToDigits(board.candidates[i]));
      }
    }
    if (bivalues.length < 3) return null;

    // Precompute bi-value peers
    const biPeers = new Map();
    for (const c of bivalues) {
      biPeers.set(c, bivalues.filter((other) => other !== c && B.sees(c, other)));
    }

    // BFS by chain length so we find the shortest, cleanest XY-Chain first
    let bestStep = null;
    let bestLen = MAX_CELLS + 1;

    for (const start of bivalues) {
      const [dA, dB] = digitsOf.get(start);
      for (const [targetDigit, exitDigit] of [
        [dA, dB],
        [dB, dA],
      ]) {
        const queue = [{ cell: start, exit: exitDigit, chain: [{ cell: start, enter: targetDigit, exit: exitDigit }] }];
        const visited = new Set([`${start}:${exitDigit}`]);

        while (queue.length) {
          const cur = queue.shift();
          if (cur.chain.length >= bestLen - 1) continue;

          for (const nxt of biPeers.get(cur.cell)) {
            if (cur.chain.some((node) => node.cell === nxt)) continue;
            const [n1, n2] = digitsOf.get(nxt);
            if (n1 !== cur.exit && n2 !== cur.exit) continue;

            const nextExit = n1 === cur.exit ? n2 : n1;
            const nextChain = [...cur.chain, { cell: nxt, enter: cur.exit, exit: nextExit }];

            if (nextExit === targetDigit && nextChain.length >= 3) {
              // Check for eliminations of targetDigit in common peers of start and nxt
              const common = B.commonPeers([start, nxt]).filter(
                (c) =>
                  c !== start &&
                  c !== nxt &&
                  !nextChain.some((n) => n.cell === c) &&
                  board.values[c] === 0 &&
                  (board.candidates[c] & (1 << targetDigit))
              );
              if (common.length && nextChain.length < bestLen) {
                bestLen = nextChain.length;
                const eliminations = common.map((c) => ({ cell: c, digit: targetDigit }));
                const links = [];
                const candHighlights = [];

                for (let k = 0; k < nextChain.length; k++) {
                  const node = nextChain[k];
                  candHighlights.push({
                    cell: node.cell,
                    digit: node.enter,
                    color: k === 0 ? 'blue' : 'green',
                  });
                  candHighlights.push({
                    cell: node.cell,
                    digit: node.exit,
                    color: k === nextChain.length - 1 ? 'blue' : 'green',
                  });
                  // Strong link inside cell
                  links.push({
                    fromCell: node.cell,
                    fromDigit: node.enter,
                    toCell: node.cell,
                    toDigit: node.exit,
                    type: 'strong',
                  });
                  // Weak link to next cell
                  if (k < nextChain.length - 1) {
                    links.push({
                      fromCell: node.cell,
                      fromDigit: node.exit,
                      toCell: nextChain[k + 1].cell,
                      toDigit: nextChain[k + 1].enter,
                      type: 'weak',
                    });
                  }
                }
                for (const e of eliminations) {
                  candHighlights.push({ cell: e.cell, digit: e.digit, color: 'red' });
                }

                const chainSnap = nextChain.slice();
                const startCell = start;
                const endCell = nxt;
                const td = targetDigit;

                bestStep = makeStep('xy-chain', {
                  subName: `${chainSnap.length} cells`,
                  eliminations,
                  highlights: {
                    cells: chainSnap.map((n, idx) => ({
                      cell: n.cell,
                      role: idx === 0 || idx === chainSnap.length - 1 ? 'pincer' : 'chain',
                    })),
                    candidates: candHighlights,
                    links,
                  },
                  patternHint: (st) =>
                    `Trace the bi-value XY-Chain from ${B.formatCell(startCell, st)} to ${B.formatCell(endCell, st)} — both ends share candidate ${td}.`,
                  explanation: (st) =>
                    `XY-Chain (${chainSnap.length} bi-value cells): ` +
                    chainSnap.map((n) => `(${n.enter})-${B.formatCell(n.cell, st)}-(${n.exit})`).join(' → ') +
                    `. Either ${B.formatCell(startCell, st)} or ${B.formatCell(endCell, st)} must be ${td}, eliminating ${td} from their common peers: ${B.formatCells(common, st)}.`,
                });
              }
            }

            if (nextChain.length < bestLen - 1) {
              const key = `${nxt}:${nextExit}`;
              if (!visited.has(key)) {
                visited.add(key);
                queue.push({ cell: nxt, exit: nextExit, chain: nextChain });
              }
            }
          }
        }
      }
    }

    return bestStep;
  }

  /**
   * Unique Rectangles (Types 1, 2, 3, and 4)
   */
  function findUniqueRectangle(board) {
    // Enumerate all rectangles (r1 < r2, c1 < c2) spanning exactly 2 boxes
    for (let r1 = 0; r1 < 9; r1++) {
      for (let r2 = r1 + 1; r2 < 9; r2++) {
        for (let c1 = 0; c1 < 9; c1++) {
          for (let c2 = c1 + 1; c2 < 9; c2++) {
            const corners = [r1 * 9 + c1, r1 * 9 + c2, r2 * 9 + c1, r2 * 9 + c2];
            const boxes = new Set(corners.map(B.boxOf));
            if (boxes.size !== 2) continue;

            // All 4 corners must be unsolved
            if (corners.some((c) => board.values[c] !== 0)) continue;

            // Common candidates across all 4 corners
            const commonMask =
              board.candidates[corners[0]] &
              board.candidates[corners[1]] &
              board.candidates[corners[2]] &
              board.candidates[corners[3]];
            if (B.popcount(commonMask) < 2) continue;

            const commonDigits = B.maskToDigits(commonMask);
            const pairs = combinations(commonDigits, 2);

            for (const [a, b] of pairs) {
              const pairMask = (1 << a) | (1 << b);
              const floor = corners.filter((c) => board.candidates[c] === pairMask);
              const roof = corners.filter((c) => board.candidates[c] !== pairMask);

              // --- Type 1: 3 floor cells strictly {a,b}, 1 roof cell with extras ---
              if (floor.length === 3 && roof.length === 1) {
                const target = roof[0];
                const eliminations = [
                  { cell: target, digit: a },
                  { cell: target, digit: b },
                ];
                return makeStep('unique-rectangle', {
                  subName: 'Type 1',
                  eliminations,
                  highlights: {
                    cells: [
                      ...floor.map((c) => ({ cell: c, role: 'ur' })),
                      { cell: target, role: 'target' },
                    ],
                    candidates: [
                      ...floor.flatMap((c) => [
                        { cell: c, digit: a, color: 'green' },
                        { cell: c, digit: b, color: 'green' },
                      ]),
                      { cell: target, digit: a, color: 'red' },
                      { cell: target, digit: b, color: 'red' },
                    ],
                  },
                  patternHint: (st) =>
                    `Look at the deadly rectangle on {${a}, ${b}} in ${B.formatCells(corners, st)}.`,
                  explanation: (st) =>
                    `Cells ${B.formatCells(corners, st)} form a Unique Rectangle (Type 1) on {${a}, ${b}}. ` +
                    `To avoid an ambiguous two-solution deadly pattern, ${B.formatCell(target, st)} cannot be ${a} or ${b} — eliminating both from ${B.formatCell(target, st)}.`,
                });
              }

              // --- Types 2, 3, 4: 2 floor cells, 2 roof cells ---
              if (floor.length === 2 && roof.length === 2) {
                const [u1, u2] = roof;
                const extra1 = board.candidates[u1] & ~pairMask;
                const extra2 = board.candidates[u2] & ~pairMask;

                // Type 2: Both roof cells have the SAME single extra digit x
                if (extra1 === extra2 && B.popcount(extra1) === 1) {
                  const x = B.maskToDigits(extra1)[0];
                  const common = B.commonPeers([u1, u2]).filter(
                    (c) => !corners.includes(c) && board.values[c] === 0 && (board.candidates[c] & (1 << x))
                  );
                  if (common.length) {
                    const eliminations = common.map((c) => ({ cell: c, digit: x }));
                    return makeStep('unique-rectangle', {
                      subName: 'Type 2',
                      eliminations,
                      highlights: {
                        cells: [
                          ...floor.map((c) => ({ cell: c, role: 'ur' })),
                          { cell: u1, role: 'pincer' },
                          { cell: u2, role: 'pincer' },
                        ],
                        candidates: [
                          ...corners.flatMap((c) => [
                            { cell: c, digit: a, color: 'green' },
                            { cell: c, digit: b, color: 'green' },
                          ]),
                          { cell: u1, digit: x, color: 'blue' },
                          { cell: u2, digit: x, color: 'blue' },
                          ...eliminations.map((e) => ({ cell: e.cell, digit: x, color: 'red' })),
                        ],
                      },
                      patternHint: (st) =>
                        `Look at the Unique Rectangle ${B.formatCells(corners, st)} on {${a}, ${b}} — notice the extra candidate ${x} in ${B.formatCell(u1, st)} and ${B.formatCell(u2, st)}.`,
                      explanation: (st) =>
                        `Unique Rectangle (Type 2) on {${a}, ${b}} in ${B.formatCells(corners, st)}. ` +
                        `To prevent the deadly pattern, either ${B.formatCell(u1, st)} or ${B.formatCell(u2, st)} must be ${x}, eliminating ${x} from their common peers: ${B.formatCells(common, st)}.`,
                    });
                  }
                }

                // Check if u1 and u2 share at least one unit (needed for Type 3 & Type 4)
                const sharedUnits = B.ALL_UNITS.filter(
                  (u) => u.cells.includes(u1) && u.cells.includes(u2)
                );

                // Type 4: One of {a, b} is locked ONLY to u1 & u2 in a shared unit -> eliminate the OTHER from u1 & u2
                for (const unit of sharedUnits) {
                  for (const [locked, elimD] of [
                    [a, b],
                    [b, a],
                  ]) {
                    const lockedBit = 1 << locked;
                    const occurrences = unit.cells.filter(
                      (c) => board.values[c] === 0 && (board.candidates[c] & lockedBit)
                    );
                    if (occurrences.length === 2 && occurrences.includes(u1) && occurrences.includes(u2)) {
                      const eliminations = [
                        { cell: u1, digit: elimD },
                        { cell: u2, digit: elimD },
                      ];
                      return makeStep('unique-rectangle', {
                        subName: 'Type 4',
                        eliminations,
                        highlights: {
                          cells: [
                            ...floor.map((c) => ({ cell: c, role: 'ur' })),
                            { cell: u1, role: 'target' },
                            { cell: u2, role: 'target' },
                          ],
                          candidates: [
                            ...floor.flatMap((c) => [
                              { cell: c, digit: a, color: 'green' },
                              { cell: c, digit: b, color: 'green' },
                            ]),
                            { cell: u1, digit: locked, color: 'blue' },
                            { cell: u2, digit: locked, color: 'blue' },
                            { cell: u1, digit: elimD, color: 'red' },
                            { cell: u2, digit: elimD, color: 'red' },
                          ],
                          units: [{ type: unit.type, index: unit.index }],
                        },
                        patternHint: (st) =>
                          `Look at Unique Rectangle ${B.formatCells(corners, st)} and how candidate ${locked} is restricted in ${B.formatUnit(unit.type, unit.index, st)}.`,
                        explanation: (st) =>
                          `Unique Rectangle (Type 4) on {${a}, ${b}} in ${B.formatCells(corners, st)}. ` +
                          `In ${B.formatUnit(unit.type, unit.index, st)}, candidate ${locked} only occurs in ${B.formatCell(u1, st)} and ${B.formatCell(u2, st)}, so one of them must be ${locked}. ` +
                          `If the other were ${elimD}, it would create a deadly pattern — so ${elimD} can be eliminated from ${B.formatCell(u1, st)} and ${B.formatCell(u2, st)}.`,
                      });
                    }
                  }
                }

                // Type 3: Roof extras form a Naked Pair with one other cell in a shared unit
                const unionExtra = extra1 | extra2;
                if (B.popcount(unionExtra) === 2) {
                  for (const unit of sharedUnits) {
                    const partner = unit.cells.find(
                      (c) =>
                        c !== u1 &&
                        c !== u2 &&
                        board.values[c] === 0 &&
                        B.popcount(board.candidates[c]) === 2 &&
                        board.candidates[c] === unionExtra
                    );
                    if (partner === undefined) continue;

                    const eliminations = [];
                    for (const other of unit.cells) {
                      if (other === u1 || other === u2 || other === partner || board.values[other] !== 0) continue;
                      const overlap = board.candidates[other] & unionExtra;
                      if (overlap) {
                        for (const d of B.maskToDigits(overlap)) {
                          eliminations.push({ cell: other, digit: d });
                        }
                      }
                    }
                    if (eliminations.length) {
                      const extraDigits = B.maskToDigits(unionExtra);
                      return makeStep('unique-rectangle', {
                        subName: 'Type 3',
                        eliminations,
                        highlights: {
                          cells: [
                            ...floor.map((c) => ({ cell: c, role: 'ur' })),
                            { cell: u1, role: 'pincer' },
                            { cell: u2, role: 'pincer' },
                            { cell: partner, role: 'base' },
                          ],
                          candidates: [
                            ...corners.flatMap((c) => [
                              { cell: c, digit: a, color: 'green' },
                              { cell: c, digit: b, color: 'green' },
                            ]),
                            ...B.maskToDigits(extra1).map((d) => ({ cell: u1, digit: d, color: 'blue' })),
                            ...B.maskToDigits(extra2).map((d) => ({ cell: u2, digit: d, color: 'blue' })),
                            ...extraDigits.map((d) => ({ cell: partner, digit: d, color: 'blue' })),
                            ...eliminations.map((e) => ({ cell: e.cell, digit: e.digit, color: 'red' })),
                          ],
                          units: [{ type: unit.type, index: unit.index }],
                        },
                        patternHint: (st) =>
                          `Look at Unique Rectangle ${B.formatCells(corners, st)} together with ${B.formatCell(partner, st)} in ${B.formatUnit(unit.type, unit.index, st)}.`,
                        explanation: (st) =>
                          `Unique Rectangle (Type 3) on {${a}, ${b}} in ${B.formatCells(corners, st)}. ` +
                          `To avoid the deadly pattern, the extra candidates {${extraDigits.join(', ')}} across ${B.formatCell(u1, st)} and ${B.formatCell(u2, st)} act as a virtual cell forming a Naked Pair with ${B.formatCell(partner, st)} in ${B.formatUnit(unit.type, unit.index, st)}, eliminating ` +
                          eliminations.map((e) => `${e.digit} from ${B.formatCell(e.cell, st)}`).join(', ') + '.',
                      });
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
    return null;
  }

  /**
   * 3D Medusa (Multi-digit strong-link colouring across bi-value cells and conjugate pairs)
   * Implements all 6 SudokuWiki elimination rules.
   */
  function find3DMedusa(board) {
    const adj = new Map(); // nodeId (cell * 10 + d) -> Set<nodeId>

    function addLink(u, v) {
      if (!adj.has(u)) adj.set(u, new Set());
      if (!adj.has(v)) adj.set(v, new Set());
      adj.get(u).add(v);
      adj.get(v).add(u);
    }

    // 1. Bi-value cell strong links
    for (let c = 0; c < 81; c++) {
      if (board.values[c] !== 0) continue;
      if (B.popcount(board.candidates[c]) === 2) {
        const [a, b] = B.maskToDigits(board.candidates[c]);
        addLink(c * 10 + a, c * 10 + b);
      }
    }

    // 2. Conjugate pair (bi-location) strong links in every unit
    for (const unit of B.ALL_UNITS) {
      for (let d = 1; d <= 9; d++) {
        const bit = 1 << d;
        const cells = unit.cells.filter((c) => board.values[c] === 0 && (board.candidates[c] & bit));
        if (cells.length === 2) {
          addLink(cells[0] * 10 + d, cells[1] * 10 + d);
        }
      }
    }

    const visited = new Set();

    for (const start of adj.keys()) {
      if (visited.has(start)) continue;

      const color = new Map(); // nodeId -> 0 (Green) | 1 (Blue)
      const treeLinks = [];
      const queue = [start];
      color.set(start, 0);
      visited.add(start);
      let bipartite = true;

      while (queue.length) {
        const u = queue.shift();
        const cu = color.get(u);
        for (const v of adj.get(u)) {
          if (!color.has(v)) {
            color.set(v, 1 - cu);
            visited.add(v);
            treeLinks.push({
              fromCell: Math.floor(u / 10),
              fromDigit: u % 10,
              toCell: Math.floor(v / 10),
              toDigit: v % 10,
              type: 'strong',
            });
            queue.push(v);
          } else if (color.get(v) === cu) {
            bipartite = false;
          }
        }
      }

      if (!bipartite || color.size < 4) continue;

      const group0 = []; // { id, cell, digit }
      const group1 = [];
      const byCell = new Map(); // cell -> [{ digit, color }]

      for (const [id, col] of color.entries()) {
        const node = { id, cell: Math.floor(id / 10), digit: id % 10 };
        if (col === 0) group0.push(node);
        else group1.push(node);
        if (!byCell.has(node.cell)) byCell.set(node.cell, []);
        byCell.get(node.cell).push({ digit: node.digit, color: col });
      }

      const makeWholeColorStep = (badColor, badGroup, goodGroup, subName, patternHint, explanation) => {
        const goodColorName = badColor === 0 ? 'blue' : 'green';
        const goodCells = Array.from(new Set(goodGroup.map((n) => n.cell)));
        const badCells = Array.from(new Set(badGroup.map((n) => n.cell)));
        const eliminations = badGroup.map((n) => ({ cell: n.cell, digit: n.digit }));
        return makeStep('medusa-3d', {
          subName,
          eliminations,
          highlights: {
            cells: [
              ...goodCells.map((c) => ({ cell: c, role: 'chain' })),
              ...badCells.map((c) => ({ cell: c, role: 'target' })),
            ],
            candidates: [
              ...goodGroup.map((n) => ({ cell: n.cell, digit: n.digit, color: goodColorName })),
              ...badGroup.map((n) => ({ cell: n.cell, digit: n.digit, color: 'red' })),
            ],
            links: treeLinks,
          },
          patternHint,
          explanation,
        });
      };

      // Rule 1: Twice in a Cell (two candidates of the SAME colour in one cell)
      for (const [badColor, badGroup, goodGroup] of [[0, group0, group1], [1, group1, group0]]) {
        for (const [cell, entries] of byCell.entries()) {
          const sameCol = entries.filter((e) => e.color === badColor);
          if (sameCol.length >= 2) {
            const badName = badColor === 0 ? 'Green' : 'Blue';
            return makeWholeColorStep(
              badColor, badGroup, goodGroup,
              'Rule 1: Twice in a Cell',
              (st) => `Trace the 3D Medusa strong-link cluster starting at ${B.formatCell(Math.floor(start / 10), st)} and inspect ${B.formatCell(cell, st)}.`,
              (st) => `3D Medusa (Rule 1): ${B.formatCell(cell, st)} holds two ${badName} candidates (${sameCol.map((e) => e.digit).join(' and ')}). Since a cell can only hold one digit, all ${badName} candidates are false (${badGroup.length} eliminations).`
            );
          }
        }
      }

      // Rule 2: Twice in a Unit (two candidates of the SAME colour & SAME digit see each other)
      for (const [badColor, badGroup, goodGroup] of [[0, group0, group1], [1, group1, group0]]) {
        let pair = null;
        for (let i = 0; i < badGroup.length && !pair; i++) {
          for (let j = i + 1; j < badGroup.length; j++) {
            if (badGroup[i].digit === badGroup[j].digit && B.sees(badGroup[i].cell, badGroup[j].cell)) {
              pair = [badGroup[i], badGroup[j]];
              break;
            }
          }
        }
        if (pair) {
          const badName = badColor === 0 ? 'Green' : 'Blue';
          return makeWholeColorStep(
            badColor, badGroup, goodGroup,
            'Rule 2: Twice in a Unit',
            (st) => `Colour the 3D Medusa cluster from ${B.formatCell(Math.floor(start / 10), st)} and look for two same-colour ${pair[0].digit}s in one unit.`,
            (st) => `3D Medusa (Rule 2): two ${badName} ${pair[0].digit}s (${B.formatCell(pair[0].cell, st)} and ${B.formatCell(pair[1].cell, st)}) see each other. All ${badName} candidates are therefore false (${badGroup.length} eliminations).`
          );
        }
      }

      // Rule 6: Cell Emptied by a Colour (every candidate in an empty cell sees a badColor peer)
      for (const [badColor, badGroup, goodGroup] of [[0, group0, group1], [1, group1, group0]]) {
        for (let c = 0; c < 81; c++) {
          if (board.values[c] !== 0) continue;
          const entries = byCell.get(c);
          if (entries && entries.some((e) => e.color === badColor)) continue;
          const cDigits = B.maskToDigits(board.candidates[c]);
          if (cDigits.length < 2) continue;
          const allBlocked = cDigits.every((d) =>
            badGroup.some((n) => n.digit === d && B.sees(c, n.cell))
          );
          if (allBlocked) {
            const badName = badColor === 0 ? 'Green' : 'Blue';
            return makeWholeColorStep(
              badColor, badGroup, goodGroup,
              'Rule 6: Cell Emptied by Colour',
              (st) => `Colour the 3D Medusa cluster from ${B.formatCell(Math.floor(start / 10), st)} and check what happens to cell ${B.formatCell(c, st)}.`,
              (st) => `3D Medusa (Rule 6): if ${badName} were true, every candidate in ${B.formatCell(c, st)} {${cDigits.join(',')}} would be eliminated. Therefore all ${badName} candidates are false (${badGroup.length} eliminations).`
            );
          }
        }
      }

      // Rule 3: Two Colours in a Cell -> eliminate all uncoloured candidates in that cell
      const rule3Elims = [];
      for (const [cell, entries] of byCell.entries()) {
        const has0 = entries.some((e) => e.color === 0);
        const has1 = entries.some((e) => e.color === 1);
        if (!has0 || !has1) continue;
        for (const d of B.maskToDigits(board.candidates[cell])) {
          if (!color.has(cell * 10 + d)) {
            rule3Elims.push({ cell, digit: d });
          }
        }
      }
      if (rule3Elims.length) {
        const allCells = Array.from(byCell.keys());
        return makeStep('medusa-3d', {
          subName: 'Rule 3: Two Colours in a Cell',
          eliminations: rule3Elims,
          highlights: {
            cells: allCells.map((c) => ({ cell: c, role: 'chain' })),
            candidates: [
              ...group0.map((n) => ({ cell: n.cell, digit: n.digit, color: 'green' })),
              ...group1.map((n) => ({ cell: n.cell, digit: n.digit, color: 'blue' })),
              ...rule3Elims.map((e) => ({ cell: e.cell, digit: e.digit, color: 'red' })),
            ],
            links: treeLinks,
          },
          patternHint: (st) =>
            `Colour the 3D Medusa cluster from ${B.formatCell(Math.floor(start / 10), st)} and look for a cell containing both Green and Blue candidates.`,
          explanation: (st) =>
            `3D Medusa (Rule 3): a cell contains both a Green and a Blue candidate, so one of those two must fill the cell — eliminating all other candidates: ` +
            rule3Elims.map((e) => `${e.digit} from ${B.formatCell(e.cell, st)}`).join(', ') + '.',
        });
      }

      // Rule 4: Two Colours Elsewhere (uncoloured (c, d) sees both a Green (*, d) and a Blue (*, d))
      const rule4Elims = [];
      for (let c = 0; c < 81; c++) {
        if (board.values[c] !== 0) continue;
        for (const d of B.maskToDigits(board.candidates[c])) {
          if (color.has(c * 10 + d)) continue;
          const sees0 = group0.some((n) => n.digit === d && B.sees(c, n.cell));
          const sees1 = group1.some((n) => n.digit === d && B.sees(c, n.cell));
          if (sees0 && sees1) {
            rule4Elims.push({ cell: c, digit: d });
          }
        }
      }
      if (rule4Elims.length) {
        const allCells = Array.from(byCell.keys());
        return makeStep('medusa-3d', {
          subName: 'Rule 4: Two Colours Elsewhere',
          eliminations: rule4Elims,
          highlights: {
            cells: allCells.map((c) => ({ cell: c, role: 'chain' })),
            candidates: [
              ...group0.map((n) => ({ cell: n.cell, digit: n.digit, color: 'green' })),
              ...group1.map((n) => ({ cell: n.cell, digit: n.digit, color: 'blue' })),
              ...rule4Elims.map((e) => ({ cell: e.cell, digit: e.digit, color: 'red' })),
            ],
            links: treeLinks,
          },
          patternHint: (st) =>
            `Colour the 3D Medusa cluster from ${B.formatCell(Math.floor(start / 10), st)} and look for an uncoloured candidate seeing both colours of the same digit.`,
          explanation: (st) =>
            `3D Medusa (Rule 4): either all Green or all Blue candidates are true. The following uncoloured candidates see both a Green and a Blue copy of their digit and can be eliminated: ` +
            rule4Elims.map((e) => `${e.digit} from ${B.formatCell(e.cell, st)}`).join(', ') + '.',
        });
      }

      // Rule 5: Two Colours Unit + Cell (uncoloured (c, d) sees colour C of digit d, and cell c holds colour 1-C)
      const rule5Elims = [];
      for (const [c, entries] of byCell.entries()) {
        const has0 = entries.some((e) => e.color === 0);
        const has1 = entries.some((e) => e.color === 1);
        for (const d of B.maskToDigits(board.candidates[c])) {
          if (color.has(c * 10 + d)) continue;
          const hitBy0 = has1 && group0.some((n) => n.digit === d && B.sees(c, n.cell));
          const hitBy1 = has0 && group1.some((n) => n.digit === d && B.sees(c, n.cell));
          if (hitBy0 || hitBy1) {
            rule5Elims.push({ cell: c, digit: d });
          }
        }
      }
      if (rule5Elims.length) {
        const allCells = Array.from(byCell.keys());
        return makeStep('medusa-3d', {
          subName: 'Rule 5: Two Colours Unit + Cell',
          eliminations: rule5Elims,
          highlights: {
            cells: allCells.map((c) => ({ cell: c, role: 'chain' })),
            candidates: [
              ...group0.map((n) => ({ cell: n.cell, digit: n.digit, color: 'green' })),
              ...group1.map((n) => ({ cell: n.cell, digit: n.digit, color: 'blue' })),
              ...rule5Elims.map((e) => ({ cell: e.cell, digit: e.digit, color: 'red' })),
            ],
            links: treeLinks,
          },
          patternHint: (st) =>
            `Colour the 3D Medusa cluster from ${B.formatCell(Math.floor(start / 10), st)} and look for an uncoloured candidate whose cell has one colour while seeing the opposite colour of that digit.`,
          explanation: (st) =>
            `3D Medusa (Rule 5): each eliminated candidate sits in a cell containing one colour while seeing a peer with the opposite colour of the same digit — eliminating ` +
            rule5Elims.map((e) => `${e.digit} from ${B.formatCell(e.cell, st)}`).join(', ') + '.',
        });
      }
    }

    return null;
  }

  /**
   * Finned (and Sashimi) X-Wing
   */
  function findFinnedXWing(board) {
    for (const orientation of ['row', 'col']) {
      const baseUnits = orientation === 'row' ? B.ROWS : B.COLS;
      const coverUnits = orientation === 'row' ? B.COLS : B.ROWS;
      const getCoverIdx = orientation === 'row' ? B.colOf : B.rowOf;
      const baseType = orientation;
      const coverType = orientation === 'row' ? 'col' : 'row';

      for (let d = 1; d <= 9; d++) {
        const bit = 1 << d;
        const linesByCount = [];
        for (let i = 0; i < 9; i++) {
          const cells = baseUnits[i].filter((c) => board.values[c] === 0 && (board.candidates[c] & bit));
          linesByCount.push(cells);
        }

        for (let r1 = 0; r1 < 9; r1++) {
          const cleanCells = linesByCount[r1];
          if (cleanCells.length !== 2) continue;
          const c1 = getCoverIdx(cleanCells[0]);
          const c2 = getCoverIdx(cleanCells[1]);

          for (let r2 = 0; r2 < 9; r2++) {
            if (r2 === r1) continue;
            const finnedLine = linesByCount[r2];
            if (finnedLine.length < 2 || finnedLine.length > 4) continue;

            const inCover = [];
            const fins = [];
            for (const cell of finnedLine) {
              const ci = getCoverIdx(cell);
              if (ci === c1 || ci === c2) inCover.push(cell);
              else fins.push(cell);
            }
            if (fins.length < 1 || fins.length > 2 || inCover.length < 1) continue;

            // All fins must lie in a single box
            const finBox = B.boxOf(fins[0]);
            if (fins.some((f) => B.boxOf(f) !== finBox)) continue;

            // Find which cover column/row intersects r2 inside finBox
            for (const cTarget of [c1, c2]) {
              const cornerCell = orientation === 'row' ? r2 * 9 + cTarget : cTarget * 9 + r2;
              if (B.boxOf(cornerCell) !== finBox) continue;
              // Skip trivial pointing pair case where r2 has only cornerCell + fins (all inside finBox)
              if (inCover.length === 1 && inCover[0] === cornerCell) continue;

              const eliminations = [];
              for (const cell of coverUnits[cTarget]) {
                if (
                  B.boxOf(cell) === finBox &&
                  !cleanCells.includes(cell) &&
                  !finnedLine.includes(cell) &&
                  board.values[cell] === 0 &&
                  (board.candidates[cell] & bit)
                ) {
                  eliminations.push({ cell, digit: d });
                }
              }
              if (!eliminations.length) continue;

              const isSashimi = inCover.length === 1;
              const baseCells = [...cleanCells, ...inCover];
              return makeStep('finned-x-wing', {
                subName: isSashimi ? 'Sashimi' : undefined,
                eliminations,
                highlights: {
                  cells: [
                    ...baseCells.map((c) => ({ cell: c, role: 'base' })),
                    ...fins.map((c) => ({ cell: c, role: 'pincer' })),
                  ],
                  candidates: [
                    ...baseCells.map((c) => ({ cell: c, digit: d, color: 'green' })),
                    ...fins.map((c) => ({ cell: c, digit: d, color: 'blue' })),
                    ...eliminations.map((e) => ({ cell: e.cell, digit: d, color: 'red' })),
                  ],
                  units: [
                    { type: baseType, index: r1 },
                    { type: baseType, index: r2 },
                    { type: 'box', index: finBox },
                  ],
                },
                patternHint: (st) =>
                  `Look at candidate ${d} in ${B.formatUnit(baseType, r1, st)} and ${B.formatUnit(baseType, r2, st)} with fin ${B.formatCells(fins, st)} in ${B.formatUnit('box', finBox, st)}.`,
                explanation: (st) =>
                  `${isSashimi ? 'Sashimi' : 'Finned'} X-Wing on ${d} in ${B.formatUnit(baseType, r1, st)} and ${B.formatUnit(baseType, r2, st)} (covers ${B.formatUnit(coverType, c1, st)}, ${B.formatUnit(coverType, c2, st)}) with fin ${B.formatCells(fins, st)} in ${B.formatUnit('box', finBox, st)}. ` +
                  `Whether a fin is ${d} or the X-Wing holds, ${d} is eliminated from ${B.formatCells(eliminations.map((e) => e.cell), st)}.`,
              });
            }
          }
        }
      }
    }
    return null;
  }

  /**
   * WXYZ-Wing (4 cells, 4 candidates {W, X, Y, Z}, at least 3 restricted digits)
   * Searches both pivot-based wings (pivot + 3 peers) and two-house (box + line) WXYZ-Wings.
   */
  function findWXYZWing(board) {
    const eligible = [];
    for (let i = 0; i < 81; i++) {
      if (board.values[i] !== 0) continue;
      const cnt = B.popcount(board.candidates[i]);
      if (cnt >= 2 && cnt <= 4) eligible.push(i);
    }
    if (eligible.length < 4) return null;

    const checked = new Set();

    function evaluateQuad(cells, pivotCell) {
      const sorted = cells.slice().sort((a, b) => a - b);
      const key = sorted.join(',');
      if (checked.has(key)) return null;
      checked.add(key);

      // Must not all lie in a single row, column, or box (that would be a Naked Quad)
      if (
        sorted.every((c) => B.rowOf(c) === B.rowOf(sorted[0])) ||
        sorted.every((c) => B.colOf(c) === B.colOf(sorted[0])) ||
        sorted.every((c) => B.boxOf(c) === B.boxOf(sorted[0]))
      ) {
        return null;
      }

      let union = 0;
      for (const c of sorted) union |= board.candidates[c];
      if (B.popcount(union) !== 4) return null;

      // Reject if any 3-cell subset already has <= 3 candidates (smaller wing / subset)
      for (let skip = 0; skip < 4; skip++) {
        let subUnion = 0;
        for (let k = 0; k < 4; k++) {
          if (k !== skip) subUnion |= board.candidates[sorted[k]];
        }
        if (B.popcount(subUnion) <= 3) return null;
      }

      const digits = B.maskToDigits(union);
      const cellsByDigit = {};
      const unrestricted = [];

      for (const d of digits) {
        const bit = 1 << d;
        const holding = sorted.filter((c) => board.candidates[c] & bit);
        cellsByDigit[d] = holding;
        let restricted = true;
        for (let i = 0; i < holding.length && restricted; i++) {
          for (let j = i + 1; j < holding.length; j++) {
            if (!B.sees(holding[i], holding[j])) {
              restricted = false;
              break;
            }
          }
        }
        if (!restricted) unrestricted.push(d);
      }

      // Need at least 3 restricted digits so the remaining non-restricted digit Z is forced into one of its wing cells
      if (unrestricted.length > 1) return null;

      const elimCandidates = unrestricted.length === 1 ? [unrestricted[0]] : digits;
      const quadSet = new Set(sorted);

      for (const z of elimCandidates) {
        const zCells = cellsByDigit[z];
        if (zCells.length < 2) continue;

        const zBit = 1 << z;
        const common = B.commonPeers(zCells).filter(
          (c) => !quadSet.has(c) && board.values[c] === 0 && (board.candidates[c] & zBit)
        );
        if (!common.length) continue;

        const eliminations = common.map((cell) => ({ cell, digit: z }));
        const candHighlights = [];
        for (const c of sorted) {
          for (const d of B.maskToDigits(board.candidates[c])) {
            candHighlights.push({ cell: c, digit: d, color: d === z ? 'blue' : 'green' });
          }
        }
        for (const e of eliminations) {
          candHighlights.push({ cell: e.cell, digit: z, color: 'red' });
        }

        return makeStep('wxyz-wing', {
          eliminations,
          highlights: {
            cells: sorted.map((c) => ({
              cell: c,
              role: c === pivotCell ? 'pivot' : 'pincer',
            })),
            candidates: candHighlights,
          },
          patternHint: (st) =>
            `Look at the 4-cell WXYZ-Wing ${B.formatCells(sorted, st)} on {${digits.join(',')}} and candidate ${z}.`,
          explanation: (st) =>
            `WXYZ-Wing in ${B.formatCells(sorted, st)} using digits {${digits.join(',')}}. ` +
            `Every digit except ${z} is restricted within the wing, so at least one of ${B.formatCells(zCells, st)} must be ${z} — eliminating ${z} from cells seeing all of them: ${B.formatCells(common, st)}.`,
        });
      }

      return null;
    }

    // Pattern A: Pivot + 3 peer cells
    for (const pivot of eligible) {
      const mP = board.candidates[pivot];
      const peers = eligible.filter((c) => B.sees(pivot, c));
      if (peers.length < 3) continue;

      for (let i = 0; i < peers.length; i++) {
        const u1 = mP | board.candidates[peers[i]];
        if (B.popcount(u1) > 4) continue;
        for (let j = i + 1; j < peers.length; j++) {
          const u2 = u1 | board.candidates[peers[j]];
          if (B.popcount(u2) > 4) continue;
          for (let k = j + 1; k < peers.length; k++) {
            const u3 = u2 | board.candidates[peers[k]];
            if (B.popcount(u3) !== 4) continue;
            const step = evaluateQuad([pivot, peers[i], peers[j], peers[k]], pivot);
            if (step) return step;
          }
        }
      }
    }

    // Pattern B: Two-house WXYZ-Wing (Box + intersecting Row or Column)
    const eligibleSet = new Set(eligible);
    for (let b = 0; b < 9; b++) {
      const br = Math.floor(b / 3) * 3;
      const bc = (b % 3) * 3;
      const intersectingLines = [
        B.ROWS[br], B.ROWS[br + 1], B.ROWS[br + 2],
        B.COLS[bc], B.COLS[bc + 1], B.COLS[bc + 2],
      ];
      for (const line of intersectingLines) {
        const poolSet = new Set();
        for (const c of B.BOXES[b]) if (eligibleSet.has(c)) poolSet.add(c);
        for (const c of line) if (eligibleSet.has(c)) poolSet.add(c);
        const pool = Array.from(poolSet);
        if (pool.length < 4) continue;

        for (let i = 0; i < pool.length; i++) {
          const m0 = board.candidates[pool[i]];
          for (let j = i + 1; j < pool.length; j++) {
            const u1 = m0 | board.candidates[pool[j]];
            if (B.popcount(u1) > 4) continue;
            for (let k = j + 1; k < pool.length; k++) {
              const u2 = u1 | board.candidates[pool[k]];
              if (B.popcount(u2) > 4) continue;
              for (let l = k + 1; l < pool.length; l++) {
                const u3 = u2 | board.candidates[pool[l]];
                if (B.popcount(u3) !== 4) continue;
                const step = evaluateQuad([pool[i], pool[j], pool[k], pool[l]], -1);
                if (step) return step;
              }
            }
          }
        }
      }
    }

    return null;
  }

  // =========================================================================
  // STRATEGY DISPATCHER & PUZZLE GRADER
  // =========================================================================

  const FINDERS = {
    'naked-single': (b) => findNakedSingle(b),
    'hidden-single': (b) => findHiddenSingle(b),
    'naked-pair': (b) => findNakedSubset(b, 2, 'naked-pair'),
    'naked-triple': (b) => findNakedSubset(b, 3, 'naked-triple'),
    'hidden-pair': (b) => findHiddenSubset(b, 2, 'hidden-pair'),
    'hidden-triple': (b) => findHiddenSubset(b, 3, 'hidden-triple'),
    'naked-quad': (b) => findNakedSubset(b, 4, 'naked-quad'),
    'hidden-quad': (b) => findHiddenSubset(b, 4, 'hidden-quad'),
    'pointing-pair': (b) => findPointingPair(b),
    'box-line': (b) => findBoxLineReduction(b),
    'x-wing': (b) => findFish(b, 2, 'x-wing'),
    'skyscraper': (b) => findSkyscraper(b),
    'two-string-kite': (b) => findTwoStringKite(b),
    'simple-colouring': (b) => findSimpleColouring(b),
    'y-wing': (b) => findYWing(b),
    'w-wing': (b) => findWWing(b),
    'swordfish': (b) => findFish(b, 3, 'swordfish'),
    'xyz-wing': (b) => findXYZWing(b),
    'bug-plus-one': (b) => findBugPlusOne(b),
    'x-cycles': (b) => findXCycles(b),
    'medusa-3d': (b) => find3DMedusa(b),
    'xy-chain': (b) => findXYChain(b),
    'finned-x-wing': (b) => findFinnedXWing(b),
    'jellyfish': (b) => findFish(b, 4, 'jellyfish'),
    'unique-rectangle': (b) => findUniqueRectangle(b),
    'wxyz-wing': (b) => findWXYZWing(b),
  };

  function getDefaultEnabledMap() {
    const map = {};
    for (const s of STRATEGIES) map[s.id] = s.defaultEnabled;
    return map;
  }

  /**
   * Find the next easiest human-logic hint according to SudokuWiki strategy ordering.
   */
  function findNextHint(board, enabledMap) {
    const enabled = enabledMap || getDefaultEnabledMap();
    for (const strat of STRATEGIES) {
      if (!enabled[strat.id]) continue;
      const step = FINDERS[strat.id](board);
      if (step) return step;
    }
    return null;
  }

  /**
   * Apply a HintStep to a board in-place
   */
  function applyStep(board, step) {
    for (const p of step.placements) {
      B.placeDigit(board, p.cell, p.digit);
    }
    for (const e of step.eliminations) {
      B.eliminateCandidate(board, e.cell, e.digit);
    }
  }

  /**
   * Run the human solver from start to finish (on a clone) to grade the puzzle
   * and list every technique used.
   */
  function gradePuzzle(board, enabledMap) {
    const clone = B.cloneBoard(board);
    const counts = {};
    const tierOrder = { Basic: 1, Tough: 2, Diabolical: 3 };
    let maxTier = 'Basic';
    let steps = 0;

    while (!B.isSolved(clone) && steps < 400) {
      const step = findNextHint(clone, enabledMap);
      if (!step) break;
      counts[step.baseName] = (counts[step.baseName] || 0) + 1;
      if (tierOrder[step.tier] > tierOrder[maxTier]) maxTier = step.tier;
      applyStep(clone, step);
      steps++;
    }

    const solved = B.isSolved(clone);
    const remainingEmpty = Array.from(clone.values).filter((v) => v === 0).length;
    return {
      solved,
      grade: solved ? maxTier : 'Extreme / Beyond Enabled',
      steps,
      remainingEmpty,
      breakdown: counts,
    };
  }

  global.SudokuSolver = {
    STRATEGIES,
    STRATEGY_MAP,
    getDefaultEnabledMap,
    findNextHint,
    applyStep,
    gradePuzzle,
  };
})(typeof window !== 'undefined' ? window : globalThis);
