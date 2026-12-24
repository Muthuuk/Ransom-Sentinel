/* Tests for the agents inside Ransom-Sentinel. Run: node tests/test_agents.js */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const K = require("../js/knowledge.js");
const A = require("../js/agents.js");

const IDS = K.DECISIONS.map((d) => d.id), ORGS = Object.keys(K.ORGS), RANK = { weak: 0, developing: 1, strong: 2 };
const best = Object.fromEntries(IDS.map((id) => [id, K.DECISIONS.find((d) => d.id === id).options.find((o) => o.points === 3).id]));
const random = () => Object.fromEntries(IDS.map((id) => { const o = K.DECISIONS.find((d) => d.id === id).options; return [id, Math.random() < 0.15 ? "none" : o[Math.floor(Math.random() * o.length)].id]; }));

// Knowledge file: nine decisions, each with exactly one recommended option, a reason for every option, and an action for the plan.
assert.strictEqual(K.DECISIONS.length, 9);
K.DECISIONS.forEach((d) => {
  assert.ok(K.AREAS[d.id] && K.ACTIONS[d.id] && d.story && d.ask && d.when, d.id);
  assert.strictEqual(d.options.filter((o) => o.points === 3).length, 1, d.id + " needs exactly one recommended option");
  assert.ok(d.options.length >= 3 && d.options.some((o) => o.points <= 1), d.id);
  d.options.forEach((o) => { assert.ok([0, 1, 2, 3].includes(o.points) && o.result.length > 30 && o.why.length > 30 && o.effect, d.id + o.id); if (o.critical) assert.ok(A.CRITICAL[o.critical] && o.points === 0, d.id + o.id); });
});
assert.deepStrictEqual(K.DECISIONS.flatMap((d) => d.options.filter((o) => o.critical).map((o) => o.critical)).sort(), Object.keys(A.CRITICAL).sort());

