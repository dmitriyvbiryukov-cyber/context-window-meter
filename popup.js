const $=id=>document.getElementById(id);
let tabId;
async function render(){
 try{
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});tabId=tab.id;
  const r=await chrome.tabs.sendMessage(tabId,{type:'CWM_GET'});
  const b=await chrome.runtime.sendMessage({type:'CWM_GET_BUDGET',tabId});
  $('budget').value=b.budget;
  $('status').textContent=r.stage;
  $('diag').textContent=[r.stage,...(r.keys||[])].join('\n');
  const d=r.data;$('total').textContent=d?d.totalTokens.toLocaleString()+' est. tokens':'?';
  $('model').textContent=d?d.modelSlug:'';
  $('pct').textContent=d?(100*d.totalTokens/b.budget).toFixed(1)+'% of working budget':'No measurement';
  $('roles').replaceChildren();
  if(d)for(const [k,v] of Object.entries(d.breakdown)){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v.toLocaleString();$('roles').append(dt,dd);}
  $('age').textContent=d?'Snapshot: '+new Date(d.updatedAt).toLocaleTimeString():'';
  const pct=d?Math.round(100*d.totalTokens/b.budget):null;
  await chrome.action.setBadgeText({tabId,text:pct===null?'?':pct>999?'999+':pct+'%'});
 }catch(e){$('status').textContent='Collector unavailable. Reload the ChatGPT tab.';$('diag').textContent='No content-script response';}
}
$('refresh').onclick=async()=>{try{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});$('status').textContent='Reloading conversation…';$('refresh').disabled=true;await chrome.tabs.reload(tab.id);window.close();}catch(e){$('status').textContent='Reload failed';$('refresh').disabled=false;}};
$('save').onclick=async()=>{if(Number.isInteger(tabId)&&$('budget').checkValidity()){await chrome.runtime.sendMessage({type:'CWM_BUDGET',tabId,budget:Number($('budget').value)});await render();}};
render();