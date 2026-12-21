import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const supabase=createClient("https://fqhmiffjtljntqxvkxuz.supabase.co","sb_publishable_kbSbQhoZljENFYMgPrpa6A_6JwNnNSo");
const $=id=>document.getElementById(id);
const status=$("dashboardStatus");
function setStatus(message,isError=false){status.textContent=message;status.style.color=isError?"#b83232":"";}
function displayName(user,profile){return profile?.display_name||user.user_metadata?.display_name||user.email?.split("@")[0]||"ASKSPACE member";}
function setCount(id,value){$(id).textContent=String(value??0);}
function localAIUsage(userId){
 try{const chats=JSON.parse(localStorage.getItem("askspace_ai_history_"+userId)||"[]");if(!Array.isArray(chats))return 0;return chats.reduce((sum,chat)=>sum+(Array.isArray(chat.messages)?chat.messages.filter(m=>m&&m.role==="user").length:0),0);}catch{return 0;}
}
async function countRows(table,column,userId){
 const {count,error}=await supabase.from(table).select("id",{count:"exact",head:true}).eq(column,userId);
 if(error)throw error;return count||0;
}
function refreshOnline(userId){
 const el=$("dashboardOnline");const online=Boolean(window.askspaceOnline?.userIds?.includes(userId));
 el.classList.toggle("is-online",online);el.textContent=online?"● Online now":"● Offline";
}
async function init(){
 const {data:{session},error:sessionError}=await supabase.auth.getSession();
 if(sessionError)throw sessionError;
 const user=session?.user;
 if(!user){location.replace("index.html");return;}
 const nav=$("dashboardNav");
 const greeting=document.createElement("span");greeting.className="user-greeting";greeting.textContent="Hi, "+(user.user_metadata?.display_name||user.email?.split("@")[0]||"member");
 const home=document.createElement("a");home.className="dashboard-edit-link";home.href="index.html";home.textContent="Home";
 const logout=document.createElement("button");logout.className="login-btn";logout.type="button";logout.textContent="Log out";logout.addEventListener("click",async()=>{logout.disabled=true;const {error}=await supabase.auth.signOut();if(error){setStatus("Could not log out. Please try again.",true);logout.disabled=false;}else location.replace("index.html");});
 nav.append(greeting,home,logout);
 const {data:profile,error:profileError}=await supabase.from("profiles").select("display_name,username,bio,photo_data").eq("id",user.id).maybeSingle();
 if(profileError)console.warn("Profile details unavailable:",profileError.message);
 const name=displayName(user,profile);
 $("dashboardName").textContent=name;$("dashboardEmail").textContent=user.email||"";
 $("dashboardUsername").textContent=profile?.username?"@"+profile.username:"";
 $("dashboardBio").textContent=profile?.bio||"Add a short introduction from your profile settings.";
 $("joinedDate").textContent=user.created_at?new Date(user.created_at).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"}):"—";
 const avatar=$("dashboardAvatar");
 if(profile?.photo_data){const img=document.createElement("img");img.src=profile.photo_data;img.alt="Your profile picture";img.onerror=()=>{avatar.textContent=name.charAt(0).toUpperCase();};avatar.replaceChildren(img);}else avatar.textContent=name.charAt(0).toUpperCase()||"?";
 refreshOnline(user.id);window.addEventListener("askspace-presence-change",()=>refreshOnline(user.id));
 $("aiUsage").textContent=String(localAIUsage(user.id));
 const tasks=[
  ["questionCount",()=>countRows("questions","user_id",user.id)],
  ["answerCount",()=>countRows("answers","user_id",user.id)],
  ["communityCount",async()=>{const {count,error}=await supabase.from("room_members").select("room_id",{count:"exact",head:true}).eq("user_id",user.id);if(error)throw error;return count||0;}],
  ["followerCount",async()=>{const {count,error}=await supabase.from("follows").select("id",{count:"exact",head:true}).eq("following_uid",user.id);if(error)throw error;return count||0;}],
  ["followingCount",async()=>{const {count,error}=await supabase.from("follows").select("id",{count:"exact",head:true}).eq("follower_uid",user.id);if(error)throw error;return count||0;}]
 ];
 const results=await Promise.allSettled(tasks.map(async([id,fn])=>({id,value:await fn()})));
 const failed=[];
 for(let i=0;i<results.length;i++){const result=results[i];if(result.status==="fulfilled")setCount(result.value.id,result.value.value);else{setCount(tasks[i][0],"—");failed.push(tasks[i][0]);console.warn("Dashboard stat unavailable:",tasks[i][0],result.reason);}}
 setStatus(failed.length?"Some activity totals could not be loaded. Your account is still available.":"Dashboard updated.");
}
init().catch(error=>{console.error("Dashboard error:",error);setStatus("Could not load your dashboard. Check your connection and refresh.",true);$("dashboardName").textContent="Unable to load account";});
