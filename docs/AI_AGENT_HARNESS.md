---
title: AI Agent 작업 지원 체계
kind: design
last_verified: 2026-12-06
---

# AI Agent 작업 지원 체계

Agent가 과거 대화 없이 작업을 시작해 사실을 찾고, 변경을 검증하고, 근거를 남기게 하는 장치의 설계와 자동 검증 범위를 소유한다. 다른 사실은 AGENTS.md 문서 맵의 소유자가 가진다. Claude Code와 Codex 둘 다 같은 본문을 읽는다.

```
AGENTS.md (= CLAUDE.md)  →  작업 범위·완료 조건 확인 (docs/spec/gap-analysis.md)  →  소유 문서 선택
  →  실제 코드·설정 확인  →  작업 유형별 skill 적용  →  코드·소유 문서 변경
  →  docs/DEVELOPMENT.md 검증 + 다중 탭 확인  →  LLM 기각·수정 사례를 LLM_REPORT.md에 즉시 기록
  →  sheet-review  →  커밋 본문에 이유·검증 보존 (hooks가 구조 검사와 커밋 규칙 검사)  →  NEXT_SESSION.md  →  다음 세션
```

## 도입 배경

구현의 대부분을 Agent에게 맡기면 다음 위험이 생긴다. 이 프로젝트의 코드 품질 기준(코드를 이해하고 설명할 수 있는가, 중복·복잡도를 걷어냈는가)과 정면으로 부딪히는 위험이다.

- **자신 있게 틀리는 영역**: 셀 좌표 off-by-one, 역방향 드래그 범위, `Y.UndoManager`의 origin 추적(남의 변경까지 되돌림), awareness 정리, AI 취소가 서버까지 전파되지 않음. 규약을 문서로 고정하지 않으면 세션마다 같은 실수를 반복한다.
- **상태 공급원 증식**: Agent는 편한 위치에 상태를 만든다. 셀 값이 Zustand와 `Y.Doc` 양쪽에 생기면 탭 간 불일치가 구조적으로 발생한다.
- **설명할 수 없는 코드**: 생성된 코드의 출처와 판단 근거가 남지 않으면 리뷰에서 "왜 이렇게 했는가"에 답할 수 없다.
- **검증 착시**: "빌드됨"과 "두 탭에서 동작함"은 다르다. 구분해 보고하지 않으면 미검증 동작이 완료로 기록된다.
- **문서 충돌**: 규약·명령·설계 근거·LLM 기록이 한 파일에 섞이면 일부만 갱신되어 서로 모순된다.

그래서 진입점은 짧은 라우터로 두고, 사실 하나에 소유 문서 하나, 규약(`TECH_RULES.md`)·근거(`DESIGN.md`)·절차(skill)를 분리하며, 기계적으로 판정 가능한 규칙은 검사 설정으로 옮긴다. 구조적 결정의 과거 이유는 커밋 본문이, LLM 기각·수정 이력은 `LLM_REPORT.md`가, 작성 주체는 커밋 제목 태그가 소유한다.

## 진입점과 skill

진입점은 AGENTS.md다. skill은 `.codex/skills/<name>/SKILL.md`, 역할 정의는 `.codex/agents/<name>.md`가 canonical이며 `.claude/` 아래는 symlink만 둔다. 루트 규범 문서(AGENTS.md, TECH_RULES.md, NEXT_SESSION.md, DESIGN.md)와 `docs/` 아래 문서는 `title`, `kind`(`rule|design|spec|guide|runbook|snapshot|history|handoff`), `last_verified` frontmatter를 둔다. README.md·LLM_REPORT.md처럼 사람이 먼저 읽는 산출 문서는 frontmatter를 두지 않는다.

