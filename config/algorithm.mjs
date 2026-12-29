// @ts-check
/**
 * 공부 › 알고리즘 — 오늘의 문제에 '풀었어요 · 못 풀었어요' 로 답하면 reading.yml 이 `npm run algorithm` 으로 다음 문제를 고른다.
 * 문제는 엣코더 ABC 기출에서 가져온다 (문제 목록과 난이도: https://kenkoooo.com/atcoder/). 문제 글은 옮기지 않고 링크한다.
 */
export default {
  data: 'src/data/algorithm.json',
  from: 212, // ABC 몇 회부터. 212회에 문제 구성이 지금처럼 바뀌었다
  start: 200, // 첫 문제의 난이도 (엣코더 레이팅과 같은 눈금. B 는 50, C 는 350, D 는 800 쯤)
  step: 60, // 풀면 이만큼 어려워지고, 못 풀면 이만큼 쉬워진다
  retryAfter: 5, // 못 푼 문제는 다른 문제를 몇 개 본 뒤에 다시 낼지
  model: 'claude-opus-5-6', // 실마리는 틀리면 안 돼서 Opus 를 쓴다. CLAUDE_MODEL 과 별개
};
