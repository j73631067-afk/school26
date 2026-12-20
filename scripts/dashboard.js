/**
 * 09-dashboard.js
 * Skunect-style administration dashboard: overview with live vitals, fees snapshot,
 * year-end promotion, calendar events, emergency alerts, phase focus, and the school owner view-only pages.
 * Needs jQuery first, then the numbered files before this one in order.
 */

const PHASES = ["Resumption", "Mid-semester", "Exams", "End of semester"];
const PHASE_TASKS = {
  "Resumption": [["Add or import new students", "students"], ["Check fees and record payments", "fees"], ["Assign lecturers and publish the timetable", "timetable"], ["Add this semester’s events", "calendar"]],
  "Mid-semester": [["Review attendance", "attendance"], ["Enter continuous assessment scores", "results"], ["Follow up unpaid fees", "fees"]],
  "Exams": [["Enter exam scores", "results"], ["Announce the exam timetable", "notices"], ["Send an alert if plans change", "alerts"]],
  "End of semester": [["Finalise results", "results"], ["Promote students to the next level", "promotion"], ["Send an end-of-semester announcement", "notices"]]
};
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const tonePill = t => `bg-${t}-100 text-${t}-700 dark:bg-${t}-950 dark:text-${t}-300`;
const kpi = (icon, label, value, sub, tone) => `<div class="card !p-4"><div class="flex items-center justify-between"><span class="text-sm text-slate-500">${label}</span><span class="grid place-items-center w-9 h-9 rounded-xl text-lg ${tonePill(tone)}">${icon}</span></div><div class="text-2xl font-bold mt-2">${value}</div><div class="text-xs text-slate-500 mt-1">${sub}</div></div>`;

/* ---------- live vitals ---------- */
const withStudents = () => D.classes.filter(c => D.students.some(s => s.class === c));
const attToday = () => { let pr = 0, tot = 0; D.classes.forEach(c => { const reg = D.attendance[today() + "|" + c]; if (reg) Object.values(reg).forEach(v => { tot++; if (v !== "Absent") pr++; }); }); return { rate: tot ? pct(pr, tot) : null, tot }; };
const unmarked = () => withStudents().filter(c => !D.attendance[today() + "|" + c]);
const lecturersToMark = () => { const todo = unmarked(); return D.teachers.map(t => ({ t, cls: todo.filter(c => c === t.class || D.timetable.some(x => x.class === c && x.teacher === t.name)) })).filter(x => x.cls.length); };
const lowestAttendance = () => withStudents().map(c => { let pr = 0, tot = 0; Object.keys(D.attendance).forEach(k => { if (k.split("|")[1] === c) Object.values(D.attendance[k]).forEach(v => { tot++; if (v !== "Absent") pr++; }); }); return { c, rate: tot ? pct(pr, tot) : null }; }).filter(x => x.rate !== null).sort((a, b) => a.rate - b.rate).slice(0, 5);
const feeStats = () => { const billed = dueOf() * D.students.length, collected = D.payments.reduce((a, p) => a + Number(p.amount), 0); return { billed, collected, out: Math.max(0, billed - collected), rate: pct(collected, billed) }; };
const feeStatus = s => { const due = dueOf(), p = paidBy(s); if (!due || p >= due) return "Paid"; if (D.feeDue && D.feeDue < today()) return "Overdue"; return p > 0 ? "Partial" : "Unpaid"; };
const FEE_TONE = { Paid: "emerald", Partial: "amber", Unpaid: "slate", Overdue: "rose" };
const empty2 = t => `<p class="mt-3 text-sm text-slate-500">${t}</p>`;

const upcoming = () => {
  const ev = D.events.filter(x => scope("events", x) && x.date >= today()).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  return `<div class="card"><h3 class="font-semibold">Upcoming events</h3>${ev.length ? ev.map(x => `<p class="mt-3 text-sm"><b>${esc(x.date)}</b> · ${esc(x.title)}</p>`).join("") : empty2("No upcoming events.")}</div>`;
};
const latest = () => `<div class="grid gap-5">${latestNotices()}${upcoming()}</div>`;

