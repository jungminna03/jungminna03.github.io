// 워드(.docx) 양식의 칸을 찾고 채운다. 문서의 글꼴 · 표 · 여백은 그대로 두고 글만 바꾼다.
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const DOC = 'word/document.xml';
const RELS = 'word/_rels/document.xml.rels';

const isW = (node, name) => node.nodeType === 1 && node.namespaceURI === W && node.localName === name;
/** 바로 아래의 요소. 내용 컨트롤(w:sdt)과 삽입 표시(w:ins)는 껍데기라서 안을 본다 */
function children(el, name) {
  return Array.from(el.childNodes).flatMap((node) => {
    if (isW(node, name)) return [node];
    if (isW(node, 'sdt')) return Array.from(node.childNodes).filter((n) => isW(n, 'sdtContent')).flatMap((n) => children(n, name));
    return isW(node, 'ins') || isW(node, 'customXml') || isW(node, 'smartTag') || isW(node, 'hyperlink') ? children(node, name) : [];
  });
}
const child = (el, name) => (el ? Array.from(el.childNodes).find((node) => isW(node, name)) : undefined);

function paragraphText(p) {
  return children(p, 'r').flatMap((run) => Array.from(run.childNodes)).map((node) => {
    if (isW(node, 't')) return node.textContent;
    if (isW(node, 'tab')) return '\t';
    return isW(node, 'br') || isW(node, 'cr') ? '\n' : '';
  }).join('');
}
const cellText = (tc) => children(tc, 'p').map(paragraphText).join('\n').trim();

/** 본문의 문단과 표를 문서 순서대로 */
const blocksOf = (el) => Array.from(el.childNodes).flatMap((node) => {
  if (isW(node, 'p') || isW(node, 'tbl')) return [node];
  return isW(node, 'sdt') ? Array.from(node.childNodes).filter((n) => isW(n, 'sdtContent')).flatMap(blocksOf) : [];
});

/**
 * @param {Uint8Array} bytes
 * @param {{ DOMParser: any, XMLSerializer: any }} [xml] 브라우저 것을 쓴다. 테스트에서만 넘긴다
 * @returns {{ outline: string, targets: Map<string, { text: string }>, fill: (values: Map<string, string>, photos?: Map<string, Photo>) => Uint8Array }}
 * @typedef {{ bytes: Uint8Array, width: number, height: number }} Photo JPEG
 */
export function openDocx(bytes, xml = globalThis) {
  const files = unzipSync(bytes);
  if (!files[DOC]) throw new Error('워드 파일이 아니에요');
  const load = () => new xml.DOMParser().parseFromString(strFromU8(files[DOC]), 'text/xml');

  /** 칸마다 번호를 붙인다. 채울 때 새로 읽은 문서에도 같은 순서로 붙어서 번호가 맞는다 */
  const scan = (doc) => {
    const nodes = new Map();
    const lines = [];
    const walk = (blocks) => {
      let blank = false; // 이어지는 빈 문단은 하나만
      for (const block of blocks) {
        if (isW(block, 'p')) {
          const text = paragraphText(block).trim();
          if (text || !blank) {
            const id = `p${nodes.size + 1}`;
            nodes.set(id, { node: block, text });
            lines.push(`${id}: ${JSON.stringify(text)}`);
          }
          blank = !text;
          continue;
        }
        blank = false;
        lines.push('[표]');
        for (const tr of children(block, 'tr')) {
          const row = children(tr, 'tc').map((tc) => {
            const inner = children(tc, 'tbl');
            if (inner.length) return { inner: blocksOf(tc) };
            const id = `c${nodes.size + 1}`;
            const text = cellText(tc);
            nodes.set(id, { node: tc, text, row: tr });
            return { cell: `${id}: ${JSON.stringify(text)}` };
          });
          lines.push(`| ${row.map((r) => r.cell ?? '(안쪽 표)').join(' | ')} |`);
          for (const { inner } of row) if (inner) walk(inner);
        }
        lines.push('[표 끝]');
      }
    };
    walk(blocksOf(child(doc.documentElement, 'body')));
    return { nodes, outline: lines.join('\n') };
  };

  const { nodes, outline } = scan(load());
  return {
    outline,
    targets: new Map([...nodes].map(([id, { text }]) => [id, { text }])),
    fill(values, photos = new Map()) {
      const doc = load();
      const { nodes: fresh } = scan(doc);
      const out = { ...files };
      for (const [id, text] of values) if (fresh.has(id)) setText(fresh.get(id), text);
      let n = 0;
      for (const [id, photo] of photos) if (fresh.has(id)) addPhoto(out, fresh.get(id), photo, (n += 1));
      const body = new xml.XMLSerializer().serializeToString(doc);
      out[DOC] = strToU8(body.startsWith('<?xml') ? body : `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n${body}`);
      return zipSync(out);
    },
  };
}

