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

export const ANSWERS = { yes: '이해됐어요', no: '이해 안 됐어요' };
const ANSWER_PREFIX = '[기술 독서]';

/** 답을 적은 GitHub 이슈 화면. 올리면 reading.yml 이 받아 다음 글을 고른다 */
export function answerUrl(repo, article, understood) {
  const title = `${ANSWER_PREFIX} ${understood ? ANSWERS.yes : ANSWERS.no}`;
  return `${repo}/issues/new?${String(new URLSearchParams({ title, body: article.url })).replaceAll('+', '%20')}`;
}

/** 이슈 제목·본문 → 답. 버튼으로 연 이슈가 아니면 undefined */
export function parseAnswer(title = '', body = '') {
  const answer = Object.entries(ANSWERS).find(([, label]) => title.trim() === `${ANSWER_PREFIX} ${label}`);
  const url = body.match(/https:\/\/\S+/)?.[0];
  return answer && url && URL.canParse(url) ? { url, understood: answer[0] === 'yes' } : undefined;
}

/**
 * 추천 기록 + 감상문 → 종이에 보일 것
 * @template {{ url: string, date: string }} P
 * @template {{ url: string, date: string }} R
 * @param {P[]} picks 최신이 앞. 맨 앞이 오늘의 글
 * @param {R[]} reviews
 * @returns {{ today: { date: string, pick?: P, review?: R } | undefined, past: { date: string, pick?: P, review?: R }[] }}
 */
export function buildReading(picks, reviews) {
  const reviewOf = new Map(reviews.map((r) => [articleKey(r.url), r]));
  const picked = new Set(picks.map((p) => articleKey(p.url)));
  const [today, ...rest] = picks.map((pick) => ({ date: pick.date, pick, review: reviewOf.get(articleKey(pick.url)) }));
  const past = [
    ...rest,
    // 추천받지 않고 직접 찾아 읽은 글
    ...reviews.filter((r) => !picked.has(articleKey(r.url))).map((review) => ({ date: review.date, review })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  return { today, past };
}
