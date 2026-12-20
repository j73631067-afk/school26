/**
 * 04-auth.js
 * Administrator sign up and email verification, password reset, and the login page for each portal
 * (student, lecturer, administrator). Each portal has its own link: #student, #lecturer, #admin.
 * Needs jQuery first, then the numbered files before this one in order.
 */

const PORTALS = {
  student: ["🧑‍🎓", "Student portal", "See your attendance, results, timetable and announcements.", "Username"],
  lecturer: ["👩‍🏫", "Lecturer portal", "Take registers, enter scores, send announcements to your faculty’s students and view your timetable.", "Username"],
  admin: ["🏫", "Administrator portal", "Manage your university, lecturers, students and fees.", "Username or email"],
  owner: ["🏛️", "School owner portal", "See everything in your school, view-only, with your own login. No school code needed.", "Email or phone number"]
};
const act = r => `<form class="fAct hidden card space-y-4" data-role="${r}" novalidate>
    <div class="text-4xl">${PORTALS[r][0]}</div><h1 class="text-2xl font-bold">Activate your account</h1><p class="text-sm text-slate-600 dark:text-slate-300">Enter the portal code your school gave you, then create your own password.</p>
    <div><label class="lbl">Portal code</label><input name="pcode" class="inp uppercase" placeholder="e.g. K7MQ-2XPA" autocomplete="off"></div>
    <div class="actStep hidden space-y-4"><p class="actWho rounded-lg bg-indigo-50 dark:bg-indigo-950 p-3 text-sm"></p>
      <div><label class="lbl">Create a password</label><input name="nw" type="password" class="inp" autocomplete="new-password" placeholder="8+ characters with a number"></div>
      <div><label class="lbl">Confirm password</label><input name="nw2" type="password" class="inp" autocomplete="new-password"></div></div>
    <p class="err"></p><button class="btn w-full actBtn">Continue</button>
    <p class="text-sm text-center"><button type="button" class="toggleAct text-indigo-600">Back to log in</button></p></form>`;
$("#portalCards").html(Object.keys(PORTALS).map(r => `<a href="#${r}" class="card block hover:ring-2 hover:ring-indigo-500 transition"><div class="text-4xl">${PORTALS[r][0]}</div><h3 class="mt-3 font-semibold">${PORTALS[r][1]}</h3><p class="mt-1 text-sm text-slate-600 dark:text-slate-300">${PORTALS[r][2]}</p><span class="inline-block mt-4 text-sm font-semibold text-indigo-600">Log in →</span></a>`).join(""));
Object.keys(PORTALS).forEach(r => {
  const p = PORTALS[r];
  $("main").append(`<section data-view="${r}" class="hidden max-w-md mx-auto px-4 py-14"><form class="fPortal card space-y-4" data-role="${r}" novalidate>
    <div class="text-4xl">${p[0]}</div><h1 class="text-2xl font-bold">${p[1]}</h1><p class="text-sm text-slate-600 dark:text-slate-300">${p[2]}</p>
    <div><label class="lbl">${p[3]}</label><input name="user" class="inp" autocomplete="username" autocapitalize="none"></div>
    <div><div class="flex justify-between"><label class="lbl">Password</label>${r === "admin" || r === "owner" ? '<a href="#forgot" class="text-sm text-indigo-600">Forgot?</a>' : ""}</div>
      <div class="relative"><input name="pw" type="password" class="inp pr-16" autocomplete="current-password"><button type="button" class="showPw absolute right-3 top-2.5 text-xs text-slate-500">Show</button></div></div>
    <p class="err"></p><button class="btn w-full">Log in</button>
    <p class="text-sm text-center text-slate-600 dark:text-slate-300">${r === "owner" ? 'New school owner? <a class="text-indigo-600 font-medium" href="#ownersignup">Create your owner account</a>' : r === "admin" ? 'Invited by your school owner? <a class="text-indigo-600 font-medium" href="#signup">Create your administrator account</a>' : 'First time here? <button type="button" class="toggleAct text-indigo-600 font-medium">Activate your account</button><br>Lost your password? Ask your administrator for a new portal code.'}</p>
    <p class="text-sm text-center"><a class="text-indigo-600" href="#login">Other portals</a></p></form>${r === "admin" || r === "owner" ? "" : act(r)}</section>`);
});
$(document).on("click", ".toggleAct", function () { const s = $(this).closest("section"); s.find(".fPortal, .fAct").toggleClass("hidden"); s.find(".err").text(""); });
$(document).on("click", ".showPw", function () { const i = $(this).siblings("input"), s = i.attr("type") === "password"; i.attr("type", s ? "text" : "password"); $(this).text(s ? "Hide" : "Show"); });

