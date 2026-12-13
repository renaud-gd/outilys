/* Outilys — générateur de QR code (mode octet, correction M, versions 1 à 15). */
(function (g) {
  'use strict';
  const O = g.O;
  const EC = [null, [10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27], [18, 4, 31], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44], [30, 1, 50, 4, 51], [22, 6, 36, 2, 37], [22, 8, 37, 1, 38], [24, 4, 40, 5, 41], [24, 5, 41, 5, 42]];
  const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70]];
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;

  function ecc(data, n) {
    let gen = [1];
    for (let i = 0; i < n; i++) {
      const nx = new Array(gen.length + 1).fill(0);
      gen.forEach((c, j) => { nx[j] ^= c; nx[j + 1] ^= mul(c, EXP[i]); });
      gen = nx;
    }
    const r = new Array(n).fill(0);
    data.forEach(d => { const f = d ^ r.shift(); r.push(0); for (let i = 0; i < n; i++) r[i] ^= mul(gen[i + 1], f); });
    return r;
  }

  O.qrMatrix = text => {
    const bytes = [...new TextEncoder().encode(text)];
    let ver = 1, cap;
    for (; ver <= 15; ver++) {
      const e = EC[ver]; cap = e[1] * e[2] + (e[3] || 0) * (e[4] || 0);
      if (bytes.length + (ver < 10 ? 2 : 3) <= cap) break;
    }
    if (ver > 15) return null;
    const bits = [];
    const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
    put(0, Math.min(4, cap * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let p = 0; data.length < cap; p++) data.push(p % 2 ? 17 : 236);

    const e = EC[ver], blocks = []; let off = 0;
    [[e[1], e[2]], [e[3] || 0, e[4] || 0]].forEach(([count, len]) => {
      for (let i = 0; i < count; i++) { const d = data.slice(off, off + len); off += len; blocks.push([d, ecc(d, e[0])]); }
    });
    const stream = [];
    for (let i = 0; i < Math.max(...blocks.map(b => b[0].length)); i++) blocks.forEach(b => i < b[0].length && stream.push(b[0][i]));
    for (let i = 0; i < e[0]; i++) blocks.forEach(b => stream.push(b[1][i]));

    const size = ver * 4 + 17;
    const M = Array.from({ length: size }, () => new Array(size).fill(null));
    const set = (r, c, v) => { if (r >= 0 && c >= 0 && r < size && c < size) M[r][c] = v ? 1 : 0; };
    [[0, 0], [0, size - 7], [size - 7, 0]].forEach(([r, c]) => {
      for (let i = -1; i <= 7; i++) for (let j = -1; j <= 7; j++)
        set(r + i, c + j, i >= 0 && i <= 6 && j >= 0 && j <= 6 && (i === 0 || i === 6 || j === 0 || j === 6 || (i > 1 && i < 5 && j > 1 && j < 5)));
    });
    ALIGN[ver].forEach(r => ALIGN[ver].forEach(c => {
      if (M[r][c] !== null) return;
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) set(r + i, c + j, Math.max(Math.abs(i), Math.abs(j)) !== 1);
    }));
    for (let i = 8; i < size - 8; i++) { if (M[6][i] === null) set(6, i, i % 2 === 0); if (M[i][6] === null) set(i, 6, i % 2 === 0); }
    set(size - 8, 8, 1);
    // Informations de format (M, masque 0) et de version.
    let fmt = 0; { const d = 0; let r = d << 10; for (let i = 14; i >= 10; i--) if ((r >> i) & 1) r ^= 0x537 << (i - 10); fmt = ((d << 10) | r) ^ 0x5412; }
    for (let i = 0; i < 15; i++) {
      const b = (fmt >> i) & 1;
      if (i < 6) set(i, 8, b); else if (i < 8) set(i + 1, 8, b); else set(size - 15 + i, 8, b);
      if (i < 8) set(8, size - 1 - i, b); else if (i < 9) set(8, 15 - i, b); else set(8, 14 - i, b);
    }
    if (ver >= 7) {
      let r = ver << 12;
      for (let i = 17; i >= 12; i--) if ((r >> i) & 1) r ^= 0x1f25 << (i - 12);
      const v = (ver << 12) | r;
      for (let i = 0; i < 18; i++) { const b = (v >> i) & 1; set(Math.floor(i / 3), size - 11 + i % 3, b); set(size - 11 + i % 3, Math.floor(i / 3), b); }
    }
    let n = 0, up = true;
    for (let c = size - 1; c > 0; c -= 2) {
      if (c === 6) c--;
      for (let k = 0; k < size; k++) {
        const r = up ? size - 1 - k : k;
        for (let j = 0; j < 2; j++) {
          const col = c - j;
          if (M[r][col] !== null) continue;
          let b = n < stream.length * 8 ? (stream[n >> 3] >> (7 - (n & 7))) & 1 : 0;
          n++;
          if ((r + col) % 2 === 0) b ^= 1;
          M[r][col] = b;
        }
      }
      up = !up;
    }
    return M;
  };

  O.qr = (text, color, cls) => {
    const M = O.qrMatrix(text);
    if (!M) return '';
    let d = '';
    M.forEach((row, r) => row.forEach((v, c) => { if (v) d += `M${c} ${r}h1v1h-1z`; }));
    const n = M.length;
    return `<svg class="${cls || 'qr'}" xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="${color || '#111'}"/></svg>`;
  };
})(window);
