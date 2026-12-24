// 기술 독서 — 스크립트(추천)와 사이트(표시)가 함께 쓰는 규칙

/** 같은 글인지 비교하는 열쇠. 주소 끝의 / 와 ?·# 뒤는 무시한다 */
export function articleKey(url) {
  const { host, pathname } = new URL(url);
  return `${host.toLowerCase()}${pathname.replace(/\/+$/, '')}`;
}

/** 감상문 파일 이름: <출처>-<글 번호>.md (글 하나에 감상문 하나) */
export const reviewFile = ({ source, url }) => `${source}-${articleKey(url).split('/').pop()}.md`;

/** GitHub 에서 감상문 파일을 새로 쓰는 화면. frontmatter 는 채워져 있고 본문만 쓰면 된다 */
export function newReviewUrl(repo, article, date) {
  const value = `---\ntitle: ${JSON.stringify(article.title)}\nurl: ${article.url}\ndate: ${date}\n---\n\n`;
  const query = new URLSearchParams({ filename: reviewFile(article), value });
  return `${repo}/new/main/src/content/reading?${String(query).replaceAll('+', '%20')}`;
}

const daysBetween = (from, to) => (Date.parse(to) - Date.parse(from)) / 86_400_000;

/**
 * 추천 기록 + 감상문 → 종이에 보일 것
 * @template {{ url: string, date: string }} P
 * @template {{ url: string, date: string }} R
 * @param {P[]} picks 최신이 앞
 * @param {R[]} reviews
 * @param {number} unreadDays 안 읽은 추천을 남겨 둘 날 수 (가장 최근 추천일 기준)
 * @returns {{ today: { date: string, pick?: P, review?: R } | undefined, past: { date: string, pick?: P, review?: R }[] }}
 */
export function buildReading(picks, reviews, unreadDays) {
  const reviewOf = new Map(reviews.map((r) => [articleKey(r.url), r]));
  const picked = new Set(picks.map((p) => articleKey(p.url)));
  const [today, ...rest] = picks.map((pick) => ({ date: pick.date, pick, review: reviewOf.get(articleKey(pick.url)) }));
  const past = [
    ...rest.filter((e) => e.review || daysBetween(e.date, today.date) <= unreadDays),
    // 추천받지 않고 직접 찾아 읽은 글
    ...reviews.filter((r) => !picked.has(articleKey(r.url))).map((review) => ({ date: review.date, review })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  return { today, past };
}
