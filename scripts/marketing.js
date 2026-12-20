/**
 * 03-ui.js
 * Marketing content, mobile menu, logout and the contact form.
 * Needs jQuery first, then the numbered files before this one in order.
 */

const feats = [["🧑‍🎓","Student records","Profiles, admissions and documents in one searchable place."],["📅","Attendance","Mark registers in seconds and keep a clear record for every student."],["📝","Results and transcripts","Enter scores once, get grades, rankings and result slips and transcripts."],["💳","Fees and payments","Invoices, receipts and balances with clear outstanding reports."],["🗓️","Timetables","Build conflict-free timetables for classes, courses and lecturers."],["🧑‍🎓","Student portal","Results, attendance, fees and announcements for every student, with a separate portal for each role."]];
$("#features").html(feats.map(f => `<div class="card"><div class="text-3xl">${f[0]}</div><h3 class="mt-3 font-semibold">${f[1]}</h3><p class="mt-1 text-sm text-slate-600 dark:text-slate-300">${f[2]}</p></div>`).join(""));
const plans = [["Starter","Free","Up to 500 students",["Records and attendance","Basic reports"],0],["Growth","$49/mo","Up to 5,000 students",["Everything in Starter","Fees and results","Student portal"],1],["Campus","Custom","Multiple campuses",["Everything in Growth","Priority support","Data migration"],0]];
$("#plans").html(plans.map(p => `<div class="card ${p[4] ? "ring-2 ring-indigo-600" : ""}"><h3 class="font-semibold">${p[0]}</h3><div class="mt-2 text-3xl font-extrabold">${p[1]}</div><p class="text-sm text-slate-500">${p[2]}</p><ul class="mt-4 space-y-1 text-sm">${p[3].map(i => "<li>✓ " + i + "</li>").join("")}</ul><a href="#ownersignup" class="${p[4] ? "btn" : "btn2"} w-full mt-5">Get started</a></div>`).join(""));


/* Adds a Show/Hide button to every password field inside $root that does not have one yet. */
const addPwToggles = $root => $root.find("input[type=password]").each(function () {
  const $i = $(this); if ($i.parent().is(".pwWrap") || $i.siblings(".showPw").length) return;
  $i.addClass("pr-16").wrap('<div class="relative pwWrap"></div>').after('<button type="button" class="showPw absolute right-3 top-2.5 text-xs text-slate-500">Show</button>');
});

$("#burger").on("click", () => $("#mnav").toggleClass("hidden"));
$(document).on("click", ".logout", () => { db.set("en_session", null); mod = "overview"; Q = CF = ""; toast("You have been logged out."); location.hash = "home"; route(); });


$("#fContact").on("submit", function (e) {
  e.preventDefault(); const $f = $(this), d = Object.fromEntries(new FormData(this));
  if (!d.name.trim() || !okEmail(d.email) || d.msg.trim().length < 10) return err($f, "Enter your name, a valid email and a message of at least 10 characters.");
  const all = db.get("en_msgs", []); all.push({ ...d, at: Date.now() }); db.set("en_msgs", all);
  this.reset(); err($f, ""); toast("Thanks! Your message has been sent.");
});

/* ---------- Light / dark mode (follows the device until you choose) ---------- */
const themeNow = () => document.documentElement.classList.contains("dark") ? "dark" : "light";
const syncTheme = () => $(".themeBtn").text(themeNow() === "dark" ? "☀️" : "🌙").attr("title", themeNow() === "dark" ? "Switch to light mode" : "Switch to dark mode");
$(document).on("click", ".themeBtn", () => { const t = themeNow() === "dark" ? "light" : "dark"; document.documentElement.classList.toggle("dark", t === "dark"); try { localStorage.setItem("en_theme", t); } catch (e) {} syncTheme(); });
syncTheme();

/* ---------- Brand: your university's name and logo once you are logged in ---------- */
const renderBrand = () => {
  const u = me(), S = u && u.verified && u.sc ? db.get("en_s:" + u.sc, null) : null;
  if (S && S.school && S.school.name) {
    const lg = logoHtml(S.school, "w-9 h-9");
    $("#brand").attr("href", "#dashboard").html(lg + `<span class="truncate max-w-[45vw] sm:max-w-xs">${esc(S.school.name)}</span>`); document.title = S.school.name;
  } else { $("#brand").attr("href", "#home").html('<span class="grid place-items-center w-8 h-8 rounded-lg bg-indigo-600 text-white">E</span>EduNest'); document.title = "EduNest – University Management System"; }
};

/* ---------- Reset page: erase everything saved in this browser and start again ---------- */
$("#doReset").on("click", () => {
  wipeData(); Object.keys(mem).forEach(k => delete mem[k]);
  try { localStorage.setItem("en_version", DATA_VERSION); } catch (e) {}
  toast("All saved data has been erased."); location.hash = "home"; setTimeout(() => location.reload(), 600);
});