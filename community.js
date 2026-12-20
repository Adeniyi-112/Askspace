import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const supabase=createClient("https://fqhmiffjtljntqxvkxuz.supabase.co","sb_publishable_kbSbQhoZljENFYMgPrpa6A_6JwNnNSo");
const list=document.getElementById("communityRoomList"), message=document.getElementById("pageMessage");
let user=null;
function say(t){message.textContent=t;}
async function init(){
 const {data:{session}}=await supabase.auth.getSession(); user=session?.user;
 if(!user){location.replace("index.html");return;}
 const nav=document.getElementById("pageNav"); const hi=document.createElement("span"); hi.className="user-greeting"; hi.textContent="Hi, "+(user.user_metadata?.display_name||user.email?.split("@")[0]||"member");
 const out=document.createElement("button"); out.className="login-btn"; out.textContent="Log out"; out.onclick=async()=>{await supabase.auth.signOut();location.href="index.html";}; nav.append(hi,out);
 const [{data:rooms,error},{data:members,error:memberError}]=await Promise.all([supabase.from("community_rooms").select("*").order("name"),supabase.from("room_members").select("room_id").eq("user_id",user.id)]);
 if(error||memberError){list.innerHTML='<p class="feature-error">Could not load rooms. Please refresh.</p>';return;}
 list.replaceChildren();
 for(const room of rooms||[]){
  const card=document.createElement("article");card.className="community-room-card";
  const emoji=document.createElement("div");emoji.className="room-emoji";emoji.textContent=room.emoji||"🌍";
  const title=document.createElement("h3");title.textContent=room.name;
  const desc=document.createElement("p");desc.textContent=room.description||"Join the conversation.";
  const btn=document.createElement("button");btn.className="room-join-btn";btn.textContent="Enter room";
  btn.onclick=async()=>{btn.disabled=true;btn.textContent="Opening...";const joined=(members||[]).some(m=>m.room_id===room.id);
   if(!joined){const {error:e}=await supabase.from("room_members").insert({room_id:room.id,user_id:user.id});if(e&&!e.message.toLowerCase().includes("duplicate")){say(e.message);btn.disabled=false;btn.textContent="Enter room";return;}}
   location.href="room.html?id="+encodeURIComponent(room.id);
  };
  card.append(emoji,title,desc,btn);list.append(card);
 }
 if(!rooms?.length)list.innerHTML='<p class="feature-empty">No rooms available yet.</p>';
}
init().catch(e=>say(e.message));