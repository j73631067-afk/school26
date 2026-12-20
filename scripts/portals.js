/**
 * 11-portals.js
 * Role-based portals (admin, lecturer, student), navigation and dashboard rendering.
 * Needs jQuery first, then the numbered files before this one in order.
 */

let R = "admin", kid = null;
const portalOf = u => { const r = roleOf(u); return r === "teacher" ? "lecturer" : r; };
const roleOf = u => ({ "School administrator": "admin", "Teacher": "teacher", "Student": "student", "School owner": "owner" })[u.role] || null;
const newCode = name => { let c; do { c = name.replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase().padEnd(3, "X") + "-" + (1000 + Math.floor(Math.random() * 9000)); } while (db.get("en_s:" + c, null)); return c; };
const myTeacher = () => D.teachers.find(x => x.id === me().link);
const TN = () => { const t = myTeacher(); return t ? t.name : ""; };
const CL = () => (R === "admin" || R === "owner") ? D.classes : R === "teacher" ? D.classes.filter(c => { const t = myTeacher(); return (t && t.class === c) || D.timetable.some(x => x.class === c && x.teacher === TN()); }) : [];
const noCls = () => `<div class="card text-sm">${R === "teacher" ? "You have no classes yet. Ask the administrator to make you a class adviser or give you a timetable slot." : "No programmes are in use yet. Add students and their programmes will appear here."}</div>`;
const kids = () => { const u = me() || {}; return (R === "student" ? [u.link] : (u.kids || [])).map(sById).filter(Boolean); };
const curKid = () => { const k = kids(); return k.find(s => s.id === kid) || k[0]; };
const noKid = '<div class="card text-sm">No student record is linked to this account yet.</div>';
const stat = (a, b) => `<div class="card !p-4"><div class="text-sm text-slate-500">${a}</div><div class="text-2xl font-bold mt-1">${b}</div></div>`;
const scope = (k, x) => {
  if (R === "admin" || R === "owner") return true;
  if (k === "students") return CL().includes(x.class);
  if (k === "timetable") return R === "teacher" ? x.teacher === TN() : x.class === (curKid() || {}).class;
  if (k === "notices") return canSee(x);
  if (k === "events") return x.to === "Everyone" || x.to === ({ teacher: "Lecturers", student: "Students" })[R];
  return true;
};
const latestNotices = () => { const n = D.notices.filter(x => scope("notices", x)).slice(-3).reverse(); return `<div class="card"><h3 class="font-semibold">Latest announcements</h3>${n.length ? n.map(x => `<div class="keep mt-3 text-sm"><b>${esc(x.title)}</b> <span class="text-slate-500">· ${esc(x.date)}</span><p class="text-slate-600 dark:text-slate-300">${esc(x.body)}</p></div>`).join("") : '<p class="mt-3 text-sm text-slate-500">No announcements yet.</p>'}</div>`; };
const kidBar = () => { const k = kids(); return k.length > 1 ? `<div class="mb-4"><label class="lbl">Child</label><select id="kidSel" class="inp !w-64">${k.map(s => `<option value="${s.id}"${s.id === curKid().id ? " selected" : ""}>${esc(s.name)} · ${esc(s.class)}</option>`).join("")}</select></div>` : ""; };
$(document).on("change", "#kidSel", function () { kid = this.value; renderMod(); });
const attOf = s => { const rows = []; Object.keys(D.attendance).forEach(k => { const v = D.attendance[k][s.id]; if (v) rows.push([k.split("|")[0], v]); }); return rows.sort((a, b) => b[0].localeCompare(a[0])); };
const resOf = s => { const rows = []; Object.keys(D.results).forEach(k => { const r = D.results[k][s.id]; if (r) { const t = r.ca + r.ex, all = Object.values(D.results[k]).map(x => x.ca + x.ex); rows.push({ subj: k.split("|")[1], ca: r.ca, ex: r.ex, t, n: all.filter(x => x > t).length + 1, of: all.length }); } }); return rows; };
const paidBy = s => D.payments.filter(p => p.student === s.id).reduce((a, p) => a + Number(p.amount), 0);
const dueOf = () => D.fees.reduce((a, f) => a + f.amount, 0) * D.session.terms;
const empty = t => `<p class="p-6 text-sm text-slate-500 text-center">${t}</p>`;

