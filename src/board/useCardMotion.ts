import { useLayoutEffect, useRef } from "react";
import type { Task } from "./domain";

// Offsets stay relative to the lane, so a scrolled column never jumps when
// its cards change order. A new card already has a short CSS entrance.
export function useCardMotion(tasks: Task[], mode: string) {
  const list = useRef<HTMLDivElement>(null);
  const last = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    last.current.clear();
  }, [mode]);

  useLayoutEffect(() => {
    const node = list.current;
    if (!node || tasks.length > 100 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      last.current.clear();
      return;
    }

    const previous = last.current;
    const positions = new Map<string, number>();
    const moves: [HTMLElement, number][] = [];
    for (const card of node.querySelectorAll<HTMLElement>(":scope > [data-task]")) {
      const id = card.dataset.task!;
      const top = card.offsetTop;
      const delta = (previous.get(id) ?? top) - top;
      positions.set(id, top);
      if (delta && Math.abs(delta) <= node.clientHeight) moves.push([card, delta]);
    }
    last.current = positions;
    const animations = moves.map(([card, delta]) =>
      card.animate([{ transform: "translateY(" + delta + "px)" }, { transform: "translateY(0)" }], {
        duration: 280,
        easing: "cubic-bezier(.2, .75, .2, 1)",
      }),
    );
    return () => animations.forEach((animation) => animation.cancel());
  }, [tasks, mode]);

  return list;
}
