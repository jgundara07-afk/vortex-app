import { useState } from 'react';
import { referenceById } from '../refs.ts';
import { TOOL_IDS, TOOL_LABELS, type ToolId } from '../schema.ts';
import { scoreForStack, scoreStack } from '../score.ts';
import { stackById } from '../stacks.ts';
import { goToLoop, goToStep } from '../workflow.ts';
import { CopyButton, DownloadButton, EditPanel, LintList, Meter, Tag, TokenChips, cx } from './common.tsx';
import type { ScreenProps } from './types.ts';

type TabId = 'prompt' | 'prd' | 'checks' | 'refs';

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'prompt', label: 'Prompt' },
  { id: 'prd', label: 'PRD' },
  { id: 'checks', label: 'Checks' },
  { id: 'refs', label: 'References' },
];

const TOOL_NOTES: Record<ToolId, string> = {
  chat: 'Paste it as the first message in the chat.',
  claude: 'Save it as CLAUDE.md in the project root.',
  opencode: 'Save it as AGENTS.md, or run /vortex inside OpenCode.',
  codex: 'Save it as AGENTS.md in the project root.',
  freebuff: 'Paste it as the Freebuff task message.',
};

export function ShipScreen({ session, compiled, evaluation, onSession, go, notify }: ScreenProps) {
  const [tab, setTab] = useState<TabId>('prompt');
  const tool = session.build.tool;
  const exportName = compiled.exportNames[tool];
  const exportText = compiled.exports[tool];
  const tokens = compiled.tokens;
  const ref = referenceById(tokens.referenceId);
  const stack = stackById(session.stackId);
  const toolLabel = TOOL_LABELS[tool];
  const cli = `node bin/vortex.mjs --file brief.md --tool ${tool} --out .vortex --stdout`;
  const passCount = compiled.lint.filter((check) => check.pass).length;
  const flow = session.depth === 'flow';
  const FLOW_TABS: Record<TabId, string> = { prompt: 'Prompt', prd: 'Plain plan', checks: 'Checks', refs: 'Look and tools' };

  return (
    <div className="v3-page v3-page--wide">
      <p className="v3-eyebrow">{flow ? 'Step 5 of 6 · Your prompt' : '05 · Ship'}</p>
      <h1 className="v3-h1 v3-step-title" tabIndex={-1}>Ship it.</h1>
      <p className="v3-lede">
        {flow
          ? 'Copy the prompt into your coding tool. That is all it needs. The Plain plan tab shows the same thing in words for people. Everything here runs on this device with local rules: no key, nothing sent.'
          : 'Copy the prompt into your coding tool. The PRD is the human copy. Local rules only, no model key, nothing leaves this browser.'}
      </p>

      <div className="v3-toolrow">
        <span className="v3-label" id="v3-ship-tool-label">For</span>
        <div className="v3-options v3-options--row" role="group" aria-labelledby="v3-ship-tool-label">
          {TOOL_IDS.map((id) => (
            <button
              key={id}
              type="button"
              className={cx('v3-option v3-option--tight', tool === id && 'is-on')}
              aria-pressed={tool === id}
              onClick={() => onSession({ ...session, build: { ...session.build, tool: id } })}
            >
              <span className="v3-option__label">{TOOL_LABELS[id]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="v3-ship">
        <div className="v3-ship__main">
          <div className="v3-card v3-exportbar">
            <div>
              <p className="v3-eyebrow">{flow ? `Ready to paste · ${toolLabel}` : `Export · ${toolLabel}`}</p>
              <p className="v3-exportbar__file">{exportName}</p>
              <p className="v3-note">{TOOL_NOTES[tool]} {compiled.wordCount} words · 12 parts · {compiled.acceptance.length} checks.</p>
            </div>
            <div className="v3-exportbar__actions">
              <CopyButton
                text={exportText}
                label={`Copy prompt for ${toolLabel}`}
                copiedLabel={`Copied for ${toolLabel}`}
                className="v3-btn v3-btn--primary"
                notify={notify}
              />
              <DownloadButton fileName={exportName} text={exportText} label={`Download ${exportName}`} notify={notify} />
            </div>
          </div>

          <div className="v3-tabs" role="tablist" aria-label="Spec views">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`v3-tab-${item.id}`}
                aria-selected={tab === item.id}
                aria-label={item.label}
                aria-controls={`v3-panel-${item.id}`}
                className={cx('v3-tab', tab === item.id && 'is-on')}
                onClick={() => setTab(item.id)}
              >
                {flow ? FLOW_TABS[item.id] : item.label}
              </button>
            ))}
          </div>

          {tab === 'prompt' && (
            <section id="v3-panel-prompt" role="tabpanel" aria-labelledby="v3-tab-prompt" className="v3-tabpanel">
              <pre className="v3-doc" tabIndex={0} aria-label={`${exportName} preview`}>{exportText}</pre>
            </section>
          )}

          {tab === 'prd' && (
            <section id="v3-panel-prd" role="tabpanel" aria-labelledby="v3-tab-prd" className="v3-tabpanel">
              <div className="v3-prd">
                {compiled.prdSections.map((section, index) => (
                  <article key={section.id} className="v3-prd__section">
                    <h3><span className="v3-eyebrow">{String(index + 1).padStart(2, '0')}</span> {section.title}</h3>
                    <div className="v3-prd__body">{section.body}</div>
                  </article>
                ))}
              </div>
              <div className="v3-prd__actions">
                <DownloadButton fileName="VORTEX-SPEC.md" text={`${compiled.prdMarkdown}\n`} label="Download PRD" notify={notify} />
                <CopyButton text={compiled.prdMarkdown} label="Copy PRD" copiedLabel="Copied PRD" className="v3-btn v3-btn--ghost" notify={notify} />
              </div>
            </section>
          )}

          {tab === 'checks' && (
            <section id="v3-panel-checks" role="tabpanel" aria-labelledby="v3-tab-checks" className="v3-tabpanel">
              <div className="v3-card">
                <div className="v3-sectionhead v3-sectionhead--tight">
                  <h2 className="v3-h2">Linter</h2>
                  <Tag tone={compiled.lintPass ? 'ok' : 'signal'}>{passCount}/{compiled.lint.length} PASS</Tag>
                </div>
                <LintList checks={compiled.lint} />
              </div>
              <div className="v3-card">
                <div className="v3-sectionhead v3-sectionhead--tight">
                  <h2 className="v3-h2">Acceptance checks</h2>
                  <span className="v3-note">{compiled.acceptance.length} checks · six is the floor</span>
                </div>
                <ul className="v3-checks">
                  {compiled.acceptance.map((check) => (
                    <li key={check.id}>
                      <span className="v3-checks__box" aria-hidden="true" />
                      <span><Tag tone="muted">{check.group.toUpperCase()}</Tag> {check.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="v3-card">
                <div className="v3-sectionhead v3-sectionhead--tight">
                  <h2 className="v3-h2">Commands and example output</h2>
                  <span className="v3-note">Part 11 of the prompt</span>
                </div>
                <ul className="v3-commands">
                  {compiled.commands.map((item) => (
                    <li key={item.cmd}>
                      <code>{item.cmd}</code>
                      <span>{item.example}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {tab === 'refs' && (
            <section id="v3-panel-refs" role="tabpanel" aria-labelledby="v3-tab-refs" className="v3-tabpanel">
              <div className="v3-card v3-refdetail">
                <div className="v3-sectionhead v3-sectionhead--tight">
                  <h2 className="v3-h2">{tokens.name}</h2>
                  <span className="v3-note">Curated seed · checked 2026-12-23 · no live search</span>
                </div>
                <p className="v3-help">{ref.line} Close to {ref.closeTo}. Good for: {ref.goodFor}</p>
                <TokenChips session={session} />
                <h3 className="v3-label">Design fences written into the prompt</h3>
                <ul className="v3-fences">
                  {compiled.fences.map((line) => <li key={line}>{line}</li>)}
                </ul>
                <h3 className="v3-label">Sources</h3>
                <ul className="v3-sources">
                  {ref.sources.map((source) => (
                    <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.label}</a> <span>{source.url}</span></li>
                  ))}
                </ul>
              </div>
              <div className="v3-card">
                <div className="v3-sectionhead v3-sectionhead--tight">
                  <h2 className="v3-h2">{stack.name}</h2>
                  <Tag tone="ok">EVAL {scoreStack(stack, session.raw)}/10 THIS BRIEF</Tag>
                </div>
                <p className="v3-help">{stack.why} Mean {scoreForStack(stack.id).score}/10 over {scoreForStack(stack.id).total} eval briefs (rules-based, no model).</p>
                <ul className="v3-fences">
                  {stack.libs.map((lib) => <li key={lib.name}><code>{lib.name}@{lib.version}</code> — {lib.why}</li>)}
                </ul>
                <p className="v3-note">Cost: {stack.cost} {stack.seedNote}</p>
              </div>
            </section>
          )}

          <section className="v3-cli" aria-label="Command line">
            <p className="v3-eyebrow">{flow ? 'Or run it from a terminal with /vortex' : 'Or run it from the terminal with /vortex'}</p>
            <pre className="v3-cli__code" tabIndex={0}>{cli}</pre>
            <div className="v3-cli__row">
              <CopyButton text={cli} label="Copy CLI command" copiedLabel="Copied command" className="v3-btn v3-btn--ghost v3-btn--sm" notify={notify} />
              <span className="v3-note">
                Repo command templates: commands/opencode/vortex.md and commands/claude/vortex.md. The CLI writes AGENTS.md, VORTEX-PROMPT.md, VORTEX-SPEC.md, REFERENCES.md and vortex-session.json.
              </span>
            </div>
          </section>
        </div>

        <aside className="v3-ship__side" aria-label="Completeness and actions">
          <div className="v3-card">
            <Meter percent={evaluation.completeness.percent} label="Completeness" items={evaluation.completeness.items.map((item) => ({ id: item.id, label: item.label, done: item.done }))} />
            {evaluation.completeness.missing.length > 0 && (
              <div className="v3-callout">
                <p className="v3-callout__title">Still open</p>
                <ul>
                  {evaluation.completeness.missing.map((line) => <li key={line}>{line}</li>)}
                </ul>
                <button type="button" className="v3-btn v3-btn--ghost v3-btn--sm" onClick={() => go('decide')}>Back to Decide</button>
              </div>
            )}
          </div>
          <div className="v3-card v3-ship__status">
            <Tag tone={compiled.lintPass && compiled.gaps === 0 && compiled.conflicts === 0 ? 'ok' : 'signal'}>
              {compiled.lintPass && compiled.gaps === 0 && compiled.conflicts === 0 ? 'READY TO PASTE' : 'NEEDS REVIEW'}
            </Tag>
            <p className="v3-note">
              {passCount}/{compiled.lint.length} {flow ? 'checks' : 'linter checks'} pass · {evaluation.gaps} {flow ? 'unanswered' : 'open questions'} · {compiled.conflicts} {flow ? 'clashes' : 'conflicts'}
            </p>
            <button type="button" className="v3-btn v3-btn--ghost" onClick={() => onSession(goToLoop(session))}>
              {flow ? 'Practice the steps' : 'Start the loop'}
            </button>
            <button type="button" className="v3-btn v3-btn--quiet v3-btn--sm" onClick={() => onSession(goToStep(session, 'decide'))}>
              {flow ? 'Back: your choices' : 'Back to Decide'}
            </button>
          </div>
        </aside>
      </div>

      <EditPanel session={session} onSession={onSession} notify={notify} />
    </div>
  );
}
