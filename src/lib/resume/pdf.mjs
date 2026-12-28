// PDF 양식의 칸을 찾고 채운다. 입력칸이 있으면 거기에, 없으면 그려진 표와 밑줄을 찾아 그 위에 글을 얹는다.
// 좌표는 모두 pt, 왼쪽 위가 0
import { degrees, PDFCheckBox, PDFDocument, PDFDropdown, PDFRadioGroup, PDFTextField } from '@cantoo/pdf-lib';
import * as fontkit from 'fontkit';
import * as pdfjs from 'pdfjs-dist';
import { findCells, findLines, fit, freeArea, inside } from './layout.mjs';

const SCALE = 2; // 칸을 찾고 보여 줄 때 1pt 를 몇 픽셀로 그릴지
const LEADING = 1.35;

/**
 * @typedef {{ x: number, y: number, w: number, h: number }} Rect
 * @typedef {{ page: number, rect: Rect, area: Rect, text: string, field?: string, option?: string }} Target area 는 글이 들어갈 자리
 * @typedef {{ width: number, height: number, image: string, rotate: number, toPdf: (x: number, y: number) => number[] }} Page image 는 JPEG data URL. 돌려 놓은 쪽도 있어서 PDF 안의 좌표는 toPdf 로 구한다
 */

/**
 * @param {Uint8Array} bytes
 * @param {{ worker: string, assets: string, fonts: { ja: string, ko: string } }} urls
 */
export async function openPdf(bytes, urls) {
  const doc = await read(bytes, urls);
  /** @type {Map<string, Target>} */
  const targets = new Map();
  /** @type {Page[]} */
  const pages = [];
  const outline = [];

  for (let n = 1; n <= doc.numPages; n += 1) {
    const page = await doc.getPage(n);
    const view = page.getViewport({ scale: 1 });
    const { canvas, context } = await paint(page);
    pages.push({ width: view.width, height: view.height, image: canvas.toDataURL('image/jpeg', 0.85), rotate: view.rotation, toPdf: (x, y) => view.convertToPdfPoint(x, y) });
    outline.push(`[${n}쪽 ${Math.round(view.width)}×${Math.round(view.height)}]`);

    const printed = (await page.getTextContent()).items.flatMap((item) => {
      if (!('str' in item) || !item.str.trim()) return [];
      const [, , c, d, e, f] = pdfjs.Util.transform(view.transform, item.transform);
      const size = Math.hypot(c, d);
      return [{ text: item.str, x: e, y: f - size * 0.88, w: item.width, h: size }];
    });
    const add = (target) => {
      const id = `${target.field ? 'f' : 'c'}${targets.size + 1}`;
      targets.set(id, { page: n - 1, ...target });
      return `${id} (${[target.rect.x, target.rect.y, target.rect.w, target.rect.h].map(Math.round).join(', ')}): ${JSON.stringify(target.text)}`;
    };
    const lineOf = (item) => `글 (${Math.round(item.x)}, ${Math.round(item.y)}): ${item.text}`;

    const fields = (await page.getAnnotations()).filter((a) => a.subtype === 'Widget' && a.fieldName && !a.readOnly && a.fieldType !== 'Sig' && !a.pushButton);
    if (fields.length) {
      outline.push(...printed.map(lineOf));
      for (const a of fields) {
        const [x1, y1, x2, y2] = [...view.convertToViewportPoint(a.rect[0], a.rect[1]), ...view.convertToViewportPoint(a.rect[2], a.rect[3])];
        const rect = { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) };
        const kind = a.checkBox ? '체크칸' : a.radioButton ? `고르기: ${a.buttonValue}` : a.options?.length ? `고르기: ${a.options.map((o) => o.displayValue).join(' / ')}` : '입력칸';
        outline.push(`${add({ rect, area: rect, text: String(a.fieldValue ?? ''), field: a.fieldName, option: a.buttonValue })} ${kind} ${a.alternativeText || a.fieldName}`);
      }
      continue;
    }
    // 입력칸이 없으면 그림에서 칸을 찾는다
    const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
    const ink = (x, y) => data[(y * width + x) * 4] + data[(y * width + x) * 4 + 1] + data[(y * width + x) * 4 + 2] < 480;
    const found = findCells(ink, width, height, SCALE);
    const rects = [...found, ...findLines(ink, width, height, found, SCALE)].map((r) => ({ x: r.x / SCALE, y: r.y / SCALE, w: r.w / SCALE, h: r.h / SCALE }));
    const taken = new Set();
    for (const rect of rects) {
      const mine = printed.filter((item) => inside(rect, item));
      mine.forEach((item) => taken.add(item));
      outline.push(add({ rect, area: freeArea(rect, printed), text: mine.map((item) => item.text).join(' ') }));
    }
    outline.push(...printed.filter((item) => !taken.has(item)).map(lineOf));
  }

  return {
    outline: outline.join('\n'),
    targets,
    pages,
    /** 입력칸이 있는 PDF 는 자리가 정해져 있어서 옮길 것이 없다 */
    movable: ![...targets.values()].some((target) => target.field),
    /**
     * @param {Map<string, string>} values
     * @param {Map<string, { bytes: Uint8Array, width: number, height: number }>} photos
     * @param {Map<string, { x: number, y: number }>} moved 미리보기에서 옮긴 만큼
     */
    async fill(values, photos = new Map(), moved = new Map()) {
      const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
      pdf.registerFontkit(/** @type {any} */ (fontkit));
      const write = await writer(pdf, urls.fonts, [...values.values()].join(''));
      const form = pdf.getForm();
      for (const [id, text] of values) {
        const target = targets.get(id);
        if (!target) continue;
        if (target.field) setField(form, target, text, write.fontFor(text));
        else drawIn(pdf.getPage(target.page), pages[target.page], shift(target.area, moved.get(id)), text, write);
      }
      for (const [id, photo] of photos) {
        const target = targets.get(id);
        if (!target) continue;
        const image = await pdf.embedJpg(photo.bytes);
        const area = shift(target.rect, moved.get(id));
        const scale = Math.min((area.w - 4) / photo.width, (area.h - 4) / photo.height);
        const [w, h] = [photo.width * scale, photo.height * scale];
        const { toPdf, rotate } = pages[target.page];
        const [x, y] = toPdf(area.x + (area.w - w) / 2, area.y + (area.h + h) / 2);
        pdf.getPage(target.page).drawImage(image, { x, y, width: w, height: h, rotate: degrees(rotate) });
      }
      return pdf.save();
    },
  };
}

