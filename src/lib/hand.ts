// 손 — 종이와 소품을 잡아끌고, 책상 위 도구(잉크 · 도장)를 쓴다. 도구는 GitHub 화면을 여는 링크라서 스크립트가 없어도 열린다.
import { play, thud, wait } from './bench';
import { reduceMotion } from './motion';

const PULL = 110; // 이만큼 끌어내면 종이가 뽑힌다

/** 마우스로 [data-grab] 을 잡아끈다. 종이는 놓으면 돌아가고(많이 끌면 뽑힌다), 소품은 놓은 자리에 남는다 */
function grabbing() {
  let held: { el: HTMLElement; x: number; y: number; from: [number, number]; moved: boolean } | null = null;
  let swallow = false; // 끌다가 놓은 것은 누른 것이 아니다

  document.addEventListener('pointerdown', (event) => {
    // 앞에 놓고 읽는 글([data-read])은 끌리지 않고 글자가 선택된다
    const el = (event.target as Element | null)?.closest<HTMLElement>('[data-grab], [data-read]');
    if (!el?.hasAttribute('data-grab') || event.pointerType !== 'mouse' || event.button !== 0) return;
    held = { el, x: event.clientX, y: event.clientY, from: (el.dataset.at?.split(',').map(Number) as [number, number]) ?? [0, 0], moved: false };
  });
  document.addEventListener('dragstart', (event) => {
    if (held) event.preventDefault();
  });
  addEventListener('pointermove', (event) => {
    if (!held) return;
    const [dx, dy] = [event.clientX - held.x, event.clientY - held.y];
    if (!held.moved) {
      if (Math.hypot(dx, dy) < 7) return;
      held.moved = true;
      held.el.classList.add('is-held');
      document.documentElement.classList.add('is-grabbing');
      getSelection()?.removeAllRanges();
    }
    held.el.style.translate = `${held.from[0] + dx}px ${held.from[1] + dy}px`;
    held.el.style.rotate = `${Math.max(-7, Math.min(7, dx / 30))}deg`;
  });
  const release = (event: PointerEvent) => {
    if (!held) return;
    const { el, x, y, from, moved } = held;
    held = null;
    if (!moved) return;
    const [dx, dy] = [event.clientX - x, event.clientY - y];
    swallow = true;
    const link = el.querySelector<HTMLAnchorElement>('a[data-sheet], a[data-slip]');
    setTimeout(() => {
      swallow = false;
      if (link && event.type === 'pointerup' && Math.hypot(dx, dy) > PULL) link.click(); // 끌고 온 자리에서 뽑힌다
      document.documentElement.classList.remove('is-grabbing');
      el.classList.remove('is-held');
      el.style.rotate = '';
      if (link) el.style.translate = '';
      else el.dataset.at = `${from[0] + dx},${from[1] + dy}`;
    });
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  addEventListener(
    'click',
    (event) => {
      if (!swallow) return;
      event.preventDefault();
      event.stopPropagation();
    },
    true,
  );
}

/** 새 종이가 떨어지고, 잉크를 찍은 깃펜이 몇 줄 긋는다 */
async function write(tool: HTMLElement) {
  const quill = tool.querySelector<HTMLElement>('.tool-quill')!;
  const paper = document.createElement('div');
  paper.className = 'fresh';
  paper.setAttribute('aria-hidden', 'true');
  const lines = Array.from({ length: 3 }, () => document.createElement('i'));
  const pen = quill.cloneNode(true) as HTMLElement;
  paper.append(...lines, pen);
  (tool.closest('dialog') ?? document.body).append(paper);

  const dip = play(quill, [{ translate: '0 0' }, { translate: '0 16px', offset: 0.35 }, { translate: '0 -40px', opacity: 1, offset: 0.8 }, { translate: '0 -60px', opacity: 0 }], { duration: 260 });
  pen.style.opacity = '0';
  await play(paper, [{ transform: 'translate(-50%, -150vh) rotate(-9deg)' }, { transform: 'translate(-50%, -50%) rotate(-2deg)' }], { duration: 270, easing: 'cubic-bezier(0.5, 0, 0.85, 0.7)' });
  thud(paper);
  pen.style.opacity = '';
  const strokes = lines.map((line, i) => {
    const timing = { duration: 100, delay: i * 110, easing: 'steps(6)', fill: 'both' } as const;
    line.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], timing);
    return pen.animate([{ left: `${line.offsetLeft}px`, top: `${line.offsetTop}px` }, { left: `${line.offsetLeft + line.offsetWidth}px`, top: `${line.offsetTop}px` }], { ...timing, fill: 'forwards' }).finished;
  });
  await Promise.all(strokes);
  return async () => {
    await wait(500);
    await play(paper, [{ transform: 'translate(-50%, -50%) rotate(-2deg)' }, { transform: 'translate(-50%, 130vh) rotate(6deg)' }], { duration: 320, easing: 'ease-in' });
    paper.remove();
    (await dip).cancel();
  };
}

/** 도장을 들어 지금 읽는 자리 옆에 쾅 찍는다 */
async function press(tool: HTMLElement) {
  const page = tool.closest<HTMLElement>('.leaf, .sheet-paper')!;
  const thing = tool.querySelector<HTMLElement>('.tool-thing')!;
  page.querySelector('.stamp-mark')?.remove();
  const mark = document.createElement('span');
  mark.className = `stamp-mark ${tool.dataset.tone}`;
  mark.textContent = tool.querySelector('.tool-name')!.textContent;
  const box = page.getBoundingClientRect();
  mark.style.top = `${Math.round(Math.min(box.height - 130, Math.max(48, innerHeight * 0.36 - box.top)))}px`;
  mark.style.visibility = 'hidden';
  page.append(mark);
  const [from, to] = [thing.getBoundingClientRect(), mark.getBoundingClientRect()];
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.bottom - from.bottom;
  play(
    thing,
    [
      { translate: '0 0', scale: 1, easing: 'ease-out' },
      { translate: `${dx}px ${dy - 90}px`, scale: 1.5, offset: 0.45, easing: 'cubic-bezier(0.7, 0, 1, 0.6)' },
      { translate: `${dx}px ${dy}px`, scale: 1.35, offset: 0.6 },
      { translate: `${dx}px ${dy}px`, scale: 1.35, offset: 0.7, easing: 'ease-in-out' },
      { translate: '0 0', scale: 1 },
    ],
    { duration: 760 },
  ).then((animation) => animation.cancel());
  await wait(456);
  mark.style.visibility = '';
  page.animate([{ translate: '0 0' }, { translate: '0 5px' }, { translate: '0 0' }], { duration: 120, easing: 'steps(3)' });
  await wait(130);
  return async () => {};
}

const ACTS = { write, press };

/** 도구를 쓰는 모습을 보인 뒤 링크를 새 탭으로 연다 */
function tools() {
  let busy = false;
  document.addEventListener('click', async (event) => {
    const tool = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[data-act]');
    if (!tool || reduceMotion() || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    if (busy) return;
    busy = true;
    const finish = await ACTS[tool.dataset.act as keyof typeof ACTS](tool);
    // 주소는 그 사이 다른 스크립트가 지금 시각으로 바꿔 놓는다. 누른 지 1초 안이라 팝업으로 막히지 않는다
    const tab = window.open(tool.href, '_blank');
    if (tab) tab.opener = null;
    else location.href = tool.href;
    await finish();
    busy = false;
  });
}

grabbing();
tools();
