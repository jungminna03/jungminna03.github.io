// @ts-check
/**
 * 기술 독서 — 오늘의 글에 '이해됐어요 · 이해 안 됐어요' 로 답하면 GitHub Actions(reading.yml) 가 `npm run reading` 으로 다음 글을 골라 요약한다.
 * 이해된 글과 감상문(src/content/reading/)이 있는 글은 새로 추천하지 않는다.
 */
export default {
  // 글 목록을 읽을 곳. key 는 scripts/reading/sources.mjs 의 어댑터 이름
  sources: [
    { key: 'qualiarts', name: 'QualiArts' }, // https://technote.qualiarts.jp/
    { key: 'bns', name: 'Bandai Namco Studios' }, // https://www.bandainamcostudios.com/behind-the-game
    { key: 'cygames', name: 'Cygames' }, // https://tech.cygames.co.jp/
  ],
  model: 'claude-sonnet-5-5', // 답할 때마다 도니까 Sonnet 을 쓴다. CLAUDE_MODEL 과 별개
  retryAfter: 5, // 이해 안 된 글은 다른 글을 몇 편 본 뒤에 다시 보여 줄지
  repo: 'https://github.com/jungminna03/jungminna03.github.io', // 감상문 · 이해 버튼이 여는 저장소
};