| skill | 적용 시점 |
|---|---|
| sheet-structure | 파일·workspace 배치, 의존 변경 (이 저장소의 계층 표·이름 규칙 포함) |
| sheet-doc-policy | 문서·skill·agent 생성·변경 |
| sheet-testing | 동작·계약·신뢰 경계 변경 (core 테스트 필수 대상, 다중 탭 매트릭스) |
| sheet-review | 완료 전, 리뷰 요청 |
| sheet-commit | 커밋·푸시 (제목 작성 주체 태그, AI 트레일러 금지) |
| sheet-spec-intake | 요구사항 원문·개정본 수령 |
| sheet-backlog | 기능 착수·완료, 다음 작업 선택 |
| sheet-parallel | 여러 역할로 나누는 작업, 병렬 실행·병합 |

## 역할과 소유 범위

혼자 진행하며 작업을 역할 관점으로 나눈다. 역할의 공통 행동은 `.codex/agents/sheet-<역할>.md`가 소유하고, 이 표는 각 역할이 쓸 수 있는 경로를 소유한다. 표 밖 경로가 필요하면 소유 역할에 요청한다. 실행 방식과 병합은 sheet-parallel을 따른다.

| 역할 | agent | 쓰기 범위 | 주 입력 |
|---|---|---|---|
| 기획(사업 포함) | sheet-planner | `docs/spec/requirements.md`, `docs/spec/gap-analysis.md` | 사용자 결정, 시장·경쟁 조사 |
| 디자인 | sheet-designer | `apps/web/src/app/globals.css`, `apps/web/src/components/*.tsx`의 styled 정의 (디자인 시스템 패키지 없음) | 요구사항의 화면·흐름, `DESIGN.md` 5·10절 |
| 프론트엔드 | sheet-frontend | `apps/web/src/components/`, `apps/web/src/hooks/`, `apps/web/src/stores/`, `apps/web/src/ai/`, `apps/web/src/app/`(`api/` 제외), `apps/web/e2e/` | 완료 조건, core 공개 API |
| 백엔드 | sheet-backend | `packages/sheet-core/src/`(아래 프롬프트 파일 제외), `apps/web/src/collab/`, `apps/web/src/app/api/ai/route.ts` | 요구사항, `TECH_RULES.md` |
| AI 프롬프트 | sheet-prompt-engineer | `apps/web/src/app/api/ai/prompt.ts`, `packages/sheet-core/src/ai/context.ts`·`models.ts`와 각 테스트 | AI 처리 요구, 출력 형식 |

README.md·docs/DEVELOPMENT.md·TECH_RULES.md·DESIGN.md·AGENTS.md·docs/manual-scenarios.md·LLM_REPORT.md·docs/prompts.md·검사 스크립트 같은 공통 파일은 변경한 역할이 자기 사실만 고치고, 겹치는 변경은 병합 담당이 정리한다. 디자인과 프론트는 같은 컴포넌트 파일을 쓰므로 순서대로 진행한다. 아직 없는 경로는 처음 필요해질 때 만든다.

### 사람과 Agent의 분담

| 사람이 소유 | Agent에 위임 |
| --- | --- |
| 상태 소유권, 계층 경계, 문서 스키마, undo·origin 정책 | 정해진 경계 안의 연산·컴포넌트·hooks 구현 |
| 공동 편집×AI 정책(X1~X3)의 선택과 이유 | 정책을 구현하는 코드, 대안 비교 브리핑 |
| 테스트 필수 대상 판정, 다중 탭 확인 | 테스트 케이스 작성, 구조 검사 실행 |
| LLM 제안의 기각·수정 판단 | 기각 사례 기록 초안 |

작성 주체는 커밋 제목의 `[llm]`/`[human]`/`[llm+human]`으로 남기고, `LLM_REPORT.md` 역할 구분 표는 이 로그에서 집계한다.

## 자동 검사와 한계

구조 검사(`scripts/check-structure.mjs`)는 `structure.config.mjs`를 정답으로 읽어 다음을 검사하고, `tests/harness`가 검사 자체의 회귀를 확인한다.

