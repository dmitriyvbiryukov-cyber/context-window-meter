const $=id=>document.getElementById(id);
let lang='en',base,observed=[];
const templateKeys=['summary','handoffPrompt'];
const t=k=>cwmT(lang,k);
function row(model='',budget=''){
 const r=document.createElement('div');r.className='modelrow';
 const name=document.createElement('input');name.value=model;name.placeholder=t('model');name.setAttribute('aria-label',t('model'));
 const n=document.createElement('input');n.type='number';n.min=1000;n.max=10000000;n.value=budget;n.placeholder=t('modelBudget');n.title=t('modelBudget');n.setAttribute('aria-label',t('modelBudget'));
 const del=document.createElement('button');del.textContent=t('remove');del.onclick=()=>{r.remove();$('noModels').hidden=$('models').children.length>0;}
 r.append(name,n,del);$('models').append(r);$('noModels').hidden=true;
}
function references(){
 const plan=$('plan').value,root=$('references');root.replaceChildren();
 const refs=CWM_REFERENCE.totals[plan];if(!refs)return;
 for(const mode of ['instant','thinking']){
 const line=document.createElement('p');line.className='note';
 const fmt=v=>v==null?t('unknownLimit'):v.toLocaleString(lang);
 line.textContent=(mode==='instant'?'Instant':'Thinking')+' · '+t('totalWindow')+': '+fmt(refs[mode])+' · '+t('suggestedBudget')+': '+fmt(CWM_REFERENCE.budgets[plan]?.[mode]);root.append(line);
 }
}
function translate(){lang=cwmLanguage({locale:$('locale').value});cwmTranslate(lang);cwmTheme({theme:$('theme').value});references();for(const r of $('models').children){r.children[0].placeholder=t('model');r.children[1].placeholder=t('modelBudget');r.children[1].title=t('modelBudget');r.children[2].textContent=t('remove');}}
function fill(s){for(const k of ['budget','warning','handoff','locale','theme','plan'])$(k).value=s[k];$('useReference').checked=s.useReference!==false;for(const k of templateKeys)$(k).value=cwmIsFactoryTemplate(k,s[k])?cwmFactoryTemplate(k,s.locale):s[k];translate();$('models').replaceChildren();$('noModels').hidden=false;for(const k of new Set([...Object.keys(s.models),...observed]))row(k,s.models[k]??'');}
(async()=>{base=await cwmSettings();const x=await chrome.storage.local.get('observedModels');observed=Array.isArray(x.observedModels)?x.observedModels:[];fill(base);})();
$('locale').onchange=()=>{for(const k of templateKeys)if(cwmIsFactoryTemplate(k,$(k).value))$(k).value=cwmFactoryTemplate(k,$('locale').value);translate();};$('theme').onchange=translate;$('plan').onchange=references;$('add').onclick=()=>row();
for(const k of templateKeys)$('reset_'+k).onclick=()=>{$(k).value=cwmFactoryTemplate(k,$('locale').value);};
$('reset').onclick=()=>{fill({...CWM_DEFAULTS,locale:$('locale').value});$('status').textContent=t('resetNotice');};
$('save').onclick=async()=>{
 try{
 const models=Object.create(null),seen=new Set(),valid=n=>Number.isSafeInteger(n)&&n>=1000&&n<=10000000;
 for(const r of $('models').children){const k=r.children[0].value.trim(),v=r.children[1].value;if(!k&&!v)continue;if(!k||k.length>100||seen.has(k)||v&&!valid(Number(v)))throw Error();seen.add(k);if(v)models[k]=Number(v);}
 const s={...(await cwmSettings()),budget:Number($('budget').value),warning:Number($('warning').value),handoff:Number($('handoff').value),models,plan:$('plan').value,useReference:$('useReference').checked,locale:$('locale').value,theme:$('theme').value,summary:$('summary').value,handoffPrompt:$('handoffPrompt').value};
 if(!valid(s.budget)||!Number.isInteger(s.warning)||!Number.isInteger(s.handoff)||s.warning<1||s.handoff>100||s.warning>=s.handoff||[s.summary,s.handoffPrompt].some(v=>!v.trim()||v.length>50000))throw Error();
 for(const k of templateKeys)if(cwmIsFactoryTemplate(k,s[k]))delete s[k];
 await chrome.storage.local.set({settings:s});$('status').textContent=t('saved');
 }catch{$('status').textContent=t('invalid');}
};