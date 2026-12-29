import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://fqhmiffjtljntqxvkxuz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_kbSbQhoZljENFYMgPrpa6A_6JwNnNSo";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const $ = id => document.getElementById(id);
const navActions = $("navActions");
const authModal = $("authModal");
const closeModal = $("closeModal");
const authForm = $("authForm");
const authTitle = $("authTitle");
const authDescription = $("authDescription");
const authSubmit = $("authSubmit");
const googleLoginBtn = $("googleLoginBtn");
const authMessage = $("authMessage");
const authSwitch = $("authSwitch");
const nameField = $("nameField");
const displayNameInput = $("displayName");
const emailInput = $("email");
const passwordInput = $("password");
const askBtn = $("askBtn");
const questionModal = $("questionModal");
const closeQuestionModal = $("closeQuestionModal");
const questionForm = $("questionForm");
const questionTitleInput = $("questionTitle");
const questionDetailsInput = $("questionDetails");
const questionTopicInput = $("questionTopic");
const questionMessage = $("questionMessage");
const questionSubmit = $("questionSubmit");
const questionList = $("questionList");
const answersModal = $("answersModal");
const closeAnswersModal = $("closeAnswersModal");
const answersQuestionTitle = $("answersQuestionTitle");
const answersQuestionBody = $("answersQuestionBody");
const answersList = $("answersList");
const answerForm = $("answerForm");
const answerInput = $("answerInput");
const answerMessage = $("answerMessage");
const answerSubmit = $("answerSubmit");

const introSignup = $("introSignup");
const introLogin = $("introLogin");
if (introSignup) introSignup.addEventListener("click", () => openAuthModal("register"));
if (introLogin) introLogin.addEventListener("click", () => openAuthModal("login"));

let activeQuestionId = null;
let authMode = "login";
let currentUser = null;
let questionChannel = null;

function showModal(modal) {
  modal.classList.add("active");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
function hideModal(modal) {
  modal.classList.remove("active");
  if (modal === authModal) document.body.classList.remove("auth-open");
  modal.setAttribute("aria-hidden", "true");
  if (!document.querySelector(".modal-overlay.active")) document.body.style.overflow = "";
}
function openAuthModal(mode = "login") { document.body.classList.add("auth-open"); setAuthMode(mode); showModal(authModal); }
function openQuestionModal() {
  questionMessage.textContent = "";
  questionMessage.className = "auth-message";
  questionForm.reset();
  try {
    const draft = sessionStorage.getItem("askspace_question_draft");
    if (draft) {
      questionTitleInput.value = draft.slice(0, 140);
      questionDetailsInput.value = draft;
      sessionStorage.removeItem("askspace_question_draft");
    }
  } catch {}
  showModal(questionModal);
}
closeModal.addEventListener("click", () => { if (currentUser) hideModal(authModal); });
closeQuestionModal.addEventListener("click", () => hideModal(questionModal));
closeAnswersModal.addEventListener("click", () => hideModal(answersModal));
[authModal, questionModal, answersModal].forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal && (modal !== authModal || currentUser)) hideModal(modal);
  });
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    if (currentUser) [authModal, questionModal, answersModal].forEach(hideModal);
  }
});

function setAuthMode(mode) {
  authMode = mode;
  authMessage.textContent = "";
  authMessage.className = "auth-message";
  if (mode === "register") {
    authTitle.textContent = "Create your account";
    authDescription.textContent = "Join ASKSPACE and start sharing knowledge.";
    authSubmit.textContent = "Create account";
    nameField.classList.remove("hidden");
    displayNameInput.required = true;
    passwordInput.autocomplete = "new-password";
    authSwitch.innerHTML = 'Already have an account? <button type="button" id="switchAuth">Log in</button>';
  } else {
    authTitle.textContent = "Welcome back";
    authDescription.textContent = "Log in to continue to your community.";
    authSubmit.textContent = "Log in";
    nameField.classList.add("hidden");
    displayNameInput.required = false;
    passwordInput.autocomplete = "current-password";
    authSwitch.innerHTML = 'Don\'t have an account? <button type="button" id="switchAuth">Create account</button>';
  }
}
authSwitch.addEventListener("click", () => setAuthMode(authMode === "login" ? "register" : "login"));

