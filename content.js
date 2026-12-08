(function(){
 const roles=['user','assistant','system','tool','thought'];
 let current=null, stage='Waiting for history response', keys=[], path=location.pathname;
 const send=()=>chrome.runtime.sendMessage({type:'CWM_STATE',data:current,stage,keys}).catch(()=>{});
 function reset(){if(path!==location.pathname){path=location.pathname;current=null;stage='Waiting for history response';keys=[];send();}}
 window.addEventListener('message',e=>{
   if(e.source!==window || e.origin!==location.origin)return;
   reset();
   if(e.data?.type==='CWM_DIAG'){
     stage=String(e.data.stage).slice(0,100);
     keys=Array.isArray(e.data.keys)?e.data.keys.filter(k=>typeof k==='string'&&k.length<=500&&/^[a-zA-Z0-9_ .<>\[\]():-]+$/.test(k)).slice(0,100):[];
     send();return;
   }
   if(e.data?.type!=='CHATGPT_TOKEN_USAGE_UPDATE')return;
   const d=e.data.data;if(!d||!Number.isSafeInteger(d.totalTokens)||d.totalTokens<1||d.totalTokens>100000000||!d.breakdown)return;
   const breakdown={};for(const r of roles){const n=d.breakdown[r];if(!Number.isSafeInteger(n)||n<0||n>d.totalTokens)return;breakdown[r]=n;}
   if(Object.values(breakdown).reduce((a,b)=>a+b,0)!==d.totalTokens)return;
   current={totalTokens:d.totalTokens,breakdown,modelSlug:typeof d.modelSlug==='string'?d.modelSlug.slice(0,100):'unknown',updatedAt:Date.now(),source:'Conversation JSON'};
   stage='History parsed';keys=[];send();
 });
 chrome.runtime.onMessage.addListener((msg,sender,reply)=>{if(msg.type==='CWM_GET'){reset();reply({data:current,stage,keys});}});
 setInterval(reset,1000);
 send();
})();