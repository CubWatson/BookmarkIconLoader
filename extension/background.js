function openLoader() {
  browser.tabs.create({ url: browser.runtime.getURL("loader.html") });
}
browser.browserAction.onClicked.addListener(openLoader);
// Opens the page right after installing or updating, so there is no need to hunt for the button.
browser.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install" || reason === "update") openLoader();
});
