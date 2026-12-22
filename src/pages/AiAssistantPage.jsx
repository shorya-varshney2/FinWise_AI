import {
  CheckCircle2,
  Info,
  Layers,
  LoaderCircle,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import ChatMessageCard from '../components/ai/ChatMessageCard';
import Badge from '../components/ui/Badge';
import Card from '../components/ui/Card';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { usePlans } from '../context/PlansContext';
import { useFinance } from '../context/FinanceContext';
import { useFormatters } from '../hooks/useFormatters';
import apiClient from '../services/apiClient';

const TODAY = new Date().toISOString().slice(0, 10);

function createInitialThread(plan) {
  const now = new Date().toISOString();
  return {
    id: `thread-${Date.now().toString(36)}`,
    planId: plan?.id || 'default',
    title: `${plan?.name || 'Financial'} Session`,
    updatedAt: now,
    messages: [
      {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        toolUsed: 'context_initialized',
        content: plan
          ? `Hello! I can use your real financial records and the "${plan.name}" active plan context. Ask me about your income, expenses, budgets, or goals.`
          : 'Hello! I can use your real financial records. Ask me about your income, expenses, budgets, or goals.',
      },
    ],
  };
}

/**
 * AI Financial Assistant page featuring MongoDB-backed, plan-aware conversations,
 * plan-specific chat history, suggested prompts, rich embedded cards,
 * and Phase 3 Gemini function-calling readiness.
 */
export default function AiAssistantPage() {
  const { plans, activePlan, setActivePlanId, refreshPlans } = usePlans();
  const {
    refreshTransactions,
    refreshBudgets,
    refreshGoals,
    transactions,
    budgets,
    goals,
    metrics,
  } = useFinance();
  const { formatMoney, formatDisplayDate } = useFormatters();

  const [threadsByPlan, setThreadsByPlan] = useState({});
  const [activeThreadIds, setActiveThreadIds] = useState({});
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [chatNotice, setChatNotice] = useState('');
  const [actionProcessingId, setActionProcessingId] = useState('');
  const [threadToDelete, setThreadToDelete] = useState(null);
  const [retryPrompt, setRetryPrompt] = useState('');
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [geminiConfigured, setGeminiConfigured] = useState(null);
  const [dateRangeStart, setDateRangeStart] = useState('');
  const [dateRangeEnd, setDateRangeEnd] = useState('');

  const messagesEndRef = useRef(null);

  const planThreads = useMemo(() => {
    const existing = threadsByPlan[activePlan?.id || 'none'];
    if (Array.isArray(existing) && existing.length > 0) {
      return existing;
    }
    return [];
  }, [threadsByPlan, activePlan?.id]);

  const suggestedPrompts = useMemo(
    () =>
      [
        'Analyse my financial health',
        transactions.length
          ? 'Where am I spending the most?'
          : 'How can I start tracking my expenses?',
        budgets.length
          ? 'How can I optimise my monthly budgets?'
          : 'Help me create a monthly budget',
        goals.length
          ? 'Am I on track to achieve my financial goals?'
          : 'Help me plan a financial goal',
        metrics.totalIncome > 0
          ? 'How much should I save each month?'
          : 'How can I start building savings?',
      ],
    [transactions.length, budgets.length, goals.length, metrics.totalIncome],
  );

  useEffect(() => {
    let active = true;

    async function loadChatHistory() {
      setChatError('');
      try {
        const { data } = await apiClient.get('/ai/chats');
        if (data?.success !== true || !Array.isArray(data.conversations)) {
          throw new Error('The server returned an invalid chat history response.');
        }

        const grouped = {};
        for (const conversation of data.conversations) {
          if (!Array.isArray(conversation.messages)) continue;
          const groupKey = conversation.planId || 'none';
          const thread = {
            id: conversation.id,
            serverId: conversation.id,
            planId: conversation.planId,
            title: conversation.title,
            updatedAt: conversation.updatedAt,
            messages: conversation.messages.map((message, index) => ({
              id: `${conversation.id}-${index}`,
              role: message.role,
              toolUsed: message.role === 'assistant' ? 'Gemini' : undefined,
              content: message.content,
              timestamp: message.timestamp,
              simulation: message.simulation,
              pendingAction: message.pendingAction,
            })),
          };
          grouped[groupKey] = [...(grouped[groupKey] || []), thread];
        }

        if (active) {
          setThreadsByPlan(grouped);
          setActiveThreadIds((previous) =>
            Object.keys(grouped).reduce((next, key) => {
              next[key] = previous[key] || grouped[key][0]?.id;
              return next;
            }, {}),
          );
        }
      } catch (error) {
        if (active) {
          setChatError(
            error.response?.data?.message ||
              error.message ||
              'Unable to load chat history.',
          );
        }
      } finally {
        if (active) setIsLoadingHistory(false);
      }
    }

    void loadChatHistory();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    apiClient
      .get('/ai/status')
      .then(({ data }) => {
        if (active) setGeminiConfigured(data?.configured === true);
      })
      .catch(() => {
        if (active) setGeminiConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentThread = useMemo(() => {
    const key = activePlan?.id || 'none';
    const targetId = activeThreadIds[key];
    return (
      planThreads.find((t) => t.id === targetId) ||
      planThreads[0] ||
      createInitialThread(activePlan)
    );
  }, [planThreads, activeThreadIds, activePlan]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentThread.messages.length, isLoading]);

  function handleNewConversation() {
    const fresh = createInitialThread(activePlan);
    const key = activePlan?.id || 'none';
    setThreadsByPlan((prev) => ({
      ...prev,
      [key]: [fresh, ...(prev[key] || [])],
    }));
    setActiveThreadIds((prev) => ({
      ...prev,
      [key]: fresh.id,
    }));
  }

  async function handleDeleteThread(
    threadId,
    key = activePlan?.id || 'none',
  ) {
    const thread = threadsByPlan[key]?.find((item) => item.id === threadId);
    if (!thread?.serverId) {
      setThreadsByPlan((prev) => ({
        ...prev,
        [key]: (prev[key] || []).filter((item) => item.id !== threadId),
      }));
      setActiveThreadIds((prev) => {
        const next = { ...prev };
        if (next[key] === threadId) delete next[key];
        return next;
      });
      return true;
    }
    try {
      await apiClient.delete(`/ai/chats/${thread.serverId}`);
      setThreadsByPlan((prev) => ({
        ...prev,
        [key]: (prev[key] || []).filter(
          (item) => item.id !== threadId,
        ),
      }));
      setChatError('');
      setActiveThreadIds((prev) => {
        const next = { ...prev };
        if (next[key] === threadId) delete next[key];
        return next;
      });
      return true;
    } catch (error) {
      setChatError(
        error.response?.data?.message ||
          error.message ||
          'Unable to delete this conversation.',
      );
      return false;
    }
  }

  async function handleConfirmAction(actionId) {
    setActionProcessingId(actionId);
    setChatError('');
    setChatNotice('');
    try {
      const { data } = await apiClient.post(
        `/ai/actions/${actionId}/confirm`,
      );
      if (data?.success !== true) {
        throw new Error('The action could not be confirmed.');
      }
      await Promise.all([
        refreshTransactions(),
        refreshBudgets(),
        refreshGoals(),
        refreshPlans(),
      ]);
      setThreadsByPlan((previous) => {
        const next = {};
        for (const [key, threads] of Object.entries(previous)) {
          next[key] = threads.map((thread) => ({
            ...thread,
            messages: thread.messages.map((message) => ({
              ...message,
              pendingAction:
                message.pendingAction?.actionId === actionId
                  ? { ...message.pendingAction, status: 'completed' }
                  : message.pendingAction,
            })),
          }));
        }
        return next;
      });
      setChatNotice(
        'Action confirmed successfully. Your financial data has been updated.',
      );
    } catch (error) {
      setChatError(
        error.response?.data?.message ||
          error.message ||
          'Unable to confirm this action.',
      );
    } finally {
      setActionProcessingId('');
    }
  }

  async function handleCancelAction(actionId) {
    setActionProcessingId(actionId);
    setChatError('');
    setChatNotice('');
    try {
      await apiClient.post(`/ai/actions/${actionId}/cancel`);
      setThreadsByPlan((previous) => {
        const next = {};
        for (const [key, threads] of Object.entries(previous)) {
          next[key] = threads.map((thread) => ({
            ...thread,
            messages: thread.messages.map((message) => ({
              ...message,
              pendingAction:
                message.pendingAction?.actionId === actionId
                  ? { ...message.pendingAction, status: 'cancelled' }
                  : message.pendingAction,
            })),
          }));
        }
        return next;
      });
      setChatNotice('Pending action cancelled. No financial records changed.');
    } catch (error) {
      setChatError(
        error.response?.data?.message ||
          error.message ||
          'Unable to cancel this action.',
      );
    } finally {
      setActionProcessingId('');
    }
  }

  async function handlePlanChange(planId) {
    setChatError('');
    try {
      await setActivePlanId(planId);
    } catch (error) {
      setChatError(
        error.response?.data?.message ||
          error.message ||
          'Unable to change the active plan.',
      );
    }
  }

  async function handleSendPrompt(rawPrompt) {
    const prompt = rawPrompt.trim();
    if (!prompt || isLoading) return;
    if (Boolean(dateRangeStart) !== Boolean(dateRangeEnd)) {
      setChatError('Choose both a start date and an end date, or clear both dates.');
      return;
    }
    if (dateRangeStart && dateRangeStart > dateRangeEnd) {
      setChatError('The start date must be on or before the end date.');
      return;
    }

    const userMessage = {
      id: `msg-user-${Date.now()}`,
      role: 'user',
      content: prompt,
    };

    const threadId = currentThread.id;
    const planId = activePlan?.id || 'none';
    setChatError('');
    setChatNotice('');
    setRetryPrompt('');

    setThreadsByPlan((prev) => ({
      ...prev,
      [planId]: (prev[planId] || [currentThread]).map((thread) =>
        thread.id === threadId
          ? {
              ...thread,
              title:
                thread.messages.length <= 1
                  ? prompt.slice(0, 34) + (prompt.length > 34 ? '…' : '')
                  : thread.title,
              updatedAt: new Date().toISOString(),
              messages: [...thread.messages, userMessage],
            }
          : thread,
      ),
    }));

    setInputText('');
    setIsLoading(true);

    try {
      const { data } = await apiClient.post('/ai/chat', {
        message: prompt,
        conversationId: currentThread.serverId,
        ...(dateRangeStart && dateRangeEnd
          ? { dateRange: { startDate: dateRangeStart, endDate: dateRangeEnd } }
          : {}),
      });
      if (
        data?.success !== true ||
        typeof data.assistantResponse?.content !== 'string'
      ) {
        throw new Error('The server returned an invalid chat response.');
      }
      const assistantMessage = {
        id: `msg-ai-${Date.now()}`,
        role: 'assistant',
        toolUsed: 'Gemini',
        content: data.assistantResponse.content,
        simulation: data.assistantResponse.simulation,
        pendingAction: data.assistantResponse.pendingAction,
      };

      setThreadsByPlan((prev) => ({
        ...prev,
        [planId]: (prev[planId] || []).map((thread) =>
          thread.id === threadId
            ? {
                ...thread,
                id: data.conversationId,
                serverId: data.conversationId,
                updatedAt: new Date().toISOString(),
                messages: [...thread.messages, assistantMessage],
              }
            : thread,
        ),
      }));
      setActiveThreadIds((prev) => ({
        ...prev,
        [planId]: data.conversationId,
      }));
      setRetryPrompt('');
    } catch (error) {
      setThreadsByPlan((prev) => ({
        ...prev,
        [planId]: (prev[planId] || [currentThread]).map((thread) =>
          thread.id === threadId
            ? {
                ...thread,
                messages: thread.messages.filter(
                  (message) => message.id !== userMessage.id,
                ),
              }
            : thread,
        ),
      }));
      setChatError(
        error.response?.data?.message ||
          error.message ||
          'Unable to send your message.',
      );
      setRetryPrompt(prompt);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="animate-fade-slide-up space-y-4">
      {/* Backend Gemini Context Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#54152B]/15 bg-white px-4 py-3 text-xs shadow-2xs">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#54152B] text-[#FFF8EC]">
            <Info className="h-4 w-4" />
          </span>
          <div>
            <p className="font-bold text-[#241017]">
              FinWise AI Financial Assistant
            </p>
            <p className="text-[#6E5660]">
              Advice uses your financial records and active plan. Record changes always need your confirmation.
            </p>
          </div>
        </div>
        <Badge variant={geminiConfigured ? 'success' : 'warning'}>
          {geminiConfigured === null
            ? 'Checking Gemini'
            : geminiConfigured
              ? 'Gemini Configured'
              : 'Gemini Not Configured'}
        </Badge>
      </div>

      {chatError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {chatError}
          {retryPrompt && (
            <button
              type="button"
              onClick={() => handleSendPrompt(retryPrompt)}
              disabled={isLoading}
              className="ml-3 inline-flex items-center gap-1 font-bold underline underline-offset-2 disabled:opacity-50"
            >
              Retry
            </button>
          )}
        </div>
      )}
      {chatNotice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {chatNotice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
        {/* Left: Plan Context & Plan-Specific Chat History */}
        <Card className="flex flex-col justify-between space-y-4 lg:col-span-1">
          <div className="space-y-4">
            <div>
              <label
                htmlFor="ai-plan-context"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#54152B]"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Selected Plan Context</span>
              </label>
              <select
                id="ai-plan-context"
                value={activePlan?.id || ''}
                onChange={(event) => {
                  void handlePlanChange(event.target.value);
                }}
                className="w-full rounded-xl border border-[#54152B]/15 bg-[#FFF8EC]/60 px-3 py-2 text-xs font-semibold text-[#241017] focus:border-[#7A1F3D] focus:outline-none"
              >
                {plans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name}
                    {plan.id === activePlan?.id ? ' (Active)' : ''}
                  </option>
                ))}
              </select>
              {!activePlan && (
                <p className="mt-1.5 text-[11px] text-amber-800">
                  No active plan is selected. Gemini will use actual financial records only.
                </p>
              )}
            </div>

            <div className="rounded-xl border border-[#54152B]/10 bg-[#FFF8EC]/60 p-3">
              <p className="mb-2 text-[11px] font-bold text-[#54152B]">
                Analysis date range (optional)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[10px] font-semibold text-[#6E5660]">
                  From
                  <input
                    type="date"
                    value={dateRangeStart}
                    max={dateRangeEnd || TODAY}
                    onChange={(event) => setDateRangeStart(event.target.value)}
                    className="mt-1 w-full min-w-0 rounded-lg border border-[#54152B]/15 bg-white px-2 py-1.5 text-xs text-[#241017]"
                  />
                </label>
                <label className="text-[10px] font-semibold text-[#6E5660]">
                  To
                  <input
                    type="date"
                    value={dateRangeEnd}
                    min={dateRangeStart || undefined}
                    max={TODAY}
                    onChange={(event) => setDateRangeEnd(event.target.value)}
                    className="mt-1 w-full min-w-0 rounded-lg border border-[#54152B]/15 bg-white px-2 py-1.5 text-xs text-[#241017]"
                  />
                </label>
              </div>
              {(dateRangeStart || dateRangeEnd) && (
                <button
                  type="button"
                  onClick={() => {
                    setDateRangeStart('');
                    setDateRangeEnd('');
                  }}
                  className="mt-2 text-[10px] font-bold text-[#7A1F3D] underline underline-offset-2"
                >
                  Clear date range
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleNewConversation}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#54152B] px-3.5 py-2.5 text-xs font-bold text-[#FFF8EC] transition hover:bg-[#7A1F3D]"
            >
              <MessageSquarePlus className="h-4 w-4" />
              <span>New Conversation</span>
            </button>

            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#6E5660]">
                {activePlan?.name || 'No Active Plan'} History
              </p>
              <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                {isLoadingHistory && (
                  <p className="px-2 py-3 text-xs text-[#6E5660]">
                    Loading conversations…
                  </p>
                )}
                {!isLoadingHistory && planThreads.length === 0 && (
                  <p className="rounded-xl bg-[#FFF8EC]/70 px-3 py-3 text-xs leading-relaxed text-[#6E5660]">
                    No saved conversations for this plan yet. Ask a question to get started.
                  </p>
                )}
                {planThreads.map((thread) => {
                  const isCurrent = thread.id === currentThread.id;
                  return (
                    <div
                      key={thread.id}
                      className={`group flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition ${
                        isCurrent
                          ? 'border-[#54152B] bg-[#FFF8EC] font-bold text-[#54152B]'
                          : 'border-[#54152B]/10 bg-white text-[#241017] hover:bg-[#FFF8EC]/50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setActiveThreadIds((prev) => ({
                            ...prev,
                            [activePlan?.id || 'none']: thread.id,
                          }))
                        }
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate">{thread.title}</p>
                        <p className="text-[10px] font-normal text-[#6E5660]">
                          {formatDisplayDate(
                            (thread.updatedAt || new Date().toISOString()).slice(0, 10),
                          )}
                        </p>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete conversation ${thread.title}`}
                        onClick={() =>
                          setThreadToDelete({
                            ...thread,
                            planKey: activePlan?.id || 'none',
                          })
                        }
                        className="rounded-lg p-1 text-[#6E5660] opacity-70 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#54152B]/10 bg-[#FFF8EC]/60 p-3 text-[11px] text-[#6E5660]">
            Conversations are stored separately per financial plan so scenario discussions never mix.
          </div>
        </Card>

        {/* Right: Main Chat Interface */}
        <Card className="flex h-[680px] min-h-[480px] flex-col justify-between p-0 lg:col-span-3" padding="p-0">
          {/* Chat Top Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#54152B]/10 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#54152B] text-[#FFF8EC]">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#241017]">
                  FinWise AI Financial Assistant
                </h2>
                <p className="text-[11px] text-[#6E5660]">
                  Context:{' '}
                  <strong className="text-[#54152B]">
                    {activePlan?.name || 'Actual financial records only'}
                  </strong>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={geminiConfigured ? 'success' : 'neutral'}>
                Gemini
              </Badge>
              <button
                type="button"
                onClick={() =>
                  setThreadToDelete({
                    ...currentThread,
                    planKey: activePlan?.id || 'none',
                  })
                }
                disabled={!currentThread.messages.some((message) => message.role === 'user')}
                className="inline-flex items-center gap-1 rounded-lg border border-[#54152B]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#54152B] transition hover:bg-[#FFF8EC] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Clear conversation</span>
              </button>
            </div>
          </div>

          {/* Messages Stream */}
          <div
            aria-live="polite"
            aria-busy={isLoading}
            className="flex-1 space-y-4 overflow-y-auto bg-[#FFF8EC]/35 p-4 sm:p-5"
          >
            {currentThread.messages.map((message) => (
              <ChatMessageCard
                key={message.id}
                message={message}
                formatMoney={formatMoney}
                onConfirmAction={handleConfirmAction}
                onCancelAction={handleCancelAction}
                actionProcessingId={actionProcessingId}
              />
            ))}

            {isLoading && (
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#54152B] text-[#FFF8EC]">
                  <Sparkles className="h-4 w-4 animate-pulse" />
                </div>
                <div className="flex items-center gap-2 rounded-2xl border border-[#54152B]/12 bg-white px-4 py-2.5 text-xs font-medium text-[#54152B]">
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                  Analyzing {activePlan?.name || 'your financial records'}...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggested Prompts + Input Composer */}
          <div className="border-t border-[#54152B]/10 bg-white p-4">
            <div className="mb-3 flex flex-wrap gap-1.5">
              {suggestedPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSendPrompt(prompt)}
                  disabled={isLoading}
                  className="rounded-full border border-[#54152B]/15 bg-[#FFF8EC] px-3 py-1 text-[11px] font-semibold text-[#54152B] transition hover:bg-[#54152B] hover:text-[#FFF8EC]"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                handleSendPrompt(inputText);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={inputText}
                onChange={(event) => setInputText(event.target.value)}
                placeholder={`Ask about ${activePlan?.name || 'your finances'}...`}
                aria-label="Ask AI Financial Assistant"
                className="flex-1 rounded-xl border border-[#54152B]/15 bg-[#FFF8EC]/50 px-4 py-2.5 text-sm text-[#241017] placeholder:text-[#6E5660]/75 focus:border-[#7A1F3D] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isLoading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#54152B] px-4 py-2.5 text-xs font-bold text-[#FFF8EC] transition hover:bg-[#7A1F3D] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        isOpen={Boolean(threadToDelete)}
        onClose={() => setThreadToDelete(null)}
        onConfirm={async () => {
          if (!threadToDelete) return;
          const removed = await handleDeleteThread(
            threadToDelete.id,
            threadToDelete.planKey,
          );
          if (removed) setThreadToDelete(null);
        }}
        title="Clear conversation"
        message={`Delete "${threadToDelete?.title || 'this conversation'}" and its saved messages? This cannot be undone.`}
        confirmLabel="Delete conversation"
      />
    </div>
  );
}
