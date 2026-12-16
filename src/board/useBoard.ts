import { useCallback, useEffect, useRef, useState } from "react";
import { KanbanBoard } from "./domain";
import { createSeedBoard } from "./seed";
import { LocalStorageBoardRepository, type BoardRepository } from "./storage";

function initialState(): { repository: BoardRepository | null; board: KanbanBoard; fresh: boolean } {
  try {
    const repository = new LocalStorageBoardRepository(window.localStorage);
    const stored = repository.load();
    return { repository, board: stored ?? new KanbanBoard(createSeedBoard()), fresh: !stored };
  } catch {
    // Keep unreadable data intact. Continue working in memory without overwriting it.
    return { repository: null, board: new KanbanBoard(createSeedBoard()), fresh: false };
  }
}

interface Notice {
  message: string;
  undo: boolean;
}

export function useBoard() {
  const [initial] = useState(initialState);
  const [board, setBoard] = useState(initial.board);
  const [saved, setSaved] = useState(Boolean(initial.repository));
  const [notice, setNotice] = useState<Notice | null>(null);
  const [celebration, setCelebration] = useState(0);
  const history = useRef({ current: initial.board, past: [] as KanbanBoard[], future: [] as KanbanBoard[] });

  const save = useCallback(
    (value: KanbanBoard) => {
      if (!initial.repository) return;
      try {
        initial.repository.save(value);
        setSaved(true);
      } catch {
        setSaved(false);
      }
    },
    [initial],
  );

  useEffect(() => {
    if (initial.fresh) save(initial.board);
  }, [initial, save]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 5500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const publish = useCallback(
    (next: KanbanBoard, message: string, undo: boolean) => {
      history.current.current = next;
      setBoard(next);
      save(next);
      setNotice(message ? { message, undo } : null);
    },
    [save],
  );

  const commit = useCallback(
    (message: string, mutate: (draft: KanbanBoard) => void) => {
      const { current, past, future } = history.current;
      const next = current.copy();
      mutate(next);
      past.push(current);
      if (past.length > 40) past.shift();
      future.length = 0;
      if (next.doneColumnId === current.doneColumnId && next.completed > current.completed) {
        setCelebration((value) => value + 1);
      }
      publish(next, message, true);
    },
    [publish],
  );

  const travel = useCallback(
    (direction: "past" | "future") => {
      const state = history.current;
      const next = state[direction].pop();
      if (!next) return;
      const undo = direction === "past";
      state[undo ? "future" : "past"].push(state.current);
      publish(next, undo ? "آخرین تغییر لغو شد." : "تغییر دوباره اعمال شد.", !undo);
    },
    [publish],
  );

  return {
    board,
    commit,
    saved,
    celebration,
    notice,
    setNotice,
    undo: () => travel("past"),
    redo: () => travel("future"),
    canUndo: Boolean(history.current.past.length),
    canRedo: Boolean(history.current.future.length),
  };
}

export type BoardController = ReturnType<typeof useBoard>;
