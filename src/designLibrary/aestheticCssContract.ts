// CSS-level trait contract for the shipped preview stylesheet.
// Keys concrete shipped CSS rules to trait specs so deleting a rule fails the trait gate.
export interface CssTraitRequirement {
  id: string;
  trait: string;
  selector: string;
  declarations: string[];
}

export const CSS_TRAIT_REQUIREMENTS: CssTraitRequirement[] = [
  {
    id: 'pixel-grid-8px',
    trait: 'Pixel 8px grid',
    selector: '.dl-ae--pixel',
    declarations: ['background-size: 8px 8px', 'border-radius: 0'],
  },
  {
    id: 'pixel-square-cta',
    trait: 'Pixel square HUD',
    selector: '.dl-ae-pixel__panel .dl-ae-cta',
    declarations: ['border-radius: 0'],
  },
  {
    id: 'editorial-columns-grid',
    trait: 'Editorial columns grid',
    selector: '.dl-ae-columns',
    declarations: ['display: grid', 'grid-template-columns: repeat(3'],
  },
  {
    id: 'editorial-serif-headline',
    trait: 'Editorial serif headline',
    selector: '.dl-ae-editorial__headline',
    declarations: ['font-family: Georgia', 'line-height: 0.96'],
  },
  {
    id: 'brutalist-zero-radius',
    trait: 'Brutalist zero radius',
    selector: '.dl-ae--brutalist',
    declarations: ['border: 3px solid', 'border-radius: 0'],
  },
  {
    id: 'brutalist-hard-shadow',
    trait: 'Brutalist hard offset shadow',
    selector: '.dl-ae-brutalist__raw',
    declarations: ['border-radius: 0', 'box-shadow: 4px 4px 0'],
  },
  {
    id: 'hardware-panel',
    trait: 'Analog hardware panel',
    selector: '.dl-ae--hardware',
    declarations: ['box-shadow: inset'],
  },
  {
    id: 'hardware-knob',
    trait: 'Analog hardware knobs',
    selector: '.dl-ae-knob i',
    declarations: ['border-radius: 50%'],
  },
];

interface CssBlock {
  selectors: string[];
  declarations: string;
}

function parseBlocks(css: string): CssBlock[] {
  const blocks: CssBlock[] = [];
  const cleaned = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const pattern = /([^{}]+)\{([^{}]*)\}/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(cleaned)) !== null) {
    const selectors = match[1].split(',').map((part) => part.trim().replace(/\s+/g, ' ')).filter(Boolean);
    const declarations = match[2].replace(/\s+/g, ' ').trim();
    blocks.push({ selectors, declarations });
  }
  return blocks;
}

export function cssTraitContractFailures(css: string): string[] {
  const blocks = parseBlocks(css);
  const failures: string[] = [];
  for (const requirement of CSS_TRAIT_REQUIREMENTS) {
    const selector = requirement.selector.replace(/\s+/g, ' ').trim();
    const matching = blocks.filter((block) => block.selectors.includes(selector));
    if (matching.length === 0) {
      failures.push(`${requirement.trait}: selector "${selector}" is missing from the shipped stylesheet`);
      continue;
    }
    const declarations = matching.map((block) => block.declarations).join('; ');
    for (const declaration of requirement.declarations) {
      const normalized = declaration.replace(/\s+/g, ' ').trim();
      if (!declarations.includes(normalized)) {
        failures.push(`${requirement.trait}: selector "${selector}" is missing required declaration "${normalized}"`);
      }
    }
  }
  return failures;
}
