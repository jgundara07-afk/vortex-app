import { externalCard, type DesignCard } from './refcards.ts';
import { guessCategory, searchPhrase } from './rank.ts';

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#3178C6',
  JavaScript: '#F7DF1E',
  Python: '#3776AB',
  Go: '#00ADD8',
  Rust: '#DEA584',
  Ruby: '#CC342D',
  Swift: '#F05138',
  Kotlin: '#7F52FF',
  'C#': '#512BD4',
  Java: '#B07219',
  HTML: '#E34C26',
  CSS: '#563D7C',
  Vue: '#41B883',
  Svelte: '#FF3E00',
  Dart: '#00B4AB',
  PHP: '#4F5D95',
  'C++': '#F34B7D',
  Shell: '#89E051',
  Elixir: '#6E4A7E',
  Clojure: '#DB5855',
};

export interface GitHubRepo {
  full_name: string;
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count?: number;
}

interface SearchReply {
  items?: GitHubRepo[];
}

function repoHits(repo: GitHubRepo, words: string[]): number {
  const hay = `${repo.name ?? ''} ${repo.description ?? ''} ${(repo.topics ?? []).join(' ')}`.toLowerCase();
  if (!hay.trim()) return 0;
  let hits = 0;
  words.forEach((word) => {
    if (hay.includes(word)) hits += 1;
  });
  return hits;
}

/**
 * Optional live supplement: searches public GitHub repos for the idea's strongest words.
 * No key, no login, no scraping behind a wall. Results are checked for a real word hit.
 * Any failure throws and the caller keeps the local library.
 */
export async function searchGithubReferences(raw: string, fetchImpl: typeof fetch = fetch, limit = 3): Promise<DesignCard[]> {
  const phrase = searchPhrase(raw);
  if (!phrase) return [];
  const searchWords = phrase.split(' ').slice(0, 5);
  const query = encodeURIComponent(`(${searchWords.join(' OR ')}) in:name,description,topics stars:>50`);
  const url = `https://api.github.com/search/repositories?q=${query}&sort=stars&order=desc&per_page=${Math.min(15, Math.max(6, limit * 4))}`;
  const response = await fetchImpl(url, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'vortex-v2' },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`github http ${response.status}`);
  const data = (await response.json()) as SearchReply;
  const items = Array.isArray(data.items) ? data.items : [];
  const scored = items
    .filter((item) => item && typeof item.full_name === 'string' && typeof item.html_url === 'string' && typeof item.description === 'string' && item.description.trim().length > 8)
    .map((item) => ({ item, hits: repoHits(item, searchWords), stars: item.stargazers_count ?? 0 }))
    .filter((entry) => entry.hits >= (searchWords.length >= 3 ? 2 : 1))
    .sort((a, b) => b.hits * 100000 + b.stars - (a.hits * 100000 + a.stars))
    .slice(0, limit);
  return scored.map(({ item }) => {
    const description = (item.description ?? '').replace(/\s+/g, ' ').trim();
    const why = description.length > 130 ? `${description.slice(0, 127)}...` : description;
    const topics = Array.isArray(item.topics) ? item.topics.filter((tag) => typeof tag === 'string').slice(0, 8) : [];
    const categoryText = `${description} ${topics.join(' ')}`;
    const category = guessCategory(categoryText);
    return externalCard({
      id: `gh-${item.full_name.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()}`,
      name: item.name || item.full_name,
      url: item.html_url,
      category,
      why,
      stack: `${item.language ?? 'Code'} · GitHub${item.stargazers_count ? ` · ${item.stargazers_count.toLocaleString('en-US')} stars` : ''}`,
      tags: [...topics, ...searchWords],
      image: `https://opengraph.githubassets.com/1/${item.full_name}`,
      languageColor: item.language ? LANGUAGE_COLORS[item.language] : undefined,
    });
  });
}
