// 구조 검사의 프로젝트별 정답. 검사 구현은 scripts/check-structure.mjs가 소유한다.
// 계층 배치 규칙의 본문은 .codex/skills/sheet-structure/SKILL.md, 금지 이유는 TECH_RULES.md 7절이 소유한다.
const CORE = 'packages/sheet-core/src';
const WEB = 'apps/web/src';
const ui = '(react|react-dom|next|zustand|styled-components)';

export default {
  scope: '@sheet',
  // workspace → 허용하는 내부 의존. 새 workspace는 여기와 TECH_RULES.md 책임 표, 역할 소유 표에 함께 등록한다.
  graph: {
    'apps/web': ['@sheet/core'],
    'packages/sheet-core': [],
  },
  // Node 내장 모듈·서버 런타임을 import하면 안 되는 브라우저·공통 workspace. apps/web은 app/api 서버 라우트를 가져 빠진다.
  browserOwners: ['packages/sheet-core'],
  serverPackages: [],
  // Git에 추적되면 안 되는 경로. 비밀·비공개 원문·로컬 DB와 함께 테스트 배치 규칙(단위 테스트는 core에만, E2E는 apps/web/e2e/에만)을 둔다.
  forbiddenPaths: [
    /(^|\/)(\.env(?:\..*)?|\.data|uploads|\.private)(\/|$)/,
    /\.(db|sqlite|sqlite3)(-|$)/,
    /^apps\/.*\.test\.tsx?$/,
    /\.spec\.ts$/,
  ],
  allowedPaths: [/(^|\/)\.env\.example$/, /^apps\/web\/e2e\/[^/]+\.spec\.ts$/],

  // 이 저장소 고유 규칙
  requiredFiles: [
    'AGENTS.md', 'TECH_RULES.md', 'README.md', 'DESIGN.md', 'LLM_REPORT.md', 'NEXT_SESSION.md',
    'docs/AI_AGENT_HARNESS.md', 'docs/DEVELOPMENT.md', 'docs/prompts.md', 'docs/manual-scenarios.md',
    'docs/architecture/folder-structure.md', 'docs/spec/requirements.md', 'docs/spec/gap-analysis.md',
  ],
  // 루트 규범 문서 외에 frontmatter를 두는 문서. README.md·LLM_REPORT.md는 사람이 읽는 산출 문서라 뺀다.
  ruleDocs: ['DESIGN.md'],
  // 폴더별 import 금지(TypeScript 구문 트리의 모듈 경로).
  importRules: [
    { dir: CORE, forbid: new RegExp(`^${ui}(/|$)`), message: 'core에서 UI·프레임워크 import' },
    { dir: CORE, forbid: /^@\//, message: 'core가 web 참조' },
    { dir: `${WEB}/components`, forbid: /^(yjs|y-[a-z-]+)$/, message: 'components에서 yjs 직접 import' },
    { dir: `${WEB}/components`, forbid: /^@\/collab(\/|$)/, message: 'components가 collab 직접 참조' },
    { dir: `${WEB}/stores`, forbid: /^(yjs|y-[a-z-]+)$/, message: 'store에서 yjs import' },
    { dir: `${WEB}/collab`, forbid: /^(react|zustand|styled-components)(\/|$)/, message: 'collab에서 React·Zustand·스타일 import' },
    { dir: `${WEB}/ai`, forbid: /^(react|zustand|styled-components|yjs)(\/|$)/, message: 'ai에서 React·Zustand·스타일·yjs import' },
    { dir: `${WEB}/app/api`, forbid: /^@\/(components|stores|collab|hooks)(\/|$)/, message: '서버 라우트가 클라이언트 계층 참조' },
  ],
  // 내용 정규식 검사. dir이 없으면 files에 맞는 모든 파일을 본다.
  contentRules: [
    { dir: CORE, pattern: /\b(window|document|localStorage|sessionStorage|indexedDB|BroadcastChannel)\b/, message: 'core에서 브라우저 전역 사용' },
    { dir: WEB, pattern: /\b(BroadcastChannel|indexedDB)\b/, except: /^apps\/web\/src\/collab\//, message: 'collab 밖에서 전송·영속 API 사용' },
    { files: /\.(ts|tsx|js|mjs)$|(^|\/)\.env\.example$/, except: /^(structure\.config|tests\/harness\/)/, pattern: /NEXT_PUBLIC_[A-Z0-9_]*(KEY|SECRET|TOKEN)/, message: '클라이언트 노출 비밀 환경 변수' },
  ],
  // core 모듈마다 <module>.test.ts. 진입 index·공유 types·테스트 파일은 뺀다.
  pairedTests: [{ dir: CORE, skip: /(^|\/)(index|types)\.ts$|\.test\.ts$/ }],
  // 로컬 전용 금칙어 목록(gitignore). 추적 파일과 새 파일에 들어 있으면 실패한다.
  privateTermsFile: '.private-terms',
  // 문서 본문의 인라인 코드 경로가 실제로 있는지 검사한다.
  inlinePaths: true,
};
