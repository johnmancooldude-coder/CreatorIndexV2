const cfg=window.CREATORINDEX_CONFIG||{};const configured=cfg.supabaseUrl&&!cfg.supabaseUrl.includes("YOUR_")&&cfg.supabaseAnonKey&&!cfg.supabaseAnonKey.includes("YOUR_");const $=id=>document.getElementById(id);let db=null,user=null,creators=[];
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function status(id,msg,bad=false){$(id).textContent=msg;$(id).style.color=bad?"#ff9aaa":"#8e9db4"}
function clearForm(){ $("creatorForm").reset();$("creatorId").value="";$("saveBtn").textContent="Save creator";}
function formData(){return {name:$("name").value.trim(),channel_name:$("channel_name").value.trim()||null,handle:$("handle").value.trim()||null,country:$("country").value.trim()||null,subscribers:Number($("subscribers").value),views:Number($("views").value||0),videos:Number($("videos").value||0),daily_subscriber_gain:Number($("daily_subscriber_gain").value||0),daily_view_gain:Number($("daily_view_gain").value||0),avatar_url:$("avatar_url").value.trim()||null,channel_url:$("channel_url").value.trim()||null,created_date:$("created_date").value||null,description:$("description").value.trim()||null};}
function renderList(){populateContentCreatorSelects();$("adminCreatorList").innerHTML=creators.length?creators.map(c=>'<div class="creator-admin-row"><span><b>'+esc(c.name)+'</b><br><small>'+Number(c.subscribers).toLocaleString()+' subscribers</small></span><span style="display:flex;gap:7px"><button class="secondary" data-edit="'+c.id+'">Edit</button><button class="danger" data-delete="'+c.id+'">Delete</button></span></div>').join(""):"No creators have been added yet.";document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editCreator(b.dataset.edit));document.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteCreator(b.dataset.delete));}
async function loadCreators(){
 const list=$("adminCreatorList");
 ["videoCreator","collabA","collabB","postCreator","milestoneCreator"].forEach(id=>{const el=$(id);if(el)el.innerHTML='<option value="">Loading creators…</option>';});
 const {data,error}=await db.from("creators").select("id,name,subscribers,views,videos,daily_subscriber_gain,daily_view_gain,channel_name,handle,country,avatar_url,channel_url,created_date,description").order("subscribers",{ascending:false});
 if(error){
  creators=[];
  ["videoCreator","collabA","collabB","postCreator","milestoneCreator"].forEach(id=>{const el=$(id);if(el)el.innerHTML='<option value="">Could not load creators</option>';});
  if(list)list.textContent="Could not load creators: "+error.message;
  status("saveStatus","Creator loading failed: "+error.message,true);
  return;
 }
 creators=data||[];
 renderList();
 if(!creators.length){
  ["videoCreator","collabA","collabB","postCreator","milestoneCreator"].forEach(id=>{const el=$(id);if(el)el.innerHTML='<option value="">Add a creator above first</option>';});
 }
}
function editCreator(id){const c=creators.find(x=>x.id===id);if(!c)return;Object.keys(c).forEach(k=>{const el=$(k);if(el)el.value=c[k]??""});$("creatorId").value=c.id;$("saveBtn").textContent="Update creator";window.scrollTo({top:0,behavior:"smooth"});}
async function deleteCreator(id){const c=creators.find(x=>x.id===id);if(!c||!confirm('Delete '+c.name+' from CreatorIndex?'))return;const {error}=await db.from("creators").delete().eq("id",id);if(error){status("saveStatus",error.message,true);return}status("saveStatus","Creator deleted.");await loadCreators();}
async function checkAdmin(){const {data,error}=await db.from("admin_users").select("user_id").eq("user_id",user.id).maybeSingle();if(error||!data){await db.auth.signOut();user=null;status("loginStatus","This account is not on the CreatorIndex administrator allowlist.",true);return false}return true;}
async function showSession(){const {data}=await db.auth.getSession();user=data.session?.user||null;if(!user){$("loginPanel").classList.remove("hidden");$("adminPanel").classList.add("hidden");return}if(!await checkAdmin())return;$("loginPanel").classList.add("hidden");$("adminPanel").classList.remove("hidden");$("signedInAs").textContent="Signed in as "+user.email;await loadCreators();}

