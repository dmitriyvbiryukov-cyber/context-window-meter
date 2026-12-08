/* Observe rendered response metadata only; no text is transmitted or retained. */
globalThis.cwmGenerationObserver=function({notify,now=()=>Date.now(),quietMs=3500}){
 let path=null,previous=null,dirty=false,changedAt=0,wasBusy=false;
 return function sample({chatId,signature,busy}){
  const time=now();
  if(chatId!==path){path=chatId;previous=signature;dirty=false;wasBusy=busy;changedAt=time;return;}
  if(!chatId)return;
  if(signature!==previous){previous=signature;dirty=true;changedAt=time;}
  if(wasBusy&&!busy){dirty=true;changedAt=time;}
  wasBusy=busy;
  if(busy){changedAt=time;return;}
  if(dirty&&time-changedAt>=quietMs){dirty=false;notify(chatId);}
 };
};
globalThis.cwmGenerationSample=function(doc){
 const busy=!!doc.querySelector('[data-testid="stop-button"],[data-testid="stop-generating-button"],button[aria-label="Stop"],button[aria-label="Остановить"],button[aria-label="Stop generating"],button[aria-label="Stop streaming"],button[aria-label="Остановить генерацию"],button[aria-label="Остановить ответ"]');
 const messages=doc.querySelectorAll('[data-message-author-role="assistant"]');
 const last=messages[messages.length-1];
 const text=last?.textContent||'';
 // Hash only in memory to detect edits of equal length.
 let hash=0;for(let i=0;i<text.length;i++)hash=(Math.imul(hash,31)+text.charCodeAt(i))|0;
 return {busy,signature:last?String(last.getAttribute('data-message-id')||'')+':'+text.length+':'+hash:''};
};