/** 칸의 글을 통째로 바꾼다. 한 줄이 한 문단이 되고, 원래 글자의 글꼴과 크기를 물려받는다 */
function setText({ node, row }, text) {
  const doc = node.ownerDocument;
  const paragraphs = isW(node, 'tc') ? children(node, 'p') : [node];
  const [first, ...rest] = paragraphs;
  const pPr = child(first, 'pPr');
  const run = paragraphs.flatMap((p) => children(p, 'r')).find((r) => Array.from(r.childNodes).some((n) => isW(n, 't') && n.textContent.trim()));
  const style = child(run, 'rPr') ?? child(pPr, 'rPr') ?? child(children(first, 'r')[0], 'rPr');
  const newRun = (line) => {
    const r = doc.createElementNS(W, 'w:r');
    const rPr = doc.createElementNS(W, 'w:rPr');
    // 보기 글의 회색이나 변경 이력은 물려받지 않는다
    for (const prop of Array.from(style?.childNodes ?? [])) if (!['color', 'ins', 'del', 'vanish'].includes(prop.localName)) rPr.appendChild(prop.cloneNode(true));
    r.appendChild(rPr);
    const t = doc.createElementNS(W, 'w:t');
    t.setAttribute('xml:space', 'preserve');
    t.appendChild(doc.createTextNode(line));
    r.appendChild(t);
    return r;
  };
  for (const p of rest) p.parentNode.removeChild(p);
  for (const n of Array.from(first.childNodes)) if (n !== pPr) first.removeChild(n);
  const [head, ...lines] = text.split('\n');
  first.appendChild(newRun(head));
  let last = first;
  for (const line of lines) {
    const p = doc.createElementNS(W, 'w:p');
    if (pPr) p.appendChild(pPr.cloneNode(true));
    p.appendChild(newRun(line));
    last.parentNode.insertBefore(p, last.nextSibling);
    last = p;
  }
  // 높이를 못 박은 줄은 긴 글이 잘린다
  for (const height of row ? children(row, 'trPr').flatMap((trPr) => children(trPr, 'trHeight')) : []) height.setAttributeNS(W, 'w:hRule', 'atLeast');
}

/** 칸 너비에 맞춰 사진을 넣는다 (증명사진 크기를 넘지 않게) */
function addPhoto(files, target, { bytes, width, height }, n) {
  setText(target, '');
  const { node } = target;
  const cellWidth = Number(child(child(node, 'tcPr'), 'tcW')?.getAttributeNS(W, 'w')) || 1700; // 1/20 pt
  const cx = Math.round(Math.min(30 * 36_000, (cellWidth - 200) * 635)); // 너비 30mm 까지 (EMU)
  const cy = Math.round((cx * height) / width);
  const id = `rIdPhoto${n}`;
  const name = `media/photo${n}.jpg`;
  files[`word/${name}`] = bytes;
  files[RELS] = strToU8(strFromU8(files[RELS]).replace('</Relationships>', `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${name}"/></Relationships>`));
  const types = strFromU8(files['[Content_Types].xml']);
  if (!/Extension="jpg"/i.test(types)) files['[Content_Types].xml'] = strToU8(types.replace(/(<Types[^>]*>)/, '$1<Default Extension="jpg" ContentType="image/jpeg"/>'));

  const doc = node.ownerDocument;
  const el = (ns, tag, attrs = {}, ...kids) => {
    const e = doc.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) e.setAttribute(key, String(value));
    for (const kid of kids) e.appendChild(kid);
    return e;
  };
  const WP = 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing';
  const A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
  const PIC = 'http://schemas.openxmlformats.org/drawingml/2006/picture';
  const blip = el(A, 'a:blip');
  blip.setAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'r:embed', id);
  const picture = el(PIC, 'pic:pic', {},
    el(PIC, 'pic:nvPicPr', {}, el(PIC, 'pic:cNvPr', { id: 9000 + n, name: 'photo' }), el(PIC, 'pic:cNvPicPr')),
    el(PIC, 'pic:blipFill', {}, blip, el(A, 'a:stretch', {}, el(A, 'a:fillRect'))),
    el(PIC, 'pic:spPr', {}, el(A, 'a:xfrm', {}, el(A, 'a:off', { x: 0, y: 0 }), el(A, 'a:ext', { cx, cy })), el(A, 'a:prstGeom', { prst: 'rect' }, el(A, 'a:avLst'))),
  );
  const inline = el(WP, 'wp:inline', { distT: 0, distB: 0, distL: 0, distR: 0 },
    el(WP, 'wp:extent', { cx, cy }), el(WP, 'wp:docPr', { id: 9000 + n, name: `photo${n}` }),
    el(A, 'a:graphic', {}, el(A, 'a:graphicData', { uri: PIC }, picture)),
  );
  const run = doc.createElementNS(W, 'w:r');
  const drawing = doc.createElementNS(W, 'w:drawing');
  drawing.appendChild(inline);
  run.appendChild(drawing);
  (isW(node, 'tc') ? children(node, 'p')[0] : node).appendChild(run);
}
