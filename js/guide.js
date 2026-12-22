/**
 * Sudoku Coach — Offline SudokuWiki-Style Technique Guide
 * Complete reference and visual mini-diagrams for all 26 integrated strategies.
 */
(function (global) {
  'use strict';

  const GUIDE_DATA = [
    // =========================================================================
    // BASIC STRATEGIES (10)
    // =========================================================================
    {
      id: 'naked-single',
      tagline: 'Only one candidate left in a cell.',
      summary:
        'A Naked Single occurs when eight of the digits 1–9 are already eliminated from a cell by its row, column, and 3×3 box peers, leaving only one possible candidate.',
      howToSpot: [
        'Scan empty cells for any cell that contains only a single pencil mark.',
        'If playing without full candidates, focus on rows, columns, or boxes that are nearly full (7 or 8 digits placed).',
      ],
      elimination: 'Place the single remaining candidate directly into that cell, then clear it from all peers.',
      diagram: {
        rows: 3, cols: 3,
        rowLabels: ['A', 'B', 'C'], colLabels: ['1', '2', '3'],
        cells: [
          { r: 0, c: 0, val: 1 }, { r: 0, c: 1, val: 4 }, { r: 0, c: 2, val: 7 },
          { r: 1, c: 0, val: 2 }, { r: 1, c: 1, cands: [{ d: 5, color: 'green' }], role: 'target' }, { r: 1, c: 2, val: 8 },
          { r: 2, c: 0, val: 3 }, { r: 2, c: 1, val: 6 }, { r: 2, c: 2, val: 9 },
        ],
        caption: 'B2 has only {5} remaining — it must be 5.',
      },
      example:
        'In the box above, digits 1, 2, 3, 4, 6, 7, 8, and 9 are already placed, leaving only 5 in B2. Place 5 immediately.',
      tip: 'Also known as a "Full House" when it is the very last empty cell in a row, column, or box.',
    },
    {
      id: 'hidden-single',
      tagline: 'A digit can only go in one cell of a row, column, or box.',
      summary:
        'A Hidden Single occurs when a candidate appears in only one cell within a row, column, or 3×3 box — even though that cell may still show several other candidates.',
      howToSpot: [
        'Pick one digit (1 through 9) and cross-hatch across boxes, rows, and columns.',
        'With candidates on, scan a single house for a pencil mark that shows up just once.',
      ],
      elimination: 'Place that unique digit into the only cell of the house that can hold it.',
      diagram: {
        rows: 3, cols: 3,
        rowLabels: ['A', 'B', 'C'], colLabels: ['1', '2', '3'],
        cells: [
          { r: 0, c: 0, val: 6 }, { r: 0, c: 1, cands: [{ d: 2 }, { d: 4 }] }, { r: 0, c: 2, cands: [{ d: 2 }, { d: 8 }] },
          { r: 1, c: 0, val: 1 }, { r: 1, c: 1, cands: [{ d: 2 }, { d: 4 }, { d: 7, color: 'green' }], role: 'target' }, { r: 1, c: 2, val: 9 },
          { r: 2, c: 0, cands: [{ d: 4 }, { d: 8 }] }, { r: 2, c: 1, val: 3 }, { r: 2, c: 2, val: 5 },
        ],
        caption: '7 appears only once in the box (at B2), hidden among 2 and 4.',
      },
      example:
        'Although B2 shows candidates {2, 4, 7}, no other cell in the box can hold 7. Therefore B2 must be 7.',
      tip: 'Always check Hidden Singles in boxes first — they are the fastest to spot visually by cross-hatching.',
    },
    {
      id: 'naked-pair',
      tagline: 'Two cells in a house share the exact same two candidates.',
      summary:
        'When two cells in the same row, column, or box contain only the exact same pair of candidates {A, B}, those two digits are locked into those two cells.',
      howToSpot: [
        'Look for two bi-value cells in the same house with identical candidates (e.g., both {3, 8}).',
        'Check whether any other cell in that same house also contains 3 or 8.',
      ],
      elimination: 'Eliminate both A and B from every other cell in that shared house (or both shared houses if the pair shares a box and a line!).',
      diagram: {
        rows: 1, cols: 5,
        rowLabels: ['A'], colLabels: ['1', '2', '3', '4', '5'],
        cells: [
          { r: 0, c: 0, cands: [{ d: 3, color: 'green' }, { d: 8, color: 'green' }], role: 'base' },
          { r: 0, c: 1, cands: [{ d: 2 }, { d: 3, color: 'red' }, { d: 6 }] },
          { r: 0, c: 2, val: 9 },
          { r: 0, c: 3, cands: [{ d: 3, color: 'green' }, { d: 8, color: 'green' }], role: 'base' },
          { r: 0, c: 4, cands: [{ d: 5 }, { d: 8, color: 'red' }] },
        ],
        caption: 'A1 and A4 form a Naked Pair on {3, 8}, removing 3 from A2 and 8 from A5.',
      },
      example:
        'Either A1=3 & A4=8 or A1=8 & A4=3. Either way, 3 and 8 are used up in Row A, so 3 is removed from A2 and 8 from A5 (leaving A5=5!).',
      tip: 'When a Naked Pair sits in the same box AND the same row/col, it eliminates from BOTH houses at once.',
    },
    {
      id: 'naked-triple',
      tagline: 'Three cells in a house contain only candidates from a set of three digits.',
      summary:
        'Three cells in the same row, column, or box whose combined candidates are at most three digits {A, B, C} lock those three digits into those three cells.',
      howToSpot: [
        'Each of the three cells can have 2 or 3 candidates — they do NOT all need to have all three digits! Classic shapes: {A,B}, {B,C}, {A,C} or {A,B,C}, {A,B}, {B,C}.',
        'Focus on bi-value and tri-value cells inside one house and check if 3 of them union to just 3 digits.',
      ],
      elimination: 'Eliminate A, B, and C from all other cells in that house.',
      diagram: {
        rows: 1, cols: 5,
        rowLabels: ['C'], colLabels: ['1', '2', '3', '4', '5'],
        cells: [
          { r: 0, c: 0, cands: [{ d: 2, color: 'green' }, { d: 5, color: 'green' }], role: 'base' },
          { r: 0, c: 1, cands: [{ d: 5, color: 'green' }, { d: 7, color: 'green' }], role: 'base' },
          { r: 0, c: 2, cands: [{ d: 2, color: 'red' }, { d: 4 }, { d: 7, color: 'red' }] },
          { r: 0, c: 3, cands: [{ d: 2, color: 'green' }, { d: 7, color: 'green' }], role: 'base' },
          { r: 0, c: 4, cands: [{ d: 1 }, { d: 5, color: 'red' }, { d: 9 }] },
        ],
        caption: 'C1 {2,5}, C2 {5,7}, and C4 {2,7} lock {2,5,7} in Row C.',
      },
      example:
        'C1, C2, and C4 together only use digits {2, 5, 7}. Those three digits must fill those three cells, eliminating 2 & 7 from C3 (leaving 4!) and 5 from C5.',
      tip: 'The {AB, BC, AC} split-pair triple is the easiest one to miss — look for three bi-value cells forming a triangle of digits.',
    },
    {
      id: 'hidden-pair',
      tagline: 'Two digits appear in only the same two cells of a house.',
      summary:
        'If two candidates {A, B} appear nowhere else in a row, column, or box except in the exact same two cells, those two cells must contain A and B — so all other candidates in those two cells can be removed.',
      howToSpot: [
        'Scan a house by digit: note any digits that appear in only 2 cells of that house.',
        'If two different digits share the exact same 2 cells, you have a Hidden Pair.',
      ],
      elimination: 'Strip every candidate OTHER than A and B out of those two cells.',
      diagram: {
        rows: 1, cols: 5,
        rowLabels: ['D'], colLabels: ['1', '2', '3', '4', '5'],
        cells: [
          { r: 0, c: 0, cands: [{ d: 1, color: 'red' }, { d: 4, color: 'green' }, { d: 6, color: 'red' }, { d: 9, color: 'green' }], role: 'base' },
          { r: 0, c: 1, cands: [{ d: 1 }, { d: 3 }, { d: 6 }] },
          { r: 0, c: 2, cands: [{ d: 3 }, { d: 4, color: 'green' }, { d: 7, color: 'red' }, { d: 9, color: 'green' }], role: 'base' },
          { r: 0, c: 3, cands: [{ d: 1 }, { d: 6 }, { d: 7 }] },
          { r: 0, c: 4, val: 2 },
        ],
        caption: '4 and 9 appear ONLY in D1 and D3 — remove 1, 6 from D1 and 3, 7 from D3.',
      },
      example:
        'In Row D, candidates 4 and 9 only occur in D1 and D3. They must occupy D1 and D3, turning them into a clean {4, 9} pair by stripping 1, 6, 3, and 7.',
      tip: 'Every Hidden Pair in a house with N empty cells is mathematically the complement of a Naked Subset of size (N − 2).',
    },
    {
      id: 'hidden-triple',
      tagline: 'Three digits are confined to the same three cells of a house.',
      summary:
        'When three digits {A, B, C} appear as candidates only within the same three cells of a row, column, or box, all other candidates in those three cells must be eliminated.',
      howToSpot: [
        'Look for three digits in a house that each appear 2 or 3 times and whose combined cell locations total just 3 cells.',
        'Like Naked Triples, not every cell needs all three digits.',
      ],
      elimination: 'Eliminate all candidates EXCEPT A, B, and C from those three cells.',
      diagram: {
        rows: 1, cols: 5,
        rowLabels: ['E'], colLabels: ['1', '2', '3', '4', '5'],
        cells: [
          { r: 0, c: 0, cands: [{ d: 2, color: 'green' }, { d: 5, color: 'green' }, { d: 8, color: 'red' }], role: 'base' },
          { r: 0, c: 1, cands: [{ d: 1 }, { d: 8 }] },
          { r: 0, c: 2, cands: [{ d: 1, color: 'red' }, { d: 5, color: 'green' }, { d: 9, color: 'green' }], role: 'base' },
          { r: 0, c: 3, cands: [{ d: 2, color: 'green' }, { d: 6, color: 'red' }, { d: 9, color: 'green' }], role: 'base' },
          { r: 0, c: 4, cands: [{ d: 1 }, { d: 6 }, { d: 8 }] },
        ],
        caption: 'Digits {2, 5, 9} occur only in E1, E3, and E4 — strip 8, 1, and 6 from them.',
      },
      example:
        'In Row E, 2, 5, and 9 appear exclusively across E1, E3, and E4. Removing the stray 8, 1, and 6 leaves a clean locked triple.',
      tip: 'Hidden Triples are easiest to spot in houses with 5–6 empty cells where 3 digits are blocked by neighboring boxes.',
    },
    {
      id: 'naked-quad',
      tagline: 'Four cells in a house share only four candidates total.',
      summary:
        'Four cells in the same row, column, or box whose union of candidates is exactly four digits {A, B, C, D} lock those four digits into those four cells.',
      howToSpot: [
        'Look in a house with at least 5 empty cells for 4 cells that each hold 2–4 candidates drawn from the same 4-digit pool.',
        'Often easier to spot as its complement: a Hidden Pair or Hidden Triple in the remaining cells of the house!',
      ],
      elimination: 'Eliminate A, B, C, and D from every other cell in that house.',
      diagram: {
        rows: 1, cols: 5,
        rowLabels: ['F'], colLabels: ['1', '2', '3', '4', '5'],
        cells: [
          { r: 0, c: 0, cands: [{ d: 1, color: 'green' }, { d: 2, color: 'green' }], role: 'base' },
          { r: 0, c: 1, cands: [{ d: 2, color: 'green' }, { d: 3, color: 'green' }], role: 'base' },
          { r: 0, c: 2, cands: [{ d: 3, color: 'green' }, { d: 4, color: 'green' }], role: 'base' },
          { r: 0, c: 3, cands: [{ d: 1, color: 'green' }, { d: 4, color: 'green' }], role: 'base' },
          { r: 0, c: 4, cands: [{ d: 1, color: 'red' }, { d: 4, color: 'red' }, { d: 7 }] },
        ],
        caption: 'F1–F4 lock {1, 2, 3, 4}, eliminating 1 and 4 from F5 (leaving 7).',
      },
      example:
        'F1 through F4 only contain candidates from {1, 2, 3, 4}. No other cell in Row F can hold those four digits, forcing F5 to be 7.',
      tip: 'In a house with 6 empty cells, a Naked Quad is the exact mirror image of a Hidden Pair in the other 2 cells.',
    },
    {
      id: 'hidden-quad',
      tagline: 'Four digits appear only inside the same four cells of a house.',
      summary:
        'When four digits {A, B, C, D} are restricted solely to four cells in a row, column, or box, all other candidates in those four cells can be cleared.',
      howToSpot: [
        'Rarely needed directly — usually appears in houses with 6+ empty cells.',
        'Check if 4 digits share the same 4-cell footprint in a house while other candidates overlap those cells.',
      ],
      elimination: 'Eliminate all candidates OTHER than A, B, C, and D from those four cells.',
      diagram: {
        rows: 1, cols: 5,
        rowLabels: ['G'], colLabels: ['1', '2', '3', '4', '5'],
        cells: [
          { r: 0, c: 0, cands: [{ d: 1, color: 'green' }, { d: 3, color: 'green' }, { d: 8, color: 'red' }], role: 'base' },
          { r: 0, c: 1, cands: [{ d: 3, color: 'green' }, { d: 5, color: 'green' }, { d: 8, color: 'red' }], role: 'base' },
          { r: 0, c: 2, cands: [{ d: 5, color: 'green' }, { d: 7, color: 'green' }], role: 'base' },
          { r: 0, c: 3, cands: [{ d: 1, color: 'green' }, { d: 7, color: 'green' }, { d: 9, color: 'red' }], role: 'base' },
          { r: 0, c: 4, cands: [{ d: 8 }, { d: 9 }] },
        ],
        caption: '{1, 3, 5, 7} exist only in G1–G4 — strip 8 and 9 from G1, G2, and G4.',
      },
      example:
        'In Row G, digits 1, 3, 5, and 7 appear nowhere outside G1–G4. Stripping 8 and 9 from those cells cleans up the row.',
      tip: 'Look for a Naked Pair or Naked Triple in the other cells of the house first — it achieves the exact same eliminations faster.',
    },
    {
      id: 'pointing-pair',
      tagline: 'A digit inside a box is confined to a single row or column.',
      summary:
        'Also called Locked Candidates (Type 1). If every candidate for digit X inside a 3×3 box lies in the same row (or same column), then X MUST occupy that line within that box.',
      howToSpot: [
        'Scan one 3×3 box at a time for a candidate that only appears in 2 or 3 cells lined up horizontally or vertically.',
        'Follow that row or column outside the box to see if X appears in other boxes.',
      ],
      elimination: 'Eliminate X from the rest of that row (or column) outside the box.',
      diagram: {
        rows: 3, cols: 5,
        rowLabels: ['A', 'B', 'C'], colLabels: ['1', '2', '3', '4', '5'],
        boxColBreaks: [2],
        cells: [
          { r: 0, c: 0, val: 9 }, { r: 0, c: 1, cands: [{ d: 4, color: 'green' }, { d: 6 }], role: 'base' }, { r: 0, c: 2, cands: [{ d: 4, color: 'green' }, { d: 8 }], role: 'base' }, { r: 0, c: 3, cands: [{ d: 2 }, { d: 4, color: 'red' }] }, { r: 0, c: 4, cands: [{ d: 4, color: 'red' }, { d: 7 }] },
          { r: 1, c: 0, cands: [{ d: 2 }, { d: 6 }] }, { r: 1, c: 1, val: 1 }, { r: 1, c: 2, val: 3 }, { r: 1, c: 3, val: 5 }, { r: 1, c: 4, val: 8 },
          { r: 2, c: 0, val: 5 }, { r: 2, c: 1, cands: [{ d: 6 }, { d: 8 }] }, { r: 2, c: 2, val: 7 }, { r: 2, c: 3, val: 9 }, { r: 2, c: 4, val: 1 },
        ],
        caption: 'In Box 1, 4 is confined to Row A (A2–A3), removing 4 from A4 and A5.',
      },
      example:
        'Inside Box 1, candidate 4 only appears in A2 and A3 (both in Row A). Since Box 1 must have a 4 somewhere in Row A, 4 cannot appear in A4 or A5.',
      tip: 'Direction rule: Box → Line. The box "points" a laser down the row or column.',
    },
    {
      id: 'box-line',
      tagline: 'A digit on a row or column is confined to a single 3×3 box.',
      summary:
        'Also called Locked Candidates (Type 2) or Claiming. If every candidate for digit X along an entire row (or column) falls inside a single 3×3 box, then X in that box is claimed by that line.',
      howToSpot: [
        'Scan a row (or column) for a candidate that only appears inside one 3-cell chute (one box).',
        'Check the other two rows (or columns) of that same box for stray copies of X.',
      ],
      elimination: 'Eliminate X from all other cells in that 3×3 box outside the claiming row/column.',
      diagram: {
        rows: 3, cols: 5,
        rowLabels: ['A', 'B', 'C'], colLabels: ['1', '2', '3', '4', '5'],
        boxColBreaks: [2],
        cells: [
          { r: 0, c: 0, cands: [{ d: 7, color: 'green' }, { d: 2 }], role: 'base' }, { r: 0, c: 1, cands: [{ d: 7, color: 'green' }, { d: 5 }], role: 'base' }, { r: 0, c: 2, val: 9 }, { r: 0, c: 3, cands: [{ d: 2 }, { d: 5 }] }, { r: 0, c: 4, val: 1 },
          { r: 1, c: 0, cands: [{ d: 3 }, { d: 7, color: 'red' }] }, { r: 1, c: 1, val: 4 }, { r: 1, c: 2, cands: [{ d: 6 }, { d: 7, color: 'red' }] }, { r: 1, c: 3, val: 8 }, { r: 1, c: 4, val: 3 },
          { r: 2, c: 0, val: 8 }, { r: 2, c: 1, val: 6 }, { r: 2, c: 2, val: 1 }, { r: 2, c: 3, val: 9 }, { r: 2, c: 4, val: 4 },
        ],
        caption: 'All 7s in Row A fall inside Box 1 (A1–A2), removing 7 from B1 and B3.',
      },
      example:
        'In Row A, candidate 7 can only go in A1 or A2 — both inside Box 1. Therefore Box 1 gets its 7 in Row A, eliminating 7 from B1 and B3.',
      tip: 'Direction rule: Line → Box. The reverse of Pointing Pairs!',
    },

    // =========================================================================
    // TOUGH STRATEGIES (9)
    // =========================================================================
    {
      id: 'x-wing',
      tagline: 'Two rows (or columns) lock a digit into the exact same two columns (or rows).',
      summary:
        'A 2×2 Fish pattern. When a candidate X appears in exactly two cells in Row 1 and in the exact same two columns in Row 2, X must occupy two diagonal corners of the rectangle — locking X out of the rest of both columns.',
      howToSpot: [
        'Filter mentally by one digit at a time.',
        'Find rows where that digit appears only twice, and look for two such rows whose candidates line up vertically in the same two columns (or vice versa for columns → rows).',
      ],
      elimination: 'Eliminate X from all other cells in the two cover columns (for a row X-Wing) or two cover rows (for a column X-Wing).',
      diagram: {
        rows: 4, cols: 4,
        rowLabels: ['A', 'C', 'E', 'G'], colLabels: ['2', '5', '7', '9'],
        cells: [
          { r: 0, c: 0, cands: [{ d: 6, color: 'green' }], role: 'base' }, { r: 0, c: 1 }, { r: 0, c: 2, cands: [{ d: 6, color: 'green' }], role: 'base' }, { r: 0, c: 3 },
          { r: 1, c: 0, cands: [{ d: 6, color: 'red' }] }, { r: 1, c: 1 }, { r: 1, c: 2 }, { r: 1, c: 3 },
          { r: 2, c: 0, cands: [{ d: 6, color: 'green' }], role: 'base' }, { r: 2, c: 1 }, { r: 2, c: 2, cands: [{ d: 6, color: 'green' }], role: 'base' }, { r: 2, c: 3 },
          { r: 3, c: 0 }, { r: 3, c: 1 }, { r: 3, c: 2, cands: [{ d: 6, color: 'red' }] }, { r: 3, c: 3 },
        ],
        links: [
          { r1: 0, c1: 0, r2: 0, c2: 2, type: 'strong' },
          { r1: 2, c1: 0, r2: 2, c2: 2, type: 'strong' },
        ],
        caption: 'Row A and Row E both restrict 6 to Cols 2 and 7 — remove 6 from C2 and G7.',
      },
      example:
        'Either (A2=6 & E7=6) or (A7=6 & E2=6). In both cases, Column 2 and Column 7 each get a 6 inside Rows A and E, eliminating 6 from C2 and G7.',
      tip: 'Called "X-Wing" because the two valid placements form the two diagonals of an X.',
    },
    {
      id: 'skyscraper',
      tagline: 'A lopsided X-Wing where two roofs eliminate from their common peers.',
      summary:
        'A 4-cell single-digit chain (Turbot Fish). Two rows each have candidate X in exactly two cells: one pair shares the same column (the "base"), while the other two cells ("roofs") sit in different columns.',
      howToSpot: [
        'Look for two rows (or two columns) that each have only 2 candidates for digit X — just like looking for an X-Wing.',
        'If ONE column aligns (the base) and the other two endpoints sit in different columns (like two towers of different heights), check cells that see BOTH roofs.',
      ],
      elimination: 'Eliminate X from every cell that sees BOTH roof cells.',
      diagram: {
        rows: 4, cols: 4,
        rowLabels: ['A', 'B', 'D', 'E'], colLabels: ['1', '4', '5', '6'],
        boxRowBreaks: [1], boxColBreaks: [0],
        cells: [
          { r: 0, c: 0, cands: [{ d: 3, color: 'green' }], role: 'base' }, { r: 0, c: 1, cands: [{ d: 3, color: 'blue' }], role: 'pincer' }, { r: 0, c: 2 }, { r: 0, c: 3 },
          { r: 1, c: 0 }, { r: 1, c: 1 }, { r: 1, c: 2 }, { r: 1, c: 3, cands: [{ d: 3, color: 'red' }] },
          { r: 2, c: 0, cands: [{ d: 3, color: 'green' }], role: 'base' }, { r: 2, c: 1 }, { r: 2, c: 2 }, { r: 2, c: 3, cands: [{ d: 3, color: 'blue' }], role: 'pincer' },
          { r: 3, c: 0 }, { r: 3, c: 1, cands: [{ d: 3, color: 'red' }] }, { r: 3, c: 2 }, { r: 3, c: 3 },
        ],
        links: [
          { r1: 0, c1: 1, r2: 0, c2: 0, type: 'strong' },
          { r1: 0, c1: 0, r2: 2, c2: 0, type: 'weak' },
          { r1: 2, c1: 0, r2: 2, c2: 3, type: 'strong' },
        ],
        caption: 'Base A1–D1 forces at least one roof (A4 or D6) to be 3, eliminating 3 from B6 and E4.',
      },
      example:
        'If A4 is not 3, then A1 must be 3 → D1 cannot be 3 → D6 must be 3. So at least one of the roofs A4 or D6 is 3, eliminating 3 from common peers B6 and E4.',
      tip: 'Skyscrapers are far more common than true X-Wings and are one of the highest-payoff Tough techniques to master!',
    },
    {
      id: 'two-string-kite',
      tagline: 'A row strong link and a column strong link joined inside one box.',
      summary:
        'Another 4-cell Turbot Fish. A digit X has exactly two candidates in a row and exactly two candidates in a column, and one candidate from each pair shares the same 3×3 box.',
      howToSpot: [
        'Find a box containing two candidates for X that aren\'t in the same row or column.',
        'Check if one of them is the ONLY other X in its row, and the other is the ONLY other X in its column.',
        'Follow the two "strings" outward to their far ends and check the single cell where those two lines intersect.',
      ],
      elimination: 'Eliminate X from any cell seeing BOTH outer ends of the two strings (most often their row/column intersection cell).',
      diagram: {
        rows: 4, cols: 4,
        rowLabels: ['A', 'B', 'C', 'H'], colLabels: ['1', '2', '3', '7'],
        boxRowBreaks: [2], boxColBreaks: [2],
        cells: [
          { r: 0, c: 0, cands: [{ d: 5, color: 'green' }], role: 'base' }, { r: 0, c: 1 }, { r: 0, c: 2 }, { r: 0, c: 3, cands: [{ d: 5, color: 'blue' }], role: 'pincer' },
          { r: 1, c: 0 }, { r: 1, c: 1 }, { r: 1, c: 2 }, { r: 1, c: 3 },
          { r: 2, c: 0 }, { r: 2, c: 1 }, { r: 2, c: 2, cands: [{ d: 5, color: 'green' }], role: 'base' }, { r: 2, c: 3 },
          { r: 3, c: 0 }, { r: 3, c: 1 }, { r: 3, c: 2, cands: [{ d: 5, color: 'blue' }], role: 'pincer' }, { r: 3, c: 3, cands: [{ d: 5, color: 'red' }] },
        ],
        links: [
          { r1: 0, c1: 3, r2: 0, c2: 0, type: 'strong' },
          { r1: 0, c1: 0, r2: 2, c2: 2, type: 'weak' },
          { r1: 2, c1: 2, r2: 3, c2: 2, type: 'strong' },
        ],
        caption: 'Row A (A1==A7) and Col 3 (C3==H3) meet in Box 1, eliminating 5 from H7.',
      },
      example:
        'Since A1 and C3 share Box 1, they cannot both be 5. Therefore either A7 or H3 must be 5, so their intersection H7 cannot be 5.',
      tip: 'Look for a "kite" box anchoring one horizontal string and one vertical string — the elimination sits at the opposite corner!',
    },
    {
      id: 'simple-colouring',
      tagline: 'Alternating two colours along a single digit\'s strong-link chain.',
      summary:
        'Also called Singles\' Chains. For a single digit X, connect conjugate pairs (units where X appears exactly twice) and colour connected cells alternately Green and Blue. Either ALL Green cells are X, or ALL Blue cells are X.',
      howToSpot: [
        'Pick one digit X and find a connected web of 4 or more cells linked strictly by conjugate pairs (rows, columns, or boxes with only 2 copies of X).',
        'Colour them alternately Green and Blue, then check the two elimination rules below.',
      ],
      rules: [
        { name: 'Rule 2 — Twice in a Unit', desc: 'If two cells of the SAME colour see each other in a row, column, or box, that entire colour is false — eliminate X from every cell of that colour.' },
        { name: 'Rule 4 — Two Colours Elsewhere', desc: 'If an uncoloured cell sees at least one Green cell AND at least one Blue cell, eliminate X from that uncoloured cell.' },
      ],
      elimination: 'Eliminate X from all cells of a self-contradicting colour (Rule 2) or from any uncoloured cell seeing both colours (Rule 4).',
      diagram: {
        rows: 4, cols: 4,
        rowLabels: ['A', 'C', 'F', 'H'], colLabels: ['1', '4', '7', '9'],
        boxRowBreaks: [1], boxColBreaks: [1],
        cells: [
          { r: 0, c: 0, cands: [{ d: 8, color: 'green' }], role: 'chain' }, { r: 0, c: 1 }, { r: 0, c: 2, cands: [{ d: 8, color: 'blue' }], role: 'chain' }, { r: 0, c: 3 },
          { r: 1, c: 0 }, { r: 1, c: 1 }, { r: 1, c: 2 }, { r: 1, c: 3 },
          { r: 2, c: 0 }, { r: 2, c: 1 }, { r: 2, c: 2, cands: [{ d: 8, color: 'green' }], role: 'chain' }, { r: 2, c: 3 },
          { r: 3, c: 0, cands: [{ d: 8, color: 'red' }] }, { r: 3, c: 1 }, { r: 3, c: 2 }, { r: 3, c: 3, cands: [{ d: 8, color: 'blue' }], role: 'chain' },
        ],
        links: [
          { r1: 0, c1: 0, r2: 0, c2: 2, type: 'strong' },
          { r1: 0, c1: 2, r2: 2, c2: 2, type: 'strong' },
          { r1: 2, c1: 2, r2: 3, c2: 3, type: 'strong' },
        ],
        caption: 'Chain A1[Green] == A7[Blue] == F7[Green] == H9[Blue]: H1 sees both Green (A1) and Blue (H9), eliminating 8.',
      },
      example:
        'Following strong links alternating Green and Blue ensures one of the two colours is true everywhere in the chain. Any cell seeing both a Green and a Blue cell can never hold that digit.',
      tip: 'Rule 2 ("Twice in a Unit") is a goldmine — it instantly solves every cell of the surviving colour!',
    },
    {
      id: 'y-wing',
      tagline: 'A bi-value pivot seeing two bi-value pincers that share a third digit.',
      summary:
        'Also called an XY-Wing. Three bi-value cells form a bent triple: a Pivot (hinge) cell {A, B} sees two Pincer cells {A, C} and {B, C}. No matter which digit goes in the pivot, one of the two pincers MUST become C.',
      howToSpot: [
        'Scan bi-value cells {A, B} as candidate hinges.',
        'Look in the hinge\'s row, column, and box for two other bi-value cells: one sharing A, one sharing B, and both containing the same third digit C.',
      ],
      elimination: 'Eliminate C from every cell that sees BOTH pincers.',
      diagram: {
        rows: 3, cols: 4,
        rowLabels: ['A', 'B', 'E'], colLabels: ['1', '2', '3', '6'],
        boxRowBreaks: [1], boxColBreaks: [2],
        cells: [
          { r: 0, c: 0, cands: [{ d: 2, color: 'green' }, { d: 5, color: 'green' }], role: 'pivot' }, { r: 0, c: 1 }, { r: 0, c: 2 }, { r: 0, c: 3, cands: [{ d: 2, color: 'green' }, { d: 9, color: 'blue' }], role: 'pincer' },
          { r: 1, c: 0 }, { r: 1, c: 1 }, { r: 1, c: 2 }, { r: 1, c: 3 },
          { r: 2, c: 0, cands: [{ d: 5, color: 'green' }, { d: 9, color: 'blue' }], role: 'pincer' }, { r: 2, c: 1 }, { r: 2, c: 2 }, { r: 2, c: 3, cands: [{ d: 9, color: 'red' }] },
        ],
        links: [
          { r1: 0, c1: 0, r2: 0, c2: 3, type: 'weak' },
          { r1: 0, c1: 0, r2: 2, c2: 0, type: 'weak' },
        ],
        caption: 'Pivot A1 {2,5} forces either A6 {2,9} or E1 {5,9} to be 9 — eliminating 9 from E6.',
      },
      example:
        'If A1=2, then A6 must be 9. If A1=5, then E1 must be 9. Either way, E6 sees a 9 and can eliminate 9.',
      tip: 'Look for the classic L-shape (one pincer in the pivot\'s row, one in its column — eliminates at the 4th corner) OR box+line shape (eliminates up to 4 cells!).',
    },
    {
      id: 'w-wing',
      tagline: 'Two identical bi-value cells linked by a strong link on one of their digits.',
      summary:
        'Two non-seeing bi-value cells both hold the exact same pair {A, B}. If a strong link (conjugate pair) on A has one end seeing the first cell and the other end seeing the second cell, then the two cells cannot BOTH be A — so at least one MUST be B.',
      howToSpot: [
        'Find two bi-value cells with the exact same candidates {A, B} that do NOT see each other.',
        'Check if there is a row, column, or box where A appears only twice, and those two A\'s see your two {A, B} cells.',
      ],
      elimination: 'Eliminate B from every cell that sees BOTH {A, B} cells.',
      diagram: {
        rows: 4, cols: 4,
        rowLabels: ['A', 'D', 'F', 'H'], colLabels: ['1', '3', '6', '8'],
        cells: [
          { r: 0, c: 0, cands: [{ d: 2, color: 'green' }, { d: 7, color: 'blue' }], role: 'pincer' }, { r: 0, c: 1 }, { r: 0, c: 2, cands: [{ d: 7, color: 'red' }] }, { r: 0, c: 3 },
          { r: 1, c: 0, cands: [{ d: 7, color: 'red' }] }, { r: 1, c: 1 }, { r: 1, c: 2, cands: [{ d: 2, color: 'green' }, { d: 7, color: 'blue' }], role: 'pincer' }, { r: 1, c: 3 },
          { r: 2, c: 0 }, { r: 2, c: 1 }, { r: 2, c: 2 }, { r: 2, c: 3 },
          { r: 3, c: 0, cands: [{ d: 2, color: 'green' }], role: 'base' }, { r: 3, c: 1 }, { r: 3, c: 2, cands: [{ d: 2, color: 'green' }], role: 'base' }, { r: 3, c: 3 },
        ],
        links: [
          { r1: 0, c1: 0, r2: 3, c2: 0, type: 'weak' },
          { r1: 3, c1: 0, r2: 3, c2: 2, type: 'strong' },
          { r1: 3, c1: 2, r2: 1, c2: 2, type: 'weak' },
        ],
        caption: 'H1==H6 strong link on 2 connects A1 {2,7} and D6 {2,7}, eliminating 7 from A6 and D1.',
      },
      example:
        'Since H1 and H6 are the only 2s in Row H, one of them must be 2 — which wipes out 2 from either A1 or D6, forcing that cell to be 7. Thus A6 and D1 cannot be 7.',
      tip: 'W-Wings are super frequent in Master-level puzzles and much easier to spot than long XY-Chains!',
    },
    {
      id: 'swordfish',
      tagline: 'A 3×3 X-Wing across three rows and three columns.',
      summary:
        'A 3×3 Fish pattern. When candidate X appears in 2 or 3 cells in each of three rows, and ALL of those cells fall inside the exact same three columns, X is locked into those three rows within those three columns.',
      howToSpot: [
        'Filter by one digit X and look for rows with 2 or 3 candidates for X.',
        'Find 3 such rows whose candidate columns align into a set of only 3 columns total (each row doesn\'t need all 3 columns — 2 per row works!).',
      ],
      elimination: 'Eliminate X from all other cells in those three columns (or rows, for a column-based Swordfish).',
      diagram: {
        rows: 4, cols: 4,
        rowLabels: ['A', 'D', 'F', 'H'], colLabels: ['1', '4', '7', '9'],
        cells: [
          { r: 0, c: 0, cands: [{ d: 4, color: 'green' }], role: 'base' }, { r: 0, c: 1, cands: [{ d: 4, color: 'green' }], role: 'base' }, { r: 0, c: 2 }, { r: 0, c: 3 },
          { r: 1, c: 0 }, { r: 1, c: 1, cands: [{ d: 4, color: 'green' }], role: 'base' }, { r: 1, c: 2, cands: [{ d: 4, color: 'green' }], role: 'base' }, { r: 1, c: 3 },
          { r: 2, c: 0, cands: [{ d: 4, color: 'red' }] }, { r: 2, c: 1 }, { r: 2, c: 2, cands: [{ d: 4, color: 'red' }] }, { r: 2, c: 3 },
          { r: 3, c: 0, cands: [{ d: 4, color: 'green' }], role: 'base' }, { r: 3, c: 1 }, { r: 3, c: 2, cands: [{ d: 4, color: 'green' }], role: 'base' }, { r: 3, c: 3 },
        ],
        caption: 'Rows A, D, and H restrict 4 to Columns 1, 4, and 7 — removing 4 from F1 and F7.',
      },
      example:
        'Rows A, D, and H need three 4s total, and they can only go in Columns 1, 4, and 7. Therefore all three columns get their 4 inside Rows A, D, H — clearing F1 and F7.',
      tip: 'Look for a "2-2-2" ring (each of the 3 rows has just 2 candidates) — it\'s the cleanest Swordfish to spot.',
    },
    {
      id: 'xyz-wing',
      tagline: 'A 3-candidate pivot seeing two bi-value pincers that all share digit Z.',
      summary:
        'An extension of Y-Wing where the pivot cell holds THREE candidates {X, Y, Z}, and two pincer cells hold {X, Z} and {Y, Z}. One of the three cells MUST be Z.',
      howToSpot: [
        'Find a tri-value cell {X, Y, Z} that shares a box with one pincer {X, Z} and shares a row or column with the other pincer {Y, Z}.',
        'The elimination zone is tight: only cells that see ALL THREE cells (pivot + both pincers) — i.e., inside the pivot\'s box AND on the line to the outer pincer.',
      ],
      elimination: 'Eliminate Z from any cell that sees ALL THREE cells (the pivot and both pincers).',
      diagram: {
        rows: 3, cols: 5,
        rowLabels: ['A', 'B', 'C'], colLabels: ['1', '2', '3', '4', '5'],
        boxColBreaks: [2],
        cells: [
          { r: 0, c: 0, cands: [{ d: 1, color: 'green' }, { d: 4, color: 'green' }, { d: 7, color: 'blue' }], role: 'pivot' }, { r: 0, c: 1, cands: [{ d: 7, color: 'red' }] }, { r: 0, c: 2, cands: [{ d: 7, color: 'red' }] }, { r: 0, c: 3 }, { r: 0, c: 4, cands: [{ d: 4, color: 'green' }, { d: 7, color: 'blue' }], role: 'pincer' },
          { r: 1, c: 0 }, { r: 1, c: 1, cands: [{ d: 1, color: 'green' }, { d: 7, color: 'blue' }], role: 'pincer' }, { r: 1, c: 2 }, { r: 1, c: 3 }, { r: 1, c: 4 },
          { r: 2, c: 0 }, { r: 2, c: 1 }, { r: 2, c: 2 }, { r: 2, c: 3 }, { r: 2, c: 4 },
        ],
        caption: 'Pivot A1 {1,4,7} + pincers B2 {1,7} and A5 {4,7} eliminate 7 from A2 and A3.',
      },
      example:
        'If A1=7, A2 & A3 can\'t be 7. If A1=1, B2=7 (same box as A2 & A3). If A1=4, A5=7 (same row as A2 & A3). In every case, A2 and A3 cannot be 7.',
      tip: 'Because the target must see all 3 cells, an XYZ-Wing ALWAYS has one pincer inside the pivot\'s box and eliminates inside the intersection of that box and the outer pincer\'s line.',
    },
    {
      id: 'bug-plus-one',
      tagline: 'Every unsolved cell is bi-value except one tri-value cell — place the extra digit!',
      summary:
        'BUG stands for Bivalue Universal Grave. If every unsolved cell on the board had exactly 2 candidates (and every digit appeared twice per house), the puzzle would have 2 valid solutions — impossible in a valid Sudoku. When just ONE cell has 3 candidates (BUG+1), the extra candidate must be placed to avoid the deadly grave.',
      howToSpot: [
        'Late in a puzzle, notice when almost every remaining empty cell has only 2 candidates.',
        'If literally every unsolved cell has 2 candidates EXCEPT ONE cell with 3 candidates, find which of its 3 digits appears 3 times in its row, column, and box.',
      ],
      elimination: 'Place the candidate that appears 3 times in the tri-value cell\'s row, column, and box directly into that cell.',
      diagram: {
        rows: 3, cols: 3,
        rowLabels: ['A', 'B', 'C'], colLabels: ['1', '2', '3'],
        cells: [
          { r: 0, c: 0, cands: [{ d: 1 }, { d: 2 }] }, { r: 0, c: 1, val: 9 }, { r: 0, c: 2, cands: [{ d: 1, color: 'green' }, { d: 2, color: 'blue' }, { d: 3, color: 'blue' }], role: 'target' },
          { r: 1, c: 0, val: 6 }, { r: 1, c: 1, val: 4 }, { r: 1, c: 2, cands: [{ d: 1 }, { d: 3 }] },
          { r: 2, c: 0, val: 8 }, { r: 2, c: 1, val: 5 }, { r: 2, c: 2, val: 7 },
        ],
        caption: 'All other unsolved cells on the board are bi-value; in A3, 1 appears 3× in its box/row/col → A3 = 1.',
      },
      example:
        'Removing 1 from A3 would leave every unsolved cell bi-value and every digit occurring twice in every house — a 2-solution deadly pattern. Thus A3 must be 1.',
      tip: 'Relies on puzzle uniqueness (just like Unique Rectangles). Once you place the BUG+1 digit, the entire rest of the board collapses into Naked Singles!',
    },

    // =========================================================================
    // DIABOLICAL STRATEGIES (7)
    // =========================================================================
    {
      id: 'x-cycles',
      tagline: 'Closed loops of alternating strong and weak links on a single digit.',
      summary:
        'An X-Cycle traces a closed chain of alternating Strong links (conjugate pairs: ==) and Weak links (any two peers: --) for a single digit X. Depending on whether the loop closes cleanly or hits a double link, one of three Nice Loop rules applies.',
      howToSpot: [
        'Pick one digit X and trace alternating strong (only 2 in unit) and weak (peers) links until you return to the starting cell.',
        'Check how the loop closes at the starting node: alternating (Rule 1), two strong links meeting (Rule 2), or two weak links meeting (Rule 3).',
      ],
      rules: [
        { name: 'Rule 1 — Continuous Loop', desc: 'Even-length loop with strictly alternating strong/weak links: every weak link in the loop becomes strong, eliminating X from all other cells in those weak-link units!' },
        { name: 'Rule 2 — Discontinuous Double-Strong', desc: 'Odd-length loop where two STRONG links meet at cell A: cell A MUST be X (place X!).' },
        { name: 'Rule 3 — Discontinuous Double-Weak', desc: 'Odd-length loop where two WEAK links meet at cell A: cell A CANNOT be X (eliminate X!).' },
      ],
      elimination: 'Eliminate along weak-link units (Rule 1), place X at the double-strong node (Rule 2), or eliminate X at the double-weak node (Rule 3).',
      diagram: {
        rows: 4, cols: 4,
        rowLabels: ['A', 'C', 'F', 'H'], colLabels: ['1', '4', '7', '9'],
        cells: [
          { r: 0, c: 0, cands: [{ d: 5, color: 'green' }], role: 'chain' }, { r: 0, c: 1 }, { r: 0, c: 2, cands: [{ d: 5, color: 'blue' }], role: 'chain' }, { r: 0, c: 3 },
          { r: 1, c: 0 }, { r: 1, c: 1 }, { r: 1, c: 2, cands: [{ d: 5, color: 'red' }] }, { r: 1, c: 3 },
          { r: 2, c: 0, cands: [{ d: 5, color: 'blue' }], role: 'chain' }, { r: 2, c: 1 }, { r: 2, c: 2, cands: [{ d: 5, color: 'green' }], role: 'chain' }, { r: 2, c: 3 },
          { r: 3, c: 0, cands: [{ d: 5, color: 'red' }] }, { r: 3, c: 1 }, { r: 3, c: 2 }, { r: 3, c: 3 },
        ],
        links: [
          { r1: 0, c1: 0, r2: 0, c2: 2, type: 'strong' },
          { r1: 0, c1: 2, r2: 2, c2: 2, type: 'weak' },
          { r1: 2, c1: 2, r2: 2, c2: 0, type: 'strong' },
          { r1: 2, c1: 0, r2: 0, c2: 0, type: 'weak' },
        ],
        caption: 'Rule 1 Continuous Loop: weak links A7--F7 and F1--A1 lock 5, clearing C7 and H1.',
      },
      example:
        'In a Continuous Loop (Rule 1), every weak link is forced to hold exactly one copy of 5 at its endpoints, so any other 5 in those columns (C7, H1) is eliminated.',
      tip: 'Think of X-Cycles as Simple Colouring upgraded to allow weak links between strong pairs!',
    },
    {
      id: 'medusa-3d',
      tagline: 'Multi-digit colouring across BOTH bi-value cells and conjugate pairs.',
      summary:
        '3D Medusa extends Simple Colouring into multiple digits at once. Start colouring a strong-link network Green/Blue using BOTH conjugate pairs (same digit, 2 cells in a unit) AND bi-value cells (same cell, 2 candidates). Either all Green candidates are true, or all Blue candidates are true.',
      howToSpot: [
        'Start from a bi-value cell {A, B}: colour A Green and B Blue.',
        'Spread opposite colours across conjugate pairs of A or B, and whenever you land in another bi-value cell, colour its other candidate the opposite colour!',
        'Check the 6 Medusa elimination rules below.',
      ],
      rules: [
        { name: 'Rule 1 — Twice in a Cell', desc: 'Two candidates of the SAME colour sit in one cell → that entire colour is false.' },
        { name: 'Rule 2 — Twice in a Unit', desc: 'Two same-colour candidates of the SAME digit see each other → that entire colour is false.' },
        { name: 'Rule 3 — Two Colours in a Cell', desc: 'A cell holds both a Green and a Blue candidate → eliminate all UNCOLOURED candidates in that cell.' },
        { name: 'Rule 4 — Two Colours Elsewhere', desc: 'An uncoloured candidate X sees both a Green X and a Blue X → eliminate X.' },
        { name: 'Rule 5 — Two Colours Unit + Cell', desc: 'An uncoloured candidate X sits in a cell holding colour C while seeing a peer with the OPPOSITE colour of X → eliminate X.' },
        { name: 'Rule 6 — Cell Emptied by Colour', desc: 'Every candidate in an empty cell sees a peer of colour C (so colour C would wipe the cell completely empty) → colour C is false.' },
      ],
      elimination: 'Eliminate an entire impossible colour (Rules 1, 2, 6) or individual candidates seeing both colours (Rules 3, 4, 5).',
      diagram: {
        rows: 3, cols: 3,
        rowLabels: ['A', 'D', 'G'], colLabels: ['1', '5', '8'],
        cells: [
          { r: 0, c: 0, cands: [{ d: 1, color: 'green' }, { d: 2, color: 'blue' }], role: 'chain' }, { r: 0, c: 1, cands: [{ d: 2, color: 'green' }, { d: 3, color: 'blue' }], role: 'chain' }, { r: 0, c: 2 },
          { r: 1, c: 0, cands: [{ d: 1, color: 'red' }, { d: 4 }, { d: 5 }] }, { r: 1, c: 1, cands: [{ d: 1, color: 'blue' }, { d: 3, color: 'green' }], role: 'chain' }, { r: 1, c: 2 },
          { r: 2, c: 0 }, { r: 2, c: 1 }, { r: 2, c: 2 },
        ],
        links: [
          { r1: 0, c1: 0, r2: 0, c2: 1, type: 'strong' },
          { r1: 0, c1: 1, r2: 1, c2: 1, type: 'strong' },
        ],
        caption: 'Chain links A1(1)[G]==A1(2)[B]==A5(2)[G]==A5(3)[B]==D5(3)[G]==D5(1)[B] → Rule 4 eliminates 1 from D1.',
      },
      example:
        'Either Green is true (so A1=1) or Blue is true (so D5=1). Since D1 sees both A1 and D5, D1 can never be 1.',
      tip: '3D Medusa is one of the strongest Diabolical workhorses — Rule 1 and Rule 2 often eliminate a dozen candidates in a single move!',
    },
    {
      id: 'xy-chain',
      tagline: 'A chain of bi-value cells starting and ending on the same digit.',
      summary:
        'An XY-Chain links a sequence of bi-value cells where each adjacent pair sees each other and shares a linking candidate: [X,A] — [A,B] — [B,C] — … — [C,X]. Whichever end is NOT X forces the other end to BE X.',
      howToSpot: [
        'Start from any bi-value cell {X, A} and hop to a peer bi-value cell {A, B}, then to a peer {B, C}, continuing until you reach a cell containing X again.',
        'Check if any cell outside the chain sees BOTH endpoints and contains X.',
      ],
      elimination: 'Eliminate X from every cell that sees BOTH the first and last cells of the chain.',
      diagram: {
        rows: 3, cols: 4,
        rowLabels: ['A', 'C', 'F'], colLabels: ['1', '4', '7', '9'],
        cells: [
          { r: 0, c: 0, cands: [{ d: 4, color: 'blue' }, { d: 1, color: 'green' }], role: 'pincer' }, { r: 0, c: 1, cands: [{ d: 1, color: 'green' }, { d: 6, color: 'green' }], role: 'chain' }, { r: 0, c: 2, cands: [{ d: 4, color: 'red' }] }, { r: 0, c: 3 },
          { r: 1, c: 0, cands: [{ d: 4, color: 'red' }] }, { r: 1, c: 1, cands: [{ d: 6, color: 'green' }, { d: 8, color: 'green' }], role: 'chain' }, { r: 1, c: 2, cands: [{ d: 8, color: 'green' }, { d: 4, color: 'blue' }], role: 'pincer' }, { r: 1, c: 3 },
          { r: 2, c: 0 }, { r: 2, c: 1 }, { r: 2, c: 2 }, { r: 2, c: 3 },
        ],
        links: [
          { r1: 0, c1: 0, r2: 0, c2: 1, type: 'weak' },
          { r1: 0, c1: 1, r2: 1, c2: 1, type: 'weak' },
          { r1: 1, c1: 1, r2: 1, c2: 2, type: 'weak' },
        ],
        caption: '4-cell XY-Chain A1 {4,1} → A4 {1,6} → C4 {6,8} → C7 {8,4}: either A1=4 or C7=4 → eliminate 4 from C1 and A7.',
      },
      example:
        'If A1 ≠ 4 → A1 = 1 → A4 = 6 → C4 = 8 → C7 = 4. Therefore one of A1 or C7 MUST be 4, eliminating 4 from any cell seeing both (such as C1 or A7).',
      tip: 'A 3-cell XY-Chain is simply a Y-Wing! Long XY-Chains follow the exact same domino-tipping logic.',
    },
    {
      id: 'finned-x-wing',
      tagline: 'An X-Wing with 1–2 extra "fin" candidates in one box.',
      summary:
        'An X-Wing pattern that is slightly spoiled by 1 or 2 extra candidates (the "fins") on one base line, all sitting in the same 3×3 box as one of the X-Wing corners. If a fin is true, it clears that box; if all fins are false, the pure X-Wing holds — so cells inside BOTH zones lose the candidate!',
      howToSpot: [
        'Find a clean row with exactly 2 copies of digit X (in columns C1 and C2).',
        'Look for another row that has X in C1 and C2 PLUS 1 or 2 extra X\'s inside the same 3×3 box as one of its corners.',
        'Check the rest of that corner\'s column INSIDE the fin\'s 3×3 box.',
      ],
      rules: [
        { name: 'Finned X-Wing', desc: 'The second line has both X-Wing corners PLUS 1–2 fins in one corner\'s box.' },
        { name: 'Sashimi X-Wing', desc: 'One of the two corners on the finned line is actually MISSING, leaving only the other corner + 1–2 fins in the missing corner\'s box — the exact same box∩column elimination still holds!' },
      ],
      elimination: 'Eliminate X from cells that lie in BOTH the finned corner\'s cover column (or row) AND the fin\'s 3×3 box.',
      diagram: {
        rows: 4, cols: 5,
        rowLabels: ['A', 'D', 'E', 'F'], colLabels: ['1', '4', '5', '6', '8'],
        boxRowBreaks: [0], boxColBreaks: [0, 3],
        cells: [
          { r: 0, c: 0, cands: [{ d: 9, color: 'green' }], role: 'base' }, { r: 0, c: 1, cands: [{ d: 9, color: 'green' }], role: 'base' }, { r: 0, c: 2 }, { r: 0, c: 3 }, { r: 0, c: 4 },
          { r: 1, c: 0, cands: [{ d: 9, color: 'green' }], role: 'base' }, { r: 1, c: 1, cands: [{ d: 9, color: 'green' }], role: 'base' }, { r: 1, c: 2, cands: [{ d: 9, color: 'blue' }], role: 'pincer' }, { r: 1, c: 3 }, { r: 1, c: 4 },
          { r: 2, c: 0 }, { r: 2, c: 1, cands: [{ d: 9, color: 'red' }] }, { r: 2, c: 2 }, { r: 2, c: 3 }, { r: 2, c: 4 },
          { r: 3, c: 0 }, { r: 3, c: 1, cands: [{ d: 9, color: 'red' }] }, { r: 3, c: 2 }, { r: 3, c: 3 }, { r: 3, c: 4 },
        ],
        caption: 'Row A & Row D form an X-Wing on Cols 1 & 4 with fin D5 in Box 5 — clear 9 from E4 and F4.',
      },
      example:
        'If fin D5=9, Box 5 cannot have another 9 (clearing E4 & F4). If D5≠9, Rows A & D form a true X-Wing on Columns 1 & 4 (clearing E4 & F4). Either way, E4 and F4 cannot be 9!',
      tip: 'Remember the elimination zone: "Same column as the finned corner, same box as the fin."',
    },
    {
      id: 'jellyfish',
      tagline: 'A 4×4 Fish across four rows and four columns.',
      summary:
        'The 4-line generalization of X-Wing (2×2) and Swordfish (3×3). When candidate X in four rows is restricted entirely to the same four columns, X is locked into those four rows inside those four columns.',
      howToSpot: [
        'Rare in everyday puzzles — usually easiest to see when a digit has 2–4 candidates in four parallel lines that align onto the same four perpendicular lines.',
        'Check the complementary 5 lines: a Jellyfish on 4 rows is often equivalent to a smaller fish or hidden set on the remaining lines.',
      ],
      elimination: 'Eliminate X from all other cells in those four cover columns (or cover rows).',
      diagram: {
        rows: 5, cols: 4,
        rowLabels: ['A', 'C', 'E', 'G', 'J'], colLabels: ['1', '3', '6', '8'],
        cells: [
          { r: 0, c: 0, cands: [{ d: 2, color: 'green' }], role: 'base' }, { r: 0, c: 1, cands: [{ d: 2, color: 'green' }], role: 'base' }, { r: 0, c: 2 }, { r: 0, c: 3 },
          { r: 1, c: 0 }, { r: 1, c: 1, cands: [{ d: 2, color: 'green' }], role: 'base' }, { r: 1, c: 2, cands: [{ d: 2, color: 'green' }], role: 'base' }, { r: 1, c: 3 },
          { r: 2, c: 0, cands: [{ d: 2, color: 'red' }] }, { r: 2, c: 1 }, { r: 2, c: 2, cands: [{ d: 2, color: 'red' }] }, { r: 2, c: 3 },
          { r: 3, c: 0 }, { r: 3, c: 1 }, { r: 3, c: 2, cands: [{ d: 2, color: 'green' }], role: 'base' }, { r: 3, c: 3, cands: [{ d: 2, color: 'green' }], role: 'base' },
          { r: 4, c: 0, cands: [{ d: 2, color: 'green' }], role: 'base' }, { r: 4, c: 1 }, { r: 4, c: 2 }, { r: 4, c: 3, cands: [{ d: 2, color: 'green' }], role: 'base' },
        ],
        caption: 'Rows A, C, G, and J lock 2 into Cols 1, 3, 6, and 8 — removing 2 from E1 and E6.',
      },
      example:
        'Four rows (A, C, G, J) must place four 2s across only four columns (1, 3, 6, 8). No other row can place a 2 in those columns, eliminating 2 from E1 and E6.',
      tip: 'A Jellyfish never needs all 16 corners filled — even 8 cells (2 per row) forms a valid Jellyfish!',
    },
    {
      id: 'unique-rectangle',
      tagline: 'Prevent a 4-cell "deadly rectangle" that would allow two solutions.',
      summary:
        'If four cells across two rows, two columns, and EXACTLY TWO 3×3 boxes all held only the same pair {A, B}, you could swap A and B to create two valid solutions. Since valid Sudokus have a unique solution, we eliminate candidates that would force that deadly pattern.',
      howToSpot: [
        'Scan for two bi-value cells {A, B} in the same row (or column) inside two different boxes, then look for two matching corners directly across from them in the exact same two boxes.',
        'Check how many corners have extra candidates beyond {A, B} to determine Type 1, 2, 3, or 4.',
      ],
      rules: [
        { name: 'Type 1 (1 roof cell)', desc: 'Three corners are pure {A, B} and the fourth has {A, B, …}: eliminate A and B from that fourth corner!' },
        { name: 'Type 2 (2 roof cells, 1 shared extra X)', desc: 'Two floor corners are {A, B} and two roof corners are {A, B, X}: one of the two roofs MUST be X → eliminate X from all common peers of both roofs.' },
        { name: 'Type 3 (2 roof cells → virtual Naked Pair)', desc: 'The extra candidates across the two roof cells act like one virtual cell: if they match a bi-value partner in a shared unit, eliminate those extra digits from the rest of that unit.' },
        { name: 'Type 4 (Locked digit in roof unit)', desc: 'In a shared unit of the two roof cells, A appears ONLY in those two roof cells (so one must be A) → the other cannot be B, so eliminate B from both roof cells!' },
      ],
      elimination: 'Depends on Type 1–4 above — always breaking the deadly {A, B} rectangle across two boxes.',
      diagram: {
        rows: 3, cols: 4,
        rowLabels: ['A', 'B', 'E'], colLabels: ['1', '2', '4', '5'],
        boxColBreaks: [1],
        cells: [
          { r: 0, c: 0, cands: [{ d: 3, color: 'green' }, { d: 7, color: 'green' }], role: 'ur' }, { r: 0, c: 1 }, { r: 0, c: 2, cands: [{ d: 3, color: 'green' }, { d: 7, color: 'green' }], role: 'ur' }, { r: 0, c: 3 },
          { r: 1, c: 0, cands: [{ d: 3, color: 'green' }, { d: 7, color: 'green' }], role: 'ur' }, { r: 1, c: 1 }, { r: 1, c: 2, cands: [{ d: 3, color: 'red' }, { d: 7, color: 'red' }, { d: 9, color: 'blue' }], role: 'target' }, { r: 1, c: 3 },
          { r: 2, c: 0 }, { r: 2, c: 1 }, { r: 2, c: 2 }, { r: 2, c: 3 },
        ],
        caption: 'Type 1: A1, A4, B1 are pure {3,7} across 2 boxes — B4 cannot be 3 or 7 (so B4 = 9!).',
      },
      example:
        'A1, A4, B1, and B4 span Rows A–B, Cols 1 & 4, and ONLY Boxes 1 & 2. If B4 were 3 or 7, all four corners would form a deadly interchangeable {3,7} rectangle — so 3 and 7 are eliminated from B4.',
      tip: 'CRITICAL check: the 4 corners MUST span EXACTLY 2 boxes (not 4 boxes!). Four corners in four different boxes are NOT a deadly pattern.',
    },
    {
      id: 'wxyz-wing',
      tagline: 'A 4-cell wing using four digits {W, X, Y, Z} where three digits are restricted.',
      summary:
        'A 4-cell Almost Locked Set (ALS) extension of XYZ-Wing. Four cells (typically a hinge plus 3 pincers, or 4 cells split across a box and an intersecting line) hold exactly 4 candidates total {W, X, Y, Z}. If three of the digits can each appear at most once in the wing ("restricted"), then the fourth digit Z must appear in at least one of its wing cells.',
      howToSpot: [
        'Look for a 3-cell subset in a box plus 1 cell outside along a row or column (or 2 in a box + 2 in a line) whose combined candidates total only 4 digits.',
        'Verify that 3 of the 4 digits are "restricted" (all cells holding each of those 3 digits see each other).',
        'The remaining non-restricted digit Z eliminates Z from any outside cell seeing EVERY Z in the wing.',
      ],
      elimination: 'Eliminate Z from every external cell that sees all wing cells containing Z.',
      diagram: {
        rows: 3, cols: 5,
        rowLabels: ['A', 'B', 'C'], colLabels: ['1', '2', '3', '5', '6'],
        boxColBreaks: [2],
        cells: [
          { r: 0, c: 0, cands: [{ d: 1, color: 'green' }, { d: 2, color: 'green' }, { d: 3, color: 'green' }], role: 'pivot' }, { r: 0, c: 1, cands: [{ d: 1, color: 'green' }, { d: 2, color: 'green' }], role: 'pincer' }, { r: 0, c: 2, cands: [{ d: 4, color: 'red' }] }, { r: 0, c: 3 }, { r: 0, c: 4, cands: [{ d: 3, color: 'green' }, { d: 4, color: 'blue' }], role: 'pincer' },
          { r: 1, c: 0, cands: [{ d: 1, color: 'green' }, { d: 2, color: 'green' }, { d: 4, color: 'blue' }], role: 'pincer' }, { r: 1, c: 1 }, { r: 1, c: 2 }, { r: 1, c: 3 }, { r: 1, c: 4, cands: [{ d: 4, color: 'red' }] },
          { r: 2, c: 0 }, { r: 2, c: 1 }, { r: 2, c: 2 }, { r: 2, c: 3 }, { r: 2, c: 4 },
        ],
        caption: 'Wing {A1, A2, B1, A6} uses {1,2,3,4}: 1,2,3 are restricted, forcing 4 in B1 or A6 → clear A3 & B6.',
      },
      example:
        'Digits 1 & 2 only appear inside Box 1 (restricted) and 3 only appears in Row A (restricted). If neither B1 nor A6 were 4, four cells would have to squeeze into three digits {1, 2, 3} — impossible! Thus 4 is eliminated from A3 and B6.',
      tip: 'Think of the Pigeonhole Principle: 4 cells cannot fit into 3 restricted digits, so the 4th digit Z MUST appear in the wing!',
    },
  ];

  const GUIDE_MAP = Object.fromEntries(GUIDE_DATA.map((g) => [g.id, g]));

  /**
   * Render a crisp mini Sudoku diagram (HTML grid + SVG strong/weak link overlay)
   */
  function renderDiagramHTML(diagram) {
    if (!diagram) return '';
    const { rows, cols, rowLabels = [], colLabels = [], boxRowBreaks = [], boxColBreaks = [], cells = [], links = [], caption = '' } = diagram;
    const cellMap = new Map();
    for (const c of cells) cellMap.set(`${c.r},${c.c}`, c);

    const rowBreakSet = new Set(boxRowBreaks);
    const colBreakSet = new Set(boxColBreaks);

    const colHeaderHtml = colLabels.length
      ? `<div class="mini-col-labels" style="grid-template-columns: repeat(${cols}, 1fr);">${colLabels.map((l) => `<span>${l}</span>`).join('')}</div>`
      : '';
    const rowHeaderHtml = rowLabels.length
      ? `<div class="mini-row-labels" style="grid-template-rows: repeat(${rows}, 1fr);">${rowLabels.map((l) => `<span>${l}</span>`).join('')}</div>`
      : '';

    let cellsHtml = '';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const info = cellMap.get(`${r},${c}`);
        const classes = ['mini-cell'];
        if (rowBreakSet.has(r)) classes.push('mini-box-bottom');
        if (colBreakSet.has(c)) classes.push('mini-box-right');
        if (info && info.role) classes.push(`role-${info.role}`);

        let inner = '';
        if (info && info.val) {
          inner = `<span class="mini-val">${info.val}</span>`;
        } else if (info && info.cands && info.cands.length) {
          const pills = info.cands
            .map((cd) => {
              const cls = cd.color ? `mini-cand cand-${cd.color}` : 'mini-cand';
              return `<span class="${cls}">${cd.d}</span>`;
            })
            .join('');
          inner = `<div class="mini-cands">${pills}</div>`;
        }
        cellsHtml += `<div class="${classes.join(' ')}">${inner}</div>`;
      }
    }

    // Optional SVG overlay for chain links
    let svgHtml = '';
    if (links.length) {
      const vbW = cols * 100;
      const vbH = rows * 100;
      const lines = links
        .map((lnk) => {
          const x1 = lnk.c1 * 100 + 50;
          const y1 = lnk.r1 * 100 + 50;
          const x2 = lnk.c2 * 100 + 50;
          const y2 = lnk.r2 * 100 + 50;
          const cls = lnk.type === 'strong' ? 'mini-link-strong' : 'mini-link-weak';
          return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}" />`;
        })
        .join('');
      svgHtml = `<svg class="mini-links-svg" viewBox="0 0 ${vbW} ${vbH}" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>`;
    }

    const aspectStyle = `grid-template-columns: repeat(${cols}, minmax(40px, 1fr)); grid-template-rows: repeat(${rows}, minmax(40px, 1fr));`;

    return `
      <div class="guide-diagram-wrap">
        <div class="mini-board-with-coords">
          ${colHeaderHtml}
          ${rowHeaderHtml}
          <div class="mini-grid-stage">
            <div class="mini-grid" style="${aspectStyle}">${cellsHtml}</div>
            ${svgHtml}
          </div>
        </div>
        ${caption ? `<div class="guide-diagram-caption">${caption}</div>` : ''}
      </div>
    `;
  }

  global.SudokuGuide = {
    GUIDE_DATA,
    GUIDE_MAP,
    renderDiagramHTML,
  };
})(typeof window !== 'undefined' ? window : globalThis);