googleLoginBtn.addEventListener("click", async event => {
  event.preventDefault();
  event.stopPropagation();
  if (googleLoginBtn.disabled) return;
  googleLoginBtn.disabled = true;
  googleLoginBtn.innerHTML = '<span>Connecting to Google…</span>';
  authMessage.textContent = "";
  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin, skipBrowserRedirect: true }
    });
    if (error) throw error;
    if (!data?.url) throw new Error("Google sign-in could not start. Please try again.");
    window.location.assign(data.url);
  } catch (error) {
    authMessage.textContent = readableError(error);
    googleLoginBtn.disabled = false;
    googleLoginBtn.innerHTML = '<svg class="google-logo" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.9 6.1-15Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8l6.8-5.3Z"/><path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.9 29.5 4 24 4A20 20 0 0 0 5.8 15.1l6.8 5.3C14.2 15.6 18.7 12 24 12Z"/></svg><span>Continue with Google</span>';
  }
}, true);

function readableError(error) {
  const message = error?.message || "";
  if (message.includes("already registered")) return "This email already has an account. Try logging in.";
  if (message.toLowerCase().includes("password")) return "Check your password. It must contain at least 6 characters.";
  if (message.toLowerCase().includes("invalid login")) return "Incorrect email or password.";
  if (message.toLowerCase().includes("network")) return "Network error. Check your internet connection.";
  if (message.toLowerCase().includes("row-level security")) return "Permission denied. Please try again.";
  return message || "Something went wrong. Please try again.";
}

authForm.addEventListener("submit", async event => {
  event.preventDefault();
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  const displayName = displayNameInput.value.trim();
  if (authMode === "register" && !displayName) {
    authMessage.textContent = "Please enter your name.";
    return;
  }
  authSubmit.disabled = true;
  authSubmit.textContent = "Please wait...";
  authMessage.textContent = "";
  try {
    if (authMode === "register") {
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { data: { display_name: displayName } }
      });
      if (error) throw error;
      if (!data.session) {
        authMessage.textContent = "Account created! Check your email to confirm your account, then log in.";
        authMessage.classList.add("success");
        return;
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    }
    authForm.reset();
    hideModal(authModal);
  } catch (error) {
    authMessage.textContent = readableError(error);
  } finally {
    authSubmit.disabled = false;
    authSubmit.textContent = authMode === "register" ? "Create account" : "Log in";
  }
});

function displayName(user) {
  return user?.user_metadata?.display_name || user?.email?.split("@")[0] || "ASKSPACE member";
}
async function updateNavigation(user) {
  currentUser = user;
  if (user) {
    navActions.innerHTML = '<span class="user-greeting"></span><a class="login-btn" href="dashboard.html">Dashboard</a><button class="login-btn" id="logoutBtn">Log out</button>';
    navActions.querySelector(".user-greeting").textContent = "Hi, " + displayName(user);
    $("logoutBtn").addEventListener("click", async () => {
      const { error } = await supabase.auth.signOut();
      if (error) alert("Unable to log out. Please try again.");
    });
  } else {
    navActions.innerHTML = '<button class="login-btn" id="loginBtn">Log in</button><button class="signup-btn" id="signupBtn">Join ASKSPACE</button>';
    $("loginBtn").addEventListener("click", () => openAuthModal("login"));
    $("signupBtn").addEventListener("click", () => openAuthModal("register"));
  }
}
function applyAuthGate(user) {
  updateNavigation(user);
  if (user) {
    document.body.classList.remove("auth-locked");
    hideModal(authModal);
  } else {
    document.body.classList.add("auth-locked");
    document.body.classList.remove("auth-open");
    hideModal(authModal);
  }
}
supabase.auth.onAuthStateChange((_event, session) => applyAuthGate(session?.user || null));
supabase.auth.getSession().then(({ data, error }) => {
  if (error) console.error("Session check failed:", error);
  applyAuthGate(data?.session?.user || null);
});

askBtn.addEventListener("click", () => {
  if (!currentUser) { openAuthModal("register"); return; }
  openQuestionModal();
});

questionForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!currentUser) { hideModal(questionModal); openAuthModal("login"); return; }
  const title = questionTitleInput.value.trim();
  const body = questionDetailsInput.value.trim();
  const topic = questionTopicInput.value;
  if (title.length < 8) { questionMessage.textContent = "Please make your question at least 8 characters long."; return; }
  if (body.length < 10) { questionMessage.textContent = "Please add a little more detail (at least 10 characters)."; return; }
  questionSubmit.disabled = true;
  questionSubmit.textContent = "Publishing...";
  questionMessage.textContent = "";
  try {
    const { error } = await supabase.from("questions").insert({
      title, body, topic, user_id: currentUser.id, author: displayName(currentUser)
    });
    if (error) throw error;
    questionForm.reset();
    hideModal(questionModal);
    await loadQuestions();
  } catch (error) {
    questionMessage.textContent = readableError(error);
  } finally {
    questionSubmit.disabled = false;
    questionSubmit.textContent = "Publish question";
  }
});

function isMemberOnline(uid) {
  return Boolean(uid && window.askspaceOnline?.userIds?.includes(uid));
}
function addOnlineDot(element, uid) {
  if (!uid) return;
  element.dataset.onlineUser = uid;
  const dot = document.createElement("span");
  dot.className = "online-dot";
  dot.hidden = !isMemberOnline(uid);
  dot.setAttribute("aria-label", dot.hidden ? "Offline" : "Online");
  element.append(dot);
}
function refreshOnlineLabels() {
  document.querySelectorAll("[data-online-user]").forEach(element => {
    const dot = element.querySelector(".online-dot");
    if (dot) {
      dot.hidden = !isMemberOnline(element.dataset.onlineUser);
      dot.setAttribute("aria-label", dot.hidden ? "Offline" : "Online");
    }
  });
  const count = document.getElementById("onlineCount");
  if (count) count.textContent = String(window.askspaceOnline?.count ?? 0);
}
window.addEventListener("askspace-presence-change", refreshOnlineLabels);
refreshOnlineLabels();