// Scenario agent: every organisation gets a complete story with no unfilled {words}, and never sees the points.
ORGS.forEach((org) => {
  const s = A.scenarioAgent(org);
  assert.strictEqual(s.length, 9);
  s.forEach((d) => { const text = JSON.stringify(d); assert.ok(!/[{}]\w|\{\w+\}/.test(d.story + d.options.map((o) => o.text).join(" ")), org + " " + d.id); assert.ok(!/"points"|"critical"|"why"/.test(text), "the answer is visible in " + d.id); assert.ok(/^[A-Z£"]/.test(d.story)); });
  assert.ok(s[0].story.includes(K.ORGS[org].name));
});
assert.strictEqual(A.fill("{staff} report it. {people} arrive.", K.ORGS.school), "Teachers and office staff report it. Pupils and parents arrive.");
assert.strictEqual(A.fill("{unknown} stays", K.ORGS.school), "{unknown} stays");

// Coach agent: all recommended answers give full marks and the top result; no answers at all give the lowest.
ORGS.forEach((org) => {
  const top = A.coachAgent(org, best);
  assert.deepStrictEqual([top.points, top.percent, top.level, top.plan.length, top.rules.length], [27, 100, "strong", 0, 0], org);
  const none = A.coachAgent(org, {});
  assert.deepStrictEqual([none.points, none.level, none.plan.length], [0, "weak", 9], org);
  assert.ok(none.steps.every((s) => s.timedOut) && none.final.services < top.final.services && none.final.days > top.final.days);
});

// Fixed rules: each serious mistake caps the result even when every other answer is the recommended one.
const withMistake = (id, option) => A.coachAgent("hospital", Object.assign({}, best, { [id]: option }));
assert.deepStrictEqual([withMistake("pay", "c").level, withMistake("pay", "c").earned, withMistake("pay", "c").capped], ["weak", "strong", true]);
assert.deepStrictEqual([withMistake("data", "c").level, withMistake("data", "c").capped], ["weak", true]);
assert.deepStrictEqual([withMistake("data", "b").level, withMistake("data", "b").capped], ["developing", true]);
assert.ok(withMistake("pay", "c").rules[0].includes("paying the ransom") && withMistake("pay", "c").final.data === 1);
// One ordinary slip does not trigger a rule.
assert.deepStrictEqual([withMistake("lead", "b").level, withMistake("lead", "b").rules.length], ["strong", 0]);

// The fixed rules can lower a result but never raise it, and the plan lists exactly the decisions that were not the recommended one.
for (let i = 0; i < 600; i++) {
  const c = random(), r = A.coachAgent(ORGS[i % 4], c);
  assert.ok(RANK[r.level] <= RANK[r.earned], JSON.stringify(c));
  assert.strictEqual(r.capped, r.level !== r.earned);
  assert.ok(RANK[r.level] <= RANK[A.ruleGuard(c).cap]);
  assert.strictEqual(r.plan.length, r.steps.filter((s) => !s.wasBest).length);
  assert.strictEqual(r.points, r.steps.reduce((a, s) => a + s.points, 0));
  assert.ok(r.final.services >= 0 && r.final.services <= 100 && r.final.trust >= 0 && r.final.trust <= 100 && r.final.days >= 0);
  if (r.plan.length > 1) assert.ok(["First", "Soon", "Later"].indexOf(r.plan[0].priority) <= ["First", "Soon", "Later"].indexOf(r.plan[r.plan.length - 1].priority));
  // Changing any one answer to the recommended one never lowers the points.
  const id = IDS[i % 9];
  assert.ok(A.coachAgent(ORGS[i % 4], Object.assign({}, c, { [id]: best[id] })).points >= r.points);
}

// Odd input never breaks a run.
[undefined, null, {}, { contain: "zzz" }, { nonsense: "a" }, "text", 42].forEach((c) => { const r = A.coachAgent("no-such-org", c); assert.ok(r.max === 27 && r.org === K.ORGS.hospital.name && RANK[r.level] >= 0); });
assert.deepStrictEqual(A.consequenceAgent(null, "contain", "a"), { services: 90, trust: 100, days: 0, data: 0 });
assert.deepStrictEqual(A.consequenceAgent({ services: 5, trust: 3, days: 0, data: 0 }, "contain", "c"), { services: 0, trust: 0, days: 3, data: 0 });

// Readiness agent: anything other than "yes" is a gap, and a missing backup is always a serious gap.
const allYes = Object.fromEntries(K.READINESS.map((q) => [q.id, "yes"]));
assert.deepStrictEqual([A.readinessAgent(allYes).level, A.readinessAgent(allYes).gaps.length], ["strong", 0]);
assert.deepStrictEqual([A.readinessAgent({}).level, A.readinessAgent({}).gaps.length], ["weak", 10]);
assert.strictEqual(A.readinessAgent(Object.assign({}, allYes, { backup: "no" })).level, "weak");
assert.strictEqual(A.readinessAgent(Object.assign({}, allYes, { backup: "unsure" })).level, "weak");
assert.strictEqual(A.readinessAgent(Object.assign({}, allYes, { exercise: "no", policy: "unsure" })).level, "developing");
assert.strictEqual(K.READINESS.length, 10);
K.READINESS.forEach((q) => assert.ok(K.AREAS[q.area] && K.READY_ACTIONS[q.id], q.id));

// Contacts and the first-hour steps are complete, dated, and say the same thing everywhere.
const contacts = JSON.stringify(K.CONTACTS) + JSON.stringify(K.REAL);
["0300 123 2040", "reportfraud.police.uk", "101", "0303 123 1113", "ico.org.uk", "ncsc.gov.uk", "72 hours"].forEach((c) => assert.ok(contacts.includes(c), "missing " + c));
assert.ok(/\d{1,2} \w+ 20\d\d/.test(K.LAST_CHECKED) && K.LAW.checked === K.LAST_CHECKED);
// Any phone number quoted inside the story or the actions must be one of the checked contacts.
(JSON.stringify(K.DECISIONS) + JSON.stringify(K.ACTIONS)).replace(/\b0\d{3} \d{3} \d{4}\b/g, (n) => { assert.ok(JSON.stringify(K.CONTACTS).includes(n), "unchecked number " + n); return n; });
// The law on paying is described as announced, not as settled, because sources disagreed when it was checked.
assert.ok(/announced/.test(K.LAW.text) && /check the current position/.test(K.LAW.text));
assert.ok(!/is illegal|is now banned|has been banned/i.test(JSON.stringify(K.DECISIONS) + K.LAW.text));
// No result claims that an organisation is safe or certified.
Object.values(A.LEVELS).forEach((l) => assert.ok(!/\b(safe|secure|certified|compliant)\b/i.test(l.label + l.says)));
assert.ok(/in this exercise/.test(A.LEVELS.strong.label));

// Privacy: the app's own code has no way to send data, and both pages carry the security policy and the red button.
fs.readdirSync(path.join(__dirname, "../js")).forEach((f) => assert.ok(!/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage/.test(fs.readFileSync(path.join(__dirname, "../js", f), "utf8")), f));
["index.html", "guide.html"].forEach((f) => { const html = fs.readFileSync(path.join(__dirname, "..", f), "utf8"); assert.ok(html.includes("Content-Security-Policy") && /This is really happening/.test(html), f); });

// Both videos and their cover pictures are stored in the app.
const page = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const media = [...page.matchAll(/(?:<source src|poster)="([^"]+)"/g)].map((m) => m[1]);
assert.strictEqual(media.length, 4);
media.forEach((f) => assert.ok(fs.existsSync(path.join(__dirname, "..", f)), f));

// The version is the same everywhere it is written.
const v = /version: "([\d.]+)"/.exec(fs.readFileSync(path.join(__dirname, "../js/config.js"), "utf8"))[1];
assert.ok(fs.readFileSync(path.join(__dirname, "../CITATION.cff"), "utf8").includes("\nversion: " + v));
assert.ok(page.includes("v" + v));
assert.strictEqual(JSON.parse(fs.readFileSync(path.join(__dirname, "../.zenodo.json"), "utf8")).version, v);

console.log("All Ransom-Sentinel tests passed.");
