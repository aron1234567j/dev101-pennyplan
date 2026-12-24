"use strict";

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "pennyplan-budget-v1";
const palette = {
  Rent: "#4775b5", Food: "#d98b45", Transport: "#399786",
  Savings: "#8766bb", Investments: "#c56d85", Utilities: "#668fba",
  Education: "#9b794b", Entertainment: "#b768a6"
};
const colors = Object.values(palette);
let state = { currency: "MMK", mode: "monthly", plans: {} };
let anchor = new Date();
let editing = null;
let editorMode = "category";

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  if (saved && saved.plans && ["weekly", "monthly"].includes(saved.mode)) {
    state = saved;
  }
} catch {
  // A fresh plan is available if browser storage is unavailable or invalid.
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    $("alert").hidden = false;
    $("alert").textContent = "Browser storage is unavailable. Changes will last until you close this page.";
  }
}

function startOfPeriod(date, mode) {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  if (mode === "monthly") result.setDate(1);
  else result.setDate(result.getDate() - (result.getDay() + 6) % 7);
  return result;
}

function shiftPeriod(date, mode, direction) {
  const result = startOfPeriod(date, mode);
  if (mode === "monthly") result.setMonth(result.getMonth() + direction);
  else result.setDate(result.getDate() + 7 * direction);
  return result;
}

function periodKey() {
  const date = startOfPeriod(anchor, state.mode);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return state.mode + ":" + date.getFullYear() + "-" + month + "-" + day;
}

function plan() {
  return state.plans[periodKey()] || { income: 0, categories: [] };
}

function writablePlan() {
  const key = periodKey();
  if (!state.plans[key]) state.plans[key] = { income: 0, categories: [] };
  return state.plans[key];
}

function periodLabel() {
  const start = startOfPeriod(anchor, state.mode);
  if (state.mode === "monthly") {
    return start.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const format = (d, options) => d.toLocaleDateString("en-US", options);
  return format(start, { month: "short", day: "numeric" }) + " – " +
    format(end, { month: "short", day: "numeric", year: "numeric" });
}

function money(value) {
  return state.currency + " " + new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2
  }).format(value);
}

function sumCategories(categories) {
  return Math.round(categories.reduce((sum, item) => sum + item.amount, 0) * 100) / 100;
}

function percentage(amount, total) {
  return total > 0 ? (amount / total * 100).toFixed(1).replace(/\.0$/, "") + "%" : "0%";
}

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function dot(color) {
  const node = element("span", "dot");
  node.style.backgroundColor = color;
  return node;
}

function actionButton(icon, label, action) {
  const button = element("button", "icon-button");
  button.type = "button";
  button.title = label;
  button.setAttribute("aria-label", label);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", "#" + icon);
  svg.append(use);
  button.append(svg);
  button.addEventListener("click", action);
  return button;
}

function render() {
  const current = plan();
  const categories = current.categories;
  const total = sumCategories(categories);
  const remaining = Math.round((current.income - total) * 100) / 100;
  $("currency").value = state.currency;
  $("period-label").textContent = periodLabel();
  for (const mode of ["weekly", "monthly"]) {
    $(mode).classList.toggle("active", state.mode === mode);
    $(mode).setAttribute("aria-pressed", String(state.mode === mode));
  }
  $("income-value").textContent = money(current.income);
  $("allocated-value").textContent = money(total);
  $("category-count").textContent = categories.length + (categories.length === 1 ? " category" : " categories");
  $("remaining-value").textContent = money(Math.abs(remaining));
  $("remaining-title").textContent = remaining < 0 ? "Over budget" : "Remaining";
  $("remaining-note").textContent = remaining < 0 ? "Reduce your allocations" : "Available to plan";
  $("remaining-card").classList.toggle("over", remaining < 0);
  $("alert").hidden = remaining >= 0;
  $("alert").textContent = remaining < 0 ? "Your plan exceeds your income by " + money(-remaining) + "." : "";
  $("donut-total").textContent = money(total);
  let position = 0;
  const slices = [];
  for (const item of categories) {
    if (total <= 0 || item.amount <= 0) continue;
    const end = position + item.amount / total * 100;
    slices.push(item.color + " " + position + "% " + end + "%");
    position = end;
  }
  $("donut").style.background = slices.length ? "conic-gradient(" + slices.join(",") + ")" : "#e7ebe5";
  $("donut").setAttribute("aria-label", total ? categories.map((c) => c.name + " " + percentage(c.amount, total)).join(", ") : "No allocations yet");
  $("legend").replaceChildren();
  $("category-list").replaceChildren();
  $("empty").hidden = categories.length > 0;
  categories.forEach((item, index) => {
    const share = percentage(item.amount, total);
    const legend = element("div", "legend-row");
    legend.append(dot(item.color), element("span", "legend-name", item.name), element("span", "legend-percent", share));
    $("legend").append(legend);
    const row = element("div", "category-row");
    const info = element("div", "category-info");
    info.append(element("div", "category-name", item.name), element("div", "category-share", share + " of allocation"));
    const actions = element("div", "row-actions");
    actions.append(
      actionButton("edit", "Edit " + item.name, () => openCategory(index)),
      actionButton("trash", "Delete " + item.name, () => {
        if (confirm("Delete the category \"" + item.name + "\"?")) {
          writablePlan().categories.splice(index, 1);
          save();
          render();
        }
      })
    );
    row.append(dot(item.color), info, element("div", "category-amount", money(item.amount)), actions);
    $("category-list").append(row);
  });
}

