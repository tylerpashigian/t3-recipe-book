import { useIntersectionObserver } from "usehooks-ts";

export function useViewportPosition(topInset = 0) {
  const { ref, entry, isIntersecting } = useIntersectionObserver({
    rootMargin: `-${topInset}px 0px 0px 0px`,
  });

  return {
    ref,
    isVisible: isIntersecting,
    isAbove: Boolean(
      entry?.rootBounds &&
        !isIntersecting &&
        entry.boundingClientRect.bottom <= entry.rootBounds.top,
    ),
  };
}
