// 오늘의 문제 — 스크립트(고르기)와 사이트(표시)가 함께 쓰는 규칙

export const PROBLEMS = { label: '알고리즘', answers: { yes: '풀었어요', no: '못 풀었어요' } };

/** 엣코더의 난이도 색. 다음 색이 시작하는 난이도 앞까지 */
const COLORS = [[400, '회색', '#808080'], [800, '갈색', '#804000'], [1200, '녹색', '#2e8b2e'], [1600, '하늘색', '#2fa8b0'], [2000, '파란색', '#2f4fd0'], [2400, '노란색', '#b9a31a'], [2800, '주황색', '#e08020'], [Infinity, '빨간색', '#d03030']];
export const colorOf = (difficulty) => {
  const [, name, hex] = COLORS.find(([below]) => difficulty < below);
  return { name, hex };
};

/** 문제를 부르는 이름: ABC400 C */
export const problemName = ({ id }) => {
  const [contest, index] = id.split('_');
  return `${contest} ${index}`.toUpperCase();
};

/**
 * 낸 문제 + 내가 쓴 글 → 종이에 보일 것. 글 본문에 문제 주소가 있으면 그 문제의 풀이다
 * @template {{ url: string }} P
 * @template {{ body?: string }} E
 * @param {P[]} picks 최신이 앞. 맨 앞이 오늘의 문제
 * @param {E[]} posts
 */
export function withPosts(picks, posts) {
  return picks.map((pick) => ({ ...pick, post: posts.find((post) => new RegExp(`${pick.url.replace(/[.?]/g, '\\$&')}(?![\\w-])`).test(post.body ?? '')) }));
}
