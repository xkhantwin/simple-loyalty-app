// Keep the public route and Firebase account lookup in sync.
if (/^\/member\/?$/.test(location.pathname)) {
  history.replaceState(null, "", "/" + location.search + location.hash);
}
export const isWallet = !/^\/admin\/?$/.test(location.pathname);
