const TABS_AT_ONCE = 4;
const POLL_MS = 500;
const SETTLE_MS = 1500;    // Extra time once an icon shows, so the browser can save it.
const NO_ICON_MS = 8000;   // How long a loaded page gets to show an icon.
const TIMEOUT_MS = 30000;  // Give up on a page after this.

const $ = id => document.getElementById(id);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const openTabs = new Set();
let folders = [];
let stopped = false;

function collect(node, depth) {
  const children = node.children || [];
  const bookmarks = children.filter(c => /^https?:/i.test(c.url || ""));
  if (bookmarks.length) folders.push({ title: node.title || "Bookmarks", depth, bookmarks });
  for (const child of children) if (child.children) collect(child, depth + 1);
}

function showFolders() {
  $("folders").replaceChildren(...folders.map(folder => {
    const label = document.createElement("label");
    label.style.paddingLeft = `${Math.max(0, folder.depth - 1) * 20}px`;
    folder.box = document.createElement("input");
    folder.box.type = "checkbox";
    folder.box.checked = true;
    folder.box.addEventListener("change", showCount);
    label.append(folder.box, ` ${folder.title} (${folder.bookmarks.length})`);
    return label;
  }));
}

function selected() {
  const byUrl = new Map();
  for (const folder of folders)
    if (folder.box.checked) for (const b of folder.bookmarks) byUrl.set(b.url, b);
  return [...byUrl.values()];
}

function showCount() {
  const count = selected().length;
  $("status").textContent = `${count} page${count === 1 ? "" : "s"} selected.`;
  $("start").disabled = count === 0;
}

async function closeTab(id) {
  if (!openTabs.delete(id)) return;
  try { await browser.tabs.remove(id); } catch { /* It was closed already. */ }
}

// Resolves to whether the page showed an icon.
async function visit(url) {
  let id;
  try {
    id = (await browser.tabs.create({ url, active: false })).id;
    openTabs.add(id);
    browser.tabs.update(id, { muted: true }).catch(() => {});
    const started = Date.now();
    let loadedAt = 0;
    while (!stopped && Date.now() - started < TIMEOUT_MS) {
      await sleep(POLL_MS);
      const tab = await browser.tabs.get(id);
      const isPage = /^https?:/i.test(tab.url || "");
      if (isPage && tab.favIconUrl) {
        await sleep(SETTLE_MS);
        return true;
      }
      if (isPage && tab.status === "complete") {
        loadedAt ||= Date.now();
        if (Date.now() - loadedAt > NO_ICON_MS) return false;
      } else {
        loadedAt = 0;
      }
    }
    return false;
  } catch {
    return false;
  } finally {
    if (id !== undefined) await closeTab(id);
  }
}

function setRunning(running) {
  for (const id of ["start", "all", "none"]) $(id).disabled = running;
  for (const folder of folders) folder.box.disabled = running;
  $("stop").disabled = !running;
}

async function run() {
  const queue = selected();
  const total = queue.length;
  let done = 0, found = 0;
  stopped = false;
  setRunning(true);
  $("missed").hidden = true;
  $("missed-list").replaceChildren();
  $("progress").max = total;
  $("progress").value = 0;
  $("status").textContent = `0 of ${total} done`;

  async function worker() {
    while (!stopped && queue.length) {
      const bookmark = queue.shift();
      const ok = await visit(bookmark.url);
      if (stopped && !ok) return;
      done++;
      if (ok) found++;
      else {
        const link = document.createElement("a");
        link.href = bookmark.url;
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = bookmark.title || bookmark.url;
        const item = document.createElement("li");
        item.append(link);
        $("missed-list").append(item);
        $("missed").hidden = false;
      }
      $("progress").value = done;
      $("status").textContent = `${done} of ${total} done, ${found} with icons`;
    }
  }
  await Promise.all(Array.from({ length: TABS_AT_ONCE }, worker));
  setRunning(false);
  $("status").textContent = `${stopped ? "Stopped" : "Finished"}: ${found} of ${total} pages showed an icon.`;
}

$("start").addEventListener("click", run);
$("stop").addEventListener("click", () => {
  stopped = true;
  $("stop").disabled = true;
  for (const id of [...openTabs]) closeTab(id);
});
for (const [id, checked] of [["all", true], ["none", false]])
  $(id).addEventListener("click", () => {
    for (const folder of folders) folder.box.checked = checked;
    showCount();
  });

(async () => {
  try {
    for (const root of await browser.bookmarks.getTree()) collect(root, 0);
    showFolders();
    showCount();
  } catch (error) {
    $("status").textContent = `Couldn't read bookmarks: ${error.message}`;
    $("start").disabled = true;
  }
})();
