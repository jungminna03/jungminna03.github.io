// @ts-check
/**
 * 공부 › 기술 독서 · 기획/그래픽 독서 — 오늘의 글에 '이해됐어요 · 이해 안 됐어요' 로 답하면
 * GitHub Actions(reading.yml) 가 `npm run reading` 으로 그 책장의 다음 글을 골라 요약한다.
 * 이해된 글과 감상문(src/content/reading/)이 있는 글은 새로 추천하지 않는다.
 */
export default {
  /** key 는 감상문 frontmatter 의 shelf. label 은 버튼이 여는 이슈 제목에도 들어간다 (reading.yml 의 조건과 같아야 한다) */
  shelves: {
    tech: {
      label: '기술 독서',
      path: '/reading/',
      data: 'src/data/reading.json',
      // 글 목록을 읽을 곳. key 는 scripts/reading/sources.mjs 의 어댑터 이름
      sources: [
        { key: 'qualiarts', name: 'QualiArts' }, // https://technote.qualiarts.jp/
        { key: 'bns', name: 'Bandai Namco Studios' }, // https://www.bandainamcostudios.com/behind-the-game
        { key: 'cygames', name: 'Cygames' }, // https://tech.cygames.co.jp/
      ],
      wants: '클라이언트 구현, 설계, 최적화, 그래픽스, 툴, 개발 과정처럼 이 사람의 일에 바로 이어지는 글을 먼저 고른다.',
      why: '가진 기술과 글의 내용을 잇는다',
    },
    design: {
      label: '기획/그래픽 독서',
      path: '/design-reading/',
      data: 'src/data/reading-design.json',
      sources: [{ key: 'gamemakers', name: 'ゲームメーカーズ' }], // https://gamemakers.jp/
      wants:
        '기획(게임 디자인, 레벨 디자인, 재미를 만드는 방법, 기획서)과 그래픽(아트, UI, 연출, 애니메이션, 이펙트, 조명)을 번갈아 고른다. ' +
        '무엇을 노리고 어떻게 만들었는지 만든 사람이 설명하는 글을 먼저 고르고, 코드나 도구 사용법이 중심인 글은 뒤로 미룬다.',
      why: '프로그래머가 기획자 · 그래픽 디자이너와 일할 때나 자기 게임을 만들 때 어디에 쓰이는지 잇는다',
    },
  },
  model: 'claude-sonnet-5-5', // 답할 때마다 도니까 Sonnet 을 쓴다. CLAUDE_MODEL 과 별개
  retryAfter: 5, // 이해 안 된 글은 다른 글을 몇 편 본 뒤에 다시 보여 줄지
  repo: 'https://github.com/jungminna03/jungminna03.github.io', // 감상문 · 이해 버튼이 여는 저장소
};
