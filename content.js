(function(){
 let current=null,stage='Waiting for history response',path=location.pathname;
 const chat=()=>location.pathname.match(/\/c\/([^/]+)\/?$/)?.[1]||null;
 const send=()=>chrome.runtime.sendMessage({type:'CWM_STATE',data:current,stage}).catch(()=>{});
 function reset(){if(path!==location.pathname){path=location.pathname;current=null;stage='Waiting for history response';send();}}
 window.addEventListener('message',e=>{
  if(e.source!==window||e.origin!==location.origin||e.data?.type!=='CWM_HISTORY')return;
  reset();if(!chat()||e.data.chatId!==chat())return;
  const d=e.data.data;const roles=['user','assistant','system','tool','thought'];
  if(d){
   if(!Number.isSafeInteger(d.totalTokens)||d.totalTokens<0||d.totalTokens>100000000||!d.breakdown)return;
   const breakdown={};for(const r of roles){const n=d.breakdown[r];if(!Number.isSafeInteger(n)||n<0||n>d.totalTokens)return;breakdown[r]=n;}
   if(Object.values(breakdown).reduce((a,b)=>a+b,0)!==d.totalTokens)return;
   current={totalTokens:d.totalTokens,breakdown,modelSlug:typeof d.modelSlug==='string'?d.modelSlug.slice(0,100):'unknown',complete:d.complete===true,messageCount:Number.isSafeInteger(d.messageCount)?d.messageCount:0,updatedAt:Date.now()};
  }else current=null;
  stage=current?(current.complete?'History complete':'Partial history — scroll to beginning'):'History unavailable';send();
 });
 chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(sender.id!==chrome.runtime.id)return;
  if(msg.type==='CWM_GET'){reset();reply({data:current,stage,path});}
  if(msg.type==='CWM_INSERT'){
   reset();
   if(msg.path!==path||typeof msg.text!=='string'||!msg.text.trim()||msg.text.length>50000){reply({ok:false,error:'Chat changed or invalid template'});return;}
   const candidates=[...document.querySelectorAll('#prompt-textarea,[contenteditable="true"][role="textbox"],textarea[name="prompt"]')].filter(el=>el.getClientRects().length&&!el.disabled&&!el.readOnly&&el.getAttribute('aria-disabled')!=='true');
   const el=candidates[0];
   if(!el||candidates.length!==1){reply({ok:false,error:'Composer unavailable or ambiguous'});return;}
   const old=el instanceof HTMLTextAreaElement?el.value:el.innerText;
   if(old.includes(msg.text)){reply({ok:false,error:'Template already present'});return;}
   el.focus();
   if(el instanceof HTMLTextAreaElement){
    const setter=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;
    setter.call(el,old+(old?'\n\n---\n\n':'')+msg.text);
    el.dispatchEvent(new Event('input',{bubbles:true}));
   }else{
    const range=document.createRange();range.selectNodeContents(el);range.collapse(false);
    const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
    if(!document.execCommand('insertText',false,(old?'\n\n---\n\n':'')+msg.text)){reply({ok:false,error:'Insertion not supported; copy template instead'});return;}
   }
   reply({ok:true});
  }
 });
 setInterval(reset,500);send();
})();