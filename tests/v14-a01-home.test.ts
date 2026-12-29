import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(process.cwd());
const app = readFileSync(join(root, 'src/v2/Slice2App.tsx'), 'utf8');
const css = readFileSync(join(root, 'src/v14/r4-home.css'), 'utf8');

describe('V14-A01 Home screen inside the window shell', () => {
  it('renders a named Home screen with the Vortex mark, muted purple accent and a start action', () => {
    expect(app).toContain('data-testid="v14-home"');
    expect(app).toContain('data-v14-screen="home"');
    expect(app).toContain('Home · Vortex 14');
    expect(app).toContain('data-testid="v14-home-start"');
    expect(app).toContain('aria-label="Start a new build"');
    expect(app).toContain('Start a new build');
    expect(css).toContain('.v14-home__mark');
    expect(css).toContain('#7c4ddb');
  });

  it('keeps recent projects and a plain empty state inside the Home screen', () => {
    expect(app).toContain('data-testid="v14-home-recent"');
    expect(app).toContain('data-testid="recent-projects"');
    expect(app).toContain('No projects yet. Start a new build and it will show up here.');
  });

  it('does not add a localhost path or a terminal questionnaire to the Home surface', () => {
    const homeBlock = app.slice(app.indexOf("screen === 'home'"), app.indexOf("screen === 'settings'"));
    expect(homeBlock).not.toMatch(/localhost:\d+/);
    expect(homeBlock).not.toContain('http://');
    expect(homeBlock).not.toContain('Question 1 of');
  });
});
