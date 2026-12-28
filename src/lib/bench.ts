// 작업대의 움직임 — 뭉치를 떨어뜨리고, 옆으로 치우고, 종이를 넘기고 뽑는다.
// 움직임 줄이기를 켰을 때 건너뛰는 것은 부르는 쪽에서 한다 (reduceMotion).

/** 긴 종이도 화면 밖에서 들어와 화면 밖으로 나가게, 움직이는 동안은 화면 높이만큼만 보인다 */
const CUT = 'inset(-90px -60vw calc(100% - 120vh) -60vw)';
const FALL = 'cubic-bezier(0.55, 0, 0.9, 0.6)';

export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** 끝날 때까지 기다린다. 마지막 모습으로 멈춰 있으니 자리를 정리한 뒤 cancel 한다 */
export async function play(el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
  const animation = el.animate(frames, { fill: 'both', ...options });
  await animation.finished.catch(() => {});
  return animation;
}

/** 보이는 부분을 축으로 돌게 (긴 종이는 가운데를 축으로 하면 크게 휘둘린다) */
function ready(pile: HTMLElement) {
  const { top } = pile.getBoundingClientRect();
  pile.style.transformOrigin = `50% ${Math.round(innerHeight / 2 - top)}px`;
  pile.style.clipPath = CUT;
  return () => {
    pile.style.transformOrigin = pile.style.clipPath = '';
  };
}
const above = (pile: HTMLElement) => -Math.round(pile.getBoundingClientRect().top + innerHeight * 1.2 + 140);

/** 무거운 것이 책상에 떨어졌다: 소품이 들썩이고 먼지가 인다 */
export function thud(at: HTMLElement) {
  const box = at.getBoundingClientRect();
  for (const thing of document.querySelectorAll('.prop, .tool-thing')) {
    const { left, right } = thing.getBoundingClientRect();
    const far = Math.max(0, box.left - right, left - box.right);
    thing.animate([{ translate: '0 0' }, { translate: '0 -12px', rotate: '-3deg' }, { translate: '0 0' }, { translate: '0 -4px', rotate: '1deg' }, { translate: '0 0' }], {
      duration: 340,
      delay: Math.min(80, far / 3),
    });
  }
  const puff = document.createElement('div');
  puff.className = 'puff';
  puff.setAttribute('aria-hidden', 'true');
  const height = Math.min(box.height, innerHeight - box.top);
  Object.assign(puff.style, { left: `${box.left + scrollX}px`, top: `${box.top + scrollY}px`, width: `${box.width}px`, height: `${height}px` });
  for (let i = 0; i < 18; i += 1) {
    const side = i % 2 ? 1 : -1;
    const grain = document.createElement('i');
    grain.style.cssText = `${side > 0 ? 'left:100%' : 'right:100%'};top:${Math.round(Math.random() * 100)}%;scale:${1 + Math.round(Math.random())}`;
    puff.append(grain);
    grain.animate([{ translate: '0 0', opacity: 1 }, { translate: `${side * (24 + Math.random() * 74)}px ${-8 - Math.random() * 46}px`, opacity: 0 }], {
      duration: 420 + Math.random() * 200,
      easing: 'steps(7)',
      fill: 'both',
    });
  }
  document.body.append(puff);
  setTimeout(() => puff.remove(), 700);
}

/** 떨어진 충격으로 밑에 깔린 종이와 견출지가 흐트러졌다 가라앉는다 */
function splay(pile: HTMLElement, delay: number) {
  const leaves = pile.querySelector<HTMLElement>('.leaves');
  for (const [pseudoElement, turn] of [['::before', -3.2], ['::after', 2.6]] as const) {
    leaves?.animate([{ transform: 'none' }, { transform: `rotate(${turn}deg)`, offset: 0.35 }, {}], { duration: 340, delay, fill: 'backwards', pseudoElement });
  }
  pile.querySelectorAll('.index a').forEach((tab, i) => {
    tab.animate([{ translate: '0 12px' }, { translate: '0 -8px', offset: 0.45 }, { translate: '0 0' }], { duration: 260, delay: delay + 20 + i * 45, fill: 'backwards' });
  });
}

/** 뭉치가 위에서 책상으로 턱 떨어진다 */
export async function drop(pile: HTMLElement, delay = 0) {
  const done = ready(pile);
  splay(pile, delay + 300);
  setTimeout(() => thud(pile), delay + 300);
  const animation = await play(
    pile,
    [
      { transform: `translateY(${above(pile)}px) rotate(-5deg)`, easing: FALL },
      { transform: 'none', offset: 0.5, easing: 'ease-out' },
      { transform: 'translateY(-12px) rotate(0.6deg)', offset: 0.68, easing: 'ease-in' },
      { transform: 'none', offset: 0.86 },
      { transform: 'none' },
    ],
    { duration: 600, delay },
  );
  done();
  animation.cancel();
}

/** 뭉치를 집어 선반으로 올린다. 다 올라간 뒤 치우는 것은 부르는 쪽에서 */
export async function lift(pile: HTMLElement) {
  const done = ready(pile);
  const animation = await play(pile, [{ transform: 'none' }, { transform: 'translateY(10px)', offset: 0.18 }, { transform: `translateY(${above(pile)}px) rotate(4deg)`, easing: 'ease-in' }], { duration: 360 });
  return () => {
    done();
    animation.cancel();
  };
}