/* teacher overview */
const tOv = () => {
  const cl = CL(), st = D.students.filter(s => cl.includes(s.class)), day = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date().getDay()];
  const les = D.timetable.filter(x => x.teacher === TN() && x.day === day).sort((a, b) => a.time.localeCompare(b.time)), t = myTeacher();
  $("#mBody").html(`<div class="grid grid-cols-2 lg:grid-cols-4 gap-4">${stat("My classes", cl.length)}${stat("My students", st.length)}${stat("Lessons today", les.length)}${stat("Main subject", esc((t && t.subject) || "—"))}</div>
  <div class="grid lg:grid-cols-2 gap-5 mt-5"><div class="card"><h3 class="font-semibold">Today’s lessons (${day})</h3>${les.length ? les.map(x => `<p class="mt-3 text-sm"><b>${esc(x.time)}</b> · ${esc(x.class)} · ${esc(x.subject)}</p>`).join("") : '<p class="mt-3 text-sm text-slate-500">No lessons scheduled today.</p>'}<div class="flex flex-wrap gap-2 mt-4">${cl.map(c => `<span class="chip">${esc(c)}</span>`).join("")}</div><div class="mt-4 flex gap-2"><button class="btn nv" data-m="attendance">Take attendance</button><button class="btn2 nv" data-m="results">Enter results</button></div></div>${latest()}</div>`);
};
/* student views */
const fOv = () => {
  const s = curKid(); if (!s) return $("#mBody").html(noKid);
  const a = attOf(s), pr = a.filter(x => x[1] !== "Absent").length, rs = resOf(s), avg = rs.length ? rs.reduce((x, r) => x + r.t, 0) / rs.length : null;
  $("#mBody").html(kidBar() + `<div class="grid grid-cols-2 lg:grid-cols-4 gap-4">${stat("Class", esc(s.class))}${stat("Attendance", a.length ? Math.round(pr / a.length * 100) + "%" : "—")}${stat("Average score", avg == null ? "—" : avg.toFixed(1) + " (" + grade(avg) + ")")}${stat("Fee balance", money(Math.max(0, dueOf() - paidBy(s))))}</div><div class="mt-5">${latest()}</div>`);
};
const fAtt = () => {
  const s = curKid(); if (!s) return $("#mBody").html(noKid);
  const a = attOf(s), n = o => a.filter(x => x[1] === o).length;
  $("#mBody").html(kidBar() + `<div class="grid grid-cols-3 gap-4">${stat("Present", n("Present"))}${stat("Late", n("Late"))}${stat("Absent", n("Absent"))}</div><div class="card mt-5 !p-0">${a.length ? `<table class="w-full text-sm"><thead><tr class="text-left text-slate-500"><th class="p-3">Date</th><th>Status</th></tr></thead><tbody>${a.map(x => `<tr class="border-t border-slate-200 dark:border-slate-700"><td class="p-3">${x[0]}</td><td class="${x[1] === "Absent" ? "text-red-600" : x[1] === "Late" ? "text-amber-600" : "text-emerald-600"} font-medium">${x[1]}</td></tr>`).join("")}</tbody></table>` : empty("No attendance has been recorded yet.")}</div>`);
};
const fRes = () => {
  const s = curKid(); if (!s) return $("#mBody").html(noKid);
  const rs = resOf(s), avg = rs.length ? rs.reduce((x, r) => x + r.t, 0) / rs.length : 0;
  $("#mBody").html(kidBar() + `<div class="card !p-0 overflow-x-auto">${rs.length ? `<table class="w-full text-sm"><thead><tr class="text-left text-slate-500"><th class="p-3">Subject</th><th>CA</th><th>Exam</th><th>Total</th><th>Grade</th><th>Position</th></tr></thead><tbody>${rs.map(r => `<tr class="border-t border-slate-200 dark:border-slate-700"><td class="p-3">${esc(r.subj)}</td><td>${r.ca}</td><td>${r.ex}</td><td>${r.t}</td><td class="font-semibold">${grade(r.t)}</td><td>${r.n} of ${r.of}</td></tr>`).join("")}</tbody></table><p class="p-4 text-sm">Average: <b>${avg.toFixed(1)}</b> · Overall grade: <b>${grade(avg)}</b>${isUni() ? " · GPA: <b>" + (rs.reduce((q, z) => q + pts(z.t), 0) / rs.length).toFixed(2) + "</b>" : ""}</p>` : empty("No results have been published yet.")}</div>`);
};
const fFees = () => {
  const s = curKid(); if (!s) return $("#mBody").html(noKid);
  const due = dueOf(), p = paidBy(s), rows = D.payments.filter(x => x.student === s.id).slice().reverse();
  $("#mBody").html(kidBar() + `<div class="grid grid-cols-3 gap-4">${stat("Due this session", money(due))}${stat("Paid", money(p))}${stat("Balance", `<span class="${due - p > 0 ? "text-red-600" : "text-emerald-600"}">${money(Math.max(0, due - p))}</span>`)}</div><div class="card mt-5 !p-0">${rows.length ? `<table class="w-full text-sm"><thead><tr class="text-left text-slate-500"><th class="p-3">Date</th><th>Amount</th><th>Method</th></tr></thead><tbody>${rows.map(x => `<tr class="border-t border-slate-200 dark:border-slate-700"><td class="p-3">${esc(x.date)}</td><td>${money(x.amount)}</td><td>${esc(x.method)}</td></tr>`).join("")}</tbody></table>` : empty("No payments recorded yet.")}</div>`);
};
/* announcements: audience rules by faculty */
const myFac = () => R === "teacher" ? (myTeacher() || {}).faculty : R === "student" ? (curKid() || {}).faculty : "";
const audOf = n => ({ Teachers: "Lecturers" })[n.to] || n.to;
const canSee = n => {
  if (R === "admin" || R === "owner") return true;
  const a = audOf(n), okFac = !n.faculty || n.faculty === myFac();
  if (R === "teacher") return n.byKey === ukey(me()) || ((a === "Everyone" || a === "Lecturers") && okFac);
  if (R === "student") return (a === "Everyone" || a === "Students") && okFac;
  return false;
};
const canDel = n => R === "admin" || (R === "teacher" && n.byKey === ukey(me()));
const targets = () => [["Everyone|", "Everyone (students and lecturers)"], ["Lecturers|", "All lecturers only"], ["Students|", "All students"]]
  .concat(D.faculties.map(f => ["Students|" + f, "Students of " + facName(f)])).concat(D.faculties.map(f => ["Lecturers|" + f, "Lecturers of " + facName(f)]));
