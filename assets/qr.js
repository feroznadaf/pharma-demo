/**
 * ============================================================================
 * PURE VANILLA JS QR CODE GENERATOR (ISO/IEC 18004 Model 2, Byte Mode, ECC-M)
 * Dependency-free, zero-latency offline & online SVG / PNG QR generation.
 * Supports Versions 1-10 (up to 213 UTF-8 bytes, ideal for pharmacy URLs).
 * ============================================================================
 */
(function (global) {
  "use strict";

  // GF(256) lookup tables with primitive polynomial 0x11D
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) {
      GF_EXP[i] = GF_EXP[i - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const root = GF_EXP[i];
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], root);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEC(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const res = new Array(data.length + ecCount).fill(0);
    for (let i = 0; i < data.length; i++) res[i] = data[i];
    for (let i = 0; i < data.length; i++) {
      const factor = res[i];
      if (factor !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], factor);
        }
      }
    }
    return res.slice(data.length);
  }

  // Version table for ECC Level M: [version, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data, alignCenters]
  const VERSIONS_M = [
    null,
    [1, 10, 1, 16, 0, 0, []],
    [2, 16, 1, 28, 0, 0, [6, 18]],
    [3, 26, 1, 44, 0, 0, [6, 22]],
    [4, 18, 2, 32, 0, 0, [6, 26]],
    [5, 24, 2, 43, 0, 0, [6, 30]],
    [6, 16, 4, 27, 0, 0, [6, 34]],
    [7, 18, 4, 31, 0, 0, [6, 22, 38]],
    [8, 22, 2, 38, 2, 39, [6, 24, 42]],
    [9, 22, 3, 36, 2, 37, [6, 26, 46]],
    [10, 26, 4, 43, 1, 44, [6, 28, 50]]
  ];

  function toUtf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") {
      return Array.from(new TextEncoder().encode(str));
    }
    const utf8 = unescape(encodeURIComponent(str));
    const arr = [];
    for (let i = 0; i < utf8.length; i++) arr.push(utf8.charCodeAt(i));
    return arr;
  }

  function selectVersion(byteLen) {
    for (let v = 1; v <= 10; v++) {
      const spec = VERSIONS_M[v];
      const totalDataBytes = spec[2] * spec[3] + spec[4] * spec[5];
      const countBits = v <= 9 ? 8 : 16;
      const neededBits = 4 + countBits + byteLen * 8;
      if (neededBits <= totalDataBytes * 8) return v;
    }
    throw new Error("URL is too long for QR Version 10 (max ~213 bytes).");
  }

  function buildCodewords(bytes, version) {
    const spec = VERSIONS_M[version];
    const ecPerBlock = spec[1];
    const g1Blocks = spec[2], g1Data = spec[3];
    const g2Blocks = spec[4], g2Data = spec[5];
    const totalDataBytes = g1Blocks * g1Data + g2Blocks * g2Data;

    const bits = [];
    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i--) {
        bits.push((val >>> i) & 1);
      }
    }

    // Mode indicator: Byte = 0100
    pushBits(0b0100, 4);
    // Character count
    pushBits(bytes.length, version <= 9 ? 8 : 16);
    // Payload bytes
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
    // Terminator (up to 4 zero bits)
    const maxBits = totalDataBytes * 8;
    const termLen = Math.min(4, maxBits - bits.length);
    pushBits(0, termLen);
    // Pad to byte boundary
    while (bits.length % 8 !== 0) bits.push(0);

    const dataBytes = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      dataBytes.push(b);
    }

    const padCycle = [0xec, 0x11];
    let padIdx = 0;
    while (dataBytes.length < totalDataBytes) {
      dataBytes.push(padCycle[padIdx % 2]);
      padIdx++;
    }

    // Split into blocks & compute EC
    const blocksData = [];
    const blocksEC = [];
    let offset = 0;
    for (let b = 0; b < g1Blocks; b++) {
      const slice = dataBytes.slice(offset, offset + g1Data);
      offset += g1Data;
      blocksData.push(slice);
      blocksEC.push(rsComputeEC(slice, ecPerBlock));
    }
    for (let b = 0; b < g2Blocks; b++) {
      const slice = dataBytes.slice(offset, offset + g2Data);
      offset += g2Data;
      blocksData.push(slice);
      blocksEC.push(rsComputeEC(slice, ecPerBlock));
    }

    // Interleave data codewords, then EC codewords
    const result = [];
    const maxDataLen = Math.max(g1Data, g2Data);
    for (let i = 0; i < maxDataLen; i++) {
      for (let b = 0; b < blocksData.length; b++) {
        if (i < blocksData[b].length) result.push(blocksData[b][i]);
      }
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (let b = 0; b < blocksEC.length; b++) {
        result.push(blocksEC[b][i]);
      }
    }
    return result;
  }

  function formatInfoBits(mask) {
    // ECC Level M = 0b00
    const data = mask & 0x7;
    let rem = data << 10;
    const poly = 0x537;
    for (let i = 4; i >= 0; i--) {
      if (rem & (1 << (i + 10))) rem ^= poly << i;
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function versionInfoBits(version) {
    let rem = version << 12;
    const poly = 0x1f25;
    for (let i = 5; i >= 0; i--) {
      if (rem & (1 << (i + 12))) rem ^= poly << i;
    }
    return (version << 12) | rem;
  }

  function createMatrix(size) {
    const mod = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
    return { size, mod, isFunc };
  }

  function setFunctionModule(ctx, r, c, dark) {
    ctx.mod[r][c] = dark ? 1 : 0;
    ctx.isFunc[r][c] = 1;
  }

  function drawFinder(ctx, top, left) {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= ctx.size || c < 0 || c >= ctx.size) continue;
        const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
        const dark = dist !== 2 && dist <= 3;
        setFunctionModule(ctx, r, c, dark);
      }
    }
  }

  function drawAlignment(ctx, cr, cc) {
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const dist = Math.max(Math.abs(dr), Math.abs(dc));
        setFunctionModule(ctx, cr + dr, cc + dc, dist !== 1);
      }
    }
  }

  function drawFunctionPatterns(ctx, version) {
    const s = ctx.size;
    drawFinder(ctx, 0, 0);
    drawFinder(ctx, 0, s - 7);
    drawFinder(ctx, s - 7, 0);

    // Timing patterns
    for (let i = 8; i < s - 8; i++) {
      const dark = i % 2 === 0;
      setFunctionModule(ctx, 6, i, dark);
      setFunctionModule(ctx, i, 6, dark);
    }

    // Dark module
    setFunctionModule(ctx, s - 8, 8, true);

    // Alignment patterns
    const centers = VERSIONS_M[version][6];
    for (let i = 0; i < centers.length; i++) {
      for (let j = 0; j < centers.length; j++) {
        const r = centers[i], c = centers[j];
        if ((r < 9 && c < 9) || (r < 9 && c >= s - 8) || (r >= s - 8 && c < 9)) continue;
        drawAlignment(ctx, r, c);
      }
    }

    // Reserve format info modules
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        setFunctionModule(ctx, 8, i, false);
        setFunctionModule(ctx, i, 8, false);
      }
    }
    for (let i = s - 8; i < s; i++) {
      setFunctionModule(ctx, 8, i, false);
      setFunctionModule(ctx, i, 8, false);
    }

    // Version info for V7+
    if (version >= 7) {
      const bits = versionInfoBits(version);
      for (let i = 0; i < 18; i++) {
        const dark = ((bits >>> i) & 1) === 1;
        const a = Math.floor(i / 3);
        const b = s - 11 + (i % 3);
        setFunctionModule(ctx, a, b, dark);
        setFunctionModule(ctx, b, a, dark);
      }
    }
  }

  function placeCodewords(ctx, codewords) {
    const s = ctx.size;
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    let up = true;

    for (let right = s - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < s; vert++) {
        const r = up ? s - 1 - vert : vert;
        for (let lr = 0; lr < 2; lr++) {
          const c = right - lr;
          if (ctx.isFunc[r][c] === 0) {
            let dark = false;
            if (bitIdx < totalBits) {
              dark = ((codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) === 1;
            }
            ctx.mod[r][c] = dark ? 1 : 0;
            bitIdx++;
          }
        }
      }
      up = !up;
    }
  }

  function applyMask(ctx, mask) {
    const s = ctx.size;
    for (let r = 0; r < s; r++) {
      for (let c = 0; c < s; c++) {
        if (ctx.isFunc[r][c]) continue;
        let invert = false;
        switch (mask) {
          case 0: invert = (r + c) % 2 === 0; break;
          case 1: invert = r % 2 === 0; break;
          case 2: invert = c % 3 === 0; break;
          case 3: invert = (r + c) % 3 === 0; break;
          case 4: invert = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; break;
          case 5: invert = ((r * c) % 2 + (r * c) % 3) === 0; break;
          case 6: invert = (((r * c) % 2) + ((r * c) % 3)) % 2 === 0; break;
          case 7: invert = (((r + c) % 2) + ((r * c) % 3)) % 2 === 0; break;
        }
        if (invert) ctx.mod[r][c] ^= 1;
      }
    }
  }

  function writeFormatInfo(ctx, mask) {
    const s = ctx.size;
    const bits = formatInfoBits(mask);
    for (let i = 0; i < 15; i++) {
      const dark = ((bits >>> i) & 1) === 1;
      // Vertical copy
      if (i < 6) ctx.mod[i][8] = dark ? 1 : 0;
      else if (i < 8) ctx.mod[i + 1][8] = dark ? 1 : 0;
      else ctx.mod[s - 15 + i][8] = dark ? 1 : 0;

      // Horizontal copy
      if (i < 8) ctx.mod[8][s - 1 - i] = dark ? 1 : 0;
      else if (i < 9) ctx.mod[8][15 - i] = dark ? 1 : 0;
      else ctx.mod[8][14 - i] = dark ? 1 : 0;
    }
  }

  function penaltyScore(ctx) {
    const s = ctx.size;
    const m = ctx.mod;
    let score = 0;

    // Rule 1: consecutive runs >= 5
    for (let r = 0; r < s; r++) {
      let runColor = m[r][0], runLen = 1;
      for (let c = 1; c < s; c++) {
        if (m[r][c] === runColor) runLen++;
        else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runColor = m[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }
    for (let c = 0; c < s; c++) {
      let runColor = m[0][c], runLen = 1;
      for (let r = 1; r < s; r++) {
        if (m[r][c] === runColor) runLen++;
        else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runColor = m[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }

    // Rule 2: 2x2 blocks
    for (let r = 0; r < s - 1; r++) {
      for (let c = 0; c < s - 1; c++) {
        const v = m[r][c];
        if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) {
          score += 3;
        }
      }
    }

    // Rule 3: finder-like 1:1:3:1:1 patterns
    function matchPat(arr) {
      let cnt = 0;
      for (let i = 0; i <= arr.length - 11; i++) {
        const p1 = arr[i] === 1 && arr[i+1] === 0 && arr[i+2] === 1 && arr[i+3] === 1 && arr[i+4] === 1 && arr[i+5] === 0 && arr[i+6] === 1 && arr[i+7] === 0 && arr[i+8] === 0 && arr[i+9] === 0 && arr[i+10] === 0;
        const p2 = arr[i] === 0 && arr[i+1] === 0 && arr[i+2] === 0 && arr[i+3] === 0 && arr[i+4] === 1 && arr[i+5] === 0 && arr[i+6] === 1 && arr[i+7] === 1 && arr[i+8] === 1 && arr[i+9] === 0 && arr[i+10] === 1;
        if (p1 || p2) cnt += 40;
      }
      return cnt;
    }
    for (let r = 0; r < s; r++) score += matchPat(m[r]);
    for (let c = 0; c < s; c++) {
      const col = new Array(s);
      for (let r = 0; r < s; r++) col[r] = m[r][c];
      score += matchPat(col);
    }

    // Rule 4: dark ratio
    let dark = 0;
    for (let r = 0; r < s; r++) {
      for (let c = 0; c < s; c++) dark += m[r][c];
    }
    const pct = (dark * 100) / (s * s);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  function generateMatrix(text) {
    const bytes = toUtf8Bytes(text);
    const version = selectVersion(bytes.length);
    const size = version * 4 + 17;
    const codewords = buildCodewords(bytes, version);

    let bestCtx = null;
    let bestScore = Infinity;

    for (let mask = 0; mask < 8; mask++) {
      const ctx = createMatrix(size);
      drawFunctionPatterns(ctx, version);
      placeCodewords(ctx, codewords);
      applyMask(ctx, mask);
      writeFormatInfo(ctx, mask);
      const s = penaltyScore(ctx);
      if (s < bestScore) {
        bestScore = s;
        bestCtx = ctx;
      }
    }
    return bestCtx.mod;
  }

  function toSvgString(text, quietZone) {
    const qz = typeof quietZone === "number" ? quietZone : 4;
    const matrix = generateMatrix(text);
    const size = matrix.length;
    const fullSize = size + qz * 2;
    let paths = "";
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (matrix[r][c] === 1) {
          paths += "M" + (c + qz) + "," + (r + qz) + "h1v1h-1z";
        }
      }
    }
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + fullSize + " " + fullSize + '" shape-rendering="crispEdges" role="img" aria-label="QR Code for ' +
      String(text).replace(/"/g, "&quot;") + '">' +
      '<rect width="' + fullSize + '" height="' + fullSize + '" fill="#ffffff"/>' +
      '<path d="' + paths + '" fill="#0f172a"/>' +
      "</svg>"
    );
  }

  global.PharmacyQR = {
    generateMatrix: generateMatrix,
    toSvgString: toSvgString
  };
})(window);
