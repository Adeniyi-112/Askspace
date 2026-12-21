import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const supabase=createClient("https://fqhmiffjtljntqxvkxuz.supabase.co","sb_publishable_kbSbQhoZljENFYMgPrpa6A_6JwNnNSo");
const $=id=>document.getElementById(id);
const roomId=new URLSearchParams(location.search).get("id");
const VOICE_BUCKET="room-voice-messages";
const VOICE_PREFIX="[[ASKSPACE_VOICE]]";
let user=null,channel=null,recorder=null,recordedChunks=[],recordedBlob=null,previewUrl=null,recordingStream=null;
const recordButton=$("recordVoiceButton"),sendVoiceButton=$("sendVoiceButton"),preview=$("voicePreview"),previewAudio=$("voicePreviewAudio");
function setStatus(message,isError=false){$("roomStatus").textContent=message;$("roomStatus").style.color=isError?"#c04444":"#64748b";}
function addMessage(m){
 const list=$("messageList");
 if(list.querySelector(".feature-loading,.feature-empty"))list.replaceChildren();
 if(list.querySelector('[data-message-id="'+m.id+'"]'))return;
 const item=document.createElement("article");item.dataset.messageId=m.id;item.className="chat-message"+(m.sender_uid===user.id?" own":"");
 const meta=document.createElement("div");meta.className="chat-message-meta";
 const name=document.createElement("strong");name.textContent=m.sender_uid===user.id?"You":m.sender_name||"ASKSPACE member";
 if(m.sender_uid){name.dataset.onlineUser=m.sender_uid;const dot=document.createElement("span");dot.className="online-dot";dot.hidden=!(window.askspaceOnline?.userIds||[]).includes(m.sender_uid);name.append(dot);}
 const time=document.createElement("span");time.textContent=new Date(m.created_at).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});meta.append(name,time);item.append(meta);
 if(typeof m.body==="string"&&m.body.startsWith(VOICE_PREFIX)){
  const audio=document.createElement("audio");audio.controls=true;audio.preload="metadata";audio.className="chat-voice-audio";audio.src=m.body.slice(VOICE_PREFIX.length);audio.setAttribute("aria-label","Voice message from "+(m.sender_name||"community member"));item.append(audio);
 }else{const body=document.createElement("p");body.textContent=m.body;item.append(body);}
 list.append(item);list.scrollTop=list.scrollHeight;
}
window.addEventListener("askspace-presence-change",()=>{document.querySelectorAll("[data-online-user]").forEach(el=>{const dot=el.querySelector(".online-dot");if(dot)dot.hidden=!(window.askspaceOnline?.userIds||[]).includes(el.dataset.onlineUser);});});
async function loadMessages(){
 const list=$("messageList");
 list.innerHTML='<p class="feature-loading">Loading messages...</p>';
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),15000);
 try{
  const {data,error}=await supabase.from("room_messages").select("*").eq("room_id",roomId).order("created_at",{ascending:true}).limit(150).abortSignal(controller.signal);
  if(error)throw error;
  list.replaceChildren();
  if(!data?.length){list.innerHTML='<p class="feature-empty">No messages yet. Start the conversation!</p>';return;}
  data.forEach(addMessage);
  setStatus("");
 }catch(error){
  list.replaceChildren();
  const note=document.createElement("p");note.className="feature-error";
  note.textContent=error.name==="AbortError"?"Messages are taking too long to load. Check your connection and try again.":"Could not load messages: "+(error.message||"Please try again.");
  const retry=document.createElement("button");retry.type="button";retry.className="room-join-btn";retry.textContent="Try again";
  retry.addEventListener("click",()=>loadMessages());
  list.append(note,retry);setStatus("Community messages could not be loaded.",true);
 }finally{clearTimeout(timeout);}
}
function clearPreview(){
 if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null;recordedBlob=null;recordedChunks=[];
 preview.hidden=true;previewAudio.removeAttribute("src");previewAudio.load();sendVoiceButton.hidden=true;sendVoiceButton.disabled=true;
}
function stopTracks(){if(recordingStream){recordingStream.getTracks().forEach(track=>track.stop());recordingStream=null;}}
async function startRecording(){
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){setStatus("Voice recording is not supported in this browser. Try the latest Chrome.",true);return;}
 try{
  clearPreview();recordingStream=await navigator.mediaDevices.getUserMedia({audio:true});
  const mimeOptions=["audio/webm;codecs=opus","audio/webm","audio/mp4"];
  const mimeType=mimeOptions.find(type=>MediaRecorder.isTypeSupported(type));
  recorder=mimeType?new MediaRecorder(recordingStream,{mimeType}):new MediaRecorder(recordingStream);
  recordedChunks=[];recorder.ondataavailable=e=>{if(e.data?.size)recordedChunks.push(e.data);};
  recorder.onerror=()=>setStatus("Recording failed. Please try again.",true);
  recorder.onstop=()=>{
   stopTracks();recordButton.classList.remove("listening");recordButton.textContent="🎙";recordButton.title="Record a voice message";
   recordedBlob=new Blob(recordedChunks,{type:recorder.mimeType||"audio/webm"});
   if(!recordedBlob.size){setStatus("No audio was recorded. Please try again.",true);return;}
   previewUrl=URL.createObjectURL(recordedBlob);previewAudio.src=previewUrl;preview.hidden=false;sendVoiceButton.hidden=false;sendVoiceButton.disabled=false;
   setStatus("Recording ready. Play it back or send your voice message.");
  };
  recorder.start();recordButton.classList.add("listening");recordButton.textContent="■";recordButton.title="Stop recording";setStatus("Recording… tap the stop button when you are finished.");
 }catch(error){stopTracks();setStatus(error.name==="NotAllowedError"?"Microphone permission was blocked. Allow microphone access for ASKSPACE in Chrome settings.":"Could not access the microphone. Please try again.",true);}
}
recordButton.addEventListener("click",()=>{if(recorder&&recorder.state==="recording"){recorder.stop();return;}startRecording();});
$("discardVoiceButton").addEventListener("click",()=>{clearPreview();setStatus("Voice recording discarded.");});
async function sendVoiceMessage(){
 if(!recordedBlob||!user)return;
 sendVoiceButton.disabled=true;recordButton.disabled=true;setStatus("Uploading your voice message…");
 try{
  const extension=recordedBlob.type.includes("mp4")?"m4a":"webm";
  const path=roomId+"/"+user.id+"/"+Date.now()+"-"+crypto.randomUUID()+"."+extension;
  const {error:uploadError}=await supabase.storage.from(VOICE_BUCKET).upload(path,recordedBlob,{contentType:recordedBlob.type||"audio/webm",upsert:false});
  if(uploadError)throw uploadError;
  const {data:publicData}=supabase.storage.from(VOICE_BUCKET).getPublicUrl(path);
  const voiceUrl=publicData?.publicUrl;if(!voiceUrl)throw new Error("Could not create a playback link.");
  const {error}=await supabase.from("room_messages").insert({room_id:roomId,sender_uid:user.id,sender_name:user.user_metadata?.display_name||user.email?.split("@")[0]||"ASKSPACE member",body:VOICE_PREFIX+voiceUrl});
  if(error)throw error;clearPreview();setStatus("Voice message sent.");
 }catch(error){setStatus(error.message||"Could not send the voice message. Check the voice storage setup.",true);sendVoiceButton.disabled=false;}
 finally{recordButton.disabled=false;}
}
sendVoiceButton.addEventListener("click",sendVoiceMessage);
async function init(){
 if(!roomId){location.replace("community.html");return;}
 const {data:{session}}=await supabase.auth.getSession();user=session?.user;if(!user){location.replace("index.html");return;}
 const nav=$("pageNav"),hi=document.createElement("span");hi.className="user-greeting";hi.textContent="Hi, "+(user.user_metadata?.display_name||user.email?.split("@")[0]||"member");
 const out=document.createElement("button");out.className="login-btn";out.textContent="Log out";out.onclick=async()=>{await supabase.auth.signOut();location.href="index.html";};nav.append(hi,out);
 const {data:membership,error:me}=await supabase.from("room_members").select("room_id").eq("room_id",roomId).eq("user_id",user.id).maybeSingle();if(me||!membership){location.replace("community.html");return;}
 const {data:room,error}=await supabase.from("community_rooms").select("*").eq("id",roomId).single();if(error){setStatus("Could not find this room.",true);return;}
 $("roomName").textContent=room.name;$("roomEmoji").textContent=room.emoji||"🌍";$("roomDescription").textContent=room.description||"Community conversation";
 await loadMessages();
 channel=supabase.channel("room-chat-"+roomId).on("postgres_changes",{event:"INSERT",schema:"public",table:"room_messages",filter:"room_id=eq."+roomId},payload=>addMessage(payload.new)).subscribe();
 $("messageForm").onsubmit=async e=>{e.preventDefault();const input=$("messageInput"),body=input.value.trim();if(!body)return;const btn=$("sendMessageBtn");btn.disabled=true;try{const {error}=await supabase.from("room_messages").insert({room_id:roomId,sender_uid:user.id,sender_name:user.user_metadata?.display_name||user.email?.split("@")[0]||"ASKSPACE member",body});if(error)throw error;input.value="";setStatus("");}catch(err){setStatus(err.message,true);}finally{btn.disabled=false;input.focus();}};
}
window.addEventListener("beforeunload",()=>{if(channel)supabase.removeChannel(channel);if(recorder&&recorder.state==="recording")recorder.stop();stopTracks();if(previewUrl)URL.revokeObjectURL(previewUrl);});
init().catch(e=>setStatus(e.message,true));
