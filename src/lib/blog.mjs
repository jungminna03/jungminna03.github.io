// 게시판 — src/content/diary 의 글을 블로그(기술 일기)와 공부 › 알고리즘으로 나누고, 태그로 거른다

export const ALL = '전체';

/**
 * numbered: 태그를 고르지 않아도 쓴 순서대로 번호를 붙인다 (성장일기처럼 앞에서부터 읽는 글)
 * mine: 이 태그가 하나라도 있으면 이 게시판의 글. 맨 앞은 게시판 이름과 같아서 목록에 보이지 않는다
 */
export const BOARDS = {
  blog: { label: '블로그', path: '/diary/', numbered: false, mine: [] },
  algorithm: { label: '알고리즘', path: '/algorithm/', numbered: true, mine: ['알고리즘', '엣코더'] },
};

/** @returns {keyof typeof BOARDS} */
export const boardOf = (entry) => (entry.data.tags.some((tag) => BOARDS.algorithm.mine.includes(tag)) ? 'algorithm' : 'blog');

/**
 * @template {{ id: string, data: { title: string, date: Date, tags: string[], project?: string } }} D
 * @param {D[]} diary
 * @param {keyof typeof BOARDS} board
 * @returns {{ posts: { title: string, date: string, tags: string[], entry: D }[], tags: { name: string, count: number, project: boolean }[] }} posts 는 최신순
 */
export function buildBoard(diary, board) {
  const [self] = BOARDS[board].mine;
  const entries = diary.filter((entry) => boardOf(entry) === board);
  const posts = entries
    .map((entry) => {
      const { title, date, tags, project } = entry.data;
      return { title, date: date.toISOString().slice(0, 10), tags: [...new Set([...tags, ...(project ? [project] : [])])].filter((tag) => tag !== self), entry };
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.entry.id.localeCompare(a.entry.id));

  const written = new Set(entries.flatMap((entry) => entry.data.tags));
  const projects = new Set(entries.flatMap((entry) => entry.data.project ?? []));
  const tags = [...new Set(posts.flatMap((post) => post.tags))]
    .map((name) => ({ name, count: posts.filter((post) => post.tags.includes(name)).length, project: projects.has(name) }))
    .filter((tag) => written.has(tag.name) || tag.count > 1)
    .sort((a, b) => b.count - a.count);
  return { posts, tags: [{ name: ALL, count: posts.length, project: false }, ...tags] };
}

/**
 * GitHub 에서 글을 새로 쓰는 화면. 게시판과 고른 태그가 채워져 있어서 제목과 본문만 쓰면 된다
 * @param {string} repo
 * @param {keyof typeof BOARDS} board
 * @param {{ name: string, project?: boolean }} tag
 * @param {{ name: string, url: string }} [problem] 풀이를 쓸 문제. 제목과 문제 링크까지 채운다
 * @param {Date} [now]
 */
export function newPostUrl(repo, board, tag, problem, now = new Date()) {
  const [date, time] = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', dateStyle: 'short', timeStyle: 'short' }).format(now).split(' ');
  const { mine } = BOARDS[board];
  const picked = tag.name === ALL ? mine.slice(1) : tag.project ? [] : [tag.name];
  const tags = [...mine.slice(0, 1), ...picked];
  const lines = [`title: ${JSON.stringify(problem?.name ?? '')}`, `date: ${date}`];
  if (tag.project) lines.push(`project: ${JSON.stringify(tag.name)}`);
  if (tags.length) lines.push(`tags: ${JSON.stringify(tags)}`);
  const query = new URLSearchParams({
    filename: `${date}-${time.replace(':', '')}.md`, // 하루에 여러 편을 써도 겹치지 않게
    value: `---\n${lines.join('\n')}\n---\n\n${problem ? `[${problem.name}](${problem.url})\n\n` : ''}`,
  });
  return `${repo}/new/main/src/content/diary?${String(query).replaceAll('+', '%20')}`;
}
