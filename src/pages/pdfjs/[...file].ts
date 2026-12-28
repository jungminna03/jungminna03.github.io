// pdf.js 가 PDF 를 그릴 때 가져가는 파일(한자 글꼴 표 · 기본 글꼴 · 그림 해독기). 설치된 패키지에서 그대로 내보낸다
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { APIRoute } from 'astro';

const root = join(process.cwd(), 'node_modules/pdfjs-dist');

export const getStaticPaths = () =>
  ['cmaps', 'standard_fonts', 'wasm'].flatMap((folder) =>
    readdirSync(join(root, folder))
      .filter((name) => !name.startsWith('LICENSE'))
      .map((name) => ({ params: { file: `${folder}/${name}` } })),
  );

export const GET: APIRoute = ({ params }) => new Response(readFileSync(join(root, params.file!)));
