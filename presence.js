import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const supabase = createClient(
  "https://fqhmiffjtljntqxvkxuz.supabase.co",
  "sb_publishable_kbSbQhoZljENFYMgPrpa6A_6JwNnNSo"
);

let presenceChannel = null;
let activeUserId = null;
let trackedUserId = null;

function publishPresence() {
  const state = presenceChannel?.presenceState?.() || {};
  const userIds = Object.keys(state).filter(id => Array.isArray(state[id]) && state[id].length > 0);
  const detail = { count: userIds.length, userIds };
  window.askspaceOnline = detail;
  window.dispatchEvent(new CustomEvent("askspace-presence-change", { detail }));
}

async function stopPresence() {
  const oldChannel = presenceChannel;
  presenceChannel = null;
  activeUserId = null;
  trackedUserId = null;
  if (oldChannel) await supabase.removeChannel(oldChannel);
  window.askspaceOnline = { count: 0, userIds: [] };
  window.dispatchEvent(new CustomEvent("askspace-presence-change", { detail: window.askspaceOnline }));
}

async function startPresence(user) {
  if (!user) {
    if (presenceChannel) await stopPresence();
    return;
  }
  if (presenceChannel && activeUserId === user.id) return;
  if (presenceChannel) await stopPresence();

  activeUserId = user.id;
  presenceChannel = supabase.channel("askspace-live-users", {
    config: { presence: { key: user.id } }
  });

  presenceChannel
    .on("presence", { event: "sync" }, publishPresence)
    .on("presence", { event: "join" }, publishPresence)
    .on("presence", { event: "leave" }, publishPresence)
    .subscribe(async status => {
      if (status === "SUBSCRIBED" && trackedUserId !== user.id) {
        trackedUserId = user.id;
        const name = user.user_metadata?.display_name || user.email?.split("@")[0] || "ASKSPACE member";
        const { error } = await presenceChannel.track({
          user_id: user.id,
          display_name: name,
          online_at: new Date().toISOString()
        });
        if (error) console.warn("ASKSPACE presence could not be tracked:", error.message);
      }
    });
}

supabase.auth.onAuthStateChange((_event, session) => {
  startPresence(session?.user || null).catch(error => console.warn("ASKSPACE presence error:", error));
});

supabase.auth.getSession().then(({ data, error }) => {
  if (error) console.warn("ASKSPACE presence session check failed:", error.message);
  startPresence(data?.session?.user || null).catch(error => console.warn("ASKSPACE presence error:", error));
});

window.addEventListener("pagehide", () => {
  if (presenceChannel) supabase.removeChannel(presenceChannel);
});
