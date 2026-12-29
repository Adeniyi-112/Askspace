import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const supabase = createClient("https://fqhmiffjtljntqxvkxuz.supabase.co", "sb_publishable_kbSbQhoZljENFYMgPrpa6A_6JwNnNSo");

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
let supabaseUser = null;
let selectedPhotoData = "";
const profileEmail = document.getElementById("profileEmail");
const profilePreview = document.getElementById("profilePreview");
const profileMini = document.getElementById("profileMini");
const profileMessage = document.getElementById("profileMessage");
const profileSave = document.getElementById("profileSave");
const voiceButton = document.getElementById("voiceButton");
const voiceReplies = document.getElementById("voiceReplies");
const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
let speechRecognition = null;
let isListening = false;

if (SpeechRecognitionAPI) {
  speechRecognition = new SpeechRecognitionAPI();
  speechRecognition.continuous = false;
  speechRecognition.interimResults = false;
  speechRecognition.lang = navigator.language || "en-US";
  speechRecognition.onstart = () => {
    isListening = true;
    voiceButton.classList.add("listening");
    voiceButton.textContent = "●";
    composerHint.textContent = "Listening… speak now.";
  };
  speechRecognition.onresult = event => {
    const transcript = Array.from(event.results || [])
      .map(result => result[0]?.transcript || "")
      .join(" ").trim();
    if (transcript) {
      input.value = transcript;
      input.focus();
      composerHint.textContent = "Voice captured. Check your words, then tap Send.";
    }
  };
  speechRecognition.onerror = event => {
    composerHint.textContent = event.error === "not-allowed"
      ? "Microphone permission was blocked. Allow it in Chrome site settings."
      : "Voice input could not start. Please try again or type your message.";
  };
  speechRecognition.onend = () => {
    isListening = false;
    voiceButton.classList.remove("listening");
    voiceButton.textContent = "🎙";
    if (currentUser && !busy && !input.value.trim()) {
      composerHint.textContent = "Tap the microphone and speak, or type a message.";
    }
  };
} else {
  voiceButton.disabled = true;
  voiceButton.title = "Voice input is not supported in this browser.";
  voiceButton.setAttribute("aria-label", "Voice input is not supported in this browser");
}

voiceButton.addEventListener("click", () => {
  if (!currentUser || busy || !speechRecognition) return;
  if (isListening) {
    speechRecognition.stop();
    return;
  }
  try {
    speechRecognition.start();
  } catch (error) {
    composerHint.textContent = "Voice input is already starting. Please wait a moment.";
  }
});

voiceReplies.addEventListener("change", () => {
  if (!voiceReplies.checked && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  composerHint.textContent = voiceReplies.checked
    ? "Voice replies are on. ASKSPACE will read new answers aloud."
    : "Voice replies are off.";
});

function speakReply(text) {
  if (!voiceReplies.checked || !("speechSynthesis" in window) || !text) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1;
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
}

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

function refreshProfileUI() {
  const name = profileName.value || supabaseUser?.user_metadata?.display_name || "ASKSPACE member";
  const photo = selectedPhotoData || currentProfilePhoto || "";
  paintProfileAvatar(profileMini, name, photo);
  paintProfileAvatar(profilePreview, name, photo);
  profileEmail.textContent = supabaseUser?.email || "";
  profileOpen.disabled = !supabaseUser;
}

function openProfile() {
  if (!supabaseUser) return;
  profileName.value = profileName.value || supabaseUser.user_metadata?.display_name || "";
  profileUsername.value = currentUsername || "";
  profileBio.value = currentProfileBio || "";
  publicProfileLink.href = "profile.html?uid=" + encodeURIComponent(supabaseUser.id);
  publicProfileLink.hidden = false;
  profilePhotoFile.value = "";
  profileMessage.textContent = "";
  refreshProfileUI();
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
  if (!supabaseUser) return;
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
    const { data: existing, error: lookupError } = await supabase
      .from("profiles").select("id").eq("username", username).maybeSingle();
    if (lookupError) throw lookupError;
    if (existing && existing.id !== supabaseUser.id) throw new Error("USERNAME_TAKEN");
    const { error: saveError } = await supabase.from("profiles").upsert({
      id: supabaseUser.id,
      email: supabaseUser.email,
      display_name: displayName,
      username,
      bio,
      photo_data: selectedPhotoData || ""
    }, { onConflict: "id" });
    if (saveError) throw saveError;
    const { data: authData, error: authError } = await supabase.auth.updateUser({
      data: { display_name: displayName }
    });
    if (authError) throw authError;
    supabaseUser = authData.user || supabaseUser;
    currentProfilePhoto = selectedPhotoData;
    currentUsername = username;
    currentProfileBio = bio;
    refreshProfileUI();
    profileMessage.style.color = "#21845d";
    profileMessage.textContent = "Your profile has been saved.";
    window.setTimeout(closeProfile, 900);
  } catch (error) {
    console.error("Profile update failed:", error);
    profileMessage.style.color = "#b83232";
    profileMessage.textContent = error.message === "USERNAME_TAKEN"
      ? "That username is already in use. Try another one."
      : (error.message || "Could not save your profile. Please try again.");
  } finally {
    profileSave.disabled = false;
    profileSave.textContent = "Save profile";
  }
});

