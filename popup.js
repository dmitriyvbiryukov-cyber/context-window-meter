const $=id=>document.getElementById(id);
let tabId,path,s,lang,failedTemplate='',loading=false,busy=false;
const t=k=>cwmT(lang,k);
// Presentation mapping only: shared metric calculation and toolbar badge colors remain unchanged.
const displayColor=color=>({'#15803d':'var(--accent)','#b7791f':'var(--warning)','#b91c1c':'var(--danger)'})[color]||'var(--muted)';
function showTab(detail){$('overview').hidden=detail;$('details').hidden=!detail;$('overviewTab').setAttribute('aria-selected',String(!detail));$('detailsTab').setAttribute('aria-selected',String(detail));}
$('overviewTab').onclick=()=>showTab(false);$('detailsTab').onclick=()=>showTab(true);
function error(message,template=''){failedTemplate=template;$('notice').textContent=message;$('errorBox').hidden=false;$('copy').hidden=!template;}
function clearError(){$('errorBox').hidden=true;failedTemplate='';}
async function render(){
 if(busy)return;busy=true;
 try{
 s=await cwmSettings();lang=cwmLanguage(s);cwmTranslate(lang);cwmTheme(s);$('mode').value=s.mode;
 const fmt=n=>n.toLocaleString(lang==='ru'?'ru-RU':'en-US');
 $('thresholds').textContent=t('summary')+': '+s.warning+'% · '+t('handoff')+': '+s.handoff+'%';
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true});tabId=tab.id;
 const r=await chrome.tabs.sendMessage(tabId,{type:'CWM_GET'});path=r.path;
 const d=r.data,m=cwmMetric(s,d),load=r.load||{};
 loading=load.status==='loading';$('load').textContent=t(loading?'stopLoad':load.status==='paused'?'loadMore':'loadAll');$('load').disabled=!loading&&(!d||d.complete);
 $('loadStatus').hidden=!load.status||load.status==='idle';
 $('loadStatus').textContent=t('load'+({loading:'Loading',paused:'Paused',complete:'Complete',error:'Error',unavailable:'Unavailable'}[load.status]||'Idle'))+(load.pages?' · '+load.pages:'')+(load.reason&&CWM_STRINGS['reason_'+load.reason]?' · '+t('reason_'+load.reason):'');
 $('loadStatus').className=load.status==='error'?'note load-error':'note';
 $('status').textContent=t(r.stale?'refreshStale':d?(d.complete?'completeShort':'partialShort'):'waiting');$('status').title=t(d?(d.complete?'complete':'partial'):'waiting');
 $('model').textContent=d?.modelSlug||'';
 for(const k of ['dialogue','all']){const v=cwmMetric({...s,mode:k},d);$(k+'Total').textContent=v?fmt(v.n):'?';$(k+'Pct').textContent=v?(d.complete?'':'~')+fmt(Math.round(v.pct*10)/10)+'%':'?';$(k+'Fill').style.width=v?Math.min(100,v.pct)+'%':'0%';$(k+'Fill').style.background=displayColor(v?.color);}
 const ref=d?cwmReference(s,d.modelSlug):null;
 $('budgetLine').textContent=m?t('budget')+': '+fmt(m.budget)+(ref?.total?' · '+t('totalWindow')+': '+fmt(ref.total):''):t('unknown');
 $('budgetLine').title=t('referenceHelp');
 $('recommend').textContent=m?t(m.pct>=s.handoff?'critical':m.pct>=s.warning?'warn':'normal'):'';$('recommend').style.color=m?displayColor(m.color):'';
 $('roles').replaceChildren();if(d)for(const [k,v] of Object.entries(d.breakdown)){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=t(k)+' ⓘ';dt.title=t('help_'+k);dd.textContent=fmt(v);dd.title=t('help_'+k);$('roles').append(dt,dd);}
 $('age').textContent=d?fmt(d.messageCount)+' '+t('messages')+' · '+new Date(d.updatedAt).toLocaleTimeString(lang):'';
 await chrome.action.setBadgeText({tabId,text:m?.badge||'?'});await chrome.action.setBadgeBackgroundColor({tabId,color:m?.color||'#64748b'});
 }catch{path=null;$('status').textContent=t('unavailable');for(const k of ['dialogue','all']){$(k+'Total').textContent='?';$(k+'Pct').textContent='?';$(k+'Fill').style.width='0%';}$('budgetLine').textContent=t('unknown');$('model').textContent='';$('roles').replaceChildren();$('recommend').textContent='';$('age').textContent='';$('load').disabled=true;}finally{busy=false;}
}
$('mode').onchange=async()=>{const settings=await cwmSettings();await chrome.storage.local.set({settings:{...settings,mode:$('mode').value}});await render();};
$('refresh').onclick=async()=>{try{clearError();const r=await chrome.tabs.sendMessage(tabId,{type:'CWM_REFRESH',path});if(!r.ok)throw Error();await render();}catch{error(t('refreshStale'));}};$('options').onclick=()=>chrome.runtime.openOptionsPage();
$('load').onclick=async()=>{try{clearError();const r=await chrome.tabs.sendMessage(tabId,{type:'CWM_LOAD',path,action:loading?'stop':'start'});if(!r.ok)throw Error();await render();}catch{error(t('loadUnavailable'));}};
async function insert(key){
 let template='';
 try{clearError();const settings=await cwmSettings();template=settings[key];const r=await chrome.tabs.sendMessage(tabId,{type:'CWM_INSERT',path,text:template});if(r.ok)window.close();else error(t({'Template already present':'duplicate','Composer unavailable or ambiguous':'composer','Chat changed or invalid template':'changed'}[r.error]||'insertError'),template);}
 catch{error(t('insertError'),template);}
}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(failedTemplate);$('notice').textContent=t('copied');$('copy').hidden=true;}catch{$('notice').textContent=t('copyFailed');}};
$('summary').onclick=()=>insert('summary');$('handoff').onclick=()=>insert('handoffPrompt');
render();setInterval(()=>{if(!document.hidden)render();},1200);