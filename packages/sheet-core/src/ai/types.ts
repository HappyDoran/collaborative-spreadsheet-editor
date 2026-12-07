import type { CellAddress, CellRange } from "../address";

// 서버 라우트와 브라우저가 함께 쓰는 AI 편집 계약 (DESIGN.md 13절).

// AI가 바꿀 수 있는 곳. null = 시트 전체.
export type AiScope = CellRange | null;

// 모델 출력 배열의 항목 하나. reply는 설명, edit는 셀 하나의 새 값.
export type AiItem = { kind: "reply" | "edit"; cell: string; text: string };

export type AiErrorCode =
  | "network" // 브라우저 ↔ 서버 연결 끊김
  | "timeout" // 일정 시간 아무것도 오지 않음
  | "invalid" // 모델이 형식에 맞지 않게 답함
  | "rate" // 요청이 몰림(OpenAI 쪽, 또는 이 서버의 분당 한도 — 곧 풀린다)
  | "limited" // 이 서버의 IP별 하루 한도 도달 — 다시 시도해도 곧 풀리지 않는다
  | "too_large" // 요청 크기 상한 초과
  | "quota" // 사용 한도(선불 크레딧) 소진
  | "config" // 키 없음·권한 부족
  | "upstream"; // 그 밖의 AI 서비스 오류

// 서버 → 브라우저 NDJSON 한 줄
export type AiStreamEvent =
  | { type: "reply"; text: string }
  | { type: "edit"; cell: string; value: string }
  | { type: "done" }
  | { type: "error"; code: AiErrorCode };

// 이전 대화 한 턴 — 후속 지시("아니, C열로")가 앞 맥락을 알게 한다
export type AiTurn = { role: "user" | "ai"; text: string };

export type AiRequestBody = {
  instruction: string;
  history?: AiTurn[]; // 직전 대화, 오래된 것부터. 서버가 recentTurns로 개수·길이를 자른다
  scope: AiScope;
  context: string; // sheetContext() 결과
  mock?: boolean; // 가짜 응답 모드 (디버깅·자동 테스트)
  model?: string; // 고른 모델 — 서버가 허용 목록(models.ts)으로 검증한다
};

export type ProposedEdit = { addr: CellAddress; before: string; after: string };
