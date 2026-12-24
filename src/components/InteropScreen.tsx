import { useCallback, useState } from 'react';
import { ArrowLeft, Check, Copy, Download } from 'lucide-react';
import { copyText, downloadText } from '../engine/download';
import type { LoopPlan, LoopProgress } from '../engine/loop';
import { FILE_OPTIONS, fileNameFor, specContents } from '../engine/spec';
import type { Theme, ToolId } from '../types';
import { ThemeToggle, Wordmark } from './ui';

interface ToolRow {
  name: string;
  file: string;
  where: string;
  docsLabel: string;
  docsUrl: string;
  pick: ToolId;
}

const TOOL_ROWS: ToolRow[] = [
  {
    name: 'Claude Code',
    file: 'CLAUDE.md',
    where: 'Project root, or .claude/CLAUDE.md inside the project folder.',
    docsLabel: 'Official docs',
    docsUrl: 'https://code.claude.com/docs/en/memory',
    pick: 'claude',
  },
  {
    name: 'OpenAI Codex',
    file: 'AGENTS.md',
    where: 'Project root. Codex reads it from the root down to the folder where you start it.',
    docsLabel: 'Official docs',
    docsUrl: 'https://developers.openai.com/codex/guides/agents-md',
    pick: 'agents',
  },
  {
    name: 'Cursor',
    file: 'AGENTS.md',
    where: 'Project root. Cursor also reads rules kept in .cursor/rules.',
    docsLabel: 'Official docs',
    docsUrl: 'https://cursor.com/docs/rules',
    pick: 'agents',
  },
  {
    name: 'Gemini CLI',
    file: 'GEMINI.md',
    where: 'Project root (the workspace folder).',
    docsLabel: 'Official docs',
    docsUrl: 'https://geminicli.com/docs/cli/gemini-md/',
    pick: 'gemini',
  },
  {
    name: 'GitHub Copilot',
    file: 'copilot-instructions.md',
    where: 'Inside the .github folder: .github/copilot-instructions.md.',
    docsLabel: 'Official docs',
    docsUrl:
      'https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/add-custom-instructions/add-repository-instructions',
    pick: 'copilot',
  },
];

