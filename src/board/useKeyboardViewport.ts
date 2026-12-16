import { useEffect } from "react";

// Mobile Safari and Chromium can pan the visual viewport while the page
// behind the keyboard stays full height. Leave pinch zoom to the browser.
export function useKeyboardViewport() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;
    let frame = 0;
    function reset() {
      root.removeAttribute("data-keyboard");
      root.style.removeProperty("--screen-height");
      root.style.removeProperty("--screen-offset");
    }
    const adjust = () => {
      cancelAnimationFrame(frame);
      if (viewport.scale !== 1 || window.innerHeight - viewport.height < 100) {
        reset();
        return;
      }
      root.setAttribute("data-keyboard", "");
      root.style.setProperty("--screen-height", viewport.height + "px");
      root.style.setProperty("--screen-offset", viewport.offsetTop + "px");
      frame = requestAnimationFrame(() => {
        const focused = document.activeElement;
        if (focused?.matches("input, textarea"))
          focused.scrollIntoView({ block: "nearest", inline: "nearest" });
      });
    };
    viewport.addEventListener("resize", adjust);
    viewport.addEventListener("scroll", adjust);
    return () => {
      viewport.removeEventListener("resize", adjust);
      viewport.removeEventListener("scroll", adjust);
      cancelAnimationFrame(frame);
      reset();
    };
  }, []);
}
