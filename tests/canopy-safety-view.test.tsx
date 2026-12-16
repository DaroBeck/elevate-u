import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { CanopySafety } from "../src/components/canopy/CanopyCollaboration";
import type { CanopyRoom } from "../src/lib/canopy";

const room: CanopyRoom = { id:"123", name:"Biology group", host:false, publicGroup:false, durationMs:1500000, status:"ready", remainingMs:1500000, deadline:null, members:[] };
const mutate = async () => true;
test("Canopy safety presents private defaults and clear actions without pretending offline storage is working", () => {
  const offline = renderToStaticMarkup(<CanopySafety room={room} mutate={mutate} busy={false} />);
  assert.match(offline, /Study logs are private unless you opt in/);
  assert.match(offline, /Leave group/);
  assert.match(offline, /storage isn’t enabled/);
  assert.doesNotMatch(offline, /Save report|>Block group</);
  const ready = renderToStaticMarkup(<CanopySafety room={{...room, collaboration:{agenda:"",tasks:[]}}} mutate={mutate} busy={false} />);
  assert.match(ready, /Leave group/);
  assert.match(ready, /Block group/);
  assert.match(ready, /Save report/);
  assert.match(ready, /not actively monitored/);
});
