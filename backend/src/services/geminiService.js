import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import {
  FINANCE_DOMAIN_CLASSIFICATION,
  classifyFinanceDomain,
} from './financeDomainService.js';

export {
  FINANCE_DOMAIN_CLASSIFICATION,
  FINANCE_QUERY_REJECTION,
  classifyFinanceDomain,
} from './financeDomainService.js';

let client = null;
let connectionSuccessfullyTested = false;

export function isFinanceRelatedQuery(message, history = []) {
  return classifyFinanceDomain(message, history) ===
    FINANCE_DOMAIN_CLASSIFICATION.ALLOWED_FINANCE;
}

export function buildRecentGeminiHistory(history = []) {
  const recent = [];
  let totalCharacters = 0;
  for (const entry of history.slice(-12).reverse()) {
    if (
      !entry ||
      !['user', 'assistant'].includes(entry.role) ||
      typeof entry.content !== 'string'
    ) {
      continue;
    }
    const content = entry.content.trim().slice(0, 1200);
    if (!content || totalCharacters + content.length > 9000) continue;
    totalCharacters += content.length;
    recent.push({ role: entry.role, content });
  }
  return recent.reverse();
}

const REQUEST_TIMEOUT_MS = 45000;
const MAX_ATTEMPTS = 3;
const RETRYABLE_STATUS_CODES = new Set([408, 429, 500, 502, 503, 504]);

function getClient() {
  if (!env.geminiApiKey) {
    return null;
  }
  if (!client) {
    client = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }
  return client;
}

function getErrorStatus(error) {
  const rawStatus =
    error?.status ??
    error?.statusCode ??
    error?.code ??
    error?.cause?.status ??
    error?.cause?.statusCode;
  const status = Number.isFinite(Number(rawStatus)) ? Number(rawStatus) : rawStatus;
  const message = String(error?.message || '').toLowerCase();
  const name = String(error?.name || '').toLowerCase();

  if (name === 'aborterror' || status === 'AbortError') {
    return 'timeout';
  }
  if (status === 'ECONNABORTED' || status === 'ETIMEDOUT') {
    return 'timeout';
  }
  if (status === 401 || status === 403 || /api key|unauth|credential|permission denied/.test(message)) {
    return 'invalid_credentials';
  }
  if (status === 429 || /quota|rate.?limit|resource exhausted/.test(message)) {
    return 'quota';
  }
  if (status === 404 || /model.*(not found|not available|unsupported)|invalid model/.test(message)) {
    return 'model_unavailable';
  }
  if (status === 408 || /timeout|timed out/.test(message)) {
    return 'timeout';
  }
  if (status === 504) {
    return 'timeout';
  }
  if (
    status === 'ENOTFOUND' ||
    status === 'ECONNRESET' ||
    status === 'ECONNREFUSED' ||
    status === 'UND_ERR_CONNECT_TIMEOUT' ||
    /network|fetch failed|socket|connection/.test(message)
  ) {
    return 'network';
  }
  return 'provider_error';
}

function getProviderStatus(error) {
  const rawStatus =
    error?.status ??
    error?.statusCode ??
    error?.cause?.status ??
    error?.cause?.statusCode;
  return Number.isFinite(Number(rawStatus)) ? Number(rawStatus) : rawStatus || null;
}

function getTransientStatus(error) {
  const providerStatus = getProviderStatus(error);
  const category = getErrorStatus(error);
  return (
    RETRYABLE_STATUS_CODES.has(providerStatus) ||
    category === 'timeout' ||
    category === 'network'
  );
}

function getRetryDelayMs(attempt) {
  const baseDelay = 500 * 2 ** (attempt - 1);
  const jitter = Math.floor(Math.random() * 250);
  return baseDelay + jitter;
}

function sleep(delayMs) {
  return new Promise((resolve) => setTimeout(resolve, delayMs));
}

function logGeminiDiagnostic(category, providerStatus, durationMs, attempt) {
  console.warn(
    JSON.stringify({
      service: 'gemini',
      event: 'connection_test',
      category,
      providerStatus,
      durationMs,
      attempt,
      model: env.geminiModel,
    }),
  );
}

