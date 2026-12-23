/**
 * Sudoku Coach — Random Valid Practice Puzzle Generator
 *
 * Generates genuinely random, unique-solution Sudokus verified to require any
 * chosen strategy from SudokuSolver.STRATEGIES (all 26 techniques).
 *
 * Two-stage pipeline (100% offline & non-blocking on iPhone):
 *   1. Live from-scratch organic generation (random solved grid + unique-solution
 *      clue digging + live SudokuSolver verification) in short async slices.
 *   2. For ultra-rare strategies (e.g. Jellyfish, Hidden Quad, Swordfish, BUG+1),
 *      if the organic time budget expires, applies a full random Sudoku isomorphism
 *      (>1.2 billion distinct puzzles per seed: digit relabeling, band/row/stack/col
 *      shuffles, transpose) + random safe clue perturbation, then live-verifies
 *      both uniqueness (solveExact === 1) and the exact target strategy step.
 */
(function (global) {
  'use strict';

  const B = global.SudokuBoard;
  const S = global.SudokuSolver;

  // Strict solver-verified seed bank (every seed has unique solution & triggers its
  // target strategy with ALL 26 strategies enabled). Used as a >1.2B-variant
  // isomorphic fallback only if live organic generation exceeds its time budget.
  const VERIFIED_SEEDS = {
    'naked-single': [
      '500200900090007002020850103361020000079306005250001036030900640902605307007100009',
      '021900406030060700468103090304700860000080073006509010907016000600390040053007009',
      '502069743000075002700000865985002437370408009260090000400007106000024098009000000',
      '000000286029480031160000500703650900050002300092840000000104809947030015016009020',
    ],
    'hidden-single': [
      '500200900090007002020850103361020000079306005250001036030900640902605307007100009',
      '510807060060400850020365190231006789006009002490000010000900045000084920040050008',
      '000000600059063000000510943720698354005400000000720010007304096206109030593006001',
      '000030000000090800090002005804001000000006010500070460052008006081200000703000000',
    ],
    'naked-pair': [
      '600000030020050000000810602004000209003001506000007001305000000000006000980200400',
      '006005908000000007900027000700001002000000000008000300040930810000000400100054736',
      '000346908090000306000009070400002007008470000301000400100000003002800000000601050',
      '800005000500700400300004090000500007210000000084092600006000100070801000000000740',
    ],
    'naked-triple': [
      '000346908090000306000009070400002007008470000301000400100000003002800000000601050',
      '490000000007300000020000010601040000005001020000000500739008005000005260000100009',
      '081500040090300200000460080000008460004006052900000003000000000037000000200800005',
      '002006009509040007060001050000800000070010000004752000390000800000000906006008200',
    ],
    'hidden-pair': [
      '000346908090000306000009070400002007008470000301000400100000003002800000000601050',
      '000510003026080057003004000000309006080000070000005090300000200040000501001006000',
      '560370000300001009000000027900700000080500060003046000000000008070100006105080000',
      '008094600000000004050000010000063200000120030000800090600000000080900100905036702',
    ],
    'hidden-triple': [
      '004082000700001008000000300009040010600000050008009020010500000430000000090000271',
      '560370000300001009000000027900700000080500060003046000000000008070100006105080000',
      '090300800000090000806000000501760000040003000037051600000600710000005002400009008',
      '000000040083002700700908000100456003000009000000003100400000910090030200005000030',
    ],
    'naked-quad': [
      '000900000318000000700000002070030000050000718000006390000080205004100030000620040',
      '000917000000000500030060410000041003092000000000000762105090308000006000009080000',
      '000005000000800314700302080000000020000006000006029400004700030002030100500004000',
      '031085700450079000000000004007050001000006000018000030070900003000000000605002170',
    ],
    'hidden-quad': [
      '005007000060230000010006900000000500000004100000801096000900700090078030830000060',
      '000820000001000000600053210000000009065000070070000301000008500030900000100600082',
    ],
    'pointing-pair': [
      '600000030020050000000810602004000209003001506000007001305000000000006000980200400',
      '000346908090000306000009070400002007008470000301000400100000003002800000000601050',
      '008090003700003001000000006030000507000670302100032000085000060000008000302000400',
      '008000400500000092090501000000000000030400000000023810700000009004810570300970100',
    ],
    'box-line': [
      '000346908090000306000009070400002007008470000301000400100000003002800000000601050',
      '008073006003000000005090107080630040000700000000541600000060000040080001300100900',
      '003000950000421006600000008000000701400109000000000840301007000080002000070950004',
      '008000400130000802700500000041000003000800601500000020070062010010050094000090000',
    ],
    'x-wing': [
      '090010004003008002008904001700005000000000000005600080240100003000000100900500068',
      '000510003026080057003004000000309006080000070000005090300000200040000501001006000',
      '003000950000421006600000008000000701400109000000000840301007000080002000070950004',
      '050030708810006000090000050000010900900703800000089160000000000420005000580091007',
    ],
    'skyscraper': [
      '800005000500700400300004090000500007210000000084092600006000100070801000000000740',
      '008090003700003001000000006030000507000670302100032000085000060000008000302000400',
      '008000400500000092090501000000000000030400000000023810700000009004810570300970100',
      '000005603300700000000200040000069852500000000008100090025000070000308009900002000',
    ],
    'two-string-kite': [
      '000346908090000306000009070400002007008470000301000400100000003002800000000601050',
      '000005603300700000000200040000069852500000000008100090025000070000308009900002000',
      '560370000300001009000000027900700000080500060003046000000000008070100006105080000',
      '000900000000080020900000710007000804000028071005010900050090000304000000180030560',
    ],
    'simple-colouring': [
      '000005603300700000000200040000069852500000000008100090025000070000308009900002000',
      '050030708810006000090000050000010900900703800000089160000000000420005000580091007',
      '900002580035000400070308009060070030007005060000001050000900000000083000000067190',
      '000000000007060209210000300001000480800700002000140790006009000400000073180200000',
    ],
    'y-wing': [
      '000346908090000306000009070400002007008470000301000400100000003002800000000601050',
      '008000400500000092090501000000000000030400000000023810700000009004810570300970100',
      '000005603300700000000200040000069852500000000008100090025000070000308009900002000',
      '002006009509040007060001050000800000070010000004752000390000800000000906006008200',
    ],
    'w-wing': [
      '000346908090000306000009070400002007008470000301000400100000003002800000000601050',
      '000780009000000000106000050080009640070000000000050083007300100805070000060540000',
      '730000020000002400900006005007009800003040000062000500050004006000120700000500001',
      '000021437800037000001090500900764000060000004000000000020000000305000006018050020',
    ],
    'swordfish': [
      '700005000040016009906070300002090400007560000000100620000280500600000900009000008',
      '540900000000003200600010050005030080020005100103006005000004060000000900080020300',
      '006000000050002060007506040001005024000039800600000003000000000000020580905804010',
      '100870003090000020200000600000790001086040000000000400840530100000001390000960000',
    ],
    'xyz-wing': [
      '000600900300000480008007000010203000507000100000090200040008006800500000070002000',
      '020013508080200100010600002000398000100006000050007203700005000090000005200000840',
      '860000003000000910000090804400678000000002000005000100020009000900500020100706580',
      '000407290000001500407000100045209000300000800000300010200035900090604000000000030',
    ],
    'bug-plus-one': [
      '008000400500000092090501000000000000030400000000023810700000009004810570300970100',
      '000010000085004000000007900700001300040600050900030710260000047500000000009400000',
      '000036000010085600004100700300800041500004836000000000003000020400508070900070000',
      '006400007023000061507000200060070180102030005900600040000200000000000750050008000',
    ],
    'x-cycles': [
      '000346908090000306000009070400002007008470000301000400100000003002800000000601050',
      '560370000300001009000000027900700000080500060003046000000000008070100006105080000',
      '002070000050064070000000603086200130000000000040000052027050000093000005800030410',
      '300000000021000090000000681090800006008000030000172000080200950100004000730000000',
    ],
    'medusa-3d': [
      '600000030020050000000810602004000209003001506000007001305000000000006000980200400',
      '000346908090000306000009070400002007008470000301000400100000003002800000000601050',
      '008073006003000000005090107080630040000700000000541600000060000040080001300100900',
      '003000950000421006600000008000000701400109000000000840301007000080002000070950004',
    ],
    'xy-chain': [
      '000346908090000306000009070400002007008470000301000400100000003002800000000601050',
      '730000020000002400900006005007009800003040000062000500050004006000120700000500001',
      '050030708810006000090000050000010900900703800000089160000000000420005000580091007',
      '008006040010503060006000003060000090080400000305090002000700200000020500100060004',
    ],
    'finned-x-wing': [
      '008073006003000000005090107080630040000700000000541600000060000040080001300100900',
      '003000000000000673095000008302000000107800090054006020000008004000100080400300200',
      '020013508080200100010600002000398000100006000050007203700005000090000005200000840',
      '040000700000000002060003895003508000007401030000000480085030006070050000000009200',
    ],
    'jellyfish': [
      '408000039090000000000000010680002700070009000009070600000700020960020500200108006',
    ],
    'unique-rectangle': [
      '003000000000000673095000008302000000107800090054006020000008004000100080400300200',
      '070000000000540009004716200365200007000000000020900008000009010846000700109470000',
      '008429000005780200000100060000010000402070800010000004000000001020000495600000020',
      '000001400000030080000700000008000027700000100046500008890005010420800000010200030',
    ],
    'wxyz-wing': [
      '050030708810006000090000050000010900900703800000089160000000000420005000580091007',
      '000002005000010900070000024930604000006000008000800000784090100020007000010000200',
      '008429000005780200000100060000010000402070800010000004000000001020000495600000020',
      '036000010002800000000090700200400000000680007004300620001003008000000900920005000',
    ],
  };

  function shuffleInPlace(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  /**
   * Generate a brand-new, uniformly randomized complete 9x9 solved Sudoku grid.
   */
  function generateRandomSolvedGrid() {
    const grid = new Int8Array(81);
    const rowMask = new Int16Array(9);
    const colMask = new Int16Array(9);
    const boxMask = new Int16Array(9);

    function dfs() {
      let best = -1;
      let bestMask = 0;
      let bestCnt = 10;

      for (let i = 0; i < 81; i++) {
        if (grid[i] !== 0) continue;
        const r = B.rowOf(i), c = B.colOf(i), bx = B.boxOf(i);
        const avail = B.ALL_CANDS & ~(rowMask[r] | colMask[c] | boxMask[bx]);
        if (avail === 0) return false;
        const cnt = B.popcount(avail);
        if (cnt < bestCnt) {
          bestCnt = cnt;
          best = i;
          bestMask = avail;
          if (cnt === 1) break;
        }
      }
      if (best === -1) return true;

      const digits = shuffleInPlace(B.maskToDigits(bestMask));
      const r = B.rowOf(best), c = B.colOf(best), bx = B.boxOf(best);
      for (let k = 0; k < digits.length; k++) {
        const d = digits[k];
        const bit = 1 << d;
        grid[best] = d;
        rowMask[r] |= bit;
        colMask[c] |= bit;
        boxMask[bx] |= bit;
        if (dfs()) return true;
        grid[best] = 0;
        rowMask[r] &= ~bit;
        colMask[c] &= ~bit;
        boxMask[bx] &= ~bit;
      }
      return false;
    }

    dfs();
    return grid;
  }

  /**
   * Randomly dig clues from a complete grid while guaranteeing a unique solution.
   */
  function digRandomUniquePuzzle(solvedGrid, targetMinClues, clearOneHouseFirst) {
    const vals = new Int8Array(solvedGrid);
    let order;

    if (clearOneHouseFirst) {
      const house = B.ALL_UNITS[(Math.random() * 27) | 0].cells;
      const houseSet = new Set(house);
      const rest = [];
      for (let i = 0; i < 81; i++) {
        if (!houseSet.has(i)) rest.push(i);
      }
      shuffleInPlace(rest);
      order = [...house, ...rest];
    } else {
      order = Array.from({ length: 81 }, (_, i) => i);
      shuffleInPlace(order);
    }

    let clues = 81;
    for (let k = 0; k < order.length; k++) {
      if (clues <= targetMinClues) break;
      const idx = order[k];
      const saved = vals[idx];
      vals[idx] = 0;
      if (B.solveExact(vals, 2).count === 1) {
        clues--;
      } else {
        vals[idx] = saved;
      }
    }
    return vals;
  }

  /**
   * Apply a full random Sudoku isomorphism (digit permutation + band/row/stack/col
   * shuffles + random transpose). Produces >1.2 billion distinct valid puzzles per seed.
   */
  function applyRandomIsomorphism(gridStr) {
    const digits = shuffleInPlace([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const digitMap = [0, ...digits];

    const bands = shuffleInPlace([0, 1, 2]);
    const rowMap = [];
    for (const b of bands) {
      const rows = shuffleInPlace([0, 1, 2]);
      for (const r of rows) rowMap.push(b * 3 + r);
    }

    const stacks = shuffleInPlace([0, 1, 2]);
    const colMap = [];
    for (const s of stacks) {
      const cols = shuffleInPlace([0, 1, 2]);
      for (const c of cols) colMap.push(s * 3 + c);
    }

    const transpose = Math.random() < 0.5;
    const out = new Int8Array(81);
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const srcVal = parseInt(gridStr[r * 9 + c], 10) || 0;
        const nr = rowMap[r];
        const nc = colMap[c];
        const destIdx = transpose ? nc * 9 + nr : nr * 9 + nc;
        out[destIdx] = digitMap[srcVal];
      }
    }
    return out;
  }

  /**
   * Live-verify a candidate puzzle:
   *  1. Confirms unique solution (solveExact === 1).
   *  2. Runs SudokuSolver with ALL 26 strategies enabled to confirm `targetStrategyId`
   *     genuinely occurs, and captures the exact board snapshot right before that step.
   */
  function verifyAndTrace(vals, targetStrategyId, options) {
    const opts = options || {};
    const exact = B.solveExact(vals, 2);
    if (exact.count !== 1) return null;

    const startBoard = B.createBoard(vals);
    const work = B.cloneBoard(startBoard);

    const tierOrder = { Basic: 1, Tough: 2, Diabolical: 3 };
    let maxTier = 'Basic';
    let drillBoard = null;
    let targetStep = null;
    let stepsBeforeTarget = 0;
    let totalSteps = 0;
    const usedCounts = {};

    while (!B.isSolved(work) && totalSteps < 400) {
      const step = S.findNextHint(work);
      if (!step) break;

      if (!targetStep && step.strategyId === targetStrategyId) {
        drillBoard = B.cloneBoard(work);
        targetStep = step;
        stepsBeforeTarget = totalSteps;
      }

      usedCounts[step.baseName] = (usedCounts[step.baseName] || 0) + 1;
      if (tierOrder[step.tier] > tierOrder[maxTier]) maxTier = step.tier;

      S.applyStep(work, step);
      totalSteps++;
    }

    if (!targetStep) return null;

    const solvedByEngine = B.isSolved(work);
    if (opts.requireSolved && !solvedByEngine) return null;
    if (opts.maxAllowedTier && tierOrder[maxTier] > tierOrder[opts.maxAllowedTier]) return null;

    let clueCount = 0;
    for (let i = 0; i < 81; i++) if (vals[i] !== 0) clueCount++;

    const meta = S.STRATEGY_MAP[targetStrategyId];
    return {
      strategyId: targetStrategyId,
      strategyName: meta.name,
      tier: meta.tier,
      puzzleString: B.toBoardString(startBoard),
      startBoard,
      drillBoard,
      targetStep,
      clueCount,
      stepsBeforeTarget,
      totalSteps,
      grade: solvedByEngine ? maxTier : 'Diabolical+',
      solvedByEngine,
      usedCounts,
      solution: exact.solution,
    };
  }

  /**
   * Randomly perturb an isomorphic variant by adding 0–2 extra solution clues
   * while verifying the target strategy still strictly triggers.
   */
  function generateIsomorphicVariant(targetStrategyId, opts) {
    const seeds = VERIFIED_SEEDS[targetStrategyId];
    if (!seeds || !seeds.length) return null;

    for (let attempt = 0; attempt < 24; attempt++) {
      const seed = seeds[(Math.random() * seeds.length) | 0];
      const vals = applyRandomIsomorphism(seed);

      const baseResult = verifyAndTrace(vals, targetStrategyId, opts);
      if (!baseResult) continue;

      // Try randomly adding 0..2 extra solution clues to vary opening structure & clue count
      const extraTries = (Math.random() * 3) | 0; // 0, 1, or 2
      if (extraTries > 0) {
        const modified = new Int8Array(vals);
        const emptyCells = [];
        for (let i = 0; i < 81; i++) {
          if (modified[i] === 0 && baseResult.drillBoard.values[i] !== 0) {
            // Only perturb cells already solved BEFORE the target step so we keep the pattern intact
            emptyCells.push(i);
          }
        }
        shuffleInPlace(emptyCells);
        let bestResult = baseResult;
        let added = 0;
        for (let k = 0; k < emptyCells.length && added < extraTries; k++) {
          const cell = emptyCells[k];
          modified[cell] = baseResult.solution[cell];
          const recheck = verifyAndTrace(modified, targetStrategyId, opts);
          if (recheck) {
            bestResult = recheck;
            added++;
          } else {
            modified[cell] = 0;
          }
        }
        bestResult.method = 'randomized';
        return bestResult;
      }

      baseResult.method = 'randomized';
      return baseResult;
    }

    return null;
  }

  /**
   * Async non-blocking practice puzzle generator for any of the 26 strategies.
   * Calls `onProgress({ attempts, elapsedMs })` periodically and resolves to a
   * verified PracticePuzzle object.
   */
  function generatePracticePuzzle(targetStrategyId, options) {
    const opts = options || {};
    const maxOrganicMs = opts.maxOrganicMs != null ? opts.maxOrganicMs : 420;
    const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : null;
    const isCancelled = typeof opts.isCancelled === 'function' ? opts.isCancelled : () => false;

    const isEasySingle = targetStrategyId === 'naked-single' || targetStrategyId === 'hidden-single';
    const traceOpts = {
      requireSolved: targetStrategyId !== 'jellyfish',
      maxAllowedTier: isEasySingle ? 'Basic' : null,
    };

    const startTime = Date.now();
    let attempts = 0;

    return new Promise((resolve) => {
      function runSlice() {
        if (isCancelled()) {
          resolve(null);
          return;
        }

        const sliceStart = Date.now();
        // Work in ~16ms chunks to keep Safari/iPhone UI completely responsive
        while (Date.now() - sliceStart < 16 && Date.now() - startTime < maxOrganicMs) {
          attempts++;
          const solved = generateRandomSolvedGrid();
          let minClues = 17;
          if (targetStrategyId === 'naked-single') minClues = 38 + ((Math.random() * 8) | 0);
          else if (targetStrategyId === 'hidden-single') minClues = 32 + ((Math.random() * 7) | 0);

          const vals = digRandomUniquePuzzle(solved, minClues, targetStrategyId === 'hidden-quad');
          const res = verifyAndTrace(vals, targetStrategyId, traceOpts);
          if (res) {
            res.method = 'organic';
            res.attempts = attempts;
            res.elapsedMs = Date.now() - startTime;
            resolve(res);
            return;
          }
        }

        if (onProgress) {
          onProgress({ attempts, elapsedMs: Date.now() - startTime });
        }

        if (Date.now() - startTime < maxOrganicMs) {
          setTimeout(runSlice, 0);
        } else {
          // Organic budget reached (e.g., rare pattern like Jellyfish / Hidden Quad / Swordfish):
          // Generate a randomized isomorphic + perturbed valid puzzle and live-verify it.
          const fallback = generateIsomorphicVariant(targetStrategyId, traceOpts);
          if (fallback) {
            fallback.attempts = attempts;
            fallback.elapsedMs = Date.now() - startTime;
          }
          resolve(fallback);
        }
      }

      setTimeout(runSlice, 0);
    });
  }

  /**
   * Synchronous helper for automated testing / CLI verification
   */
  function generatePracticePuzzleSync(targetStrategyId, maxOrganicAttempts) {
    const limit = maxOrganicAttempts != null ? maxOrganicAttempts : 25;
    const isEasySingle = targetStrategyId === 'naked-single' || targetStrategyId === 'hidden-single';
    const traceOpts = {
      requireSolved: targetStrategyId !== 'jellyfish',
      maxAllowedTier: isEasySingle ? 'Basic' : null,
    };

    for (let i = 0; i < limit; i++) {
      const solved = generateRandomSolvedGrid();
      let minClues = 17;
      if (targetStrategyId === 'naked-single') minClues = 38 + ((Math.random() * 8) | 0);
      else if (targetStrategyId === 'hidden-single') minClues = 32 + ((Math.random() * 7) | 0);
      const vals = digRandomUniquePuzzle(solved, minClues, targetStrategyId === 'hidden-quad');
      const res = verifyAndTrace(vals, targetStrategyId, traceOpts);
      if (res) {
        res.method = 'organic';
        res.attempts = i + 1;
        return res;
      }
    }

    const fb = generateIsomorphicVariant(targetStrategyId, traceOpts);
    if (fb) fb.attempts = limit;
    return fb;
  }

  global.SudokuGenerator = {
    generateRandomSolvedGrid,
    generatePracticePuzzle,
    generatePracticePuzzleSync,
  };
})(typeof window !== 'undefined' ? window : globalThis);