/** 쓰던 뭉치를 옆으로 치우고, 다음 뭉치를 끌어와 놓는다. direction 이 1 이면 오른쪽에서 들어온다 */
export async function slide(from: HTMLElement, to: HTMLElement, direction: 1 | -1) {
  const tidy = [ready(from), ready(to)];
  const animations = await Promise.all([
    play(from, [{ transform: 'none' }, { transform: `translateX(calc(${-direction} * (100vw + 160px))) rotate(${-7 * direction}deg)` }], { duration: 400, easing: 'cubic-bezier(0.5, 0, 0.75, 0.3)' }),
    play(
      to,
      [
        { transform: `translateX(calc(${direction} * (100vw + 160px))) rotate(${6 * direction}deg)` },
        { transform: `translateX(${-14 * direction}px) rotate(${-1.2 * direction}deg)`, offset: 0.62 },
        { transform: `translateX(${4 * direction}px) rotate(${0.4 * direction}deg)`, offset: 0.84 },
        { transform: 'none' },
      ],
      { duration: 550, easing: 'cubic-bezier(0.2, 0.75, 0.3, 1)' },
    ),
  ]);
  from.hidden = true;
  tidy.forEach((done) => done());
  animations.forEach((animation) => animation.cancel());
}

/** 찾는 종이가 나올 때까지 위에 있는 종이를 한 장씩 옆으로 넘긴다. between 은 사이에 낀 종이 수 */
export async function riffle(from: HTMLElement, to: HTMLElement, between: number, direction: 1 | -1) {
  const blanks = Array.from({ length: between }, (_, i) => {
    const blank = document.createElement('div');
    blank.className = 'leaf leaf-blank';
    blank.setAttribute('aria-hidden', 'true');
    blank.style.zIndex = String(2 + i);
    from.after(blank);
    return blank;
  });
  to.hidden = false;
  from.style.zIndex = String(2 + between);
  const order = [from, ...blanks.reverse()];
  const tidy = order.map(ready);
  const flicks = order.map((leaf, i) => {
    const side = i % 2 ? -direction : direction;
    return play(leaf, [{ transform: 'none' }, { transform: `translateX(${-side * 26}px) rotate(${-side}deg)`, offset: 0.2 }, { transform: `translate(calc(${side} * (100vw + 160px)), -6vh) rotate(${side * 11}deg)` }], {
      duration: 330,
      delay: i * 130,
      easing: 'cubic-bezier(0.45, 0, 0.8, 0.5)',
    });
  });
  const animations = await Promise.all(flicks);
  from.hidden = true;
  from.style.zIndex = '';
  blanks.forEach((blank) => blank.remove());
  tidy.forEach((done) => done());
  animations.forEach((animation) => animation.cancel());
  // 찾은 종이를 톡 집어 맞춘다
  to.animate([{ transform: 'none' }, { transform: 'translateY(-10px) rotate(-0.5deg)' }, { transform: 'none' }], { duration: 240, easing: 'ease-out' });
}

/** 겹쳐 둔 종이에서 한 장을 뽑아 눈앞에 놓는다. origin 은 뽑기 전의 자리 */
export function pull(paper: HTMLElement, origin: DOMRect | undefined) {
  const box = paper.getBoundingClientRect();
  paper.style.transformOrigin = '0 0';
  const cut = (visible: string) => `inset(-16px -24px calc(100% - ${visible}) -24px)`;
  const settled = { transform: 'none', clipPath: cut('130vh') };
  if (!origin?.width) {
    return paper.animate([{ ...settled, transform: 'translateY(calc(100vh + 40px)) rotate(5deg)' }, { ...settled, transform: 'translateY(-14px) rotate(-1deg)', offset: 0.66 }, settled], { duration: 520, easing: 'cubic-bezier(0.2, 0.75, 0.3, 1)' });
  }
  const scale = origin.width / box.width;
  const [x, y] = [origin.left - box.left, origin.top - box.top];
  return paper.animate(
    [
      { transform: `translate(${x}px, ${y}px) scale(${scale})`, clipPath: cut(`${Math.round(origin.height / scale)}px`), easing: 'cubic-bezier(0.3, 0, 0.6, 1)' },
      { transform: `translate(${x * 0.6}px, ${Math.min(y - 120, y * 0.5)}px) scale(${scale}) rotate(-2deg)`, clipPath: cut(`${Math.round(origin.height / scale) + 260}px`), offset: 0.42, easing: 'cubic-bezier(0.3, 0, 0.3, 1)' },
      { ...settled, transform: 'translateY(-12px) rotate(0.5deg)', offset: 0.82 },
      settled,
    ],
    { duration: 560 },
  );
}

/** 뽑았던 종이를 제자리에 도로 꽂는다. 자리가 화면 밖이면 아래로 치운다 */
export function putBack(paper: HTMLElement, origin: DOMRect | undefined) {
  const box = paper.getBoundingClientRect();
  const cut = (visible: string) => `inset(-16px -24px calc(100% - ${visible}) -24px)`;
  // 읽느라 내려온 만큼은 잘라 내고 보이는 데부터 움직인다
  if (!origin?.width || box.top < -40) return play(paper, [{ transform: 'none' }, { transform: `translateY(${Math.round(innerHeight * 1.1 - Math.min(0, box.top))}px) rotate(-3deg)` }], { duration: 280, easing: 'cubic-bezier(0.5, 0, 0.75, 0.3)' });
  const scale = origin.width / box.width;
  return play(
    paper,
    [
      { transform: 'none', clipPath: cut('130vh') },
      { transform: `translate(${origin.left - box.left}px, ${origin.top - box.top}px) scale(${scale})`, clipPath: cut(`${Math.round(origin.height / scale)}px`) },
    ],
    { duration: 280, easing: 'cubic-bezier(0.4, 0, 0.7, 0.6)' },
  );
}
