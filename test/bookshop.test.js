const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { setTimeout: delay } = require("node:timers/promises");
const { test } = require("node:test");

const authorID = "a0000000-0000-4000-8000-000000000001";
const catalog = "/odata/v4/catalog/Books";
const integration = "/odata/v4/integration/Books";
const book = { title: "Ein Buch aus Cloud Integration", author_ID: authorID, price: 18.9, stock: 5 };

test("Katalog und technische Buchanlage verwenden dieselbe SQLite-Datenbank", async (t) => {
  const child = spawn(process.execPath, ["node_modules/@sap/cds/bin/serve.js"], {
    env: { ...process.env, NODE_ENV: "development", PORT: "0" },
    stdio: ["ignore", "pipe", "pipe"]
  });
  const closed = once(child, "close");
  t.after(async () => {
    child.kill();
    await closed;
  });

  let output = "";
  child.stdout.on("data", (chunk) => { output += chunk; });
  child.stderr.on("data", (chunk) => { output += chunk; });

  let url;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    url = output.match(/https?:\/\/localhost:\d+/)?.[0];
    if (url || child.exitCode !== null) break;
    await delay(50);
  }
  assert.ok(url, output);

  function request(path, user, method = "GET", data) {
    const headers = {};
    if (user) headers.Authorization = "Basic " + Buffer.from(`${user}:${user}`).toString("base64");
    if (data) {
      headers["Content-Type"] = "application/json";
      headers.Prefer = "return=minimal";
    }
    return fetch(url + path, { method, headers, body: JSON.stringify(data) });
  }

  const ui = await request("/index.html");
  assert.equal(ui.status, 200);
  assert.match(await ui.text(), /data-name="demo.bookshop"/);

  const seed = await request(catalog);
  assert.equal(seed.status, 200);
  assert.equal((await seed.json()).value.length, 6);
  assert.equal((await request(integration, null, "POST", book)).status, 401);
  assert.equal((await request(integration, "demo", "POST", book)).status, 403);
  assert.equal((await request(catalog, "demo", "POST", book)).status, 405);
  assert.equal((await request(integration, "integration")).status, 405);

  const created = await request(integration, "integration", "POST", book);
  assert.equal(created.status, 204, await created.text());
  const createdID = created.headers.get("location")?.match(/\(([a-f0-9-]{36})\)/)?.[1];
  assert.ok(createdID, "CAP should return the generated book ID in Location");

  const filter = encodeURIComponent("contains(title,'Cloud Integration')");
  const filtered = await request(catalog + "?$filter=" + filter, "demo");
  assert.equal(filtered.status, 200);
  const { value } = await filtered.json();
  assert.equal(value.length, 1);
  assert.equal(value[0].ID, createdID);
  assert.equal(value[0].authorName, "Mara Stein");

  const invalidAuthor = await request(integration, "integration", "POST", {
    ...book, author_ID: "a0000000-0000-4000-8000-000000000099"
  });
  assert.equal(invalidAuthor.status, 400, await invalidAuthor.text());
  const invalidStock = await request(integration, "integration", "POST", { ...book, stock: -1 });
  assert.equal(invalidStock.status, 400, await invalidStock.text());
});
