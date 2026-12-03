const SPOTIFY_URL='https://kworb.net/spotify/artist/5M3ffmRiOX9Q8Y4jNeR5wu_songs.html';
const VIDEO_IDS=['zepHPnUDROE','3K6PRfAp6O4','faSVTByG0LQ','ZQsXySoECfo','8-bKjcADU18','Rb3hfEPyJxQ','wnwwK_FCWAM','naJuM53JNYQ','D_iw2ttWV3E'];
const VIDEO_NAMES=['TỪNG QUEN','CỨU LẤY ÂM NHẠC','THÍCH EM HƠI NHIỀU','IDNAT','MVP','SECRET','5 THÁNG','BỨC TRANH THÁNG SÁU','YEU'];
const clean=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&#39;/gi,"'").replace(/\s+/g,' ').trim();
const num=s=>{const x=String(s||'').replace(/,/g,'').trim();return /^\d+$/.test(x)?Number(x):null};
export const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().replace(/\([^)]*\)/g,'').replace(/[^a-z0-9]+/g,' ').trim();
export const dateUTC=()=>new Date().toISOString().slice(0,10);
export async function fetchYoutube(apiKey){
 if(!apiKey)throw new Error('MISSING_KEY: YOUTUBE_API_KEY chưa được đặt');
 const q=new URLSearchParams({part:'snippet,statistics',id:VIDEO_IDS.join(','),key:apiKey});
 const r=await fetch('https://www.googleapis.com/youtube/v3/videos?'+q,{signal:AbortSignal.timeout(15000)});
 const j=await r.json();if(!r.ok)throw new Error(j?.error?.message||'YouTube API HTTP '+r.status);
 const map=new Map((j.items||[]).map(x=>[x.id,x]));
 const videos=VIDEO_IDS.map((id,i)=>{const v=map.get(id);return {id,name:VIDEO_NAMES[i],title:v?.snippet?.title||VIDEO_NAMES[i],channel:v?.snippet?.channelTitle||null,views:v?.statistics?.viewCount!=null?Number(v.statistics.viewCount):null,likes:v?.statistics?.likeCount!=null?Number(v.statistics.likeCount):null,available:!!v,thumbnail:`https://i.ytimg.com/vi/${id}/hqdefault.jpg`,url:`https://www.youtube.com/watch?v=${id}`}});
 if(!videos.some(v=>Number.isFinite(v.views)))throw new Error('YouTube không trả số view của các ID đã theo dõi');
 return {source:'YouTube Data API v3',fetchedAt:new Date().toISOString(),sourceDate:dateUTC(),videos};
}
export function parseKworb(html){
 const data=[];let date=null;
 const matched=html.match(/Last updated\s*:?\s*(?:<[^>]+>\s*)*(\d{4}\/\d{1,2}\/\d{1,2})/i);
 if(matched)date=matched[1].replaceAll('/','-');
 for(const tr of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
   const cols=[...tr[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(x=>clean(x[1]));
   if(cols.length<3)continue;
   const name=cols[0].replace(/^\*\s*/,'').trim();
   const total=num(cols[1]),daily=num(cols[2]);
   if(!name||!Number.isFinite(total)||!Number.isFinite(daily)||/^(song title|streams|total|daily)$/i.test(name))continue;
   data.push({name,streams:total,daily});
 }
 if(data.length<15)throw new Error('Nguồn Kworb không trả bảng đủ dữ liệu hoặc thay đổi cấu trúc HTML');
 return {source:'Kworb – Spotify Top Songs',sourceUrl:SPOTIFY_URL,sourceDate:date,kind:'third_party',fetchedAt:new Date().toISOString(),tracks:data};
}
export async function fetchSpotify(){
 const r=await fetch(SPOTIFY_URL,{headers:{'Accept':'text/html','User-Agent':'WrenStatsFanAnalytics/1.0 (public data reference)'},signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw new Error('Kworb HTTP '+r.status);
 return parseKworb(await r.text());
}
export async function readStored(kv,source){if(!kv)return null;return await kv.get('current:'+source,'json').catch(()=>null)}
export async function saveAndCompare(kv,source,data){
 if(!kv)return {...data,historyStatus:'KV_NOT_CONFIGURED',baseline:null};
 const prev=await readStored(kv,source);
 const currentDate=data.sourceDate||dateUTC();
 const previousDay=prev?.sourceDate!==currentDate?prev:(await kv.get('prev:'+source,'json').catch(()=>null));
 if(prev&&prev.sourceDate!==currentDate)await kv.put('prev:'+source,JSON.stringify(prev));
 const priorIndex=new Map((previousDay?.[source==='youtube'?'videos':'tracks']||[]).map(v=>[source==='youtube'?v.id:normalize(v.name),v]));
 const key=source==='youtube'?'views':'streams';
 const list=(data[source==='youtube'?'videos':'tracks']||[]).map(v=>{
   const previous=priorIndex.get(source==='youtube'?v.id:normalize(v.name));
   const delta=previous&&Number.isFinite(v[key])&&Number.isFinite(previous[key])?v[key]-previous[key]:null;
   return {...v,deltaSincePrevious:delta,previousSourceDate:previousDay?.sourceDate||null,dailyChange:source==='spotify'&&previous&&Number.isFinite(previous.daily)&&Number.isFinite(v.daily)?v.daily-previous.daily:null};
 });
 const out={...data,[source==='youtube'?'videos':'tracks']:list,previousSourceDate:previousDay?.sourceDate||null,historyStatus:previousDay?'HAS_BASELINE':'FIRST_SNAPSHOT'};
 await kv.put('current:'+source,JSON.stringify(data));
 await kv.put('history:'+source+':'+currentDate,JSON.stringify(data),{expirationTtl:60*60*24*400});
 return out;
}
export function withComparison(data,prev,source){
 if(!data)return null;
 const key=source==='youtube'?'views':'streams'; const list=source==='youtube'?'videos':'tracks';
 const prior=new Map((prev?.[list]||[]).map(v=>[source==='youtube'?v.id:normalize(v.name),v]));
 return {...data,previousSourceDate:prev?.sourceDate||null,[list]:(data[list]||[]).map(v=>{const b=prior.get(source==='youtube'?v.id:normalize(v.name));return {...v,deltaSincePrevious:b&&Number.isFinite(v[key])&&Number.isFinite(b[key])?v[key]-b[key]:null,dailyChange:source==='spotify'&&b&&Number.isFinite(v.daily)&&Number.isFinite(b.daily)?v.daily-b.daily:null}})};
}
