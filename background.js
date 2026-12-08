importScripts('config.js');
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(msg.type!=='CWM_STATE'||sender.frameId!==0||!Number.isInteger(sender.tab?.id)||!sender.url?.startsWith('https://chatgpt.com/'))return;
 const tabId=sender.tab.id;
 (async()=>{
  const s=await cwmSettings(),d=msg.data;
  const pct=d&&Number.isSafeInteger(d.totalTokens)?100*d.totalTokens/cwmBudget(s,d.modelSlug):null;
  await chrome.action.setBadgeText({tabId,text:pct===null?'?':!d.complete?'~'+Math.min(999,Math.round(pct)):Math.min(999,Math.round(pct))+'%'});
  await chrome.action.setBadgeBackgroundColor({tabId,color:pct===null||!d.complete?'#64748b':pct>=s.handoff?'#b91c1c':pct>=s.warning?'#b7791f':'#15803d'});
  reply({ok:true});
 })().catch(()=>reply({ok:false}));return true;
});