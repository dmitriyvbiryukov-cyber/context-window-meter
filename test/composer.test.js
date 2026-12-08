const test=require('node:test'),assert=require('node:assert/strict');require('../composer.js');
function fake(){const doc={defaultView:{getComputedStyle:()=>({visibility:'visible'})}};const el={ownerDocument:doc,getClientRects:()=>[{}],getAttribute:()=>null};return {doc,el};}
test('primary editor takes precedence over generic textboxes',()=>{const {doc,el}=fake();doc.querySelectorAll=s=>s==='iframe'?[]:s.startsWith('#prompt-textarea')?[el]:[el,{}];assert.equal(cwmFindComposer(doc),el);});
test('ambiguous primary editor is rejected',()=>{const {doc,el}=fake();doc.querySelectorAll=s=>s==='iframe'?[]:[el,{...el}];assert.equal(cwmFindComposer(doc),null);});
