import {fetchSpotify,readStored,saveAndCompare,withComparison} from '../../lib/collect.js';
const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
export async function onRequestGet({env}){
 const kv=env.WREN_KV, existing=await readStored(kv,'spotify');
 const prev=kv?await kv.get('prev:spotify','json').catch(()=>null):null;
 // Kworb may lag behind today's date; only check once per day after successful visit.
 const latestFetchDate=existing?.fetchedAt?.slice(0,10);
 if(existing&&latestFetchDate===new Date().toISOString().slice(0,10))return json({ok:true,...withComparison(existing,prev,'spotify'),cache:'daily'});
 try{const data=await fetchSpotify();if(existing?.sourceDate===data.sourceDate){ // no new SOURCE date; retain same baseline, update fetch timestamp only
   const merged={...existing,fetchedAt:data.fetchedAt};if(kv)await kv.put('current:spotify',JSON.stringify(merged));return json({ok:true,...withComparison(merged,prev,'spotify'),note:'Nguồn chưa công bố ngày mới'});
 }
 const enriched=await saveAndCompare(kv,'spotify',data);return json({ok:true,...enriched,cache:kv?'kv':'no-persistence'});
 }catch(e){if(existing)return json({ok:true,...withComparison(existing,prev,'spotify'),stale:true,warning:String(e.message)});return json({ok:false,error:'Không truy xuất được Kworb: '+e.message,tracks:[]},502)}
}