/* ---------- admin overview ---------- */
const rOv = () => {
  const a = attToday(), f = feeStats(), lm = lecturersToMark(), low = lowestAttendance(), un = unmarked();
  const od = D.students.filter(s => feeStatus(s) === "Overdue").length, pending = schoolUsers().filter(x => x.pcode && !x.pw).length;
  const noFac = D.students.filter(s => !s.faculty).length, noCls = D.teachers.filter(t => !t.class && !D.timetable.some(x => x.teacher === t.name)).length;
  const al = [];
  if (un.length) al.push(["amber", `${un.length} programme${un.length > 1 ? "s have" : " has"} no attendance register today`, "attendance", "Open registers"]);
  if (od) al.push(["rose", `${od} student${od > 1 ? "s have" : " has"} overdue fees`, "fees", "View fees"]);
  if (pending) al.push(["indigo", `${pending} account${pending > 1 ? "s are" : " is"} waiting to be activated`, "accounts", "See codes"]);
  const newEnq = (D.enquiries || []).filter(e => e.status === "New").length; if (newEnq) al.push(["indigo", `${newEnq} new enquir${newEnq > 1 ? "ies" : "y"} from prospective students`, "enquiries", "Read"]);
  if (noFac) al.push(["amber", `${noFac} student${noFac > 1 ? "s have" : " has"} no faculty`, "students", "Review"]);
  if (noCls) al.push(["slate", `${noCls} lecturer${noCls > 1 ? "s are" : " is"} not assigned to any programme`, "teachers", "Assign"]);
  const sem = ["First", "Second", "Third"][D.session.cur - 1] + " " + unit();
  $("#mBody").html(`<div class="card !p-4 flex flex-wrap items-center justify-between gap-3"><div><div class="text-xs text-slate-500">${new Date().toDateString()}</div><div class="font-semibold">${esc(D.school.name)} · ${esc(D.session.name)} · ${sem}</div></div><div class="flex flex-wrap gap-2"><span class="text-xs text-slate-500 self-center mr-1">Phase</span>${PHASES.map(p => `<button class="phase chip${p === D.phase ? " on" : ""}" data-p="${p}">${p}</button>`).join("")}</div></div>
  <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
    ${kpi("📅", "Attendance today", a.rate === null ? "—" : a.rate + "%", a.rate === null ? "No register taken yet" : `${a.tot} students marked`, "emerald")}
    ${kpi("💰", "Fees collected", money(f.collected), `${f.rate}% collection rate`, "indigo")}
    ${kpi("⏳", "Outstanding fees", money(f.out), `of ${money(f.billed)} billed`, "rose")}
    ${kpi("🎓", "Students", D.students.length, `${D.teachers.length} lecturers · ${D.faculties.length} faculties`, "amber")}
  </div>
  <div class="flex flex-wrap gap-2 mt-5"><button class="btn add" data-k="students">+ Add student</button><button class="btn2 nv" data-m="attendance">Take attendance</button><button class="btn2 nv" data-m="fees">Record payment</button><button class="btn2" id="newNotice">Send announcement</button></div>
  <div class="grid lg:grid-cols-3 gap-5 mt-5">
    <div class="card lg:col-span-2"><h3 class="font-semibold">Needs your attention</h3>${al.length ? al.map(x => `<div class="mt-3 flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm ${tonePill(x[0])}"><span>${x[1]}</span><button class="nv font-semibold underline whitespace-nowrap" data-m="${x[2]}">${x[3]}</button></div>`).join("") : empty2("✅ Nothing needs attention right now.")}</div>
    <div class="card"><h3 class="font-semibold">Fee snapshot</h3><div class="mt-3 text-3xl font-bold">${f.rate}%</div><div class="h-2 rounded-full bg-slate-200 dark:bg-slate-700 mt-2"><div class="h-2 rounded-full bg-emerald-500" style="width:${f.rate}%"></div></div><dl class="mt-4 text-sm space-y-1"><div class="flex justify-between"><dt class="text-slate-500">Billed</dt><dd>${money(f.billed)}</dd></div><div class="flex justify-between"><dt class="text-slate-500">Collected</dt><dd>${money(f.collected)}</dd></div><div class="flex justify-between"><dt class="text-slate-500">Outstanding</dt><dd>${money(f.out)}</dd></div></dl></div>
  </div>
  <div class="grid lg:grid-cols-3 gap-5 mt-5">
    <div class="card"><h3 class="font-semibold">Lecturers yet to mark today</h3>${lm.length ? lm.slice(0, 6).map(x => `<p class="mt-3 text-sm"><b>${esc(x.t.name)}</b><br><span class="text-slate-500">${esc(x.cls.join(", "))}</span></p>`).join("") : empty2(D.students.length ? "Everyone has marked attendance." : "Add students to start tracking attendance.")}</div>
    <div class="card"><h3 class="font-semibold">Lowest attendance (bottom 5)</h3>${low.length ? low.map(x => `<div class="mt-3 text-sm"><div class="flex justify-between"><span>${esc(x.c)}</span><b>${x.rate}%</b></div><div class="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mt-1"><div class="h-1.5 rounded-full bg-rose-500" style="width:${x.rate}%"></div></div></div>`).join("") : empty2("Take a few registers to see trends.")}</div>
    <div class="card"><h3 class="font-semibold">Focus: ${D.phase}</h3><ul class="mt-3 space-y-2 text-sm">${PHASE_TASKS[D.phase].map(t => `<li>→ <button class="nv text-indigo-600 text-left" data-m="${t[1]}">${t[0]}</button></li>`).join("")}</ul></div>
  </div>
  <div class="grid lg:grid-cols-2 gap-5 mt-5">${latestNotices()}${upcoming()}</div>${R === "owner" ? scorecard() : ""}`);
};
$(document).on("click", ".phase", function () { D.phase = $(this).attr("data-p"); saveD(); rOv(); });

