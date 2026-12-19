import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, updateProfile } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, doc, getDocs, query, where, setDoc, deleteDoc, getDoc, runTransaction } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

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
const db = getFirestore(app);
const cloudChats = collection(db, "aiConversations");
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
const historyList = document.getElementById("historyList");
const historyEmpty = document.getElementById("historyEmpty");
const themeToggle = document.getElementById("themeToggle");
const profileOpen = document.getElementById("profileOpen");
const profileModal = document.getElementById("profileModal");
const profileClose = document.getElementById("profileClose");
const profileForm = document.getElementById("profileForm");
const profileName = document.getElementById("profileName");
const profileUsername = document.getElementById("profileUsername");
const profileBio = document.getElementById("profileBio");
const publicProfileLink = document.getElementById("publicProfileLink");
const profilePhotoFile = document.getElementById("profilePhotoFile");
const userProfiles = collection(db, "userProfiles");
let selectedPhotoData = "";
const profileEmail = document.getElementById("profileEmail");
const profilePreview = document.getElementById("profilePreview");
const profileMini = document.getElementById("profileMini");
const profileMessage = document.getElementById("profileMessage");
const profileSave = document.getElementById("profileSave");

function paintProfileAvatar(container, name, photoURL) {
  container.replaceChildren();
  if (photoURL) {
    const image = document.createElement("img");
    image.src = photoURL;
    image.alt = "Profile picture";
    image.referrerPolicy = "no-referrer";
    image.onerror = () => { container.textContent = (name || "?").trim().charAt(0).toUpperCase() || "?"; };
    container.append(image);
  } else {
    container.textContent = (name || "?").trim().charAt(0).toUpperCase() || "?";
  }
}

function refreshProfileUI(user) {
  const name = user?.displayName || "ASKSPACE member";
  const photo = selectedPhotoData || user?.photoURL || "";
  paintProfileAvatar(profileMini, name, photo);
  paintProfileAvatar(profilePreview, name, photo);
  profileEmail.textContent = user?.email || "";
  profileOpen.disabled = !user;
}

