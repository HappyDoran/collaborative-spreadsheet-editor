---
title: 저장소 작업 규범
kind: rule
last_verified: 2026-12-06
---

# Collaborative Sheet

브라우저 탭 간 실시간 공동 편집(Yjs)과 LLM 편집 제안을 지원하는 웹 스프레드시트. 백로그 M1~M5 완료, Vercel 배포본 공개(주소는 README). pnpm workspace: 도메인 로직 `packages/sheet-core`(`@sheet/core`), Next.js 앱 `apps/web`(`@sheet/web`).

이 문서는 저장소 규칙의 도구 중립 진입점이며 규칙 본문은 아래 소유 문서가 가진다. `CLAUDE.md`는 이 파일의 symlink이고 Claude skill·agent도 `.codex/` canonical 파일의 symlink다. 본문을 복사하지 않는다.

## 권위 순서 (충돌 시 위가 이긴다)

1. 실행 가능한 계약: 소스 코드, 설정(`package.json`·`mise.toml`·`tsconfig.json`), 구조 검사(`scripts/check-structure.mjs` + `structure.config.mjs`), 커밋 검사(`scripts/check-commit.mjs`), 테스트. 문서가 코드와 다르면 코드가 현재 사실이고 문서를 고친다.
2. `TECH_RULES.md`: 고정 스택, workspace 책임, 상태 소유권·좌표·동기화·AI 규약, 구현 금지.
3. 아래 문서 맵의 소유 문서.
4. 이 문서의 절대 금지와 작업 흐름.

요구는 `docs/spec/requirements.md`가 정하며 코드가 요구와 다르면 요구를 낮추지 않고 `docs/spec/gap-analysis.md`에 구현 차이로 남긴다. 계약을 바꾸면 코드와 소유 문서를 같은 변경에서 함께 바꾼다.

## 문서 맵 (사실 하나당 소유 문서 하나)

| 사실 | 소유 문서 | 갱신을 유발하는 변경 |
|---|---|---|
| 요구사항 번호(T·E·C·A·X·D)·해석 | [requirements.md](docs/spec/requirements.md) | 원문 개정, 해석 변경 |
| 요구사항 대비 현재 상태·백로그·미결 결정 | [gap-analysis.md](docs/spec/gap-analysis.md) | 단계 착수·완료, 결정 확정, 재점검 |
| 고정 스택·버전, workspace 책임·의존 경계, 상태 소유권, 좌표·동기화·AI 규약, 구현 금지 | [TECH_RULES.md](TECH_RULES.md) | 의존성 추가·버전 변경, workspace 추가, 규약 변경, 금지 패턴 |
| 서비스 소개·주요 기능, 배포 주소·체험 순서, 로컬 실행 명령, 결정·네트워크 확장 요약(요구사항 D3 필수 절) | [README.md](README.md) | 사용자에게 보이는 기능 변경, 실행 명령 변경, 개발 문서의 결정·확장 설계 변경 |
| 코드 읽는 순서, 공동 편집×AI 결정 상세, 주요 의사결정 표, 네트워크 확장 설계, 검증 명령, 개발 방식 | [개발 문서](docs/DEVELOPMENT.md) | 결정·확장 설계 변경, script·검증 명령 변경 |
| 설계 판단 근거(패키지 분리, 상태 소유권, 동기화 방식, 공동 편집×AI 정책) | [DESIGN.md](DESIGN.md) | 구조 판단 또는 정책 변경 |
| 현재 폴더·파일 책임 스냅샷 | [folder-structure.md](docs/architecture/folder-structure.md) | 파일 추가·이동·삭제 |
| 수동 확인 시나리오(단계·기대 결과, 자동/수동 구분)와 확인 기록 | [manual-scenarios.md](docs/manual-scenarios.md) | 사용자에게 보이는 동작 변경 |
| LLM 활용 기록(도구, 역할 구분, 기각·수정 사례, 핵심 프롬프트, 요구사항 D4) | [LLM_REPORT.md](LLM_REPORT.md) | LLM 제안을 기각·수정한 즉시 |
| 프롬프트 원본 기록(잘 된 것·실패한 것과 이유) | [prompts.md](docs/prompts.md) | 결과가 기대와 크게 달랐던 프롬프트, 재사용할 프롬프트 |
| 다음 세션에 이어서 할 순서(상태는 gap-analysis) | [NEXT_SESSION.md](NEXT_SESSION.md) | 세션 종료 시 다음 할 일 변경 |
| 작업 지원 체계·skill·역할 소유 범위·검사 범위와 한계 | [AI_AGENT_HARNESS.md](docs/AI_AGENT_HARNESS.md) | 진입점·skill·역할·검사 흐름 변경 |
| 구조적 결정의 이유와 검증 결과 | Git 커밋 본문 | 구조 규칙 도입, 예외 승인, 동작 변경 |

