// 이력서 칸의 손 — 양식을 놓고, 채우고, 고치고, 내려받는다. 무거운 것(PDF · AI)은 쓸 때 가져온다
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { play, thud } from '../bench';
import { reduceMotion } from '../motion';
import { expand } from './mine.mjs';

type Photo = { bytes: Uint8Array; width: number; height: number };
type Moved = Map<string, { x: number; y: number }>;
type Form = {
  outline: string;
  targets: Map<string, { text: string }>;
  fill: (values: Map<string, string>, photos?: Map<string, Photo>, moved?: Moved) => Uint8Array | Promise<Uint8Array>;
  /** PDF 만 */
  pdf?: Awaited<ReturnType<typeof import('./pdf.mjs').openPdf>>;
};
type Blank = { id: string; label: string; source: 'fact' | 'draft' | 'blank'; value: string; edited?: string };

const root = document.querySelector<HTMLElement>('[data-resume]')!;
const $ = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
const [bed, trouble, mineCard, list, pagesBox] = ['[data-bed]', '[data-trouble]', '[data-mine]', '[data-blanks]', '[data-pages]'].map((s) => $(s));
const [fillTool, saveTool] = [$<HTMLButtonElement>('[data-fill]'), $<HTMLButtonElement>('[data-save]')];
const keyInput = $<HTMLInputElement>('[data-key]');
const urls = { worker, assets: root.dataset.pdfjs!, fonts: { ja: `${root.dataset.fonts}IBMPlexSansJP-Regular.ttf`, ko: `${root.dataset.fonts}IBMPlexSansKR-Regular.ttf` } };
const today = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10); // KST

let file: { name: string; kind: 'docx' | 'pdf' } | undefined;
let form: Form | undefined;
let blanks: Blank[] = [];
let moved: Moved = new Map();
let saved = true;

function tell(message = '') {
  trouble.textContent = message;
  trouble.hidden = !message;
}

/* ───────── 내 정보 ───────── */
const store = {
  get: (key: string) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set: (key: string, value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch {
      tell('이 브라우저에는 저장할 수 없어요. 새로 고치면 사라져요');
    }
  },
};
const mine: Record<string, string> = JSON.parse(store.get('resume:mine') ?? '{}');
const keep = () => store.set('resume:mine', JSON.stringify(mine));

for (const input of root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-my]')) {
  input.value = mine[input.dataset.my!] ?? '';
  input.addEventListener('change', () => {
    mine[input.dataset.my!] = input.value.trim();
    keep();
    refresh();
  });
}
keyInput.value = store.get('resume:key') ?? '';
keyInput.addEventListener('change', () => store.set('resume:key', keyInput.value.trim()));

const frame = $('[data-photo-frame]');
const showPhoto = () => (frame.style.backgroundImage = mine.photo ? `url(${mine.photo})` : '');
showPhoto();
$<HTMLInputElement>('[data-photo]').addEventListener('change', async (event) => {
  const [picked] = (event.target as HTMLInputElement).files ?? [];
  if (!picked) return;
  try {
    const bitmap = await createImageBitmap(picked);
    const scale = Math.min(1, 720 / bitmap.width);
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [Math.round(bitmap.width * scale), Math.round(bitmap.height * scale)];
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    mine.photo = canvas.toDataURL('image/jpeg', 0.9);
  } catch {
    return tell('열 수 없는 사진이에요. JPG 나 PNG 로 넣어 주세요');
  }
  keep();
  showPhoto();
  refresh();
});
async function photoBytes(): Promise<Photo | undefined> {
  if (!mine.photo) return;
  const blob = await (await fetch(mine.photo)).blob();
  const { width, height } = await createImageBitmap(blob);
  return { bytes: new Uint8Array(await blob.arrayBuffer()), width, height };
}

