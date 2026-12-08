const $=id=>document.getElementById(id);
function fill(s){for(const k of ['budget','warning','handoff','summary','handoffPrompt'])$(k).value=s[k];$('models').value=JSON.stringify(s.models,null,2);}
cwmSettings().then(fill);
$('reset').onclick=()=>{fill(CWM_DEFAULTS);$('status').textContent='Defaults loaded. Save to apply.';};
$('save').onclick=async()=>{
 try{
  const s={budget:Number($('budget').value),warning:Number($('warning').value),handoff:Number($('handoff').value),models:JSON.parse($('models').value),summary:$('summary').value,handoffPrompt:$('handoffPrompt').value};
  const valid=n=>Number.isSafeInteger(n)&&n>=1000&&n<=10000000;
  if(!valid(s.budget)||!Number.isInteger(s.warning)||!Number.isInteger(s.handoff)||s.warning<1||s.handoff>100||s.warning>=s.handoff||!s.models||Array.isArray(s.models)||typeof s.models!=='object'||Object.entries(s.models).some(([k,v])=>!k||k.length>100||!valid(v))||[s.summary,s.handoffPrompt].some(v=>!v.trim()||v.length>50000))throw Error('Invalid budget, thresholds, model registry or template');
  await chrome.storage.local.set({settings:s});$('status').textContent='Saved locally. Open popup to apply badge settings.';
 }catch(e){$('status').textContent=e.message;}
};