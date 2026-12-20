import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const supabase=createClient("https://fqhmiffjtljntqxvkxuz.supabase.co","sb_publishable_kbSbQhoZljENFYMgPrpa6A_6JwNnNSo");
const $=id=>document.getElementById(id);let user=null;
function date(v){return new Date(v).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});}
async function init(){
 const {data:{session}}=await supabase.auth.getSession();user=session?.user;if(!user){location.replace("index.html");return;}
 const nav=$("pageNav"),hi=document.createElement("span");hi.className="user-greeting";hi.textContent="Hi, "+(user.user_metadata?.display_name||user.email?.split("@")[0]||"member");const out=document.createElement("button");out.className="login-btn";out.textContent="Log out";out.onclick=async()=>{await supabase.auth.signOut();location.href="index.html";};nav.append(hi,out);
 await loadPolls();
}
async function loadPolls(){
 const list=$("pollList");const {data:polls,error}=await supabase.from("polls").select("*").order("created_at",{ascending:false});if(error){list.innerHTML='<p class="feature-error">Could not load polls: '+error.message+'</p>';return;}list.replaceChildren();
 if(!polls?.length){list.innerHTML='<p class="feature-empty">No polls yet. Be the first to create one!</p>';return;}
 for(const poll of polls){
  const [{data:options,error:oe},{data:votes,error:ve}]=await Promise.all([supabase.from("poll_options").select("*").eq("poll_id",poll.id),supabase.from("poll_votes").select("*").eq("poll_id",poll.id)]);
  if(oe||ve)continue;const myVote=(votes||[]).find(v=>v.user_id===user.id);const card=document.createElement("article");card.className="poll-card";const h=document.createElement("h3");h.textContent=poll.question;const meta=document.createElement("p");meta.className="poll-meta";meta.textContent="ASKSPACE member · "+date(poll.created_at);card.append(h,meta);
  for(const option of options||[]){const count=(votes||[]).filter(v=>v.option_id===option.id).length;const pct=votes?.length?Math.round(count/votes.length*100):0;const line=document.createElement("div");line.className="poll-option";const b=document.createElement("button");b.type="button";b.className="poll-option-btn";b.textContent=option.option_text;b.disabled=!!myVote;b.onclick=async()=>{b.disabled=true;const {error:e}=await supabase.from("poll_votes").insert({poll_id:poll.id,option_id:option.id,user_id:user.id});if(e)alert(e.message);await loadPolls();};line.append(b);
   if(myVote){const barWrap=document.createElement("div");barWrap.className="poll-result";const bar=document.createElement("span");bar.className="poll-result-bar";bar.style.width=pct+"%";barWrap.append(bar);const label=document.createElement("span");label.className="poll-result-label";label.textContent=pct+"% · "+count+" votes";line.append(barWrap,label);}
   card.append(line);
  }
  const foot=document.createElement("p");foot.className="poll-footer";foot.textContent=(votes?.length||0)+" votes"+(myVote?" · You voted":" · Choose an option");card.append(foot);list.append(card);
 }
}
$("createPollBtn").onclick=()=>{$("pollCreatePanel").hidden=false;$("pollCreatePanel").scrollIntoView({behavior:"smooth",block:"center"});};
$("cancelPollBtn").onclick=()=>{$("pollCreatePanel").hidden=true;$("pollForm").reset();};
$("pollForm").onsubmit=async e=>{e.preventDefault();const question=$("pollQuestion").value.trim(),opts=[$("pollOptionOne").value,$("pollOptionTwo").value,$("pollOptionThree").value].map(x=>x.trim()).filter(Boolean),msg=$("pollMessage"),btn=$("publishPollBtn");
 if(question.length<5||opts.length<2){msg.textContent="Enter a question and at least two options.";return;}if(new Set(opts.map(x=>x.toLowerCase())).size!==opts.length){msg.textContent="Use different options.";return;}
 btn.disabled=true;btn.textContent="Publishing...";msg.textContent="";
 try{const {data:p,error}=await supabase.from("polls").insert({question,created_by:user.id}).select().single();if(error)throw error;const {error:oe}=await supabase.from("poll_options").insert(opts.map(option_text=>({poll_id:p.id,option_text})));if(oe)throw oe;$("pollForm").reset();$("pollCreatePanel").hidden=true;await loadPolls();}catch(err){msg.textContent=err.message;}finally{btn.disabled=false;btn.textContent="Publish poll";}
};
init().catch(e=>console.error(e));