/* ───────── 양식 놓기 ───────── */
async function lay(picked: File) {
  if (fillTool.disabled) return;
  const kind = picked.name.match(/\.(docx|pdf)$/i)?.[1].toLowerCase() as 'docx' | 'pdf' | undefined;
  if (!kind) return tell('워드(.docx)나 PDF 로 저장해서 넣어 주세요');
  if (!saved && !confirm('내려받지 않은 양식을 치울까요?')) return;
  tell();
  const bytes = new Uint8Array(await picked.arrayBuffer());
  let next: Form;
  try {
    if (kind === 'docx') next = (await import('./docx.mjs')).openDocx(bytes);
    else {
      const pdf = await (await import('./pdf.mjs')).openPdf(bytes, urls);
      next = { ...pdf, pdf };
    }
  } catch (error) {
    console.error(error);
    return tell((error as Error).name === 'PasswordException' ? '암호가 걸린 PDF 예요' : '열 수 없는 파일이에요');
  }
  [form, file, blanks, moved, saved] = [next, { name: picked.name.replace(/\.[^.]+$/, ''), kind }, [], new Map(), true];
  $('[data-form-name]').textContent = picked.name;
  bed.classList.add('is-laid');
  fillTool.hidden = false;
  saveTool.hidden = true;
  render();
  showPages(next.pdf?.pages.map((page) => page.image));
  if (!reduceMotion()) {
    const sheet = bed.firstElementChild as HTMLElement;
    const fall = await play(sheet, [{ transform: 'translateY(-110vh) rotate(-7deg)', easing: 'cubic-bezier(0.55, 0, 0.9, 0.6)' }, { transform: 'none', offset: 0.7 }, { transform: 'translateY(-7px) rotate(0.6deg)', offset: 0.85 }, { transform: 'none' }], { duration: 420 });
    fall.cancel();
    thud(sheet);
  }
}
$<HTMLInputElement>('[data-form-file]').addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.files?.[0]) lay(input.files[0]);
  input.value = ''; // 같은 파일을 다시 넣어도 알아채게
});
bed.addEventListener('click', () => $('[data-form-file]').click());
root.addEventListener('dragover', (event) => {
  if (!event.dataTransfer?.types.includes('Files')) return;
  event.preventDefault();
  bed.classList.add('is-over');
});
root.addEventListener('dragleave', (event) => {
  if (!root.contains(event.relatedTarget as Node | null)) bed.classList.remove('is-over');
});
root.addEventListener('drop', (event) => {
  event.preventDefault();
  bed.classList.remove('is-over');
  if (event.dataTransfer?.files[0]) lay(event.dataTransfer.files[0]);
});

/* ───────── 채우기 ───────── */
const REASONS: Record<number, string> = { 401: 'API 키가 맞지 않아요', 403: '이 API 키로는 쓸 수 없어요', 429: '요청이 몰렸어요. 잠시 뒤에 다시 해 주세요', 529: 'Claude 가 붐벼요. 잠시 뒤에 다시 해 주세요' };

