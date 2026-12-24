// Local eval harness: 10 half-baked briefs + the GPUer backtest fixture. No model, no network.
// Usage: npm run eval   (runs with Node 22.18+ / 24 native TypeScript)
import { runEval } from '../src/v3/eval.ts';

const result = runEval();
console.log('Vortex local eval — 10 briefs + GPUer fixture (rules-based, no model)');
console.log('');
console.log('brief            result  complet  parts  checks  words  lint   gaps  notes');
for (const brief of [...result.briefs, result.fixture]) {
  const notes = brief.warnings.length > 0 ? brief.warnings.join('; ') : 'ok';
  console.log(
    `${brief.title.padEnd(16)} ${(brief.ok ? 'PASS' : 'FAIL').padEnd(7)} ${String(brief.completeness + '%').padEnd(8)} ${String(brief.promptParts).padEnd(6)} ${String(brief.acceptance).padEnd(7)} ${String(brief.words).padEnd(6)} ${(brief.lintPass ? 'pass' : 'FAIL').padEnd(6)} ${String(brief.gaps).padEnd(5)} ${notes}`,
  );
}
console.log('');
console.log('Stack eval (mean over 10 briefs + GPUer fixture):');
for (const stack of result.stacks) {
  console.log(`  ${stack.name.padEnd(22)} ${stack.score.toFixed(1)}/10   score >= 8 on ${stack.passed}/${stack.total}`);
}
console.log('');
console.log(`${result.passed}/${result.total} briefs pass; GPUer fixture: ${result.fixture.ok ? 'PASS' : 'FAIL'}`);
process.exit(result.allOk ? 0 : 1);