function populateContentCreatorSelects(){
 ["videoCreator","collabA","collabB","postCreator","milestoneCreator"].forEach(id=>{
  const el=$(id);if(!el)return;
  const old=el.value;
  el.replaceChildren();
  const placeholder=document.createElement("option");
  placeholder.value="";
  placeholder.textContent=creators.length?"Choose creator":"No creators found — add one above";
  el.appendChild(placeholder);
  creators.forEach(c=>{
   const option=document.createElement("option");
   option.value=c.id;
   option.textContent=c.name||c.channel_name||"Unnamed creator";
   el.appendChild(option);
  });
  if(creators.some(c=>c.id===old))el.value=old;
 });
}
function wireContentStudio(){
 const val=id=>$(id)?.value||"";
 $("addVideoBtn").onclick=async()=>{const payload={creator_id:val("videoCreator"),title:val("videoTitle").trim(),video_url:val("videoUrl")||null,thumbnail_url:val("videoThumb")||null,published_at:val("videoDate")?new Date(val("videoDate")).toISOString():new Date().toISOString(),views:Number(val("videoViews")||0),likes:Number(val("videoLikes")||0),comments:Number(val("videoComments")||0),description:val("videoDescription")||null};if(!payload.creator_id||!payload.title){status("videoStatus","Choose a creator and enter a title.",true);return}const {error}=await db.from("creator_videos").insert(payload);status("videoStatus",error?error.message:"Video added.",!!error);if(!error){["videoTitle","videoUrl","videoThumb","videoViews","videoLikes","videoComments","videoDescription"].forEach(id=>$(id).value="");await loadCreators();}};
 $("addCollabBtn").onclick=async()=>{const payload={creator_one:val("collabA"),creator_two:val("collabB"),title:val("collabTitle")||null,happened_at:val("collabDate")||new Date().toISOString().slice(0,10),description:val("collabDescription")||null};if(!payload.creator_one||!payload.creator_two||payload.creator_one===payload.creator_two){status("collabStatus","Choose two different creators.",true);return}const {error}=await db.from("creator_collaborations").insert(payload);status("collabStatus",error?error.message:"Collaboration added.",!!error);};
 $("addPostBtn").onclick=async()=>{const payload={creator_id:val("postCreator"),content:val("postContent").trim(),posted_at:val("postDate")?new Date(val("postDate")).toISOString():new Date().toISOString(),likes:Number(val("postLikes")||0),comments:Number(val("postComments")||0)};if(!payload.creator_id||!payload.content){status("postStatus","Choose a creator and enter post content.",true);return}const {error}=await db.from("creator_posts").insert(payload);status("postStatus",error?error.message:"Community post published.",!!error);if(!error)$( "postContent").value="";};
 $("addMilestoneBtn").onclick=async()=>{const payload={creator_id:val("milestoneCreator"),title:val("milestoneTitle").trim(),achieved_at:val("milestoneDate")||new Date().toISOString().slice(0,10),description:val("milestoneDescription")||null};if(!payload.creator_id||!payload.title){status("milestoneStatus","Choose a creator and enter a milestone title.",true);return}const {error}=await db.from("creator_milestones").insert(payload);status("milestoneStatus",error?error.message:"Milestone added.",!!error);};
}

async function init(){if(!configured){status("loginStatus","Configure config.js and run supabase_schema.sql before signing in.",true);$("loginForm").onsubmit=e=>e.preventDefault();return}db=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);wireContentStudio();$("loginForm").onsubmit=async e=>{e.preventDefault();status("loginStatus","Signing in…");const {error}=await db.auth.signInWithPassword({email:$("email").value,password:$("password").value});if(error){status("loginStatus",error.message,true);return}await showSession();};$("logoutBtn").onclick=async()=>{await db.auth.signOut();await showSession()};$("creatorForm").onsubmit=async e=>{e.preventDefault();const payload=formData(),id=$("creatorId").value;status("saveStatus","Saving…");const result=id?await db.from("creators").update(payload).eq("id",id):await db.from("creators").insert(payload);if(result.error){status("saveStatus",result.error.message,true);return}status("saveStatus",id?"Creator updated.":"Creator added.");clearForm();await loadCreators();};$("resetBtn").onclick=clearForm;await showSession();db.auth.onAuthStateChange(()=>setTimeout(showSession,0));}
init();