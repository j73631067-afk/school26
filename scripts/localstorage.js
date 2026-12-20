/**
 * 01-core.js
 * Storage layer (localStorage), shared helpers, constants and app state.
 * Needs jQuery first, then the numbered files before this one in order.
 */

/* Fresh start: when DATA_VERSION changes, everything EduNest saved earlier in this browser is erased once
   (accounts, universities, enquiries, invites). The light/dark choice is kept. */
   const DATA_VERSION = "fresh-2026-12-19";
   const wipeData = () => { try { Object.keys(localStorage).filter(k => k.startsWith("en_") && k !== "en_theme").forEach(k => localStorage.removeItem(k)); } catch (e) {} };
   try { if (localStorage.getItem("en_version") !== DATA_VERSION) { wipeData(); localStorage.setItem("en_version", DATA_VERSION); } } catch (e) {}
   
   const mem = {};
   const db = {
     get(k, d) { if (k in mem) return mem[k]; try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
     set(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
   };
   const users = () => db.get("en_users", {});
   const ukey = u => u.key || u.email;
   const me = () => users()[db.get("en_session", null)];
   const save = u => { const all = users(); all[ukey(u)] = u; db.set("en_users", all); };
   const toast = m => $("#toast").stop(true, true).text(m).fadeIn(150).delay(7000).fadeOut(300);
   const err = ($f, m) => $f.find(".err").first().text(m).toggleClass("hidden", !m);
   const okEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
   const okPw = p => p.length >= 8 && /\d/.test(p) && /[a-zA-Z]/.test(p);
   const sha = async p => {
     const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("edunest:" + p));
     return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
   };
   const sendCode = u => {
     u.code = String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000);
     u.exp = Date.now() + 600000; save(u);
     toast("Demo inbox: your EduNest code is " + u.code + " (a live site would email this).");
   };
   const checkCode = (u, c) => u && u.code && Date.now() < u.exp && c === u.code;
   
   
   const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
   const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
   const today = () => new Date().toISOString().slice(0, 10);
   const grade = t => t >= 70 ? "A" : t >= 60 ? "B" : t >= 50 ? "C" : t >= 45 ? "D" : t >= 40 ? "E" : "F";
   const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
   let D = null, mod = "overview", Q = "", CF = "";
   const dkey = () => "en_s:" + ((me() || {}).sc || "none");
   const saveD = () => db.set(dkey(), D);
   const money = n => D.currency + Number(n || 0).toLocaleString();
   const unit = () => D.session.terms === 3 ? "term" : "semester";
   const sById = id => D.students.find(s => s.id === id);
   
   /* Public address shown for portal links. Change it to your real domain when you deploy. */
   const SITE = "edunest.com";
   
   /* University support */
   const UNI = "University / college";
   const isUni = () => true; /* EduNest is university-only */
   const pts = t => t >= 70 ? 5 : t >= 60 ? 4 : t >= 50 ? 3 : t >= 45 ? 2 : t >= 40 ? 1 : 0;
   const UW = [[/\bClasses\b/g, "Programmes"], [/\bclasses\b/g, "programmes"], [/\bClass\b/g, "Programme"], [/\bclass\b/g, "programme"], [/\bSubjects\b/g, "Courses"], [/\bsubjects\b/g, "courses"], [/\bSubject\b/g, "Course"], [/\bsubject\b/g, "course"], [/\bTeachers\b/g, "Lecturers"], [/\bTeacher\b/g, "Lecturer"], [/\bteachers\b/g, "lecturers"], [/\bteacher\b/g, "lecturer"], [/Adm\. no\./g, "Matric no."]];
   /* Rewrites school wording (class, subject, teacher) to university wording inside the given elements. */
   const uniWords = $r => {
     if (!isUni()) return;
     $r.each(function () {
       const w = document.createTreeWalker(this, NodeFilter.SHOW_TEXT); let n;
       while ((n = w.nextNode())) { if (n.parentNode.closest(".keep")) continue; let t = n.nodeValue; UW.forEach(p => { t = t.replace(p[0], p[1]); }); if (t !== n.nodeValue) n.nodeValue = t; }
     });
   };
   
   /* Faculty display name: "Engineering" -> "Faculty of Engineering" */
   const facName = f => !f ? "All faculties" : /^faculty/i.test(f) ? f : "Faculty of " + f;
   
   /* Phones, lookups, activity log and logo upload */
   const normPhone = s => String(s || "").replace(/[^\d+]/g, "");
   const okPhone = s => /^\+?\d{7,15}$/.test(normPhone(s));
   /* Phone numbers match on their last 10 digits, so +234 803 123 4567 and 0803 123 4567 are the same number. */
   const phoneKey = s => normPhone(s).replace(/\D/g, "").slice(-10);
   const findByIdent = id => { const e = String(id).trim().toLowerCase(), ph = okPhone(id) ? phoneKey(id) : ""; return Object.values(users()).find(x => (x.email || "").toLowerCase() === e || (x.username || "") === e || (ph && x.phone && phoneKey(x.phone) === ph)); };
   const initials = n => String(n || "").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "U";
   /* Records what staff did, so the school owner can review it. Call before saveD(). */
   const logAct = text => { if (!D) return; D.activity = D.activity || []; const u = me(); D.activity.push({ t: Date.now(), by: u ? u.name : "System", role: u ? u.role : "", text }); if (D.activity.length > 300) D.activity.shift(); };
   /* Reads an image file and shrinks it to a small PNG data URL (max 160px) so it fits in localStorage. */
   const readLogo = file => new Promise((res, rej) => {
     if (!file || !/^image\//.test(file.type)) return rej("Please choose an image file.");
     const fr = new FileReader(); fr.onerror = () => rej("That file could not be read.");
     fr.onload = () => { const img = new Image(); img.onerror = () => rej("That image could not be opened."); img.onload = () => { const k = Math.min(1, 160 / Math.max(img.width, img.height)), cv = document.createElement("canvas"); cv.width = Math.max(1, Math.round(img.width * k)); cv.height = Math.max(1, Math.round(img.height * k)); cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height); res(cv.toDataURL("image/png")); }; img.src = fr.result; };
     fr.readAsDataURL(file);
   });
   
   /* School logo: the image the owner uploaded, or the university's initials when there is none (no built-in images). */
   const logoHtml = (school, size) => school.logo ? `<img src="${esc(school.logo)}" alt="" class="${size} rounded-lg object-contain bg-white shrink-0">` : `<span class="grid place-items-center ${size} rounded-lg bg-indigo-600 text-white text-sm font-bold shrink-0">${esc(initials(school.name))}</span>`;