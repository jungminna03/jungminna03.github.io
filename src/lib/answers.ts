// 오늘의 글 · 오늘의 문제에 도장을 찍으면 다음 것이 배포될 때까지(보통 2~3분) 지켜보다가 새 내용으로 바꾼다.
// 칸은 [data-shelf] (이름) · data-page (주소), 지금 것은 그 안의 [data-today] 로 알아본다
const watching = new Set<string>();

document.addEventListener('click', async (event) => {
  const shelf = (event.target as Element | null)?.closest('a[data-answer]')?.closest<HTMLElement>('[data-shelf]');
  const key = shelf?.dataset.shelf;
  if (!shelf || !key || watching.has(key)) return;
  watching.add(key);
  const todayOf = (root: ParentNode) => root.querySelector<HTMLElement>('[data-today]')?.dataset.today;
  for (let i = 0; i < 40; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 15_000));
    try {
      const response = await fetch(`${shelf.dataset.page}?t=${Date.now()}`, { cache: 'no-store' });
      if (!response.ok) continue;
      const next = new DOMParser().parseFromString(await response.text(), 'text/html').querySelector(`[data-shelf="${key}"]`);
      if (!next || !todayOf(next) || todayOf(next) === todayOf(shelf)) continue;
      shelf.replaceChildren(...Array.from(next.childNodes, (node) => document.importNode(node, true)));
      break;
    } catch {
      // 잠깐 끊긴 것 — 다음 차례에 다시
    }
  }
  watching.delete(key);
});
