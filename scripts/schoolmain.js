/**
 * 06-records.js
 * Modal dialogs and the generic CRUD engine for students, teachers, timetable, announcements and payments.
 * Needs jQuery first, then the numbered files before this one in order.
 */

let mdCb = null;
const closeM = () => $("#modal").addClass("hidden").removeClass("flex");
const modal = (t, html, cb) => { $("#mdT").text(t); $("#mdF").html(html); mdCb = cb; $("#modal").removeClass("hidden").addClass("flex"); $("#mdF :input:visible:first").trigger("focus"); };
const btns = ok => `<div class="flex justify-end gap-2 pt-2"><button type="button" class="btn2 mdx">Cancel</button><button class="btn">${ok}</button></div>`;
const ask = (msg, fn) => modal("Please confirm", `<p class="text-sm">${msg}</p>` + btns("Yes, continue"), () => { closeM(); fn(); });
$("#mdF").on("submit", function (e) { e.preventDefault(); if (mdCb) mdCb(Object.fromEntries(new FormData(this))); });
$(document).on("click", ".mdx", closeM);
$("#modal").on("click", function (e) { if (e.target === this) closeM(); });
$(document).on("keydown", e => { if (e.key === "Escape") closeM(); });


const M = {
  students: { s: "student", r: ["name", "class"], c: ["adm", "name", "username", "class", "faculty", "gender", "phone"], f: [["name", "Full name"], ["class", "Programme", "programme"], ["gender", "Gender", ["Male", "Female"]], ["phone", "Phone"]] },
  teachers: { s: "teacher", r: ["name", "faculty"], c: ["name", "username", "email", "phone", "faculty", "subject", "class"], f: [["name", "Full name"], ["email", "Email", "email"], ["phone", "Phone"], ["faculty", "Faculty", "faculty"], ["subject", "Main course or specialisation"], ["class", "Class adviser for", "programme"]] },
  timetable: { s: "slot", r: ["day", "time", "class", "subject"], c: ["day", "time", "class", "subject", "teacher"], f: [["day", "Day", DAYS], ["time", "Time (e.g. 8:00–8:40)"], ["class", "Programme", "programme"], ["subject", "Course", "course"], ["teacher", "Teacher", "teacher"]] },
  notices: { s: "announcement", r: ["title", "body"], c: ["title", "to", "date", "body"], f: [["title", "Title"], ["to", "Audience", ["Everyone", "Teachers", "Students"]], ["body", "Message", "area"]] },
  events: { s: "event", r: ["title", "date"], c: ["date", "title", "to"], f: [["title", "Event"], ["date", "Date", "date"], ["to", "For", ["Everyone", "Lecturers", "Students"]]] },
  payments: { s: "payment", r: ["student", "amount"], c: ["date", "student", "amount", "method"], f: [["student", "Student", "student"], ["amount", "Amount paid", "number"], ["method", "Method", ["Cash", "Bank transfer", "POS"]], ["date", "Date", "date"]] }
};
const LBL = { adm: "Adm. no.", date: "Date", username: "Username" };
const opts = t => Array.isArray(t) ? t.map(x => [x, x]) : t === "class" ? D.classes.map(x => [x, x]) : t === "subject" ? D.subjects.map(x => [x, x]) : t === "teacher" ? D.teachers.map(x => [x.name, x.name]) : t === "student" ? D.students.map(x => [x.id, x.name + " · " + x.class]) : t === "faculty" ? D.faculties.map(x => [x, facName(x)]) : null;
const isSel = t => Array.isArray(t) || ["class", "subject", "teacher", "student", "faculty"].includes(t);
let curRow = {};
const fld = (f, v) => {
  const k = f[0], l = f[1], t = f[2]; let i;
  if (t === "programme") {
    const cur = String(v || ""), lv = cur ? lvOf(cur) : "", dp = cur ? deptOf(cur) : "", fc = dp ? facOfDept(dp) : "";
    i = `<div class="grid grid-cols-1 sm:grid-cols-3 gap-2 progSel"><select class="inp pf"><option value="">Faculty</option>${Object.keys(CATALOG).map(z => `<option${z === fc ? " selected" : ""}>${esc(z)}</option>`).join("")}</select><select class="inp pd"><option value="">Department</option>${fc ? CATALOG[fc].map(z => `<option${z === dp ? " selected" : ""}>${esc(z)}</option>`).join("") : ""}</select><select class="inp pl"><option value="">Level</option>${LEVELS.map(z => `<option${z === lv ? " selected" : ""}>${esc(z)}</option>`).join("")}</select></div><input type="hidden" name="${k}" value="${esc(cur)}">`;
  } else if (t === "course") {
    const cs = curRow.class ? coursesFor(curRow.class) : [];
    i = `<select name="${k}" class="inp"><option value="">${cs.length ? "Select…" : "Choose a programme first"}</option>${cs.map(z => `<option${z === v ? " selected" : ""}>${esc(z)}</option>`).join("")}</select>`;
  } else if (isSel(t)) i = `<select name="${k}" class="inp"><option value="">Select…</option>${opts(t).map(o => `<option value="${esc(o[0])}"${o[0] == v ? " selected" : ""}>${esc(o[1])}</option>`).join("")}</select>`;
  else if (t === "area") i = `<textarea name="${k}" rows="3" class="inp">${esc(v)}</textarea>`;
  else i = `<input name="${k}" type="${t || "text"}" ${t === "number" ? 'min="0" step="any" ' : ""}value="${esc(v)}" class="inp">`;
  return `<div><label class="lbl">${l}</label>${i}</div>`;
};
const validate = (m, fd) => {
  for (const k of m.r) if (!String(fd[k] || "").trim()) return "Please fill in: " + m.f.find(f => f[0] === k)[1] + ".";
  for (const f of m.f) if (f[2] === "number" && fd[f[0]] !== "" && !(Number(fd[f[0]]) > 0)) return "Enter a valid amount.";
  if (fd.email && !okEmail(fd.email)) return "Enter a valid email address.";
  return "";
};
const openForm = (k, id, pre) => {
  if (R !== "admin") return;
  const m = M[k], r = id ? D[k].find(x => x.id === id) : Object.assign({}, pre); curRow = r;
  modal((id ? "Edit " : "Add ") + m.s, m.f.map(f => fld(f, r[f[0]] == null ? "" : r[f[0]])).join("") + '<p class="err" id="mErr"></p>' + btns("Save"), async fd => {
    const bad = validate(m, fd); if (bad) return $("#mErr").text(bad).removeClass("hidden");
    if (k === "payments") { const prior = D.payments.filter(z => z.student === fd.student && z.id !== id).reduce((q, z) => q + Number(z.amount), 0), left = Math.max(0, dueOf() - prior); if (Number(fd.amount) > left) return $("#mErr").text("That is more than the outstanding balance (" + money(left) + ").").removeClass("hidden"); }
    if (k === "students") fd.faculty = facOfDept(deptOf(fd.class));
    if (fd.class && !D.classes.includes(fd.class)) D.classes.push(fd.class);
    if (id) Object.assign(r, fd);
    else { const n = Object.assign({ id: uid() }, fd); if (k === "students") n.adm = "S" + String(D.seq++).padStart(4, "0"); if (k === "notices") n.date = today(); D[k].push(n); }
    { const what = fd.name || fd.title || (k === "payments" ? money(fd.amount) : ""); logAct((id ? "Edited " : "Added ") + m.s + (what ? ": " + what : "")); }
    saveD();
    if (!id && (k === "students" || k === "teachers")) {
      const rows = k === "students" ? await provisionStudent(D[k][D[k].length - 1]) : await provisionTeacher(D[k][D[k].length - 1]);
      closeM(); renderMod(); return showCreds(rows);
    }
    closeM(); renderMod(); toast("Saved.");
  });
};
const cell = (r, c) => { let v = r[c]; if (c === "username") { const a = Object.values(users()).find(z => z.sc === D.code && z.link === r.id && (z.role === "Student" || z.role === "Teacher")); v = a ? a.username : ""; } else if (c === "faculty") { v = v ? facName(v) : ""; } else if (c === "student") { const s = sById(v); v = s ? s.name : "(removed)"; } else if (c === "amount") v = money(v); return esc(v === "" || v == null ? "—" : v); };
const tbl = (k, rows) => {
  const m = Object.assign({}, M[k], { c: M[k].c.filter(c => c !== "username" || R === "admin" || R === "owner") }), lab = c => (m.f.find(f => f[0] === c) || [0, LBL[c] || c])[1];
  if (!rows.length) return `<p class="p-6 text-sm text-slate-500 text-center">Nothing here yet. Use the Add button to create the first record.</p>`;
  return `<div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr class="text-left text-slate-500">${m.c.map(c => `<th class="py-2 px-3 font-medium">${lab(c)}</th>`).join("")}<th></th></tr></thead><tbody>${rows.map(r => `<tr class="border-t border-slate-200 dark:border-slate-700">${m.c.map(c => `<td class="py-2 px-3">${cell(r, c)}</td>`).join("")}<td class="py-2 px-3 text-right whitespace-nowrap"><button class="edit text-indigo-600 mr-3" data-k="${k}" data-id="${r.id}">Edit</button><button class="del text-red-600" data-k="${k}" data-id="${r.id}">Delete</button></td></tr>`).join("")}</tbody></table></div>`;
};
const fill = k => {
  let r = D[k].filter(x => scope(k, x) && (!CF || x.class === CF) && (!Q || JSON.stringify(Object.values(x)).toLowerCase().includes(Q.toLowerCase())));
  if (k === "timetable") r.sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || a.time.localeCompare(b.time));
  if (k === "notices") r = r.slice().reverse();
  if (k === "events") r.sort((a, b) => a.date.localeCompare(b.date));
  $("#tb").html(tbl(k, r));
};
const rList = k => {
  const hasC = M[k].f.some(f => f[2] === "class") && (R === "admin" || R === "teacher");
  $("#mBody").html(`<div class="card !p-0"><div class="flex flex-wrap gap-2 p-4"><input id="q" class="inp !w-56" placeholder="Search…" value="${esc(Q)}">${hasC ? `<select id="cf" class="inp !w-44"><option value="">All classes</option>${CL().map(c => `<option${c === CF ? " selected" : ""}>${esc(c)}</option>`).join("")}</select>` : ""}</div><div id="tb"></div></div>`);
  fill(k);
};
$(document).on("input", "#q", function () { Q = this.value; fill(mod); });
$(document).on("change", "#cf", function () { CF = this.value; fill(mod); });
$(document).on("click", ".add", function () { const k = $(this).attr("data-k"); openForm(k, null, k === "payments" ? { date: today() } : {}); });
$(document).on("click", ".edit", function () { openForm($(this).attr("data-k"), $(this).attr("data-id")); });
$(document).on("click", ".del", function () {
  const k = $(this).attr("data-k"), id = $(this).attr("data-id");
  if (R !== "admin") return; ask("Delete this record? This cannot be undone.", () => { logAct("Deleted a " + M[k].s + " record"); D[k] = D[k].filter(x => x.id !== id); removeAccounts(k, id); saveD(); renderMod(); toast("Deleted."); });
});
$(document).on("click", ".pay", function () { openForm("payments", null, { student: $(this).attr("data-id"), date: today() }); });

/* Programme picker: faculty, then department, then level. The chosen programme is stored in the hidden field. */
$(document).on("change", ".progSel select", function () {
  const $g = $(this).closest(".progSel");
  if ($(this).hasClass("pf")) { const fc = this.value; $g.find(".pd").html('<option value="">Department</option>' + (fc ? CATALOG[fc].map(z => `<option>${esc(z)}</option>`).join("") : "")); }
  const dp = $g.find(".pd").val(), lv = $g.find(".pl").val(), val = dp && lv ? lv + " – " + dp : "";
  $g.siblings("input[type=hidden]").val(val);
  const $c = $("#mdF select[name=subject]");
  if ($c.length) { const keep = $c.val(), cs = val ? coursesFor(val) : []; $c.html(`<option value="">${cs.length ? "Select…" : "Choose a programme first"}</option>` + cs.map(z => `<option${z === keep ? " selected" : ""}>${esc(z)}</option>`).join("")); }
});