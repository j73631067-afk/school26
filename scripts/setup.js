/**
 * 05-onboarding.js
 * Four-step setup for the school owner: details, academic calendar, grading and fees.
 * Faculties, departments, programmes and courses are built in (see catalog.js), so they are not set up here.
 * Needs jQuery first, then the numbered files before this one in order.
 */

const STEPS = ["University details", "Academic calendar", "Grading", "Fees"];
const FEE_ITEMS = ["Tuition", "Accommodation", "Library and ICT levy", "Faculty dues"];
$("#sTerms").val("2"); $("#gCa").val(30); $("#gEx").val(70);
$("#gradeNote").text("Grades: A 70+ (5 points), B 60+ (4), C 50+ (3), D 45+ (2), E 40+ (1), F below 40 (0). A student’s GPA is the average of their grade points.");
$("#feeRows").html(FEE_ITEMS.map(f => `<div class="flex items-center gap-3"><label class="w-44 text-sm">${f}</label><input type="number" min="0" class="inp fee" data-n="${f}" placeholder="0"></div>`).join(""));

/* Logo and prefill: the owner’s university name from sign up is filled in for them. */
let wizLogo = "";
$("#sLogo").on("change", async function () { try { wizLogo = await readLogo(this.files[0]); toast("Logo added."); } catch (e) { toast(e); } });
const prefillWizard = () => {
  const u = me(), S = u && u.sc ? db.get("en_s:" + u.sc, null) : null;
  if ($("#sName").val()) return;
  if (!S) { if (u && u.uname) $("#sName").val(u.uname); return; }
  $("#sName").val(S.school.name); $("#sMotto").val(S.school.motto || ""); $("#sPhone").val(S.school.phone || ""); $("#sAddr").val(S.school.address || ""); wizLogo = S.school.logo || "";
};

let step = 1;
const showStep = () => {
  $(".ob").addClass("hidden"); $('.ob[data-s="' + step + '"]').removeClass("hidden");
  $("#bar").css("width", (step / STEPS.length * 100) + "%"); $("#stepNo").text("Step " + step + " of " + STEPS.length + " · " + STEPS[step - 1]);
  $("#stepList").html(STEPS.map((s, i) => `<li class="${i + 1 === step ? "font-bold text-indigo-600" : i + 1 < step ? "text-emerald-600" : "text-slate-500"}">${i + 1 < step ? "✓" : i + 1}. ${s}</li>`).join(""));
  $("#obBack").toggleClass("invisible", step === 1); $("#obNext").text(step === STEPS.length ? "Finish setup" : "Continue"); $("#obErr").addClass("hidden");
};
$("#obBack").on("click", () => { step = Math.max(1, step - 1); showStep(); });
$("#obNext").on("click", () => {
  const bad = m => $("#obErr").text(m).removeClass("hidden");
  const ca = Number($("#gCa").val()), ex = Number($("#gEx").val());
  const fees = $(".fee").map((i, e) => ({ name: $(e).attr("data-n"), amount: Number($(e).val()) || 0 })).get().filter(f => f.amount > 0);
  if (step === 1 && $("#sName").val().trim().length < 3) return bad("Please enter your university’s name.");
  if (step === 2 && !$("#sSes").val().trim()) return bad("Enter the session, for example 2026/2027.");
  if (step === 2 && $("#sStart").val() && $("#sEnd").val() && $("#sStart").val() >= $("#sEnd").val()) return bad("The end date must come after the start date.");
  if (step === 3 && (!(ca > 0) || !(ex > 0) || ca + ex !== 100)) return bad("The two marks must add up to 100.");
  if (step === 4 && !fees.length) return bad("Enter at least one fee amount.");
  if (step < STEPS.length) { step++; return showStep(); }
  const terms = Number($("#sTerms").val()), u = me(), base = u.sc ? db.get("en_s:" + u.sc, null) : null;
  D = Object.assign({ seq: 1, classes: [], students: [], teachers: [], attendance: {}, results: {}, payments: [], notices: [], timetable: [], events: [], alerts: [], promotions: [], activity: [] }, base || {}, {
    school: Object.assign({}, base ? base.school : {}, { name: $("#sName").val().trim(), motto: $("#sMotto").val().trim(), type: UNI, phone: $("#sPhone").val().trim(), address: $("#sAddr").val().trim(), logo: wizLogo || (base && base.school.logo) || "" }),
    session: { name: $("#sSes").val().trim(), terms, cur: Math.min(Number($("#sCur").val()), terms), start: $("#sStart").val(), end: $("#sEnd").val() },
    faculties: Object.keys(CATALOG), grading: { ca, exam: ex }, fees, currency: $("#sCurr").val()
  });
  D.code = base ? base.code : newCode(D.school.name); D.owner = D.owner || ukey(u);
  u.sc = D.code; u.onboarded = true; save(u); logAct("Completed the university setup"); saveD(); if (!D.adminInvite) mkInvite();
  mod = "overview"; wizLogo = ""; toast("Your university is set up. Share the invite code with your administrator."); location.hash = "dashboard"; route();
});