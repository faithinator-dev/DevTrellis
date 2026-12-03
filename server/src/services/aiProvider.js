'use strict';

/**
 * AI provider boundary. Provider output may supplement explanations only;
 * deterministic diagnostics remain authoritative.
 */

class AIUnavailableError extends Error {
  constructor(message = 'AI enhancement is unavailable.') {
    super(message);
    this.name = 'AIUnavailableError';
  }
}

function normalizeCompletion(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new AIUnavailableError('AI returned an invalid JSON object.');
  }
  return {
    enhancedExplanation: typeof parsed.enhancedExplanation === 'string'
      ? parsed.enhancedExplanation.trim().slice(0, 4000)
      : '',
    additionalSuggestion: typeof parsed.additionalSuggestion === 'string'
      ? parsed.additionalSuggestion.trim().slice(0, 2000)
      : '',
  };
}

function createAIProvider(options = {}) {
  const provider = String(options.provider ?? process.env.AI_PROVIDER ?? 'none').trim().toLowerCase();
  const apiKey = options.apiKey ?? process.env.AI_API_KEY ?? '';
  const defaultModel = provider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini';
  const model = options.model || process.env.AI_MODEL || defaultModel;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = Number.isFinite(options.timeoutMs) ? Math.min(options.timeoutMs, 10000) : 10000;

  if (provider === 'none') {
    return { async complete() { throw new AIUnavailableError('AI provider is disabled.'); } };
  }

  if (!['openai', 'gemini'].includes(provider)) {
    return { async complete() { throw new AIUnavailableError(`Unsupported AI provider: ${provider || 'empty'}.`); } };
  }

  return {
    async complete(prompt, callOptions = {}) {
      if (!apiKey) throw new AIUnavailableError(`${provider === 'gemini' ? 'Gemini' : 'OpenAI'} API key is not configured.`);
      if (typeof fetchImpl !== 'function') throw new AIUnavailableError('Fetch is unavailable in this runtime.');
      if (typeof prompt !== 'string' || !prompt.trim()) throw new AIUnavailableError('AI prompt must be a non-empty string.');

      const requestedTimeout = Number.isFinite(callOptions.timeoutMs)
        ? Math.min(callOptions.timeoutMs, timeoutMs, 10000)
        : timeoutMs;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), requestedTimeout);

      try {
        let url;
        let headers;
        let body;
        if (provider === 'gemini') {
          url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
          headers = { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey };
          body = {
            systemInstruction: {
              parts: [{
                text: 'You are a programming tutor. Return only JSON with string fields enhancedExplanation and additionalSuggestion. Do not claim code was executed or verified. Do not change diagnostic status or matched rules.',
              }],
            },
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
          };
        } else {
          url = 'https://api.openai.com/v1/chat/completions';
          headers = { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' };
          body = {
            model,
            temperature: 0.2,
            response_format: { type: 'json_object' },
            messages: [
              {
                role: 'system',
                content: 'You are a programming tutor. Return only a JSON object with string fields enhancedExplanation and additionalSuggestion. Do not claim code was executed or verified. Do not change diagnostic status or matched rules.',
              },
              { role: 'user', content: prompt },
            ],
          };
        }

        const response = await fetchImpl(url, {
          method: 'POST', headers, body: JSON.stringify(body), signal: controller.signal,
        });
        if (!response.ok) {
          throw new AIUnavailableError(`${provider === 'gemini' ? 'Gemini' : 'OpenAI'} request failed with HTTP ${response.status}.`);
        }

        let payload;
        try { payload = await response.json(); } catch {
          throw new AIUnavailableError(`${provider === 'gemini' ? 'Gemini' : 'OpenAI'} returned an invalid response.`);
        }

        const content = provider === 'gemini'
          ? payload?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('')
          : payload?.choices?.[0]?.message?.content;
        if (typeof content !== 'string' || !content.trim()) {
          throw new AIUnavailableError(`${provider === 'gemini' ? 'Gemini' : 'OpenAI'} response did not contain a completion.`);
        }

        let parsed;
        try { parsed = JSON.parse(content); } catch {
          throw new AIUnavailableError(`${provider === 'gemini' ? 'Gemini' : 'OpenAI'} returned malformed JSON.`);
        }
        return normalizeCompletion(parsed);
      } catch (error) {
        if (error instanceof AIUnavailableError) throw error;
        if (controller.signal.aborted || error?.name === 'AbortError') {
          throw new AIUnavailableError(`${provider === 'gemini' ? 'Gemini' : 'OpenAI'} request timed out.`);
        }
        throw new AIUnavailableError(`${provider === 'gemini' ? 'Gemini' : 'OpenAI'} request could not be completed.`);
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

module.exports = { createAIProvider, AIUnavailableError };