export function InteropScreen({
  plan,
  progress,
  theme,
  onTheme,
  onBack,
  onStartOver,
}: {
  plan: LoopPlan;
  progress: LoopProgress;
  theme: Theme;
  onTheme: () => void;
  onBack: () => void;
  onStartOver: () => void;
}) {
  const [tool, setTool] = useState<ToolId>('any');
  const [copied, setCopied] = useState(false);
  const [announce, setAnnounce] = useState('');
  const fileName = fileNameFor(tool);
  const markdown = progress.markdown;
  const complete = progress.complete;
  const contents = specContents(complete ? plan.spec.finalMarkdown : markdown);
  const toolLabel =
    tool === 'agents' ? 'OpenAI Codex and Cursor' : TOOL_ROWS.find((row) => row.pick === tool)?.name;

  const handleCopy = useCallback(async () => {
    const ok = await copyText(markdown);
    if (ok) {
      setCopied(true);
      setAnnounce('Spec copied to the clipboard.');
      window.setTimeout(() => setCopied(false), 2200);
    } else {
      setAnnounce('Copy did not work in this browser. Use Download instead.');
    }
  }, [markdown]);

  const handleDownload = useCallback(() => {
    downloadText(fileName, markdown);
    setAnnounce(`Download started: ${fileName}.`);
  }, [fileName, markdown]);

  return (
    <div className="vx-page">
      <header>
        <div className="vx-shell vx-topbar">
          <Wordmark />
          <div className="vx-topbar__right">
            <ThemeToggle theme={theme} onToggle={onTheme} />
            <button
              type="button"
              className="vx-btn vx-btn--quiet vx-btn--xs"
              onClick={onBack}
              aria-label="Back to the loop"
            >
              <ArrowLeft size={14} strokeWidth={1.25} aria-hidden="true" />
              Back<span className="vx-topbar__more"> to the loop</span>
            </button>
            <button type="button" className="vx-btn vx-btn--quiet vx-btn--xs" onClick={onStartOver}>
              Start over
            </button>
          </div>
        </div>
        <div className="vx-progress" aria-hidden="true">
          <span style={{ width: `${progress.percent}%` }} />
        </div>
      </header>

      <main id="vx-main" className="vx-shell vx-interop">
        <div className="vx-interop__main">
          <p className="vx-eyebrow">Your spec file</p>
          <h1 id="vx-page-title" className="vx-h1 vx-h1--sm" tabIndex={-1}>
            Use it in your coding tool.
          </h1>
          <p className="vx-lede">
            One plain markdown file. Download it and put it in your project folder, or paste it into the first
            message of any coding tool.
          </p>

          <div className="vx-download">
            <div className="vx-download__row">
              <label className="vx-sr" htmlFor="vx-file-name">
                File name
              </label>
              <select
                id="vx-file-name"
                className="vx-select"
                value={tool}
                onChange={(event) => setTool(event.target.value as ToolId)}
              >
                {FILE_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="vx-btn vx-btn--ghost"
                onClick={handleCopy}
                disabled={!complete}
                aria-label={copied ? 'Spec copied' : 'Copy the spec text'}
              >
                {copied ? (
                  <Check size={16} strokeWidth={1.25} aria-hidden="true" />
                ) : (
                  <Copy size={16} strokeWidth={1.25} aria-hidden="true" />
                )}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                className="vx-btn vx-btn--primary"
                onClick={handleDownload}
                disabled={!complete}
                aria-label={`Download ${fileName}`}
              >
                <Download size={16} strokeWidth={1.25} aria-hidden="true" />
                Download
              </button>
            </div>
            <p className="vx-download__meta">
              <span>
                Saved as <strong>{fileName}</strong>
              </span>
              <span>
                {progress.words} words · {contents.length} sections · {progress.total} turns
              </span>
            </p>
            {!complete ? (
              <p className="vx-field-help">
                Download and Copy turn on when the loop finishes. {progress.percent}% done so far.
              </p>
            ) : null}
            {plan.stub ? (
              <p className="vx-field-help">
                Local stub: no model key is connected. The file was written by local rules, not by a model.
              </p>
            ) : null}
          </div>

          <section className="vx-section" aria-labelledby="vx-put-title">
            <p className="vx-eyebrow">Option one</p>
            <h2 id="vx-put-title" className="vx-section__title">
              Put it in your project folder
            </h2>
            <p className="vx-section__lede">
              {tool === 'any'
                ? 'Pick your tool below. Save the file under the name in the middle column, in the folder where it belongs.'
                : `For ${toolLabel}, save the file as ${fileName}${tool === 'copilot' ? ' inside the .github folder' : ' in the project root'}.`}
            </p>
            <ul className="vx-tools">
              {TOOL_ROWS.map((row) => (
                <li key={row.name} className="vx-tool">
                  <div>
                    <div className="vx-tool__name">{row.name}</div>
                    <a
                      className="vx-tool__docs"
                      href={row.docsUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${row.name}: ${row.docsLabel} (opens in a new tab)`}
                    >
                      {row.docsLabel}
                    </a>
                  </div>
                  <div className="vx-tool__file">{row.file}</div>
                  <p className="vx-tool__where">{row.where}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="vx-section" aria-labelledby="vx-place-title">
            <p className="vx-eyebrow">Option two</p>
            <h2 id="vx-place-title" className="vx-section__title">
              Or paste it in
            </h2>
            <p className="vx-section__lede">
              This works in any coding tool, including ones not listed above.
            </p>
            <ol className="vx-paste">
              <li>Copy the spec with the Copy button above.</li>
              <li>Open your coding tool and start a new chat in your project.</li>
              <li>
                Paste the spec, then add one line: <code>Build this spec. Follow every rule in it.</code>
              </li>
            </ol>
          </section>

          <section className="vx-section" aria-labelledby="vx-inside-title">
            <p className="vx-eyebrow">Inside the file</p>
            <h2 id="vx-inside-title" className="vx-section__title">
              What you are handing over
            </h2>
            <p className="vx-section__lede">
              {complete
                ? 'Every line comes from your answers and the look you picked. Nothing is guessed.'
                : 'Sections appear as the team finishes them. Unknown facts are marked NEEDS OWNER.'}
            </p>
            <ul className="vx-contents">
              {contents.map((row, index) => (
                <li key={row.title}>
                  <span>
                    <span className="vx-contents__num">{String(index + 1).padStart(2, '0')}</span> {row.title}
                  </span>
                  <span className="vx-contents__words">{row.words} words</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="vx-section" aria-labelledby="vx-checked-title">
            <p className="vx-eyebrow">Tests</p>
            <h2 id="vx-checked-title" className="vx-section__title">
              What Vortex checked
            </h2>
            <div className="vx-limits">
              <div className="vx-card vx-limits__col">
                <p className="vx-eyebrow">Tested in this build</p>
                <ul>
                  <li>
                    The wizard answers flow into the finished spec file, and every exported file passes a
                    full check: 16 sections, 4 build steps, open items.
                  </li>
                  <li>Copy and download work in Chromium, Firefox and WebKit at 1440px and 375px, in light and dark.</li>
                  <li>Text and control borders pass a measured contrast check in light and dark.</li>
                  <li>All 14 house rules are written into the file.</li>
                  <li>Start over asks before it clears a built spec.</li>
                </ul>
              </div>
              <div className="vx-card vx-limits__col">
                <p className="vx-eyebrow">Not tested</p>
                <ul>
                  <li>A real coding tool reading this file.</li>
                  <li>Real model calls for the seven helpers. The loop is a local stub with no key.</li>
                  <li>A real screen reader, and Safari on a Mac beyond the WebKit engine.</li>
                  <li>Your exact tool version.</li>
                </ul>
              </div>
            </div>
          </section>

          <p className="vx-footnote">
            Vortex writes this file. It does not run or connect to these tools. File names checked on 23 December
            2026 against the official docs linked beside each tool.
          </p>
        </div>

        <aside className="vx-interop__side" aria-label="File summary">
          <div className="vx-interop__side-card vx-card">
            <p className="vx-eyebrow">File summary</p>
            <p style={{ marginTop: 12 }}>
              <strong>{fileName}</strong>
              <br />
              {progress.words} words · {progress.percent}% done
            </p>
            <p>
              Plain markdown. No keys, no scripts and no account. It says what to build, who it is for, how it
              should look, how to build it and how to check it.
            </p>
            <p>
              <strong>First line to add:</strong>
              <br />
              Build this spec. Follow every rule in it.
            </p>
            <p>
              <strong>One project at a time.</strong> Answers and files stay in this browser. Vortex does not keep a
              history of older projects yet.
            </p>
          </div>
        </aside>
      </main>

      <div className="vx-sr" role="status" aria-live="polite">
        {announce}
      </div>
    </div>
  );
}
