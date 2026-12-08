const test=require('node:test'),assert=require('node:assert/strict');
require('../generation-observer.js');
test('changed assistant response triggers once after quiet period without stop button',()=>{
 let time=0;const events=[],observe=cwmGenerationObserver({notify:id=>events.push(id),now:()=>time});
 const tick=(t,signature,busy=false,chatId='a')=>{time=t;observe({chatId,signature,busy});};
 tick(0,'old');tick(100,'new');tick(3000,'new');assert.deepEqual(events,[]);
 tick(3700,'new');tick(8000,'new');assert.deepEqual(events,['a']);
});
test('busy state suppresses refresh; chat switch resets pending changes',()=>{
 let time=0;const events=[],observe=cwmGenerationObserver({notify:id=>events.push(id),now:()=>time});
 const tick=(t,signature,busy=false,chatId='a')=>{time=t;observe({chatId,signature,busy});};
 tick(0,'old');tick(100,'new',true);tick(5000,'new',true);tick(6000,'new');tick(9500,'new');assert.deepEqual(events,['a']);
 tick(9600,'another');tick(9700,'other',false,'b');tick(15000,'other',false,'b');assert.deepEqual(events,['a']);
});