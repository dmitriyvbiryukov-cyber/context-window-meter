(function(){
 let stale=false,load={status:'idle',pages:0,reason:''},current=null,stage='Waiting for history response',path=location.pathname;
 const chat=()=>location.pathname.match(/\/c\/([^/]+)\/?$/)?.[1]||null;
 const send=()=>chrome.runtime.sendMessage({type:'CWM_STATE',data:current,stage}).catch(()=>{});
 function reset(){if(path!==location.pathname){path=location.pathname;stale=false;load={status:'idle',pages:0,reason:''};current=null;stage='Waiting for history response';send();}}
 window.addEventListener('message',e=>{
  if(e.source!==window||e.origin!==location.origin)return;
  reset();if(!chat()||e.data?.chatId!==chat())return;
  if(e.data.type==='CWM_REFRESH_STATUS'){if(e.data.status==='stale')stale=true;return;}
  if(e.data.type==='CWM_LOAD_STATUS'){const x=e.data.load;if(x&&['idle','loading','complete','paused','error','unavailable'].includes(x.status)&&Number.isInteger(x.pages)&&x.pages>=0&&x.pages<=20){load={status:x.status,pages:x.pages,reason:typeof x.reason==='string'?x.reason.slice(0,30):''};}return;}
  if(e.data.type!=='CWM_HISTORY')return;
  const d=e.data.data;const roles=['user','assistant','system','tool','thought'];
  if(d){
   if(!Number.isSafeInteger(d.totalTokens)||d.totalTokens<0||d.totalTokens>100000000||!d.breakdown)return;
   const breakdown={};for(const r of roles){const n=d.breakdown[r];if(!Number.isSafeInteger(n)||n<0||n>d.totalTokens)return;breakdown[r]=n;}
   if(Object.values(breakdown).reduce((a,b)=>a+b,0)!==d.totalTokens)return;
   current={totalTokens:d.totalTokens,breakdown,modelSlug:typeof d.modelSlug==='string'?d.modelSlug.slice(0,100):'unknown',complete:d.complete===true,messageCount:Number.isSafeInteger(d.messageCount)?d.messageCount:0,updatedAt:Date.now()};
  stale=false;
  }else current=null;
  stage=current?(current.complete?'History complete':'Partial history — scroll to beginning'):'History unavailable';send();
 });
 chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(sender.id!==chrome.runtime.id)return;
  if(msg.type==='CWM_GET'){reset();reply({data:current,stage,path,load,stale});}
  if(msg.type==='CWM_REFRESH'){
   reset();
   if(msg.path!==path||!chat()){reply({ok:false});return;}
   window.postMessage({type:'CWM_REFRESH_NOW',chatId:chat()},location.origin);reply({ok:true});
  }
  if(msg.type==='CWM_LOAD'){
   reset();
   if(msg.path!==path||!chat()||!['start','stop'].includes(msg.action)){reply({ok:false});return;}
   window.postMessage({type:'CWM_MANUAL_LOAD',chatId:chat(),action:msg.action},location.origin);reply({ok:true});
  }
  if(msg.type==='CWM_INSERT'){
   reset();
   if(msg.path!==path||typeof msg.text!=='string'||!msg.text.trim()||msg.text.length>50000){reply({ok:false,error:'Chat changed or invalid template'});return;}
   const el=cwmFindComposer(document);
   if(!el){reply({ok:false,error:'Composer unavailable or ambiguous'});return;}
   try{reply(cwmInsertTemplate(el,msg.text));}catch{reply({ok:false,error:'Insertion not supported; copy template instead'});}
  }
 });
 const observe=cwmGenerationObserver({notify:id=>window.postMessage({type:'CWM_RESPONSE_DONE',chatId:id},location.origin)});
 function observeGeneration(){
  reset();
  if(document.hidden)return;
  const id=chat();observe({chatId:id,...(id?cwmGenerationSample(document):{busy:false,signature:''})});
 }
 setInterval(observeGeneration,750);send();
})();