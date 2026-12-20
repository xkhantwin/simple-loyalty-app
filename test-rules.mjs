import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const project = "demo-loyalty";
const root = "projects/" + project + "/databases/(default)/documents";
const url = "http://127.0.0.1:8199/v1/" + root;
const id = randomUUID(),
  sale = randomUUID(),
  cust = randomUUID(),
  staff = randomUUID(),
  owner = randomUUID();
function token(uid) {
  const encode = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  return (
    encode({ alg: "none", typ: "JWT" }) +
    "." +
    encode({
      aud: project,
      iss: "https://securetoken.google.com/" + project,
      sub: uid,
      user_id: uid,
      iat: now,
      exp: now + 3600,
      auth_time: now,
      firebase: { sign_in_provider: "password" },
    }) +
    "."
  );
}
const write = (path, values, time) => ({
  update: {
    name: root + "/" + path,
    fields: Object.fromEntries(
      Object.entries(values).map(([k, v]) => [
        k,
        typeof v === "number"
          ? { integerValue: String(v) }
          : { stringValue: v },
      ]),
    ),
  },
  updateTransforms: time
    ? [{ fieldPath: time, setToServerValue: "REQUEST_TIME" }]
    : [],
});
async function check(uid, writes, code = 200) {
  const get = typeof writes === "string";
  const res = await fetch(url + (get ? "/" + writes : ":commit"), {
    headers: {
      Authorization: "Bearer " + (uid === "seed" ? "owner" : token(uid)),
      "Content-Type": "application/json",
    },
    ...(get ? {} : { method: "POST", body: JSON.stringify({ writes }) }),
  });
  if (res.status !== code) console.log((await res.text()).slice(0, 500));
  assert.equal(res.status, code);
}
const rate = write("settings/earning", { rate: 1000 });
const role = (uid, r) =>
  write(
    "staff/" + uid,
    { name: "Test", email: "test@example.test", role: r },
    "changed",
  );
await check("seed", [role(owner, "owner"), rate]);
await check(owner, [role(staff, "staff")]);
await check(staff, "settings/earning");
await check(staff, [rate], 403);
await check(cust, [role(cust, "admin")], 403);
await check(owner, [role(staff, "owner")], 403);
const wallet = (balance, last) =>
  write("members/" + id, { name: "May", uid: cust, balance, last });
const mapping = write("customers/" + cust, { member: id });
await check(cust, [mapping, wallet(100, "")], 403);
await check(cust, [mapping, wallet(0, "")]);
await check(cust, "members/" + id);
await check(randomUUID(), "members/" + id, 403);
await check(staff, "members/" + id);
await check(staff, "receipts/" + sale, 404);
const receipt = (earned) =>
  write(
    "receipts/" + sale,
    {
      name: "May",
      member: id,
      staff,
      bill: 2999,
      rate: 1000,
      earned,
      paid: 2999,
      spent: 0,
      closing: earned,
      balance: 0,
      last: "",
      id: sale,
    },
    "time",
  );
await check(staff, [wallet(2, sale)], 403);
await check(staff, [receipt(2)], 403);
await check(staff, [receipt(3), wallet(3, sale)], 403);
await check(cust, [receipt(2), wallet(2, sale)], 403);
await check(staff, [receipt(2), wallet(2, sale)]);
await check(staff, [receipt(2), wallet(2, sale)], 403);
await check(staff, "receipts/" + sale);
const next = randomUUID();
const spend = write(
  "receipts/" + next,
  {
    name: "May",
    member: id,
    staff,
    bill: 1001,
    rate: 1000,
    earned: 0,
    paid: 999,
    spent: 2,
    closing: 0,
    balance: 2,
    last: sale,
    id: next,
  },
  "time",
);
await check(staff, [spend, wallet(0, next)]);
console.log("Firestore access and paired checkout assertions passed");
