(function () {
  if (window.__chatgpt_token_tracker_injected) return;
  window.__chatgpt_token_tracker_injected = true;

  console.log('[ChatGPT Token Tracker] Injected into MAIN world context.');

  // No verified ChatGPT context capacities: use an explicitly configured budget.
  let budget = 128000; // illustrative default, not a measured model limit
  let lastSnapshot = null;
  window.addEventListener('message', event => {
    if (event.source !== window || event.origin !== location.origin ||
        event.data?.type !== 'CWM_BUDGET') return;
    const value = event.data.budget;
    if (!Number.isSafeInteger(value) || value < 1000 || value > 10000000) return;
    budget = value;
    if (lastSnapshot) dispatchTokenUpdate(lastSnapshot.textByRole, lastSnapshot.modelSlug);
  });

  const estimateTokens = globalThis.__cwmEstimate;

  function getContextLimit() { return budget; }

  function dispatchTokenUpdate(textByRole, modelSlug) {
    lastSnapshot = {textByRole, modelSlug};
    let totalTokens = 0;
    const breakdown = {};

    for (const [role, text] of Object.entries(textByRole)) {
      const tokens = estimateTokens(text);
      breakdown[role] = tokens;
      totalTokens += tokens;
    }

    if (totalTokens === 0) { diagnostic('No countable text in JSON'); return; }

    const limit = getContextLimit(modelSlug);
    const percentage = Math.min(100, (totalTokens / limit) * 100);

    console.log(`[ChatGPT Token Tracker] Validated Token Count: ${totalTokens} tokens (${percentage.toFixed(1)}%) for ${modelSlug}`);

    window.postMessage(
      {
        type: 'CHATGPT_TOKEN_USAGE_UPDATE',
        data: {
          totalTokens,
          limit,
          percentage: parseFloat(percentage.toFixed(2)),
          modelSlug,
          breakdown,
          charCount: Object.values(textByRole).reduce((a, b) => a + b.length, 0),
          updatedAt: new Date().toISOString(), source: 'Conversation JSON / estimate'
        }
      },
      location.origin
    );
  }

  function extractContentText(content) {
    if (!content || typeof content !== 'object') return '';

    const text = [];
    const appendValue = value => {
      if (typeof value === 'string') text.push(value);
      else if (value && typeof value === 'object') text.push(JSON.stringify(value));
    };

    if (Array.isArray(content.parts)) content.parts.forEach(appendValue);
    appendValue(content.text);
    appendValue(content.result);
    appendValue(content.content);
    appendValue(content.summary);
    appendValue(content.model_set_context);
    appendValue(content.structured_context);
    appendValue(content.repo_summary);
    appendValue(content.repository);
    appendValue(content.user_instructions);
    appendValue(content.user_profile);

    if (Array.isArray(content.thoughts)) {
      for (const thought of content.thoughts) {
        if (typeof thought === 'string') {
          text.push(thought);
          continue;
        }
        if (!thought || typeof thought !== 'object') continue;
        appendValue(thought.summary);
        appendValue(thought.content);
        if (Array.isArray(thought.chunks)) thought.chunks.forEach(appendValue);
      }
    }

    return text.join('\n');
  }

  function getMessageRole(message) {
    const contentType = message.content?.content_type;
    if (contentType === 'thoughts' || contentType === 'reasoning_recap') return 'thought';
    if (contentType === 'model_editable_context') return 'system';

    const role = message.author?.role || 'assistant';
    if (role === 'tool' || role === 'system' || role === 'user') return role;
    return 'assistant';
  }

  function getMessageModelSlug(message) {
    return message.metadata?.model_slug ||
      message.metadata?.resolved_model_slug ||
      message.metadata?.default_model_slug ||
      null;
  }

  // Structural metadata only: no values, dynamic IDs, or arbitrary property names.
  function describeShape(root) {
    const allowed = new Set(('sectioned_conversation sections section messages message turns turn items nodes mapping current_node parent children author role content content_type parts text data conversation history entries groups blocks payload metadata id type value selected active branch branches current active_branch conversation_mapping message_mapping message_ids turn_ids section_ids root root_id current_node_id messages_by_id nodes_by_id conversation_nodes start end next previous pagination cursor has_more').split(' '));
    const lines = [];
    function visit(value, path, depth) {
      if (lines.length >= 100 || depth > 7) return;
      const type = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
      lines.push(path + ': ' + type + (type === 'array' ? '[' + value.length + ']' : type === 'object' ? '(' + Object.keys(value).length + ')' : ''));
      if (type === 'array') {
        for (const i of [...new Set([0,1,value.length-1])]) if (i>=0 && i<value.length) visit(value[i],path+'['+i+']',depth+1);
      } else if (type === 'object') {
        const keys=Object.keys(value);
        for (const k of keys.filter(k=>allowed.has(k))) visit(value[k],path+'.'+k,depth+1);
        const unknown=keys.filter(k=>!allowed.has(k));
        if(unknown.length) {
          lines.push(path+'.<other>: '+unknown.length+' keys');
          visit(value[unknown[0]],path+'.<sample>',depth+1);
        }
      }
    }
    visit(root.sectioned_conversation,'sectioned_conversation',0);
    return lines.slice(0,100);
  }

  function processJsonMapping(jsonObj) {
    if (!jsonObj || typeof jsonObj !== 'object') return;
    const mapping = jsonObj.mapping;
    if (!mapping || typeof mapping !== 'object') { diagnostic('Unsupported JSON schema', describeShape(jsonObj)); return; }

    let modelSlug = jsonObj.default_model_slug || 'unknown';
    const textByRole = {
      user: '',
      assistant: '',
      system: '',
      tool: '',
      thought: ''
    };

    const activeNodes = [];
    const visitedNodeIds = new Set();
    let nodeId = jsonObj.current_node;

    while (nodeId && !visitedNodeIds.has(nodeId)) {
      const node = mapping[nodeId];
      if (!node) break;
      activeNodes.push(node);
      visitedNodeIds.add(nodeId);
      nodeId = node.parent;
    }

    if (activeNodes.length > 0) activeNodes.reverse();
    else activeNodes.push(...Object.values(mapping));

    for (const node of activeNodes) {
      const msg = node.message;
      if (!msg) continue;

      const targetRole = getMessageRole(msg);
      const messageModelSlug = getMessageModelSlug(msg);
      if (messageModelSlug) modelSlug = messageModelSlug;

      textByRole[targetRole] += extractContentText(msg.content);
    }

    dispatchTokenUpdate(textByRole, modelSlug);
  }

  function processStreamText(fullText) {
    let modelSlug = lastSnapshot?.modelSlug || 'unknown';
    const textByRole = {
      user: '',
      assistant: '',
      system: '',
      tool: '',
      thought: ''
    };

    const uniqueMessages = new Set();
    const blocks = fullText.split(/\r?\n\r?\n/);

    for (const blockStr of blocks) {
      const lines = blockStr.split(/\r?\n/).filter(l => !l.startsWith(':'));
      if (!lines.length) continue;

      const dataLines = [];
      for (const line of lines) {
        if (line.startsWith('event:')) continue;
        if (line.startsWith('data: ')) {
          dataLines.push(line.slice(6));
        } else if (line.startsWith('data:')) {
          dataLines.push(line.slice(5));
        } else {
          dataLines.push(line);
        }
      }

      let rawJson = dataLines.join('\n').trim();
      if (!rawJson || rawJson === '[DONE]' || rawJson.startsWith('[DONE')) continue;

      try {
        const obj = JSON.parse(rawJson);
        if (!obj || typeof obj !== 'object') continue;

        if (obj.type === 'server_ste_metadata' && obj.metadata?.model_slug) {
          modelSlug = obj.metadata.model_slug;
        }

        if (obj.input_message) {
          const im = obj.input_message;
          const targetRole = getMessageRole(im);
          const messageModelSlug = getMessageModelSlug(im);
          if (messageModelSlug) modelSlug = messageModelSlug;
          textByRole[targetRole] += extractContentText(im.content);
        }

        const v = obj.v;
        if (v && typeof v === 'object' && v.message) {
          const msg = v.message;
          const msgId = msg.id;
          const messageModelSlug = getMessageModelSlug(msg);
          if (messageModelSlug) modelSlug = messageModelSlug;

          if (msgId && !uniqueMessages.has(msgId)) {
            uniqueMessages.add(msgId);
            const targetRole = getMessageRole(msg);
            textByRole[targetRole] += extractContentText(msg.content);
          }
        }

        const o = obj.o;
        const p = obj.p;
        if (o === 'append' && typeof v === 'string') {
          if (p === '/message/content/thoughts') {
            textByRole.thought += v;
          } else if (p === '/message/content/text' || (p && p.includes('/message/content/parts/'))) {
            textByRole.assistant += v;
          }
        } else if (o === 'append' && p === '/message/content/thoughts' && Array.isArray(v)) {
          textByRole.thought += extractContentText({ thoughts: v });
        }
      } catch (e) {
        // Skip incomplete chunk JSON
      }
    }

    // The stream only contains a delta, not the complete history.
    // Avoid claiming a full-conversation count from this partial payload.
    if (!streamBase) return;
    const merged = {};
    for (const role of Object.keys(textByRole)) merged[role] = streamBase.textByRole[role] + '\n' + textByRole[role];
    dispatchTokenUpdate(merged, modelSlug);
  }

  let streamBase = null;
  function handleStreamReader(streamReader) {
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    function read() {
      streamReader.read().then(({ done, value }) => {
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          processStreamText(buffer);
        }
        if (!done) {
          read();
        } else {
          buffer += decoder.decode();
          processStreamText(buffer);
        }
      }).catch(err => {});
    }

    read();
  }

  function shouldIntercept(url) {
    if (!url || typeof url !== 'string') return false;
    return /^(?:https?:\/\/[^/]+)?\/backend-api\/conversations?\/[^/?#]+\/?(?:[?#].*)?$/.test(url);
  }

  function diagnostic(stage, keys = []) {
    window.postMessage({type:'CWM_DIAG', stage, keys}, location.origin);
  }
  // Intercept fetch
  const originalFetch = window.fetch;
  window.fetch = async function (...args) {
    const response = await originalFetch.apply(this, args);

    try {
      const targetUrl = response.url || (typeof args[0] === 'string' ? args[0] : args[0]?.url || '');
      const parsed = new URL(targetUrl, location.href);
      if (parsed.origin !== location.origin) return response;
      if (false && parsed.pathname === '/backend-api/conversation' &&
          response.headers.get('content-type')?.includes('text/event-stream') &&
          response.body && lastSnapshot) {
        streamBase = lastSnapshot;
        handleStreamReader(response.clone().body.getReader());
      } else if (shouldIntercept(targetUrl)) {
        diagnostic('History response received');

        response.clone().json().then(json => {
          processJsonMapping(json);
        }).catch(err => {
          diagnostic('History response is not readable JSON');
        });
      }
    } catch (err) {
      console.error('[ChatGPT Token Tracker] Fetch intercept error:', err);
    }

    return response;
  };
})();
