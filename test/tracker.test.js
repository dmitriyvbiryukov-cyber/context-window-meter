const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function harness(pages){
 const events=[],requests=[],listeners={},location={origin:'https://chatgpt.com',pathname:'/c/chat-a',href:'https://chatgpt.com/c/chat-a'};
 const window={fetch:async input=>{requests.push(typeof input==='string'?input:input.url);return new Response(JSON.stringify(pages.shift()));},postMessage:m=>events.push(m),addEventListener:(type,fn)=>{listeners[type]=fn;}};
 const ctx=vm.createContext({window,location,URL,Response,TextEncoder,TextDecoder,Request,AbortController,setTimeout,clearTimeout});
 vm.runInContext(src('estimate.js'),ctx);vm.runInContext(src('history-loader.js'),ctx);vm.runInContext(src('page_script.js'),ctx);
 return {events,location,requests,done(){listeners.message({source:window,origin:location.origin,data:{type:'CWM_RESPONSE_DONE',chatId:location.pathname.split('/').at(-1)}});},async get(s=''){await window.fetch('/backend-api/conversations/'+location.pathname.split('/').at(-1)+s);await new Promise(r=>setTimeout(r,25));return events.at(-1)?.data;}};
}
const m=(id,role='user')=>({id,author:{role},content:{parts:['Пример сообщения']}});
test('flat pages are deduplicated and completeness follows server cursor',async()=>{
 const h=harness([{messages:[m('b')],default_model_slug:'unknown-new',page_info:{has_previous_page:true,start_cursor:'b'}},{messages:[m('a'),m('b')],page_info:{has_previous_page:false}}]);
 const first=await h.get();assert.equal(first.complete,false);assert.equal(first.messageCount,1);
 const second=await h.get('/messages?before=b');assert.equal(second.complete,true);assert.equal(second.messageCount,2);assert.equal(second.totalTokens,first.totalTokens*2);assert.equal(second.modelSlug,'unknown-new');
});
test('legacy mapping follows selected branch',async()=>{
 const h=harness([{current_node:'b',mapping:{a:{parent:null,message:m('a')},b:{parent:'a',message:m('b','assistant')},c:{parent:'a',message:m('c')}}}]);
 const d=await h.get();assert.equal(d.complete,true);assert.equal(d.messageCount,2);assert.ok(d.breakdown.assistant>0);
});
test('late response for previous chat is discarded',async()=>{
 const h=harness([{messages:[m('a')],page_info:{has_previous_page:false}}]);const promise=h.get();h.location.pathname='/c/chat-b';await promise;assert.equal(h.events.length,0);
});
test('no text is posted across worlds',async()=>{
 const h=harness([{messages:[m('a')],page_info:{has_previous_page:false}}]);const d=await h.get();assert.ok(d?.totalTokens>0);assert.doesNotMatch(JSON.stringify(h.events),/Пример сообщения/);
});
test('native popup and local settings',()=>{const m=JSON.parse(src('manifest.json'));assert.equal(m.action.default_popup,'popup.html');assert.equal(m.options_page,'options.html');assert.deepEqual(m.permissions,['storage']);assert.ok(m.content_scripts.every(s=>!s.css));});
test('first response after switching chats is accepted',async()=>{
 const h=harness([{messages:[m('a')],page_info:{has_previous_page:false}},{messages:[m('b')],page_info:{has_previous_page:false}}]);
 assert.ok((await h.get()).totalTokens>0);
 h.location.pathname='/c/chat-b';h.location.href='https://chatgpt.com/c/chat-b';
 const d=await h.get();assert.equal(h.events.at(-1).chatId,'chat-b');assert.equal(d.messageCount,1);
});

test('post-response refresh keeps older pages for an overlapping appended tail',async()=>{const h=harness([{current_node:'b',messages:[m('b')],page_info:{has_previous_page:true,start_cursor:'b'}},{messages:[m('a')],page_info:{has_previous_page:false}},{current_node:'c',messages:[m('b'),m('c','assistant')],page_info:{has_previous_page:true,start_cursor:'b'}}]);await h.get();await h.get('/messages?before=b');h.done();await new Promise(r=>setTimeout(r,1750));const d=h.events.at(-1).data;assert.equal(d.messageCount,3);assert.equal(d.complete,true);assert.equal(h.requests.length,3);});

test('refresh preserves old pages when current_node is absent but ordered tail overlaps',async()=>{const h=harness([{messages:[m('b'),m('c'),m('d')],page_info:{has_previous_page:true,start_cursor:'b'}},{messages:[m('a')],page_info:{has_previous_page:false}},{messages:[m('c'),m('d'),m('e','assistant')],page_info:{has_previous_page:true,start_cursor:'c'}}]);await h.get();await h.get('/messages?before=b');h.done();await new Promise(r=>setTimeout(r,1750));const d=h.events.at(-1).data;assert.equal(d.messageCount,5);assert.equal(d.complete,true);});
test('refresh does not union a disjoint tail',async()=>{const h=harness([{messages:[m('a'),m('b')],page_info:{has_previous_page:false}},{messages:[m('x'),m('y'),m('z')],page_info:{has_previous_page:true,start_cursor:'x'}}]);await h.get();h.done();await new Promise(r=>setTimeout(r,1750));const d=h.events.at(-1).data;assert.equal(d.messageCount,3);assert.equal(d.complete,false);});
