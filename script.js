import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  getFirestore,
  doc,
  setDoc,
  serverTimestamp,
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  getDocs,
  getDoc,
  where
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// FIREBASE CONFIGURATION
const firebaseConfig = {
  apiKey: "AIzaSyClSUbHAEYOaB2_RFQRe6jGA2tEaO52Hls",
  authDomain: "askspace-5e2c2.firebaseapp.com",
  projectId: "askspace-5e2c2",
  storageBucket: "askspace-5e2c2.firebasestorage.app",
  messagingSenderId: "706648966458",
  appId: "1:706648966458:web:3f139786a48ea196073c03",
  measurementId: "G-DEZM5WHVRY"
};

// INITIALIZE FIREBASE
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// AUTH ELEMENTS
const navActions = document.getElementById("navActions");
const authModal = document.getElementById("authModal");
const closeModal = document.getElementById("closeModal");
const authForm = document.getElementById("authForm");
const authTitle = document.getElementById("authTitle");
const authDescription = document.getElementById("authDescription");
const authSubmit = document.getElementById("authSubmit");
const authMessage = document.getElementById("authMessage");
const authSwitch = document.getElementById("authSwitch");
const nameField = document.getElementById("nameField");
const displayNameInput = document.getElementById("displayName");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

// QUESTION ELEMENTS
const askBtn = document.getElementById("askBtn");
const questionModal = document.getElementById("questionModal");
const closeQuestionModal = document.getElementById("closeQuestionModal");
const questionForm = document.getElementById("questionForm");
const questionTitleInput = document.getElementById("questionTitle");
const questionDetailsInput = document.getElementById("questionDetails");
const questionTopicInput = document.getElementById("questionTopic");
const questionMessage = document.getElementById("questionMessage");
const questionSubmit = document.getElementById("questionSubmit");
const questionList = document.getElementById("questionList");
const answersModal = document.getElementById("answersModal");
const closeAnswersModal = document.getElementById("closeAnswersModal");
const answersQuestionTitle = document.getElementById("answersQuestionTitle");
const answersQuestionBody = document.getElementById("answersQuestionBody");
const answersList = document.getElementById("answersList");
const answerForm = document.getElementById("answerForm");
const answerInput = document.getElementById("answerInput");
const answerMessage = document.getElementById("answerMessage");
const answerSubmit = document.getElementById("answerSubmit");

let activeQuestionId = null;

let authMode = "login";
let currentUser = null;

// MODAL HELPERS
function showModal(modal) {
  modal.classList.add("active");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function hideModal(modal) {
  modal.classList.remove("active");
  modal.setAttribute("aria-hidden", "true");
  if (!document.querySelector(".modal-overlay.active")) {
    document.body.style.overflow = "";
  }
}

function openAuthModal(mode = "login") {
  setAuthMode(mode);
  showModal(authModal);
}

function openQuestionModal() {
  questionMessage.textContent = "";
  questionMessage.className = "auth-message";
  questionForm.reset();
  showModal(questionModal);
}

closeModal.addEventListener("click", () => hideModal(authModal));
closeQuestionModal.addEventListener("click", () => hideModal(questionModal));
closeAnswersModal.addEventListener("click", () => hideModal(answersModal));

[authModal, questionModal, answersModal].forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) hideModal(modal);
  });
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    hideModal(authModal);
    hideModal(questionModal);
  }
});

// LOGIN / REGISTRATION MODE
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

authSwitch.addEventListener("click", () => {
  setAuthMode(authMode === "login" ? "register" : "login");
});

function getErrorMessage(error) {
  const messages = {
    "auth/email-already-in-use": "This email already has an account. Try logging in.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password": "Your password must contain at least 6 characters.",
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/user-not-found": "No account was found with this email.",
    "auth/wrong-password": "Incorrect password.",
    "auth/network-request-failed": "Network error. Check your internet connection.",
    "permission-denied": "Database permission denied. Please try again later."
  };
  return messages[error.code] || "Something went wrong. Please try again.";
}

