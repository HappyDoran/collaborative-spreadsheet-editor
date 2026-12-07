"use client";

import { cellKey, isCovered, isOneCell, judgeEdit, sheetContext, staleEdits, type AiScope, type CellAddress, type CellRange, type ProposedEdit } from "@sheet/core";
import { useEffect, useMemo, useRef } from "react";
import { AbortedByUser, streamAiEdit } from "@/ai/streamAiEdit";
import { appendAiText, endRun, pushMessage, rateLimited, useAiStore } from "@/stores/aiStore";
import { selectedRange, useSelectionStore } from "@/stores/selectionStore";
import type { SheetActions } from "./useSheet";

// 지금 선택과 대상 설정으로 AI 대상 범위를 정한다. auto: 여러 칸이면 그 범위, 한 칸이면 시트 전체.
// 병합 칸 하나만 골랐으면 한 칸으로 본다.
export function resolveScope(mode: "auto" | "selection" | "sheet", merges: CellRange[]): AiScope {
  const range = selectedRange(useSelectionStore.getState(), merges);
  if (mode === "sheet" || (mode === "auto" && isOneCell(range, merges))) return null;
  return range;
}

const sameCell = (a: CellAddress, b: CellAddress) => a.row === b.row && a.col === b.col;

// 같은 셀이 다시 오면 나중 제안으로 바꾼다
function upsert(edits: ProposedEdit[], edit: ProposedEdit) {
  const i = edits.findIndex((e) => sameCell(e.addr, edit.addr));
  return i < 0 ? [...edits, edit] : edits.map((e, j) => (j === i ? edit : e));
}

