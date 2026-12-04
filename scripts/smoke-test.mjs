import assert from "node:assert/strict";
const base = process.env.TEST_BASE_URL || "http://localhost:3000";
const get = async (path) => {
  const r = await fetch(`${base}${path}`);
  assert.equal(r.status, 200);
  return r.json();
};
const post = async (body, expected = 200) => {
  const r = await fetch(`${base}/api/assistant`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  assert.equal(r.status, expected);
  return r.json();
};
const home = await fetch(base);
assert.equal(home.status, 200);
assert.match(await home.text(), /GovAssist/);
assert.equal((await get("/api/services")).services.length, 3);
assert.deepEqual(
  (await get("/api/services?category=identity")).services.map((s) => s.id),
  ["national-id"],
);
assert.deepEqual(
  (await get("/api/services?q=passport")).services.map((s) => s.id),
  ["passport"],
);
assert.deepEqual(
  (await get(`/api/services?q=${encodeURIComponent("राहदानी")}`)).services.map(
    (s) => s.id,
  ),
  ["passport"],
);
assert.equal((await get("/api/services?q=unrelated")).services.length, 0);
let reply = await post({
  message: "How do I apply for a passport?",
  language: "en",
});
assert.equal(reply.mode, "guide-retrieval");
assert.deepEqual(reply.serviceIds, ["passport"]);
assert.ok(reply.sources[0].url.startsWith("https://nepalpassport.gov.np/"));
assert.match(reply.answer, /pre-enrollment/);
reply = await post({ message: "राष्ट्रिय परिचयपत्र", language: "ne" });
assert.match(reply.answer, /बायोमेट्रिक/);
assert.deepEqual(reply.serviceIds, ["national-id"]);
reply = await post({ message: "What are the passport fees?" });
assert.match(reply.answer, /does not contain verified fees/);
reply = await post({ message: "Tell me about pizza" });
assert.deepEqual(reply.sources, []);
assert.match(reply.answer, /Which one/);
reply = await post({ message: "company information" });
assert.deepEqual(reply.serviceIds, []); // PAN must not match inside company.
await post({ message: "" }, 400);
await post({ message: "x".repeat(1001) }, 400);
await post({ message: [], language: "en" }, 400);
await post({ message: "PAN", language: "fr" }, 400);
await post("invalid json", 400);
await post({ message: "x".repeat(9000) }, 413);
console.log(
  "PASS: homepage, bilingual search, categories, assistant source retrieval, unsupported topics, sensitive-answer fallback, and invalid input.",
);
