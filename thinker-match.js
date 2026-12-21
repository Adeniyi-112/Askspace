import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const supabase = createClient(
  "https://fqhmiffjtljntqxvkxuz.supabase.co",
  "sb_publishable_kbSbQhoZljENFYMgPrpa6A_6JwNnNSo"
);

const $ = id => document.getElementById(id);
const grid = $("thinkerGrid");
const summary = $("thinkerSummary");
const searchInput = $("thinkerSearch");
const topicFilter = $("topicFilter");
let currentUser = null;
let matches = [];

function setMessage(message, error = false) {
  summary.textContent = message;
  summary.classList.toggle("is-error", error);
}

function cleanTopic(value) {
  return String(value || "General").trim() || "General";
}

function escapeText(value) {
  return String(value || "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function makeAvatar(profile) {
  const avatar = document.createElement("div");
  avatar.className = "thinker-avatar";
  const name = profile.display_name || "ASKSPACE member";
  if (profile.photo_data) {
    const img = document.createElement("img");
    img.src = profile.photo_data;
    img.alt = "";
    img.loading = "lazy";
    img.onerror = () => { avatar.textContent = name.charAt(0).toUpperCase(); };
    avatar.append(img);
  } else {
    avatar.textContent = name.charAt(0).toUpperCase() || "?";
  }
  return avatar;
}

function renderMatches() {
  const term = searchInput.value.trim().toLowerCase();
  const selectedTopic = topicFilter.value;
  const visible = matches.filter(match => {
    const name = (match.profile.display_name || "").toLowerCase();
    const username = (match.profile.username || "").toLowerCase();
    const matchesSearch = !term || name.includes(term) || username.includes(term);
    const matchesTopic = !selectedTopic || match.sharedTopics.includes(selectedTopic);
    return matchesSearch && matchesTopic;
  });

  grid.replaceChildren();
  if (!visible.length) {
    const empty = document.createElement("div");
    empty.className = "thinker-empty";
    empty.innerHTML = "<strong>No matches found yet.</strong><p>Try another search or topic. As more members post questions, more matches can appear.</p>";
    grid.append(empty);
    return;
  }

  visible.forEach(match => {
    const card = document.createElement("article");
    card.className = "thinker-card";
    card.append(makeAvatar(match.profile));

    const identity = document.createElement("div");
    identity.className = "thinker-identity";
    const name = document.createElement("h2");
    name.textContent = match.profile.display_name || "ASKSPACE member";
    const username = document.createElement("p");
    username.className = "thinker-username";
    username.textContent = match.profile.username ? "@" + match.profile.username : "ASKSPACE member";
    identity.append(name, username);

    const bio = document.createElement("p");
    bio.className = "thinker-bio";
    bio.textContent = match.profile.bio || "A member of the ASKSPACE community.";

    const topicList = document.createElement("div");
    topicList.className = "thinker-topics";
    match.sharedTopics.forEach(topic => {
      const tag = document.createElement("span");
      tag.textContent = topic;
      topicList.append(tag);
    });

    const footer = document.createElement("div");
    footer.className = "thinker-card-footer";
    const count = document.createElement("span");
    count.textContent = match.sharedTopics.length + (match.sharedTopics.length === 1 ? " shared topic" : " shared topics");
    const view = document.createElement("a");
    view.className = "thinker-view";
    view.href = "profile.html?uid=" + encodeURIComponent(match.profile.id);
    view.textContent = "View profile →";
    footer.append(count, view);
    card.append(identity, bio, topicList, footer);
    grid.append(card);
  });
}

async function loadMatches() {
  const refresh = $("refreshMatches");
  refresh.disabled = true;
  refresh.textContent = "Refreshing…";
  grid.innerHTML = '<div class="thinker-loading"><span class="thinker-loader"></span><p>Finding your people…</p></div>';
  setMessage("Comparing your discussion topics with other members…");

  try {
    const [profilesResult, questionsResult] = await Promise.all([
      supabase.from("profiles").select("id, display_name, username, bio, photo_data").limit(500),
      supabase.from("questions").select("user_id, topic").not("user_id", "is", null).limit(2000)
    ]);
    if (profilesResult.error) throw profilesResult.error;
    if (questionsResult.error) throw questionsResult.error;

    const profiles = profilesResult.data || [];
    const questions = questionsResult.data || [];
    const topicsByUser = new Map();

    questions.forEach(question => {
      if (!question.user_id) return;
      if (!topicsByUser.has(question.user_id)) topicsByUser.set(question.user_id, new Set());
      topicsByUser.get(question.user_id).add(cleanTopic(question.topic));
    });

    const myTopics = topicsByUser.get(currentUser.id) || new Set();
    const availableTopics = [...myTopics].sort((a, b) => a.localeCompare(b));
    const previousTopic = topicFilter.value;
    topicFilter.replaceChildren();
    const allOption = document.createElement("option");
    allOption.value = "";
    allOption.textContent = "All topics";
    topicFilter.append(allOption);
    availableTopics.forEach(topic => {
      const option = document.createElement("option");
      option.value = topic;
      option.textContent = topic;
      topicFilter.append(option);
    });
    if (availableTopics.includes(previousTopic)) topicFilter.value = previousTopic;

    matches = profiles
      .filter(profile => profile.id && profile.id !== currentUser.id)
      .map(profile => {
        const theirTopics = topicsByUser.get(profile.id) || new Set();
        const sharedTopics = [...myTopics].filter(topic => theirTopics.has(topic)).sort();
        return { profile, sharedTopics };
      })
      .filter(match => match.sharedTopics.length > 0)
      .sort((a, b) => b.sharedTopics.length - a.sharedTopics.length ||
        (a.profile.display_name || "").localeCompare(b.profile.display_name || ""));

    if (!myTopics.size) {
      setMessage("Post a question first to unlock topic-based matches.");
      grid.innerHTML = '<div class="thinker-empty"><strong>Your matches start with your questions.</strong><p>Ask the community about topics you enjoy. Thinker Match will then find members who have posted about those same topics.</p><a href="index.html#questions">Ask your first question →</a></div>';
      return;
    }

    setMessage(matches.length
      ? "Found " + matches.length + " member" + (matches.length === 1 ? "" : "s") + " who share your discussion interests."
      : "No shared-topic matches yet. Keep exploring and check again as the community grows.");
    renderMatches();
  } catch (error) {
    console.error("Thinker Match could not load:", error);
    setMessage("Could not load matches. Please check your connection and try again.", true);
    grid.innerHTML = '<div class="thinker-empty"><strong>We couldn’t load Thinker Match.</strong><p>Please refresh the page or try again.</p></div>';
  } finally {
    refresh.disabled = false;
    refresh.textContent = "Refresh matches";
  }
}

async function init() {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  currentUser = session?.user || null;
  if (!currentUser) {
    location.replace("index.html");
    return;
  }

  const nav = $("thinkerNav");
  const greeting = document.createElement("span");
  greeting.className = "user-greeting";
  greeting.textContent = "Hi, " + (currentUser.user_metadata?.display_name || currentUser.email?.split("@")[0] || "member");
  const home = document.createElement("a");
  home.className = "thinker-home-link";
  home.href = "dashboard.html";
  home.textContent = "Dashboard";
  const logout = document.createElement("button");
  logout.className = "login-btn";
  logout.type = "button";
  logout.textContent = "Log out";
  logout.addEventListener("click", async () => {
    logout.disabled = true;
    const { error: logoutError } = await supabase.auth.signOut();
    if (logoutError) {
      setMessage("Could not log out. Please try again.", true);
      logout.disabled = false;
    } else location.replace("index.html");
  });
  nav.append(greeting, home, logout);

  $("refreshMatches").addEventListener("click", loadMatches);
  searchInput.addEventListener("input", renderMatches);
  topicFilter.addEventListener("change", renderMatches);
  await loadMatches();
}

init().catch(error => {
  console.error("Thinker Match startup failed:", error);
  setMessage("Could not open Thinker Match. Please refresh and try again.", true);
  grid.innerHTML = '<div class="thinker-empty"><strong>Thinker Match is unavailable.</strong><p>Please sign in again or refresh the page.</p></div>';
});
