/**
 * 12-router.js
 * Hash router with access guards (login, verification, onboarding).
 * Needs jQuery first, then the numbered files before this one in order.
 */

const views = ["home","about","contact","enquire","login","admin","lecturer","student","owner","ownersignup","signup","verify","forgot","onboarding","dashboard","reset"];
const PAGES_FOR_GUESTS = ["login","admin","lecturer","student","owner","ownersignup","signup"];
const navHtml = u => u && u.verified
  ? `<a href="#dashboard" class="btn2">Dashboard</a><button class="logout btn">Log out</button>`
  : `<a href="#login" class="btn2">Log in</a><a href="#ownersignup" class="btn">Get started</a>`;
const route = () => {
  let v = location.hash.slice(1) || "home"; if (v === "teacher") v = "lecturer"; if (!views.includes(v)) v = "home";
  const u = me(), t = v;
  if (v === "onboarding" || v === "dashboard") { if (!u) v = "login"; else if (!u.verified) v = "verify"; else if (v === "dashboard" && !u.onboarded) v = "onboarding"; else if (v === "onboarding" && u.onboarded) v = "dashboard"; }
  else if (v === "verify") { if (!u) v = "login"; else if (u.verified) v = u.onboarded ? "dashboard" : "onboarding"; }
  else if (PAGES_FOR_GUESTS.includes(v) && u && u.verified) v = u.onboarded ? "dashboard" : "onboarding";
  if (v !== t) { location.hash = v; return; }
  $("[data-view]").addClass("hidden"); $('[data-view="' + v + '"]').removeClass("hidden"); $("[data-view] .err").text(""); $(".showPw").text("Show").siblings("input").attr("type", "password");
  $("#navAuth,#navAuthM").html(navHtml(u)); $("#mnav").addClass("hidden"); renderBrand();
  if (v === "verify") $("#vEmail").text(u.email || u.phone);
  if (v === "onboarding") { step = 1; showStep(); prefillWizard(); }
    if (v === "enquire") renderEnquire();
  if (v === "dashboard") renderDash(u);
  window.scrollTo(0, 0);
};
$(window).on("hashchange", route);

$(function () {
  addPwToggles($(document));
  route();
});