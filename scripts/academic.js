/**
 * 02-catalog.js
 * Built-in academic catalogue. Every faculty, department (programme), level and course is already
 * available, so the owner and administrator never have to set any of them up.
 * Needs jQuery first, then the numbered files before this one in order.
 */

const CATALOG = {
  "Engineering": ["Civil Engineering", "Electrical Engineering", "Mechanical Engineering", "Computer Engineering", "Chemical Engineering"],
  "Science": ["Computer Science", "Mathematics", "Physics", "Chemistry", "Biology", "Statistics"],
  "Law": ["Law", "Public Law", "Private and Property Law"],
  "Arts": ["English and Literary Studies", "History and International Studies", "Linguistics", "Philosophy", "Religious Studies"],
  "Social Sciences": ["Economics", "Political Science", "Sociology", "Psychology", "Mass Communication"],
  "Management Sciences": ["Accounting", "Business Administration", "Banking and Finance", "Marketing", "Public Administration"],
  "Education": ["Educational Management", "Guidance and Counselling", "Science Education", "Early Childhood Education"],
  "Medicine and Health Sciences": ["Medicine and Surgery", "Nursing", "Medical Laboratory Science", "Public Health", "Physiotherapy"],
  "Pharmacy": ["Pharmacy", "Pharmacology"],
  "Agriculture": ["Agricultural Economics", "Crop Science", "Animal Science", "Food Science and Technology"],
  "Environmental Sciences": ["Architecture", "Estate Management", "Urban and Regional Planning", "Quantity Surveying"]
};
const LEVELS = ["100 Level", "200 Level", "300 Level", "400 Level", "500 Level", "Postgraduate"];

/* A programme is stored as "100 Level – Computer Science". */
const lvOf = c => String(c || "").split(" – ")[0];
const deptOf = c => String(c || "").split(" – ").slice(1).join(" – ");
const facOfDept = d => Object.keys(CATALOG).find(f => CATALOG[f].includes(d)) || "";

/* Courses are generated for every department and level, plus the general studies courses. */
const LEVEL_COURSES = {
  "100 Level": ["Introduction to {d}", "Foundations of {d}", "Use of English and Communication Skills", "Introduction to Entrepreneurship", "Digital Skills and ICT"],
  "200 Level": ["Intermediate {d}", "{d} Practical I", "Nigerian Peoples and Culture", "Logic and Philosophy"],
  "300 Level": ["Advanced {d}", "{d} Practical II", "Research Methods in {d}", "Industrial Training (SIWES)"],
  "400 Level": ["Special Topics in {d}", "{d} Project I", "Leadership and Ethics"],
  "500 Level": ["{d} Project II", "Professional Practice in {d}", "Peace and Conflict Studies"],
  "Postgraduate": ["Advanced Research Methods", "Seminar in {d}", "Dissertation in {d}"]
};
const coursesFor = cls => (LEVEL_COURSES[lvOf(cls)] || LEVEL_COURSES["100 Level"]).map(t => t.replace("{d}", deptOf(cls) || "the Programme"));