/* ---------- fees ---------- */
let FS = "All";
const rFees = () => {
  const f = feeStats(), per = D.fees.reduce((a, x) => a + x.amount, 0);
  const rows = D.students.map(s => ({ s, st: feeStatus(s), p: paidBy(s) })).filter(r => FS === "All" || r.st === FS), due = dueOf();
  $("#mBody").html(`<div class="grid grid-cols-2 lg:grid-cols-4 gap-4">${kpi("🧾", "Billed", money(f.billed), D.students.length + " students", "indigo")}${kpi("✅", "Collected", money(f.collected), "all payments", "emerald")}${kpi("⏳", "Outstanding", money(f.out), "still to collect", "rose")}${kpi("📈", "Collection rate", f.rate + "%", `<span class="block h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mt-1"><span class="block h-1.5 rounded-full bg-emerald-500" style="width:${f.rate}%"></span></span>`, "amber")}</div>
  <div class="card mt-5"><div class="flex flex-wrap items-end justify-between gap-4"><div><h3 class="font-semibold">Fee structure (per ${unit()})</h3><div class="flex flex-wrap gap-2 mt-3">${D.fees.map(x => `<span class="chip">${esc(x.name)}: ${money(x.amount)}</span>`).join("")}</div><p class="text-sm mt-3">Per ${unit()}: <b>${money(per)}</b> · Per session: <b>${money(due)}</b></p></div><div><label class="lbl">Payment due date</label><input id="feeDue" type="date" class="inp !w-44" value="${esc(D.feeDue || "")}"><p class="text-xs text-slate-500 mt-1">Unpaid balances after this date are tagged Overdue.</p></div></div></div>
  <div class="card mt-5 !p-0 overflow-x-auto"><div class="flex flex-wrap items-center justify-between gap-2 p-4"><h3 class="font-semibold">Student invoices</h3><div class="flex flex-wrap gap-2">${["All", "Paid", "Partial", "Unpaid", "Overdue"].map(x => `<button class="fsf chip${x === FS ? " on" : ""}" data-f="${x}">${x}</button>`).join("")}</div></div>${rows.length ? `<table class="w-full text-sm"><thead><tr class="text-left text-slate-500"><th class="px-3 py-1">Student</th><th class="px-3">Class</th><th class="px-3">Invoice</th><th class="px-3">Paid</th><th class="px-3">Balance</th><th class="px-3">Status</th><th></th></tr></thead><tbody>${rows.map(r => `<tr class="border-t border-slate-200 dark:border-slate-700"><td class="py-2 px-3">${esc(r.s.name)}</td><td class="px-3">${esc(r.s.class)}</td><td class="px-3">${money(due)}</td><td class="px-3">${money(r.p)}</td><td class="px-3 font-semibold">${money(Math.max(0, due - r.p))}</td><td class="px-3"><span class="rounded-full px-2 py-0.5 text-xs font-medium ${tonePill(FEE_TONE[r.st])}">${r.st}</span></td><td class="px-3 text-right">${r.st === "Paid" ? '<span class="text-xs text-slate-500">Locked</span>' : `<button class="pay text-indigo-600" data-id="${r.s.id}">Record payment</button>`}</td></tr>`).join("")}</tbody></table>` : empty("No students match this filter.")}</div>
  <div class="card mt-5 !p-0"><h3 class="font-semibold p-4">Payment history</h3>${tbl("payments", D.payments.slice().reverse())}</div>`);
};
$(document).on("click", ".fsf", function () { FS = $(this).attr("data-f"); rFees(); });
$(document).on("change", "#feeDue", function () { D.feeDue = this.value; logAct("Set the fee due date to " + (this.value || "none")); saveD(); rFees(); });