fillTool.addEventListener('click', async () => {
  if (!form || !file) return;
  const apiKey = keyInput.value.trim();
  if (!apiKey) {
    (mineCard as HTMLDetailsElement).open = true;
    keyInput.focus();
    return;
  }
  if (blanks.length && !confirm('다시 채우면 고친 글이 사라져요')) return;
  tell();
  const current = form;
  fillTool.disabled = true;
  $('[data-fill-label]').textContent = '쓰는 중…';
  try {
    const [{ default: Anthropic }, { ask }, facts] = await Promise.all([
      import('@anthropic-ai/sdk'),
      import('./ask.mjs'),
      fetch(root.dataset.facts!).then((response) => response.json()),
    ]);
    const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
    const answer = await ask(client, { name: file.name, outline: current.outline, images: current.pdf?.pages.map((page) => page.image.split(',')[1]), facts, today: today() });
    const seen = new Set<string>();
    blanks = answer.blanks.filter(({ id }) => current.targets.has(id) && !seen.has(id) && seen.add(id));
    if (!blanks.length) throw new Error('채울 칸을 찾지 못했어요');
    file.name = expand(answer.fileName, mine, today()).text.replace(/[\\/:*?"<>|]/g, ' ').trim() || file.name;
    moved = new Map();
    saved = false;
    saveTool.hidden = false;
    render();
    deal();
    await redraw();
  } catch (error) {
    console.error(error);
    const { status, message } = error as Error & { status?: number };
    if (/credit balance/i.test(message)) tell('Claude 크레딧이 부족해요');
    else if (status !== undefined) tell(REASONS[status] ?? `Claude 가 답하지 못했어요 (${status})`);
    else tell(/[가-힣]/.test(message) ? message : '연결하지 못했어요');
  } finally {
    fillTool.disabled = false;
    $('[data-fill-label]').textContent = blanks.length ? '다시 채우기' : '채우기';
  }
});

/* ───────── 칸 ───────── */
function look(blank: Blank) {
  const { text, missing, photo } = expand(blank.value, mine, today());
  const shown = blank.edited ?? text;
  if (photo) return { text: '', photo, state: mine.photo ? 'good' : 'bad', missing };
  const state = !shown.trim() || (missing.length && blank.edited === undefined) ? 'bad' : blank.source === 'draft' && blank.edited === undefined ? 'maybe' : 'good';
  return { text: shown, photo, state, missing };
}
const NAMES: Record<string, string> = { good: '채움', maybe: '초안', bad: '비어 있음' };

function stampOn(row: Element, blank: Blank) {
  const { state } = look(blank);
  const stamp = row.querySelector('.stamp')!;
  stamp.className = `stamp ${state}`;
  stamp.textContent = NAMES[state];
}

function render() {
  list.replaceChildren(
    ...blanks.map((blank) => {
      const { text, photo, missing } = look(blank);
      const row = document.createElement('li');
      const name = document.createElement('label');
      name.textContent = blank.label;
      name.htmlFor = `blank-${blank.id}`;
      const stamp = document.createElement('span');
      row.append(name, stamp);
      stamp.className = 'stamp';
      if (photo) {
        const picture = document.createElement('span');
        picture.className = 'mine-frame';
        if (mine.photo) picture.style.backgroundImage = `url(${mine.photo})`;
        row.append(picture);
      } else {
        const area = document.createElement('textarea');
        area.id = name.htmlFor;
        area.value = text;
        area.rows = Math.min(14, Math.max(1, Math.ceil(text.length / 44), text.split('\n').length));
        area.placeholder = missing.join(' · ');
        area.addEventListener('input', () => {
          blank.edited = area.value;
          saved = false;
          stampOn(row, blank);
        });
        area.addEventListener('change', () => redraw());
        row.append(area);
      }
      stampOn(row, blank);
      return row;
    }),
  );
}

/** 쓴 순서대로 칸이 놓이고 도장이 찍힌다 */
function deal() {
  if (reduceMotion()) return;
  list.scrollIntoView({ behavior: 'smooth', block: 'center' });
  Array.from(list.children).forEach((row, i) => {
    const delay = Math.min(i, 12) * 70;
    row.animate([{ transform: `translateX(${i % 2 ? '' : '-'}110vw) rotate(${i % 2 ? 6 : -6}deg)` }, { transform: 'none' }], { duration: 360, delay, fill: 'backwards', easing: 'cubic-bezier(0.2, 0.75, 0.3, 1)' });
    row.querySelector('.stamp')!.animate([{ scale: 2.6, opacity: 0 }, { scale: 0.92, opacity: 1, offset: 0.7 }, { scale: 1 }], { duration: 200, delay: delay + 340, fill: 'backwards', easing: 'ease-in' });
  });
}

function refresh() {
  if (!blanks.length) return;
  saved = false;
  render();
  redraw();
}

/* ───────── 채운 파일 ───────── */
async function make() {
  const values = new Map<string, string>();
  const photos = new Map<string, Photo>();
  const picture = await photoBytes();
  for (const blank of blanks) {
    const { text, photo } = look(blank);
    if (photo && picture) photos.set(blank.id, picture);
    // 비운 칸은 양식 그대로 둔다. 손으로 지운 것만 지운다
    else if (text.trim() || (blank.edited !== undefined && file!.kind === 'docx')) values.set(blank.id, text);
  }
  return form!.fill(values, photos, moved);
}

saveTool.addEventListener('click', async () => {
  try {
    const bytes = await make();
    const type = file!.kind === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
    link.download = `${file!.name}.${file!.kind}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    saved = true;
  } catch (error) {
    console.error(error);
    tell('파일을 만들지 못했어요');
  }
});
addEventListener('beforeunload', (event) => {
  if (!saved) event.preventDefault();
});

/* ───────── PDF 미리보기 — 글을 잡아끌어 자리를 옮긴다 ───────── */
let turn = 0;
async function redraw() {
  if (!form?.pdf) return;
  const mineTurn = (turn += 1);
  try {
    const images = await (await import('./pdf.mjs')).drawPages(await make(), urls);
    if (mineTurn === turn) showPages(images);
  } catch (error) {
    console.error(error);
    tell('파일을 만들지 못했어요');
  }
}

function showPages(images: string[] = []) {
  const pdf = form?.pdf;
  images.forEach((src, i) => {
    const page = (pagesBox.children[i] as HTMLElement | undefined) ?? pagesBox.appendChild(Object.assign(document.createElement('div'), { className: 'form-page' }));
    const image = page.querySelector('img') ?? page.appendChild(Object.assign(new Image(), { alt: `${i + 1}쪽`, draggable: false }));
    image.src = src;
    const { width, height } = pdf!.pages[i];
    const slots = pdf!.movable ? blanks.filter((blank) => pdf!.targets.get(blank.id)?.page === i && (look(blank).text.trim() || (look(blank).photo && mine.photo))) : [];
    const held = document.activeElement instanceof HTMLElement && page.contains(document.activeElement) ? document.activeElement.dataset.slot : undefined;
    page.replaceChildren(image, ...slots.map((blank) => slotOf(blank, width, height)));
    if (held) page.querySelector<HTMLElement>(`[data-slot="${held}"]`)?.focus();
  });
  while (pagesBox.children.length > images.length) pagesBox.lastElementChild!.remove();
}

function slotOf(blank: Blank, width: number, height: number) {
  const { area, rect } = form!.pdf!.targets.get(blank.id)!;
  const box = look(blank).photo ? rect : area;
  const slot = document.createElement('button');
  slot.type = 'button';
  slot.className = 'form-slot';
  slot.dataset.slot = blank.id;
  slot.setAttribute('aria-label', `${blank.label} 옮기기`);
  const place = () => {
    const by = moved.get(blank.id) ?? { x: 0, y: 0 };
    Object.assign(slot.style, { left: `${((box.x + by.x) / width) * 100}%`, top: `${((box.y + by.y) / height) * 100}%`, width: `${(box.w / width) * 100}%`, height: `${(box.h / height) * 100}%` });
  };
  const move = (x: number, y: number) => {
    moved.set(blank.id, { x, y });
    saved = false;
    place();
  };
  place();
  slot.addEventListener('pointerdown', (event) => {
    slot.setPointerCapture(event.pointerId);
    const unit = width / slot.parentElement!.clientWidth; // 화면 1px 이 몇 pt 인지
    const [startX, startY, from] = [event.clientX, event.clientY, moved.get(blank.id) ?? { x: 0, y: 0 }];
    const drag = (e: PointerEvent) => move(from.x + (e.clientX - startX) * unit, from.y + (e.clientY - startY) * unit);
    slot.addEventListener('pointermove', drag);
    slot.addEventListener('lostpointercapture', () => (slot.removeEventListener('pointermove', drag), moved.get(blank.id) !== from && redraw()), { once: true });
  });
  // 종이 넘기기(스와이프 · ← →)로 새지 않게
  for (const type of ['touchstart', 'touchend'] as const) slot.addEventListener(type, (event) => event.stopPropagation(), { passive: true });
  slot.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!step) return;
    event.preventDefault();
    event.stopPropagation();
    const by = moved.get(blank.id) ?? { x: 0, y: 0 };
    move(by.x + step[0], by.y + step[1]);
  });
  slot.addEventListener('keyup', (event) => event.key.startsWith('Arrow') && redraw());
  return slot;
}
