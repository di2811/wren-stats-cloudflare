// Cloudflare Pages Function. API key remains on the server, not in browser source.
const VIDEOS = [
  {id:'zepHPnUDROE',name:'TỪNG QUEN',group:'Wren Evans',release:'LOI CHOI'},
  {id:'3K6PRfAp6O4',name:'CỨU LẤY ÂM NHẠC',group:'Wren Evans',release:'Single'},
  {id:'faSVTByG0LQ',name:'THÍCH EM HƠI NHIỀU',group:'Wren Evans',release:'Chiều Hôm Ấy Anh Thấy Màu Đỏ'},
  {id:'ZQsXySoECfo',name:'IDNAT',group:'Tinh Hà Say Hi',release:'Tinh Hà Say Hi'},
  {id:'8-bKjcADU18',name:'MVP',group:'Tinh Hà Say Hi',release:'Tinh Hà Say Hi'},
  {id:'Rb3hfEPyJxQ',name:'SECRET',group:'Tinh Hà Say Hi',release:'Tinh Hà Say Hi'},
  {id:'wnwwK_FCWAM',name:'5 THÁNG',group:'Tinh Hà Say Hi',release:'Tinh Hà Say Hi'},
  {id:'naJuM53JNYQ',name:'BỨC TRANH THÁNG SÁU',group:'Tinh Hà Say Hi',release:'Tinh Hà Say Hi'},
  {id:'D_iw2ttWV3E',name:'YEU',group:'Tinh Hà Say Hi',release:'Tinh Hà Say Hi'}
];
const json=(data,status=200,cache=false)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':cache?'public, s-maxage=900, stale-while-revalidate=120':'no-store','X-Content-Type-Options':'nosniff'}});
export async function onRequestGet({env}){
  if (!env.YOUTUBE_API_KEY) return json({ok:false,code:'MISSING_KEY',error:'Chưa thiết lập YOUTUBE_API_KEY trong Cloudflare Pages → Settings → Variables and Secrets.',videos:[]},503);
  try {
    const q = new URLSearchParams({part:'snippet,statistics',id:VIDEOS.map(v=>v.id).join(','),key:env.YOUTUBE_API_KEY});
    const res=await fetch('https://www.googleapis.com/youtube/v3/videos?'+q.toString(),{signal:AbortSignal.timeout(12000)});
    const data=await res.json();
    if(!res.ok) {
      const err=data.error?.message || 'YouTube Data API trả lỗi '+res.status;
      return json({ok:false,code:'YOUTUBE_API_ERROR',error:err,videos:[]},502);
    }
    const found=new Map((data.items||[]).map(v=>[v.id,v]));
    const videos=VIDEOS.map(v=>{
      const d=found.get(v.id);return {...v,available:!!d,title:d?.snippet?.title||v.name,channel:d?.snippet?.channelTitle||null,views:d?.statistics?.viewCount!=null?Number(d.statistics.viewCount):null,likes:d?.statistics?.likeCount!=null?Number(d.statistics.likeCount):null,thumbnail:`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,url:`https://www.youtube.com/watch?v=${v.id}`};
    });
    const available=videos.filter(v=>Number.isFinite(v.views));
    if(!available.length)return json({ok:false,code:'NO_VIDEO',error:'Không tìm thấy video công khai nào với những YouTube video ID đã khai báo.',videos},502);
    return json({ok:true,updatedAt:new Date().toISOString(),totalViews:available.reduce((n,v)=>n+v.views,0),count:available.length,videos},200,true);
  }catch(e){return json({ok:false,code:'FETCH_FAILED',error:'Không thể kết nối YouTube: '+e.message,videos:[]},502)}
}
