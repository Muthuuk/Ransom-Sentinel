# Ransom-Sentinel

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25616574.svg)](https://doi.org/10.5281/zenodo.25616574)

Live app: https://ransom-sentinel.onrender.com

**Practise a ransomware attack before a real one.**

Ransom-Sentinel is a free practice exercise for the managers of hospitals, schools, councils, charities and small firms in the UK. A made-up organisation is attacked on a Monday morning. Your team makes nine decisions against the clock, sees what each one leads to, and gets a debrief and an improvement plan.

> Research prototype for teaching and evaluation. The story is invented. The score is not an audit, a certificate or legal advice, and a high score does not prove that an organisation is prepared.

## What it does

| Screen | What you get |
|---|---|
| 1. Run the exercise | Nine decisions, 60 seconds each (the clock can be turned off), with three gauges: services, trust and days to recover |
| 2. Debrief and score | What each choice led to, why, and the recommended practice |
| 3. Improvement plan | The weakest decisions as actions, most urgent first |
| 4. Readiness check | Ten statements about what is really in place today |
| 5. This is really happening | A red button on every screen: first-hour steps and UK contacts |
| 6. Give feedback | The shared evaluation form |
| 7. About and sources | Limits, scoring and privacy |

The nine decisions cover: stopping the spread, taking charge, keeping services running, the ransom, getting outside help, protecting people's data, telling people, recovering safely, and learning afterwards.

## How the result is worked out

Each decision scores 3 (recommended practice), 2 (reasonable), 1 (risky) or 0 (harmful), up to 27 points. 80% or more is "Well prepared in this exercise", 50% to 79% is "Getting there", and below 50% is "Needs work". Three fixed rules can lower a result but never raise it:

1. Paying the ransom in secret caps the result at "Needs work".
2. Hiding a reportable data breach caps the result at "Needs work".
3. Missing the 72-hour reporting deadline caps the result at "Getting there".

The points were set by the author from the official guidance listed in the app. They have not yet been reviewed by an independent incident-response specialist.

## Privacy

Answers stay in the browser tab and are not saved or sent. The only thing that leaves the device is an anonymous count of visits and button presses.

## Run it and test it

Open `index.html` in a browser. No installation is needed.

```
node tests/test_agents.js      # the story, the scoring and the fixed rules
python tests/test_browser.py   # every screen, in a real browser, at desktop and phone sizes
```

## Based on

Ramachandran, M. (2026) *Guide to AI for Cybersecurity*, Volumes 1 and 2. Springer. The shared screen code comes from [Trust-Sentinel](https://github.com/Muthuuk/Trust-Sentinel).

MIT licence.
