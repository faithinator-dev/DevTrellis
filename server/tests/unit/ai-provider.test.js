'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createAIProvider, AIUnavailableError } = require('../../src/services/aiProvider');

test('none mode is the default and throws AIUnavailableError', async () => {
  const provider = createAIProvider({ fetchImpl: async () => { throw new Error('must not fetch'); } });
  await assert.rejects(provider.complete('prompt'), AIUnavailableError);
});

test('openai mode sends a bounded Chat Completions request and normalizes JSON output', async () => {
  let request;
  const provider = createAIProvider({
    provider: 'openai', apiKey: 'test-key', model: 'test-model',
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify({
        enhancedExplanation: 'More context.', additionalSuggestion: 'Check the input.', diagnostic_status: 'clean',
      }) } }] }) };
    },
  });
  const result = await provider.complete('diagnostic context');
  assert.equal(request.url, 'https://api.openai.com/v1/chat/completions');
  assert.equal(request.options.method, 'POST');
  assert.equal(request.options.headers.Authorization, 'Bearer test-key');
  const body = JSON.parse(request.options.body);
  assert.equal(body.model, 'test-model');
  assert.deepEqual(body.response_format, { type: 'json_object' });
  assert.equal(result.enhancedExplanation, 'More context.');
  assert.equal(result.additionalSuggestion, 'Check the input.');
  assert.equal(Object.hasOwn(result, 'diagnostic_status'), false);
});

test('Gemini sends server-side API key and normalizes JSON response', async () => {
  let request;
  const provider = createAIProvider({
    provider: 'gemini', apiKey: 'gemini-test-key', model: 'gemini-test-model',
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({
        enhancedExplanation: 'Gemini explanation.', additionalSuggestion: 'Try a guard clause.',
      }) }] } }] }) };
    },
  });
  const result = await provider.complete('diagnostic context');
  assert.equal(request.url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-test-model:generateContent');
  assert.equal(request.options.headers['x-goog-api-key'], 'gemini-test-key');
  const body = JSON.parse(request.options.body);
  assert.equal(body.generationConfig.responseMimeType, 'application/json');
  assert.equal(result.enhancedExplanation, 'Gemini explanation.');
  assert.equal(result.additionalSuggestion, 'Try a guard clause.');
});

test('provider fails closed when API key is missing', async () => {
  for (const providerName of ['openai', 'gemini']) {
    const provider = createAIProvider({ provider: providerName, apiKey: '', fetchImpl: async () => {} });
    await assert.rejects(provider.complete('prompt'), AIUnavailableError);
  }
});

test('provider errors are normalized without leaking upstream details', async () => {
  const provider = createAIProvider({
    provider: 'gemini', apiKey: 'test-key',
    fetchImpl: async () => { throw new Error('private network detail'); },
  });
  await assert.rejects(provider.complete('prompt'),
    (error) => error instanceof AIUnavailableError && !error.message.includes('private network detail'));
});

test('non-success HTTP responses and malformed JSON become AIUnavailableError', async (t) => {
  await t.test('HTTP failure', async () => {
    const provider = createAIProvider({ provider: 'gemini', apiKey: 'test-key',
      fetchImpl: async () => ({ ok: false, status: 429 }) });
    await assert.rejects(provider.complete('prompt'), AIUnavailableError);
  });
  await t.test('malformed completion', async () => {
    const provider = createAIProvider({ provider: 'gemini', apiKey: 'test-key',
      fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'not-json' }] } }] }) }) });
    await assert.rejects(provider.complete('prompt'), AIUnavailableError);
  });
});

test('Gemini request timeout aborts the fetch and returns AIUnavailableError', async () => {
  let signal;
  const provider = createAIProvider({
    provider: 'gemini', apiKey: 'test-key', timeoutMs: 5,
    fetchImpl: async (_url, options) => {
      signal = options.signal;
      return new Promise((_resolve, reject) => options.signal.addEventListener('abort', () => {
        const error = new Error('aborted'); error.name = 'AbortError'; reject(error);
      }, { once: true }));
    },
  });
  await assert.rejects(provider.complete('prompt'), AIUnavailableError);
  assert.equal(signal.aborted, true);
});