const audLabel = n => { const a = audOf(n); return n.faculty ? a + " of " + facName(n.faculty) : a === "Everyone" ? "Everyone" : "All " + a.toLowerCase(); };
const rNotices = () => {
  const list = D.notices.filter(canSee).slice().reverse(), me0 = ukey(me());
  if (R !== "admin") { let ch = false; list.forEach(n => { n.reads = n.reads || []; if (!n.reads.includes(me0)) { n.reads.push(me0); ch = true; } }); if (ch) saveD(); }
  $("#mBody").html(list.length ? list.map(n => `<div class="card mb-4"><div class="flex flex-wrap items-start justify-between gap-2"><div><h3 class="keep font-semibold">${esc(n.title)}</h3><p class="text-xs text-slate-500 mt-1">${esc(n.date)} · From ${esc(n.by || "Administration")} · To: ${esc(audLabel(n))}${(R === "admin" || canDel(n)) ? " · 👁 " + (n.reads || []).length + " read" + ((n.reads || []).length === 1 ? "" : "s") : ""}</p></div>${canDel(n) ? `<button class="delNotice text-red-600 text-sm" data-id="${n.id}">Delete</button>` : ""}</div><p class="keep mt-3 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line">${esc(n.body)}</p></div>`).join("") : '<div class="card text-sm text-slate-500">No announcements yet.</div>');
};
const openNotice = () => {
  const lec = R === "teacher", f = lec ? (myTeacher() || {}).faculty : "";
  if (lec && !f) return toast("Ask the administrator to assign your faculty first.");
  const target = lec ? `<div><label class="lbl">Send to</label><p class="text-sm rounded-lg bg-indigo-50 dark:bg-indigo-950 p-3">Students of ${esc(facName(f))}</p></div>` : `<div><label class="lbl">Send to</label><select name="target" class="inp">${targets().map(t => `<option value="${esc(t[0])}">${esc(t[1])}</option>`).join("")}</select></div>`;
  modal("Send announcement", `<div><label class="lbl">Title</label><input name="title" class="inp"></div>${target}<div><label class="lbl">Message</label><textarea name="body" rows="4" class="inp"></textarea></div><p class="err" id="mErr"></p>` + btns("Send"), fd => {
    if (!fd.title.trim() || !fd.body.trim()) return $("#mErr").text("Please enter a title and a message.").removeClass("hidden");
    const t = lec ? ["Students", f] : fd.target.split("|");
    D.notices.push({ id: uid(), title: fd.title.trim(), body: fd.body.trim(), to: t[0], faculty: t[1] || "", date: today(), by: lec ? me().name + " (Lecturer)" : "Administration", byKey: ukey(me()) });
    saveD(); closeM(); renderMod(); toast("Announcement sent.");
  });
};
$(document).on("click", "#newNotice", openNotice);
$(document).on("click", ".delNotice", function () {
  const id = $(this).attr("data-id"), n = D.notices.find(x => x.id === id); if (!n || !canDel(n)) return;
  ask("Delete this announcement?", () => { D.notices = D.notices.filter(x => x.id !== id); saveD(); renderMod(); });
});

