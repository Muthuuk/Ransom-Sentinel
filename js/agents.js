/* agents.js - the agents inside Ransom-Sentinel. No screens here, so every function can be tested by itself.
 *
 *   scenarioAgent     writes the story for the chosen organisation
 *   consequenceAgent  works out what each decision does to services, trust and recovery time
 *   ruleGuard         three fixed rules for serious mistakes. They can lower the final result but never raise it
 *   coachAgent        scores the run, explains each decision and writes the improvement plan
 *   readinessAgent    turns the ten yes/no questions into a list of gaps
 *
 * The score measures the choices made in a made-up story. A high score does not prove that an organisation is
 * prepared, and the exercise is not an audit.
 */
(function (global) {
  "use strict";
  const K = global.RSKnowledge || require("./knowledge.js");
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const START = { services: 100, trust: 100, days: 0, data: 0 };

  const LEVELS = {
    strong: { level: "strong", label: "Well prepared in this exercise", colour: "green", says: "Most decisions followed recommended practice." },
    developing: { level: "developing", label: "Getting there", colour: "amber", says: "Some decisions followed recommended practice and some would have made things worse." },
    weak: { level: "weak", label: "Needs work", colour: "red", says: "Several decisions would have made a real attack much worse." },
  };
  const RANK = { weak: 0, developing: 1, strong: 2 };

  /* The three serious mistakes. Each one caps the final result, whatever the other answers were. */
  const CRITICAL = {
    paid: { cap: "weak", text: "Fixed rule: paying the ransom in secret caps the result at \"Needs work\"." },
    hidden: { cap: "weak", text: "Fixed rule: hiding a reportable data breach caps the result at \"Needs work\"." },
    late: { cap: "developing", text: "Fixed rule: missing the 72-hour reporting deadline caps the result at \"Getting there\"." },
  };

  /** Replace {words} with the organisation's own words. Unknown words are left as they are. */
  function fill(text, org) {
    const out = String(text).replace(/\{(\w+)\}/g, (m, key) => (Object.prototype.hasOwnProperty.call(org, key) ? org[key] : m));
    // An inserted phrase can land at the start of a sentence, so every sentence gets its capital letter back.
    return out.replace(/(^|[.!?]\s+)([a-z])/g, (m, gap, letter) => gap + letter.toUpperCase());
  }

  /* ---------- scenario agent ---------- */
  function scenarioAgent(orgId) {
    const org = K.ORGS[orgId] || K.ORGS.hospital;
    return K.DECISIONS.map((d, i) => ({
      id: d.id, number: i + 1, when: d.when, title: d.title, area: K.AREAS[d.id], story: fill(d.story, org), ask: d.ask,
      options: d.options.map((o) => ({ id: o.id, text: fill(o.text, org) })),
    }));
  }

  /** The option that was chosen, or the "no decision" record if the clock ran out or the id is unknown. */
  function optionOf(decisionId, optionId) {
    const d = K.DECISIONS.find((x) => x.id === decisionId);
    return (d && d.options.find((o) => o.id === optionId)) || K.TIMEOUT;
  }

  /* ---------- consequence agent ---------- */
  /** One step: the state before, the decision and the choice give the state after. Gauges stay between 0 and 100. */
  function consequenceAgent(state, decisionId, optionId) {
    const e = optionOf(decisionId, optionId).effect, s = state || START;
    return { services: clamp(s.services + (e.services || 0), 0, 100), trust: clamp(s.trust + (e.trust || 0), 0, 100), days: Math.max(0, s.days + (e.days || 0)), data: s.data + (e.data || 0) };
  }

  /* ---------- rule guard ---------- */
  /** choices: { decisionId: optionId }. Returns the serious mistakes found and the highest result still allowed. */
  function ruleGuard(choices) {
    const found = [];
    K.DECISIONS.forEach((d) => { const o = optionOf(d.id, (choices || {})[d.id]); if (o.critical && CRITICAL[o.critical]) found.push(o.critical); });
    let cap = "strong";
    found.forEach((c) => { if (RANK[CRITICAL[c].cap] < RANK[cap]) cap = CRITICAL[c].cap; });
    return { cap, rules: found.map((c) => CRITICAL[c].text), mistakes: found };
  }

  /* ---------- coach agent ---------- */
  /** Scores a whole run. Decisions with no answer count as "no decision". */
  function coachAgent(orgId, choices) {
    const org = K.ORGS[orgId] || K.ORGS.hospital, c = choices || {};
    let state = Object.assign({}, START), points = 0;
    const steps = K.DECISIONS.map((d, i) => {
      const o = optionOf(d.id, c[d.id]), best = d.options.find((x) => x.points === 3);
      state = consequenceAgent(state, d.id, c[d.id]);
      points += o.points;
      return { id: d.id, number: i + 1, when: d.when, title: d.title, area: K.AREAS[d.id], chosen: fill(o.text, org), points: o.points, result: fill(o.result, org), why: fill(o.why, org),
        best: fill(best.text, org), wasBest: o.points === 3, timedOut: o.id === "none", state: Object.assign({}, state) };
    });
    const max = K.DECISIONS.length * 3, percent = Math.round((100 * points) / max);
    const guard = ruleGuard(c);
    const earned = percent >= 80 ? "strong" : percent >= 50 ? "developing" : "weak";
    // The fixed rules can lower the result but never raise it.
    const level = RANK[guard.cap] < RANK[earned] ? guard.cap : earned;
    // Improvement plan: weakest decisions first.
    const plan = steps.filter((s) => !s.wasBest).sort((a, b) => a.points - b.points || a.number - b.number)
      .map((s) => ({ area: s.area, priority: s.points === 0 ? "First" : s.points === 1 ? "Soon" : "Later", action: K.ACTIONS[s.id] }));
    return Object.assign({ org: org.name, points, max, percent, earned, capped: level !== earned, rules: guard.rules, mistakes: guard.mistakes, steps, plan, final: state }, LEVELS[level]);
  }

  /* ---------- readiness agent ---------- */
  /** answers: { questionId: "yes" | "no" | "unsure" }. Anything other than "yes" is a gap. */
  function readinessAgent(answers) {
    const a = answers || {};
    const gaps = K.READINESS.filter((q) => a[q.id] !== "yes");
    const yes = K.READINESS.length - gaps.length;
    // The backup question matters most: without a separate, tested backup, nothing else makes recovery possible.
    const noBackup = a.backup !== "yes";
    const level = noBackup || yes < 5 ? "weak" : yes < 9 ? "developing" : "strong";
    const says = { strong: `${yes} of ${K.READINESS.length} in place.`, developing: `${yes} of ${K.READINESS.length} in place. Close the gaps below.`,
      weak: noBackup ? "Without a separate, tested backup you could not recover without the attackers. Start there." : `Only ${yes} of ${K.READINESS.length} in place.` }[level];
    const label = { strong: "Good foundations", developing: "Some gaps", weak: "Serious gaps" }[level];
    return { yes, total: K.READINESS.length, gaps: gaps.map((q) => ({ id: q.id, area: K.AREAS[q.area], text: q.text, action: K.READY_ACTIONS[q.id] })), level, label, colour: LEVELS[level].colour, says };
  }

  const A = { START, LEVELS, CRITICAL, fill, scenarioAgent, optionOf, consequenceAgent, ruleGuard, coachAgent, readinessAgent };
  if (typeof module !== "undefined" && module.exports) module.exports = A;
  global.RSAgents = A;
})(typeof window !== "undefined" ? window : globalThis);
