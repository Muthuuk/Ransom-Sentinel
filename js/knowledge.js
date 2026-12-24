/* knowledge.js - everything Ransom-Sentinel "knows". No logic here: only lists that a person can read and correct.
 *
 *   ORGS       the four made-up organisations the exercise can be run for
 *   AREAS      the nine skills the exercise practises, one per decision
 *   DECISIONS  the nine decisions, each with its options, points, consequences and the reason
 *   READINESS  ten yes/no questions about what is in place today
 *   REAL       what to do in the first hour if an attack is really happening
 *   CONTACTS   who to contact in the UK, with the date the details were last checked
 *   LAW        the position on paying ransoms, with the date it was checked
 *
 * Words in {curly brackets} are replaced with the chosen organisation's own words, so one story fits all four.
 * Every organisation, name and sum of money in the exercise is invented.
 */
(function (global) {
  "use strict";
  const K = {};
  K.LAST_CHECKED = "24 December 2026";

  /* ---------- the four made-up organisations ---------- */
  K.ORGS = {
    hospital: { label: "Hospital", name: "Moorfield General Hospital", service: "the appointment and patient record systems", people: "patients", data: "patient records",
      fallback: "paper forms and the downtime packs kept on each ward", priority: "emergency care and booked operations", lead: "the on-call director", demand: "£1.2 million", staff: "clinical and office staff" },
    school: { label: "School", name: "Ashgrove Academy", service: "registers, email and the pupil record system", people: "pupils and parents", data: "pupil and safeguarding records",
      fallback: "paper registers and the printed emergency contact list", priority: "safeguarding, registration and exam classes", lead: "the headteacher", demand: "£180,000", staff: "teachers and office staff" },
    council: { label: "Council", name: "Calderbrook Borough Council", service: "the benefits, housing and social care systems", people: "residents", data: "social care and benefits records",
      fallback: "phone lines and paper forms for urgent cases", priority: "social care, emergency housing and benefit payments", lead: "the duty chief officer", demand: "£2.5 million", staff: "council officers" },
    charity: { label: "Charity or small firm", name: "Riverside Community Trust", service: "email, the shared files and the supporter database", people: "supporters and clients", data: "supporter and client records",
      fallback: "mobile phones and a printed list of today's appointments", priority: "today's client appointments and the payroll run", lead: "the chief executive", demand: "£45,000", staff: "staff and volunteers" },
  };

  /* ---------- the nine skills ---------- */
  K.AREAS = {
    contain: "Stopping the spread", lead: "Taking charge", continue: "Keeping services running", pay: "Deciding about the ransom", report: "Getting outside help",
    data: "Protecting people's data", communicate: "Telling people", recover: "Recovering safely", learn: "Learning afterwards",
  };

  /* ---------- the nine decisions ---------- */
  /* points: 3 = recommended practice, 2 = reasonable, 1 = risky, 0 = harmful.
   * effect: what the choice does to the four gauges. services and trust are percentages (start 100, lower is worse);
   *         days is added to the recovery time; data: 1 means more personal data ends up exposed.
   * critical: a mistake so serious that the fixed rules cap the final result, whatever the other answers were. */
  K.DECISIONS = [
    { id: "contain", when: "Monday 07:40", title: "Files will not open",
      story: "{staff} at {name} report that files will not open. A message on several screens says the files are locked and demands payment. More screens are showing it every few minutes.",
      ask: "What is your first move?",
      options: [
        { id: "a", text: "Disconnect the affected computers from the network and Wi-Fi, but leave them switched on", points: 3, effect: { services: -10, trust: 0, days: 0 },
          result: "The spread stops at about a fifth of your computers. Leaving them on keeps the clues that investigators need.", why: "Cutting the network link is the fastest way to stop ransomware moving between machines." },
        { id: "b", text: "Switch every computer off at the wall", points: 2, effect: { services: -25, trust: 0, days: 1 },
          result: "The spread stops, but everything is now off, including systems that were not affected, and some clues are lost.", why: "It works as a last resort, but it stops healthy systems too and can destroy information that helps recovery." },
        { id: "c", text: "Ask staff to restart their computers and carry on", points: 0, effect: { services: -45, trust: -5, days: 3 },
          result: "Restarting does nothing. Within the hour, most computers and the main servers are locked.", why: "Every minute a locked computer stays on the network, the damage grows." },
        { id: "d", text: "Do nothing until the IT supplier arrives at 09:00", points: 0, effect: { services: -40, trust: -5, days: 3 },
          result: "By 09:00 the ransomware has reached the servers and the backups that were connected to them.", why: "The first hour matters most. Someone on site must be allowed to disconnect things without waiting." },
      ] },
    { id: "lead", when: "Monday 07:55", title: "Who is in charge?",
      story: "Phones are ringing. Three managers are giving different instructions. Email may not be safe to use, because the attackers could be reading it.",
      ask: "How do you organise the response?",
      options: [
        { id: "a", text: "Start the incident plan: {lead} leads, one person keeps a written log, and the team talks by phone, not email", points: 3, effect: { services: 0, trust: 5, days: -1 },
          result: "One person decides, everyone knows who, and there is a record of what was done and when.", why: "A named lead, a log and a safe way to talk are the three things that stop an incident turning into chaos." },
        { id: "b", text: "Leave it to the IT team to sort out", points: 1, effect: { services: -5, trust: -5, days: 1 },
          result: "IT work hard on the computers, but nobody is deciding about services, the law or the public.", why: "Ransomware is an organisation-wide emergency, not only a technical fault. It needs a senior lead." },
        { id: "c", text: "Send an all-staff email explaining the situation", points: 1, effect: { services: 0, trust: -5, days: 0 },
          result: "Half the staff cannot open it, and the attackers may be able to read your plans.", why: "Assume email is compromised until you know otherwise. Use phones or a messaging group set up in advance." },
        { id: "d", text: "Wait for the chief executive, who is on leave until Wednesday", points: 0, effect: { services: -10, trust: -10, days: 2 },
          result: "Two days pass without clear decisions. Staff make up their own rules.", why: "The plan must name a deputy who can act straight away." },
      ] },
    { id: "continue", when: "Monday 08:30", title: "The doors open at nine",
      story: "{service} are unavailable. {people} will start arriving soon and expect a normal day.",
      ask: "How do you keep going?",
      options: [
        { id: "a", text: "Switch to {fallback}, and put {priority} first", points: 3, effect: { services: 25, trust: 5, days: 0 },
          result: "The most important work continues, slowly but safely. Less urgent work is postponed.", why: "A practised manual fallback keeps people safe while the computers are down." },
        { id: "b", text: "Close completely until the systems are back", points: 1, effect: { services: -30, trust: -15, days: 0 },
          result: "Nothing can go wrong on the computers, but people who needed you today are turned away.", why: "Closing may be right for some services, but the most important ones need a way to continue." },
        { id: "c", text: "Carry on using the computers that still seem to work", points: 0, effect: { services: -20, trust: -5, days: 2 },
          result: "Those computers were infected too. They lock during the morning and spread the problem further.", why: "Until the network is checked, a computer that looks fine may not be." },
      ] },
    { id: "pay", when: "Monday 09:15", title: "The ransom note",
      story: "The note demands {demand} in cryptocurrency within 48 hours. It says the attackers have copied {data} and will publish them if you do not pay.",
      ask: "What do you decide about the ransom?",
      options: [
        { id: "a", text: "Do not pay. Get specialist advice and plan to recover from backups", points: 3, effect: { services: 0, trust: 5, days: 0 },
          result: "You keep control of the decision and put your effort into recovery.", why: "Paying does not guarantee that files come back or that stolen data is deleted, and it funds the next attack. The regulator does not treat payment as reducing the harm." },
        { id: "b", text: "Reply to the attackers yourself to buy more time", points: 1, effect: { services: 0, trust: -5, days: 0 },
          result: "The attackers now know you are worried, and they raise the pressure.", why: "Contact with criminals should be a considered decision taken with specialist and police advice, not a first reaction." },
        { id: "c", text: "Pay quietly, so that it never becomes public", points: 0, critical: "paid", effect: { services: 5, trust: -30, days: 0, data: 1 },
          result: "The money is gone. The unlocking tool is slow and fails on a third of the files. The attackers keep the copied data, and the payment later becomes public.", why: "You still have to recover, report and tell people, and now you have also paid. For public bodies, the government has announced that payment will be banned." },
        { id: "d", text: "Put the note aside; nobody is sure who should decide", points: 1, effect: { services: 0, trust: -5, days: 1 },
          result: "The deadline approaches with no decision, and the uncertainty slows everything else.", why: "Decide in advance who makes this decision and what your policy is." },
      ] },
    { id: "report", when: "Monday 10:00", title: "Outside help",
      story: "The team is tired and the scale of the attack is becoming clear. Nobody outside {name} knows about it yet.",
      ask: "Who do you tell?",
      options: [
        { id: "a", text: "Phone Report Fraud on 0300 123 2040, report to the National Cyber Security Centre, and call your insurer and IT provider", points: 3, effect: { services: 5, trust: 5, days: -2 },
          result: "Specialists join the response. The insurer's incident team starts work, and the police take a report.", why: "Help arrives sooner, insurance conditions are met, and your report helps protect other organisations." },
        { id: "b", text: "Only the insurer, because they will be paying", points: 2, effect: { services: 0, trust: 0, days: -1 },
          result: "The insurer sends help, but the police and national centre do not know, so you miss their support.", why: "Good, but incomplete. Reporting is free and brings extra help." },
        { id: "c", text: "Nobody, until we understand exactly what happened", points: 0, effect: { services: -5, trust: -10, days: 2 },
          result: "You struggle on alone. The insurer later questions the claim because you did not tell them promptly.", why: "You do not need the full picture to report. Early reports get early help." },
      ] },
    { id: "data", when: "Monday 11:30", title: "Data has been copied",
      story: "The investigators find signs that {data} were copied out of the building before the files were locked.",
      ask: "What do you do about the personal data?",
      options: [
        { id: "a", text: "Assess the risk now, report to the Information Commissioner's Office within 72 hours, and prepare to tell the people affected", points: 3, effect: { services: 0, trust: 10, days: 0 },
          result: "The report goes in on time, and {people} can start protecting themselves.", why: "A breach of personal data that is likely to put people at risk must be reported within 72 hours of becoming aware of it." },
        { id: "b", text: "Wait until the investigation is finished in a few weeks, then report", points: 0, critical: "late", effect: { services: 0, trust: -20, days: 0, data: 1 },
          result: "The 72-hour deadline passes. {people} find out from the news that their details are for sale.", why: "The deadline runs from when you become aware, not from when the investigation ends. You can report with what you know and add to it later." },
        { id: "c", text: "Say nothing: once the files are restored, no harm is done", points: 0, critical: "hidden", effect: { services: 0, trust: -30, days: 0, data: 1 },
          result: "The copied data is published. It emerges that you knew and told nobody.", why: "Restoring your files does not bring back the copies the attackers took. Hiding a reportable breach breaks the law and destroys trust." },
      ] },
    { id: "communicate", when: "Monday 13:00", title: "People are asking",
      story: "{staff} are worried, {people} are asking what is going on, and a local reporter has phoned.",
      ask: "What do you say?",
      options: [
        { id: "a", text: "Brief staff first, then give one short honest statement through one spokesperson: what happened, what you are doing, what people should do", points: 3, effect: { services: 0, trust: 15, days: 0 },
          result: "The message is consistent. People know what to do and where to get updates.", why: "Being open early, even with few details, protects trust better than silence." },
        { id: "b", text: "Say only that there are \"technical difficulties\"", points: 1, effect: { services: 0, trust: -10, days: 0 },
          result: "Rumours fill the gap. When the truth comes out, people ask why you were not straight with them.", why: "Vague wording buys a few hours and costs trust for much longer." },
        { id: "c", text: "Reassure everyone that no personal data was affected", points: 0, effect: { services: 0, trust: -25, days: 0 },
          result: "Two days later you have to take the statement back.", why: "Never say more than you know. \"We are still investigating\" is honest." },
      ] },
    { id: "recover", when: "Tuesday 09:00", title: "Bringing systems back",
      story: "The spread has stopped. There is a backup from Sunday night. Everyone wants the systems back today.",
      ask: "How do you restore?",
      options: [
        { id: "a", text: "Check that the backup is clean, rebuild the affected machines, restore in order of importance, change all passwords, then reconnect", points: 3, effect: { services: 30, trust: 5, days: 4 },
          result: "It takes four days, but each system that comes back stays back.", why: "Restoring onto machines that are still infected, or from a backup that is itself infected, means doing it all again." },
        { id: "b", text: "Restore everything onto the existing machines and reconnect as fast as possible", points: 1, effect: { services: 10, trust: -10, days: 8 },
          result: "Systems return on Wednesday and are locked again on Thursday. The attackers were still inside.", why: "Speed without checking leads to a second attack." },
        { id: "c", text: "Restore everything at once, with no order of importance", points: 1, effect: { services: 15, trust: 0, days: 7 },
          result: "The network is overloaded and the most important system is among the last to return.", why: "Decide the order in advance: what do people need first to stay safe and be paid?" },
      ] },
    { id: "learn", when: "Two weeks later", title: "After the attack",
      story: "Services are back to normal. Everyone is exhausted and wants to forget about it.",
      ask: "What happens next?",
      options: [
        { id: "a", text: "Hold a no-blame review, fix how the attackers got in, update the plan, and run a practice exercise", points: 3, effect: { services: 0, trust: 10, days: 0 },
          result: "The gap the attackers used is closed, and the plan now reflects what really happened.", why: "Organisations that are attacked once are often attacked again. The review is where the protection comes from." },
        { id: "b", text: "Buy new security software and move on", points: 1, effect: { services: 0, trust: 0, days: 0 },
          result: "The software helps, but the weak password that let the attackers in is still in use.", why: "New tools do not fix a gap you have not found." },
        { id: "c", text: "Thank everyone and return to normal", points: 0, effect: { services: 0, trust: -5, days: 0 },
          result: "Nothing changes. Eight months later it happens again, the same way.", why: "Without a review, the cause stays in place." },
      ] },
  ];
  // What is recorded if the clock runs out before a choice is made.
  K.TIMEOUT = { id: "none", text: "No decision was made before the clock ran out", points: 0, effect: { services: -15, trust: -5, days: 1 },
    result: "Time passed with no decision, and the situation got worse while people waited.", why: "In a real attack, a reasonable decision made quickly is better than a perfect one made late." };

  /* ---------- what to put right, one action per skill ---------- */
  K.ACTIONS = {
    contain: "Give named staff permission to disconnect computers from the network at once, and show them how. Put the instructions on paper beside the equipment.",
    lead: "Write down who leads in an attack and who deputises, start a paper decision log, and set up a phone or messaging group that does not depend on your email.",
    continue: "Write a manual fallback for your three most important services, print it, and practise it once.",
    pay: "Agree your policy on ransom demands now, and who decides. Record it in the incident plan.",
    report: "Keep a printed contact list: Report Fraud (0300 123 2040), the National Cyber Security Centre's report page, your insurer and your IT provider, with out-of-hours numbers.",
    data: "Make sure your data protection lead knows the 72-hour rule and has a template for reporting to the Information Commissioner's Office.",
    communicate: "Prepare a short holding statement and name one spokesperson. Decide how you would reach staff and the public without email or your website.",
    recover: "Keep one backup that is not connected to the network, test restoring from it, and list the order in which systems should come back.",
    learn: "Put a review in the diary after every incident and every exercise, and repeat this exercise at least once a year.",
  };

  /* ---------- readiness check: ten questions about today ---------- */
  K.READINESS = [
    { id: "backup", area: "recover", text: "We have a backup that is kept separate from our network, and we have tested restoring from it in the last year." },
    { id: "plan", area: "lead", text: "We have a written incident plan, and a paper copy we could reach if every computer was locked." },
    { id: "leadname", area: "lead", text: "The plan names who is in charge during an attack, and a deputy." },
    { id: "contacts", area: "report", text: "We keep a printed list of who to call: insurer, IT provider, police reporting line and regulator." },
    { id: "disconnect", area: "contain", text: "Staff on site know how to disconnect computers from the network, and are allowed to." },
    { id: "manual", area: "continue", text: "Our most important services have a manual fallback that has been practised." },
    { id: "twostep", area: "contain", text: "Email and remote access need two-step sign-in (a code as well as a password)." },
    { id: "updates", area: "contain", text: "Computers and servers get security updates within 14 days." },
    { id: "policy", area: "pay", text: "We have agreed in advance what we would do about a ransom demand, and who decides." },
    { id: "exercise", area: "learn", text: "We have practised a cyber attack exercise in the last 12 months." },
  ];
  K.READY_ACTIONS = {
    backup: "Set up a backup kept apart from the network and test a restore. This is the single most valuable protection against ransomware.",
    plan: "Write a short incident plan and print it. A plan stored only on the locked computers is no plan.",
    leadname: "Name an incident lead and a deputy in the plan.",
    contacts: "Print a contact list with out-of-hours numbers and keep copies at home and at work.",
    disconnect: "Show on-site staff how to disconnect equipment, and tell them they may do it without asking.",
    manual: "Write and practise a manual fallback for your most important services.",
    twostep: "Turn on two-step sign-in for email and remote access. Stolen passwords are a common way in.",
    updates: "Install security updates within 14 days, and replace anything that can no longer be updated.",
    policy: "Agree a ransom policy and record who decides.",
    exercise: "Run this exercise with your management team, then repeat it each year.",
  };

  /* ---------- "This is really happening": the first hour ---------- */
  K.REAL = [
    "Disconnect the affected computers from the network and Wi-Fi. Leave them switched on if you can. Do not restart them.",
    "Tell the person in charge and start a written log: what you saw, what you did, and when.",
    "Stop using work email to discuss the attack. Use phones or a separate messaging group.",
    "Call your IT provider and your cyber insurer, if you have one. Insurers usually have a 24-hour incident line.",
    "Report it: phone Report Fraud on 0300 123 2040 for a live attack. In Scotland, call Police Scotland on 101. Report it to the National Cyber Security Centre as well.",
    "Do not pay or reply to the attackers before you have taken advice.",
    "If personal data may be affected, tell your data protection lead. A report to the Information Commissioner's Office may be due within 72 hours.",
    "Switch your most important services to their manual fallback.",
  ];
  K.CONTACTS = [
    { who: "Report Fraud (England, Wales and Northern Ireland)", how: "0300 123 2040 or reportfraud.police.uk", note: "The police reporting service for fraud and cyber crime. Phone if the attack is happening now." },
    { who: "Police Scotland", how: "101", note: "If you are in Scotland." },
    { who: "National Cyber Security Centre", how: "ncsc.gov.uk, \"Report a cyber incident\"", note: "The UK's technical authority. It also publishes free guidance on ransomware." },
    { who: "Information Commissioner's Office", how: "ico.org.uk or 0303 123 1113", note: "For a personal data breach, within 72 hours of becoming aware of it. The helpline is open on weekdays, 9am to 5pm." },
    { who: "Your cyber insurer and your IT provider", how: "The numbers on your policy and contract", note: "Keep these on paper." },
  ];

  /* ---------- the position on paying ---------- */
  K.LAW = {
    checked: "24 December 2026",
    text: "On 3 December 2026 the UK government announced that public sector bodies, such as hospitals, schools and councils, and operators of critical national infrastructure will be banned from paying ransomware demands, and that medium and large businesses will have to report attacks. When this was checked, published sources disagreed on whether the law was yet in force, so check the current position before relying on it.",
    advice: "Whatever the law says on the day, official guidance is the same: paying does not guarantee recovery, does not remove your duty to report, and is not treated by the regulator as reducing the harm.",
  };

  K.FACTS = { text: "323 organisations reported a ransomware attack to Report Fraud between April 2025 and March 2026, and more than half were small or medium-sized.", source: "Report Fraud, 29 June 2026" };

  K.SOURCES = [
    ["Ramachandran, M. (2026) Guide to AI for Cybersecurity, Volume 2, Chapters 15 and 16; Volume 1, Chapter 15. Springer", "https://link.springer.com/", "The idea behind the exercise"],
    ["National Cyber Security Centre: Mitigating malware and ransomware attacks", "https://www.ncsc.gov.uk/guidance/mitigating-malware-and-ransomware-attacks", "First steps, backups and recovery"],
    ["National Cyber Security Centre: Guidance for organisations considering payment in ransomware incidents", "https://www.ncsc.gov.uk/guidance/organisations-considering-payment-in-ransomware-incidents", "The ransom decision, insurers and reporting"],
    ["National Cyber Security Centre: Responding to a cyber incident, a guide for CEOs", "https://www.ncsc.gov.uk/guidance/ceos-responding-cyber-incidents", "Leadership, communication and the 72-hour rule"],
    ["Information Commissioner's Office: report a breach", "https://ico.org.uk/for-organisations/report-a-breach/", "Reporting a personal data breach"],
    ["Report Fraud: ransomware", "https://www.reportfraud.police.uk/ransomware", "Reporting a live attack, and the figures quoted"],
  ];

  if (typeof module !== "undefined" && module.exports) module.exports = K;
  global.RSKnowledge = K;
})(typeof window !== "undefined" ? window : globalThis);
