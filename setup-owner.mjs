// Run only from a trusted local terminal. Never import from browser code.
import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join, resolve } from "node:path";
async function setup() {
  const path = resolve(
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
      "../.secrets/firebase-admin.json",
  );
  if (path.startsWith(process.cwd() + "/"))
    throw Error("Keep the key outside the web root.");
  const key = JSON.parse(readFileSync(path, "utf8"));
  const config = JSON.parse(process.env.VITE_FIREBASE_CONFIG);
  if (key.project_id !== config.projectId)
    throw Error("Firebase projects do not match.");
  initializeApp({ credential: cert(key) });
  const db = getFirestore(),
    auth = getAuth();
  if (
    !(await db.collection("staff").where("role", "==", "owner").limit(1).get())
      .empty
  )
    throw Error("Owner already exists.");
  const email = process.env.OWNER_EMAIL || "owner@example.test",
    password = randomBytes(24).toString("base64url");
  writeFileSync(
    join(dirname(path), "owner.txt"),
    email + "\n" + password + "\n",
    { mode: 0o600, flag: "wx" },
  );
  const user = await auth.createUser({ email, password, displayName: "Owner" });
  try {
    await db.runTransaction(async (tx) => {
      const rate = db.doc("settings/earning");
      if (!(await tx.get(rate)).exists) tx.create(rate, { rate: 1000 });
      tx.create(db.doc("staff/" + user.uid), {
        name: "Owner",
        email,
        role: "owner",
        changed: FieldValue.serverTimestamp(),
      });
    });
  } catch (e) {
    await auth.deleteUser(user.uid);
    throw e;
  }
  console.log(
    "Owner created. Sign-in details are in owner.txt beside the private key.",
  );
}
setup().catch((e) => {
  console.error(
    "Owner setup stopped.",
    e.code || "Check the project, key and existing owner.",
  );
  process.exitCode = 1;
});
