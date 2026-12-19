import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyClSUbHAEYOaB2_RFQRe6jGA2tEaO52Hls",
  authDomain: "askspace-5e2c2.firebaseapp.com",
  projectId: "askspace-5e2c2",
  storageBucket: "askspace-5e2c2.firebasestorage.app",
  messagingSenderId: "706648966458",
  appId: "1:706648966458:web:3f139786a48ea196073c03",
  measurementId: "G-DEZM5WHVRY"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const form = document.getElementById("chatForm");
const input = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");
const messagesEl = document.getElementById("messages");
const notice = document.getElementById("accountNotice");
const connectionLabel = document.getElementById("connectionLabel");
const composerHint = document.getElementById("composerHint");
const welcomeBlock = document.getElementById("welcomeBlock");
const suggestions = document.getElementById("suggestions");
const newChatButton = document.getElementById("newChat");

let currentUser = null;
let conversation = [];
let busy = false;

function setEnabled(enabled) {
  input.disabled = !enabled || busy;
  sendButton.disabled = !enabled || busy;
  composerHint.textContent = busy ? "ASKSPACE Assistant is thinking…" :
    enabled ? "AI responses may make mistakes. Don't share private information." :
    "Sign in to ASKSPACE to use the assistant.";
}

function addMessage(role, text) {
  const item = document.createElement("article");
  item.className = `message ${role === "user" ? "user-message" : "assistant-message"}`;
  const label = document.createElement("span");
  label.className = "message-label";
  label.textContent = role === "user" ? "YOU" : "ASKSPACE AI";
  const body = document.createElement("p");
  body.textContent = text;
  item.append(label, body);
  messagesEl.appendChild(item);
  item.scrollIntoView({ behavior: "smooth", block: "end" });
}

async function sendMessage(text) {
  const clean = text.trim();
  if (!clean || !currentUser || busy) return;

  welcomeBlock.hidden = true;
  suggestions.hidden = true;
  notice.hidden = true;
  conversation.push({ role: "user", text: clean });
  addMessage("user", clean);
  input.value = "";
  busy = true;
  setEnabled(true);

  try {
    const idToken = await currentUser.getIdToken();
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken, messages: conversation.slice(-12) })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "The assistant could not respond.");
    conversation.push({ role: "model", text: data.answer });
    addMessage("model", data.answer);
  } catch (error) {
    addMessage("model", error.message || "Something went wrong. Please try again.");
  } finally {
    busy = false;
    setEnabled(Boolean(currentUser));
    input.focus();
  }
}

onAuthStateChanged(auth, user => {
  currentUser = user;
  if (user) {
    connectionLabel.textContent = "Signed in · Ready";
    notice.hidden = true;
    setEnabled(true);
  } else {
    connectionLabel.textContent = "Sign-in required";
    notice.hidden = false;
    setEnabled(false);
  }
});

form.addEventListener("submit", event => {
  event.preventDefault();
  sendMessage(input.value);
});

suggestions.addEventListener("click", event => {
  const button = event.target.closest("[data-prompt]");
  if (button && currentUser) sendMessage(button.dataset.prompt);
});

newChatButton.addEventListener("click", () => {
  conversation = [];
  messagesEl.replaceChildren();
  welcomeBlock.hidden = false;
  suggestions.hidden = false;
  notice.hidden = !currentUser;
  input.value = "";
});

input.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});
