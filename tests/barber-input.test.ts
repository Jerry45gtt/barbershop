import test from "node:test";
import assert from "node:assert/strict";
import { parseBarberInput } from "../lib/barber-input";

function sample() {
  const form = new FormData();
  form.set("name", " Тимур "); form.set("slug", "Timur-1"); form.set("description", "Барбер"); form.set("photoUrl", "https://example.com/photo.jpg"); form.set("timezone", "Asia/Tashkent"); form.set("sortOrder", "2"); form.set("telegramId", "1234567"); form.set("userId", "user-1"); form.set("active", "on");
  return form;
}

test("корректный профиль мастера нормализуется", () => {
  assert.deepEqual(parseBarberInput(sample()), { name: "Тимур", slug: "timur-1", description: "Барбер", photoUrl: "https://example.com/photo.jpg", timezone: "Asia/Tashkent", sortOrder: 2, active: true, telegramId: "1234567", userId: "user-1" });
});

test("небезопасный URL, неправильный slug, часовой пояс и идентификаторы отклоняются", () => {
  for (const [key, value] of [["photoUrl", "http://example.com/a"], ["photoUrl", "https://user:password@example.com/a"], ["slug", "../bad"], ["timezone", "No/Such_Zone"], ["sortOrder", "-1"], ["telegramId", "-100"], ["userId", "../id"]]) {
    const form = sample(); form.set(key, value); assert.equal(parseBarberInput(form), null);
  }
});
