import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://fqhmiffjtljntqxvkxuz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_kbSbQhoZljENFYMgPrpa6A_6JwNnNSo";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const ADMIN_EMAIL = "adeniyiayomide2012@gmail.com";

const $ = id => document.getElementById(id);
const loginPanel = $("loginPanel");
const dashboard = $("dashboard");
const loginForm = $("adminLoginForm");
const loginStatus = $("loginStatus");
const loginButton = $("loginButton");
const dashboardStatus = $("dashboardStatus");

function showMessage(element, message) { element.textContent = message; }
function addEmpty(container, message) {
  const p = document.createElement("p");
  p.className = "empty";
  p.textContent = message;
  container.replaceChildren(p);
}
function addRecord(container, title, detail, onRemove) {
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
    button.textContent = "Delete";
    button.addEventListener("click", onRemove);
    item.append(button);
  }
  container.append(item);
}
function errorText(error) {
  if (error?.code === "PGRST116") return "Admin access is not enabled for this account yet.";
  return error?.message || "Something went wrong.";
}
async function verifyAdmin(user) {
  if (!user || (user.email || "").toLowerCase() !== ADMIN_EMAIL) return false;
  const { data, error } = await supabase.rpc("is_admin");
  if (error) throw error;
  return data === true;
}
async function removeRecord(table, id, label) {
  if (!confirm("Delete this " + label + "? This cannot be undone.")) return;
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) throw error;
  await loadDashboard();
}
async function loadDashboard() {
  showMessage(dashboardStatus, "Loading dashboard data…");
  try {
    const [usersResult, questionsResult, answersResult] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("questions").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("answers").select("*").order("created_at", { ascending: false }).limit(100)
    ]);
    for (const result of [usersResult, questionsResult, answersResult]) if (result.error) throw result.error;
    const users = usersResult.data || [];
    const questions = questionsResult.data || [];
    const answers = answersResult.data || [];
    $("userCount").textContent = users.length;
    $("questionCount").textContent = questions.length;
    $("answerCount").textContent = answers.length;

    const usersBox = $("usersList");
    usersBox.replaceChildren();
    users.forEach(user => addRecord(usersBox, user.display_name || "ASKSPACE member", user.email || user.id));
    if (!users.length) addEmpty(usersBox, "No members found.");

    const questionsBox = $("questionsList");
    questionsBox.replaceChildren();
    questions.forEach(question => addRecord(
      questionsBox, question.title,
      (question.author || "Member") + " · " + (question.topic || "General") + "\n" + (question.body || ""),
      async () => { try { await removeRecord("questions", question.id, "question"); } catch (error) { alert("Could not delete question: " + errorText(error)); } }
    ));
    if (!questions.length) addEmpty(questionsBox, "No questions found.");

    const answersBox = $("answersList");
    answersBox.replaceChildren();
    answers.forEach(answer => addRecord(
      answersBox, answer.author || "Member answer", answer.body || "",
      async () => { try { await removeRecord("answers", answer.id, "answer"); } catch (error) { alert("Could not delete answer: " + errorText(error)); } }
    ));
    if (!answers.length) addEmpty(answersBox, "No answers found.");

    const overview = $("overviewQuestions");
    if (overview) {
      overview.replaceChildren();
      questions.slice(0, 5).forEach(question => addRecord(overview, question.title, (question.author || "Member") + " · " + (question.topic || "General")));
      if (!questions.length) addEmpty(overview, "No questions found.");
    }
    showMessage(dashboardStatus, "Dashboard updated.");
  } catch (error) {
    console.error("Admin dashboard load failed:", error);
    showMessage(dashboardStatus, "Could not load dashboard: " + errorText(error));
  }
}
loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  loginButton.disabled = true;
  loginButton.textContent = "Signing in…";
  showMessage(loginStatus, "");
  try {
    const email = $("adminEmail").value.trim().toLowerCase();
    const password = $("adminPassword").value;
    if (email !== ADMIN_EMAIL) throw new Error("Use the authorized ASKSPACE admin email.");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!await verifyAdmin(data.user)) {
      await supabase.auth.signOut();
      throw new Error("This account is not yet enabled as an ASKSPACE administrator.");
    }
    loginPanel.hidden = true;
    dashboard.hidden = false;
    $("adminIdentity").textContent = email;
    await loadDashboard();
  } catch (error) {
    showMessage(loginStatus, errorText(error));
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Enter control room";
  }
});
$("logoutButton").addEventListener("click", async () => {
  await supabase.auth.signOut();
  dashboard.hidden = true;
  loginPanel.hidden = false;
});
$("refreshButton").addEventListener("click", loadDashboard);

async function restoreAdminSession() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return;
  try {
    if (await verifyAdmin(data.session.user)) {
      loginPanel.hidden = true;
      dashboard.hidden = false;
      $("adminIdentity").textContent = data.session.user.email;
      await loadDashboard();
    } else {
      await supabase.auth.signOut();
    }
  } catch (error) {
    showMessage(loginStatus, errorText(error));
  }
}
restoreAdminSession();
