// @ts-check
/**
 * 기술 독서 — GitHub Actions 가 매일 `npm run reading` 으로 안 읽은 글을 하나 골라 요약한다.
 * 읽었는지는 src/content/reading/ 에 그 글의 감상문이 있는지로 안다.
 */
export default {
  // 글 목록을 읽을 곳. key 는 scripts/reading/sources.mjs 의 어댑터 이름
  sources: [
    { key: 'qualiarts', name: 'QualiArts' }, // https://technote.qualiarts.jp/
    { key: 'bns', name: 'Bandai Namco Studios' }, // https://www.bandainamcostudios.com/behind-the-game
    { key: 'cygames', name: 'Cygames' }, // https://tech.cygames.co.jp/
  ],
  model: 'claude-sonnet-5-5', // 매일 도니까 Sonnet 을 쓴다. CLAUDE_MODEL 과 별개
  unreadDays: 14, // 안 읽은 추천은 며칠 동안 종이에 남겨 둘지 (읽은 글은 계속 남는다)
  repo: 'https://github.com/jungminna03/jungminna03.github.io', // '감상문 쓰기' 버튼이 여는 저장소
};
