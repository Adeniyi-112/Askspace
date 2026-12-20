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
  modal.setAttribute("aria-hidden", "true");
  if (!document.querySelector(".modal-overlay.active")) document.body.style.overflow = "";
}
function openAuthModal(mode = "login") { setAuthMode(mode); showModal(authModal); }
function openQuestionModal() {
  questionMessage.textContent = "";
  questionMessage.className = "auth-message";
  questionForm.reset();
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
    navActions.innerHTML = '<span class="user-greeting"></span><button class="login-btn" id="logoutBtn">Log out</button>';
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
    openAuthModal("login");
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


// =========================================
// ASKSPACE Quick Polls and Community Rooms
// =========================================
const roomList = $("communityRoomList");
const pollList = $("pollList");
const createPollBtn = $("createPollBtn");
const pollCreatePanel = $("pollCreatePanel");
const pollForm = $("pollForm");
const pollMessage = $("pollMessage");
const publishPollBtn = $("publishPollBtn");
const cancelPollBtn = $("cancelPollBtn");

function featureNotice(container, message, isError = false) {
  container.replaceChildren();
  const item = document.createElement("p");
  item.className = isError ? "feature-error" : "feature-empty";
  item.textContent = message;
  container.append(item);
}

async function loadCommunityRooms() {
  const { data: rooms, error } = await supabase
    .from("community_rooms").select("*").order("name", { ascending: true });
  if (error) throw error;
  roomList.replaceChildren();
  if (!rooms || !rooms.length) {
    featureNotice(roomList, "No community rooms are available yet.");
    return;
  }
  let joinedIds = new Set();
  if (currentUser) {
    const { data: memberships, error: memberError } = await supabase
      .from("room_members").select("room_id").eq("user_id", currentUser.id);
    if (memberError) throw memberError;
    joinedIds = new Set((memberships || []).map(row => row.room_id));
  }
  for (const room of rooms) {
    const card = document.createElement("article");
    card.className = "community-room-card";
    const icon = document.createElement("div");
    icon.className = "room-emoji";
    icon.textContent = room.emoji || "🌍";
    const name = document.createElement("h3");
    name.textContent = room.name;
    const description = document.createElement("p");
    description.textContent = room.description || "Join the conversation.";
    const action = document.createElement("button");
    action.type = "button";
    action.className = "room-join-btn";
    const joined = joinedIds.has(room.id);
    action.textContent = joined ? "Joined" : "Join room";
    action.disabled = joined || !currentUser;
    if (!currentUser) action.title = "Log in to join this room";
    action.addEventListener("click", async () => {
      if (!currentUser) { openAuthModal("login"); return; }
      action.disabled = true;
      action.textContent = "Joining...";
      const { error: joinError } = await supabase.from("room_members").insert({
        room_id: room.id, user_id: currentUser.id
      });
      if (joinError && !joinError.message.toLowerCase().includes("duplicate")) {
        action.disabled = false;
        action.textContent = "Join room";
        alert(readableError(joinError));
        return;
      }
      action.textContent = "Joined";
    });
    card.append(icon, name, description, action);
    roomList.append(card);
  }
}

function makePollCard(poll, options, votes, myVote) {
  const card = document.createElement("article");
  card.className = "poll-card";
  const heading = document.createElement("h3");
  heading.textContent = poll.question;
  const meta = document.createElement("p");
  meta.className = "poll-meta";
  meta.textContent = "By " + (poll.creator_name || "ASKSPACE member") + " · " + formatDate(poll.created_at);
  card.append(heading, meta);
  const total = votes.length;
  const voted = Boolean(myVote);
  options.forEach(option => {
    const count = votes.filter(vote => vote.option_id === option.id).length;
    const line = document.createElement("div");
    line.className = "poll-option";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "poll-option-btn";
    button.textContent = option.option_text;
    button.disabled = voted || !currentUser;
    if (!currentUser) button.title = "Log in to vote";
    button.addEventListener("click", async () => {
      if (!currentUser) { openAuthModal("login"); return; }
      button.disabled = true;
      button.textContent = "Submitting...";
      const { error } = await supabase.from("poll_votes").insert({
        poll_id: poll.id, option_id: option.id, user_id: currentUser.id
      });
      if (error) {
        alert(error.message.toLowerCase().includes("duplicate")
          ? "You have already voted in this poll."
          : readableError(error));
      }
      await loadPolls();
    });
    const result = document.createElement("div");
    result.className = "poll-result";
    const bar = document.createElement("span");
    bar.className = "poll-result-bar";
    const percent = total ? Math.round((count / total) * 100) : 0;
    bar.style.width = percent + "%";
    const label = document.createElement("span");
    label.className = "poll-result-label";
    label.textContent = total ? percent + "% · " + count + (count === 1 ? " vote" : " votes") : "No votes yet";
    result.append(bar, label);
    if (voted) line.append(button, result);
    else line.append(button);
    card.append(line);
    if (voted) card.append(result);
  });
  const footer = document.createElement("p");
  footer.className = "poll-footer";
  footer.textContent = total + (total === 1 ? " vote" : " votes") +
    (voted ? " · You voted" : currentUser ? " · Choose an option to vote" : " · Log in to vote");
  card.append(footer);
  return card;
}

async function loadPolls() {
  const { data: polls, error } = await supabase
    .from("polls").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  pollList.replaceChildren();
  if (!polls || !polls.length) {
    featureNotice(pollList, "No polls yet. Be the first to create one!");
    return;
  }
  for (const poll of polls) {
    const [{ data: options, error: optionError }, { data: votes, error: voteError }] = await Promise.all([
      supabase.from("poll_options").select("*").eq("poll_id", poll.id),
      supabase.from("poll_votes").select("*").eq("poll_id", poll.id)
    ]);
    if (optionError) throw optionError;
    if (voteError) throw voteError;
    const myVote = (votes || []).find(vote => currentUser && vote.user_id === currentUser.id);
    pollList.append(makePollCard(poll, options || [], votes || [], myVote));
  }
}

createPollBtn?.addEventListener("click", () => {
  if (!currentUser) { openAuthModal("login"); return; }
  pollMessage.textContent = "";
  pollForm.reset();
  pollCreatePanel.hidden = false;
  pollCreatePanel.scrollIntoView({ behavior: "smooth", block: "center" });
});
cancelPollBtn?.addEventListener("click", () => {
  pollCreatePanel.hidden = true;
  pollForm.reset();
});
pollForm?.addEventListener("submit", async event => {
  event.preventDefault();
  if (!currentUser) { openAuthModal("login"); return; }
  const question = $("pollQuestion").value.trim();
  const options = [$("pollOptionOne").value, $("pollOptionTwo").value, $("pollOptionThree").value]
    .map(value => value.trim()).filter(Boolean);
  if (question.length < 5 || options.length < 2) {
    pollMessage.textContent = "Enter a question and at least two options.";
    return;
  }
  if (new Set(options.map(value => value.toLowerCase())).size !== options.length) {
    pollMessage.textContent = "Please use different options.";
    return;
  }
  publishPollBtn.disabled = true;
  publishPollBtn.textContent = "Publishing...";
  pollMessage.textContent = "";
  try {
    const { data: created, error } = await supabase.from("polls")
      .insert({ question, created_by: currentUser.id })
      .select().single();
    if (error) throw error;
    const { error: optionsError } = await supabase.from("poll_options").insert(
      options.map(option_text => ({ poll_id: created.id, option_text }))
    );
    if (optionsError) {
      await supabase.from("polls").delete().eq("id", created.id);
      throw optionsError;
    }
    pollForm.reset();
    pollCreatePanel.hidden = true;
    await loadPolls();
  } catch (error) {
    pollMessage.textContent = readableError(error);
  } finally {
    publishPollBtn.disabled = false;
    publishPollBtn.textContent = "Publish poll";
  }
});

async function refreshCommunityFeatures() {
  try { await loadCommunityRooms(); }
  catch (error) { console.error("Community rooms:", error); featureNotice(roomList, "Could not load rooms: " + readableError(error), true); }
  try { await loadPolls(); }
  catch (error) { console.error("Quick polls:", error); featureNotice(pollList, "Could not load polls: " + readableError(error), true); }
}
refreshCommunityFeatures();
