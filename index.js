import {fetchYoutube,fetchSpotify,saveAndCompare} from '../lib/collect.js';
export default {async scheduled(event,env,ctx){
 const tasks=[['youtube',()=>fetchYoutube(env.YOUTUBE_API_KEY)],['spotify',()=>fetchSpotify()]];
 for(const [source,job] of tasks){try{await saveAndCompare(env.WREN_KV,source,await job())}catch(e){console.error('WREN STATS '+source+' daily collection failed:',e.message)}}
}};
