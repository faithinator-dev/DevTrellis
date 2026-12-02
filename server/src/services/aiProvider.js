'use strict';

/**
 * AI provider boundary.
 *
 * To add a provider, implement the same complete(prompt, options) contract,
 * normalize its response to { enhancedExplanation, additionalSuggestion },
 * and register it in createAIProvider without changing the diagnostics engine.
 * Provider failures are intentionally normalized to AIUnavailableError so
 * deterministic diagnostics continue to work.
 */

class AIUnavailableError extends Error {
  constructor(message = 'AI enhancement is unavailable.') {
    super(message);
    this.name = 'AIUnavailableError';
  }
}

function createAIProvider(options = {}) {
  const provider = String(options.provider ?? process.env.AI_PROVIDER ?? 'none').trim().toLowerCase();
  const apiKey = options.apiKey ?? process.env.AI_API_KEY ?? '';
  const model = options.model ?? process.env.AI_MODEL ?? 'gpt-4o-mini';
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = Number.isFinite(options.timeoutMs) ? Math.min(options.timeoutMs, 10000) : 10000;

  if (provider === 'none') {
    return {
      async complete() {
        throw new AIUnavailableError('AI provider is disabled.');
      },
    };
  }

  if (provider !== 'openai') {
    return {
      async complete() {
        throw new AIUnavailableError(`Unsupported AI provider: ${provider || 'empty'}.`);
      },
    };
  }

  return {
    async complete(prompt, callOptions = {}) {
      if (!apiKey) throw new AIUnavailableError('OpenAI API key is not configured.');
      if (typeof fetchImpl !== 'function') throw new AIUnavailableError('Fetch is unavailable in this runtime.');
      if (typeof prompt !== 'string' || !prompt.trim()) throw new AIUnavailableError('AI prompt must be a non-empty string.');

      const requestedTimeout = Number.isFinite(callOptions.timeoutMs)
        ? Math.min(callOptions.timeoutMs, timeoutMs, 10000)
        : timeoutMs;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), requestedTimeout);

      try {
        const response = await fetchImpl('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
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
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new AIUnavailableError(`OpenAI request failed with HTTP ${response.status}.`);
        }

        let payload;
        try {
          payload = await response.json();
        } catch {
          throw new AIUnavailableError('OpenAI returned an invalid response.');
        }

        const content = payload?.choices?.[0]?.message?.content;
        if (typeof content !== 'string' || !content.trim()) {
          throw new AIUnavailableError('OpenAI response did not contain a completion.');
        }

        let parsed;
        try {
          parsed = JSON.parse(content);
        } catch {
          throw new AIUnavailableError('OpenAI returned malformed JSON.');
        }

        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new AIUnavailableError('OpenAI returned an invalid JSON object.');
        }

        return {
          enhancedExplanation: typeof parsed.enhancedExplanation === 'string'
            ? parsed.enhancedExplanation.trim().slice(0, 4000)
            : '',
          additionalSuggestion: typeof parsed.additionalSuggestion === 'string'
            ? parsed.additionalSuggestion.trim().slice(0, 2000)
            : '',
        };
      } catch (error) {
        if (error instanceof AIUnavailableError) throw error;
        if (controller.signal.aborted || error?.name === 'AbortError') {
          throw new AIUnavailableError('OpenAI request timed out.');
        }
        throw new AIUnavailableError('OpenAI request could not be completed.');
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

module.exports = { createAIProvider, AIUnavailableError };