// AI 편집 흐름: 보내기 → 받기(셀 판정) → 검토 → 적용·버리기 (DESIGN.md 13절)
export function useAiEdit(actions: SheetActions) {
  const controller = useRef<AbortController | null>(null);
  // 새로고침·이동으로 페이지를 떠나는 중. 그때 끊긴 요청은 실패가 아니다 — 상태를 그대로 두면
  // 다음 로드에서 "새로고침으로 생성이 멈췄어요."로 정리된다 (stores/aiStore의 merge).
  const leaving = useRef(false);

  // 이 탭에 남겨 둔 제안·대화를 읽어 온다 (새로고침해도 검토를 이어 갈 수 있게).
  useEffect(() => {
    void useAiStore.persist.rehydrate();
    const markLeaving = () => (leaving.current = true);
    window.addEventListener("beforeunload", markLeaving);
    window.addEventListener("pagehide", markLeaving);
    return () => {
      window.removeEventListener("beforeunload", markLeaving);
      window.removeEventListener("pagehide", markLeaving);
      controller.current?.abort();
    };
  }, []);

  return useMemo(() => {
    const read = (addr: CellAddress) => actions.read(addr)?.value ?? "";
    const state = useAiStore.getState;

    const finish = () => {
      const { edits, excluded, scope } = state();
      if (excluded) {
        pushMessage({
          role: "notice",
          text: scope
            ? `대상 범위 밖이거나 주소가 잘못된 제안 ${excluded}개는 제외했어요.`
            : `주소가 잘못된 제안 ${excluded}개는 제외했어요.`,
        });
      }
      if (edits.length) useAiStore.setState({ status: "review" });
      else {
        pushMessage({ role: "notice", text: "AI는 셀을 바꾸지 않았어요." });
        endRun();
      }
    };

    // scope를 주면(다시 시도) 그 범위로, 아니면 지금 선택으로 정한다
    const send = async (input: string, scope = resolveScope(state().scopeMode, actions.merges())) => {
      const instruction = input.trim();
      if (!instruction || state().status !== "idle" || rateLimited()) return;
      // 요청 순간의 값을 컨텍스트를 만들며 함께 기록한다 — AI가 보고 계산한 값이자
      // X1(원래 값이 바뀜) 판정의 기준 (DESIGN.md 15절). 빈 칸은 기록하지 않으므로 없으면 "".
      const snapshot = new Map<string, string>();
      const context = sheetContext((addr) => {
        const value = read(addr);
        if (value !== "") snapshot.set(cellKey(addr), value);
        return value;
      }, scope);
      const readAtSend = (addr: CellAddress) => snapshot.get(cellKey(addr)) ?? "";
      // 이전 대화 — "아니, C열로" 같은 후속 지시가 앞 맥락을 알게 (서버가 최근 몇 턴만 남긴다)
      const history = state().messages.flatMap((m) =>
        m.role === "user" || m.role === "ai" ? [{ role: m.role, text: m.text }] : [],
      );
      pushMessage({ role: "user", text: instruction });
      useAiStore.setState({ status: "reading", scope, edits: [], excluded: 0, lastInstruction: instruction, lastScope: scope });

      const ctrl = new AbortController();
      controller.current = ctrl;
      try {
        await streamAiEdit(
          { instruction, history, scope, context, mock: state().mock, model: state().model },
          {
            signal: ctrl.signal,
            onEvent: (event) => {
              if (event.type === "reply") appendAiText(event.text);
              else if (event.type === "edit") {
                const verdict = judgeEdit(event.cell, event.value, scope, readAtSend);
                // 병합에 가려진 칸은 보이지 않으므로 대상 밖처럼 뺀다
                if (verdict.ok && !isCovered(actions.merges(), verdict.edit.addr)) {
                  useAiStore.setState((s) => ({ status: "streaming", edits: upsert(s.edits, verdict.edit) }));
                } else if (verdict.ok) useAiStore.setState((s) => ({ excluded: s.excluded + 1 }));
                else if (verdict.reason !== "unchanged") useAiStore.setState((s) => ({ excluded: s.excluded + 1 }));
              } else if (event.type === "done") finish();
              else if (!leaving.current) {
                const retryAt = "retryAfter" in event && event.retryAfter ? Date.now() + event.retryAfter * 1000 : undefined;
                pushMessage({ role: "error", code: event.code, retryAt });
                endRun();
              }
            },
          },
        );
      } catch (error) {
        if (!(error instanceof AbortedByUser)) {
          endRun(); // 버그로 끝나도 패널이 생성 중에 멈춰 있지 않게
          throw error;
        }
        if (leaving.current) return;
        pushMessage({ role: "notice", text: "생성을 멈췄어요. 시트는 바뀌지 않았어요." });
        endRun();
      } finally {
        controller.current = null;
      }
    };

    return {
      send,
      target: (mode: "auto" | "selection" | "sheet") => resolveScope(mode, actions.merges()),
      stop: () => controller.current?.abort(),
      // 실패한 요청과 같은 범위로 — 그 사이 선택을 옮겨도 대상이 바뀌지 않는다
      retry: () => void send(state().lastInstruction, state().lastScope),
      // 제안 전체를 한 번에 결정한다 (DESIGN.md 13절). 적용은 transaction 하나 = 실행 취소 한 번 (A5).
      // 요청 뒤 원래 값이 바뀐 칸은 건너뛴다 — 사람의 최신 편집이 AI 제안보다 우선 (X1, DESIGN.md 15절).
      apply: () => {
        const { edits } = state();
        const stale = new Set(staleEdits(edits, read));
        const fresh = edits.filter((e) => !stale.has(e));
        if (!fresh.length) {
          pushMessage({ role: "notice", text: "모든 칸의 원래 값이 바뀌어 적용할 칸이 없어요. 지금 값으로 다시 요청해 주세요." });
          return;
        }
        actions.setValues(fresh.map(({ addr, after }) => ({ addr, value: after })));
        const skipped = stale.size ? ` 원래 값이 바뀐 ${stale.size}칸은 건너뛰었어요.` : "";
        pushMessage({ role: "notice", text: `${fresh.length}개 셀에 적용했어요.${skipped} ⌘Z로 한 번에 되돌릴 수 있어요.` });
        endRun();
      },
      discard: () => {
        pushMessage({ role: "notice", text: "제안을 버렸어요." });
        endRun();
      },
    };
  }, [actions]);
}

export type AiCommands = ReturnType<typeof useAiEdit>;