function showEditor(mode) {
  editorMode = mode;
  const income = mode === "income";
  $("income-fields").hidden = !income;
  $("category-fields").hidden = income;
  $("income-input").disabled = !income;
  for (const id of ["preset", "name-input", "amount-input", "color-input"]) $(id).disabled = income;
  $("editor").showModal();
  (income ? $("income-input") : $("preset")).focus();
}

function openIncome() {
  editing = null;
  $("dialog-title").textContent = "Edit income";
  $("income-input").value = plan().income;
  showEditor("income");
}

function openCategory(index = null) {
  editing = index;
  const item = index === null ? null : plan().categories[index];
  $("dialog-title").textContent = item ? "Edit category" : "Add category";
  $("preset").value = "";
  $("name-input").value = item ? item.name : "";
  $("name-input").setCustomValidity("");
  $("amount-input").value = item ? item.amount : "";
  $("color-input").value = item ? item.color : colors[plan().categories.length % colors.length];
  showEditor("category");
}

$("preset").addEventListener("change", () => {
  const preset = $("preset").value;
  if (preset) {
    $("name-input").value = preset;
    $("color-input").value = palette[preset];
  }
  $("name-input").setCustomValidity("");
});
$("name-input").addEventListener("input", () => $("name-input").setCustomValidity(""));
$("editor-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (editorMode === "income") {
    writablePlan().income = Number($("income-input").value);
  } else {
    const name = $("name-input").value.trim();
    if (!name) {
      $("name-input").setCustomValidity("Enter a category name.");
      $("name-input").reportValidity();
      return;
    }
    const item = { name, amount: Number($("amount-input").value), color: $("color-input").value };
    const categories = writablePlan().categories;
    if (editing === null) categories.push(item);
    else categories[editing] = item;
  }
  $("editor").close();
  save();
  render();
});
$("close").onclick = $("cancel").onclick = () => $("editor").close();
$("edit-income").onclick = openIncome;
$("add-category").onclick = $("empty-add").onclick = () => openCategory();
$("currency").onchange = () => {
  state.currency = $("currency").value;
  save();
  render();
};
for (const mode of ["weekly", "monthly"]) {
  $(mode).onclick = () => {
    state.mode = mode;
    save();
    render();
  };
}
for (const [id, direction] of [["prev", -1], ["next", 1]]) {
  $(id).onclick = () => {
    anchor = shiftPeriod(anchor, state.mode, direction);
    render();
  };
}
$("demo").onclick = () => {
  if ((plan().income || plan().categories.length) && !confirm("Replace this period's plan with the example?")) return;
  const multiplier = state.mode === "monthly" ? 1 : 0.25;
  const amounts = [["Rent", 250000], ["Food", 130000], ["Transport", 60000], ["Savings", 100000], ["Investments", 40000]];
  state.plans[periodKey()] = {
    income: 650000 * multiplier,
    categories: amounts.map(([name, amount]) => ({ name, amount: amount * multiplier, color: palette[name] }))
  };
  save();
  render();
};
render();
