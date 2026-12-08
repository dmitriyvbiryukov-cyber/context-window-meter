/* Resolve the primary editor without touching unrelated fields. */
globalThis.cwmFindComposer=function(doc){
 const tiers=[
  '#prompt-textarea[contenteditable="true"],textarea#prompt-textarea,#prompt-textarea [contenteditable="true"],#prompt-textarea textarea',
  '[data-testid="composer"] [contenteditable="true"],[data-testid="composer"] textarea,[data-testid="composer-input"][contenteditable="true"],textarea[data-testid="composer-input"]',
  'form [contenteditable="true"][role="textbox"],form textarea[name="prompt"],[contenteditable="true"][data-placeholder],textarea[name="prompt"]'
 ];
 function visible(el){try{return !!el.getClientRects().length&&!el.disabled&&!el.readOnly&&el.getAttribute('aria-disabled')!=='true'&&el.ownerDocument.defaultView.getComputedStyle(el).visibility!=='hidden';}catch{return false;}}
 const docs=[doc];
 for(const d of docs){if(docs.length>=8)break;for(const frame of d.querySelectorAll('iframe')){try{if(frame.contentDocument&&!docs.includes(frame.contentDocument))docs.push(frame.contentDocument);}catch{}if(docs.length>=8)break;}}
 for(const selector of tiers){
  const matches=[...new Set(docs.flatMap(d=>Array.from(d.querySelectorAll(selector)).filter(visible)))];
  if(matches.length===1)return matches[0];if(matches.length>1)return null;
 }
 return null;
};
globalThis.cwmInsertTemplate=function(el,text){
 const doc=el.ownerDocument,win=doc.defaultView,isTextarea=el instanceof win.HTMLTextAreaElement;
 const old=isTextarea?el.value:(el.innerText??el.textContent??'');
 if(old.includes(text))return {ok:false,error:'Template already present'};
 const addition=(old?'\n\n---\n\n':'')+text;
 el.focus();
 if(isTextarea){
  Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype,'value').set.call(el,old+addition);
  el.dispatchEvent(new win.Event('input',{bubbles:true}));
 }else{
  const range=doc.createRange();range.selectNodeContents(el);range.collapse(false);
  const sel=win.getSelection();if(!sel)return {ok:false,error:'Insertion not supported; copy template instead'};
  sel.removeAllRanges();sel.addRange(range);
  if(!doc.execCommand('insertText',false,addition))return {ok:false,error:'Insertion not supported; copy template instead'};
 }
 return {ok:true};
};