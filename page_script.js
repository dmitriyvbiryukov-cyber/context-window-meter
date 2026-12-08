/* Local history collection; bounded same-conversation GET requests only. */
(function(){
 if(window.__chatgpt_token_tracker_injected)return;
 window.__chatgpt_token_tracker_injected=true;
 const roles=['user','assistant','system','tool','thought'];
 const original=window.fetch;
 let state=null, generation=0, requestContext=null, loader=null, detailSerial=0, refreshJob=null, refreshTimer=null, lastRefresh=0;
 const chat=()=>location.pathname.match(/\/c\/([^/]+)\/?$/)?.[1]||null;
 let activeChatId=chat();
 function reset(){const id=chat();if(activeChatId!==id){activeChatId=id;loader?.stop('navigation');refreshJob?.abort();clearTimeout(refreshTimer);refreshTimer=null;lastRefresh=0;state=null;requestContext=null;generation++;}return id;}
 function emit(stage,data=null){
  window.postMessage({type:'CWM_HISTORY',chatId:chat(),stage,data},location.origin);
 }
 function count(m){
  const c=m?.content||{}, parts=[];
  const add=v=>{if(typeof v==='string'&&v)parts.push(v);};
  if(Array.isArray(c.parts))for(const p of c.parts){if(typeof p==='string')add(p);else add(p?.text);}
  for(const k of ['text','result','content','summary','model_set_context','user_instructions','user_profile'])add(c[k]);
  if(Array.isArray(c.thoughts))for(const t of c.thoughts){add(typeof t==='string'?t:t?.summary);add(t?.content);}
  const r=c.content_type==='thoughts'||c.content_type==='reasoning_recap'?'thought':c.content_type==='model_editable_context'?'system':m?.author?.role;
  return {role:roles.includes(r)?r:'assistant',tokens:[...new Set(parts)].reduce((s,t)=>s+globalThis.__cwmEstimate(t),0)};
 }
 function snapshot(){
  if(!state)return;
  const breakdown=Object.fromEntries(roles.map(r=>[r,0]));
  for(const m of state.records.values())breakdown[m.role]+=m.tokens;
  const totalTokens=Object.values(breakdown).reduce((a,b)=>a+b,0);
  emit(state.complete?'History complete':'Partial history — scroll to beginning',{totalTokens,breakdown,modelSlug:state.model,complete:state.complete,messageCount:state.records.size,updatedAt:Date.now()});
 }
 function ingest(j,id,older,before,appendOnly=false){
  if(!j||typeof j!=='object'||(j.conversation_id&&j.conversation_id!==id))return false;
  if(!Array.isArray(j.messages)&&(!j.mapping||typeof j.mapping!=='object'))return false;
  const ids=Array.isArray(j.messages)?j.messages.map(m=>m?.id):[];
  const oldTail=state?.tail||[];
  const validIds=ids.length>0&&ids.every(v=>typeof v==='string'&&v.length>0)&&new Set(ids).size===ids.length;
  const sameChat=!older&&Array.isArray(j.messages)&&state?.id===id&&validIds;
  const sameHead=sameChat&&state.head&&j.current_node===state.head&&ids.every(v=>state.records.has(v));
  // Match a contiguous old suffix to the new prefix. No current_node is required.
  // Never union disjoint pages or re-add known IDs beyond the overlap.
  let overlap=0;
  if(sameChat&&appendOnly&&oldTail.length){
   const start=oldTail.indexOf(ids[0]);
   if(start>=0){
    const n=oldTail.length-start;
    if(n<=ids.length&&oldTail.slice(start).every((v,i)=>v===ids[i]))overlap=n;
   }
  }
  const minOverlap=Math.min(2,oldTail.length);
  const oldHeadIndex=oldTail.indexOf(state?.head),newHeadIndex=ids.indexOf(j.current_node);
  const headsCompatible=!state?.head||!j.current_node||state.head===j.current_node||(
   oldHeadIndex>=oldTail.length-overlap&&newHeadIndex>=overlap);
  const appended=sameChat&&appendOnly&&overlap>0&&overlap>=minOverlap&&headsCompatible&&ids.slice(overlap).every(v=>!state.records.has(v));
  const preserve=sameHead||appended;
  if(!older&&!preserve){
   loader?.stop('snapshot');
   state={id,head:j.current_node,records:new Map(),model:typeof j.default_model_slug==='string'?j.default_model_slug:'unknown',complete:false,cursor:null,invalid:false};
  }else if(older&&(!state||state.id!==id||!state.cursor||state.cursor!==before))return false;
  if(!older&&typeof j.default_model_slug==='string')state.model=j.default_model_slug;
  if(!older){state.head=j.current_node;state.tail=ids;}
  let messages;
  if(Array.isArray(j.messages)){
   messages=j.messages;
   const info=j.page_info;
   if(!preserve){state.complete=info?.has_previous_page===false&&!state.invalid;
   state.cursor=info?.has_previous_page===true&&typeof info.start_cursor==='string'?info.start_cursor:null;
   if(older&&state.cursor===before){state.cursor=null;state.complete=false;}}
  }else if(!older&&j.mapping&&typeof j.mapping==='object'){
   messages=[];let node=j.current_node;const seen=new Set();
   while(typeof node==='string'&&node&&!seen.has(node)&&Object.hasOwn(j.mapping,node)){
    seen.add(node);const n=j.mapping[node];if(!n)break;
    if(n.message)messages.push(n.message);node=n.parent;
   }
   state.complete=node===null;messages.reverse();
  }else{emit('Unsupported history schema');return false;}
  for(const m of messages){
   if(!m||typeof m.id!=='string') {state.complete=false;state.invalid=true;continue;}
   if(older&&state.records.has(m.id))continue;
   if(state.records.size>=50000&&!state.records.has(m.id)){state.complete=false;state.invalid=true;break;}
   state.records.set(m.id,count(m));
  }
  if(!older&&state.model==='unknown'){
   for(const m of messages){const slug=m?.metadata?.resolved_model_slug||m?.metadata?.model_slug;if(typeof slug==='string')state.model=slug;}
  }
  snapshot();return true;
 }
 function stale(id){window.postMessage({type:'CWM_REFRESH_STATUS',chatId:id,status:'stale'},location.origin);}
 async function refresh(retry=false){
  const id=reset(),epoch=generation,serial=detailSerial,template=requestContext?.request;
  if(!id||!template||!state||refreshJob||loader?.isLoading()){if(id)stale(id);return;}
  if(lastRefresh&&Date.now()-lastRefresh<5000){stale(id);return;}
  lastRefresh=Date.now();
  const previousHead=state.head,previousCount=state.records.size;
  const controller=new AbortController();refreshJob=controller;
  const timer=setTimeout(()=>controller.abort(),12000);
  try{
   const url=new URL(template.url);
   const allowed=['/backend-api/conversations/'+encodeURIComponent(id),'/backend-api/conversation/'+encodeURIComponent(id)];
   const pathname=url.pathname.endsWith('/')?url.pathname.slice(0,-1):url.pathname;
   if(url.origin!==location.origin||!allowed.includes(pathname))throw Error('endpoint');
   url.searchParams.set('num_turns','10');
   const response=await Reflect.apply(original,window,[new Request(url.href,{method:'GET',headers:template.headers,credentials:template.credentials,mode:'same-origin',redirect:'error',cache:'no-store',signal:controller.signal})]);
   if(response.url){const final=new URL(response.url);if(final.origin!==url.origin||final.pathname!==url.pathname)throw Error('endpoint');}
   const j=await globalThis.cwmReadHistoryJson(response,8*1024*1024);
   if(reset()!==id||epoch!==generation||serial!==detailSerial)return;
   if(controller.signal.aborted||!ingest(j,id,false,null,true))throw Error('schema');
   if(!retry&&state.head===previousHead&&state.records.size===previousCount){
    clearTimeout(refreshTimer);
    refreshTimer=setTimeout(()=>{if(reset()===id&&epoch===generation&&serial===detailSerial)refresh(true);},5500);
   }
  }catch{if(reset()===id&&epoch===generation)stale(id);}
  finally{clearTimeout(timer);if(refreshJob===controller)refreshJob=null;}
 }
 function queueRefresh(){
  clearTimeout(refreshTimer);
  const id=reset(),epoch=generation;
  if(!id)return;
  const delay=Math.max(1600,5000-(Date.now()-lastRefresh));
  refreshTimer=setTimeout(()=>{if(reset()===id&&epoch===generation)refresh();},delay);
 }
 loader=globalThis.cwmCreateLoader({
  getState:()=>state,origin:location.origin,getChat:reset,ingest,
  notify:load=>window.postMessage({type:'CWM_LOAD_STATUS',chatId:chat(),load},location.origin),
  fetchPage:async(url,signal)=>{
   if(!requestContext||requestContext.id!==chat()||url.origin!==location.origin||url.pathname!=='/backend-api/conversations/'+encodeURIComponent(chat())+'/messages')throw Error('unavailable');
   const template=requestContext.request;
   const response=await Reflect.apply(original,window,[new Request(url.href,{method:'GET',headers:template.headers,credentials:template.credentials,mode:'same-origin',redirect:'error',cache:'no-store',signal})]);
   if(response.url){const final=new URL(response.url);if(final.origin!==url.origin||final.pathname!==url.pathname)throw Error('network');}
   return response;
  }
 });
 window.addEventListener?.('message',e=>{
  if(e.source!==window||e.origin!==location.origin||!chat()||e.data?.chatId!==chat())return;
  if(e.data.type==='CWM_RESPONSE_DONE'||e.data.type==='CWM_REFRESH_NOW'){queueRefresh();return;}
  if(e.data.type!=='CWM_MANUAL_LOAD')return;
  reset();
  if(e.data.action==='stop')loader.stop();
  if(e.data.action==='start'&&!refreshJob)loader.start();
 });
 window.fetch=function(...args){
  const id=reset(), epoch=generation;
  const promise=Reflect.apply(original,this,args);
  try{
   const input=args[0],url=new URL(typeof input==='string'?input:input?.url||String(input),location.href);
   const match=url.pathname.match(/^\/backend-api\/conversations?\/([^/]+)(\/messages)?\/?$/);
   const method=String(args[1]?.method||input?.method||'GET').toUpperCase();
   if(!id||url.origin!==location.origin||!match||match[1]!==id||method!=='GET')return promise;
   const older=!!match[2],before=url.searchParams.get('before'),serial=older?detailSerial:++detailSerial;
   let candidate=null;
   if(!older&&typeof Request==='function'){try{candidate=new Request(input instanceof Request?input:url.href,args[1]);}catch{}}
   promise.then(response=>{
    if(!response.ok||reset()!==id||epoch!==generation)return;
    const final=new URL(response.url||url.href,location.href);
    if(final.origin!==location.origin||final.pathname!==url.pathname)return;
    return globalThis.cwmReadHistoryJson(response.clone(),32*1024*1024).then(j=>{if(reset()===id&&epoch===generation&&(older||serial===detailSerial)){if(ingest(j,id,older,before)&&!older&&candidate)requestContext={id,request:candidate};}});
   }).catch(()=>{if(reset()===id&&epoch===generation){if(state)stale(id);else emit('History read failed');}});
  }catch{}
  return promise;
 };
})();