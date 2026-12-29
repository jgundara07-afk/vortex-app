// Lane D: provider setup catalogue. Four providers are visible to everyone, not behind Pro.
// Vortex never collects credentials: "Sign in" opens the provider's own login flow in a visible terminal.
export interface ProviderSetup {
  id: 'codex' | 'claude' | 'opencode' | 'freebuff';
  name: string;
  command: string;
  install: string;
  signInCommand: string;
  model: string;
  cost: string;
  privacy: string;
}

export const PROVIDERS: ProviderSetup[] = [
  {
    id: 'codex',
    name: 'Codex',
    command: 'codex',
    install: 'npm install -g @openai/codex',
    signInCommand: 'codex login',
    model: 'Your Codex account default. Vortex does not pick or change the model.',
    cost: 'Billed by OpenAI to your own account. Vortex does not charge and does not see your bill.',
    privacy: 'Runs as a CLI in your folder on this computer. Your prompt and code go to OpenAI under your account.',
  },
  {
    id: 'claude',
    name: 'Claude Code',
    command: 'claude',
    install: 'npm install -g @anthropic-ai/claude-code',
    signInCommand: 'claude login',
    model: 'Your Claude Code account default. Vortex does not pick or change the model.',
    cost: 'Billed by Anthropic to your own account. Vortex does not charge and does not see your bill.',
    privacy: 'Runs as a CLI in your folder on this computer. Your prompt and code go to Anthropic under your account.',
  },
  {
    id: 'opencode',
    name: 'OpenCode',
    command: 'opencode',
    install: 'npm install -g opencode-ai',
    signInCommand: 'opencode auth login',
    model: 'Whichever model you connected in OpenCode. Vortex does not pick or change the model.',
    cost: 'Billed by the model provider you connected in OpenCode. OpenCode itself is free.',
    privacy: 'Runs as a CLI in your folder on this computer. Your prompt and code go to the provider you connected.',
  },
  {
    id: 'freebuff',
    name: 'Freebuff',
    command: 'freebuff',
    install: 'Install Freebuff from freebuff.com, then run freebuff login',
    signInCommand: 'freebuff login',
    model: 'Your Freebuff account default. Vortex does not pick or change the model.',
    cost: 'Billed by Freebuff under your own plan. Vortex does not charge and does not see your bill.',
    privacy: 'Runs as a CLI in your folder on this computer. Your prompt and code go to Freebuff under your account.',
  },
];

export function providerById(id: string): ProviderSetup | undefined {
  return PROVIDERS.find((provider) => provider.id === id);
}

/** Honest sign-in state: Vortex never reads credential files or tokens. */
export function signInState(installed: boolean, justChecked: boolean): { state: 'not-installed' | 'needs-check' | 'checked'; label: string } {
  if (!installed) return { state: 'not-installed', label: 'Not installed on this computer' };
  if (justChecked) return { state: 'checked', label: 'Checked again just now. The provider confirms sign-in when you sign in or start a build.' };
  return { state: 'needs-check', label: 'Not checked by Vortex. Vortex never reads or stores credentials.' };
}

export function folderSlug(name: string): string {
  const slug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  return slug || 'my-project';
}

export function folderNameOf(path: string): string {
  const parts = path.replace(/[\\/]+$/, '').split(/[\\/]/);
  return parts[parts.length - 1] || '';
}
