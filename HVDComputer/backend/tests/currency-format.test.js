import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const source = await readFile(new URL("../../frontend/js/chung.js", import.meta.url), "utf8");
const window = {};
const document = { querySelectorAll: () => [] };
vm.runInNewContext(source, { window, document, Intl, Set, console, URL });
const common = window.HVD_CHUNG;

function input(value, selectionStart = value.length, selectionEnd = selectionStart) {
  const attributes = new Map();
  const listeners = new Map();
  return {
    value,
    selectionStart,
    selectionEnd,
    dataset: {},
    validityMessage: "",
    setCustomValidity(message) { this.validityMessage = message; },
    setAttribute(name, content) { attributes.set(name, content); },
    removeAttribute(name) { attributes.delete(name); },
    getAttribute(name) { return attributes.get(name); },
    addEventListener(name, callback) { listeners.set(name, callback); },
    dispatch(name) { listeners.get(name)?.(); },
    setSelectionRange(start, end) { this.selectionStart = start; this.selectionEnd = end; }
  };
}

test("Vietnamese money formatting groups thousands while preserving whole-unit values", () => {
  for (const [value, formatted] of [
    [1_000, "1.000"],
    [10_000, "10.000"],
    [100_000, "100.000"],
    [1_000_000, "1.000.000"],
    [12_500_000, "12.500.000"],
    [100_000_000, "100.000.000"]
  ]) {
    assert.equal(common.dinhDangSoTien(value), formatted);
    assert.equal(common.soTien(formatted), value);
  }
  assert.equal(common.tien(12_500_000), "12.500.000 đ");
});

test("blank optional money becomes zero and malformed, negative, or unsafe values are rejected", () => {
  assert.equal(common.soTien(""), 0);
  assert.equal(common.soTien("   "), 0);
  assert.equal(Number.isNaN(common.soTien("1.00")), true);
  assert.equal(Number.isNaN(common.soTien("-1000")), true);
  assert.equal(Number.isNaN(common.soTien("9007199254740992")), true);
});

test("currency input formatting removes leading zeroes and keeps the caret by digit position", () => {
  const middle = input("12345000", 4);
  common.dinhDangOInputTien(middle);
  assert.equal(middle.value, "12.345.000");
  assert.equal(middle.selectionStart, 5);

  const field = input("0012345000", 5);
  common.dinhDangOInputTien(field);
  assert.equal(field.value, "12.345.000");
  assert.equal(field.selectionStart, 4);
  assert.equal(field.getAttribute("aria-invalid"), undefined);

  field.value = "1000000";
  field.selectionStart = field.selectionEnd = field.value.length;
  common.dinhDangOInputTien(field);
  assert.equal(field.value, "1.000.000");
  assert.equal(field.selectionStart, field.value.length);
});

test("currency inputs clear to placeholder and reject negative input", () => {
  const field = input("0");
  field.value = "";
  common.dinhDangOInputTien(field);
  assert.equal(field.value, "");
  assert.equal(field.validityMessage, "");

  field.value = "-1000";
  common.dinhDangOInputTien(field);
  assert.equal(field.value, "");
  assert.equal(field.validityMessage, "Chỉ chấp nhận số nguyên không âm.");
  assert.equal(field.getAttribute("aria-invalid"), "true");
});

test("currency input event binding is idempotent and sanitizes pasted grouping", () => {
  const field = input("1000000");
  let bound = 0;
  const root = { querySelectorAll: () => [field] };
  field.addEventListener = (name, callback) => {
    if (name === "input") {
      bound += 1;
      field.inputHandler = callback;
    }
  };

  common.bindTien(root);
  common.bindTien(root);
  assert.equal(bound, 1);
  field.value = "1.000.000";
  field.selectionStart = field.selectionEnd = field.value.length;
  field.inputHandler();
  assert.equal(field.value, "1.000.000");
  assert.equal(common.soTien(field.value), 1_000_000);
});
