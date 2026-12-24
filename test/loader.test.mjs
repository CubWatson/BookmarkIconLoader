// Runs the real extension scripts against a small fake browser, with the waits shortened.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = name => readFileSync(new URL(`../extension/${name}`, import.meta.url), "utf8");
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function element() {
  return {
    style: {}, listeners: {}, children: [],
    addEventListener(name, listener) { this.listeners[name] = listener; },
    append(...items) { this.children.push(...items); },
    replaceChildren(...items) { this.children = items; },
  };
}

async function openLoader() {
  const elements = {};
  const $ = id => (elements[id] ??= element());
  const tabs = new Map();
  const seen = { urls: [], mostOpen: 0 };
  const page = title => ({ title, url: `https://ok.example/${title}` });
  const tree = [{ title: "", children: [{ title: "Toolbar", children: [{
    title: "Folder",
    children: [
      ...["1", "2", "3", "4", "5", "6"].map(page),
      { title: "duplicate", url: "https://ok.example/1" },
      { title: "no icon", url: "https://none.example/" },
      { title: "closed", url: "https://closed.example/" },
      { title: "hangs", url: "https://hangs.example/" },
      { title: "bookmarklet", url: "javascript:void 0" },
    ],
  }] }] }];
  const browser = {
    bookmarks: { getTree: async () => tree },
    tabs: {
      async create({ url, active }) {
        assert.equal(active, false);
        const id = seen.urls.push(url);
        tabs.set(id, { url, opened: Date.now() });
        seen.mostOpen = Math.max(seen.mostOpen, tabs.size);
        return { id };
      },
      update: async () => {},
      async get(id) {
        const tab = tabs.get(id);
        if (!tab || tab.url.includes("closed")) throw new Error("No such tab");
        const loading = Date.now() - tab.opened < 20 || tab.url.includes("hangs");
        const favIconUrl = !loading && tab.url.includes("ok.") ? "icon" : undefined;
        return { id, url: tab.url, status: loading ? "loading" : "complete", favIconUrl };
      },
      async remove(id) { if (!tabs.delete(id)) throw new Error("No such tab"); },
    },
  };
  const source = read("loader.js").replace(/_MS = (\d+)/g, (_, ms) => `_MS = ${ms / 50}`);
  vm.runInNewContext(source, {
    browser, document: { getElementById: $, createElement: element }, setTimeout, Date,
  });
  await sleep(20);
  return { $, tabs, seen };
}

test("counts each web page once and leaves out bookmarklets", async () => {
  const { $ } = await openLoader();
  assert.equal($("status").textContent, "9 pages selected.");
});

test("visits every page, at most four at once, and closes its tabs", async () => {
  const { $, tabs, seen } = await openLoader();
  await $("start").listeners.click();
  assert.equal($("status").textContent, "Finished: 6 of 9 pages showed an icon.");
  assert.equal(seen.urls.length, 9);
  assert.equal(seen.mostOpen, 4);
  assert.equal(tabs.size, 0);
  const missed = $("missed-list").children.map(item => item.children[0].textContent).sort();
  assert.deepEqual(missed, ["closed", "hangs", "no icon"]);
});

test("Stop closes the tabs and opens no more", async () => {
  const { $, tabs, seen } = await openLoader();
  const run = $("start").listeners.click();
  await sleep(15);
  $("stop").listeners.click();
  await run;
  assert.match($("status").textContent, /^Stopped:/);
  assert.equal(tabs.size, 0);
  assert.equal(seen.urls.length, 4);
});

test("nothing can start with no folder selected", async () => {
  const { $ } = await openLoader();
  $("none").listeners.click();
  assert.equal($("status").textContent, "0 pages selected.");
  assert.equal($("start").disabled, true);
});

test("the page opens on click, install and update, but not on a browser update", () => {
  const opened = [];
  let clicked, installed;
  vm.runInNewContext(read("background.js"), { browser: {
    tabs: { create: ({ url }) => opened.push(url) },
    runtime: { getURL: path => path, onInstalled: { addListener: f => (installed = f) } },
    browserAction: { onClicked: { addListener: f => (clicked = f) } },
  } });
  clicked();
  installed({ reason: "install" });
  installed({ reason: "update" });
  installed({ reason: "browser_update" });
  assert.deepEqual(opened, ["loader.html", "loader.html", "loader.html"]);
});

test("the manifest asks for nothing beyond bookmarks and tabs", () => {
  const manifest = JSON.parse(read("manifest.json"));
  assert.deepEqual(manifest.permissions, ["bookmarks", "tabs"]);
  assert.deepEqual(manifest.browser_specific_settings.gecko.data_collection_permissions, { required: ["none"] });
});
