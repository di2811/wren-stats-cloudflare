import {fetchSpotify,readStored,saveAndCompare,withComparison} from '../../lib/collect.js';
const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const THIRTY_MINUTES=30*60*1000;
export async function onRequestGet({env}){
 const kv=env.WREN_KV;
 const existing=await readStored(kv,'spotify');
 const prev=kv?await kv.get('prev:spotify','json').catch(()=>null):null;
 // If a fresh check already happened in the last 30 minutes, display cached data.
 if(existing?.fetchedAt && Date.now()-Date.parse(existing.fetchedAt)<THIRTY_MINUTES){
   return json({ok:true,...withComparison(existing,prev,'spotify'),cache:'30-min',note:'Số liệu theo ngày nguồn Kworb, kiểm tra tối đa mỗi 30 phút'});
 }
 try{
   const data=await fetchSpotify();
   // Never invent source dates; do not treat the fetch timestamp as Spotify's data date.
   if(!data.sourceDate){
     if(existing)return json({ok:true,...withComparison(existing,prev,'spotify'),stale:true,warning:'Kworb chưa cung cấp ngày nguồn xác minh; không ghi đè dữ liệu lịch sử'});
     return json({ok:false,error:'Kworb chưa cung cấp ngày nguồn xác minh',tracks:[]},503);
   }
   if(existing?.sourceDate===data.sourceDate){
     const merged={...existing,fetchedAt:data.fetchedAt,sourceDate:data.sourceDate,tracks:data.tracks};
     if(kv)await kv.put('current:spotify',JSON.stringify(merged));
     return json({ok:true,...withComparison(merged,prev,'spotify'),cache:'source-unchanged',note:'Đã kiểm tra, nguồn chưa công bố ngày mới'});
   }
   const enriched=await saveAndCompare(kv,'spotify',data);
   return json({ok:true,...enriched,cache:kv?'kv':'no-persistence'});
 }catch(e){
   if(existing)return json({ok:true,...withComparison(existing,prev,'spotify'),stale:true,warning:String(e.message)});
   return json({ok:false,error:'Không truy xuất được Kworb: '+e.message,tracks:[]},502);
 }
}