/* ---------- login (all portals) ---------- */
let fails = 0, lockUntil = 0;
$(document).on("submit", ".fPortal", async function (e) {
  e.preventDefault(); const $f = $(this), role = $f.attr("data-role"), f = this.elements, id = f.user.value.trim().toLowerCase();
  if (Date.now() < lockUntil) return err($f, "Too many attempts. Try again in a minute.");
  const u = findByIdent(id);
  if (u && !PORTALS[portalOf(u)]) return err($f, "This account type is no longer available. Please contact your university administrator.");
  if (u && !u.pw && u.pcode) return err($f, "This account isn’t activated yet. Choose “Activate your account” and enter your portal code.");
  if (!u || u.pw !== await sha(f.pw.value)) { if (++fails >= 5) { lockUntil = Date.now() + 60000; fails = 0; } return err($f, "Incorrect username or password."); }
  if (portalOf(u) !== role) return err($f, "That account belongs to the " + PORTALS[portalOf(u)][1].toLowerCase() + ". Please use its link.");
  if (!u.username) { u.username = uniq(baseName(u.name)); save(u); }
  fails = 0; err($f, ""); db.set("en_session", ukey(u)); this.reset();
  if (!u.verified) { sendCode(u); location.hash = "verify"; route(); }
  else { location.hash = u.onboarded ? "dashboard" : "onboarding"; route(); }
});

/* ---------- activate account with a portal code (students and lecturers) ---------- */
$(document).on("submit", ".fAct", async function (e) {
  e.preventDefault(); const $f = $(this), role = $f.attr("data-role"), f = this.elements, c = f.pcode.value.trim().toUpperCase();
  const u = Object.values(users()).find(x => x.pcode && x.pcode === c && !x.pw && PORTALS[portalOf(x)]);
  if (!u) return err($f, "That portal code isn’t valid, or it has already been used.");
  if (portalOf(u) !== role) return err($f, "That code belongs to the " + PORTALS[portalOf(u)][1].toLowerCase() + ". Please use its link.");
  if ($f.find(".actStep").hasClass("hidden")) {
    $f.find(".actStep").removeClass("hidden"); $f.find(".actWho").text("Welcome, " + u.name + ". Your username is " + u.username + ". Keep it safe, you will need it to log in.");
    f.pcode.readOnly = true; $f.find(".actBtn").text("Create password and log in"); return err($f, "");
  }
  if (!okPw(f.nw.value)) return err($f, "Password needs 8+ characters including a letter and a number.");
  if (f.nw.value !== f.nw2.value) return err($f, "Passwords do not match.");
  u.pw = await sha(f.nw.value); delete u.pcode; delete u.tmp; save(u); db.set("en_session", ukey(u));
  this.reset(); f.pcode.readOnly = false; $f.find(".actStep").addClass("hidden"); $f.find(".actBtn").text("Continue"); err($f, "");
  toast("Password created. Your username is " + u.username + "."); location.hash = "dashboard"; route();
});

