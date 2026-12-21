import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://fqhmiffjtljntqxvkxuz.supabase.co";
const SUPABASE_KEY = "sb_publishable_kbSbQhoZljENFYMgPrpa6A_6JwNnNSo";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const followButton = document.getElementById("followButton");
const followerCountEl = document.getElementById("followerCount");
const followingCountEl = document.getElementById("followingCount");
const avatar = document.getElementById("publicAvatar");
const nameEl = document.getElementById("publicName");
const usernameEl = document.getElementById("publicUsername");
const bioEl = document.getElementById("publicBio");
const statusEl = document.getElementById("profileStatus");

const viewedUid = new URLSearchParams(window.location.search).get("uid") || "";
const onlineStatusEl = document.getElementById("profileOnlineStatus");

function refreshViewedMemberStatus() {
  if (!onlineStatusEl) return;
  const online = Boolean(window.askspaceOnline?.userIds?.includes(viewedUid));
  onlineStatusEl.hidden = !online;
}
window.addEventListener("askspace-presence-change", refreshViewedMemberStatus);
refreshViewedMemberStatus();
let currentUser = null;
let isFollowing = false;

function showAvatar(profile) {
  const displayName = profile.display_name || "ASKSPACE member";
  avatar.replaceChildren();
  if (profile.photo_data) {
    const image = document.createElement("img");
    image.src = profile.photo_data;
    image.alt = "Profile picture";
    image.onerror = () => {
      avatar.replaceChildren();
      avatar.textContent = displayName.charAt(0).toUpperCase() || "?";
    };
    avatar.append(image);
  } else {
    avatar.textContent = displayName.charAt(0).toUpperCase() || "?";
  }
}

async function refreshFollowStats() {
  const [followers, following] = await Promise.all([
    supabase.from("follows").select("id", { count: "exact", head: true }).eq("following_uid", viewedUid),
    supabase.from("follows").select("id", { count: "exact", head: true }).eq("follower_uid", viewedUid)
  ]);
  if (followers.error) throw followers.error;
  if (following.error) throw following.error;
  followerCountEl.textContent = String(followers.count ?? 0);
  followingCountEl.textContent = String(following.count ?? 0);
}

async function updateFollowButton() {
  if (!currentUser || currentUser.id === viewedUid) {
    followButton.hidden = true;
    return;
  }
  followButton.hidden = false;
  followButton.disabled = true;
  const { data, error } = await supabase
    .from("follows")
    .select("id")
    .eq("follower_uid", currentUser.id)
    .eq("following_uid", viewedUid)
    .maybeSingle();

  if (error) {
    statusEl.textContent = "Could not check follow status. Please refresh.";
    followButton.disabled = false;
    return;
  }
  isFollowing = Boolean(data);
  followButton.textContent = isFollowing ? "Following" : "Follow";
  followButton.classList.toggle("following", isFollowing);
  followButton.disabled = false;
}

async function loadPublicProfile() {
  if (!viewedUid || viewedUid.length > 64) {
    nameEl.textContent = "Profile not found";
    statusEl.textContent = "This profile link is missing or invalid.";
    followButton.hidden = true;
    return;
  }

  try {
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("id, display_name, username, bio, photo_data")
      .eq("id", viewedUid)
      .maybeSingle();

    if (error) throw error;
    if (!profile) {
      nameEl.textContent = "Profile not found";
      statusEl.textContent = "This member has not created a public profile yet.";
      followButton.hidden = true;
      return;
    }

    let displayName = profile.display_name || "";

    // Older accounts may have an empty profile name. Recover the name
    // saved with their questions/answers before using the generic fallback.
    if (!displayName) {
      const { data: questionAuthor } = await supabase
        .from("questions")
        .select("author")
        .eq("user_id", viewedUid)
        .not("author", "is", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      displayName = questionAuthor?.author || "";
    }

    if (!displayName) {
      const { data: answerAuthor } = await supabase
        .from("answers")
        .select("author")
        .eq("user_id", viewedUid)
        .not("author", "is", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      displayName = answerAuthor?.author || "";
    }

    if (!displayName) displayName = "ASKSPACE member";
    nameEl.textContent = displayName;
    refreshViewedMemberStatus();
    usernameEl.textContent = profile.username ? "@" + profile.username : "";
    bioEl.textContent = profile.bio || "";
    showAvatar(profile);
    statusEl.textContent = "ASKSPACE member";
    document.title = displayName + " | ASKSPACE";

    await refreshFollowStats();
    await updateFollowButton();
  } catch (error) {
    console.error("Could not load public profile:", error);
    nameEl.textContent = "Unable to load profile";
    statusEl.textContent = "Could not load profile: " + (error.message || "Please try again.");
  }
}

followButton.addEventListener("click", async () => {
  if (!currentUser || !viewedUid || currentUser.id === viewedUid) return;

  followButton.disabled = true;
  statusEl.textContent = "";
  try {
    if (isFollowing) {
      const { error } = await supabase
        .from("follows")
        .delete()
        .eq("follower_uid", currentUser.id)
        .eq("following_uid", viewedUid);
      if (error) throw error;
      isFollowing = false;
    } else {
      const { error } = await supabase.from("follows").insert({
        follower_uid: currentUser.id,
        following_uid: viewedUid
      });
      if (error) throw error;

      const { data: actorProfile } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", currentUser.id)
        .maybeSingle();
      const actorName = actorProfile?.display_name || "An ASKSPACE member";

      const { error: notificationError } = await supabase.from("notifications").insert({
        recipient_uid: viewedUid,
        actor_uid: currentUser.id,
        actor_name: actorName,
        type: "follow",
        message: actorName + " started following you.",
        target_id: viewedUid,
        is_read: false
      });
      if (notificationError) console.warn("Follow saved, but notification could not be sent:", notificationError);
      isFollowing = true;
    }

    followButton.textContent = isFollowing ? "Following" : "Follow";
    followButton.classList.toggle("following", isFollowing);
    await refreshFollowStats();
  } catch (error) {
    console.error("Follow action failed:", error);
    statusEl.textContent = "Could not update follow: " + (error.message || "Please try again.");
  } finally {
    followButton.disabled = false;
  }
});

async function startProfile() {
  const { data } = await supabase.auth.getSession();
  currentUser = data.session?.user || null;
  await loadPublicProfile();

  supabase.auth.onAuthStateChange(async (_event, session) => {
    currentUser = session?.user || null;
    await updateFollowButton();
  });
}

startProfile();
