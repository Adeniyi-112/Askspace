import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const supabase=createClient("https://fqhmiffjtljntqxvkxuz.supabase.co","sb_publishable_kbSbQhoZljENFYMgPrpa6A_6JwNnNSo");
const $=id=>document.getElementById(id);const roomId=new URLSearchParams(location.search).get("id");let user=null,channel=null;
const SpeechRecognitionAPI=window.SpeechRecognition||window.webkitSpeechRecognition;
let roomRecognition=null,roomListening=false;
const roomVoiceButton=$("roomVoiceButton"),readRoomMessages=$("readRoomMessages");
if(SpeechRecognitionAPI){
 roomRecognition=new SpeechRecognitionAPI();
 roomRecognition.continuous=false;
 roomRecognition.interimResults=false;
 roomRecognition.lang=navigator.language||"en-US";
 roomRecognition.onstart=()=>{roomListening=true;roomVoiceButton.classList.add("listening");roomVoiceButton.textContent="●";$("roomStatus").textContent="Listening… speak your message.";};
 roomRecognition.onresult=event=>{const text=Array.from(event.results||[]).map(r=>r[0]?.transcript||"").join(" ").trim();if(text){$("messageInput").value=text;$("messageInput").focus();$("roomStatus").textContent="Voice captured. Check your message, then tap Send."; }};
 roomRecognition.onerror=event=>{$("roomStatus").textContent=event.error==="not-allowed"?"Microphone permission was blocked. Allow it in Chrome site settings.":"Voice input could not start. Please try again or type your message.";};
 roomRecognition.onend=()=>{roomListening=false;roomVoiceButton.classList.remove("listening");roomVoiceButton.textContent="🎙";};
}else{roomVoiceButton.disabled=true;roomVoiceButton.title="Voice input is not supported in this browser.";}
roomVoiceButton.addEventListener("click",()=>{if(!roomRecognition||!user)return;if(roomListening){roomRecognition.stop();return;}try{roomRecognition.start();}catch(error){$("roomStatus").textContent="Microphone is starting. Please try again in a moment.";}});
function readRoomMessage(m){
 if(!readRoomMessages.checked||!("speechSynthesis" in window)||m.sender_uid===user?.id)return;
 const utterance=new SpeechSynthesisUtterance((m.sender_name||"A community member")+" says: "+m.body);
 window.speechSynthesis.speak(utterance);
}
function addMessage(m){const list=$("messageList");if(list.querySelector(".feature-loading,.feature-empty"))list.replaceChildren();if(list.querySelector('[data-message-id="'+m.id+'"]'))return;const item=document.createElement("article");item.dataset.messageId=m.id;item.className="chat-message"+(m.sender_uid===user.id?" own":"");const meta=document.createElement("div");meta.className="chat-message-meta";const name=document.createElement("strong");name.textContent=m.sender_uid===user.id?"You":m.sender_name||"ASKSPACE member";if(m.sender_uid){name.dataset.onlineUser=m.sender_uid;const dot=document.createElement("span");dot.className="online-dot";dot.hidden=!(window.askspaceOnline?.userIds||[]).includes(m.sender_uid);name.append(dot);}const time=document.createElement("span");time.textContent=new Date(m.created_at).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});const body=document.createElement("p");body.textContent=m.body;meta.append(name,time);item.append(meta,body);list.append(item);list.scrollTop=list.scrollHeight;readRoomMessage(m);}
window.addEventListener("askspace-presence-change",()=>{document.querySelectorAll("[data-online-user]").forEach(el=>{const dot=el.querySelector(".online-dot");if(dot)dot.hidden=!(window.askspaceOnline?.userIds||[]).includes(el.dataset.onlineUser);});});
async function loadMessages(){const {data,error}=await supabase.from("room_messages").select("*").eq("room_id",roomId).order("created_at",{ascending:true}).limit(150);if(error)throw error;const list=$("messageList");list.replaceChildren();if(!data?.length){list.innerHTML='<p class="feature-empty">No messages yet. Start the conversation!</p>';return;}data.forEach(addMessage);}
async function init(){
 if(!roomId){location.replace("community.html");return;}const {data:{session}}=await supabase.auth.getSession();user=session?.user;if(!user){location.replace("index.html");return;}
 const nav=$("pageNav"),hi=document.createElement("span");hi.className="user-greeting";hi.textContent="Hi, "+(user.user_metadata?.display_name||user.email?.split("@")[0]||"member");const out=document.createElement("button");out.className="login-btn";out.textContent="Log out";out.onclick=async()=>{await supabase.auth.signOut();location.href="index.html";};nav.append(hi,out);
 const {data:membership,error:me}=await supabase.from("room_members").select("room_id").eq("room_id",roomId).eq("user_id",user.id).maybeSingle();if(me||!membership){location.replace("community.html");return;}
 const {data:room,error}=await supabase.from("community_rooms").select("*").eq("id",roomId).single();if(error){$("roomStatus").textContent="Could not find this room.";return;}
 $("roomName").textContent=room.name;$("roomEmoji").textContent=room.emoji||"🌍";$("roomDescription").textContent=room.description||"Community conversation";
 await loadMessages();
 channel=supabase.channel("room-chat-"+roomId).on("postgres_changes",{event:"INSERT",schema:"public",table:"room_messages",filter:"room_id=eq."+roomId},payload=>{addMessage(payload.new);}).subscribe();
 $("messageForm").onsubmit=async e=>{e.preventDefault();const input=$("messageInput"),body=input.value.trim();if(!body)return;const btn=$("sendMessageBtn");btn.disabled=true;try{const {error}=await supabase.from("room_messages").insert({room_id:roomId,sender_uid:user.id,sender_name:user.user_metadata?.display_name||user.email?.split("@")[0]||"ASKSPACE member",body});if(error)throw error;input.value="";}catch(err){$("roomStatus").textContent=err.message;}finally{btn.disabled=false;input.focus();}};
}
window.addEventListener("beforeunload",()=>{if(channel)supabase.removeChannel(channel);if(roomRecognition&&roomListening)roomRecognition.stop();if("speechSynthesis" in window)window.speechSynthesis.cancel();});init().catch(e=>$("roomStatus").textContent=e.message);