import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, getDocs, deleteDoc, doc, query, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const ADMIN_EMAIL = "adeniyiayomide2012@gmail.com";
const firebaseConfig = {
  apiKey: "AIzaSyClSUbHAEYOa2B_RFQRe6jGA2tEaO52Hls",
  authDomain: "askspace-5e2c2.firebaseapp.com",
  projectId: "askspace-5e2c2",
  storageBucket: "askspace-5e2c2.firebasestorage.app",
  messagingSenderId: "706648966458",
  appId: "1:706648966458:web:3f139786a48ea196073c03",
  measurementId: "G-DEZM5WHVRY"
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const loginPanel = document.getElementById("loginPanel");
const dashboard = document.getElementById("dashboard");
const loginForm = document.getElementById("adminLoginForm");
const loginStatus = document.getElementById("loginStatus");
const loginButton = document.getElementById("loginButton");
const dashboardStatus = document.getElementById("dashboardStatus");

function isAdmin(user) {
  return !!user && (user.email || "").toLowerCase() === ADMIN_EMAIL;
}
function showMessage(element, message) { element.textContent = message; }
function addEmpty(container, message) {
  const p = document.createElement("p");
  p.className = "empty";
  p.textContent = message;
  container.replaceChildren(p);
}
function addRecord(container, title, detail, onRemove, removeLabel = "Delete") {
  const item = document.createElement("article");
  item.className = "record";
  const info = document.createElement("div");
  const heading = document.createElement("h3");
  heading.textContent = title || "Untitled";
  const paragraph = document.createElement("p");
  paragraph.textContent = detail || "";
  info.append(heading, paragraph);
  item.append(info);
  if (onRemove) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = removeLabel;
    button.addEventListener("click", onRemove);
    item.append(button);
  }
  container.append(item);
}
async function removeRecord(path, id, label, buttonAction) {
  if (!confirm("Delete this " + label + "? This cannot be undone.")) return;
  await deleteDoc(doc(db, path, id));
  if (buttonAction) await buttonAction();
}
async function loadDashboard() {
  showMessage(dashboardStatus, "Loading dashboard data…");
  const usersBox = document.getElementById("usersList");
  const questionsBox = document.getElementById("questionsList");
  const answersBox = document.getElementById("answersList");
  try {
    const [usersSnap, questionsSnap, answersSnap] = await Promise.all([
      getDocs(collection(db, "users")),
      getDocs(query(collection(db, "questions"), orderBy("createdAt", "desc"), limit(100))),
      getDocs(query(collection(db, "answers"), orderBy("createdAt", "desc"), limit(100)))
    ]);
    document.getElementById("userCount").textContent = usersSnap.size;
    document.getElementById("questionCount").textContent = questionsSnap.size;
    document.getElementById("answerCount").textContent = answersSnap.size;
    usersBox.replaceChildren();
    usersSnap.forEach(entry => {
      const data = entry.data();
      addRecord(usersBox, data.displayName || "ASKSPACE member", data.email || entry.id);
    });
    if (usersSnap.empty) addEmpty(usersBox, "No members found.");
    questionsBox.replaceChildren();
    questionsSnap.forEach(entry => {
      const data = entry.data();
      addRecord(questionsBox, data.title || "Untitled question", (data.author || "Member") + " · " + (data.topic || "General") + "\n" + (data.body || ""), async () => {
        try { await removeRecord("questions", entry.id, "question", loadDashboard); }
        catch (error) { alert("Could not delete question: " + error.message); }
      });
    });
    if (questionsSnap.empty) addEmpty(questionsBox, "No questions found.");
    answersBox.replaceChildren();
    answersSnap.forEach(entry => {
      const data = entry.data();
      addRecord(answersBox, data.author || "Member answer", data.body || "", async () => {
        try { await removeRecord("answers", entry.id, "answer", loadDashboard); }
        catch (error) { alert("Could not delete answer: " + error.message); }
      });
    });
    if (answersSnap.empty) addEmpty(answersBox, "No answers found.");
    showMessage(dashboardStatus, "Dashboard updated.");
  } catch (error) {
    console.error("Admin dashboard load failed:", error);
    showMessage(dashboardStatus, "Could not load dashboard. Check that the new Firestore rules have been published. (" + (error.code || error.message) + ")");
  }
}
loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  loginButton.disabled = true;
  loginButton.textContent = "Signing in…";
  showMessage(loginStatus, "");
  try {
    const email = document.getElementById("adminEmail").value.trim().toLowerCase();
    const password = document.getElementById("adminPassword").value;
    if (email !== ADMIN_EMAIL) throw new Error("Use the authorized ASKSPACE admin email.");
    await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    showMessage(loginStatus, error.message || "Admin sign-in failed.");
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Sign in";
  }
});
document.getElementById("logoutButton").addEventListener("click", () => signOut(auth));
document.getElementById("refreshButton").addEventListener("click", loadDashboard);
onAuthStateChanged(auth, async user => {
  if (user && isAdmin(user)) {
    loginPanel.hidden = true;
    dashboard.hidden = false;
    document.getElementById("adminIdentity").textContent = user.email;
    await loadDashboard();
  } else {
    dashboard.hidden = true;
    loginPanel.hidden = false;
    if (user) {
      await signOut(auth);
      showMessage(loginStatus, "This account is not authorized for ASKSPACE admin access.");
    }
  }
});