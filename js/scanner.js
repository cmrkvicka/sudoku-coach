/**
 * Sudoku Coach — Pure Client-Side Screenshot Scanner
 * Detects the 9x9 Sudoku grid (dark mode & light mode) and recognizes digits 1-9
 * using normalized multi-font template correlation + topological hole features.
 * Designed to filter out pencil marks and handle highlighted cells cleanly.
 */
(function (global) {
  'use strict';

  const TMPL_W = 24;
  const TMPL_H = 32;
  const PAD = 2;

  // Compact 12x16 reference templates calibrated to "Sudoku a Day" geometric sans font
  // (supplemented at runtime by browser system-font canvas templates for broad app support)
  const BUILTIN_SAD_TEMPLATES = {
    1: { aspect: 0.46, hex: '000000000000000004ceb00000018effc000000bfecfc000000ea38fc0000006008fc0000000008fc0000000008fc0000000008fc0000000008fc0000000008fc0000000008fc0000000008fc0000000008fc0000000006ca000000000000000' },
    2: { aspect: 0.70, hex: '0000000000000016abca4100019efeeff70007ff721aff100af91001ef8005750001df8000000005ee500000003bfa10000002bfb30000003bfb20000003afb30000003beb30000003bfb311110009ffffffffb008cccccccca0000000000000' },
    3: { aspect: 0.75, hex: '00000000000000018aa72000004effffe60003ef833afd2005ea0002df4001320002df3000001228fa100000adee610000009ccee81000000014df6002210000bfb00ad80000bfb006fe6337ff40019ffeeff91000059bba3000000000000000' },
    4: { aspect: 0.81, hex: '000000000000000000000000000004fff10000001ceff10000006f9df1000002fd0df100000af40df100005fb00df10002ed000df10009f6000df2100effffffffe00bcccccffcb00000000ef1000000000de100000000000000000000000000' },
    5: { aspect: 0.73, hex: '00000000000002aaaaaaaa2003ffeeeeed2005fd4444430006fb0000000007f90242000008f8aeeda40009fedaaefc300aeb1004df70022000009fc0022100007fc00bd70001afa008fe6239fe40029efdefe8100018bcca6000000000000000' },
    6: { aspect: 0.75, hex: '000000000000000169972000002bffffd60001bfb659fe3005fd2000ac600af9001000000df56ced92000df9fcbffd200efe4002ef700dfb00008fc00bfa00007fc005fd1000bf9001cfc54afe30002cffffe500000159962000000000000000' },
    7: { aspect: 0.70, hex: '0000000000000addddddddb00bffffffffc000000000ef8000000006fd100000001cf8000000005fe300000000df9000000006fe000000002df7000000006fd200000000df9000000008ff100000002ef8000000005b91000000000000000000' },
    8: { aspect: 0.73, hex: '000000000000000389972000009efeefe70004fe8228fe3007fc0001cf5005fc0001df4002cf822afb10001bffffa00002bfeccefb100afc1002df800ff600009fe00ff90000afe00afe6227ff6001affffff91000038bb72000000000000000' },
    9: { aspect: 0.74, hex: '000000000000000147610000006dffff810004efb57efa000bfa0003ee300df40000bf700df50000cfb00afc1005ffc003efeacfbfc0003cddc58fa000001100bf6008b80003ee3006ee936dfa00018dffffa100000479841000000000000000' },
  };

  let cachedTemplates = null;

  function decodeHexTemplate(entry) {
    const sw = 12, sh = 16;
    const src = new Float32Array(sw * sh);
    for (let i = 0; i < sw * sh; i++) {
      src[i] = parseInt(entry.hex[i], 16) / 15;
    }
    // Bilinear upsample 12x16 -> 24x32
    const out = new Float32Array(TMPL_W * TMPL_H);
    for (let y = 0; y < TMPL_H; y++) {
      const sy = ((y + 0.5) * sh) / TMPL_H - 0.5;
      const y0 = Math.max(0, Math.min(sh - 1, Math.floor(sy)));
      const y1 = Math.min(sh - 1, y0 + 1);
      const fy = Math.max(0, Math.min(1, sy - y0));
      for (let x = 0; x < TMPL_W; x++) {
        const sx = ((x + 0.5) * sw) / TMPL_W - 0.5;
        const x0 = Math.max(0, Math.min(sw - 1, Math.floor(sx)));
        const x1 = Math.min(sw - 1, x0 + 1);
        const fx = Math.max(0, Math.min(1, sx - x0));
        out[y * TMPL_W + x] =
          (src[y0 * sw + x0] * (1 - fx) + src[y0 * sw + x1] * fx) * (1 - fy) +
          (src[y1 * sw + x0] * (1 - fx) + src[y1 * sw + x1] * fx) * fy;
      }
    }
    let sum = 0;
    for (let i = 0; i < out.length; i++) sum += out[i];
    const mean = sum / out.length;
    let varSum = 0;
    for (let i = 0; i < out.length; i++) {
      const diff = out[i] - mean;
      varSum += diff * diff;
    }
    const std = Math.sqrt(varSum) || 1;
    const holes = analyzeHoles(out, TMPL_W, TMPL_H, 0.36);
    return { data: out, mean, std, aspect: entry.aspect, holes };
  }

  /**
   * Build normalized 24x32 grayscale templates for digits 1..9 across clean sans-serif fonts.
   */
  function getTemplates() {
    if (cachedTemplates) return cachedTemplates;

    const templates = [];
    for (let d = 1; d <= 9; d++) {
      templates[d] = [decodeHexTemplate(BUILTIN_SAD_TEMPLATES[d])];
    }

    if (typeof document !== 'undefined') {
      const fonts = [
        "400 56px -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', Arial, sans-serif",
        "500 56px -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Helvetica Neue', Arial, sans-serif",
        "400 56px 'Helvetica Neue', Helvetica, Arial, sans-serif",
        "400 56px 'Avenir Next', 'Segoe UI', Roboto, sans-serif",
      ];

      const off = document.createElement('canvas');
      off.width = 96;
      off.height = 96;
      const ctx = off.getContext('2d', { willReadFrequently: true });

      for (let d = 1; d <= 9; d++) {
        for (const font of fonts) {
          ctx.clearRect(0, 0, 96, 96);
          ctx.fillStyle = '#000';
          ctx.fillRect(0, 0, 96, 96);
          ctx.fillStyle = '#fff';
          ctx.font = font;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(d), 48, 50);

          const img = ctx.getImageData(0, 0, 96, 96).data;
          const gray = new Float32Array(96 * 96);
          for (let i = 0; i < 96 * 96; i++) gray[i] = img[i * 4] / 255;

          const norm = extractAndNormalizeGlyph(gray, 96, 96, 0.15);
          if (norm) templates[d].push(norm);
        }
      }
    }

    cachedTemplates = templates;
    return templates;
  }

  /**
   * Crop a grayscale foreground map [0..1] to its tight bounding box and resample into TMPL_W x TMPL_H.
   */
  function extractAndNormalizeGlyph(fg, w, h, thresh) {
    let minX = w, maxX = -1, minY = h, maxY = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (fg[y * w + x] >= thresh) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) return null;

    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const aspect = bw / bh;

    const out = new Float32Array(TMPL_W * TMPL_H);
    const innerW = TMPL_W - PAD * 2;
    const innerH = TMPL_H - PAD * 2;

    // Fit tightly while preserving aspect ratio (with slight clamp for very skinny '1')
    const scale = Math.min(innerW / bw, innerH / bh);
    const dstW = bw * scale;
    const dstH = bh * scale;
    const offX = (TMPL_W - dstW) * 0.5;
    const offY = (TMPL_H - dstH) * 0.5;

    for (let dy = 0; dy < TMPL_H; dy++) {
      const sy = (dy - offY + 0.5) / scale + minY - 0.5;
      if (sy < minY - 0.5 || sy > maxY + 0.5) continue;
      const y0 = Math.max(0, Math.min(h - 1, Math.floor(sy)));
      const y1 = Math.max(0, Math.min(h - 1, y0 + 1));
      const fy = Math.max(0, Math.min(1, sy - y0));

      for (let dx = 0; dx < TMPL_W; dx++) {
        const sx = (dx - offX + 0.5) / scale + minX - 0.5;
        if (sx < minX - 0.5 || sx > maxX + 0.5) continue;
        const x0 = Math.max(0, Math.min(w - 1, Math.floor(sx)));
        const x1 = Math.max(0, Math.min(w - 1, x0 + 1));
        const fx = Math.max(0, Math.min(1, sx - x0));

        const v00 = fg[y0 * w + x0];
        const v10 = fg[y0 * w + x1];
        const v01 = fg[y1 * w + x0];
        const v11 = fg[y1 * w + x1];
        out[dy * TMPL_W + dx] =
          (v00 * (1 - fx) + v10 * fx) * (1 - fy) +
          (v01 * (1 - fx) + v11 * fx) * fy;
      }
    }

    // Compute mean & std for fast NCC
    let sum = 0;
    for (let i = 0; i < out.length; i++) sum += out[i];
    const mean = sum / out.length;
    let varSum = 0;
    for (let i = 0; i < out.length; i++) {
      const diff = out[i] - mean;
      varSum += diff * diff;
    }
    const std = Math.sqrt(varSum) || 1;

    // Topological hole analysis on normalized bitmap
    const holes = analyzeHoles(out, TMPL_W, TMPL_H, 0.36);

    return { data: out, mean, std, aspect, holes };
  }

  /**
   * Count enclosed background holes (and their vertical centroids in [0..1])
   * via flood-fill from image border.
   */
  function analyzeHoles(data, w, h, thresh) {
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let qh = 0, qt = 0;

    // Seed border pixels that are background
    for (let x = 0; x < w; x++) {
      if (data[x] < thresh) { visited[x] = 1; queue[qt++] = x; }
      const bi = (h - 1) * w + x;
      if (data[bi] < thresh && !visited[bi]) { visited[bi] = 1; queue[qt++] = bi; }
    }
    for (let y = 0; y < h; y++) {
      const li = y * w;
      if (data[li] < thresh && !visited[li]) { visited[li] = 1; queue[qt++] = li; }
      const ri = y * w + (w - 1);
      if (data[ri] < thresh && !visited[ri]) { visited[ri] = 1; queue[qt++] = ri; }
    }

    // Flood fill exterior background (4-connected)
    while (qh < qt) {
      const idx = queue[qh++];
      const x = idx % w;
      const y = (idx - x) / w;
      if (x > 0) { const n = idx - 1; if (!visited[n] && data[n] < thresh) { visited[n] = 1; queue[qt++] = n; } }
      if (x + 1 < w) { const n = idx + 1; if (!visited[n] && data[n] < thresh) { visited[n] = 1; queue[qt++] = n; } }
      if (y > 0) { const n = idx - w; if (!visited[n] && data[n] < thresh) { visited[n] = 1; queue[qt++] = n; } }
      if (y + 1 < h) { const n = idx + w; if (!visited[n] && data[n] < thresh) { visited[n] = 1; queue[qt++] = n; } }
    }

    // Remaining unvisited background pixels form interior holes
    const holes = [];
    for (let i = 0; i < w * h; i++) {
      if (visited[i] || data[i] >= thresh) continue;
      let area = 0, sumY = 0;
      qh = 0; qt = 0;
      visited[i] = 1;
      queue[qt++] = i;
      while (qh < qt) {
        const idx = queue[qh++];
        const x = idx % w;
        const y = (idx - x) / w;
        area++;
        sumY += y;
        if (x > 0) { const n = idx - 1; if (!visited[n] && data[n] < thresh) { visited[n] = 1; queue[qt++] = n; } }
        if (x + 1 < w) { const n = idx + 1; if (!visited[n] && data[n] < thresh) { visited[n] = 1; queue[qt++] = n; } }
        if (y > 0) { const n = idx - w; if (!visited[n] && data[n] < thresh) { visited[n] = 1; queue[qt++] = n; } }
        if (y + 1 < h) { const n = idx + w; if (!visited[n] && data[n] < thresh) { visited[n] = 1; queue[qt++] = n; } }
      }
      if (area >= 4) {
        holes.push({ area, cy: (sumY / area) / h });
      }
    }
    return holes;
  }

  /**
   * Normalized Cross-Correlation with ±1px shift tolerance
   */
  function bestShiftedNCC(a, b) {
    let best = -1;
    const ad = a.data, bd = b.data;
    const am = a.mean, bm = b.mean;
    const denom = a.std * b.std;

    for (let sy = -1; sy <= 1; sy++) {
      for (let sx = -1; sx <= 1; sx++) {
        let dot = 0;
        for (let y = 0; y < TMPL_H; y++) {
          const ay = y + sy;
          const rowOff = y * TMPL_W;
          for (let x = 0; x < TMPL_W; x++) {
            const ax = x + sx;
            const av = (ax >= 0 && ax < TMPL_W && ay >= 0 && ay < TMPL_H) ? ad[ay * TMPL_W + ax] : 0;
            dot += (av - am) * (bd[rowOff + x] - bm);
          }
        }
        const ncc = dot / denom;
        if (ncc > best) best = ncc;
      }
    }
    return best;
  }

  /**
   * Score a normalized glyph against digits 1..9 combining NCC + aspect ratio + topology
   */
  function classifyGlyph(glyph) {
    const templates = getTemplates();
    let bestDigit = 0;
    let bestScore = -Infinity;
    let secondScore = -Infinity;

    const holeCount = glyph.holes.length;
    const holeCy = holeCount === 1 ? glyph.holes[0].cy : -1;

    for (let d = 1; d <= 9; d++) {
      let maxNcc = -1;
      let aspectDiffBest = 1;
      for (const tmpl of templates[d]) {
        const ncc = bestShiftedNCC(glyph, tmpl);
        if (ncc > maxNcc) {
          maxNcc = ncc;
          aspectDiffBest = Math.abs(glyph.aspect - tmpl.aspect);
        }
      }

      let score = maxNcc - aspectDiffBest * 0.14;

      // Topological hole priors (gentle tie-breakers that fix 6/8/9 and 5/6 confusion)
      if (holeCount === 2) {
        if (d === 8) score += 0.14;
        else score -= 0.08;
      } else if (holeCount === 1) {
        if (d === 6 && holeCy > 0.50) score += 0.10;
        else if (d === 9 && holeCy < 0.50) score += 0.10;
        else if (d === 4 && holeCy > 0.30 && holeCy < 0.65) score += 0.06;
        else if (d === 8) score -= 0.03;
        else if (d === 1 || d === 2 || d === 3 || d === 5 || d === 7) score -= 0.07;
      } else if (holeCount === 0) {
        if (d === 8) score -= 0.12;
        if (d === 6 || d === 9) score -= 0.06;
      }

      if (score > bestScore) {
        secondScore = bestScore;
        bestScore = score;
        bestDigit = d;
      } else if (score > secondScore) {
        secondScore = score;
      }
    }

    const margin = Math.max(0, bestScore - secondScore);
    const confidence = Math.max(0, Math.min(1, bestScore * 0.7 + margin * 1.4));
    return { digit: bestDigit, score: bestScore, confidence };
  }

  /**
   * Detect the 9x9 Sudoku grid rectangle in an image canvas.
   * Works for dark-mode (white border on dark bg, like Sudoku a Day) and light-mode (dark border on white bg).
   */
  function detectGridRect(gray, w, h) {
    // Compute horizontal & vertical edge strengths
    const hEdge = new Float32Array(w * h); // strong on horizontal borders
    const vEdge = new Float32Array(w * h); // strong on vertical borders

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        hEdge[idx] = Math.abs(gray[(y + 1) * w + x] - gray[(y - 1) * w + x]);
        vEdge[idx] = Math.abs(gray[y * w + (x + 1)] - gray[y * w + (x - 1)]);
      }
    }

    // Find rows with long horizontal edge runs
    const minGridW = Math.floor(w * 0.55);
    const rowCandidates = [];

    for (let y = 2; y < h - 2; y++) {
      // Find longest contiguous run where hEdge >= 28 (allowing tiny 3px gaps for antialiasing)
      let bestStart = -1, bestEnd = -1, bestLen = 0;
      let runStart = -1, gap = 0;
      let edgeSum = 0;

      for (let x = 1; x < w - 1; x++) {
        const e = hEdge[y * w + x];
        if (e >= 24) {
          if (runStart === -1) runStart = x;
          gap = 0;
          edgeSum += e;
        } else if (runStart !== -1) {
          gap++;
          if (gap > 5) {
            const end = x - gap;
            const len = end - runStart + 1;
            if (len > bestLen) {
              bestLen = len;
              bestStart = runStart;
              bestEnd = end;
            }
            runStart = -1;
            gap = 0;
          }
        }
      }
      if (runStart !== -1) {
        const end = w - 2 - gap;
        const len = end - runStart + 1;
        if (len > bestLen) {
          bestLen = len;
          bestStart = runStart;
          bestEnd = end;
        }
      }

      if (bestLen >= minGridW) {
        rowCandidates.push({ y, x1: bestStart, x2: bestEnd, len: bestLen, strength: edgeSum / bestLen });
      }
    }

    // Pair top & bottom horizontal lines that form a square with matching vertical borders
    let bestRect = null;
    let bestRectScore = -1;

    // Sample deduplicated row bands (keep strongest per 4px cluster)
    const prunedRows = [];
    for (const rc of rowCandidates) {
      const last = prunedRows[prunedRows.length - 1];
      if (last && rc.y - last.y <= 3) {
        if (rc.len * rc.strength > last.len * last.strength) {
          prunedRows[prunedRows.length - 1] = rc;
        }
      } else {
        prunedRows.push(rc);
      }
    }

    for (let i = 0; i < prunedRows.length; i++) {
      const top = prunedRows[i];
      for (let j = i + 1; j < prunedRows.length; j++) {
        const bot = prunedRows[j];
        const gh = bot.y - top.y;
        if (gh < minGridW * 0.9) continue;

        // Horizontal alignment check
        const x1 = Math.min(top.x1, bot.x1);
        const x2 = Math.max(top.x2, bot.x2);
        const gw = x2 - x1;
        const aspect = gw / gh;
        if (aspect < 0.92 || aspect > 1.08) continue;

        // Measure vertical border support along x1 and x2 (searching +/- 10px for rounded corners)
        const leftX = refineVerticalBorder(vEdge, w, h, x1, top.y, bot.y);
        const rightX = refineVerticalBorder(vEdge, w, h, x2, top.y, bot.y);
        if (!leftX || !rightX) continue;

        const finalW = rightX.x - leftX.x;
        const finalAspect = finalW / gh;
        if (finalAspect < 0.94 || finalAspect > 1.06) continue;

        // Check internal 3x3 subgrid lines at 1/3 and 2/3 for huge confidence boost
        const internalScore = checkInternalGridLines(hEdge, vEdge, w, leftX.x, top.y, finalW, gh);
        const aspectPenalty = Math.abs(1 - finalAspect) * 200;
        const score =
          (top.strength + bot.strength) * 0.5 +
          (leftX.coverage + rightX.coverage) * 80 +
          internalScore * 60 +
          (finalW / w) * 40 -
          aspectPenalty;

        if (score > bestRectScore) {
          bestRectScore = score;
          bestRect = {
            x: leftX.x,
            y: top.y,
            w: finalW,
            h: gh,
          };
        }
      }
    }

    // Fallback: if the image itself is already roughly square, treat full image as grid
    if (!bestRect && w / h >= 0.92 && w / h <= 1.08) {
      bestRect = { x: 2, y: 2, w: w - 4, h: h - 4 };
    }

    // Second fallback: center square
    if (!bestRect) {
      const size = Math.round(Math.min(w, h) * 0.88);
      bestRect = {
        x: Math.round((w - size) / 2),
        y: Math.round((h - size) / 2),
        w: size,
        h: size,
      };
    }

    return snapGridRectInward(bestRect, gray, w, h);
  }

  /**
   * Snap each of the 4 detected outer edges inward past the outer border stroke
   * so all 9x9 cells and 3x3 sub-cells align to exact interior coordinates.
   */
  function snapGridRectInward(rect, gray, w, h) {
    let x1 = rect.x;
    let y1 = rect.y;
    let x2 = rect.x + rect.w;
    let y2 = rect.y + rect.h;

    // Median interior background brightness from a coarse grid of interior samples
    const samples = [];
    const stepX = Math.max(8, Math.round(rect.w / 14));
    const stepY = Math.max(8, Math.round(rect.h / 14));
    for (let sy = y1 + 14; sy < y2 - 14; sy += stepY) {
      for (let sx = x1 + 14; sx < x2 - 14; sx += stepX) {
        if (sx >= 0 && sx < w && sy >= 0 && sy < h) samples.push(gray[sy * w + sx]);
      }
    }
    if (!samples.length) return rect;
    samples.sort((a, b) => a - b);
    const innerBg = samples[Math.floor(samples.length / 2)];

    const isBorderH = (y) => {
      if (y < 0 || y >= h) return false;
      let hits = 0, total = 0;
      const pad = Math.max(16, Math.round(rect.w * 0.06));
      for (let x = x1 + pad; x < x2 - pad; x += 4) {
        total++;
        if (Math.abs(gray[y * w + x] - innerBg) > 35) hits++;
      }
      return total > 0 && hits / total > 0.6;
    };

    const isBorderV = (x) => {
      if (x < 0 || x >= w) return false;
      let hits = 0, total = 0;
      const pad = Math.max(16, Math.round(rect.h * 0.06));
      for (let y = y1 + pad; y < y2 - pad; y += 4) {
        total++;
        if (Math.abs(gray[y * w + x] - innerBg) > 35) hits++;
      }
      return total > 0 && hits / total > 0.6;
    };

    for (let dx = -3; dx <= 5; dx++) {
      if (isBorderV(x1 + dx)) {
        while (dx <= 10 && isBorderV(x1 + dx)) dx++;
        x1 = x1 + dx;
        break;
      }
    }
    for (let dx = 3; dx >= -5; dx--) {
      if (isBorderV(x2 + dx)) {
        while (dx >= -10 && isBorderV(x2 + dx)) dx--;
        x2 = x2 + dx;
        break;
      }
    }
    for (let dy = -3; dy <= 5; dy++) {
      if (isBorderH(y1 + dy)) {
        while (dy <= 10 && isBorderH(y1 + dy)) dy++;
        y1 = y1 + dy;
        break;
      }
    }
    for (let dy = 3; dy >= -5; dy--) {
      if (isBorderH(y2 + dy)) {
        while (dy >= -10 && isBorderH(y2 + dy)) dy--;
        y2 = y2 + dy;
        break;
      }
    }

    const nw = x2 - x1 + 1;
    const nh = y2 - y1 + 1;
    if (nw > rect.w * 0.85 && nh > rect.h * 0.85) {
      return { x: x1, y: y1, w: nw, h: nh };
    }
    return rect;
  }

  function refineVerticalBorder(vEdge, w, h, approxX, yTop, yBot) {
    const gh = yBot - yTop;
    const padY = Math.max(6, Math.round(gh * 0.08)); // skip rounded corners
    const yStart = yTop + padY;
    const yEnd = yBot - padY;
    const span = Math.max(1, yEnd - yStart);

    let bestX = approxX;
    let bestScore = 0;
    let bestCov = 0;

    const minX = Math.max(1, approxX - 18);
    const maxX = Math.min(w - 2, approxX + 18);
    for (let x = minX; x <= maxX; x++) {
      let hits = 0;
      let sumE = 0;
      for (let y = yStart; y <= yEnd; y++) {
        const e = vEdge[y * w + x];
        if (e >= 22) {
          hits++;
          sumE += e;
        }
      }
      const cov = hits / span;
      const sc = cov * (sumE / Math.max(1, hits));
      if (cov >= 0.55 && sc > bestScore) {
        bestScore = sc;
        bestCov = cov;
        bestX = x;
      }
    }
    if (bestCov < 0.55) return null;
    return { x: bestX, coverage: bestCov };
  }

  function checkInternalGridLines(hEdge, vEdge, w, gx, gy, gw, gh) {
    let score = 0;
    for (const frac of [1 / 3, 2 / 3]) {
      // Horizontal line at gy + gh * frac
      const ly = Math.round(gy + gh * frac);
      let hHits = 0;
      for (let x = gx + 6; x < gx + gw - 6; x++) {
        const e = Math.max(hEdge[ly * w + x], hEdge[(ly - 1) * w + x], hEdge[(ly + 1) * w + x]);
        if (e >= 8) hHits++;
      }
      score += hHits / Math.max(1, gw - 12);

      // Vertical line at gx + gw * frac
      const lx = Math.round(gx + gw * frac);
      let vHits = 0;
      for (let y = gy + 6; y < gy + gh - 6; y++) {
        const e = Math.max(vEdge[y * w + lx], vEdge[y * w + lx - 1], vEdge[y * w + lx + 1]);
        if (e >= 8) vHits++;
      }
      score += vHits / Math.max(1, gh - 12);
    }
    return score / 4; // 0..1
  }

  /**
   * Extract cell contents: returns { digit, confidence, isPencilMark, peakContrast }
   */
  function analyzeCell(gray, imgW, cellX, cellY, cellW, cellH) {
    // Trim 10% border margin inside the cell so internal grid lines are completely excluded
    const mx = Math.max(2, Math.round(cellW * 0.10));
    const my = Math.max(2, Math.round(cellH * 0.10));
    const x0 = Math.round(cellX + mx);
    const y0 = Math.round(cellY + my);
    const cw = Math.max(8, Math.round(cellW - mx * 2));
    const ch = Math.max(8, Math.round(cellH - my * 2));

    // Estimate local cell background luminance from the 1px outer ring of the trimmed cell
    // (handles dark mode, light mode, AND highlighted selected cells!)
    const ringVals = [];
    for (let x = 0; x < cw; x++) {
      ringVals.push(gray[y0 * imgW + (x0 + x)]);
      ringVals.push(gray[(y0 + ch - 1) * imgW + (x0 + x)]);
    }
    for (let y = 1; y < ch - 1; y++) {
      ringVals.push(gray[(y0 + y) * imgW + x0]);
      ringVals.push(gray[(y0 + y) * imgW + (x0 + cw - 1)]);
    }
    ringVals.sort((a, b) => a - b);
    const bgL = ringVals[Math.floor(ringVals.length / 2)];

    // Compute foreground intensity relative to local background
    const fgRaw = new Float32Array(cw * ch);
    let maxFg = 0;
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const diff = Math.abs(gray[(y0 + y) * imgW + (x0 + x)] - bgL);
        fgRaw[y * cw + x] = diff;
        if (diff > maxFg) maxFg = diff;
      }
    }

    // Empty cell check
    if (maxFg < 28) {
      return { digit: 0, confidence: 1, isPencilMark: false, peakContrast: 0 };
    }

    // Normalize foreground to [0..1] and find connected components to separate placed digit vs pencil marks
    const fgNorm = new Float32Array(cw * ch);
    for (let i = 0; i < fgRaw.length; i++) fgNorm[i] = fgRaw[i] / maxFg;

    const binThresh = 0.34;
    const labels = new Int32Array(cw * ch);
    const comps = [];
    const queue = new Int32Array(cw * ch);
    let nextLabel = 1;

    for (let i = 0; i < cw * ch; i++) {
      if (labels[i] !== 0 || fgNorm[i] < binThresh) continue;
      const lbl = nextLabel++;
      let qh = 0, qt = 0;
      labels[i] = lbl;
      queue[qt++] = i;
      let minX = cw, maxX = 0, minY = ch, maxY = 0, area = 0;

      while (qh < qt) {
        const idx = queue[qh++];
        const x = idx % cw;
        const y = (idx - x) / cw;
        area++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;

        // 8-connectivity so thin strokes stay connected
        for (let dy = -1; dy <= 1; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= ch) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= cw) continue;
            const nIdx = ny * cw + nx;
            if (labels[nIdx] === 0 && fgNorm[nIdx] >= binThresh) {
              labels[nIdx] = lbl;
              queue[qt++] = nIdx;
            }
          }
        }
      }

      if (area >= 4) {
        comps.push({
          lbl,
          area,
          minX,
          maxX,
          minY,
          maxY,
          w: maxX - minX + 1,
          h: maxY - minY + 1,
          cx: (minX + maxX) / 2 / cw,
          cy: (minY + maxY) / 2 / ch,
        });
      }
    }

    if (!comps.length) {
      return { digit: 0, confidence: 1, isPencilMark: false, peakContrast: 0 };
    }

    // Find tallest centered component (a placed digit is typically 36%..86% of trimmed cell height)
    comps.sort((a, b) => b.h * b.w - a.h * a.w);
    const main = comps[0];
    const hRatio = main.h / ch;

    // Small marks (<33% of cell height) are pencil marks (notes), not placed digits!
    if (hRatio < 0.33) {
      return { digit: 0, confidence: 0.95, isPencilMark: true, peakContrast: 0 };
    }

    // Isolate the main digit component (plus any tiny nearby fragments within its expanded box)
    const cleanFg = new Float32Array(cw * ch);
    const padX = Math.max(2, Math.round(cw * 0.06));
    const padY = Math.max(2, Math.round(ch * 0.06));
    for (let y = Math.max(0, main.minY - padY); y <= Math.min(ch - 1, main.maxY + padY); y++) {
      for (let x = Math.max(0, main.minX - padX); x <= Math.min(cw - 1, main.maxX + padX); x++) {
        cleanFg[y * cw + x] = fgNorm[y * cw + x];
      }
    }

    const glyph = extractAndNormalizeGlyph(cleanFg, cw, ch, 0.25);
    if (!glyph) return { digit: 0, confidence: 0.5, isPencilMark: false, peakContrast: 0 };

    const res = classifyGlyph(glyph);
    return {
      digit: res.digit,
      confidence: res.confidence,
      score: res.score,
      isPencilMark: false,
      peakContrast: maxFg,
    };
  }

  /**
   * Read 3x3 positional pencil marks (1..9) inside an empty cell.
   * Uses RGB channel contrast when available so colored notes (e.g. red in Sudoku a Day) pop cleanly.
   */
  function extractCellPencilMarks(gray, rgb, imgW, cellX, cellY, cellW, cellH) {
    const pad = Math.max(2, Math.round(cellW * 0.04));
    const cx0 = cellX + pad;
    const cy0 = cellY + pad;
    const cw = Math.max(9, cellW - pad * 2);
    const ch = Math.max(9, cellH - pad * 2);

    // Estimate cell background color (handles dark mode, light mode, and highlighted cells)
    const bgR = [], bgG = [], bgB = [], bgL = [];
    for (let y = 0; y < ch; y += 2) {
      const py = Math.round(cy0 + y);
      for (let x = 0; x < cw; x += 2) {
        const px = Math.round(cx0 + x);
        const idx = py * imgW + px;
        bgL.push(gray[idx]);
        if (rgb) {
          bgR.push(rgb.r[idx]);
          bgG.push(rgb.g[idx]);
          bgB.push(rgb.b[idx]);
        }
      }
    }
    bgL.sort((a, b) => a - b);
    const medL = bgL[Math.floor(bgL.length * 0.4)] || 0;
    let medR = medL, medG = medL, medB = medL;
    if (rgb && bgR.length) {
      bgR.sort((a, b) => a - b);
      bgG.sort((a, b) => a - b);
      bgB.sort((a, b) => a - b);
      const mid = Math.floor(bgR.length * 0.4);
      medR = bgR[mid];
      medG = bgG[mid];
      medB = bgB[mid];
    }

    const minInkPx = Math.max(4, Math.round((cw / 3) * (ch / 3) * 0.025));
    let mask = 0;

    for (let d = 1; d <= 9; d++) {
      const sr = Math.floor((d - 1) / 3);
      const sc = (d - 1) % 3;
      const sx0 = Math.round(cx0 + (sc * cw) / 3);
      const sx1 = Math.round(cx0 + ((sc + 1) * cw) / 3);
      const sy0 = Math.round(cy0 + (sr * ch) / 3);
      const sy1 = Math.round(cy0 + ((sr + 1) * ch) / 3);

      let maxDiff = 0;
      let inkPixels = 0;
      for (let y = sy0; y < sy1; y++) {
        for (let x = sx0; x < sx1; x++) {
          const idx = y * imgW + x;
          const diff = rgb
            ? Math.max(
                Math.abs(rgb.r[idx] - medR),
                Math.abs(rgb.g[idx] - medG),
                Math.abs(rgb.b[idx] - medB)
              )
            : Math.abs(gray[idx] - medL);
          if (diff > maxDiff) maxDiff = diff;
          if (diff > 30) inkPixels++;
        }
      }
      if (maxDiff > 42 && inkPixels >= minInkPx) {
        mask |= 1 << d;
      }
    }
    return mask;
  }

  /**
   * Separate muted givens vs bright user-entered digits via largest-gap clustering on peak contrast.
   * If all digits have uniform contrast (fresh puzzle), all digits are marked as givens.
   */
  function classifyGivensVsUser(values, peakContrasts) {
    const givens = new Uint8Array(81);
    const items = [];
    for (let i = 0; i < 81; i++) {
      if (values[i] > 0) items.push({ idx: i, c: peakContrasts[i] });
    }
    if (items.length < 2) {
      for (const it of items) givens[it.idx] = 1;
      return { givens, userEntryCount: 0 };
    }

    items.sort((a, b) => a.c - b.c);
    let maxGap = 0;
    let splitIdx = -1;
    for (let i = 0; i < items.length - 1; i++) {
      const gap = items[i + 1].c - items[i].c;
      if (gap > maxGap) {
        maxGap = gap;
        splitIdx = i;
      }
    }

    // Require a clear bimodal contrast separation (>= 32 gray levels, e.g. ~108 vs ~178 in Sudoku a Day)
    if (maxGap >= 32 && splitIdx >= 0) {
      const threshold = (items[splitIdx].c + items[splitIdx + 1].c) / 2;
      let userEntryCount = 0;
      for (const it of items) {
        if (it.c <= threshold) givens[it.idx] = 1;
        else {
          givens[it.idx] = 0;
          userEntryCount++;
        }
      }
      return { givens, userEntryCount };
    }

    for (const it of items) givens[it.idx] = 1;
    return { givens, userEntryCount: 0 };
  }

  function scanGrayscale(gray, w, h, overrideRect, rgb) {
    const rect = overrideRect
      ? {
          x: Math.round(overrideRect.x * w),
          y: Math.round(overrideRect.y * h),
          w: Math.round(overrideRect.w * w),
          h: Math.round(overrideRect.h * h),
        }
      : detectGridRect(gray, w, h);

    const cellW = rect.w / 9;
    const cellH = rect.h / 9;

    const values = new Int8Array(81);
    const confidences = new Float32Array(81);
    const peakContrasts = new Float32Array(81);
    const scannedCandidates = new Int16Array(81);
    let digitCount = 0;
    let pencilCellCount = 0;
    const lowConfidenceCells = [];

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const idx = r * 9 + c;
        const cx = rect.x + c * cellW;
        const cy = rect.y + r * cellH;
        const res = analyzeCell(gray, w, cx, cy, cellW, cellH);
        values[idx] = res.digit;
        confidences[idx] = res.confidence;
        peakContrasts[idx] = res.peakContrast || 0;
        if (res.digit > 0) {
          digitCount++;
          if (res.confidence < 0.62) lowConfidenceCells.push(idx);
        } else {
          const pmMask = extractCellPencilMarks(gray, rgb, w, cx, cy, cellW, cellH);
          scannedCandidates[idx] = pmMask;
          if (pmMask !== 0 || res.isPencilMark) pencilCellCount++;
        }
      }
    }

    const { givens, userEntryCount } = classifyGivensVsUser(values, peakContrasts);

    return {
      values,
      givens,
      userEntryCount,
      scannedCandidates,
      confidences,
      digitCount,
      pencilCellCount,
      lowConfidenceCells,
      rectNorm: {
        x: rect.x / w,
        y: rect.y / h,
        w: rect.w / w,
        h: rect.h / h,
      },
      workWidth: w,
      workHeight: h,
    };
  }

  /**
   * Main entry point: scan an HTMLImageElement / HTMLCanvasElement / ImageBitmap.
   * Optional overrideRect: { x, y, w, h } in normalized [0..1] image coordinates.
   */
  function scanImage(img, overrideRect) {
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;

    // Scale working copy to ~750px wide for fast, clean processing
    const scale = srcW > 800 ? 750 / srcW : 1;
    const w = Math.round(srcW * scale);
    const h = Math.round(srcH * scale);

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);

    const rgba = ctx.getImageData(0, 0, w, h).data;
    const gray = new Float32Array(w * h);
    const rArr = new Uint8Array(w * h);
    const gArr = new Uint8Array(w * h);
    const bArr = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const r = rgba[i * 4];
      const g = rgba[i * 4 + 1];
      const b = rgba[i * 4 + 2];
      rArr[i] = r;
      gArr[i] = g;
      bArr[i] = b;
      gray[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    }

    return scanGrayscale(gray, w, h, overrideRect, { r: rArr, g: gArr, b: bArr });
  }

  global.SudokuScanner = {
    scanImage,
    scanGrayscale,
    detectGridRect,
  };
})(typeof window !== 'undefined' ? window : globalThis);
