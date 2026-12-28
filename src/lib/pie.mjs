// 원형 그래프의 조각 — 열두 시에서 시계 방향으로 이어 붙인다

const round = (n) => Math.round(n * 100) / 100;

/**
 * @param {number[]} values 0 보다 큰 값 둘 이상
 * @param {number} r 반지름. 원의 가운데는 (r, r)
 * @returns {{ share: number, path: string, label: { x: number, y: number } }[]} label: 조각 위에 글자를 놓을 자리
 */
export function pieSlices(values, r) {
  const total = values.reduce((sum, value) => sum + value, 0);
  const point = (turn, radius) => ({ x: round(r + radius * Math.sin(turn * 2 * Math.PI)), y: round(r - radius * Math.cos(turn * 2 * Math.PI)) });
  let turn = 0;
  return values.map((value) => {
    const share = value / total;
    const [from, to] = [point(turn, r), point(turn + share, r)];
    const label = point(turn + share / 2, r * 0.66);
    turn += share;
    return { share, label, path: `M${r} ${r}L${from.x} ${from.y}A${r} ${r} 0 ${share > 0.5 ? 1 : 0} 1 ${to.x} ${to.y}Z` };
  });
}
