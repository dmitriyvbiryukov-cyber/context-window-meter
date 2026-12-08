const budgetDefault=128000;
const budgets=new Map();
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 const tabId=sender.tab?.id;
 if(msg.type==='CWM_STATE'&&Number.isInteger(tabId)&&sender.frameId===0){
   const b=budgets.get(tabId)||budgetDefault;
   const n=msg.data?.totalTokens;
   const pct=Number.isSafeInteger(n)&&n>0?Math.round(n/b*100):null;
   chrome.action.setBadgeText({tabId,text:pct===null?'?':pct>999?'999+':pct+'%'});
   chrome.action.setBadgeBackgroundColor({tabId,color:pct===null?'#64748b':pct>=75?'#b91c1c':pct>=60?'#b7791f':'#15803d'});
   reply({ok:true});
 }else if(msg.type==='CWM_BUDGET'&&sender.url===chrome.runtime.getURL('popup.html')&&Number.isInteger(msg.tabId)){
   if(Number.isSafeInteger(msg.budget)&&msg.budget>=1000&&msg.budget<=10000000)budgets.set(msg.tabId,msg.budget);
   reply({budget:budgets.get(msg.tabId)||budgetDefault});
 }else if(msg.type==='CWM_GET_BUDGET'&&sender.url===chrome.runtime.getURL('popup.html')){
   reply({budget:budgets.get(msg.tabId)||budgetDefault});
 }
});
chrome.tabs.onRemoved.addListener(id=>budgets.delete(id));
