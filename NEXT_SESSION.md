---
title: 다음 세션 할 일
kind: handoff
last_verified: 2026-12-06
---

# 다음 세션 할 일

다음 세션에서 이어서 할 순서만 적는다. 단계별 상태와 완료 기준은 `docs/spec/gap-analysis.md`가 가지므로, 끝낸 항목은 그 문서에 기록하고 이 문서에서는 지운다.

## 지금 쓰는 방식

- 배포는 Vercel CLI로 한다(주소·체험 순서는 `README.md`). AI 키는 운영 환경 변수에만 있다.
- Node·pnpm은 `mise.toml`이 고정한다(Node 24.22.1, CI는 같은 값의 `.node-version`). 명령 전 `node -v`를 확인한다.
- `pnpm install` 때 `prepare`가 Git hooks(`.githooks/`)를 연결한다. pre-commit은 구조 검사와 harness 테스트, commit-msg는 `.codex/skills/sheet-commit/SKILL.md`의 제목 태그·본문·트레일러 규칙을 검사한다. push·PR마다 CI(`.github/workflows/validate.yml`)가 `pnpm check`와 E2E를 다시 돌린다.

## 남은 일

### A. 사용자가 직접 확인 (화면·실제 계정·기기가 필요)

1. 이 저장소의 다른 작업 사본이 있으면 그곳에서 `pnpm install`을 한 번 실행해 hooks와 루트 `typescript`(구조 검사가 씀)를 받는다. `git config core.hooksPath`가 `.githooks`이면 된다.
2. GitHub Actions 첫 실행(검증 워크플로)이 통과하는지 저장소 Actions 탭에서 본다.

### B. 다음 세션에서 에이전트가 할 일

1. 백로그 M1~M5는 모두 완료 상태다(`docs/spec/gap-analysis.md` 2절). 새 요구사항이나 개정본이 오면 `.codex/skills/sheet-spec-intake/SKILL.md`부터 시작한다.