/* admin: portal accounts */
const rAcc = () => {
  const sc = me().sc, order = { "School owner": -1, "School administrator": 0, "Teacher": 1, "Student": 2 };
  const list = Object.values(users()).filter(x => x.sc === sc).sort((a, b) => order[a.role] - order[b.role] || a.name.localeCompare(b.name));
  $("#mBody").html(`<div class="grid lg:grid-cols-2 gap-5"><div class="card"><h3 class="font-semibold">Your university code</h3><p class="mt-2 text-3xl font-extrabold tracking-widest text-indigo-600">${esc(D.code)}</p><p class="text-sm mt-2 text-slate-600 dark:text-slate-300">Lecturers and students get a username and a portal code here when you add them. They use the code to create their own password.</p></div>
  <div class="card"><h3 class="font-semibold">Portal links</h3><ul class="mt-3 space-y-2 text-sm">${[["student", "Students"], ["lecturer", "Lecturers"], ["admin", "Administrators"]].map(r => `<li><b>${r[1]}:</b> <a class="keep text-indigo-600 break-all" href="#${r[0]}">${SITE}/#${r[0]}</a></li>`).join("")}</ul></div></div>
  <div class="card mt-5 !p-0 overflow-x-auto"><h3 class="font-semibold p-4">Portal accounts</h3><table class="w-full text-sm"><thead><tr class="text-left text-slate-500"><th class="px-3 py-1">Name</th><th class="px-3">Role</th><th class="px-3">Username</th><th class="px-3">Status</th><th></th></tr></thead><tbody>${list.map(x => `<tr class="border-t border-slate-200 dark:border-slate-700"><td class="py-2 px-3">${esc(x.name)}</td><td class="px-3">${x.role === "School administrator" ? "University administrator" : esc(x.role)}</td><td class="px-3 font-mono">${esc(x.username || "—")}</td><td class="px-3">${x.pw ? '<span class="text-emerald-600">Active</span>' : x.pcode ? 'Not activated · <span class="font-mono">' + esc(x.pcode) + "</span>" : "—"}</td><td class="px-3 text-right">${x.role === "School administrator" || x.role === "School owner" ? "" : `<button class="rstpw text-indigo-600" data-key="${esc(ukey(x))}">New code</button>`}</td></tr>`).join("")}</tbody></table></div>`);
};
$(document).on("click", ".rstpw", async function () {
  const all = users(), x = all[$(this).attr("data-key")]; if (!x) return;
  const c = genCode(); x.pw = null; x.pcode = c; delete x.tmp; db.set("en_users", all); showCreds([[x.name, x.role, x.username, c]]); rAcc();
});
/* everyone: my account */
const rMine = () => {
  const u = me();
  $("#mBody").html(`<div class="card max-w-lg"><h3 class="font-semibold">Your login</h3><p class="mt-2 text-sm">Name: <b>${esc(u.name)}</b></p><p class="text-sm">Username: <b class="font-mono">${esc(u.username || "—")}</b></p><p class="text-sm">Portal: <b>${PORTAL[R]}</b></p></div>
  <form id="fPw" class="card max-w-lg mt-5 space-y-3" novalidate><h3 class="font-semibold">Change password</h3><div><label class="lbl">Current password</label><input name="cur" type="password" class="inp" autocomplete="current-password"></div><div><label class="lbl">New password</label><input name="nw" type="password" class="inp" autocomplete="new-password" placeholder="8+ characters with a number"></div><p class="err"></p><button class="btn">Update password</button></form>`);
  addPwToggles($("#fPw"));
};
$(document).on("submit", "#fPw", async function (e) {
  e.preventDefault(); const $f = $(this), u = me(), f = this.elements;
  if (u.pw !== await sha(f.cur.value)) return err($f, "Your current password is incorrect.");
  if (!okPw(f.nw.value)) return err($f, "Password needs 8+ characters including a letter and a number.");
  u.pw = await sha(f.nw.value); delete u.tmp; save(u); this.reset(); err($f, ""); toast("Password updated.");
});

const NAV = [["overview", "🏠", "Dashboard", "Overview"], ["students", "🧑‍🎓", "Students", "Academics"], ["teachers", "👩‍🏫", "Teachers", "Academics"], ["classes", "🏫", "Classes and subjects", "Academics"], ["attendance", "📅", "Attendance", "Academics"], ["results", "📝", "Results", "Academics"], ["timetable", "🗓️", "Timetable", "Academics"], ["calendar", "📆", "Calendar and events", "Academics"], ["promotion", "⬆️", "Promotion", "Academics"], ["fees", "💳", "Fees", "Finance"], ["notices", "📣", "Announcements", "Communication"], ["alerts", "🚨", "Emergency alerts", "Communication"], ["enquiries", "📨", "Enquiries", "Communication"], ["activity", "🕵️", "Admin activity", "Administration"], ["accounts", "🔑", "Portal accounts", "Administration"], ["settings", "⚙️", "Settings", "Administration"], ["account", "👤", "My account", "Administration"]];
const GROUPS = ["Overview", "Academics", "Finance", "Communication", "Administration"];
const NAVR = { admin: NAV.map(n => n[0]).filter(id => id !== "activity" && id !== "settings"), owner: NAV.map(n => n[0]), teacher: ["overview", "students", "attendance", "results", "timetable", "calendar", "notices", "alerts", "account"], student: ["overview", "attendance", "results", "fees", "timetable", "calendar", "notices", "alerts", "account"] };
const PORTAL = { admin: "Administrator portal", teacher: "Lecturer portal", student: "Student portal", owner: "School owner portal" };
const LBO = { teacher: { students: "My students", timetable: "My timetable" }, student: { timetable: "My timetable" }, owner: { settings: "School profile" } };
const HEAD = { overview: "", students: "Admissions and class lists", teachers: "Staff records and subjects", classes: "Organise your academic structure", attendance: "Take and review daily registers", results: "Enter scores, grades and positions", fees: "Balances and payments", timetable: "Weekly lessons for each class", notices: "Messages for your school community", accounts: "Who has joined your school portals", settings: "University profile and data", account: "Your login details and password", activity: "What administrators and lecturers have done", calendar: "Term calendar, exams and events", promotion: "Move a whole level up at year end", alerts: "Urgent messages to all staff and students", enquiries: "Questions from prospective students" };
const label = id => { const n = NAV.find(x => x[0] === id); return (LBO[R] || {})[id] || n[2]; };
const rl = k => () => rList(k);
const VIEWS = {
  admin: { overview: rOv, students: rl("students"), teachers: rl("teachers"), classes: rCls, attendance: rAtt, results: rRes, fees: rFees, timetable: rl("timetable"), notices: rNotices, accounts: rAcc, settings: rSet },
  teacher: { overview: tOv, students: rl("students"), attendance: rAtt, results: rRes, timetable: rl("timetable"), notices: rNotices },
  student: { overview: fOv, attendance: fAtt, results: fRes, fees: fFees, timetable: rl("timetable"), notices: rNotices }
};
Object.values(VIEWS).forEach(v => { v.account = rMine; v.alerts = rAlerts; v.calendar = rl("events"); });
VIEWS.admin.promotion = rPromo;
VIEWS.admin.enquiries = rEnquiries;
VIEWS.owner = Object.assign({}, VIEWS.admin, { accounts: rAccOwner, activity: rActivity });
delete VIEWS.admin.activity;
/* Sidebar: topics are grouped, and every group can be collapsed or opened. State is remembered. */
const navState = () => db.get("en_nav", {});
const navIds = () => (R === "owner" && D && !D.session) ? ["overview", "settings", "account"] : NAVR[R];
const navGroups = () => GROUPS.map(g => ({ g, items: navIds().map(id => NAV.find(n => n[0] === id)).filter(n => n[3] === g) })).filter(x => x.items.length);
const renderNav = () => {
  const st = navState(), grp = navGroups(), collapsible = grp.filter(x => x.g !== "Overview"), anyOpen = collapsible.some(x => st[x.g] !== false);
  const btn = n => `<button class="nv min-h-[44px] lg:min-h-0 w-full text-left rounded-lg px-3 py-2 text-sm font-medium ${n[0] === mod ? "bg-indigo-600 text-white" : "hover:bg-slate-100 dark:hover:bg-slate-700"}" data-m="${n[0]}">${n[1]} ${label(n[0])}</button>`;
  $("#sideNav").html(`<div class="flex items-center justify-between px-3 pb-1"><span class="text-xs font-semibold text-indigo-600">${PORTAL[R]}</span><button id="navAll" class="text-xs text-slate-500 hover:text-indigo-600">${anyOpen ? "Collapse all" : "Open all"}</button></div>` + grp.map(x => {
    if (x.g === "Overview") return x.items.map(btn).join("");
    const open = st[x.g] !== false;
    return `<button class="grp min-h-[40px] lg:min-h-0 flex w-full items-center justify-between px-3 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-indigo-600" data-g="${x.g}" aria-expanded="${open}"><span>${x.g}</span><span class="text-sm">${open ? "▾" : "▸"}</span></button><div class="space-y-0.5 ${open ? "" : "hidden"}">${x.items.map(btn).join("")}</div>`;
  }).join(""));
};
$(document).on("click", ".grp", function () { const st = navState(), g = $(this).attr("data-g"); st[g] = st[g] === false; db.set("en_nav", st); renderNav(); });
$(document).on("click", "#navAll", function () {
  const collapsible = navGroups().filter(x => x.g !== "Overview"), st = navState(), open = collapsible.some(x => st[x.g] !== false);
  collapsible.forEach(x => { st[x.g] = !open; }); db.set("en_nav", st); renderNav();
});
const renderMod = () => {
  const add = R === "admin" && { students: ["students", "student"], teachers: ["teachers", "teacher"], timetable: ["timetable", "slot"], fees: ["payments", "payment"], calendar: ["events", "event"] }[mod], k = curKid();
  $("#mTitle").text(mod === "overview" ? (R === "admin" ? "Overview" : "Welcome, " + me().name.split(" ")[0]) : label(mod));
  $("#mSub").text(mod === "overview" ? PORTAL[R] + " · " + D.school.name + (R === "admin" || R === "owner" ? " · Code " + D.code : "") : R === "student" ? (k ? k.name + " · " + k.class + (k.faculty ? " · " + facName(k.faculty) : "") : "") : HEAD[mod]);
  $("#mAct").html(actHtml(add)); renderBanner();
  $("#mBody").toggleClass("ro", R !== "admin").toggleClass("owner-view", R === "owner");
  { const g = (NAV.find(n => n[0] === mod) || [])[3], st = navState(); if (g && st[g] === false) { st[g] = true; db.set("en_nav", st); } }
  renderNav(); (R === "owner" && !D.session ? rOwnerWaiting : VIEWS[R][mod])(); lockOwner(); renderBrand();
};
const renderDash = u => {
  R = roleOf(u); D = db.get(dkey(), null);
  if (R === "admin" && !u.sc) { const old = db.get("en_d:" + u.email, null); if (old) { old.code = newCode(old.school.name); db.set("en_s:" + old.code, old); u.sc = old.code; save(u); D = old; } }
  if (!D) {
    if (R === "admin") { u.onboarded = false; save(u); location.hash = "onboarding"; return route(); }
    if (R === "owner") { delete u.sc; u.onboarded = false; save(u); location.hash = "onboarding"; return route(); }
    db.set("en_session", null); toast("We couldn’t find your school’s records. Please ask the administrator."); location.hash = "login"; return route();
  }
  if (!NAVR[R]) { db.set("en_session", null); toast("This account type is no longer available."); location.hash = "login"; return route(); }
  if (!D.code) D.code = u.sc;
  D.alerts = D.alerts || []; D.events = D.events || []; D.promotions = D.promotions || []; D.phase = D.phase || PHASES[0]; D.activity = D.activity || [];
  D.faculties = Object.keys(CATALOG); D.classes = D.classes || [];
  if (!navIds().includes(mod)) mod = "overview";
  renderMod();
  if (R === "admin") ensureAccounts().then(made => { if (made && mod === "accounts") renderMod(); });
};
$(document).on("click", ".nv", function () { mod = $(this).attr("data-m"); Q = CF = ""; if (window.innerWidth < 1024) { $("#side, #sideBackdrop").addClass("hidden"); } renderMod(); window.scrollTo(0, 0); });
$("#menuBtn").on("click", () => { $("#side").toggleClass("hidden"); $("#sideBackdrop").toggleClass("hidden", $("#side").hasClass("hidden")); });
$("#sideBackdrop").on("click", () => $("#side, #sideBackdrop").addClass("hidden"));


/* Show university wording (programme, course, lecturer) whenever dashboard content changes */
if (window.MutationObserver) {
  const mo = new MutationObserver(() => uniWords($("#mBody, #mTitle, #mSub, #sideNav, #mAct, #mdT, #mdF")));
  ["mBody", "mTitle", "mSub", "sideNav", "mAct", "mdT", "mdF"].forEach(id => mo.observe(document.getElementById(id), { childList: true, subtree: true }));
}

/* ---------- school owner: everything is view-only ---------- */
const OWNER_BLOCK = ".add,.edit,.del,.pay,.rstpw,.addItem,.rmItem,.resolveAlert,.delNotice,#newNotice,#newAlert,#aSave,#aAll,#rSave,#doPromo,.phase,.enqDone";
const lockOwner = () => {
  if (R !== "owner") return;
  $("#mBody input, #mBody select, #mBody textarea").not("#q, #cf, #aC, #aD, #rC, #rS, #pmFrom, #logoFile").not("#fSet *, #fPw *").prop("disabled", true);
};
document.addEventListener("click", e => {
  if (R === "owner" && e.target.closest && e.target.closest(OWNER_BLOCK)) { e.stopPropagation(); e.preventDefault(); toast("The school owner portal is view-only."); }
}, true);