/* ---------- administrator sign up ---------- */
$("#fSignup").on("submit", async function (e) {
  e.preventDefault(); const $f = $(this), d = Object.fromEntries(new FormData(this)), email = d.email.trim().toLowerCase();
  if (d.name.trim().length < 2) return err($f, "Please enter your full name.");
  if (!okEmail(email)) return err($f, "Enter a valid email address.");
  if (!okPw(d.pw)) return err($f, "Password needs 8+ characters including a letter and a number.");
  if (d.pw !== d.pw2) return err($f, "Passwords do not match.");
  if (!d.terms) return err($f, "Please accept the Terms and Privacy Policy.");
  if (users()[email]) return err($f, "An account with this email already exists. Try logging in.");
  const inv = (d.invite || "").trim().toUpperCase(); let sc = "";
  if (!inv) return err($f, "Enter the invite code from your school owner.");
  { sc = db.get("en_invites", {})[inv]; if (!sc || !db.get("en_s:" + sc, null)) return err($f, "That invite code isn’t valid or has already been used."); }
  err($f, "");
  const u = { name: d.name.trim(), email, username: uniq(baseName(d.name)), role: "School administrator", pw: await sha(d.pw), verified: false, onboarded: true };
  if (sc) { u.sc = sc; const S = db.get("en_s:" + sc, null), map = db.get("en_invites", {}); S.adminInvite = null; db.set("en_s:" + sc, S); delete map[inv]; db.set("en_invites", map); }
  save(u); db.set("en_session", email); sendCode(u); this.reset(); location.hash = "verify"; route();
});

/* ---------- school owner sign up (email or phone, no school code) ---------- */
$("#fOwnerSignup").on("submit", async function (e) {
  e.preventDefault(); const $f = $(this), d = Object.fromEntries(new FormData(this)), id = d.ident.trim(), mail = okEmail(id.toLowerCase()), phone = !mail && okPhone(id);
  if (d.name.trim().length < 2) return err($f, "Please enter your full name.");
  if ((d.uname || "").trim().length < 3) return err($f, "Enter your university’s name.");
  if (!mail && !phone) return err($f, "Enter a valid email address or phone number.");
  if (!okPw(d.pw)) return err($f, "Password needs 8+ characters including a letter and a number.");
  if (d.pw !== d.pw2) return err($f, "Passwords do not match.");
  if (!d.terms) return err($f, "Please accept the Terms and Privacy Policy.");
  if (findByIdent(id)) return err($f, "An account with this email or phone number already exists. Try logging in.");
  err($f, "");
  const u = { key: "owner:" + uid(), name: d.name.trim(), email: mail ? id.toLowerCase() : "", phone: phone ? normPhone(id) : "", username: uniq(baseName(d.name)), role: "School owner", uname: d.uname.trim(), pw: await sha(d.pw), verified: false, onboarded: false };
  save(u); db.set("en_session", ukey(u)); sendCode(u); this.reset(); location.hash = "verify"; route();
});

/* ---------- verify email ---------- */
$("#fVerify").on("submit", function (e) {
  e.preventDefault(); const $f = $(this), u = me(), c = this.elements.code.value.trim();
  if (!/^\d{6}$/.test(c)) return err($f, "Enter the 6-digit code.");
  if (!checkCode(u, c)) return err($f, "That code is wrong or has expired. Request a new one.");
  u.verified = true; delete u.code; delete u.exp; save(u); err($f, ""); this.reset();
  toast("Verified. Your username is " + u.username + "."); location.hash = "onboarding"; route();
});
$("#resend").on("click", function () { const u = me(); if (u) { sendCode(u); $(this).prop("disabled", true); setTimeout(() => $(this).prop("disabled", false), 30000); } });

/* ---------- forgot password (administrators and school owners; others ask their administrator) ---------- */
$("#fForgot").on("submit", async function (e) {
  e.preventDefault(); const $f = $(this), f = this.elements, id = f.email.value.trim(), u = findByIdent(id), ok = u && (roleOf(u) === "admin" || roleOf(u) === "owner");
  if (!okEmail(id.toLowerCase()) && !okPhone(id)) return err($f, "Enter a valid email address or phone number.");
  if ($("#rstStep").hasClass("hidden")) {
    if (ok) sendCode(u);
    $("#rstStep").removeClass("hidden"); $("#rstBtn").text("Reset password"); err($f, "");
    return toast("If that account exists, a reset code has been sent.");
  }
  if (!ok || !checkCode(u, f.code.value.trim())) return err($f, "Invalid or expired code.");
  if (!okPw(f.pw.value)) return err($f, "Password needs 8+ characters including a letter and a number.");
  u.pw = await sha(f.pw.value); u.verified = true; delete u.code; delete u.exp; save(u);
  this.reset(); $("#rstStep").addClass("hidden"); $("#rstBtn").text("Send reset code"); err($f, "");
  toast("Password updated. Please log in."); location.hash = portalOf(u); route();
});