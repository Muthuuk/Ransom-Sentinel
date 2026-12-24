/* app.js - the screens of Ransom-Sentinel.
 *   1 Run the exercise   2 Debrief and score   3 Improvement plan   4 Readiness check
 *   5 This is really happening   6 Give feedback   7 About and sources
 * All scoring happens in agents.js. Nothing here is typed in by the user except button presses and yes/no answers.
 */
(function () {
  "use strict";
  const { h, $, esc } = Core;
  const K = window.RSKnowledge, A = window.RSAgents, CFG = window.APP_CONFIG;
  const state = { org: "hospital", clock: true, seconds: CFG.secondsPerDecision, step: -1, choices: {}, shown: null, ready: {}, done: false, order: {} };
  let ticker = null;

  const pill = (x) => `<span class="pill ${x.colour}">${esc(x.label)}</span>`;
  const wrap = (html) => h("div", { class: "scroll", html });
  const stopClock = () => { if (ticker) { clearInterval(ticker); ticker = null; } };
  const go = (id) => { stopClock(); Core.open(id); window.scrollTo({ top: $("#panel").offsetTop - 10, behavior: "smooth" }); };
  const realButton = () => h("button", { class: "btn3d small danger", type: "button", "data-count": "real-inline", onclick: () => go("real") }, "This is really happening");
  const run = () => A.coachAgent(state.org, state.choices);
  const scenario = () => A.scenarioAgent(state.org);

  /** The three gauges: how much is still running, how much trust is left, and how long recovery will take. */
  function gauges(s) {
    const tile = (big, small, bad) => h("div", { class: "stat" + (bad ? " bad" : "") }, h("b", {}, big), h("span", {}, small));
    return h("div", { class: "tiles-stats", role: "group", "aria-label": "State of the organisation" },
      tile(s.services + "%", "of services running", s.services < 50), tile(s.trust + "%", "public and staff trust", s.trust < 50), tile(String(s.days), s.days === 1 ? "day to recover so far" : "days to recover so far", s.days > 7));
  }

  /* ---------- 1. Run the exercise ---------- */
  function renderExercise(p) {
    stopClock();
    if (state.step < 0) return renderSetup(p);
    const list = scenario(), d = list[state.step], before = state.step ? run().steps[state.step - 1].state : A.START;
    const card = h("div", { class: "card inject" },
      h("p", { class: "when" }, `Decision ${d.number} of ${list.length} · ${d.when} · ${K.ORGS[state.org].name} (made-up)`),
      h("h2", {}, d.title), h("p", { class: "story" }, d.story));

    if (state.shown === d.id) {
      // The outcome of the choice just made.
      const s = run().steps[state.step];
      card.append(h("div", { class: "result " + (s.points === 3 ? "green" : s.points === 2 ? "amber" : "red"), role: "status" },
        h("p", {}, h("b", {}, s.timedOut ? "The clock ran out. " : "You chose: "), s.timedOut ? "" : s.chosen),
        h("p", {}, h("b", {}, "What happened: "), s.result), h("p", {}, h("b", {}, "Why: "), s.why),
        s.wasBest ? h("p", {}, h("b", {}, "This is the recommended practice.")) : h("p", {}, h("b", {}, "Recommended: "), s.best)),
        gauges(s.state),
        h("div", { class: "row" }, h("button", { class: "btn3d gold", type: "button", id: "btnNext", "data-count": "next-decision", onclick: () => {
          state.shown = null;
          if (state.step + 1 >= list.length) { state.done = true; state.step = -1; Core.trace("Explain", "Coach: the exercise is complete. Opening the debrief.", "check"); go("debrief"); }
          else { state.step++; Core.open("exercise"); $("#panel").scrollIntoView({ behavior: "smooth", block: "start" }); }
        } }, state.step + 1 >= list.length ? "See the debrief" : "Next decision")));
      p.append(card);
      return;
    }

    const choose = (optionId) => {
      stopClock();
      state.choices[d.id] = optionId; state.shown = d.id;
      const s = run().steps[state.step];
      Core.trace("Act", `Consequence agent: decision ${d.number} (${d.area.toLowerCase()}) scored ${s.points} of 3. Services ${s.state.services}%, trust ${s.state.trust}%.`, s.points === 0 ? "alert" : "");
      Core.open("exercise");
    };
    card.append(gauges(before), h("h3", {}, d.ask));
    if (state.clock) {
      let left = state.seconds;
      const label = h("span", {}, `Time left: ${left} seconds`), bar = h("div", { class: "clock-bar" }, h("i", { style: "width:100%" }));
      card.append(h("div", { class: "clock", id: "clock", role: "timer" }, label, bar));
      ticker = setInterval(() => {
        left--;
        label.textContent = `Time left: ${Math.max(left, 0)} seconds`;
        bar.firstChild.style.width = Math.max(0, (100 * left) / state.seconds) + "%";
        if (left <= 10) bar.classList.add("low");
        if (left <= 0) choose("none");
      }, 1000);
    }
    // The answers are shown in a different order on every run, so the recommended one cannot be found by its position.
    if (!state.order[d.id]) state.order[d.id] = d.options.map((o) => o.id).sort(() => Math.random() - 0.5);
    const shuffled = state.order[d.id].map((id) => d.options.find((o) => o.id === id));
    card.append(h("div", { class: "options" }, ...shuffled.map((o) => h("button", { class: "option", type: "button", "data-option": o.id, "data-count": "choose-option", onclick: () => choose(o.id) }, o.text))));
    p.append(card, h("div", { class: "row" }, realButton(),
      h("button", { class: "btn3d small light", type: "button", "data-count": "restart", onclick: () => { reset(); Core.open("exercise"); } }, "Start again")));
  }

  function reset() { stopClock(); state.step = -1; state.choices = {}; state.shown = null; state.done = false; state.order = {}; }

  function renderSetup(p) {
    const orgs = h("div", { class: "options" }, ...Object.entries(K.ORGS).map(([id, o]) => {
      const input = h("input", { type: "radio", name: "org", id: "org_" + id, value: id, onchange: () => { state.org = id; } });
      input.checked = state.org === id;
      return h("label", { class: "check org", for: "org_" + id }, input, h("span", {}, h("b", {}, o.label), ` - ${o.name}`));
    }));
    const clock = h("input", { type: "checkbox", id: "rs_clock", onchange: (e) => { state.clock = e.target.checked; } });
    clock.checked = state.clock;
    p.append(h("div", { class: "card" }, h("h2", {}, "Practise a ransomware attack"),
      h("p", {}, "Ransomware is a program that locks an organisation's files and demands payment to unlock them. In this exercise a made-up organisation is attacked on a Monday morning. You make nine decisions, see what each one leads to, and get a debrief and an improvement plan."),
      h("p", { class: "hint" }, "It takes about 10 minutes. It works best with your management team around one screen, agreeing each answer together. Every name and figure is invented."),
      h("h3", {}, "Choose the kind of organisation"), orgs,
      h("label", { class: "check", for: "rs_clock" }, clock, `Use the clock: ${state.seconds} seconds for each decision, as in a real attack`),
      h("p", { class: "hint" }, "Untick the clock if you prefer to read and discuss at your own pace, or if you use a screen reader."),
      h("div", { class: "row" },
        h("button", { class: "btn3d gold", type: "button", id: "btnStart", "data-count": "start-exercise", onclick: () => {
          reset(); state.step = 0;
          Core.trace("Plan", `Scenario agent: wrote a nine-decision story for ${K.ORGS[state.org].name}, a made-up ${K.ORGS[state.org].label.toLowerCase()}.`);
          Core.open("exercise"); $("#panel").scrollIntoView({ behavior: "smooth", block: "start" });
        } }, "Start the exercise"),
        h("button", { class: "btn3d light", type: "button", id: "btnExample", "data-count": "example-run", onclick: () => { example(); go("debrief"); } }, "See an example debrief"),
        realButton())));
  }

  /** A finished run with a mixture of good and poor choices, for the guided tour and for a quick look. */
  function example() {
    reset();
    state.choices = { contain: "a", lead: "b", continue: "a", pay: "a", report: "b", data: "b", communicate: "b", recover: "a", learn: "a" };
    state.done = true;
    Core.trace("Plan", "Loaded an example run with a mixture of good and poor choices.");
  }

  /* ---------- 2. Debrief and score ---------- */
  function renderDebrief(p) {
    stopClock();
    if (!state.done) { p.append(h("div", { class: "card" }, h("h2", {}, "Debrief and score"), h("p", {}, "Finish the exercise first, or look at an example."),
      h("div", { class: "row" }, h("button", { class: "btn3d gold", type: "button", onclick: () => go("exercise") }, "Go to the exercise"), h("button", { class: "btn3d light", type: "button", id: "btnExample2", onclick: () => { example(); Core.open("debrief"); } }, "See an example debrief")))); return; }
    const r = run();
    p.append(h("div", { class: "card" }, h("h2", {}, "Debrief: " + r.org),
      h("div", { class: "result " + r.colour, role: "status" }, h("div", { html: pill(r) }),
        h("p", { class: "says" }, h("b", {}, `${r.points} of ${r.max} points (${r.percent}%). `), r.says), ...r.rules.map((x) => h("p", {}, x)),
        r.capped ? h("p", { class: "hint" }, "The points alone would have given a higher result. The fixed rules lowered it because of a serious mistake.") : null),
      h("h3", {}, "Where the organisation ended up"), gauges(r.final),
      r.final.data ? h("p", { class: "result red" }, "Personal data ended up more exposed than it needed to be, because of the choices about payment or reporting.") : null,
      Charts.bars({ title: "Points for each decision", note: "3 is the recommended practice.", max: 3, series: [{ name: "Points" }], format: (n) => n + " of 3", rows: r.steps.map((s) => ({ label: `${s.number}. ${s.area}`, values: [s.points] })) }),
      h("p", { class: "hint" }, "This score reflects choices made in a made-up story. It is not an audit and does not prove that an organisation is prepared.")));
    p.append(h("div", { class: "card" }, h("h2", {}, "Decision by decision"),
      wrap(`<table class="data stack"><tr><th>Decision</th><th>What was chosen</th><th>What happened and why</th><th>Recommended</th></tr>${r.steps.map((s) =>
        `<tr><td><b>${s.number}. ${esc(s.title)}</b><br><span class="hint">${esc(s.when)}</span></td><td>${esc(s.chosen)}<br><span class="pill ${s.points === 3 ? "green" : s.points === 2 ? "amber" : "red"}">${s.points} of 3</span></td><td>${esc(s.result)} ${esc(s.why)}</td><td>${s.wasBest ? "This was the recommended practice." : esc(s.best)}</td></tr>`).join("")}</table>`),
      h("div", { class: "row" }, h("button", { class: "btn3d gold", type: "button", "data-count": "next-plan", onclick: () => go("plan") }, "See the improvement plan"),
        h("button", { class: "btn3d", type: "button", "data-count": "report-debrief", onclick: () => Core.exportReport() }, "Download report"),
        h("button", { class: "btn3d light", type: "button", "data-count": "again", onclick: () => { reset(); go("exercise"); } }, "Run it again"))));
    Core.trace("Check", `Rule guard: ${r.rules.length ? r.rules.length + " fixed rule(s) applied." : "no fixed rule applied."} Result: ${r.label.toLowerCase()}.`, r.rules.length ? "alert" : "check");
    Core.addReport("Exercise debrief: " + r.org, `<p><b>Result: ${esc(r.label)}.</b> ${r.points} of ${r.max} points (${r.percent}%). ${esc(r.says)}</p>${r.rules.map((x) => `<p>${esc(x)}</p>`).join("")}
      <p>At the end: ${r.final.services}% of services running, ${r.final.trust}% trust, ${r.final.days} days to recover.</p>
      <table><tr><th>Decision</th><th>Chosen</th><th>Points</th><th>What happened and why</th><th>Recommended</th></tr>${r.steps.map((s) => `<tr><td>${s.number}. ${esc(s.title)} (${esc(s.when)})</td><td>${esc(s.chosen)}</td><td>${s.points} of 3</td><td>${esc(s.result)} ${esc(s.why)}</td><td>${s.wasBest ? "As chosen" : esc(s.best)}</td></tr>`).join("")}</table>`);
  }

  /* ---------- 3. Improvement plan ---------- */
  function renderPlan(p) {
    stopClock();
    const r = state.done ? run() : null, ready = Object.keys(state.ready).length === K.READINESS.length ? A.readinessAgent(state.ready) : null;
    const card = h("div", { class: "card" }, h("h2", {}, "Improvement plan"));
    if (!r && !ready) { card.append(h("p", {}, "The plan is built from your exercise and your readiness check. Do at least one of them first."),
      h("div", { class: "row" }, h("button", { class: "btn3d gold", type: "button", onclick: () => go("exercise") }, "Go to the exercise"), h("button", { class: "btn3d light", type: "button", onclick: () => go("ready") }, "Go to the readiness check"))); p.append(card); return; }
    let html = "";
    if (r) {
      card.append(h("h3", {}, "From the exercise"));
      if (!r.plan.length) card.append(h("p", {}, "Every decision followed recommended practice. Run the exercise again with a different organisation, or with colleagues who were not here."));
      else { const t = `<table class="data stack"><tr><th>When</th><th>Skill</th><th>What to do</th></tr>${r.plan.map((x) => `<tr><td><b>${esc(x.priority)}</b></td><td>${esc(x.area)}</td><td>${esc(x.action)}</td></tr>`).join("")}</table>`; card.append(wrap(t)); html += "<h3>From the exercise</h3>" + t; }
    }
    if (ready) {
      card.append(h("h3", {}, "From the readiness check"));
      if (!ready.gaps.length) card.append(h("p", {}, "All ten foundations are in place. Keep testing them."));
      else { const t = `<table class="data stack"><tr><th>Skill</th><th>What to do</th></tr>${ready.gaps.map((g) => `<tr><td>${esc(g.area)}</td><td>${esc(g.action)}</td></tr>`).join("")}</table>`; card.append(wrap(t)); html += "<h3>From the readiness check</h3>" + t; }
    } else card.append(h("p", { class: "hint" }, "Add the readiness check to see what is missing in your own organisation today."), h("div", { class: "row" }, h("button", { class: "btn3d small light", type: "button", onclick: () => go("ready") }, "Do the readiness check")));
    card.append(h("p", { class: "hint" }, "\"First\" means the choice would have caused serious harm. Agree an owner and a date for each line."),
      h("div", { class: "row" }, h("button", { class: "btn3d", type: "button", "data-count": "report-plan", onclick: () => Core.exportReport() }, "Download report")));
    p.append(card);
    if (html) Core.addReport("Improvement plan", html);
    Core.trace("Explain", `Coach: wrote an improvement plan with ${(r ? r.plan.length : 0) + (ready ? ready.gaps.length : 0)} action(s).`, "check");
  }

  /* ---------- 4. Readiness check ---------- */
  function renderReady(p) {
    stopClock();
    const box = h("div", { id: "readyResult", "aria-live": "polite" });
    const draw = () => {
      box.innerHTML = "";
      if (Object.keys(state.ready).length < K.READINESS.length) { box.append(h("p", { class: "result" }, "Answer all ten to see the result. If you are not sure, choose \"Not sure\".")); return; }
      const r = A.readinessAgent(state.ready);
      box.append(h("div", { class: "result " + r.colour, role: "status" }, h("div", { html: pill(r) }), h("p", { class: "says" }, h("b", {}, r.says)),
        r.gaps.length ? h("ul", {}, ...r.gaps.map((g) => h("li", {}, g.action))) : null,
        h("div", { class: "row" }, h("button", { class: "btn3d gold", type: "button", "data-count": "ready-plan", onclick: () => go("plan") }, "Add to the improvement plan"))));
      Core.trace("Check", `Readiness agent: ${r.yes} of ${r.total} foundations in place.`, r.level === "weak" ? "alert" : "check");
      Core.addReport("Readiness check", `<p><b>${esc(r.label)}.</b> ${esc(r.says)}</p><table><tr><th>Statement</th><th>Answer</th></tr>${K.READINESS.map((q) => `<tr><td>${esc(q.text)}</td><td>${esc({ yes: "Yes", no: "No", unsure: "Not sure" }[state.ready[q.id]])}</td></tr>`).join("")}</table>`);
    };
    const card = h("div", { class: "card" }, h("h2", {}, "Readiness check"), h("p", {}, "Ten statements about what your own organisation has in place today. Answer \"Yes\" only if you could show it to someone else."));
    K.READINESS.forEach((q, i) => {
      const group = h("fieldset", { class: "power" }, h("legend", {}, `${i + 1}. ${q.text}`));
      [["yes", "Yes"], ["no", "No"], ["unsure", "Not sure"]].forEach(([v, t]) => {
        const id = `ready_${q.id}_${v}`, input = h("input", { type: "radio", name: "ready_" + q.id, id, value: v, onchange: () => { state.ready[q.id] = v; draw(); } });
        input.checked = state.ready[q.id] === v;
        group.append(h("label", { class: "check", for: id }, input, t));
      });
      card.append(group);
    });
    p.append(card, box);
    draw();
  }

  /* ---------- 5. This is really happening ---------- */
  function renderReal(p) {
    stopClock();
    p.append(h("div", { class: "card help" }, h("h2", {}, "If an attack is really happening"),
      h("p", { class: "result red" }, h("b", {}, "Stop the exercise. "), "These are the first-hour steps from official UK guidance. Print this page now if you can, because you may lose access to this screen."),
      h("ol", { class: "steps" }, ...K.REAL.map((s) => h("li", {}, s))),
      h("div", { class: "row" }, h("button", { class: "btn3d", type: "button", "data-count": "report-real", onclick: () => Core.exportReport() }, "Download these steps"),
        h("button", { class: "btn3d light", type: "button", "data-count": "print-real", onclick: () => window.print() }, "Print this page"))));
    p.append(h("div", { class: "card" }, h("h2", {}, "Who to contact in the UK"),
      wrap(`<table class="data stack"><tr><th>Who</th><th>How</th><th>Notes</th></tr>${K.CONTACTS.map((c) => `<tr><td><b>${esc(c.who)}</b></td><td>${esc(c.how)}</td><td>${esc(c.note)}</td></tr>`).join("")}</table>`),
      h("h3", {}, "About paying the ransom"), h("p", {}, K.LAW.text), h("p", {}, K.LAW.advice),
      h("p", { class: "hint" }, `Details last checked on ${K.LAST_CHECKED}. Ransom-Sentinel is a research prototype and is not connected to any of these services. It is not legal advice.`)));
    Core.addReport("If an attack is really happening: the first hour", `<ol>${K.REAL.map((s) => `<li>${esc(s)}</li>`).join("")}</ol><table><tr><th>Who</th><th>How</th><th>Notes</th></tr>${K.CONTACTS.map((c) => `<tr><td>${esc(c.who)}</td><td>${esc(c.how)}</td><td>${esc(c.note)}</td></tr>`).join("")}</table>`);
    Core.trace("Explain", "Coach: showed the first-hour steps and contacts.", "check");
  }

  /* ---------- 6. Give feedback ---------- */
  function renderFeedback(p) {
    stopClock();
    p.append(h("div", { class: "card" }, h("h2", {}, "Help to improve Ransom-Sentinel"),
      h("p", {}, "The short form opens in a new tab. It is anonymous unless you choose to leave an email address. Please do not describe a real incident in a way that identifies your organisation."),
      h("div", { class: "row" }, h("a", { class: "btn3d gold", href: CFG.msFormsUrl, target: "_blank", rel: "noopener", "data-count": "feedback-form" }, "Open the feedback form"))));
  }

  /* ---------- 7. About ---------- */
  function renderAbout(p) {
    stopClock();
    p.append(h("div", { class: "card" }, h("h2", {}, "About Ransom-Sentinel"),
      h("p", {}, "Ransom-Sentinel lets a management team practise a ransomware attack safely, before a real one. It was made by Prof Muthu Ramachandran to accompany his Springer books on AI for cybersecurity."),
      h("p", { class: "result" }, K.FACTS.text + " (" + K.FACTS.source + ".)"),
      h("h3", {}, "What it cannot do"),
      h("ul", {}, h("li", {}, "The story is made up and simplified. A real attack is messier and lasts longer."), h("li", {}, "The score reflects nine choices in a story. It is not an audit or a certificate, and a high score does not prove that you are prepared."),
        h("li", {}, "It does not look at, test or connect to any of your systems."), h("li", {}, "It is written for the UK. Reporting duties and contacts differ elsewhere."), h("li", {}, "It is not legal advice.")),
      h("h3", {}, "How the result is worked out"),
      h("p", {}, "Each decision scores 3 (recommended practice), 2 (reasonable), 1 (risky) or 0 (harmful). Nine decisions give up to 27 points."),
      wrap(`<table class="data stack"><tr><th>Result</th><th>When it appears</th></tr>
        <tr><td><span class="pill green">Well prepared in this exercise</span></td><td>80% or more, and no serious mistake</td></tr>
        <tr><td><span class="pill amber">Getting there</span></td><td>50% to 79%</td></tr>
        <tr><td><span class="pill red">Needs work</span></td><td>Below 50%</td></tr></table>`),
      h("p", {}, "Three fixed rules can lower a result but never raise it:"),
      h("ol", {}, ...Object.values(A.CRITICAL).map((c) => h("li", {}, c.text.replace("Fixed rule: ", "").replace(/^./, (x) => x.toUpperCase())))),
      h("p", { class: "hint" }, "The points for each option were set by the author from the official guidance listed below. They have not yet been reviewed by an independent incident-response specialist.")));
    p.append(h("div", { class: "card" }, h("h2", {}, "Your privacy"),
      h("p", {}, "Your answers stay in this browser tab and disappear when you close or refresh it. The app sends only an anonymous count of visits and button presses. Reports are made on your own device."),
      h("h3", {}, "Sources"), wrap(`<table class="data stack"><tr><th>Source</th><th>Used for</th></tr>${K.SOURCES.map(([n, u, w]) => `<tr><td><a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a></td><td>${esc(w)}</td></tr>`).join("")}</table>`),
      h("p", { class: "hint" }, `Contact details and the legal position were last checked on ${K.LAST_CHECKED}. Version ${CFG.version}.`)));
  }

  /* ---------- start ---------- */
  const tour = [
    { module: "exercise", title: "Choose an organisation", text: "Pick a hospital, school, council or charity. Every name and figure is made up. You can turn the clock off.", action: () => { reset(); Core.open("exercise"); } },
    { module: "exercise", title: "Nine decisions", text: "Each decision shows the situation, three gauges and a clock. Choose one answer.", action: () => { reset(); state.clock = false; state.step = 0; Core.open("exercise"); } },
    { module: "exercise", title: "See what happens", text: "After each choice you see what it led to, why, and the recommended practice.", action: () => { reset(); state.clock = false; state.step = 0; state.choices.contain = "c"; state.shown = "contain"; Core.open("exercise"); } },
    { module: "debrief", title: "Debrief and score", text: "At the end you get a result, the points for each decision, and where the organisation ended up.", action: () => { example(); Core.open("debrief"); } },
    { module: "plan", title: "Improvement plan", text: "The weakest decisions become a short list of actions, most urgent first.", action: () => { example(); Core.open("plan"); } },
    { module: "ready", title: "Readiness check", text: "Ten yes or no statements about your own organisation today. A separate, tested backup matters most." },
    { module: "real", title: "The red button", text: "\"This is really happening\" is on every screen. It gives the first-hour steps and who to phone." },
  ];
  Core.init({ tour, modules: [
    { id: "exercise", icon: "⏱️", label: "1. Run the exercise", desc: "Nine decisions against the clock", render: renderExercise, color: "#1F2A44" },
    { id: "debrief", icon: "📋", label: "2. Debrief and score", desc: "What each choice led to, and why", render: renderDebrief, color: "#2C5282" },
    { id: "plan", icon: "✅", label: "3. Improvement plan", desc: "What to fix first", render: renderPlan, color: "#1E6B3A" },
    { id: "ready", icon: "🧰", label: "4. Readiness check", desc: "Ten foundations to have in place", render: renderReady, color: "#1B6F7A" },
    { id: "real", icon: "🆘", label: "5. This is really happening", desc: "First-hour steps and who to phone", render: renderReal, color: "#A93226" },
    { id: "feedback", icon: "💬", label: "6. Give feedback", desc: "Help to improve the app", render: renderFeedback, color: "#8A5A00" },
    { id: "about", icon: "ℹ️", label: "7. About and sources", desc: "Limits, scoring and privacy", render: renderAbout, color: "#475569" },
  ] });
  $("#btnReal") && $("#btnReal").addEventListener("click", () => go("real"));
  if (location.hash === "#real") Core.open("real");
  // A small hook so that the automatic tests can shorten the clock.
  window.RSApp = { setSeconds: (n) => { state.seconds = n; } };
})();