/* ---------- year-end promotion ---------- */
const PM = { from: "", min: 40 };
const avgOf = s => { let t = 0, n = 0; coursesFor(s.class).forEach(sb => { const r = (D.results[s.class + "|" + sb] || {})[s.id]; if (r) { t += r.ca + r.ex; n++; } }); return n ? t / n : null; };
const promoPlan = () => {
  const lv = [...new Set(D.classes.map(lvOf))]; if (!lv.includes(PM.from)) PM.from = lv[0];
  const order = LEVELS, i = order.indexOf(PM.from), next = i >= 0 ? order[i + 1] : null;
  const rows = D.students.filter(s => lvOf(s.class) === PM.from).map(s => { const a = avgOf(s); return { s, a, ok: a === null || a >= PM.min }; });
  return { lv, next, rows };
};
const rPromo = () => {
  const p = promoPlan(), go = p.rows.filter(r => r.ok);
  $("#mBody").html(`<div class="card"><div class="flex flex-wrap items-end gap-4"><div><label class="lbl">Promote everyone in</label><select id="pmFrom" class="inp !w-48">${p.lv.map(l => `<option${l === PM.from ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></div><div class="pb-2 text-sm">→ <b>${p.next ? esc(p.next) : "No higher level"}</b></div><div><label class="lbl">Minimum average score</label><input id="pmMin" type="number" min="0" max="100" class="inp !w-32" value="${PM.min}"></div><button id="doPromo" class="btn" ${p.next && go.length ? "" : "disabled"}>Promote ${go.length} student${go.length === 1 ? "" : "s"}</button></div><p class="text-sm text-slate-500 mt-3">Programmes keep their department (100 Level – Law becomes 200 Level – Law) and are created if missing. Students with no results yet are promoted. Students below the minimum average are held back.</p></div>
  <div class="card mt-5 !p-0 overflow-x-auto">${p.rows.length ? `<table class="w-full text-sm"><thead><tr class="text-left text-slate-500"><th class="p-3">Student</th><th>Programme</th><th>Average</th><th>Decision</th></tr></thead><tbody>${p.rows.map(r => `<tr class="border-t border-slate-200 dark:border-slate-700"><td class="p-3">${esc(r.s.name)}</td><td>${esc(r.s.class)}</td><td>${r.a === null ? "—" : r.a.toFixed(1)}</td><td><span class="rounded-full px-2 py-0.5 text-xs font-medium ${tonePill(r.ok ? "emerald" : "rose")}">${r.ok ? "Promote" : "Hold back"}</span></td></tr>`).join("")}</tbody></table>` : empty("No students at this level.")}</div>
  <div class="card mt-5"><h3 class="font-semibold">Promotion history</h3>${D.promotions.length ? D.promotions.slice().reverse().map(h => `<p class="mt-3 text-sm"><b>${esc(h.date)}</b> · ${esc(h.from)} → ${esc(h.to)} · ${h.count} promoted, ${h.held} held back (minimum ${h.min})</p>`).join("") : empty2("No promotions yet.")}</div>`);
};
$(document).on("change", "#pmFrom", function () { PM.from = this.value; rPromo(); });
$(document).on("change", "#pmMin", function () { PM.min = Math.max(0, Math.min(100, Number(this.value) || 0)); rPromo(); });
$(document).on("click", "#doPromo", () => {
  const p = promoPlan(), go = p.rows.filter(r => r.ok); if (!p.next || !go.length) return;
  ask(`Promote ${go.length} student${go.length === 1 ? "" : "s"} from ${PM.from} to ${p.next}?`, () => {
    go.forEach(r => { const nc = p.next + r.s.class.slice(lvOf(r.s.class).length); if (!D.classes.includes(nc)) D.classes.push(nc); r.s.class = nc; });
    D.promotions.push({ date: today(), from: PM.from, to: p.next, count: go.length, held: p.rows.length - go.length, min: PM.min });
    logAct("Promoted " + go.length + " students from " + PM.from + " to " + p.next); saveD(); renderMod(); toast(go.length + " students promoted to " + p.next + ".");
  });
});

/* ---------- emergency alerts ---------- */
const SEV = { Low: "sky", Medium: "amber", High: "rose" };
const renderBanner = () => $("#banner").html(D.alerts.filter(a => a.status === "Active").map(a => `<div class="keep mb-4 rounded-xl border px-4 py-3 text-sm ${tonePill(SEV[a.severity])}"><b>🚨 ${esc(a.title)}</b> <span class="text-xs uppercase">· ${esc(a.severity)}</span><div>${esc(a.body)}</div></div>`).join(""));
const rAlerts = () => {
  const list = D.alerts.slice().reverse();
  $("#mBody").html(list.length ? list.map(a => `<div class="card mb-4"><div class="flex flex-wrap items-start justify-between gap-2"><div><h3 class="keep font-semibold">${esc(a.title)} <span class="ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${tonePill(SEV[a.severity])}">${esc(a.severity)}</span></h3><p class="text-xs text-slate-500 mt-1">${esc(a.date)} · ${esc(a.status)}</p></div>${R === "admin" && a.status === "Active" ? `<button class="resolveAlert btn2 !py-1.5" data-id="${a.id}">Mark resolved</button>` : ""}</div><p class="keep mt-3 text-sm">${esc(a.body)}</p></div>`).join("") : '<div class="card text-sm text-slate-500">No emergency alerts have been sent.</div>');
};
$(document).on("click", "#newAlert", () => modal("Send emergency alert", `<div><label class="lbl">Title</label><input name="title" class="inp" placeholder="e.g. Early closure"></div><div><label class="lbl">Severity</label><select name="severity" class="inp"><option>Low</option><option>Medium</option><option>High</option></select></div><div><label class="lbl">Message</label><textarea name="body" rows="3" class="inp"></textarea></div><p class="err" id="mErr"></p>` + btns("Send to everyone"), fd => {
  if (!fd.title.trim() || !fd.body.trim()) return $("#mErr").text("Please enter a title and a message.").removeClass("hidden");
  D.alerts.push({ id: uid(), title: fd.title.trim(), body: fd.body.trim(), severity: fd.severity, date: today(), status: "Active" });
  logAct("Sent an emergency alert: " + fd.title.trim()); saveD(); closeM(); renderMod(); toast("Alert sent to all lecturers and students.");
}));
$(document).on("click", ".resolveAlert", function () { const a = D.alerts.find(x => x.id === $(this).attr("data-id")); if (a) { a.status = "Resolved"; logAct("Resolved the alert: " + a.title); saveD(); renderMod(); } });

/* ---------- header buttons per module ---------- */
const actHtml = add => {
  const b = (id, t, c) => `<button class="${c || "btn"}" id="${id}">${t}</button>`;
  if (mod === "notices" && (R === "admin" || R === "teacher")) return b("newNotice", "+ Send announcement");
  if (mod === "alerts" && R === "admin") return b("newAlert", "+ Send alert");
  return add ? `<button class="btn add" data-k="${add[0]}">+ Add ${add[1]}</button>` : "";
};

/* ---------- school owner portal (view-only) ---------- */
const mkInvite = () => {
  const inv = db.get("en_invites", {}); Object.keys(inv).forEach(k => { if (inv[k] === D.code) delete inv[k]; });
  const c = "ADM-" + pick4() + "-" + pick4(); inv[c] = D.code; db.set("en_invites", inv); D.adminInvite = c; saveD(); return c;
};
const inviteCard = () => `<div class="card"><h3 class="font-semibold">Administrator invite code</h3>${D.adminInvite ? `<p class="mt-2 text-2xl font-extrabold tracking-widest text-indigo-600">${esc(D.adminInvite)}</p><p class="text-sm mt-2 text-slate-600 dark:text-slate-300">Give this code to your university administrator. They sign up at the Administrator link with this code and can start running the university straight away. It works once.</p>` : '<p class="text-sm mt-2 text-slate-600 dark:text-slate-300">No active invite. Create one for a new administrator.</p>'}<button id="newInvite" class="btn2 mt-3">${D.adminInvite ? "Create a new code" : "Create invite code"}</button></div>`;
$(document).on("click", "#newInvite", () => { if (R !== "owner") return; mkInvite(); renderMod(); toast("New invite code created."); });

const rOwnerWaiting = () => $("#mBody").html(`<div class="card"><h3 class="font-semibold">Waiting for your administrator</h3><p class="text-sm mt-2 text-slate-600 dark:text-slate-300">Your school profile is ready. Your administrator now needs to create an administrator account with the invite code below and finish the academic setup. After that, everything appears here in view-only mode.</p><p class="text-sm mt-3">Your school code: <b class="tracking-widest">${esc(D.code)}</b></p></div><div class="mt-5">${inviteCard()}</div>`);

const scorecard = () => {
  const cls = withStudents(), regs = cls.length ? pct(cls.length - unmarked().length, cls.length) : 0, f = feeStats();
  const sheets = cls.reduce((n, c) => n + coursesFor(c).length, 0), done = cls.reduce((n, c) => n + coursesFor(c).filter(sb => D.results[c + "|" + sb]).length, 0), res = pct(done, sheets);
  const month = Date.now() - 30 * 864e5, ann = D.notices.filter(n => new Date(n.date).getTime() >= month).length, pending = schoolUsers().filter(x => x.pcode && !x.pw).length, acts = (D.activity || []).filter(a => a.t >= Date.now() - 7 * 864e5).length;
  const bar = (t, v) => `<div class="mt-4 text-sm"><div class="flex justify-between"><span>${t}</span><b>${v}%</b></div><div class="h-2 rounded-full bg-slate-200 dark:bg-slate-700 mt-1"><div class="h-2 rounded-full bg-emerald-500" style="width:${v}%"></div></div></div>`;
  return `<div class="card mt-5"><h3 class="font-semibold">Administration scorecard</h3><p class="text-xs text-slate-500">How well the administration is keeping the school running</p>${bar("Attendance registers taken today", regs)}${bar("Fee collection rate", f.rate)}${bar("Results entered (programme and course sheets)", res)}<p class="mt-4 text-sm text-slate-600 dark:text-slate-300">${ann} announcement${ann === 1 ? "" : "s"} in the last 30 days · ${acts} recorded action${acts === 1 ? "" : "s"} this week · ${pending} account${pending === 1 ? "" : "s"} waiting to be activated</p></div>`;
};
const rAccOwner = () => {
  const order = { "School administrator": 0, "School owner": -1, "Teacher": 1, "Student": 2 };
  const list = schoolUsers().sort((a, b) => (order[a.role] || 0) - (order[b.role] || 0) || a.name.localeCompare(b.name));
  $("#mBody").html(`<div class="grid lg:grid-cols-2 gap-5"><div class="card"><h3 class="font-semibold">Your school code</h3><p class="mt-2 text-3xl font-extrabold tracking-widest text-indigo-600">${esc(D.code)}</p></div>${inviteCard()}</div>
  <div class="card mt-5 !p-0 overflow-x-auto"><h3 class="font-semibold p-4">People with portal access</h3><table class="w-full text-sm"><thead><tr class="text-left text-slate-500"><th class="px-3 py-1">Name</th><th class="px-3">Role</th><th class="px-3">Username</th><th class="px-3">Status</th></tr></thead><tbody>${list.map(x => `<tr class="border-t border-slate-200 dark:border-slate-700"><td class="py-2 px-3">${esc(x.name)}</td><td class="px-3">${x.role === "School administrator" ? "University administrator" : esc(x.role)}</td><td class="px-3 font-mono">${esc(x.username || "—")}</td><td class="px-3">${x.pw ? '<span class="text-emerald-600">Active</span>' : "Not activated"}</td></tr>`).join("")}</tbody></table></div>`);
};
const rActivity = () => {
  const a = (D.activity || []).slice().reverse();
  $("#mBody").html(`<div class="card !p-0 overflow-x-auto">${a.length ? `<table class="w-full text-sm"><thead><tr class="text-left text-slate-500"><th class="p-3">When</th><th>Who</th><th>What they did</th></tr></thead><tbody>${a.map(x => `<tr class="border-t border-slate-200 dark:border-slate-700"><td class="p-3 whitespace-nowrap">${esc(new Date(x.t).toLocaleString())}</td><td class="pr-3">${esc(x.by)}<br><span class="text-xs text-slate-500">${esc(x.role === "School administrator" ? "Administrator" : x.role === "Teacher" ? "Lecturer" : x.role)}</span></td><td class="keep">${esc(x.text)}</td></tr>`).join("")}</tbody></table>` : empty("No activity has been recorded yet.")}</div>`);
};