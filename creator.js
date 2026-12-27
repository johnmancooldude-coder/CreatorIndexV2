const cfg=window.CREATORINDEX_CONFIG||{};
const configured=cfg.supabaseUrl&&!cfg.supabaseUrl.includes("YOUR_")&&cfg.supabaseAnonKey&&!cfg.supabaseAnonKey.includes("YOUR_");
const root=document.getElementById("profileContent");
const fmt=n=>Number(n||0).toLocaleString("en-US");
const compact=n=>{n=Number(n||0);if(n>=1e9)return(n/1e9).toFixed(2).replace(/0+$/,"").replace(/\.$/,"")+"B";if(n>=1e6)return(n/1e6).toFixed(2).replace(/0+$/,"").replace(/\.$/,"")+"M";if(n>=1e3)return(n/1e3).toFixed(1).replace(/\.0$/,"")+"K";return fmt(n)};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function studioNumber(n){return String(Math.floor(Number(n)||0)).split("").map(ch=>ch>="0"&&ch<="9"?'<span class="studio-digit"><span class="studio-digit-track" style="transform:translateY(-'+ch+'em)">'+Array.from({length:10},(_,i)=>'<span>'+i+'</span>').join("")+'</span></span>':'<span>'+ch+'</span>').join("");}
const date=s=>s?new Date(s+"T00:00:00").toLocaleDateString("en-US",{month:"short",year:"numeric"}):"—";
function chart(points,key,label,invert=false){if(points.length<2)return '<div class="chart-empty">Historical data will appear here as creator statistics are updated on different days.</div>';
 const vals=points.map(p=>Number(p[key]||0)),min=Math.min(...vals),max=Math.max(...vals),range=max-min||1;
 const coords=vals.map((v,i)=>({x:8+i*(284/(vals.length-1)),y:invert?26+((v-min)/range)*150:176-((v-min)/range)*150}));
 const poly=coords.map(p=>p.x+","+p.y).join(" ");
 const area="8,176 "+poly+" 292,176";
 const dots=coords.map((p,i)=>'<circle class="chart-dot" cx="'+p.x+'" cy="'+p.y+'" r="3.5"><title>'+date(points[i].recorded_on)+': '+fmt(vals[i])+'</title></circle>').join("");
 return '<svg class="history-chart" viewBox="0 0 300 190" role="img" aria-label="'+label+' history chart"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#829aff"/><stop offset="100%" stop-color="#829aff" stop-opacity="0"/></linearGradient></defs><path class="chart-grid" d="M8 26H292 M8 101H292 M8 176H292"/><polygon class="chart-area" points="'+area+'"/><polyline class="chart-line" points="'+poly+'"/>'+dots+'</svg><div class="chart-labels"><span>'+date(points[0].recorded_on)+'</span><span>'+date(points[points.length-1].recorded_on)+'</span></div>';
}
let liveCreatorData=null,lastLiveSubs=null,lastLiveViews=null;
function updateLiveMetrics(){if(!liveCreatorData)return;const c=liveCreatorData;const elapsed=Math.max(0,(Date.now()-new Date(c.growth_updated_at||Date.now()).getTime())/1000);const subs=Number(c.subscribers||0)+Math.floor(Number(c.daily_subscriber_gain||0)*elapsed/86400+Number(c.subscriber_growth_remainder||0));const views=Number(c.views||0)+Math.floor(Number(c.daily_view_gain||0)*elapsed/86400+Number(c.view_growth_remainder||0));const subEl=document.getElementById("liveProfileSubs"),viewEl=document.getElementById("liveProfileViews");if(subEl&&lastLiveSubs!==null&&subs!==lastLiveSubs)animateProfileCounter(subEl,subs>lastLiveSubs?"count-up":"count-down");if(viewEl&&lastLiveViews!==null&&views!==lastLiveViews)animateProfileCounter(viewEl,views>lastLiveViews?"count-up":"count-down");if(subEl)subEl.innerHTML=studioNumber(subs);if(viewEl)viewEl.innerHTML=studioNumber(views);lastLiveSubs=subs;lastLiveViews=views;}
function animateProfileCounter(el,cls){el.classList.remove("count-up","count-down");void el.offsetWidth;el.classList.add(cls);}
async function init(){if(!root){console.error("Missing #profileContent container");return}if(!configured){root.innerHTML='<div class="profile-error">Supabase is not configured.</div>';return}
 const id=new URLSearchParams(location.search).get("id");if(!id){root.innerHTML='<div class="profile-error">No creator was selected. <a href="index.html">Return to rankings</a>.</div>';return}
 if(!window.supabase){root.innerHTML='<div class="profile-error">Supabase client failed to load. Please refresh.</div>';return}\n const db=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
 const [{data:creator,error},{data:history,error:historyError}]=await Promise.all([
  db.from("creators").select("*").eq("id",id).maybeSingle(),
  db.from("creator_history").select("recorded_on,subscribers,views,videos,creator_id").order("recorded_on",{ascending:true})
 ]);
 if(error||!creator){root.innerHTML='<div class="profile-error">Could not find this creator. <a href="index.html">Return to rankings</a>.</div>';return}
 liveCreatorData=creator;
 const points=(history||[]).filter(p=>p.creator_id===id);
 const allHistory=history||[];
 const rankPoints=points.map(p=>{const day=allHistory.filter(x=>x.recorded_on===p.recorded_on);return{...p,rank:day.filter(x=>Number(x.subscribers)>Number(p.subscribers)).length+1,total:day.length};});
 const avatar=creator.avatar_url?'<img src="'+esc(creator.avatar_url)+'" alt="'+esc(creator.name)+' profile picture">':esc((creator.name||"?").slice(0,1).toUpperCase());
 const channel=creator.channel_url?'<a href="'+esc(creator.channel_url)+'" target="_blank" rel="noopener noreferrer">YouTube channel ↗</a>':"";
 root.innerHTML='<section class="profile-header"><div class="profile-avatar">'+avatar+'</div><div class="profile-title"><div class="eyebrow">CREATOR PROFILE</div><h1>'+esc(creator.name)+'</h1><p>'+esc(creator.handle||creator.channel_name||"YouTube creator")+' · '+esc(creator.country||"Country not listed")+'</p><div class="profile-links">'+channel+'</div></div></section>'+
 '<section class="profile-metrics"><article class="profile-metric"><span>SUBSCRIBERS</span><strong id="liveProfileSubs"'>"+studioNumber(creator.subscribers)+"</strong></article><article class="profile-metric"><span>TOTAL VIEWS</span><strong id="liveProfileViews"'>"+studioNumber(creator.views)+"</strong></article><article class="profile-metric"><span>TOTAL VIDEOS</span><strong>'+fmt(creator.videos)+'</strong></article><article class="profile-metric"><span>SUBSCRIBERS / DAY</span><strong>'+fmt(creator.daily_subscriber_gain)+'</strong></article><article class="profile-metric"><span>VIEWS / DAY</span><strong>'+fmt(creator.daily_view_gain)+'</strong></article></section>'+
 '<section class="profile-grid"><article class="chart-card"><h2>Subscriber history</h2><p>Recorded channel subscriber totals</p><div class="chart-wrap">'+chart(points,"subscribers","Subscriber")+'</div></article><article class="chart-card"><h2>Views history</h2><p>Recorded lifetime channel views</p><div class="chart-wrap">'+chart(points,"views","Views")+'</div></article><article class="chart-card"><h2>Ranking history</h2><p>Position among creators with a snapshot on each date</p><div class="chart-wrap">'+(rankPoints.length<2?'<div class="chart-empty">Ranking history will appear as more dated snapshots are recorded.</div>':chart(rankPoints,"rank","Ranking",true))+'</div></article><article class="profile-about"><h2>About this creator</h2><p>'+esc(creator.description||"No description has been added yet.")+'</p><div class="profile-meta"><div><span>Country</span><b>'+esc(creator.country||"—")+'</b></div><div><span>Channel created</span><b>'+date(creator.created_date)+'</b></div><div><span>First tracked</span><b>'+date(points[0]?.recorded_on)+'</b></div><div><span>Last database edit</span><b>'+ (creator.updated_at?new Date(creator.updated_at).toLocaleDateString():"—")+'</b></div></div></article></section>';
 updateLiveMetrics();
 if(historyError)console.warn("History could not be loaded",historyError);
}
init().then(()=>setInterval(updateLiveMetrics,1000)).catch(error=>{console.error("Creator profile failed:",error);if(root)root.innerHTML='<div class="profile-error">Could not load creator profile: '+esc(error.message||"Unknown error")+'</div>';});