import { formatScore, getScoreToneClass, type HistorySession } from '../data/studioData';

interface HistoryViewProps {
  history: HistorySession[];
  compareIds: string[];
  dbError?: string | null;
  onToggleCompare: (id: string) => void;
  onClearCompare: () => void;
  onOpenSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onExportReport: () => void;
}

export function HistoryView({
  history,
  compareIds,
  dbError,
  onToggleCompare,
  onClearCompare,
  onOpenSession,
  onDeleteSession,
  onExportJson,
  onExportCsv,
  onExportReport,
}: HistoryViewProps) {
  const comparedSessions = compareIds
    .map((id) => history.find((h) => h.id === id))
    .filter((s): s is HistorySession => Boolean(s));

  return (
    <section className="flex flex-col gap-gutter-lg">
      {dbError && (
        <div
          role="alert"
          className="px-gutter-md py-gutter-sm rounded-lg bg-warning-soft text-on-warning-amber font-label text-label-sm border border-warning-amber/40"
        >
          {dbError}
        </div>
      )}
      <article className="p-gutter-lg rounded-xl studio-glass border border-light-surface-container-lowest/90 shadow-xl flex flex-col gap-gutter-md">
        <header className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface">
              Analysis History &amp; Exports
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Select any two runs to compare side by side, or export reports
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            <button
              type="button"
              onClick={onExportJson}
              className="px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low text-light-primary font-label text-label-lg hover:bg-light-surface-container transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              Export JSON
            </button>
            <button
              type="button"
              onClick={onExportCsv}
              className="px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low text-light-secondary font-label text-label-lg hover:bg-light-surface-container transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={onExportReport}
              className="px-gutter-md py-gutter-xs rounded-full bg-gradient-to-r from-light-primary-container to-light-secondary-container text-light-on-primary font-label text-label-lg hover:opacity-95 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              Print Report View
            </button>
          </div>
        </header>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant/60">
                <th className="py-gutter-sm px-gutter-sm font-label text-label-sm text-light-on-surface-variant">
                  Compare
                </th>
                <th className="py-gutter-sm px-gutter-sm font-label text-label-sm text-light-on-surface-variant">
                  Session
                </th>
                <th className="py-gutter-sm px-gutter-sm font-label text-label-sm text-light-on-surface-variant">
                  Modalities
                </th>
                <th className="py-gutter-sm px-gutter-sm font-label text-label-sm text-light-on-surface-variant">
                  Fused Score
                </th>
                <th className="py-gutter-sm px-gutter-sm font-label text-label-sm text-light-on-surface-variant">
                  Verdict
                </th>
                <th className="py-gutter-sm px-gutter-sm font-label text-label-sm text-light-on-surface-variant">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                  >
                    No saved analysis sessions yet. Run an analysis in Text Lab and save it here.
                  </td>
                </tr>
              ) : (
                history.map((item) => {
                  const checked = compareIds.includes(item.id);
                  return (
                    <tr
                      key={item.id}
                      className="border-b border-light-outline-variant/30 hover:bg-light-surface-container-low/50 transition-colors"
                    >
                      <td className="py-gutter-sm px-gutter-sm">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleCompare(item.id)}
                          aria-label={`Compare ${item.title}`}
                          className="rounded text-light-primary focus:ring-light-primary cursor-pointer"
                        />
                      </td>
                      <td className="py-gutter-sm px-gutter-sm font-body text-body-md text-light-on-surface font-medium">
                        {item.title}
                      </td>
                      <td className="py-gutter-sm px-gutter-sm font-label text-label-sm text-light-on-surface-variant">
                        {item.modalities}
                      </td>
                      <td className="py-gutter-sm px-gutter-sm">
                        <span
                          className={`px-2 py-0.5 rounded-full font-mono text-mono-md tabular-nums ${getScoreToneClass(item.score)}`}
                        >
                          {formatScore(item.score)}
                        </span>
                      </td>
                      <td className="py-gutter-sm px-gutter-sm font-body text-body-md text-light-on-surface">
                        {item.verdict}
                      </td>
                      <td className="py-gutter-sm px-gutter-sm">
                        <div className="flex items-center gap-gutter-sm">
                          <button
                            type="button"
                            onClick={() => onOpenSession(item.id)}
                            className="text-label-sm font-label text-light-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded"
                          >
                            Open
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSession(item.id)}
                            className="text-label-sm font-label text-negative hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-negative rounded"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {comparedSessions.length >= 2 && (
          <div className="p-gutter-md rounded-md bg-light-surface-container-low/90 border border-light-primary/30 flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-title text-title-md text-light-on-surface">
                Side-by-Side Comparison
              </h3>
              <button
                type="button"
                onClick={onClearCompare}
                className="text-label-sm font-label text-light-primary hover:underline focus:outline-none"
              >
                Clear Selection
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              {comparedSessions.map((it) => (
                <div
                  key={it.id}
                  className="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant/50 flex flex-col gap-1"
                >
                  <span className="font-title text-title-md text-light-on-surface">
                    {it.title}
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    {it.modalities} · {it.date}
                  </span>
                  <span className="font-mono text-headline-md text-light-primary tabular-nums mt-1">
                    {formatScore(it.score)}
                  </span>
                  <span className="font-body text-body-md text-light-on-surface">{it.verdict}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </article>
    </section>
  );
}
