import { chromium } from "playwright";
import assert from "node:assert/strict";
import { existsSync, globSync } from "node:fs";
const url = process.env.TEST_URL;
if (!url || !/^http:\/\/localhost:5297$/.test(url))
  throw Error("Use the isolated test runner.");
async function call(name, data = null, token = "", expected = 200) {
  const r = await fetch(url + "/api/" + name, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: token },
    body: JSON.stringify(data),
  });
  assert.equal(r.status, expected, name);
  return r.json();
}

const creds = (id) => ({
  email: id + "@example.test",
  password: "Demo1234",
  portal: id === "may" ? "member" : "admin",
});
const login = async (id) => (await call("login", creds(id))).token;
const reset = async () => call("reset", null, await login("owner"));
await reset();
let admin, staff, owner, customer, may;
async function accounts() {
  admin = await login("admin");
  staff = await login("staff");
  owner = await login("owner");
  customer = await login("may");
  may = (await call("wallet", null, customer)).member;
}
await accounts();
const scan = () => call("scan", may, staff),
  history = () => call("history", may, owner);
await call("login", "owner", "", 400);
await call("login", { ...creds("may"), portal: "admin" }, "", 403);
await call("login", { ...creds("owner"), password: "wrongpass" }, "", 400);
const newUser = {
  name: "Hnin",
  email: "hnin@example.test",
  password: "Testing1",
};
await call("signup", { ...newUser, role: "owner" }, "", 400);
const x = await call("signup", newUser);
await call("signup", { ...newUser, email: "HNIN@example.test" }, "", 409);
const w = await call("wallet", may, x.token);
assert.equal(w.balance, 0);
assert.notEqual(w.member, may);
await call("users", null, admin, 403);
await call("create", { ...newUser, role: "staff" }, staff, 403);
await call("role", { id: x.user.id, role: "admin" }, owner, 400);
await call("create", { ...newUser, role: "owner" }, owner, 400);
await call("reset", null, admin, 403);
await call("members", null, x.token, 403);
const user = await call(
  "create",
  { name: "Test", ...creds("test"), role: "staff" },
  owner,
);
const session = await login("test");
await call("set", 750, session, 403);
await call("role", { id: user.id, role: "admin" }, owner);
await call("scan", may, session, 401);
const promoted = await login("test");
await call("rate", null, promoted);
await call("history", may, promoted);
await call("role", { id: user.id, role: "staff" }, owner);
await call("rate", null, promoted, 401);
const second = {
  ...(await call("scan", w.member, admin)),
  bill: 1000,
  spent: 0,
  id: crypto.randomUUID(),
};
await call("save", second, admin);
assert.equal((await call("wallet", null, x.token)).balance, 2);
assert.equal((await scan()).balance, 0);
assert.equal((await history()).length, 0);
await call("logout", null, x.token);
await call("wallet", null, x.token, 401);
console.log("Authentication, roles and isolated wallets passed");
for (const rate of [0, 0.5, -1]) await call("set", rate, admin, 400);
await call("set", 1, staff, 403);
await call("history", null, customer, 403);
let sale = { ...(await scan()), id: crypto.randomUUID(), bill: 1999, spent: 0 };
const save = (s, code) => call("save", s, staff, code);
await call("save", sale, customer, 403);
for (const bad of [
  { bill: 0 },
  { bill: 1.5 },
  { spent: -1 },
  { spent: 1 },
  { closing: 10 },
])
  await save({ ...sale, ...bad }, 400);
const r = await save(sale);
assert.equal(r.earned, 3);
assert.deepEqual(await save(sale), r);
await save({ ...sale, bill: 2 }, 409);
sale = { ...(await scan()), bill: 2, spent: 2, id: crypto.randomUUID() };
await save({ ...sale, spent: 3 }, 400);
const results = await Promise.allSettled([
  save(sale),
  save({ ...sale, id: crypto.randomUUID() }),
]);
assert.equal(results.filter((x) => x.status === "fulfilled").length, 1);
assert.equal((await scan()).balance, 1);
assert.equal((await history())[1].paid, 0);
await reset();
await accounts();
console.log("API passed");
const executablePath = existsSync(chromium.executablePath())
  ? undefined
  : globSync(
      process.env.HOME +
        "/Library/Caches/ms-playwright/chromium_headless_shell-1228/*/chrome-headless-shell",
    )[0];
