import test from "node:test";
import assert from "node:assert/strict";
import { parseServiceInput } from "../lib/service-input";

function sample() {
  const form = new FormData();
  form.set("name", "  Стрижка  "); form.set("category", "Мужские"); form.set("durationMinutes", "60"); form.set("priceMinor", "150000"); form.set("currency", "uzs"); form.set("active", "on"); form.append("barberIds", "barber-1");
  return form;
}

test("данные услуги нормализуются и привязки не дублируются", () => {
  const form = sample(); form.append("barberIds", "barber-1");
  assert.deepEqual(parseServiceInput(form), { name: "Стрижка", category: "Мужские", durationMinutes: 60, priceMinor: 150000, currency: "UZS", active: true, barberIds: ["barber-1"] });
});

test("неверные длительность, цена, валюта и мастер отклоняются", () => {
  for (const [key, value] of [["durationMinutes", "0"], ["durationMinutes", "1441"], ["priceMinor", "-1"], ["priceMinor", "2147483648"], ["currency", "US"], ["barberIds", "../bad"]]) {
    const form = sample(); form.set(key, value); assert.equal(parseServiceInput(form), null);
  }
});