| 범주 | 검사 |
| --- | --- |
| 의존 경계 | workspace 의존 그래프(`apps/web → @sheet/core`), 내부 패키지는 exports로만, workspace 밖 상대 참조 금지, core의 Node 내장 모듈 import 금지 |
| 계층 규칙 (`importRules`·`contentRules`) | core: UI·프레임워크 import와 브라우저 전역 금지, web 별칭 import 금지. `components/`·`stores/`: `yjs` import 금지, `components/`의 `collab/` 직접 참조 금지. `collab/`·`ai/`: React·Zustand·styled-components 금지(`ai/`는 `yjs`도). `collab/` 밖 `BroadcastChannel`·`indexedDB` 금지. `app/api/`: 클라이언트 계층 import 금지 |
| 테스트 배치 | core 모듈마다 `<module>.test.ts`(`pairedTests`, 진입 index·공유 types 제외). 단위 테스트는 apps에 두지 않고 E2E `*.spec.ts`는 `apps/web/e2e/`에만(`forbiddenPaths`) |
| 진입점 | `CLAUDE.md → AGENTS.md`, `.claude/skills`·`.claude/agents` symlink, skill·역할 frontmatter `name`·`description` |
| 문서 | 필수 문서 존재(`requiredFiles`), 규범 문서 frontmatter(`kind` 값 포함), `버전:` 줄을 가진 기획 문서의 기록본 일치, Markdown 상대 링크, 문서 인라인 코드 경로(`*.ts`·`*.tsx`·`*.md`·`*.mjs`·`*.json`·`*.yaml`·`*.toml` 등)의 실제 존재(`inlinePaths`) |
| 비밀·개인정보 | `NEXT_PUBLIC_*KEY*`·`SECRET`·`TOKEN` 환경 변수 금지, 추적 파일에 `.env`·`.private/`·로컬 DB 금지, 로컬 금칙어 목록 `.private-terms`(gitignore)의 단어가 추적·새 파일에 없는지 |

### Git hooks와 CI

`pnpm install` 때 `prepare`(`scripts/install-hooks.mjs`)가 `core.hooksPath`를 `.githooks`로 설정한다(CI 환경·git 작업 트리 밖에서는 건너뜀). pre-commit은 구조 검사와 harness 테스트를, commit-msg는 `scripts/check-commit.mjs`로 sheet-commit의 기계 판정 가능한 규칙(제목 `<type>: <요약> [llm|human|llm+human]`, 비어 있지 않은 본문, `Co-Authored-By`·`Claude-Session` 트레일러 금지)을 검사한다. Merge·Revert·fixup!·squash! 커밋은 건너뛴다. 린트·타입·단위 테스트·빌드는 느려 hook에 넣지 않고 `pnpm check`와 CI(`.github/workflows/validate.yml`: `pnpm check` + Chromium E2E)가 다시 실행한다.

### 한계

- hook은 `--no-verify`로 우회할 수 있다. CI가 push·PR마다 전체 검증을 다시 실행한다.
- 단위 테스트는 core만 대상이다. hooks·collab·컴포넌트는 E2E와 다중 탭 수동 확인에 의존한다.
- 계층 규칙은 import 경로와 정규식 수준이다. 간접 참조, transaction 누락 같은 의미적 위반은 `TECH_RULES.md` 금지 표와 리뷰가 담당한다.
- 문서 경로 검사는 인라인 코드의 확장자 있는 경로만 본다. 폴더 표기와 fenced code block 안은 검사하지 않는다.
- Markdown 본문의 의미·`last_verified`의 진실성·보안의 완전성·역할 쓰기 범위 준수는 검사하지 않으며 `sheet-review` 대상이다.

## 확장 조건

| 후보 | 도입 조건 | 기대 효과 |
| --- | --- | --- |
| ADR | 같은 결정이 두 번 이상 번복 | 대안·rollback 조건 보존 |
| 새 skill (예: 동기화 규약) | `TECH_RULES.md` 한 절이 절차를 포함할 만큼 커질 때 | 규약과 절차 분리 |

후보 도입 시 먼저 기존 소유 문서에 넣을 수 있는지 `sheet-doc-policy`로 판단하고, 새 문서가 필요하면 AGENTS.md 문서 맵에 등록한다.
