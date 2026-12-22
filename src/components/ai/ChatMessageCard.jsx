import { Bot, Cpu, User } from 'lucide-react';
import Badge from '../ui/Badge';

function formatInlineMarkdown(text, keyPrefix) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return tokens.map((token, index) => {
    const key = `${keyPrefix}-${index}`;
    if (token.startsWith('**') && token.endsWith('**')) {
      return <strong key={key}>{token.slice(2, -2)}</strong>;
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return (
        <code key={key} className="rounded bg-[#54152B]/8 px-1 py-0.5 text-[0.9em]">
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('*') && token.endsWith('*')) {
      return <em key={key}>{token.slice(1, -1)}</em>;
    }
    return token;
  });
}

function splitTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function MessageMarkdown({ content, isUser }) {
  const lines = String(content || '').split(/\r?\n/);
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index].trim();
    if (!line) {
      index += 1;
      continue;
    }

    if (
      line.includes('|') &&
      index + 1 < lines.length &&
      /^\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?$/.test(lines[index + 1].trim())
    ) {
      const headers = splitTableRow(line);
      index += 2;
      const rows = [];
      while (index < lines.length && lines[index].includes('|') && lines[index].trim()) {
        rows.push(splitTableRow(lines[index]));
        index += 1;
      }
      blocks.push(
        <div key={`table-${index}`} className="my-2 overflow-x-auto rounded-lg border border-[#54152B]/12 bg-white">
          <table className="w-full min-w-max text-left text-xs">
            <thead className="bg-[#FFF8EC] text-[#54152B]">
              <tr>
                {headers.map((header, cellIndex) => (
                  <th key={`head-${cellIndex}`} className="px-3 py-2 font-bold">
                    {formatInlineMarkdown(header, `header-${cellIndex}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#54152B]/8">
              {rows.map((row, rowIndex) => (
                <tr key={`row-${rowIndex}`}>
                  {headers.map((_, cellIndex) => (
                    <td key={`cell-${rowIndex}-${cellIndex}`} className="px-3 py-2">
                      {formatInlineMarkdown(row[cellIndex] || '', `cell-${rowIndex}-${cellIndex}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      const Heading = heading[1].length === 1 ? 'h3' : heading[1].length === 2 ? 'h4' : 'h5';
      blocks.push(
        <Heading key={`heading-${index}`} className="mb-1 mt-2 font-bold">
          {formatInlineMarkdown(heading[2], `heading-${index}`)}
        </Heading>,
      );
      index += 1;
      continue;
    }

    const listItem = /^\s*(?:[-*]|\d+\.)\s+(.+)$/.exec(lines[index]);
    if (listItem) {
      const items = [];
      while (index < lines.length) {
        const item = /^\s*(?:[-*]|\d+\.)\s+(.+)$/.exec(lines[index]);
        if (!item) break;
        items.push(item[1]);
        index += 1;
      }
      blocks.push(
        <ul key={`list-${index}`} className="my-1 list-disc space-y-0.5 pl-5">
          {items.map((item, itemIndex) => (
            <li key={`item-${itemIndex}`}>
              {formatInlineMarkdown(item, `list-${index}-${itemIndex}`)}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    const paragraph = [line];
    index += 1;
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^(?:#{1,3}\s+|\s*(?:[-*]|\d+\.)\s+)/.test(lines[index]) &&
      !(lines[index].includes('|') && index + 1 < lines.length && /^\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?$/.test(lines[index + 1].trim()))
    ) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    blocks.push(
      <p key={`paragraph-${index}`} className="my-1 leading-relaxed">
        {formatInlineMarkdown(paragraph.join(' '), `paragraph-${index}`)}
      </p>,
    );
  }

  return (
    <div className={`break-words ${isUser ? 'text-[#FFF8EC]' : 'text-[#241017]'}`}>
      {blocks}
    </div>
  );
}

function SummaryCard({ card }) {
  return (
    <div className="mt-3 rounded-xl border border-[#54152B]/15 bg-[#FFF8EC]/70 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#54152B]">{card.title}</p>
        {card.badge && <Badge variant="burgundySoft">{card.badge}</Badge>}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {card.metrics.map((metric) => (
          <div
            key={metric.label}
            className="rounded-lg border border-[#54152B]/10 bg-white p-2.5"
          >
            <p className="text-[10px] font-medium text-[#6E5660]">
              {metric.label}
            </p>
            <p className="mt-0.5 text-xs font-bold text-[#241017]">
              {metric.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ScenarioCard({ card }) {
  return (
    <div className="mt-3 rounded-xl border border-[#54152B]/15 bg-[#FFF8EC]/70 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#54152B]">{card.title}</p>
        <Badge variant={card.verdictTone === 'warning' ? 'warning' : 'success'}>
          {card.verdict}
        </Badge>
      </div>

      <div className="mt-3 overflow-x-auto rounded-lg border border-[#54152B]/10 bg-white">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#54152B]/10 text-[10px] font-semibold uppercase text-[#6E5660]">
              <th className="px-3 py-2">Metric</th>
              <th className="px-3 py-2">Current</th>
              <th className="px-3 py-2">Projected</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#54152B]/8">
            {card.rows.map((row) => (
              <tr key={row.label}>
                <td className="px-3 py-2 font-medium text-[#241017]">
                  {row.label}
                </td>
                <td className="px-3 py-2 text-[#6E5660]">{row.before}</td>
                <td className="px-3 py-2 font-bold text-[#54152B]">
                  {row.after}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {card.recommendation && (
        <p className="mt-2.5 text-xs leading-relaxed text-[#54152B]">
          <strong>Tip:</strong> {card.recommendation}
        </p>
      )}
    </div>
  );
}

function ComparisonCard({ card, formatMoney }) {
  const rows = [
    {
      label: 'Monthly Income',
      a: formatMoney(card.planA.metrics.monthlyIncome),
      b: formatMoney(card.planB.metrics.monthlyIncome),
    },
    {
      label: 'Total Expenses',
      a: formatMoney(card.planA.metrics.totalExpenses),
      b: formatMoney(card.planB.metrics.totalExpenses),
    },
    {
      label: 'Monthly Savings',
      a: formatMoney(card.planA.metrics.monthlySavings),
      b: formatMoney(card.planB.metrics.monthlySavings),
    },
    {
      label: 'Savings %',
      a: `${card.planA.metrics.savingsPercentage}%`,
      b: `${card.planB.metrics.savingsPercentage}%`,
    },
    {
      label: 'EMI Burden',
      a: formatMoney(card.planA.metrics.emi),
      b: formatMoney(card.planB.metrics.emi),
    },
    {
      label: 'Available Balance',
      a: formatMoney(card.planA.metrics.availableBalance),
      b: formatMoney(card.planB.metrics.availableBalance),
    },
  ];

  return (
    <div className="mt-3 rounded-xl border border-[#54152B]/15 bg-[#FFF8EC]/70 p-3.5">
      <p className="text-xs font-bold text-[#54152B]">
        Plan Comparison Matrix
      </p>
      <div className="mt-2.5 overflow-x-auto rounded-lg border border-[#54152B]/10 bg-white">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#54152B]/10 text-[10px] font-semibold uppercase text-[#6E5660]">
              <th className="px-3 py-2">Metric</th>
              <th className="px-3 py-2 text-[#54152B]">{card.planA.name}</th>
              <th className="px-3 py-2 text-[#7A1F3D]">{card.planB.name}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#54152B]/8">
            {rows.map((row) => (
              <tr key={row.label}>
                <td className="px-3 py-2 font-medium text-[#241017]">
                  {row.label}
                </td>
                <td className="px-3 py-2 font-semibold text-[#241017]">
                  {row.a}
                </td>
                <td className="px-3 py-2 font-semibold text-[#241017]">
                  {row.b}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SimulationCard({ simulation, formatMoney }) {
  if (!simulation?.results) return null;
  const results = simulation.results;
  const rows = [
    {
      label: 'Monthly Income',
      before: formatMoney(results.currentMonthlyIncome),
      after: formatMoney(results.hypotheticalMonthlyIncome),
    },
    {
      label: 'Monthly Expenses',
      before: formatMoney(results.currentMonthlyExpenses),
      after: formatMoney(results.hypotheticalMonthlyExpenses),
    },
    {
      label: 'Monthly Cash Flow',
      before: formatMoney(results.currentMonthlySavings),
      after: formatMoney(results.hypotheticalCashFlowAfterAllocations),
    },
  ];

  return (
    <div className="mt-3 rounded-xl border border-amber-300/60 bg-amber-50/60 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#54152B]">
          Hypothetical Simulation
        </p>
        <Badge variant={results.isNegativeCashFlow ? 'warning' : 'success'}>
          {results.isNegativeCashFlow ? 'Negative Cash Flow' : 'Projected'}
        </Badge>
      </div>
      <div className="mt-2.5 overflow-x-auto rounded-lg border border-[#54152B]/10 bg-white">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#54152B]/10 text-[10px] font-semibold uppercase text-[#6E5660]">
              <th className="px-3 py-2">Metric</th>
              <th className="px-3 py-2">Before</th>
              <th className="px-3 py-2">After</th>
            </tr>
          </thead>
          <tbody className="divide-y border-[#54152B]/8">
            {rows.map((row) => (
              <tr key={row.label}>
                <td className="px-3 py-2 font-medium text-[#241017]">
                  {row.label}
                </td>
                <td className="px-3 py-2 text-[#6E5660]">{row.before}</td>
                <td className="px-3 py-2 font-bold text-[#54152B]">
                  {row.after}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg bg-white p-2.5">
          <p className="text-[10px] text-[#6E5660]">Monthly Impact</p>
          <p className="mt-0.5 font-bold text-[#54152B]">
            {formatMoney(results.monthlyDifference)}
          </p>
        </div>
        <div className="rounded-lg bg-white p-2.5">
          <p className="text-[10px] text-[#6E5660]">Annual Projection</p>
          <p className="mt-0.5 font-bold text-[#54152B]">
            {formatMoney(results.annualProjectedDifference)}
          </p>
        </div>
      </div>
      <p className="mt-2.5 text-xs text-[#6E5660]">
        Savings rate: {results.savingsRateBefore}% → {results.savingsRateAfter}%.
        {' '}This is hypothetical and has not changed any financial records.
      </p>
    </div>
  );
}

function PendingActionCard({
  pendingAction,
  onConfirm,
  onCancel,
  isProcessing,
}) {
  if (!pendingAction) return null;
  if (pendingAction.status && pendingAction.status !== 'pending') {
    return (
      <div className="mt-3 rounded-xl border border-[#54152B]/15 bg-white p-3 text-xs text-[#6E5660]">
        Action {pendingAction.status}.
      </div>
    );
  }
  const preview = pendingAction.preview || {};
  return (
    <div className="mt-3 rounded-xl border border-[#54152B]/20 bg-[#FFF8EC]/80 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#54152B]">
          {preview.title || 'Financial Action'}
        </p>
        <Badge variant="warning">Confirmation Required</Badge>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-[#6E5660]">
        {pendingAction.previewText ||
          preview.description ||
          'Review this action before it changes financial records.'}
      </p>
      {preview.currentValue !== null &&
        preview.currentValue !== undefined && (
          <p className="mt-1 text-[11px] text-[#6E5660]">
            Current: {String(preview.currentValue)} → Proposed:{' '}
            {String(preview.proposedValue)}
          </p>
        )}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={isProcessing}
          onClick={() => onConfirm(pendingAction.actionId)}
          className="rounded-lg bg-[#54152B] px-3 py-1.5 text-xs font-bold text-[#FFF8EC] disabled:opacity-50"
        >
          Confirm
        </button>
        <button
          type="button"
          disabled={isProcessing}
          onClick={() => onCancel(pendingAction.actionId)}
          className="rounded-lg border border-[#54152B]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#54152B] disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

/**
 * Renders an individual user or AI assistant message bubble,
 * including embedded summary, scenario, or comparison cards.
 */
export default function ChatMessageCard({
  message,
  formatMoney,
  onConfirmAction,
  onCancelAction,
  actionProcessingId,
}) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#54152B] text-[#FFF8EC]">
          <Bot className="h-4 w-4" />
        </div>
      )}

      <div
        className={`max-w-2xl animate-fade-slide-up rounded-2xl px-4 py-3 text-sm ${
          isUser
            ? 'bg-[#54152B] text-[#FFF8EC]'
            : 'border border-[#54152B]/12 bg-white text-[#241017] shadow-2xs'
        }`}
      >
        {!isUser && message.toolUsed && (
          <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-[#7A1F3D]">
            <Cpu className="h-3 w-3" />
            <span>{message.toolUsed}</span>
          </div>
        )}

        <MessageMarkdown content={message.content} isUser={isUser} />

        {message.card?.type === 'summary' && (
          <SummaryCard card={message.card} />
        )}
        {message.card?.type === 'scenario' && (
          <ScenarioCard card={message.card} />
        )}
        {message.card?.type === 'comparison' && (
          <ComparisonCard card={message.card} formatMoney={formatMoney} />
        )}
        {message.simulation && (
          <SimulationCard
            simulation={message.simulation}
            formatMoney={formatMoney}
          />
        )}
        {message.pendingAction && (
          <PendingActionCard
            pendingAction={message.pendingAction}
            onConfirm={onConfirmAction}
            onCancel={onCancelAction}
            isProcessing={
              actionProcessingId === message.pendingAction.actionId
            }
          />
        )}
      </div>

      {isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FFF8EC] text-[#54152B] ring-1 ring-[#54152B]/15">
          <User className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}
