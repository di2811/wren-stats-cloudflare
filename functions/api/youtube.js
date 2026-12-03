import {fetchYoutube,dateUTC,readStored,saveAndCompare,withComparison} from '../../lib/collect.js';
const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
export async function onRequestGet({env}){
 const kv=env.WREN_KV;const existing=await readStored(kv,'youtube');
 const prev=kv?await kv.get('prev:youtube','json').catch(()=>null):null;
 if(existing?.sourceDate===dateUTC())return json({ok:true,...withComparison(existing,prev,'youtube'),cache:'daily'});
 try{const data=await fetchYoutube(env.YOUTUBE_API_KEY);const enriched=await saveAndCompare(kv,'youtube',data);return json({ok:true,...enriched,cache:kv?'kv':'no-persistence'});}
 catch(e){if(existing)return json({ok:true,...withComparison(existing,prev,'youtube'),stale:true,warning:String(e.message)});return json({ok:false,error:String(e.message),videos:[]},503)}
}
