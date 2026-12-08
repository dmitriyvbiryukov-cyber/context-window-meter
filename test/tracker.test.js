const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const projectRoot = path.resolve(__dirname, '..');

function runScript(filename, globals) {
  const source = fs.readFileSync(path.join(projectRoot, filename), 'utf8');
  // Match manifest injection order and provide browser APIs in one VM realm.
  globals.window.addEventListener ??= () => {};
  Object.assign(globals, {
    URL, TextEncoder, TextDecoder,
    location: { origin: 'https://chatgpt.com', href: 'https://chatgpt.com/' }
  });
  const context = vm.createContext(globals);
  vm.runInContext(fs.readFileSync(path.join(projectRoot, 'estimate.js'), 'utf8'), context, {filename: 'estimate.js'});
  vm.runInContext(source, context, { filename });
}

function waitForStreams() {
  return new Promise(resolve => setTimeout(resolve, 20));
}

test('uses native popup without injected CSS',()=>{const m=JSON.parse(fs.readFileSync(path.join(projectRoot,'manifest.json'),'utf8'));assert.equal(m.action.default_popup,'popup.html');assert.ok(m.content_scripts.every(s=>!s.css));});

test('parses the conversation detail JSON response instead of resume SSE', async () => {
  const responseBody = fs.readFileSync(
    path.join(projectRoot, 'test', 'fixtures', 'conversation-sample.json'),
    'utf8'
  );
  const updates = [];
  const window = {
    fetch: async () => new Response(responseBody, {
      headers: { 'content-type': 'application/json' }
    }),
    postMessage(message) {
      if (message.type === 'CHATGPT_TOKEN_USAGE_UPDATE') updates.push(message.data);
    }
  };
  window.window = window;

  runScript('page_script.js', {
    window,
    Response,
    TextDecoder,
    console: { log() {}, error() {} }
  });

  await window.fetch('https://chatgpt.com/backend-api/f/conversation/resume');
  await waitForStreams();
  assert.equal(updates.length, 0, 'resume responses should be ignored');

  await window.fetch('https://chatgpt.com/backend-api/conversation/6a5e4247-f128-83eb-a52b-e956275dcc0d');
  await waitForStreams();

  const usage = updates.at(-1);
  assert.ok(usage, 'expected a token usage update');
  assert.equal(usage.modelSlug, 'gpt-5-6-thinking');
  assert.ok(usage.breakdown.user > 0, 'expected user content');
  assert.ok(usage.breakdown.assistant > 0, 'expected assistant content');
  assert.equal(typeof usage.breakdown.system, 'number');
  assert.ok(usage.breakdown.tool > 0, 'expected tool content');
  assert.ok(usage.breakdown.thought > 0, 'expected reasoning content');
  assert.equal(usage.limit, 128000, 'default working budget, not model capacity');

  const before = updates.length;
  await window.fetch('https://chatgpt.com/backend-api/conversations/6a5e4247-f128-83eb-a52b-e956275dcc0d');
  await waitForStreams();
  assert.equal(updates.length, before + 1, 'plural endpoint must be parsed');
  assert.equal(updates.at(-1).totalTokens, usage.totalTokens);
});

test('counts only active-branch content across conversation JSON schemas', async () => {
  const responseBody = JSON.stringify({
    current_node: 'recap',
    default_model_slug: 'gpt-5-6-thinking',
    mapping: {
      root: { parent: null, children: ['system', 'off-path'] },
      system: {
        parent: 'root',
        children: ['profile'],
        message: { author: { role: 'system' }, content: { content_type: 'text', parts: ['system context'] } }
      },
      profile: {
        parent: 'system',
        children: ['recap'],
        message: {
          author: { role: 'user' },
          content: {
            content_type: 'user_editable_context',
            user_instructions: 'user instructions',
            user_profile: 'user profile'
          }
        }
      },
      recap: {
        parent: 'profile',
        children: [],
        message: {
          author: { role: 'assistant' },
          content: { content_type: 'reasoning_recap', content: 'reasoning recap' },
          metadata: { model_slug: 'gpt-5-6-thinking' }
        }
      },
      'off-path': {
        parent: 'root',
        children: [],
        message: {
          author: { role: 'assistant' },
          content: { content_type: 'text', parts: ['must not be counted'] }
        }
      }
    }
  });
  const updates = [];
  const window = {
    fetch: async () => new Response(responseBody, {
      headers: { 'content-type': 'application/json' }
    }),
    postMessage(message) {
      if (message.type === 'CHATGPT_TOKEN_USAGE_UPDATE') updates.push(message.data);
    }
  };
  window.window = window;

  runScript('page_script.js', {
    window,
    Response,
    TextDecoder,
    console: { log() {}, error() {} }
  });

  await window.fetch('https://chatgpt.com/backend-api/conversation/conversation-id');
  await waitForStreams();

  const usage = updates.at(-1);
  assert.ok(usage.breakdown.system > 0);
  assert.ok(usage.breakdown.user > 0);
  assert.ok(usage.breakdown.thought > 0);
  assert.equal(usage.breakdown.assistant, 0);
});

test('bridge does not create page UI',()=>{const source=fs.readFileSync(path.join(projectRoot,'content.js'),'utf8');assert.doesNotMatch(source,/createElement|appendChild|innerHTML/);});

test('unsupported schema reports structural metadata without message values',async()=>{const events=[];const window={fetch:async()=>new Response(JSON.stringify({sectioned_conversation:{sections:[{messages:[{content:{text:'PRIVATE_MESSAGE_SENTINEL'}}]}]}})),postMessage:m=>events.push(m)};runScript('page_script.js',{window,Response,console:{log(){},error(){}}});await window.fetch('https://chatgpt.com/backend-api/conversations/example');await waitForStreams();const d=events.find(e=>e.stage==='Unsupported JSON schema');assert.ok(d);assert.ok(d.keys.some(k=>k.includes('.messages')));assert.doesNotMatch(JSON.stringify(d),/PRIVATE_MESSAGE_SENTINEL/);});