// AUTH FORM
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
      const result = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(result.user, { displayName });

      await setDoc(doc(db, "users", result.user.uid), {
        userId: result.user.uid,
        displayName,
        email,
        bio: "",
        createdAt: serverTimestamp()
      });
    } else {
      await signInWithEmailAndPassword(auth, email, password);
    }

    authForm.reset();
    hideModal(authModal);
  } catch (error) {
    authMessage.textContent = getErrorMessage(error);
  } finally {
    authSubmit.disabled = false;
    authSubmit.textContent = authMode === "register" ? "Create account" : "Log in";
  }
});

// UPDATE NAVIGATION WHEN USER LOGS IN OR OUT
onAuthStateChanged(auth, user => {
  currentUser = user;

  if (user) {
    navActions.innerHTML = `
      <span class="user-greeting"></span>
      <button class="login-btn" id="logoutBtn">Log out</button>
    `;
    navActions.querySelector(".user-greeting").textContent =
      "Hi, " + (user.displayName || "Member");

    document.getElementById("logoutBtn").addEventListener("click", async () => {
      try {
        await signOut(auth);
      } catch (error) {
        alert("Unable to log out. Please try again.");
      }
    });
  } else {
    navActions.innerHTML = `
      <button class="login-btn" id="loginBtn">Log in</button>
      <button class="signup-btn" id="signupBtn">Join ASKSPACE</button>
    `;
    document.getElementById("loginBtn").addEventListener("click", () => openAuthModal("login"));
    document.getElementById("signupBtn").addEventListener("click", () => openAuthModal("register"));
  }
});

// OPEN QUESTION COMPOSER
askBtn.addEventListener("click", () => {
  if (!currentUser) {
    openAuthModal("register");
    return;
  }
  openQuestionModal();
});

// PUBLISH A QUESTION TO FIRESTORE
questionForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser) {
    hideModal(questionModal);
    openAuthModal("login");
    return;
  }

  const title = questionTitleInput.value.trim();
  const details = questionDetailsInput.value.trim();
  const topic = questionTopicInput.value;

  if (title.length < 8) {
    questionMessage.textContent = "Please make your question at least 8 characters long.";
    return;
  }
  if (details.length < 10) {
    questionMessage.textContent = "Please add a little more detail (at least 10 characters).";
    return;
  }

  questionSubmit.disabled = true;
  questionSubmit.textContent = "Publishing...";
  questionMessage.textContent = "";

  try {
    await addDoc(collection(db, "questions"), {
      title,
      body: details,
      topic,
      userId: currentUser.uid,
      author: currentUser.displayName || "ASKSPACE member",
      createdAt: serverTimestamp()
    });

    questionForm.reset();
    hideModal(questionModal);
  } catch (error) {
    console.error("Question publishing error:", error);
    questionMessage.textContent = getErrorMessage(error);
  } finally {
    questionSubmit.disabled = false;
    questionSubmit.textContent = "Publish question";
  }
});