새 문서는 `sheet-doc-policy`를 통과한 뒤에만 만들고 이 표에 한 줄 추가한다. 절차 규칙은 `.codex/skills/sheet-<name>/SKILL.md`, 역할별 공통 행동은 `.codex/agents/sheet-<역할>.md`가 소유한다(목록은 `docs/AI_AGENT_HARNESS.md`).

## 작업 유형별 필독

| 작업 | 시작 전 읽는 것 |
|---|---|
| 모든 코드 변경 | TECH_RULES.md, `sheet-testing` |
| 파일·workspace 배치, 의존 변경, 리팩토링 | `sheet-structure`, docs/architecture/folder-structure.md |
| 동기화·awareness·undo 변경 | TECH_RULES.md 상태 소유권·동기화 절, DESIGN.md |
| AI 편집 흐름 변경 | TECH_RULES.md AI 절, DESIGN.md 공동 편집×AI 정책 |
| 문서·skill·agent 변경 | docs/AI_AGENT_HARNESS.md, `sheet-doc-policy` |
| 요구사항 원문·개정본 수령 | `sheet-spec-intake` |
| 기능 착수·완료, 다음 작업 선택 | docs/spec/gap-analysis.md, `sheet-backlog` |
| 역할을 지정받은 작업 | `.codex/agents/sheet-<역할>.md`, docs/AI_AGENT_HARNESS.md 역할 표 |
| 여러 역할로 나누는 작업 | `sheet-parallel` |
| 완료 전 / 커밋·푸시 | `sheet-review` / `sheet-commit` |

## 절대 금지

- 검증하지 않은 결과를 통과로, 가짜 응답을 실제 AI 연동으로 보고하지 않는다. 탭 간 동기화·awareness·AI 스트리밍은 브라우저 다중 탭 확인 없이는 "미검증"이다.
- 비밀정보·요구사항 원문·개인 식별 정보(이름, 이메일, 사진)·로컬 DB를 커밋하거나 클라이언트 번들·로그·URL에 노출하지 않는다. API 키는 서버 라우트의 환경 변수로만 읽고 `NEXT_PUBLIC_*`에 넣지 않는다. 로컬 금칙어 목록 `.private-terms`(gitignore)는 구조 검사가 읽는다.
- 파일·브랜치 삭제, 이력 재작성(`push --force`, `reset --hard`), 원격 리소스(배포·외부 서비스 설정) 변경은 사용자 승인 없이 하지 않는다.
- 빈 문서·TBD 자리 문서를 만들지 않는다.
- 문서와 사용자 문구는 한국어로 쓴다. 코드 식별자·프레임워크 용어는 원문을 유지한다.
- LLM 제안을 기각·수정한 사례를 몰아 쓰지 않는다. 발생 즉시 `LLM_REPORT.md`에 추가한다.
- 커밋 메시지에 `Co-Authored-By`, `Claude-Session` 등 AI 트레일러를 넣지 않는다. 작성 주체는 제목의 `[llm]`/`[human]`/`[llm+human]` 태그로만 표기한다(`sheet-commit`).

## 로컬 함정

로컬 실행 명령의 기준은 `README.md`, 검증 명령의 기준은 `docs/DEVELOPMENT.md`.

- Node·pnpm 버전은 `mise.toml`이 정본이다(`.node-version`은 CI용 같은 값). 셸에 nvm 등 다른 Node가 PATH 앞에 있으면 `mise exec`로도 mise 버전이 가려진다. 명령 전 `node -v`가 `mise.toml`과 같은지 확인한다. 다르면 Vitest가 `node:util`의 `styleText` 없음으로 시작조차 못 한다.
- `@sheet/core`는 빌드 산출물 없이 TS 소스로 소비된다(`transpilePackages`). core에 빌드 단계를 추가하지 않는다.
- 탭 간 동기화는 같은 브라우저·같은 origin에서만 성립한다. `localhost`와 `127.0.0.1`은 다른 origin이다.

## 작업 흐름

1. 작업 범위와 완료 조건을 확인한다. 동작 변경인지, 구조 변경인지, 정책(공동 편집×AI) 변경인지, 다중 탭 확인이 필요한지 나눈다.
   기능 작업은 docs/spec/gap-analysis.md의 가장 앞선 미완료 단계에서 시작하고 끝나면 상태를 갱신한다.
2. 변경 범위의 소유 문서만 읽고 실제 코드·설정으로 현재 상태를 확인한다.
3. 코드와 소유 문서를 함께 바꾸고 frontmatter의 `last_verified`를 갱신한다. 런타임 동작이 바뀌면 다중 탭 확인 결과를 `docs/manual-scenarios.md` 확인 기록에 남긴다.
4. docs/DEVELOPMENT.md의 검증을 실행하고 `sheet-review`를 적용한다.
5. 완료 보고와 커밋 본문에 실행한 검증과 실행하지 못한 검증을 구분해 적는다. 커밋은 `sheet-commit` 규칙(제목 작성 주체 태그)을 따른다.
6. 세션을 끝낼 때 NEXT_SESSION.md에 다음 순서만 남기고 끝낸 항목은 지운다.