function toSafeGeminiError(error) {
  const category = getErrorStatus(error);
  const responses = {
    invalid_credentials: {
      status: 502,
      message: 'Gemini authentication failed. Verify the server API key.',
    },
    quota: {
      status: 429,
      message: 'Gemini quota or rate limit has been reached. Try again later.',
    },
    model_unavailable: {
      status: 502,
      message: 'The configured Gemini model is unavailable.',
    },
    timeout: {
      status: 504,
      message: 'Gemini did not respond before the timeout.',
    },
    network: {
      status: 502,
      message: 'Unable to reach the Gemini service.',
    },
    provider_error: {
      status: 502,
      message: 'Gemini connection test failed.',
    },
  };
  return responses[category];
}

export function getGeminiStatus() {
  return {
    configured: Boolean(env.geminiApiKey && env.geminiModel),
    connectionSuccessfullyTested: connectionSuccessfullyTested,
  };
}

export async function generateGeminiChat(
  message,
  history = [],
  systemInstruction = '',
  enableFunctionCalling = false,
) {
  if (!env.geminiApiKey) {
    return {
      ok: false,
      status: 503,
      message: 'Gemini API key is not configured.',
    };
  }
  if (!env.geminiModel) {
    return {
      ok: false,
      status: 503,
      message: 'Gemini model is not configured.',
    };
  }

  const ai = getClient();
  if (!ai) {
    return {
      ok: false,
      status: 503,
      message: 'Gemini is not configured.',
    };
  }

  const recentHistory = buildRecentGeminiHistory(history).map((entry) => ({
    role: entry.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: entry.content }],
  }));
  const overallStartedAt = Date.now();

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const abortController = new AbortController();
    const timeoutId = setTimeout(
      () => abortController.abort(),
      REQUEST_TIMEOUT_MS,
    );
    const attemptStartedAt = Date.now();

    try {
      const result = await ai.models.generateContent({
        model: env.geminiModel,
        contents: [
          ...recentHistory,
          { role: 'user', parts: [{ text: message }] },
        ],
        config: {
          abortSignal: abortController.signal,
          systemInstruction:
            typeof systemInstruction === 'string' &&
            systemInstruction.trim()
              ? systemInstruction
              : undefined,
          ...(enableFunctionCalling
            ? {
                tools: [
                  {
                    functionDeclarations: [
                      {
                        name: 'create_transaction',
                        description: 'Prepare creation of an income or expense transaction.',
                        parameters: {
                          type: 'object',
                          properties: {
                            type: { type: 'string' },
                            amount: { type: 'number' },
                            category: { type: 'string' },
                            description: { type: 'string' },
                            date: { type: 'string' },
                            paymentMethod: { type: 'string' },
                          },
                          required: ['type', 'amount', 'category'],
                        },
                      },
                      {
                        name: 'create_budget',
                        description: 'Prepare creation of a monthly budget.',
                        parameters: {
                          type: 'object',
                          properties: {
                            category: { type: 'string' },
                            amount: { type: 'number' },
                            month: { type: 'number' },
                            year: { type: 'number' },
                          },
                          required: ['category', 'amount', 'month', 'year'],
                        },
                      },
                      {
                        name: 'update_budget',
                        description: 'Prepare updating a budget allocation.',
                        parameters: {
                          type: 'object',
                          properties: {
                            budgetId: { type: 'string' },
                            amount: { type: 'number' },
                          },
                          required: ['budgetId', 'amount'],
                        },
                      },
                      {
                        name: 'create_financial_goal',
                        description: 'Prepare creation of a financial goal.',
                        parameters: {
                          type: 'object',
                          properties: {
                            title: { type: 'string' },
                            targetAmount: { type: 'number' },
                            currentAmount: { type: 'number' },
                            targetDate: { type: 'string' },
                            description: { type: 'string' },
                          },
                          required: ['title', 'targetAmount', 'targetDate'],
                        },
                      },
                      {
                        name: 'contribute_to_goal',
                        description: 'Prepare a contribution to an existing goal.',
                        parameters: {
                          type: 'object',
                          properties: {
                            goalId: { type: 'string' },
                            amount: { type: 'number' },
                          },
                          required: ['goalId', 'amount'],
                        },
                      },
                      {
                        name: 'update_active_plan',
                        description: 'Prepare updates to the active financial plan.',
                        parameters: {
                          type: 'object',
                          properties: {
                            updates: { type: 'object' },
                          },
                          required: ['updates'],
                        },
                      },
                    ],
                  },
                ],
                toolConfig: {
                  functionCallingConfig: {
                    mode: 'AUTO',
                  },
                },
              }
            : {}),
          httpOptions: {
            timeout: REQUEST_TIMEOUT_MS,
          },
        },
      });
      const text =
        typeof result?.text === 'string'
          ? result.text.trim()
          : typeof result?.text === 'function'
            ? String(result.text()).trim()
            : '';

      if (
        !text &&
        !(
          enableFunctionCalling &&
          Array.isArray(result?.functionCalls) &&
          result.functionCalls.length > 0
        )
      ) {
        throw new Error('Gemini returned an empty response');
      }

      logGeminiDiagnostic(
        'success',
        200,
        Date.now() - overallStartedAt,
        attempt,
      );
      return {
        ok: true,
        status: 200,
        response: text.slice(0, 10000),
        functionCalls:
          enableFunctionCalling &&
          Array.isArray(result?.functionCalls)
            ? result.functionCalls
            : [],
      };
    } catch (error) {
      const category = getErrorStatus(error);
      const providerStatus = getProviderStatus(error);
      logGeminiDiagnostic(
        category,
        providerStatus,
        Date.now() - attemptStartedAt,
        attempt,
      );

      if (
        attempt < MAX_ATTEMPTS &&
        getTransientStatus(error)
      ) {
        await sleep(getRetryDelayMs(attempt));
        continue;
      }

      return {
        ok: false,
        ...toSafeGeminiError(error),
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

export async function testGeminiConnection() {
  if (!env.geminiApiKey) {
    return {
      ok: false,
      status: 503,
      message: 'Gemini API key is not configured.',
    };
  }
  if (!env.geminiModel) {
    return {
      ok: false,
      status: 503,
      message: 'Gemini model is not configured.',
    };
  }

  const ai = getClient();
  if (!ai) {
    return {
      ok: false,
      status: 503,
      message: 'Gemini is not configured.',
    };
  }

  const overallStartedAt = Date.now();

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const abortController = new AbortController();
    const timeoutId = setTimeout(
      () => abortController.abort(),
      REQUEST_TIMEOUT_MS,
    );
    const attemptStartedAt = Date.now();

    try {
      const result = await ai.models.generateContent({
        model: env.geminiModel,
        contents:
          'Reply with a short confirmation: FinWise AI Gemini connection successful.',
        config: {
          abortSignal: abortController.signal,
          httpOptions: {
            timeout: REQUEST_TIMEOUT_MS,
          },
        },
      });
      const text =
        typeof result?.text === 'string'
          ? result.text.trim()
          : typeof result?.text === 'function'
            ? String(result.text()).trim()
            : '';

      if (!text) {
        throw new Error('Gemini returned an empty response');
      }

      const durationMs = Date.now() - overallStartedAt;
      logGeminiDiagnostic('success', 200, durationMs, attempt);
      connectionSuccessfullyTested = true;
      return {
        ok: true,
        status: 200,
        modelResponse: text.slice(0, 500),
      };
    } catch (error) {
      const category = getErrorStatus(error);
      const providerStatus = getProviderStatus(error);
      const durationMs = Date.now() - attemptStartedAt;
      logGeminiDiagnostic(category, providerStatus, durationMs, attempt);

      const shouldRetry =
        attempt < MAX_ATTEMPTS && getTransientStatus(error);
      if (shouldRetry) {
        await sleep(getRetryDelayMs(attempt));
        continue;
      }

      connectionSuccessfullyTested = false;
      return {
        ok: false,
        ...toSafeGeminiError(error),
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
