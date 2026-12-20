/**
 * 08-modules.js
 * Admin modules: classes and subjects, attendance, results, fees, overview, settings.
 * Needs jQuery first, then the numbered files before this one in order.
 */

const rCls = () => {
  $("#mBody").html('<p class="text-sm text-slate-600 dark:text-slate-300 mb-4">Every faculty, department, level and course is already available, so nothing needs to be set up. A programme appears in your lists as soon as a student or lecturer is assigned to it.</p>' + Object.keys(CATALOG).map(f => `<details class="card mb-3"><summary class="cursor-pointer font-semibold">${esc(facName(f))} <span class="text-xs font-normal text-slate-500">· ${CATALOG[f].length} departments · ${D.students.filter(s => s.faculty === f).length} students · ${D.teachers.filter(t => t.faculty === f).length} lecturers</span></summary><div class="mt-3 grid sm:grid-cols-2 gap-2 text-sm">${CATALOG[f].map(d => `<div class="rounded-lg border border-slate-200 dark:border-slate-700 p-3"><b>${esc(d)}</b><div class="text-xs text-slate-500 mt-1">${D.students.filter(s => deptOf(s.class) === d).length} students · levels ${LEVELS.map(l => l.replace(" Level", "")).join(", ")}</div></div>`).join("")}</div></details>`).join(""));
};
const AT = { cls: "", date: today() };
const rAtt = () => {
  if (!CL().length) return $("#mBody").html(noCls());
  if (!CL().includes(AT.cls)) AT.cls = CL()[0];
  const st = D.students.filter(s => s.class === AT.cls), reg = D.attendance[AT.date + "|" + AT.cls] || {};
  const hist = Object.keys(D.attendance).filter(k => k.split("|")[1] === AT.cls).sort().reverse().slice(0, 7).map(k => {
    const v = Object.values(D.attendance[k]), n = o => v.filter(x => x === o).length;
    return `<tr class="border-t border-slate-200 dark:border-slate-700"><td class="py-2 px-3">${k.split("|")[0]}</td><td class="px-3">${n("Present")}</td><td class="px-3">${n("Absent")}</td><td class="px-3">${n("Late")}</td></tr>`;
  }).join("");
  $("#mBody").html(`<div class="card"><div class="flex flex-wrap gap-3 items-end"><div><label class="lbl">Class</label><select id="aC" class="inp">${CL().map(c => `<option${c === AT.cls ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></div><div><label class="lbl">Date</label><input id="aD" type="date" value="${AT.date}" class="inp"></div>${st.length ? '<button id="aAll" class="btn2">Mark all present</button>' : ""}</div>
  ${st.length ? `<div class="mt-4 divide-y divide-slate-200 dark:divide-slate-700">${st.map(s => `<div class="flex flex-wrap items-center justify-between gap-2 py-2"><span class="text-sm">${esc(s.name)}</span><span class="flex gap-4 text-sm">${["Present", "Absent", "Late"].map(o => `<label><input type="radio" name="a_${s.id}" value="${o}"${reg[s.id] === o ? " checked" : ""}> ${o}</label>`).join("")}</span></div>`).join("")}</div><button id="aSave" class="btn mt-4">Save register</button>` : '<p class="mt-4 text-sm text-slate-500">No students in this class yet. Add students first.</p>'}</div>
  ${hist ? `<div class="card mt-5 !p-0"><h3 class="font-semibold p-4">Recent registers for ${esc(AT.cls)}</h3><table class="w-full text-sm"><thead><tr class="text-left text-slate-500"><th class="px-3 py-1">Date</th><th class="px-3">Present</th><th class="px-3">Absent</th><th class="px-3">Late</th></tr></thead><tbody>${hist}</tbody></table></div>` : ""}`);
};
$(document).on("change", "#aC", function () { AT.cls = this.value; rAtt(); });
$(document).on("change", "#aD", function () { AT.date = this.value || today(); rAtt(); });
$(document).on("click", "#aAll", () => $("#mBody input[type=radio][value=Present]").prop("checked", true));
$(document).on("click", "#aSave", () => {
  const reg = {}; let miss = 0;
  D.students.filter(s => s.class === AT.cls).forEach(s => { const v = $('input[name="a_' + s.id + '"]:checked').val(); if (v) reg[s.id] = v; else miss++; });
  if (miss) return toast("Mark every student before saving (" + miss + " left).");
  D.attendance[AT.date + "|" + AT.cls] = reg; logAct("Saved the attendance register for " + AT.cls + " (" + AT.date + ")"); saveD(); toast("Register saved."); rAtt();
});


const RS = { cls: "", subj: "" };
const rRes = () => {
  if (!CL().length) return $("#mBody").html(noCls());
  if (!CL().includes(RS.cls)) RS.cls = CL()[0];
  if (!coursesFor(RS.cls).includes(RS.subj)) RS.subj = coursesFor(RS.cls)[0];
  const st = D.students.filter(s => s.class === RS.cls), sheet = D.results[RS.cls + "|" + RS.subj] || {}, G = D.grading;
  const tots = st.filter(s => sheet[s.id]).map(s => sheet[s.id].ca + sheet[s.id].ex);
  const pos = t => { const n = tots.filter(x => x > t).length + 1; return n + (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"); };
  const sum = st.map(s => { let t = 0, n = 0, p = 0; coursesFor(RS.cls).forEach(sb => { const r = (D.results[RS.cls + "|" + sb] || {})[s.id]; if (r) { t += r.ca + r.ex; p += pts(r.ca + r.ex); n++; } }); return { s, t, n, a: n ? t / n : 0, g: n ? p / n : 0 }; }).filter(x => x.n).sort((a, b) => b.a - a.a);
  $("#mBody").html(`<div class="card"><div class="flex flex-wrap gap-3 items-end"><div><label class="lbl">Class</label><select id="rC" class="inp">${CL().map(c => `<option${c === RS.cls ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></div><div><label class="lbl">Subject</label><select id="rS" class="inp">${coursesFor(RS.cls).map(c => `<option${c === RS.subj ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></div></div>
  ${st.length ? `<div class="overflow-x-auto mt-4"><table class="w-full text-sm"><thead><tr class="text-left text-slate-500"><th class="py-2 px-2">Student</th><th class="px-2">CA /${G.ca}</th><th class="px-2">Exam /${G.exam}</th><th class="px-2">Total</th><th class="px-2">Grade</th><th class="px-2">Position</th></tr></thead><tbody>${st.map(s => { const r = sheet[s.id], t = r ? r.ca + r.ex : ""; return `<tr class="border-t border-slate-200 dark:border-slate-700" data-id="${s.id}"><td class="py-2 px-2">${esc(s.name)}</td><td class="px-2"><input type="number" min="0" max="${G.ca}" class="inp rs ca !w-20 !py-1" value="${r ? r.ca : ""}"></td><td class="px-2"><input type="number" min="0" max="${G.exam}" class="inp rs ex !w-20 !py-1" value="${r ? r.ex : ""}"></td><td class="px-2 tt">${t}</td><td class="px-2 gg font-semibold">${r ? grade(t) : ""}</td><td class="px-2">${r ? pos(t) : ""}</td></tr>`; }).join("")}</tbody></table></div><button id="rSave" class="btn mt-4">Save scores</button>` : '<p class="mt-4 text-sm text-slate-500">No students in this class yet.</p>'}</div>
  ${sum.length ? `<div class="card mt-5 !p-0"><h3 class="font-semibold p-4">Class summary for ${esc(RS.cls)}</h3><table class="w-full text-sm"><thead><tr class="text-left text-slate-500"><th class="px-3 py-1">Pos.</th><th class="px-3">Student</th><th class="px-3">Subjects</th><th class="px-3">Total</th><th class="px-3">Average</th><th class="px-3">Grade</th>${isUni() ? '<th class="px-3">GPA</th>' : ""}</tr></thead><tbody>${sum.map((x, i) => `<tr class="border-t border-slate-200 dark:border-slate-700"><td class="py-2 px-3">${i + 1}</td><td class="px-3">${esc(x.s.name)}</td><td class="px-3">${x.n}</td><td class="px-3">${x.t}</td><td class="px-3">${x.a.toFixed(1)}</td><td class="px-3 font-semibold">${grade(x.a)}</td>${isUni() ? `<td class="px-3">${x.g.toFixed(2)}</td>` : ""}</tr>`).join("")}</tbody></table></div>` : ""}`);
};
$(document).on("change", "#rC", function () { RS.cls = this.value; rRes(); });
$(document).on("change", "#rS", function () { RS.subj = this.value; rRes(); });
$(document).on("input", ".rs", function () { const $r = $(this).closest("tr"), t = (Number($r.find(".ca").val()) || 0) + (Number($r.find(".ex").val()) || 0); $r.find(".tt").text(t); $r.find(".gg").text(grade(t)); });
$(document).on("click", "#rSave", () => {
  const out = {}; let bad = "";
  $("#mBody tbody tr[data-id]").each(function () {
    const $r = $(this), a = $r.find(".ca").val(), b = $r.find(".ex").val(); if (a === "" && b === "") return;
    const ca = Number(a || 0), ex = Number(b || 0);
    if (ca < 0 || ca > D.grading.ca || ex < 0 || ex > D.grading.exam) bad = "Scores must be within the maximum marks.";
    out[$r.attr("data-id")] = { ca, ex };
  });
  if (bad) return toast(bad);
  D.results[RS.cls + "|" + RS.subj] = out; logAct("Saved " + RS.subj + " scores for " + RS.cls); saveD(); toast("Scores saved."); rRes();
});


const logoBox = s => `<div class="flex items-center gap-4">${logoHtml(s, "w-16 h-16")}<div><label class="lbl">Logo (optional)</label><input id="logoFile" type="file" accept="image/*" class="text-sm max-w-full">${s.logo ? '<button type="button" id="rmLogo" class="block mt-1 text-xs text-red-600">Remove logo</button>' : '<p class="text-xs text-slate-500 mt-1">No logo yet, so your university’s initials are shown. Upload an image to replace them.</p>'}</div></div>`;
const rSet = () => {
  const s = D.school;
  $("#mBody").html(`<form id="fSet" class="card max-w-lg space-y-3" novalidate><h3 class="font-semibold">University profile</h3><p class="text-sm text-slate-600 dark:text-slate-300">The name and logo appear at the top of every page for everyone in your university.</p>${logoBox(s)}${[["name", "University name"], ["motto", "Motto"], ["phone", "Phone"], ["address", "Address"]].map(f => fld(f, s[f[0]])).join("")}<p class="err"></p><button class="btn">Save changes</button></form>
  ${R === "owner" ? '<div class="card max-w-lg mt-5"><h3 class="font-semibold text-red-600">Danger zone</h3><p class="text-sm mt-1 text-slate-600 dark:text-slate-300">Erase all university data from this browser and run the setup again. Administrator accounts will lose access to the records.</p><button id="rst" class="btn2 mt-3 !text-red-600">Reset school data</button></div>' : ""}`);
};
$(document).on("change", "#logoFile", async function () {
  if (R !== "owner") return;
  try { D.school.logo = await readLogo(this.files[0]); logAct("Updated the university logo"); saveD(); renderBrand(); renderMod(); toast("Logo updated."); } catch (e) { toast(e); }
});
$(document).on("click", "#rmLogo", () => { if (R !== "owner") return; D.school.logo = ""; logAct("Removed the university logo"); saveD(); renderBrand(); renderMod(); });
$(document).on("submit", "#fSet", function (e) {
  e.preventDefault(); const d = Object.fromEntries(new FormData(this));
  if (R !== "owner") return;
  if (d.name.trim().length < 3) return err($(this), "Enter your university’s name.");
  Object.assign(D.school, { name: d.name.trim(), motto: d.motto.trim(), phone: d.phone.trim(), address: d.address.trim() }); logAct("Updated the university profile"); saveD(); renderBrand(); toast("Settings saved.");
});
$(document).on("click", "#rst", () => ask("This permanently erases every student, teacher, record and setting for this university.", () => {
  db.set(dkey(), null); const u = me(); mem[dkey()] = undefined; db.set("en_d:" + u.email, null); delete u.sc; u.onboarded = false; save(u); D = null; location.hash = "onboarding"; route();
}));