importScripts('config.js');
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(msg.type!=='CWM_STATE'||sender.frameId!==0||!Number.isInteger(sender.tab?.id)||!sender.url?.startsWith('https://chatgpt.com/'))return;
 const tabId=sender.tab.id;
 (async()=>{
  const s=await cwmSettings(),d=msg.data;
  const m=cwmMetric(s,d);
  if(d&&typeof d.modelSlug==='string'&&d.modelSlug!=='unknown'&&/^[a-zA-Z0-9._-]{1,100}$/.test(d.modelSlug)){
   const x=await chrome.storage.local.get('observedModels');const list=Array.isArray(x.observedModels)?x.observedModels:[];
   if(!list.includes(d.modelSlug))await chrome.storage.local.set({observedModels:[...list,d.modelSlug].slice(-100)});
  }
  await chrome.action.setBadgeText({tabId,text:m?.badge||'?'});
  await chrome.action.setBadgeBackgroundColor({tabId,color:m?.color||'#64748b'});
  reply({ok:true});
 })().catch(()=>reply({ok:false}));return true;
});