function openProfile() {
  if (!currentUser) return;
  profileName.value = currentUser.displayName || "";
  profileUsername.value = currentUsername || "";
  profileBio.value = currentProfileBio || "";
  selectedPhotoData = currentProfilePhoto || currentUser.photoURL || "";
  publicProfileLink.href = "profile.html?uid=" + encodeURIComponent(currentUser.uid);
  publicProfileLink.hidden = !currentUsername;
  profilePhotoFile.value = "";
  profileMessage.textContent = "";
  refreshProfileUI(currentUser);
  profileModal.classList.add("open");
  profileModal.setAttribute("aria-hidden", "false");
}
function closeProfile() {
  profileModal.classList.remove("open");
  profileModal.setAttribute("aria-hidden", "true");
}
profileOpen.addEventListener("click", openProfile);
profileClose.addEventListener("click", closeProfile);
profileModal.addEventListener("click", event => { if (event.target === profileModal) closeProfile(); });
profilePhotoFile.addEventListener("change", async () => {
  const file = profilePhotoFile.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) { profileMessage.textContent = "Please choose an image file."; return; }
  if (file.size > 8 * 1024 * 1024) { profileMessage.textContent = "Choose an image smaller than 8 MB."; return; }
  try {
    selectedPhotoData = await compressProfileImage(file);
    paintProfileAvatar(profilePreview, profileName.value, selectedPhotoData);
  } catch (error) {
    profileMessage.textContent = "Could not read that image. Try another one.";
  }
});
profileName.addEventListener("input", () => paintProfileAvatar(profilePreview, profileName.value, selectedPhotoData));
function compressProfileImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const image = new Image();
      image.onerror = reject;
      image.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 320 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL("image/jpeg", 0.72);
        if (compressed.length > 850000) { reject(new Error("Image is too large after compression.")); return; }
        resolve(compressed);
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
profileForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!currentUser) return;
  const displayName = profileName.value.trim();
  const username = profileUsername.value.trim().toLowerCase();
  const bio = profileBio.value.trim().slice(0, 160);
  if (!displayName) { profileMessage.textContent = "Please enter a display name."; return; }
  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    profileMessage.textContent = "Username must be 3–20 characters using letters, numbers or underscores.";
    return;
  }
  profileSave.disabled = true;
  profileSave.textContent = "Saving…";
  profileMessage.textContent = "";
  try {
    await runTransaction(db, async transaction => {
      const profileRef = doc(db, "userProfiles", currentUser.uid);
      const usernameRef = doc(db, "usernames", username);
      const usernameSnapshot = await transaction.get(usernameRef);
      if (usernameSnapshot.exists() && usernameSnapshot.data().uid !== currentUser.uid) {
        throw new Error("USERNAME_TAKEN");
      }
      if (currentUsername && currentUsername !== username) {
        const oldUsernameRef = doc(db, "usernames", currentUsername);
        const oldUsernameSnapshot = await transaction.get(oldUsernameRef);
        if (oldUsernameSnapshot.exists() && oldUsernameSnapshot.data().uid === currentUser.uid) {
          transaction.delete(oldUsernameRef);
        }
      }
      transaction.set(usernameRef, { uid: currentUser.uid, username });
      transaction.set(profileRef, {
        uid: currentUser.uid,
        displayName,
        username,
        bio,
        photoData: selectedPhotoData || "",
        updatedAt: Date.now()
      }, { merge: true });
    });
    await updateProfile(currentUser, { displayName });
    currentProfilePhoto = selectedPhotoData;
    currentUsername = username;
    currentProfileBio = bio;
    publicProfileLink.href = "profile.html?uid=" + encodeURIComponent(currentUser.uid);
    publicProfileLink.hidden = false;
    await currentUser.reload();
    currentUser = auth.currentUser;
    refreshProfileUI(currentUser);
    profileMessage.style.color = "#21845d";
    profileMessage.textContent = "Your profile has been saved.";
    window.setTimeout(closeProfile, 900);
  } catch (error) {
    console.error("Profile update failed:", error);
    profileMessage.style.color = "#b83232";
    profileMessage.textContent = error.message === "USERNAME_TAKEN"
      ? "That username is already in use. Try another one."
      : "Could not save your profile. Please try again.";
  } finally {
    profileSave.disabled = false;
    profileSave.textContent = "Save profile";
  }
});

function applyTheme(theme) {
  const dark = theme === "dark";
  document.body.classList.toggle("dark-theme", dark);
  themeToggle.textContent = dark ? "☀ Light" : "☾ Dark";
  themeToggle.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0b1120" : "#101a35");
  try { localStorage.setItem("askspace_ai_theme", dark ? "dark" : "light"); } catch {}
}

let savedTheme = "light";
try { savedTheme = localStorage.getItem("askspace_ai_theme") || "light"; } catch {}
applyTheme(savedTheme);
themeToggle.addEventListener("click", () => applyTheme(document.body.classList.contains("dark-theme") ? "light" : "dark"));

let currentUser = null;
let currentProfilePhoto = "";
let currentUsername = "";
let currentProfileBio = "";
let conversation = [];
let conversations = [];
let activeConversationId = null;
let busy = false;

function storageKey() {
  return currentUser ? `askspace_ai_history_${currentUser.uid}` : null;
}

function loadHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey()) || "[]");
    conversations = Array.isArray(saved) ? saved.filter(item =>
      item && typeof item.id === "string" && Array.isArray(item.messages)
    ) : [];
  } catch {
    conversations = [];
  }
  renderHistory();
}

async function syncChatToCloud(chat) {
  if (!currentUser || !chat) return;
  const payload = { uid: currentUser.uid, chatId: chat.id, title: String(chat.title || "New conversation").slice(0, 60), messages: chat.messages.slice(-40), updatedAt: Number(chat.updatedAt) || Date.now() };
  await setDoc(doc(db, "aiConversations", currentUser.uid + "_" + chat.id), payload);
}

