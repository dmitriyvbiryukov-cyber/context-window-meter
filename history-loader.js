 globalThis.cwmReadHistoryJson=async function(response,maxBytes){
  if(!response.ok)throw Error(response.status===429?'rate':response.status===401||response.status===403?'auth':'network');
  if(Number(response.headers.get('content-length'))>maxBytes){await response.body?.cancel();throw Error('size');}
  const reader=response.body?.getReader();
  if(!reader)throw Error('schema');
  const decoder=new TextDecoder(),parts=[];let bytes=0;
  try{
   while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>maxBytes){await reader.cancel();throw Error('size');}parts.push(decoder.decode(value,{stream:true}));}
   parts.push(decoder.decode());return JSON.parse(parts.join(''));
  }finally{reader.releaseLock();}
 };
/* Bounded manual history loader. No arbitrary URLs, no credential export. */
globalThis.cwmCreateLoader=function({getState,origin,getChat,fetchPage,ingest,notify,limits={}}){
 const cap={pages:20,ms:60000,bytes:8*1024*1024,requestMs:12000,pauseMs:150,...limits};
 let job=null;
 const report=(status,pages,reason='')=>notify({status,pages,reason});

 function stop(reason='stopped'){if(job){job.reason=reason;job.controller.abort();}}
 async function start(){
  if(job)return;
  const state=getState(),id=getChat();
  if(!state||!id||state.id!==id){report('unavailable',0,'unavailable');return;}
  if(state.complete){report('complete',0);return;}
  if(!state.cursor){report('error',0,'cursor');return;}
  const j={id,state,controller:new AbortController(),pages:0,reason:'',seen:new Set()};
  job=j;const started=Date.now();report('loading',0);
  const timer=setTimeout(()=>stop('timeout'),cap.ms);
  try{
   while(!j.controller.signal.aborted&&getChat()===id&&getState()===state&&!state.complete&&j.pages<cap.pages&&Date.now()-started<cap.ms){
    const cursor=state.cursor;
    if(typeof cursor!=='string'||!cursor||cursor.length>2048||j.seen.has(cursor))throw Error('cursor');
    j.seen.add(cursor);
    const url=new URL('/backend-api/conversations/'+encodeURIComponent(id)+'/messages',origin);
    url.searchParams.set('before',cursor);url.searchParams.set('num_turns','10');url.searchParams.set('include_has_versions','true');
    const reqTimer=setTimeout(()=>stop('timeout'),cap.requestMs);
    let data;
    try{data=await globalThis.cwmReadHistoryJson(await fetchPage(url,j.controller.signal),cap.bytes);}finally{clearTimeout(reqTimer);}
    if(j.controller.signal.aborted||getChat()!==id||getState()!==state)break;
    // A native frontend request may already have advanced the cursor.
    if(state.cursor!==cursor){if(state.complete)break;continue;}
    if(!Array.isArray(data.messages)||typeof data.page_info?.has_previous_page!=='boolean')throw Error('schema');
    if(!ingest(data,id,true,cursor))throw Error('schema');
    j.pages++;report('loading',j.pages);
    if(!state.complete&&!state.cursor)throw Error('cursor');
    if(!state.complete&&cap.pauseMs)await new Promise(r=>setTimeout(r,cap.pauseMs));
   }
   if(getChat()===id&&getState()===state)report(state.complete?'complete':'paused',j.pages,state.complete?'':j.reason||'limit');
  }catch(e){if(getChat()===id&&getState()===state){const reason=j.reason||(['rate','auth','network','size','schema','cursor','unavailable'].includes(e.message)?e.message:'network');report(j.controller.signal.aborted?'paused':'error',j.pages,reason);}}
  finally{clearTimeout(timer);if(job===j)job=null;}
 }
 return {start,stop,isLoading:()=>!!job};
};