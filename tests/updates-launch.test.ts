import assert from "node:assert/strict";
import test from "node:test";
import { updatesPublic } from "../src/lib/updatesLaunch";

test("the public updates board needs an explicit official launch and is closed on previews", t => {
  const keys = ["ELEVATEU_OFFICIAL_LAUNCH", "VERCEL_ENV"] as const;
  const before = keys.map(key => process.env[key]);
  t.after(() => keys.forEach((key, index) => {
    const value = before[index];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }));
  process.env.VERCEL_ENV = "production";
  delete process.env.ELEVATEU_OFFICIAL_LAUNCH;
  assert.equal(updatesPublic(), false);
  process.env.ELEVATEU_OFFICIAL_LAUNCH = "true";
  assert.equal(updatesPublic(), false);
  process.env.ELEVATEU_OFFICIAL_LAUNCH = "1";
  assert.equal(updatesPublic(), true);
  process.env.VERCEL_ENV = "preview";
  assert.equal(updatesPublic(), false);
});
