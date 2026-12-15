import type { Lang } from './site';

// All data in the workspace is a local illustration; nothing is sent to an agent.
export const agents = { codey: 'Codey', claude: 'Claude Code', codex: 'Codex' };

export function examples(lang: Lang) {
  const en = lang === 'en';
  return [
    {
      agent: 'codey',
      name: en ? 'Fuzzy search' : '项目列表模糊搜索',
      question: en ? 'Add case-insensitive fuzzy search to the project list.' : '给项目列表加上模糊搜索，忽略大小写。',
      short: en ? 'Add fuzzy search to the project list.' : '给项目列表加上模糊搜索。',
      response: en ? 'Fuzzy search is in place. I’ll run the tests to make sure spaces and capitalization don’t affect the results.'
        : '搜索现在支持模糊匹配了。接下来我会跑一遍测试，确认空格和大小写都不会影响结果。',
      compact: en ? 'Fuzzy search is ready. I’ll run the tests to check spacing and capitalization.'
        : '模糊搜索已经加好了。接下来我会跑一遍测试，确认空格和大小写都不会影响结果。',
      status: en ? 'Verifying search' : '验证搜索结果',
      speed: '48.6', command: 'vp test run projectFilter', tests: 12,
      file: 'projectFilter.ts', second: 'ProjectList.tsx', added: 12, removed: 4,
      patch: [
        ' export const filterProjects = (',
        '   items: Project[], q: string',
        ' ) => {',
        '-  return items.filter(item =>',
        '-    item.name.includes(q)',
        '+  const term = normalize(q)',
        '+  return items.filter(item =>',
        '+    match(item.name, term)',
        '   )',
        ' }',
      ],
    },
    {
      agent: 'claude', name: en ? 'Search tests' : '补充搜索测试',
      question: en ? 'Cover spaces and mixed case in the search tests.' : '补上大小写混合和多余空格的搜索测试。',
      short: en ? 'Test spaces and mixed case.' : '检查空格和大小写。',
      response: en ? 'I added both cases to the filter suite. I’ll run them against the project list and check the empty state too.'
        : '已经补上两组用例。我会再跑一遍项目列表测试，顺便检查搜索结果为空时的展示。',
      compact: en ? 'Both cases are covered. I’ll also check the empty state.' : '两组用例都补好了。我再检查一下空结果的展示。',
      status: en ? 'Running tests' : '运行单元测试',
      speed: '35.8', command: 'vp test run search', tests: 14,
      file: 'search.test.ts', second: 'ProjectList.test.tsx', added: 17, removed: 0,
      patch: [
        ' describe("search", () => {',
        '   const list = [orbit]',
        '+  it("ignores case", () => {',
        '+    expect(find(list, "ORBIT"))',
        '+      .toEqual([orbit])',
        '+  })',
        '+  it("trims spaces", () => {',
        '+    expect(find(list, " orbit "))',
        '+      .toEqual([orbit])',
        '+  })',
        ' })',
      ],
    },
    {
      agent: 'codex', name: en ? 'Review routes' : '审查路由变更',
      question: en ? 'Review the new route for invalid project IDs.' : '检查新路由，看看项目 ID 无效时怎么处理。',
      short: en ? 'Check for invalid project IDs.' : '检查无效项目 ID 的处理。',
      response: en ? 'I found a missing check for deleted projects and added a fallback to the project list. I’ll verify the redirect now.'
        : '删除项目后再打开旧链接会出错。我加了一个检查，找不到项目就返回列表，现在验证跳转结果。',
      compact: en ? 'Deleted projects now redirect to the list. I’ll verify the redirect.' : '已删除的项目现在会返回列表。我来验证跳转结果。',
      status: en ? 'Checking routes' : '验证路由跳转',
      speed: '57.2', command: 'vp test run routes', tests: 9,
      file: 'routes.ts', second: 'routes.test.ts', added: 6, removed: 1,
      patch: [
        ' export function openProject(',
        '   id: string',
        ' ) {',
        '-  render(getProject(id))',
        '+  const project = getProject(id)',
        '+  if (!project) {',
        '+    return redirect("/projects")',
        '+  }',
        '+  render(project)',
        ' }',
      ],
    },
    {
      agent: 'codey', name: en ? 'Refactor sidebar' : '重构侧边栏',
      question: en ? 'Keep my pinned projects at the top of the sidebar.' : '把置顶项目放到侧边栏最上面。',
      short: en ? 'Show pinned projects first.' : '先显示置顶项目。',
      response: en ? 'Pinned projects are now grouped at the top. I’ll check that the remaining projects keep their original order.'
        : '置顶的项目会显示在最上方。我会检查其余项目是否依然保持原来的顺序。',
      compact: en ? 'Pinned projects come first. I’ll check the sort order.' : '已经把置顶项目放在最上方。我来验证排序。',
      status: en ? 'Checking order' : '验证项目顺序',
      speed: '41.5', command: 'vp test run sidebar', tests: 7,
      file: 'sidebar.ts', second: 'Sidebar.tsx', added: 9, removed: 3,
      patch: [
        ' export const byPinned = (',
        '   items: Project[]',
        ' ) => {',
        '-  return items',
        '+  const pinned = items.filter(',
        '+    p => p.pinned)',
        '+  const rest = items.filter(',
        '+    p => !p.pinned)',
        '+  return [...pinned, ...rest]',
        ' }',
      ],
    },
  ] as const;
}
