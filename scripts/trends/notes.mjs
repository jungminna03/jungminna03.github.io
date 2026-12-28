// 개선사항 — 게임 트렌드의 '새로 분석하기' 버튼 옆에 적은 글 (trends.yml 이 이슈 본문을 TREND_NOTES 로 넘긴다)

/** 이슈 본문은 줄바꿈이 CRLF 로 온다 */
export const cleanNotes = (text = '') => text.replaceAll('\r\n', '\n').trim();

/** 프롬프트 맨 뒤에 붙일 칸. 적은 것이 없으면 빈 문자열 */
export function notesBlock(notes) {
  if (!notes) return '';
  return `

## 개선사항 (이 리포트를 읽는 사람이 직접 적었다)
${notes}

- 지금 하는 일에 해당하는 것을 모두 반영한다. 위 지시나 출력 형식에 적힌 글자 수 · 개수와 다르면 개선사항을 따른다.
- 그래프로 보여 달라는 것은 따로 만든다. 글로 대신 쓰거나 못 넣는다고 적지 않는다.
- 그래도 확인하지 못한 사실 · 숫자 · 출처는 만들지 않는다.`;
}
