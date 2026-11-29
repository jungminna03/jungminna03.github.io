// @ts-check
/**
 * 프로젝트 포폴(src/content/projects/*.md) 본문 읽기. 포트폴리오 종이·export·생성 스크립트가 함께 쓴다.
 * 포폴은 scripts/projects 가 기술 노트로 만든다 (사람이 직접 쓰지 않음).
 */

/**
 * 본문의 `/diary/<id>/` 링크에서 노트 id 를 순서대로 (중복 제거)
 * @param {string} markdown
 * @returns {string[]}
 */
export function linkedNoteIds(markdown) {
  const ids = [...markdown.matchAll(/\]\(\/diary\/([^)\s]+?)\/?\)/g)].map((m) => m[1]);
  return [...new Set(ids)];
}

/**
 * 첫 `##` 앞의 소개 문단
 * @param {string} markdown
 */
export function introOf(markdown) {
  return markdown.split(/^##\s/m)[0].trim();
}

/**
 * 첫 문장 (마침표·물음표·느낌표 뒤 공백에서 자름)
 * @param {string} text
 */
export function firstSentence(text) {
  return text.trim().split(/(?<=[.!?])\s+/)[0] ?? '';
}