// FORMAT QUESTION DATE
function formatQuestionDate(timestamp) {
  if (!timestamp || typeof timestamp.toDate !== "function") return "Just now";
  return timestamp.toDate().toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

// BUILD QUESTION CARDS SAFELY (using textContent, not HTML from users)
function createQuestionCard(question, questionId) {
  const card = document.createElement("article");
  card.className = "question-card";

  const top = document.createElement("div");
  top.className = "question-card-top";

  const topic = document.createElement("span");
  topic.className = "question-topic";
  topic.textContent = question.topic || "General";

  const date = document.createElement("span");
  date.className = "question-date";
  date.textContent = formatQuestionDate(question.createdAt);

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
  if (question.userId) {
    author.href = "profile.html?uid=" + encodeURIComponent(question.userId);
    author.title = "View this member profile and follow them";
  } else {
    author.removeAttribute("href");
  }

  const answerButton = document.createElement("button");
  answerButton.type = "button";
  answerButton.className = "answer-open-btn";
  answerButton.textContent = "View answers / Answer";
  answerButton.addEventListener("click", () => openAnswers(questionId, question));

  footer.append(author, answerButton);
  card.append(top, title, body, footer);
  return card;
}

function formatAnswerDate(timestamp) {
  if (!timestamp || typeof timestamp.toDate !== "function") return "Just now";
  return timestamp.toDate().toLocaleString(undefined, {
    day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit"
  });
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
    const answerQuery = query(
      collection(db, "answers"),
      where("questionId", "==", questionId)
    );
    const answerSnapshot = await getDocs(answerQuery);
    answersList.replaceChildren();

    if (answerSnapshot.empty) {
      const empty = document.createElement("p");
      empty.className = "answers-empty";
      empty.textContent = "No answers yet. Be the first to help.";
      answersList.append(empty);
      return;
    }

    const answerDocs = answerSnapshot.docs.slice().sort((a, b) => {
      const aTime = a.data().createdAt?.toMillis?.() || 0;
      const bTime = b.data().createdAt?.toMillis?.() || 0;
      return aTime - bTime;
    });

    answerDocs.forEach(answerDoc => {
      const answer = answerDoc.data();
      const item = document.createElement("article");
      item.className = "answer-card";

      const meta = document.createElement("div");
      meta.className = "answer-meta";
      const author = document.createElement("strong");
      author.textContent = answer.author || "ASKSPACE member";
      const date = document.createElement("span");
      date.textContent = formatAnswerDate(answer.createdAt);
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
    failed.textContent = "Could not load answers. Please try again.";
    answersList.append(failed);
  }
}

answerForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser) {
    hideModal(answersModal);
    openAuthModal("login");
    answerMessage.textContent = "Please log in to answer this question.";
    return;
  }

  const body = answerInput.value.trim();
  if (body.length < 2) {
    answerMessage.textContent = "Please write a little more before posting.";
    return;
  }
  if (!activeQuestionId) return;

  answerSubmit.disabled = true;
  answerSubmit.textContent = "Posting...";
  answerMessage.textContent = "";

  try {
    const answerRef = await addDoc(collection(db, "answers"), {
      questionId: activeQuestionId,
      body,
      userId: currentUser.uid,
      author: currentUser.displayName || "ASKSPACE member",
      createdAt: serverTimestamp()
    });

    const questionSnapshot = await getDoc(doc(db, "questions", activeQuestionId));
    if (questionSnapshot.exists()) {
      const questionOwner = questionSnapshot.data().userId;
      if (questionOwner && questionOwner !== currentUser.uid) {
        await setDoc(doc(db, "notifications", "answer_" + answerRef.id), {
          recipientUid: questionOwner,
          actorUid: currentUser.uid,
          actorName: currentUser.displayName || "An ASKSPACE member",
          type: "answer",
          message: (currentUser.displayName || "Someone") + " answered your question: " + (questionSnapshot.data().title || "your question"),
          targetId: activeQuestionId,
          createdAt: Date.now(),
          read: false
        });
      }
    }
    answerForm.reset();
    const questionTitle = answersQuestionTitle.textContent;
    const questionBody = answersQuestionBody.textContent;
    await openAnswers(activeQuestionId, { title: questionTitle, body: questionBody });
  } catch (error) {
    console.error("Answer publishing error:", error);
    answerMessage.textContent = getErrorMessage(error);
  } finally {
    answerSubmit.disabled = false;
    answerSubmit.textContent = "Post answer";
  }
});

// LIVE QUESTION FEED
const questionsQuery = query(collection(db, "questions"), orderBy("createdAt", "desc"));

onSnapshot(questionsQuery, snapshot => {
  questionList.replaceChildren();

  if (snapshot.empty) {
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

  snapshot.forEach(questionDoc => {
    questionList.append(createQuestionCard(questionDoc.data(), questionDoc.id));
  });
}, error => {
  console.error("Question feed error:", error);
  questionList.innerHTML = '<div class="question-placeholder"><h3>Unable to load questions</h3><p>Please refresh the page and try again.</p></div>';
});

// SMOOTH NAVIGATION
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener("click", event => {
    const target = document.querySelector(link.getAttribute("href"));
    if (target) {
      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
});

console.log("ASKSPACE Firebase and question feed initialized.");
