const $=id=>document.getElementById(id);
let tabId,path,s,lang;
const t=k=>cwmT(lang,k);
async function render(){
 s=await cwmSettings();lang=cwmLanguage(s);cwmTranslate(lang);cwmTheme(s);$('mode').value=s.mode;
 const fmt=n=>n.toLocaleString(lang==='ru'?'ru-RU':'en-US');
 $('thresholds').textContent=t('summary')+': '+s.warning+'% · '+t('handoff')+': '+s.handoff+'%';
 try{
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true});tabId=tab.id;
 const r=await chrome.tabs.sendMessage(tabId,{type:'CWM_GET'});path=r.path;
 const d=r.data,m=cwmMetric(s,d);
 $('status').textContent=t(d?(d.complete?'complete':'partial'):'waiting');
 $('model').textContent=d?.modelSlug||'';
 for(const k of ['dialogue','all']){const v=cwmMetric({...s,mode:k},d);$(k+'Total').textContent=v?fmt(v.n):'?';$(k+'Pct').textContent=v?(d.complete?'':'~')+fmt(Math.round(v.pct*10)/10)+'%':'?';$(k+'Fill').style.width=v?Math.min(100,v.pct)+'%':'0%';$(k+'Fill').style.background=v?.color||'#64748b';}
 $('budgetLine').textContent=m?t('tokens')+' · '+t('budget')+': '+fmt(m.budget):t('unknown');
 $('recommend').textContent=m?t(m.pct>=s.handoff?'critical':m.pct>=s.warning?'warn':'normal'):'';
 $('roles').replaceChildren();if(d)for(const [k,v] of Object.entries(d.breakdown)){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=t(k)+' ⓘ';dt.title=t('help_'+k);dd.textContent=fmt(v);dd.title=t('help_'+k);$('roles').append(dt,dd);}
 $('age').textContent=d?fmt(d.messageCount)+' '+t('messages')+' · '+new Date(d.updatedAt).toLocaleTimeString(lang):'';
 await chrome.action.setBadgeText({tabId,text:m?.badge||'?'});
 await chrome.action.setBadgeBackgroundColor({tabId,color:m?.color||'#64748b'});
 }catch{path=null;$('status').textContent=t('unavailable');for(const k of ['dialogue','all']){$(k+'Total').textContent='?';$(k+'Pct').textContent='?';$(k+'Fill').style.width='0%';}$('budgetLine').textContent=t('unknown');$('model').textContent='';$('roles').replaceChildren();$('recommend').textContent='';$('age').textContent='';}
}
$('mode').onchange=async()=>{const settings=await cwmSettings();await chrome.storage.local.set({settings:{...settings,mode:$('mode').value}});await render();};
$('refresh').onclick=render;$('options').onclick=()=>chrome.runtime.openOptionsPage();
async function insert(key){
 try{const settings=await cwmSettings();const r=await chrome.tabs.sendMessage(tabId,{type:'CWM_INSERT',path,text:settings[key]});if(r.ok)window.close();else $('notice').textContent=t({'Template already present':'duplicate','Composer unavailable or ambiguous':'composer','Chat changed or invalid template':'changed'}[r.error]||'insertError');}
 catch{$('notice').textContent=t('insertError');}
}
$('summary').onclick=()=>insert('summary');$('handoff').onclick=()=>insert('handoffPrompt');render();