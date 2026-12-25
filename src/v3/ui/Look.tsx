import { useState } from 'react';
import { REFERENCES, suggestReference } from '../../content/references.ts';
import { needsServer } from '../catalog.ts';
import { Preview, Tag, TokenChips, cx } from './common.tsx';
import { resolveTokens } from '../refs.ts';
import { recommendStack, STACKS } from '../stacks.ts';
import { scoreForStack, scoreStack } from '../score.ts';
import { setLook, setStack } from '../workflow.ts';
import type { ScreenProps } from './types.ts';

export function LookScreen({ session, onSession, go }: ScreenProps) {
  const [vp, setVp] = useState<'1440' | '375'>('1440');
  const suggested = suggestReference(session.raw);
  const tokens = resolveTokens(session.look.reference, session.look.accentFrom);
  const recommended = recommendStack(session.functions, session.raw);
  const serverNeeded = needsServer(session.functions);
  const cliNeeded = session.functions.includes('cli');
  const flow = session.depth === 'flow';

  return (
    <div className="v3-page v3-page--wide">
      <p className="v3-eyebrow">{flow ? 'Step 3 of 6 · How it looks' : '03 · Look'}</p>
      <h1 className="v3-h1 v3-step-title" tabIndex={-1}>Pick the look.</h1>
      {flow && (
        <p className="v3-lede">Pick one look. You get its colours, type and corner shape. To use one colour from another look, mix it below. The preview shows your idea in this look.</p>
      )}

      <div className="v3-look">
        <div className="v3-look__main">
          <div className="v3-refs" role="group" aria-label="Design references">
            {REFERENCES.map((ref, index) => {
              const picked = session.look.reference === ref.id;
              return (
                <article key={ref.id} className={cx('v3-card v3-refcard', picked && 'is-picked')}>
                  <button
                    type="button"
                    className="v3-refcard__pick"
                    aria-pressed={picked}
                    aria-label={`Use ${ref.name}`}
                    onClick={() =>
                      onSession(setLook(session, { reference: ref.id, accentFrom: session.look.accentFrom === ref.id ? null : session.look.accentFrom }))
                    }
                  >
                    <span className="v3-refcard__top">
                      <span className="v3-eyebrow">Reference 0{index + 1}</span>
                      <span className="v3-refcard__tags">
                        {suggested === ref.id && <Tag tone="ok">SUGGESTED</Tag>}
                        {picked && <Tag tone="signal">PICKED</Tag>}
                      </span>
                    </span>
                    <span className="v3-refcard__swatches" aria-hidden="true">
                      {Object.values(ref.palette).map((hex) => (
                        <span key={hex} style={{ background: hex }} />
                      ))}
                    </span>
                    <span className="v3-refcard__name">{ref.name}</span>
                    <span className="v3-refcard__line">{ref.line}</span>
                    {flow && (
                      <>
                        <span className="v3-refcard__meta">Feels like {ref.closeTo}</span>
                        <span className="v3-refcard__meta">Good for: {ref.goodFor}</span>
                      </>
                    )}
                  </button>
                  <div className="v3-refcard__sources">
                    {ref.sources.map((source) => (
                      <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
                        {source.label}
                      </a>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="v3-card v3-mix">
            <div className="v3-field">
              <label className="v3-label" htmlFor="v3-accent">{flow ? 'Take one accent colour from another look (optional)' : 'Accent from another reference (optional)'}</label>
              <select
                id="v3-accent"
                className="v3-select"
                value={session.look.accentFrom ?? ''}
                onChange={(event) => onSession(setLook(session, { accentFrom: event.target.value || null }))}
              >
                <option value="">Own accent from {REFERENCES.find((ref) => ref.id === session.look.reference)?.name}</option>
                {REFERENCES.filter((ref) => ref.id !== session.look.reference).map((ref) => (
                  <option key={ref.id} value={ref.id}>
                    {ref.name} accent ({ref.palette.accent})
                  </option>
                ))}
              </select>
            </div>
            <p className="v3-note">{flow ? `Only the accent colour changes. Everything else stays on ${tokens.name}.` : `Mixes only the accent colour. Everything else stays on ${tokens.name}.`}</p>
          </div>

          <section aria-label="Stack recipe">
            <div className="v3-sectionhead">
              <h2 className="v3-h2">{flow ? 'How it will be built' : 'Stack recipe'}</h2>
              <span className="v3-note">{flow ? 'Tools and versions, with a reason for each. Scores use local rules, not a model.' : 'Libraries, versions and why. Eval scores come from the local rules set.'}</span>
            </div>
            <div className="v3-stacks" role="group" aria-label="Stack recipes">
              {STACKS.map((stack) => {
                const picked = session.stackId === stack.id;
                const blocked = (cliNeeded && !stack.caps.cli) || (serverNeeded && !stack.caps.server);
                const mean = scoreForStack(stack.id);
                return (
                  <button
                    key={stack.id}
                    type="button"
                    className={cx('v3-card v3-stack', picked && 'is-picked')}
                    aria-pressed={picked}
                    disabled={blocked}
                    onClick={() => onSession(setStack(session, stack.id))}
                  >
                    <span className="v3-stack__top">
                      <span className="v3-stack__name">{stack.name}</span>
                      <span className="v3-refcard__tags">
                        {recommended === stack.id && <Tag tone="ok">RECOMMENDED</Tag>}
                        {picked && <Tag tone="signal">PICKED</Tag>}
                      </span>
                    </span>
                    <span className="v3-stack__line">{stack.line}</span>
                    <span className="v3-stack__eval">
                      {flow ? 'Fit for this idea' : 'Eval'} {scoreStack(stack, session.raw)}/10 on this brief · mean {mean.score}/10 over {mean.total} briefs
                    </span>
                    <span className="v3-stack__libs">
                      {stack.libs.map((lib) => (
                        <span key={lib.name}><code>{lib.name}@{lib.version}</code> — {lib.why}</span>
                      ))}
                    </span>
                    <span className="v3-stack__meta">Cost: {stack.cost}</span>
                    <span className="v3-stack__meta">{stack.seedNote}</span>
                    {blocked && (
                      <span className="v3-stack__blocked">
                        {cliNeeded ? 'This brief needs a terminal command; this box has none.' : 'This brief needs a server; this box has none.'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="v3-look__side" aria-label="Live token preview">
          <div className="v3-card v3-preview-panel">
            <div className="v3-sectionhead v3-sectionhead--tight">
              <span className="v3-eyebrow">Live token preview ({tokens.name})</span>
              <div className="v3-seg v3-seg--sm" role="group" aria-label="Preview width">
                <button type="button" aria-pressed={vp === '1440'} onClick={() => setVp('1440')}>1440</button>
                <button type="button" aria-pressed={vp === '375'} onClick={() => setVp('375')}>375</button>
              </div>
            </div>
            <Preview session={session} vp={vp} />
            <TokenChips session={session} />
            <p className="v3-note">{flow ? 'Drawn from the look’s colours and type. It is not a screenshot of a finished app.' : 'Preview drawn from the reference tokens. It is not a screenshot of a built app.'}</p>
          </div>
        </aside>
      </div>

      <div className="v3-footer-nav">
        <button type="button" className="v3-btn v3-btn--quiet" onClick={() => go('shape')}>{flow ? 'Back: what it does' : 'Back to Shape'}</button>
        <div className="v3-footer-nav__next">
          <span className="v3-note">{flow ? 'Look' : 'Tokens'}: {tokens.name} · {tokens.accent}</span>
          <button type="button" className="v3-btn v3-btn--primary" onClick={() => go('decide')}>
            {flow ? 'Use this look and go on' : 'Lock tokens and continue'}
          </button>
        </div>
      </div>
    </div>
  );
}