function applyTheme(theme) {
  const dark = theme === "dark";
  document.body.classList.toggle("dark-theme", dark);
  themeToggle.innerHTML = dark ? '<span class="theme-switch-icon" aria-hidden="true">☀</span><span class="theme-switch-copy"><strong>Light mode</strong><small>Switch appearance</small></span>' : '<span class="theme-switch-icon" aria-hidden="true">☾</span><span class="theme-switch-copy"><strong>Dark mode</strong><small>Switch appearance</small></span>';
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
  return currentUser ? `askspace_ai_history_${currentUser.id}` : null;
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

async function syncChatToCloud() { /* Chat history is stored locally in this browser. */ }
async function loadCloudHistory() { /* Supabase chat-history sync can be added separately. */ }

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
  voiceButton.disabled = !enabled || busy || !speechRecognition;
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
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    const accessToken = sessionData.session?.access_token;
    if (!accessToken) throw new Error("Your ASKSPACE session has expired. Please log in again.");
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessToken, messages: conversation.slice(-12) })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "The assistant could not respond.");
    conversation.push({ role: "model", text: data.answer });
    addMessage("model", data.answer);
    speakReply(data.answer);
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

async function applySupabaseSession(session) {
  const user = session?.user || null;
  currentUser = user;
  supabaseUser = user;
  if (user) {
    connectionLabel.textContent = "Signed in · Ready";
    loadHistory();
    setEnabled(true);
    notice.hidden = true;
    await loadSupabaseProfile();
    if (new URLSearchParams(window.location.search).get("profile") === "edit") openProfile();
  } else {
    connectionLabel.textContent = "Sign-in required";
    conversations = [];
    activeConversationId = null;
    conversation = [];
    renderHistory();
    notice.hidden = false;
    setEnabled(false);
    refreshProfileUI();
  }
}
supabase.auth.onAuthStateChange((_event, session) => {
  queueMicrotask(() => applySupabaseSession(session));
});
supabase.auth.getSession().then(({ data, error }) => {
  if (error) console.error("ASKSPACE session check failed:", error);
  applySupabaseSession(data?.session || null);
});

async function loadSupabaseProfile() {
  const { data: sessionData, error } = await supabase.auth.getSession();
  if (error) console.error("Supabase profile session failed:", error);
  supabaseUser = sessionData?.session?.user || null;
  if (!supabaseUser) {
    refreshProfileUI();
    return;
  }
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("display_name, username, bio, photo_data")
    .eq("id", supabaseUser.id)
    .maybeSingle();
  if (profileError) {
    console.error("Supabase profile load failed:", profileError);
  } else if (profile) {
    profileName.value = profile.display_name || supabaseUser.user_metadata?.display_name || "";
    currentUsername = profile.username || "";
    currentProfileBio = profile.bio || "";
    currentProfilePhoto = profile.photo_data || "";
    selectedPhotoData = currentProfilePhoto;
  }
  refreshProfileUI();
}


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
