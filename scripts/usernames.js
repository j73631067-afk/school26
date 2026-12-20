/**
 * 07-accounts.js
 * Usernames and portal codes. Students and lecturers get an account automatically when the
 * administrator adds them. Username = first initial + surname (e.g. cokeke). The administrator hands out a
 * portal code; the person uses it to create their own password.
 * Needs jQuery first, then the numbered files before this one in order.
 */

const TITLES = ["mr", "mrs", "ms", "miss", "dr", "prof", "engr", "chief", "mallam", "alhaji", "pastor", "rev"];
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const pick4 = () => Array.from({ length: 4 }, () => ALPHA[rnd(ALPHA.length)]).join("");
/* Portal code like K7MQ-2XPA, unique across all accounts. */
const genCode = () => { const used = new Set(Object.values(users()).map(x => x.pcode)); let c; do { c = pick4() + "-" + pick4(); } while (used.has(c)); return c; };
const baseName = name => {
  const p = String(name).toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter(w => w && !TITLES.includes(w));
  return p.length > 1 ? p[0][0] + p[p.length - 1].slice(0, 8) : (p[0] || "user").slice(0, 8);
};
const uniq = b => {
  const taken = new Set(Object.values(users()).map(x => x.username)); let c = b, i = 1;
  while (taken.has(c)) c = b + (++i);
  return c;
};
const schoolUsers = () => Object.values(users()).filter(x => x.sc === D.code);

const makeAccount = async (name, role, username, extra) => {
  const pw = genCode();
  const u = Object.assign({ key: "acct:" + uid(), name, email: "", username, role, pw: null, pcode: pw, verified: true, onboarded: true, sc: D.code }, extra);
  save(u);
  return { u, pw };
};

/* Creates the student account. */
const provisionStudent = async (s, hasStudent) => {
  if (hasStudent) return [];
  const a = await makeAccount(s.name, "Student", uniq(baseName(s.name)), { link: s.id });
  return [[s.name, "Student", a.u.username, a.pw]];
};
const provisionTeacher = async t => { const a = await makeAccount(t.name, "Teacher", uniq(baseName(t.name)), { link: t.id }); return [[t.name, "Teacher", a.u.username, a.pw]]; };

const removeAccounts = (k, id) => {
  const all = users();
  Object.keys(all).forEach(key => {
    const x = all[key]; if (x.sc !== D.code) return;
    if (k === "students" && x.role === "Student" && x.link === id) delete all[key];
    else if (k === "teachers" && x.role === "Teacher" && x.link === id) delete all[key];
  });
  db.set("en_users", all);
};

/* Makes sure everyone already in the school has an account (for records created before usernames existed). */
const ensureAccounts = async () => {
  let made = false;
  /* Parent accounts no longer exist: remove any left over from older versions. */
  const all = users(); Object.keys(all).forEach(k => { if (all[k].sc === D.code && all[k].role === "Parent") { delete all[k]; made = true; } }); db.set("en_users", all);
  for (const x of schoolUsers()) if (!x.username) { x.username = uniq(baseName(x.name)); save(x); made = true; }
  for (const s of D.students) if (!schoolUsers().some(x => x.role === "Student" && x.link === s.id)) { await provisionStudent(s, false); made = true; }
  for (const t of D.teachers) if (!schoolUsers().some(x => x.role === "Teacher" && x.link === t.id)) { await provisionTeacher(t); made = true; }
  return made;
};

const showCreds = rows => modal("Portal codes created",
  `<p class="text-sm text-slate-600 dark:text-slate-300">Give each person their portal code. They open their portal link, choose “Activate your account”, enter the code and create their own password. You can see the codes again under Portal accounts.</p>
  <div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr class="text-left text-slate-500"><th class="py-1">Name</th><th>Role</th><th>Username</th><th>Portal code</th></tr></thead><tbody>${rows.map(r => `<tr class="border-t border-slate-200 dark:border-slate-700"><td class="py-1">${esc(r[0])}</td><td>${esc(r[1])}</td><td class="font-mono">${esc(r[2])}</td><td class="font-mono">${esc(r[3])}</td></tr>`).join("")}</tbody></table></div>
  <div class="flex justify-end pt-2"><button type="button" class="btn mdx">Done</button></div>`, null);