function formatDate(value, withTime = false) {
  if (!value) return "Just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Just now";
  return date.toLocaleString(undefined, withTime
    ? { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }
    : { day: "numeric", month: "short", year: "numeric" });
}
function createQuestionCard(question) {
  const card = document.createElement("article");
  card.className = "question-card";
  const top = document.createElement("div");
  top.className = "question-card-top";
  const topic = document.createElement("span");
  topic.className = "question-topic";
  topic.textContent = question.topic || "General";
  const date = document.createElement("span");
  date.className = "question-date";
  date.textContent = formatDate(question.created_at);
  top.append(topic, date);
  const title = document.createElement("h3");
  title.textContent = question.title || "Untitled question";
  const body = document.createElement("p");
  body.textContent = question.body || "";
  const footer = document.createElement("div");
  footer.className = "question-card-footer";
  const author = document.createElement("a");
  author.className = "question-author";
  author.textContent = "Asked by " + (question.author || "ASKSPACE member");
  if (question.user_id) {
    author.href = "profile.html?uid=" + encodeURIComponent(question.user_id);
    author.title = "View this member profile and follow them";
    addOnlineDot(author, question.user_id);
  }
  const answerButton = document.createElement("button");
  answerButton.type = "button";
  answerButton.className = "answer-open-btn";
  answerButton.textContent = "View answers / Answer";
  answerButton.addEventListener("click", () => openAnswers(question.id, question));
  footer.append(author, answerButton);
  card.append(top, title, body, footer);
  return card;
}
async function loadQuestions() {
  const { data, error } = await supabase.from("questions").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  questionList.replaceChildren();
  if (!data?.length) {
    const empty = document.createElement("div");
    empty.className = "question-placeholder";
    const icon = document.createElement("div");
    icon.className = "placeholder-icon";
    icon.textContent = "?";
    const heading = document.createElement("h3");
    heading.textContent = "Your next discovery starts here.";
    const message = document.createElement("p");
    message.textContent = "Be the first to ask a question in the community.";
    empty.append(icon, heading, message);
    questionList.append(empty);
    return;
  }
  data.forEach(question => questionList.append(createQuestionCard(question)));
}
async function openAnswers(questionId, question) {
  activeQuestionId = questionId;
  answersQuestionTitle.textContent = question.title || "Question";
  answersQuestionBody.textContent = question.body || "";
  answerMessage.textContent = "";
  answerMessage.className = "auth-message";
  answerForm.reset();
  answersList.replaceChildren();
  const loading = document.createElement("p");
  loading.className = "answers-empty";
  loading.textContent = "Loading answers...";
  answersList.append(loading);
  showModal(answersModal);
  try {
    const { data, error } = await supabase.from("answers").select("*").eq("question_id", questionId).order("created_at", { ascending: true });
    if (error) throw error;
    answersList.replaceChildren();
    if (!data?.length) {
      const empty = document.createElement("p");
      empty.className = "answers-empty";
      empty.textContent = "No answers yet. Be the first to help.";
      answersList.append(empty);
      return;
    }
    data.forEach(answer => {
      const item = document.createElement("article");
      item.className = "answer-card";
      const meta = document.createElement("div");
      meta.className = "answer-meta";
      const author = document.createElement("strong");
      author.textContent = answer.author || "ASKSPACE member";
      addOnlineDot(author, answer.user_id);
      const date = document.createElement("span");
      date.textContent = formatDate(answer.created_at, true);
      meta.append(author, date);
      const content = document.createElement("p");
      content.textContent = answer.body || "";
      item.append(meta, content);
      answersList.append(item);
    });
  } catch (error) {
    console.error("Answers loading error:", error);
    answersList.replaceChildren();
    const failed = document.createElement("p");
    failed.className = "answers-empty";
    failed.textContent = "Could not load answers: " + readableError(error);
    answersList.append(failed);
  }
}
answerForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!currentUser) {
    hideModal(answersModal);
    openAuthModal("login");
    return;
  }
  const body = answerInput.value.trim();
  if (body.length < 2) { answerMessage.textContent = "Please write a little more before posting."; return; }
  if (!activeQuestionId) return;
  answerSubmit.disabled = true;
  answerSubmit.textContent = "Posting...";
  answerMessage.textContent = "";
  try {
    const { data: question, error: questionError } = await supabase.from("questions").select("user_id,title").eq("id", activeQuestionId).single();
    if (questionError) throw questionError;
    const { error } = await supabase.from("answers").insert({
      question_id: activeQuestionId, body, user_id: currentUser.id, author: displayName(currentUser)
    });
    if (error) throw error;
    if (question.user_id && question.user_id !== currentUser.id) {
      const { error: notificationError } = await supabase.from("notifications").insert({
        recipient_uid: question.user_id,
        actor_uid: currentUser.id,
        actor_name: displayName(currentUser),
        type: "answer",
        message: displayName(currentUser) + " answered your question: " + (question.title || "your question"),
        target_id: activeQuestionId,
        is_read: false
      });
      if (notificationError) console.warn("Notification could not be saved:", notificationError.message);
    }
    answerForm.reset();
    await openAnswers(activeQuestionId, { title: answersQuestionTitle.textContent, body: answersQuestionBody.textContent });
  } catch (error) {
    answerMessage.textContent = readableError(error);
  } finally {
    answerSubmit.disabled = false;
    answerSubmit.textContent = "Post answer";
  }
});

async function startQuestionFeed() {
  try {
    await loadQuestions();
  } catch (error) {
    console.error("Question feed error:", error);
    questionList.textContent = "Unable to load questions. " + readableError(error);
  }
  if (questionChannel) await supabase.removeChannel(questionChannel);
  questionChannel = supabase.channel("askspace-question-feed")
    .on("postgres_changes", { event: "*", schema: "public", table: "questions" }, () => {
      loadQuestions().catch(error => console.error(error));
    }).subscribe();
}
startQuestionFeed();

document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener("click", event => {
    const target = document.querySelector(link.getAttribute("href"));
    if (target) { event.preventDefault(); target.scrollIntoView({ behavior: "smooth", block: "start" }); }
  });
});
console.log("ASKSPACE Supabase connection initialized.");

