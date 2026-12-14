export function onRouterTransitionStart() {
  window.dispatchEvent(new Event("cafe:navigation-start"));
}
