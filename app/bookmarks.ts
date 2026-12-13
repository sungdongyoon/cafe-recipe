export function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("bookmark-change", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("bookmark-change", listener);
  };
}

export function bookmarkPrefix(memberId: string) {
  return "bookmark:" + memberId + ":";
}
