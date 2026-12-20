/**
 * 10-enquire.js
 * Public "Enquire about a university" page: lists the universities on EduNest, the faculties and programmes
 * on offer, and sends the visitor's enquiry to the university. Owners and administrators read enquiries
 * under Enquiries in their dashboard.
 * Needs jQuery first, then the numbered files before this one in order.
 */

/* Every university saved in this browser. */
const allSchools = () => {
  const keys = new Set(Object.keys(mem));
  try { for (let i = 0; i < localStorage.length; i++) keys.add(localStorage.key(i)); } catch (e) {}
  return [...keys].filter(k => k.startsWith("en_s:")).map(k => db.get(k, null)).filter(s => s && s.school && s.school.name && s.code);
};

const renderEnquire = () => {
  const list = allSchools();
  $("#uniList").html(list.length ? list.map(S => `<div class="card !p-4 flex gap-3">${logoHtml(S.school, "w-14 h-14")}<div class="min-w-0"><h3 class="font-semibold">${esc(S.school.name)}</h3>${S.school.motto ? `<p class="text-xs italic text-slate-500">${esc(S.school.motto)}</p>` : ""}<p class="text-sm text-slate-600 dark:text-slate-300 mt-1">${esc([S.school.address, S.school.phone].filter(Boolean).join(" · ") || "Contact details coming soon")}</p><button class="pickUni mt-2 text-sm font-semibold text-indigo-600" data-sc="${esc(S.code)}">Enquire →</button></div></div>`).join("") : '<div class="card text-sm text-slate-500 sm:col-span-2">No universities have registered yet. As soon as a school owner sets up a university, it appears here.</div>');
  $("#uniCatalog").html(Object.keys(CATALOG).map(f => `<details class="card mb-3 !p-4"><summary class="cursor-pointer font-semibold">${esc(facName(f))}</summary><div class="mt-3 flex flex-wrap gap-2">${CATALOG[f].map(d => `<span class="chip">${esc(d)}</span>`).join("")}</div></details>`).join(""));
  $("#fEnquire [name=sc]").html('<option value="">Select a university</option>' + list.map(S => `<option value="${esc(S.code)}">${esc(S.school.name)}</option>`).join(""));
  $("#fEnquire [name=faculty]").html('<option value="">Faculty of interest</option>' + Object.keys(CATALOG).map(f => `<option>${esc(f)}</option>`).join(""));
  $("#fEnquire [name=dept]").html('<option value="">Programme (choose a faculty first)</option>');
};
$(document).on("click", ".pickUni", function () {
  $("#fEnquire [name=sc]").val($(this).attr("data-sc")); const f = document.getElementById("fEnquire");
  if (f && f.scrollIntoView) f.scrollIntoView({ behavior: "smooth", block: "center" }); $("#fEnquire [name=name]").trigger("focus");
});
$("#fEnquire [name=faculty]").on("change", function () { $("#fEnquire [name=dept]").html('<option value="">Programme</option>' + (this.value ? CATALOG[this.value].map(d => `<option>${esc(d)}</option>`).join("") : "")); });
$("#fEnquire").on("submit", function (e) {
  e.preventDefault(); const $f = $(this), d = Object.fromEntries(new FormData(this));
  const S = D && D.code === d.sc ? D : db.get("en_s:" + d.sc, null);
  if (!S) return err($f, "Please choose a university.");
  if (d.name.trim().length < 2) return err($f, "Please enter your name.");
  if (!okEmail(d.contact.trim().toLowerCase()) && !okPhone(d.contact)) return err($f, "Enter a valid email address or phone number so the university can reply.");
  if (d.message.trim().length < 10) return err($f, "Please write a short message (at least 10 characters).");
  err($f, "");
  S.enquiries = S.enquiries || []; S.enquiries.push({ id: uid(), name: d.name.trim(), contact: d.contact.trim(), faculty: d.faculty, dept: d.dept, message: d.message.trim(), date: today(), status: "New" });
  db.set("en_s:" + d.sc, S); this.reset(); renderEnquire(); toast("Thank you. Your enquiry has been sent to " + S.school.name + ".");
});

/* ---------- Enquiries page in the owner and administrator dashboards ---------- */
const rEnquiries = () => {
  const l = (D.enquiries || []).slice().reverse();
  $("#mBody").html(`<div class="card !p-0 overflow-x-auto">${l.length ? `<table class="w-full text-sm"><thead><tr class="text-left text-slate-500"><th class="p-3">Date</th><th>From</th><th>Interested in</th><th>Message</th><th>Status</th><th></th></tr></thead><tbody>${l.map(e => `<tr class="border-t border-slate-200 dark:border-slate-700 align-top"><td class="p-3 whitespace-nowrap">${esc(e.date)}</td><td class="pr-3"><b>${esc(e.name)}</b><br><span class="text-xs text-slate-500">${esc(e.contact)}</span></td><td class="pr-3">${esc(e.dept || "—")}<br><span class="text-xs text-slate-500">${e.faculty ? esc(facName(e.faculty)) : ""}</span></td><td class="pr-3 keep">${esc(e.message)}</td><td class="pr-3"><span class="rounded-full px-2 py-0.5 text-xs font-medium ${tonePill(e.status === "New" ? "amber" : "emerald")}">${esc(e.status)}</span></td><td class="pr-3 text-right">${R === "admin" ? `<button class="enqDone text-indigo-600" data-id="${e.id}">${e.status === "New" ? "Mark contacted" : "Reopen"}</button>` : ""}</td></tr>`).join("")}</tbody></table>` : empty("No enquiries yet. Visitors send them from the Enquire page on the main site.")}</div>`);
};
$(document).on("click", ".enqDone", function () {
  if (R !== "admin") return; const e = (D.enquiries || []).find(x => x.id === $(this).attr("data-id")); if (!e) return;
  e.status = e.status === "New" ? "Contacted" : "New"; logAct("Marked the enquiry from " + e.name + " as " + e.status.toLowerCase()); saveD(); rEnquiries();
});