const browser = await chromium.launch({ executablePath });
try {
  const a = await browser.newPage(),
    m = await browser.newPage();
  for (const p of [a, m]) {
    p.setDefaultTimeout(5000);
    p.on("pageerror", console.error);
  }
  const role = (r) =>
      a
        .getByRole("button", {
          name: { staff: "Checkout", admin: "Settings", owner: "History" }[r],
          exact: true,
        })
        .click(),
    tap = (t) => a.getByText(t, { exact: true }).click(),
    rate = async (n) => {
      await role("admin");
      await a
        .getByText(/Earn 1 point per 500|Earn 1 point per 1,000/)
        .waitFor();
      await a.locator("input").click();
      await a.keyboard.type(String(n), { delay: 45 });
      await tap("Save rate");
      await a.getByText(/Saved\./).waitFor();
    };

  const scanDemo = async () => {
      await tap("Try a demo wallet");
      await a.getByRole("button", { name: /Scan May ·/ }).click();
      await a.getByText("Bill (MMK)").waitFor();
    },
    digits = (n) => a.keyboard.type(String(n), { delay: 45 }),
    record = () => tap("Record paid sale");
  await m.goto(url + "/member");
  await m.waitForURL(url + "/");
  await m.goto(url + "/");
  await m.getByText("Sign up", { exact: true }).waitFor();
  assert.equal(await m.locator('a[href="/admin"]').count(), 0);
  await a.goto(url + "/admin");
  const btn = (p, name) => p.getByRole("button", { name, exact: true }).click();
  const demo = async (p, id) => {
    await p.getByText("Demo accounts").click();
    await btn(p, "Log in as " + id + "@example.test");
  };
  const fill = async (p, name, email) => {
    if (name) await p.getByLabel("Name", { exact: true }).fill(name);
    await p.getByLabel("Email", { exact: true }).fill(email);
    await p.getByLabel("Password", { exact: true }).fill("Test1234");
  };
  const shot = async (p, id) => {
    if (process.env.SHOTS) {
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({
        path: process.env.SHOTS + "/" + id + ".png",
        fullPage: true,
        mask: [p.locator(".qr, article h2, article small")],
      });
    }
  };
  await m.setViewportSize({ width: 390, height: 844 });
  await a.setViewportSize({ width: 390, height: 844 });
  await m.getByText("Sign up").waitFor();
  await shot(m, "login");
  await btn(m, "Sign up");
  await fill(m, "Nyein", "nyein@example.test");
  await btn(m, "Create account");
  await m.locator(".qr").waitFor();
  await m.getByText("Nyein’s wallet").waitFor();
  const qr = await m.locator(".qr").getAttribute("src");
  await btn(m, "Log out");
  await fill(m, "", "nyein@example.test");
  await btn(m, "Log in");
  await m.locator(".qr").waitFor();
  assert.equal(await m.locator(".qr").getAttribute("src"), qr);
  await btn(m, "Log out");
  await demo(m, "may");
  await m.locator(".qr").waitFor();
  await demo(a, "owner");
  assert.equal(await m.locator("footer").count(), 0);
  assert.equal(await m.locator("h1").innerText(), "May’s wallet");
  assert.equal(await a.locator("footer").innerText(), "Owner · owner");
  await tap("Users");
  await tap("Add user");
  await fill(a, "Lin", "lin@example.test");
  await tap("Create user");
  await a.getByText(/Lin is now staff/).waitFor();
  const team = await browser.newPage();
  await team.goto(url + "/admin");
  await fill(team, "", "lin@example.test");
  await btn(team, "Log in");
  await team.getByText("Scan wallet", { exact: true }).waitFor();
  await a.getByLabel("Role for lin@example.test").selectOption("admin");
  await team
    .getByRole("button", { name: "Log in", exact: true })
    .waitFor({ timeout: 7500 });
  await team.close();
  await a.getByText(/Lin is now admin/).waitFor();
  await shot(a, "users");
  await btn(a, "Log out");
  await fill(a, "", "lin@example.test");
  await btn(a, "Log in");
  await a.getByText("Settings", { exact: true }).waitFor();
  assert.equal(await a.getByText("Users", { exact: true }).count(), 0);
  await btn(a, "Log out");
  await demo(a, "staff");
  await a.getByText("Scan wallet", { exact: true }).waitFor();
  assert.equal(await a.locator("nav button").count(), 0);
  await btn(a, "Log out");
  await demo(a, "owner");
  await a.getByText("Scan wallet", { exact: true }).waitFor();
  await shot(a, "scanner");
  await tap("Scan wallet");
  await a.getByText(/Camera unavailable/).waitFor();
  await tap("Close scanner");
  await a.getByText("Scan wallet", { exact: true }).waitFor();
  assert.equal(await a.locator("video").count(), 0);
  await rate(1000);
  await shot(a, "rate");
  await role("staff");
  await scanDemo();
  await digits(10000);
  await tap("Rescan May");
  await record();
  await tap("Scan next");
  await m.getByText("10", { exact: true }).waitFor();
  assert.equal((await history()).length, 1);
  await scanDemo();
  await digits(4005);
  await tap("Cancel unpaid sale");
  assert.equal(await a.locator("video").count(), 0);
  assert.equal((await history()).length, 1);
  await scanDemo();
  await digits(4005);
  await a.getByText("Points to use").click();
  await digits(15);
  await a.getByText(/at most 10/).waitFor();
  assert(await a.getByText("Record paid sale").isDisabled());
  await a.getByText("Points to use").click();
  await digits(5);
  await a.getByText("4,000 MMK", { exact: true }).waitFor();
  assert.equal((await scan()).balance, 10);
  await shot(a, "checkout");
  for (const [width, height] of [
    [360, 640],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1280, 800],
  ]) {
    for (const [p, selector] of [
      [a, ".main"],
      [m, ".qr"],
    ]) {
      await p.setViewportSize({ width, height });
      await p.evaluate(() => window.scrollTo(0, 0));
      const b = await p.locator(selector).boundingBox();
      console.log(width, selector, b.y + b.height);
      if (p === m) await shot(m, "wallet-" + width);
      if (p === a) {
        const nav = await a.locator("nav").boundingBox();
        if (width < 768) assert(b.y + b.height <= nav.y);
        else assert(nav.x + nav.width <= b.x);
        if (width === 1280) await shot(a, "desktop");
      }
      assert(b.y + b.height <= height);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
  }
  await a.route(
    "**/api/save",
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 },
  );
  await record();
  await a.getByText("Check paid sale").waitFor();
  await a.reload();
  await tap("Check receipt and retry if missing");
  await a.getByText("Sale saved").waitFor();
  await m.getByText("9", { exact: true }).waitFor();
  await rate(750);
  assert.deepEqual(
    (await history()).map((r) => [r.rate, r.paid, r.earned, r.closing]),
    [
      [1000, 10000, 10, 10],
      [1000, 4000, 4, 9],
    ],
  );
  await role("owner");
  await a.getByRole("button", { name: /^May ·/ }).click();
  await tap("Receipt 2 · 4,005 MMK");
  await shot(a, "history");
  await tap("Back to receipts");
  await tap("Receipt 1 · 10,000 MMK");
  const camera = await browser.newPage();
  camera.setDefaultTimeout(8000);
  await camera.addInitScript(
    (src) => {
      window.requests = 0;
      navigator.mediaDevices.getUserMedia = async () => {
        window.requests++;
        const image = new Image();
        image.src = src;
        await image.decode();
        const c = document.createElement("canvas");
        c.width = c.height = 640;
        const ctx = c.getContext("2d");
        function draw() {
          ctx.fillStyle = "white";
          ctx.fillRect(0, 0, 640, 640);
          ctx.drawImage(image, 120, 120, 400, 400);
          requestAnimationFrame(draw);
        }
        draw();
        return c.captureStream(20);
      };
    },
    await m.locator(".qr").getAttribute("src"),
  );
  await camera.goto(url + "/admin");
  await demo(camera, "staff");
  await camera.getByText("Scan wallet", { exact: true }).waitFor();
  assert.equal(await camera.evaluate(() => window.requests), 0);
  await camera
    .getByRole("button", { name: "Scan wallet", exact: true })
    .click();
  await camera.getByText("May · 9 points").waitFor();
  assert.equal(await camera.evaluate(() => window.requests), 1);
  assert.equal(await camera.locator("video").count(), 0);
  console.log("Wallet QR decoded via simulated camera");
  console.log("Browser passed");
  await reset();
} finally {
  await browser.close();
}