const read = (bytes, urls) => {
  pdfjs.GlobalWorkerOptions.workerSrc = urls.worker;
  return pdfjs.getDocument({ data: bytes.slice(), cMapUrl: `${urls.assets}cmaps/`, cMapPacked: true, standardFontDataUrl: `${urls.assets}standard_fonts/`, wasmUrl: `${urls.assets}wasm/` }).promise;
};

async function paint(page) {
  const viewport = page.getViewport({ scale: SCALE });
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [Math.round(viewport.width), Math.round(viewport.height)];
  const context = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d', { willReadFrequently: true }));
  await page.render({ canvas, canvasContext: context, viewport, background: '#fff' }).promise;
  return { canvas, context };
}

/** 채운 PDF 를 쪽마다 그림으로. 미리보기는 내려받을 파일을 그대로 그린 것이다 */
export async function drawPages(bytes, urls) {
  const doc = await read(bytes, urls);
  const images = [];
  for (let n = 1; n <= doc.numPages; n += 1) images.push((await paint(await doc.getPage(n))).canvas.toDataURL('image/jpeg', 0.85));
  await doc.loadingTask.destroy();
  return images;
}

const shift = (rect, by) => (by ? { ...rect, x: rect.x + by.x, y: rect.y + by.y } : rect);

/** 한글은 한글 글꼴로, 나머지는 일본어 글꼴로 적는다. 쓰는 글자만 파일에 담는다 */
async function writer(pdf, urls, all) {
  const load = async (url) => pdf.embedFont(new Uint8Array(await (await fetch(url)).arrayBuffer()), { subset: true });
  const hangul = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3☑✓]/;
  const ja = await load(urls.ja);
  const ko = hangul.test(all) ? await load(urls.ko) : ja;
  const runs = (text) => (text.match(/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]+|[^\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]+/g) ?? []).map((part) => ({ part, font: hangul.test(part) ? ko : ja }));
  return {
    runs,
    fontFor: (text) => (hangul.test(text) ? ko : ja),
    measure: (text, size) => runs(text).reduce((sum, { part, font }) => sum + font.widthOfTextAtSize(part, size), 0),
  };
}

function drawIn(page, { toPdf, rotate }, area, text, { runs, measure }) {
  const { size, lines, height: used } = fit(text.replaceAll('✓', '○'), area, measure, { leading: LEADING });
  // 한두 줄이면 가운데, 긴 글이면 위에서부터
  let y = area.y + (lines.length <= 2 ? Math.max(0, (area.h - used) / 2) : 0) + size * 1.05;
  for (const line of lines) {
    let x = area.x;
    for (const { part, font } of runs(line)) {
      const [px, py] = toPdf(x, y);
      page.drawText(part, { x: px, y: py, size, font, rotate: degrees(rotate) });
      x += font.widthOfTextAtSize(part, size);
    }
    y += size * LEADING;
  }
}

function setField(form, { field: name, area, option }, text, font) {
  const field = form.getField(name);
  if (field instanceof PDFTextField) {
    const limit = field.getMaxLength();
    if (limit !== undefined && text.length > limit) field.removeMaxLength();
    const multiline = field.isMultiline() || area.h > 30;
    if (multiline) field.enableMultiline();
    field.setText(text);
    const { size } = fit(text, { w: area.w - 6, h: area.h - 4 }, (t, s) => font.widthOfTextAtSize(t, s), { max: multiline ? 10.5 : 12, leading: LEADING });
    field.setFontSize(size);
    field.updateAppearances(font);
  } else if (field instanceof PDFCheckBox) {
    field.check();
  } else if (field instanceof PDFRadioGroup) {
    // 고르기는 칸이 여럿이고 이름이 같다. 표시한 칸의 값을 고른다 (값 대신 차례가 적힌 파일도 있다)
    const options = field.getOptions();
    const picked = options.find((o) => o === option) ?? options[Number(option)];
    if (picked) field.select(picked);
  } else if (field instanceof PDFDropdown) {
    if (field.getOptions().includes(text)) field.select(text);
    field.updateAppearances(font);
  }
}
