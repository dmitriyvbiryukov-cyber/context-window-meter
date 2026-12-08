const $=id=>document.getElementById(id);
let tabId,path;
async function render(){
 try{
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});tabId=tab.id;
  const r=await chrome.tabs.sendMessage(tabId,{type:'CWM_GET'});path=r.path;
  const s=await cwmSettings(),d=r.data;
  $('status').textContent=r.stage;
  $('total').textContent=d?d.totalTokens.toLocaleString()+' est. tokens':'?';
  $('model').textContent=d?d.modelSlug:'';
  const pct=d?100*d.totalTokens/cwmBudget(s,d.modelSlug):null;
  $('pct').textContent=d?(d.complete?'':'Partial: ')+pct.toFixed(1)+'% of '+cwmBudget(s,d.modelSlug).toLocaleString()+' working budget'+(pct>=s.handoff?' — Handoff recommended':pct>=s.warning?' — Summary recommended':''):'No measurement';
  $('roles').replaceChildren();if(d)for(const [k,v] of Object.entries(d.breakdown)){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v.toLocaleString();$('roles').append(dt,dd);}
  $('age').textContent=d?d.messageCount+' messages · '+new Date(d.updatedAt).toLocaleTimeString():'';
  await chrome.action.setBadgeText({tabId,text:pct===null?'?':!d.complete?'~'+Math.min(999,Math.round(pct)):Math.min(999,Math.round(pct))+'%'});
  await chrome.action.setBadgeBackgroundColor({tabId,color:pct===null||!d.complete?'#64748b':pct>=s.handoff?'#b91c1c':pct>=s.warning?'#b7791f':'#15803d'});
 }catch{$('status').textContent='Collector unavailable. Reload the ChatGPT tab.';}
}
$('refresh').onclick=render;$('options').onclick=()=>chrome.runtime.openOptionsPage();
async function insert(key){
 try{const s=await cwmSettings();const r=await chrome.tabs.sendMessage(tabId,{type:'CWM_INSERT',path,text:s[key]});if(r.ok)window.close();else $('notice').textContent=r.error;}
 catch{$('notice').textContent='Could not insert. Copy the template from Settings.';}
}
$('summary').onclick=()=>insert('summary');$('handoff').onclick=()=>insert('handoffPrompt');
render();