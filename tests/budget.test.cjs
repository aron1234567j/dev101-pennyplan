const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

function createApp(saved = {}) {
  class Node {
    constructor() {
      this.style = {};
      this.classList = { toggle() {} };
      this.listeners = {};
      this.children = [];
      this.value = "";
    }
    append(...nodes) { this.children.push(...nodes); }
    replaceChildren(...nodes) { this.children = nodes; }
    setAttribute() {}
    addEventListener(type, handler) { this.listeners[type] = handler; }
    showModal() { this.open = true; }
    close() { this.open = false; }
    focus() {}
    setCustomValidity() {}
    reportValidity() {}
  }
  const nodes = new Map();
  const get = (id) => {
    if (!nodes.has(id)) nodes.set(id, new Node());
    return nodes.get(id);
  };
  const document = {
    getElementById: get,
    createElement: () => new Node(),
    createElementNS: () => new Node()
  };
  const context = vm.createContext({
    document,
    localStorage: {
      getItem: (key) => saved[key] || null,
      setItem: (key, value) => { saved[key] = value; }
    },
    confirm: () => true
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8"), context);
  return { get, saved, run: (code) => vm.runInContext(code, context) };
}

test("example calculates totals and persists", () => {
  const app = createApp();
  app.get("demo").onclick();
  assert.equal(app.get("income-value").textContent, "MMK 650,000");
  assert.equal(app.get("allocated-value").textContent, "MMK 580,000");
  assert.equal(app.get("remaining-value").textContent, "MMK 70,000");
  const restored = createApp(app.saved);
  assert.equal(restored.get("allocated-value").textContent, "MMK 580,000");
});

test("custom categories update balance and alert", () => {
  const app = createApp();
  app.get("edit-income").onclick();
  app.get("income-input").value = "100";
  app.get("editor-form").listeners.submit({ preventDefault() {} });
  app.get("add-category").onclick();
  app.get("name-input").value = "Books";
  app.get("amount-input").value = "125";
  app.get("color-input").value = "#123456";
  app.get("editor-form").listeners.submit({ preventDefault() {} });
  assert.equal(app.get("allocated-value").textContent, "MMK 125");
  assert.equal(app.get("remaining-title").textContent, "Over budget");
  assert.equal(app.get("alert").hidden, false);
  assert.equal(app.run('percentage(125, 125)'), "100%");
});

test("weekly and monthly plans remain separate", () => {
  const app = createApp();
  app.get("demo").onclick();
  app.get("weekly").onclick();
  assert.equal(app.get("income-value").textContent, "MMK 0");
  app.get("monthly").onclick();
  assert.equal(app.get("income-value").textContent, "MMK 650,000");
  app.get("next").onclick();
  assert.equal(app.get("income-value").textContent, "MMK 0");
  app.get("prev").onclick();
  assert.equal(app.get("income-value").textContent, "MMK 650,000");
});