async function loadCloudHistory() {
  if (!currentUser) return;
  try {
    const snapshot = await getDocs(query(cloudChats, where("uid", "==", currentUser.uid)));
    const cloudItems = snapshot.docs.map(entry => { const data = entry.data(); return { id: data.chatId, title: data.title || "New conversation", messages: Array.isArray(data.messages) ? data.messages : [], updatedAt: Number(data.updatedAt) || 0 }; }).filter(item => typeof item.id === "string");
    const merged = new Map(conversations.map(item => [item.id, item]));
    cloudItems.forEach(item => { const local = merged.get(item.id); if (!local || item.updatedAt >= (Number(local.updatedAt) || 0)) merged.set(item.id, item); });
    const cloudIds = new Set(cloudItems.map(item => item.id));
    conversations.forEach(item => { if (!cloudIds.has(item.id)) syncChatToCloud(item).catch(error => console.error("Local history migration failed:", error)); });
    conversations = Array.from(merged.values()).sort((a,b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 30);
    persistHistory(); renderHistory();
    if (activeConversationId) { const active = conversations.find(item => item.id === activeConversationId); if (active) { conversation = active.messages.slice(-40); renderMessages(); } }
    composerHint.textContent = "Your chats sync to your ASKSPACE account across devices.";
  } catch (error) {
    console.error("Cloud history load failed:", error);
    composerHint.textContent = "Cloud history is unavailable. Check Firestore security rules.";
  }
}

function persistHistory() {
  if (!currentUser) return;
  try {
    localStorage.setItem(storageKey(), JSON.stringify(conversations));
  } catch {
    composerHint.textContent = "Chat history could not be saved on this device. You can still chat.";
  }
}

function saveHistory() {
  if (!currentUser || !activeConversationId) return;
  const item = conversations.find(chat => chat.id === activeConversationId);
  if (!item) return;
  item.messages = conversation.slice(-40);
  item.updatedAt = Date.now();
  conversations.sort((a, b) => b.updatedAt - a.updatedAt);
  conversations = conversations.slice(0, 30);
  persistHistory();
  renderHistory();
  syncChatToCloud(item).catch(error => { console.error("Cloud save failed:", error); composerHint.textContent = "Saved on this device; cloud sync failed."; });
}

function renameConversation(id) {
  const chat = conversations.find(item => item.id === id);
  if (!chat) return;
  const nextTitle = window.prompt("Enter a new name for this conversation:", chat.title || "New conversation");
  if (nextTitle === null) return;
  const cleanTitle = nextTitle.trim().slice(0, 60);
  if (!cleanTitle) {
    window.alert("Please enter a name.");
    return;
  }
  chat.title = cleanTitle;
  persistHistory();
  renderHistory();
  syncChatToCloud(chat).catch(error => { console.error("Cloud rename failed:", error); composerHint.textContent = "Rename saved locally; cloud sync failed."; });
}

function deleteConversation(id) {
  const chat = conversations.find(item => item.id === id);
  if (!chat) return;
  if (!window.confirm(`Delete "${chat.title || "this conversation"}"? This cannot be undone.`)) return;
  conversations = conversations.filter(item => item.id !== id);
  if (currentUser) deleteDoc(doc(db, "aiConversations", currentUser.uid + "_" + id)).catch(error => { console.error("Cloud delete failed:", error); composerHint.textContent = "Deleted locally; cloud deletion failed."; });
  if (activeConversationId === id) {
    activeConversationId = null;
    conversation = [];
    messagesEl.replaceChildren();
    input.value = "";
    showConversationView(false);
  }
  persistHistory();
  renderHistory();
}

function renderHistory() {
  historyList.replaceChildren();
  historyEmpty.hidden = conversations.length > 0;
  conversations.forEach(chat => {
    const row = document.createElement("div");
    row.className = "history-row" + (chat.id === activeConversationId ? " active" : "");

    const openButton = document.createElement("button");
    openButton.type = "button";
    openButton.className = "history-item";
    openButton.textContent = chat.title || "New conversation";
    openButton.title = openButton.textContent;
    openButton.addEventListener("click", () => openConversation(chat.id));

    const actions = document.createElement("div");
    actions.className = "history-actions";

    const renameButton = document.createElement("button");
    renameButton.type = "button";
    renameButton.className = "history-action";
    renameButton.textContent = "Rename";
    renameButton.setAttribute("aria-label", `Rename ${chat.title || "conversation"}`);
    renameButton.addEventListener("click", () => renameConversation(chat.id));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "history-action delete";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", `Delete ${chat.title || "conversation"}`);
    deleteButton.addEventListener("click", () => deleteConversation(chat.id));

    actions.append(renameButton, deleteButton);
    row.append(openButton, actions);
    historyList.appendChild(row);
  });
}

function showConversationView(hasMessages) {
  welcomeBlock.hidden = hasMessages;
  suggestions.hidden = hasMessages;
  notice.hidden = Boolean(currentUser) || hasMessages;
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

function renderMessages() {
  messagesEl.replaceChildren();
  conversation.forEach(message => addMessage(message.role, message.text));
  showConversationView(conversation.length > 0);
  renderHistory();
}

function openConversation(id) {
  const selected = conversations.find(chat => chat.id === id);
  if (!selected) return;
  activeConversationId = id;
  conversation = selected.messages.slice(-40);
  renderMessages();
}

function startNewConversation() {
  activeConversationId = null;
  conversation = [];
  messagesEl.replaceChildren();
  showConversationView(false);
  input.value = "";
  renderHistory();
  input.focus();
}

function ensureConversation(text) {
  if (activeConversationId) return;
  activeConversationId = `chat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  conversations.unshift({
    id: activeConversationId,
    title: text.slice(0, 42) + (text.length > 42 ? "…" : ""),
    updatedAt: Date.now(),
    messages: []
  });
}

function setEnabled(enabled) {
  input.disabled = !enabled || busy;
  sendButton.disabled = !enabled || busy;
  newChatButton.disabled = !enabled || busy;
  composerHint.textContent = busy ? "ASKSPACE Assistant is thinking…" :
    enabled ? "Chat history is saved on this device. Don't share private information." :
    "Sign in to ASKSPACE to use the assistant.";
}

async function sendMessage(text) {
  const clean = text.trim();
  if (!clean || !currentUser || busy) return;

  ensureConversation(clean);
  showConversationView(true);
  conversation.push({ role: "user", text: clean });
  addMessage("user", clean);
  saveHistory();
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
    saveHistory();
  } catch (error) {
    const errorText = error.message || "Something went wrong. Please try again.";
    addMessage("model", errorText);
    conversation.push({ role: "model", text: errorText });
    saveHistory();
  } finally {
    busy = false;
    setEnabled(Boolean(currentUser));
    input.focus();
  }
}

onAuthStateChanged(auth, user => {
  currentUser = user;
  if (user) {
    currentProfilePhoto = "";
    getDoc(doc(db, "userProfiles", user.uid)).then(profileDoc => {
      if (auth.currentUser?.uid !== user.uid) return;
      if (profileDoc.exists()) {
        const profile = profileDoc.data();
        currentProfilePhoto = typeof profile.photoData === "string" ? profile.photoData : "";
        currentUsername = typeof profile.username === "string" ? profile.username : "";
        currentProfileBio = typeof profile.bio === "string" ? profile.bio : "";
        if (profile.displayName && profile.displayName !== user.displayName) {
          updateProfile(user, { displayName: profile.displayName }).catch(console.error);
        }
      }
      selectedPhotoData = currentProfilePhoto;
      refreshProfileUI(user);
    }).catch(error => console.error("Profile load failed:", error));
    refreshProfileUI(user);
    connectionLabel.textContent = "Signed in · Ready";
    loadHistory();
    setEnabled(true);
    loadCloudHistory();
  } else {
    currentProfilePhoto = "";
    currentUsername = "";
    currentProfileBio = "";
    selectedPhotoData = "";
    refreshProfileUI(null);
    closeProfile();
    connectionLabel.textContent = "Sign-in required";
    conversations = [];
    activeConversationId = null;
    conversation = [];
    renderHistory();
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

newChatButton.addEventListener("click", startNewConversation);

input.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});
