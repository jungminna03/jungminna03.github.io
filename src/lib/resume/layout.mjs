// 입력칸이 없는 PDF — 그려진 선으로 칸을 찾고, 칸 안의 빈 곳에 글을 맞춘다. 좌표는 모두 왼쪽 위가 0

/** @typedef {{ x: number, y: number, w: number, h: number }} Rect */

/**
 * 칸이 아닌 가로줄(____) 위의 빈자리도 적는 곳이다
 * @param {(x: number, y: number) => boolean} ink @param {number} width @param {number} height @param {Rect[]} cells @param {number} [unit]
 * @returns {Rect[]}
 */
export function findLines(ink, width, height, cells, unit = 2) {
  const near = 3 * unit;
  const onCell = (x, y) => cells.some((c) => x > c.x - near && x < c.x + c.w + near && y > c.y - near && y < c.y + c.h + near);
  const lines = [];
  for (let y = 0; y < height; y += 1) {
    let start = -1;
    for (let x = 0; x <= width; x += 1) {
      if (x < width && ink(x, y)) {
        if (start < 0) start = x;
        continue;
      }
      if (start >= 0 && x - start >= 40 * unit && !onCell((start + x) / 2, y) && !lines.some((l) => Math.abs(l.y + l.h - y) < near && l.x < x && l.x + l.w > start)) lines.push({ x: start, y: Math.max(0, y - 17 * unit), w: x - start, h: 17 * unit });
      start = -1;
    }
  }
  return lines;
}

/**
 * 표의 선으로 둘러싸인 네모칸을 찾는다. 스캔한 PDF 에서도 되도록 그림(픽셀)만 본다.
 * @param {(x: number, y: number) => boolean} ink 그 자리가 어두운지 @param {number} width @param {number} height
 * @param {number} [unit] 1pt 가 몇 픽셀인지
 * @returns {Rect[]} 위에서 아래로, 같은 줄이면 왼쪽부터
 */
export function findCells(ink, width, height, unit = 2) {
  const wall = new Uint8Array(width * height);
  // 글자 획보다 긴 것만 선이다
  const scan = (outer, inner, at, minRun) => {
    for (let a = 0; a < outer; a += 1) {
      let start = -1;
      for (let b = 0; b <= inner; b += 1) {
        const [x, y] = at(a, b);
        if (b < inner && ink(x, y)) {
          if (start < 0) start = b;
        } else if (start >= 0) {
          if (b - start >= minRun) for (let c = Math.max(0, start - unit); c < Math.min(inner, b + unit); c += 1) { const [wx, wy] = at(a, c); wall[wy * width + wx] = 1; }
          start = -1;
        }
      }
    }
  };
  scan(height, width, (y, x) => [x, y], 20 * unit);
  scan(width, height, (x, y) => [x, y], 14 * unit);

  // 선으로 막힌 곳마다 물을 채워서 네모인지 본다
  const seen = new Uint8Array(width * height);
  const cells = [];
  const stack = [];
  for (let i = 0; i < wall.length; i += 1) {
    if (wall[i] || seen[i]) continue;
    let [x0, y0, x1, y1, area] = [width, height, 0, 0, 0];
    seen[i] = 1;
    stack.push(i);
    while (stack.length) {
      const j = stack.pop();
      const x = j % width;
      const y = (j - x) / width;
      area += 1;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (x > 0 && !wall[j - 1] && !seen[j - 1]) { seen[j - 1] = 1; stack.push(j - 1); }
      if (x < width - 1 && !wall[j + 1] && !seen[j + 1]) { seen[j + 1] = 1; stack.push(j + 1); }
      if (y > 0 && !wall[j - width] && !seen[j - width]) { seen[j - width] = 1; stack.push(j - width); }
      if (y < height - 1 && !wall[j + width] && !seen[j + width]) { seen[j + width] = 1; stack.push(j + width); }
    }
    const rect = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    const outside = x0 === 0 || y0 === 0 || x1 === width - 1 || y1 === height - 1;
    if (!outside && rect.w >= 10 * unit && rect.h >= 8 * unit && area >= rect.w * rect.h * 0.85) cells.push(rect);
  }
  return cells.sort((a, b) => (Math.abs(a.y - b.y) > 4 * unit ? a.y - b.y : a.x - b.x));
}

export const inside = (rect, item) => {
  const [cx, cy] = [item.x + item.w / 2, item.y + item.h / 2];
  return cx > rect.x && cx < rect.x + rect.w && cy > rect.y && cy < rect.y + rect.h;
};

/** 칸 안에 이미 인쇄된 글을 피해 가장 넓은 자리 @param {Rect} rect @param {Rect[]} printed */
export function freeArea(rect, printed, pad = 3) {
  const box = { x: rect.x + pad, y: rect.y + pad / 2, w: rect.w - pad * 2, h: rect.h - pad };
  const mine = printed.filter((item) => inside(rect, item));
  if (!mine.length) return box;
  const right = Math.max(...mine.map((i) => i.x + i.w)) + pad;
  const bottom = Math.max(...mine.map((i) => i.y + i.h)) + pad / 2;
  const top = Math.min(...mine.map((i) => i.y)) - pad / 2;
  const options = [
    { ...box, x: right, w: box.x + box.w - right },
    { ...box, y: bottom, h: box.y + box.h - bottom },
    { ...box, h: top - box.y },
  ].filter((o) => o.w > 12 && o.h > 7);
  return options.sort((a, b) => b.w * b.h - a.w * a.h)[0] ?? box;
}

/** 너비에 맞춰 줄을 나눈다. 라틴 문자는 낱말로, 한글 · 한자 · 가나는 글자로 */
export function wrap(text, width, measure) {
  return text.split('\n').flatMap((line) => {
    const pieces = line.match(/[\u0021-\u024f]+|./gu) ?? [''];
    const lines = [''];
    for (const piece of pieces.flatMap((p) => (measure(p) > width ? [...p] : [p]))) {
      const next = lines[lines.length - 1] + piece;
      if (measure(next) <= width || !lines[lines.length - 1]) lines[lines.length - 1] = next;
      else lines.push(piece.trimStart());
    }
    return lines;
  });
}

/** 칸에 들어가는 가장 큰 글자 크기 (10.5pt 부터 줄인다) @param {(text: string, size: number) => number} measure */
export function fit(text, { w, h }, measure, { max = 10.5, min = 5, leading = 1.35 } = {}) {
  for (let size = max; ; size -= 0.5) {
    const lines = wrap(text, w, (t) => measure(t, size));
    const height = lines.length * size * leading;
    if (height <= h + size * (leading - 1) || size <= min) return { size, lines, height, overflow: height > h + size * leading };
  }
}
