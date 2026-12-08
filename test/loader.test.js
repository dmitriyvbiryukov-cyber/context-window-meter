const test=require('node:test'),assert=require('node:assert/strict');
require('../history-loader.js');
function fixture({pages=3,limits={},status=200}={}){
 const state={id:'chat-a',cursor:'c0',complete:false},reports=[],urls=[];
 const loader=cwmCreateLoader({getState:()=>state,getChat:()=>state.id,origin:'https://chatgpt.com',limits:{pauseMs:0,...limits},notify:r=>reports.push(r),fetchPage:async url=>{urls.push(url.href);return new Response(JSON.stringify({messages:[{id:'m'+urls.length}],page_info:{has_previous_page:urls.length<pages,start_cursor:'c'+urls.length}}),{status});},ingest(j){state.complete=!j.page_info.has_previous_page;state.cursor=state.complete?null:j.page_info.start_cursor;return true;}});
 return {state,reports,urls,loader};
}
test('manual loader does not fetch until explicitly started; pages are sequential',async()=>{const f=fixture();assert.equal(f.urls.length,0);await f.loader.start();assert.equal(f.urls.length,3);assert.equal(f.reports.at(-1).status,'complete');for(const u of f.urls)assert.equal(new URL(u).pathname,'/backend-api/conversations/chat-a/messages');});
test('manual loader caps pages and can resume',async()=>{const f=fixture({pages:4,limits:{pages:2}});await f.loader.start();assert.equal(f.urls.length,2);assert.equal(f.reports.at(-1).status,'paused');await f.loader.start();assert.equal(f.urls.length,4);assert.equal(f.reports.at(-1).status,'complete');});
test('429 stops without automatic retries',async()=>{const f=fixture({status:429});await f.loader.start();assert.equal(f.urls.length,1);assert.equal(f.reports.at(-1).reason,'rate');});
test('response byte cap stops collection',async()=>{const f=fixture({limits:{bytes:5}});await f.loader.start();assert.equal(f.reports.at(-1).reason,'size');});
