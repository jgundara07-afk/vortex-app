// Authored Slice 2 design-library seeds. Built from Vortex rules. No model lane ran.
// Every row has its own trait. Rows are authored data, not renamed copies or filler.
// Format: pipe-delimited columns, documented by each seed interface.
import { SLICE2_ARCHETYPE } from './slice2Constants.ts';

export interface AestheticSeed {
  id: string; name: string; mood: string; geometry: 'hard' | 'soft' | 'mixed'; texture: 'flat' | 'textured' | 'glossy';
  density: 'dense' | 'balanced' | 'airy'; colorfulness: 'muted' | 'balanced' | 'vivid'; mode: 'light' | 'dark' | 'both';
  trait: string; useWhen: string; cues: string[]; avoid: string[];
}

function splitRows(block: string): string[][] {
  return block.trim().split('\n').map((line) => line.trim()).filter(Boolean).map((line) => line.split('|').map((cell) => cell.trim()));
}

const AESTHETIC_ROWS = `
pixel-arcade|Pixel Arcade|playful|hard|textured|dense|vivid|both|Hard 16-bit tiles, chunky sprites and arcade HUD frames keep every panel on an 8-pixel rhythm.|Use for retro games, arcade scoreboards and playful game dashboards.|pixel,16-bit,arcade,retro game,sprite,game|photoreal,glass blur
red-black-beige|Red Black Beige|bold|hard|flat|balanced|muted|light|Three flat inks only: paper beige ground, ink black type and signal red marks with no gradients.|Use for bold posters, campaign pages and high-impact landing screens.|red,black,beige,poster,bold,signal red|purple,pastel
analog-synth|Analog Synth Hardware|technical|mixed|textured|dense|muted|dark|Brushed metal panels, knurled knobs and printed patch-bay labels make every control feel physical.|Use for audio tools, synth control panels and hardware-inspired utilities.|analog,synth,knob,patch,control panel,hardware|flat white,pastel
calm-booking|Calm Booking|calm|soft|flat|airy|muted|light|Quiet schedule cards on warm paper with one low-saturation accent and plenty of breathing room.|Use for barber shops, clinics and appointment-led small businesses.|calm,booking,barber,appointment,schedule,warm paper|neon,clutter
editorial-broadsheet|Editorial Broadsheet|editorial|hard|textured|dense|muted|light|Serif headlines sit over a strict newspaper column grid with hairline rules and hanging captions.|Use for magazines, newspapers and long-form editorial features.|editorial,magazine,newspaper,serif headline,broadsheet,column|neon,glassmorphism
finance-terminal|Finance Terminal|serious|hard|flat|dense|muted|dark|Dense tabular numbers, ruled rows and small market status marks keep figures readable at speed.|Use for trading desks, ledgers and finance dashboards.|finance,dashboard,trading,market,ledger,tabular,numbers|cartoon,playful
picture-book|Picture Book Storybook|warm|soft|textured|airy|vivid|light|Soft crayon shapes, hand lettering and generous read-aloud space give each page a gentle rhythm.|Use for children's picture books and read-along family apps.|children,picture book,storybook,crayon,read-aloud,story|photoreal,corporate
swiss-grid|Swiss Grid|precise|hard|flat|airy|muted|light|Asymmetric white space, one red rule and flush-left grotesque type form an exact international grid.|Use for design studios, posters and precise product pages.|swiss,grid,precise,flush-left,asymmetric,white space,poster,editorial|pastel,playful
brutalist-web|Brutalist Web|raw|hard|flat|balanced|muted|both|Raw black borders, exposed structure and default-looking controls deliberately refuse decoration.|Use for experimental portfolios and statement pages that want visible bones.|brutalist,raw,thick border,unstyled,hard shadow,exposed,poster|pastel,glass
glass-orbit|Glass Orbit|futuristic|soft|glossy|airy|balanced|dark|Frosted layered panes float over a deep orbital gradient with narrow rim light.|Use for futuristic products where one translucent layer earns the blur cost.|glass,frost,orbital,blur,translucent|neon,clutter
paper-ledger|Paper Ledger|practical|mixed|textured|dense|muted|light|Ruled accounting paper, a binder margin and stamped totals make lists feel trustworthy.|Use for bookkeeping, stock sheets and service records.|ledger,paper,ruled,accounting,stamp,binder,schedule,appointment,booking,barber|neon,glass
terminal-green|Terminal Green|technical|hard|flat|dense|muted|dark|Phosphor green monospace on black with scanline rows and square status blocks.|Use for command-line tools, log viewers and developer consoles.|terminal,phosphor,green,cli,scanline,command line|pastel,photoreal
blueprint|Blueprint|technical|hard|textured|balanced|muted|light|Cyan print lines, measurement marks and a visible grid sheet make the layout read as a technical drawing.|Use for engineering tools, plans and diagram-heavy pages.|blueprint,cyan,diagram,measure,technical,grid sheet|neon,playful
neon-arcade|Neon Arcade|energetic|soft|glossy|balanced|vivid|dark|Magenta and cyan glow tubes sit on wet midnight pavement with bloom around each sign.|Use for nightlife, rhythm games and late-night event pages.|neon,glow,magenta,night,rhythm,bloom,arcade,game|calm,pastel
botanical-field|Botanical Field|natural|soft|textured|airy|muted|light|Pressed-leaf green, botanical plate drawings and soft serif captions feel like a field notebook.|Use for gardens, herbalists and nature journals.|botanical,plant,leaf,garden,herbarium,field guide|neon,chrome
ceramic-studio|Ceramic Studio|crafted|soft|flat|airy|muted|light|Clay whites, pooled glaze colour and hand-thrown rounded forms give every card a soft edge.|Use for pottery studios, makers and handmade shops.|ceramic,clay,pottery,glaze,handmade,studio|neon,photoreal
space-observatory|Space Observatory|quiet|mixed|textured|balanced|muted|dark|Star charts, deep indigo panels and small instrument readouts frame a view of the sky.|Use for astronomy, private libraries and calm night tools.|space,galaxy,star,observatory,astronomy,indigo|pastel,clutter
retro-computer|Retro Computer|nostalgic|hard|flat|balanced|muted|light|Beige desktop plastic, pixel icons and 1990s window chrome with grey bevel buttons.|Use for vintage computing tools, emulators and nostalgic portfolios.|retro computer,retro,1990s,beige window,desktop,window chrome,old pc,game,hardware,knob,synth|neon,glass
dark-academia|Dark Academia|scholarly|mixed|textured|balanced|muted|dark|Oxblood leather, candlelight serif type and engraved rules create a reading-room mood.|Use for literature, courses and archive projects.|academia,library,leather,oxblood,gothic,reading room|neon,candy
sunlit-zine|Sunlit Zine|rebellious|hard|textured|dense|balanced|light|Photocopied collage, marker highlights and crooked cutout photos feel made by hand overnight.|Use for zines, music flyers and personal manifestos.|zine,collage,photocopy,marker,cutout,flyer|corporate,glass
nordic-wood|Nordic Wood|calm|soft|textured|airy|muted|light|Pale birch, wool grey and quiet cabinet geometry keep every edge functional and warm.|Use for furniture, home services and calm lifestyle brands.|nordic,scandinavian,birch,wood,wool,hygge|neon,chrome
luxury-serif|Luxury Serif|premium|mixed|flat|airy|muted|light|High-contrast didone display, wide margins and restrained gold accents signal quiet expense.|Use for fashion, jewellery and premium hospitality.|luxury,serif,fashion,gold,premium,didone|cartoon,neon
playful-candy|Playful Candy|fun|soft|glossy|balanced|vivid|both|Rounded shapes, jelly colours and bouncy labels make every action feel like a treat.|Use for family apps, snacks and light social products.|playful,candy,jelly,bouncy,fun,rounded|corporate,brutalist
industrial-safety|Industrial Safety|utilitarian|hard|flat|dense|vivid|both|Hazard yellow, stencil labels and reinforced panel borders warn before they decorate.|Use for workshops, logistics and safety-first tools.|industrial,safety,hazard,stencil,workshop,logistics,knob,hardware|pastel,luxury
healthcare-clear|Healthcare Clear|reassuring|soft|flat|airy|muted|light|Soft blue-white calm, large touch targets and plain labels lower stress at each step.|Use for clinics, patient portals and care services.|healthcare,clinic,medical,patient,care,plain,appointment,booking|neon,brutalist
classroom-chalk|Classroom Chalk|friendly|soft|textured|balanced|muted|dark/bright|Chalk dust on slate green with large primary-school labels and simple round diagrams.|Use for lessons, classrooms and study guides.|classroom,school,chalk,teacher,lesson,study|glass,neon
civic-wayfinding|Civic Wayfinding|clear|hard|flat|dense|vivid|both|Signage arrows, high-contrast pictograms and colour-coded zones move people without words.|Use for transit, airports and public service directories.|wayfinding,transit,signage,civic,airport,directory|pastel,glass
mono-print|Mono Print|crafted|mixed|textured|balanced|muted|light|Single-ink risograph grain with slight overprint offsets and no second colour.|Use for small-batch print shops, indie publishers and posters.|risograph,print,overprint,single ink,mono print|glossy,neon
art-deco|Art Deco|glamorous|hard|glossy|balanced|muted|both|Symmetric fans, stepped borders and metallic line work frame a theatrical geometry.|Use for theatres, cocktail bars and statement invitations.|deco,symmetric,fan,1920s,theatre,metallic|brutalist,collage
cosmic-horror|Cosmic Horror|unsettling|mixed|textured|airy|muted|dark|Sickly green-black, warped rings and uneasy negative space keep the viewer off balance.|Use for horror fiction, mystery games and experimental art.|horror,cosmic,occult,uneasy,warpped,rings|pastel,candy
zen-garden|Zen Garden|calm|soft|textured|airy|muted|light|Sand ripples, stone greys and generous quiet spacing slow the pace of every screen.|Use for meditation, wellness and slow-reading tools.|zen,garden,mindful,stone,quiet,sand|neon,clutter
surf-poster|Surf Poster|sunny|soft|flat|balanced|vivid|light|Sunset bands, wave silhouettes and travel-poster type make the page feel like a holiday print.|Use for travel, beach towns and seasonal events.|surf,beach,wave,sunset,travel,holiday|corporate,brutalist
punk-flyer|Punk Flyer|rebellious|hard|textured|dense|vivid|dark|Cut-out ransom type, black bars and urgent red stamps copy the energy of a photocopied flyer.|Use for gigs, skate shops and loud counter-culture pages.|punk,flyer,ransom,xerox,anarchic,gig|corporate,luxury
folk-craft|Folk Craft|earthy|soft|textured|balanced|muted|light|Stitched borders, muted wool dyes and round motifs repeat like a handmade textile.|Use for artisan markets, heritage food and community groups.|folk,craft,wool,stitch,textile,artisan|chrome,neon
kinetic-type|Kinetic Type|expressive|mixed|flat|airy|balanced|both|Oversize moving letterforms act as the main visual and carry the whole composition.|Use for title sequences, launch pages and motion-led portfolios.|kinetic,type,letterform,animated,title sequence|clutter,photoreal
dashboard-dense|Dashboard Dense|serious|hard|flat|dense|muted|dark|Compact sparklines, tight toolbars and status chips pack useful signals into small panels.|Use for analytics tools and operations dashboards.|dense,metrics,sparkline,analytics,compact,toolbar|playful,clutter
soft-clay|Soft Clay|friendly|soft|flat|airy|balanced|light|Pillowy 3D forms with matte pastel lighting give buttons a soft toy-like volume.|Use for friendly onboarding, kids products and easy utilities.|clay,3d,matte,pillowy,toy|brutalist,photoreal
holographic|Holographic|futuristic|soft|glossy|balanced|vivid|dark|Iridescent foil shifts over dark chrome with narrow rainbow sheen on edges.|Use for music drops, collectibles and futuristic launches.|holographic,iridescent,foil,chrome,futuristic|vintage,paper
newspaper-print|Newspaper Print|editorial|hard|textured|dense|muted|light|Newsprint grey, tight columns and halftone photos reproduce the look of a morning press run.|Use for news digests, archives and press-style blogs.|newspaper,newsprint,press,halftone,column,digest,editorial,magazine,grid|neon,glass
museum-wall|Museum Wall|quiet|mixed|flat|airy|muted|light|Gallery white, thin captions and generous object space let the work speak first.|Use for galleries, exhibitions and artist portfolios.|museum,gallery,exhibition,art,caption,white wall|clutter,neon
nightclub-strobe|Nightclub Strobe|energetic|hard|glossy|balanced|vivid|dark|Black rooms, strobe white cuts and hot spotlights freeze movement in sharp bursts.|Use for clubs, DJs and event listings that need a jolt.|nightclub,strobe,club,spotlight,party,dj|calm,pastel
vintage-map|Vintage Map|nostalgic|mixed|textured|balanced|muted|light|Sepia coastlines, compass marks and engraved labels make navigation feel like an atlas.|Use for trips, local history and map-led storytelling.|map,vintage,sepia,compass,atlas,coastline|neon,chrome
children-s-play|Children's Play|fun|soft|flat|airy|vivid|light|Primary colour blocks, rounded corners and picture-led buttons invite very young children to tap.|Use for toddler apps and early learning games.|kids,children,play,blocks,toddler,early learning,story|corporate,brutalist
air-traffic|Air Traffic|serious|hard|flat|dense|muted|dark|Dark radar sweeps, amber alerts and strict monospace data keep operators focused under pressure.|Use for logistics, control rooms and live operations.|radar,traffic,control,alert,operations,monospace|playful,pastel
coffee-shop|Coffee Shop|warm|soft|textured|balanced|muted|light|Espresso browns, chalk menu boards and warm counter light make the page feel hospitable.|Use for cafes, bakeries and neighbourhood food shops.|coffee,cafe,espresso,menu,chalkboard,bakery|neon,chrome
glass-garden|Glass Garden|fresh|soft|glossy|airy|balanced|light|Dewy greens behind clear panels with soft sun lines bring the greenhouse indoors.|Use for plant care, wellness and bright eco products.|garden,greenhouse,dew,clear,sun,plant|dark,neon
toy-block|Toy Block|fun|hard|flat|balanced|vivid|light|Snapping primary bricks with visible studs and bold outlines build screens like a toy set.|Use for play apps, children's stores and playful learning.|toy,block,brick,stud,children,playful learning|corporate,glass
opera-stage|Opera Stage|dramatic|mixed|textured|airy|muted|dark|Velvet curtains, stage gold and one dramatic spotlight beam frame each entrance.|Use for theatres, concerts and premium cultural events.|opera,theatre,stage,velvet,dramatic,spotlight|minimal,plain
data-sheet|Data Sheet|precise|hard|flat|dense|muted|light|Spec tables, monospaced figures and hairline rules make every value easy to compare.|Use for specs, manuals and technical product pages.|datasheet,spec,manual,table,figure,hairline|playful,candy
quiet-mono|Quiet Mono|minimal|hard|flat|airy|muted|light|Near-white paper, grey monospace and almost no colour remove every unnecessary mark.|Use for simple tools, notes and quiet personal sites.|minimal,mono,quiet,plain,simple,notes|neon,clutter
`;

export const AESTHETIC_SEEDS: AestheticSeed[] = splitRows(AESTHETIC_ROWS).map((row) => {
  if (row.length !== 12) throw new Error(`Bad aesthetic row: ${row[0]} (${row.length} cells)`);
  return {
    id: row[0], name: row[1], mood: row[2], geometry: row[3] as AestheticSeed['geometry'], texture: row[4] as AestheticSeed['texture'],
    density: row[5] as AestheticSeed['density'], colorfulness: row[6] as AestheticSeed['colorfulness'], mode: row[7] as AestheticSeed['mode'],
    trait: row[8], useWhen: row[9], cues: row[10].split(',').map((value) => value.trim()).filter(Boolean), avoid: row[11].split(',').map((value) => value.trim()).filter(Boolean),
  };
});

function familyOfStack(stack: string): string {
  return stack.split(',')[0].trim().replace(/^['"]|['"]$/g, '');
}

export interface TypographySeed {
  id: string; name: string; personality: string; display: string; body: string; label: string;
  displaySize: number; bodySize: number; labelSize: number; lineHeight: number; letterSpacing: string; numeric: string; trait: string;
  weights: string; loadingCost: string; fontLicence: string;
}

const TYPOGRAPHY_ROWS = `
editorial-georgia|Newsreader Editorial|editorial|'Newsreader', Georgia, serif|'Source Serif 4', Georgia, serif|'IBM Plex Mono', monospace|46|17|12|1.5|-0.01em|lining tabular figures in tables|OFL Newsreader headlines over Source Serif body and IBM Plex Mono labels for long editorial reads.
modern-grotesque|Inter Grotesque|clean|'Inter', system-ui, sans-serif|'Inter', system-ui, sans-serif|'JetBrains Mono', monospace|44|16|12|1.45|-0.02em|proportional lining figures for headings|OFL Inter display and body with JetBrains Mono labels for neutral product interfaces.
technical-mono|JetBrains Engineering|technical|'JetBrains Mono', monospace|'IBM Plex Sans', sans-serif|'JetBrains Mono', monospace|38|16|12|1.55|0.01em|slashed zero and tabular figures for logs|OFL JetBrains Mono headings and labels over IBM Plex Sans body for command logs and technical tables.
newspaper-times|Playfair Broadsheet|editorial|'Playfair Display', Georgia, serif|'Lora', Georgia, serif|'Roboto Mono', monospace|48|17|11|1.42|-0.015em|old-style figures for article dates|OFL Playfair Display mastheads with Lora body and Roboto Mono datelines for dense newspaper columns.
swiss-arial|Archivo Swiss|precise|'Archivo', sans-serif|'Inter', sans-serif|'Archivo', sans-serif|44|16|11|1.45|-0.025em|lining tabular figures in charts|OFL Archivo and Inter across all roles with narrow uppercase labels for strict Swiss grids.
humanist-segoe|Public Humanist|friendly|'Public Sans', sans-serif|'Public Sans', sans-serif|'IBM Plex Mono', monospace|42|17|12|1.5|-0.01em|proportional old-style figures in prose|OFL Public Sans headings and body with IBM Plex Mono labels for friendly civic tools.
luxury-didone|Playfair Luxe|premium|'Playfair Display', Georgia, serif|'Cormorant Garamond', Georgia, serif|'Montserrat', sans-serif|52|16|11|1.55|0.01em|lining figures with generous letter spacing|OFL Playfair Display display with Cormorant Garamond body and spaced Montserrat labels for premium brands.
literary-palatino|Crimson Literary|editorial|'Crimson Pro', Georgia, serif|'Crimson Pro', Georgia, serif|'Spectral', Georgia, serif|44|18|12|1.6|0em|old-style figures for chapter numbers|OFL Crimson Pro headings and generous body with Spectral labels for literary journals.
playful-trebuchet|Fredoka Playful|playful|'Fredoka', sans-serif|'Nunito', sans-serif|'Quicksand', sans-serif|40|16|12|1.5|0.005em|rounded proportional figures for counters|OFL Fredoka headings with Nunito body and Quicksand labels for friendly community apps.
childrens-round|Baloo Children|playful|'Baloo 2', sans-serif|'Nunito', sans-serif|'Quicksand', sans-serif|44|19|14|1.65|0.01em|plain lining figures at large size|OFL Baloo 2 rounded display with tall Nunito body and 14px Quicksand labels for early readers.
condensed-news|Barlow Condensed News|editorial|'Barlow Condensed', sans-serif|'Lora', Georgia, serif|'Roboto Mono', monospace|50|16|12|1.4|-0.02em|condensed tabular figures in box scores|OFL Barlow Condensed headlines with Lora body and Roboto Mono labels for tight news sidebars.
impact-poster|Anton Poster|loud|'Anton', sans-serif|'Archivo', sans-serif|'Space Grotesk', sans-serif|64|16|13|1.05|-0.03em|heavy lining figures for scores|OFL Anton titles over Archivo body and Space Grotesk labels for loud event posters.
mono-system|Sora Terminal|technical|'Sora', sans-serif|'IBM Plex Sans', sans-serif|'IBM Plex Mono', monospace|36|16|12|1.5|0em|tabular figures and slashed zero|OFL Sora headings over IBM Plex Sans body and IBM Plex Mono labels for developer settings.
tablet-serif|Literata Tablet|warm|'Literata', Georgia, serif|'Literata', Georgia, serif|'IBM Plex Mono', monospace|44|17|12|1.55|-0.005em|lining figures aligned in tables|OFL Literata headings and body with IBM Plex Mono labels for warm document apps.
antiqua-classic|Cormorant Classic|editorial|'Cormorant Garamond', Georgia, serif|'EB Garamond', Georgia, serif|'Montserrat', sans-serif|46|17|12|1.58|0em|old-style figures in footnotes|OFL Cormorant Garamond headings with EB Garamond body and Montserrat labels for classical publishing.
franklin-utility|Libre Franklin Utility|practical|'Libre Franklin', sans-serif|'Libre Franklin', sans-serif|'IBM Plex Mono', monospace|42|16|12|1.48|-0.01em|tabular lining figures in forms|OFL Libre Franklin headings and body with IBM Plex Mono labels for practical forms and service desks.
verdana-accessible|Atkinson Accessible|clear|'Atkinson Hyperlegible', sans-serif|'Atkinson Hyperlegible', sans-serif|'Lexend', sans-serif|40|18|14|1.6|0.01em|wide tabular figures for legibility|OFL Atkinson Hyperlegible at every role with 18px body and 14px Lexend labels for maximum clarity.
tahoma-dense|Barlow Dense|practical|'Barlow', sans-serif|'Barlow', sans-serif|'Barlow Condensed', sans-serif|38|15|11|1.45|0em|compact tabular figures in lists|OFL Barlow headings and body with Barlow Condensed labels for dense list screens.
century-geometric|Outfit Geometric|clean|'Outfit', sans-serif|'Outfit', sans-serif|'Space Grotesk', sans-serif|46|16|12|1.5|0.02em|wide geometric lining figures|OFL Outfit rounded geometric headings and body with Space Grotesk labels for design studios.
garamond-book|EB Garamond Book|literary|'EB Garamond', Georgia, serif|'EB Garamond', Georgia, serif|'Montserrat', sans-serif|46|17|12|1.58|0em|old-style figures in chapters|OFL EB Garamond headings and body with Montserrat labels for book-like long reads.
iowan-reading|Newsreader Reading|warm|'Newsreader', Georgia, serif|'Newsreader', Georgia, serif|'IBM Plex Mono', monospace|44|18|12|1.62|0em|old-style figures for page numbers|OFL Newsreader headings and reading body with IBM Plex Mono labels for calm long-form reading.
hoefler-display|Fraunces Display|editorial|'Fraunces', Georgia, serif|'Spectral', Georgia, serif|'Karla', sans-serif|50|17|12|1.48|-0.01em|high-contrast lining figures|OFL Fraunces display with Spectral body and Karla labels for expressive feature openers.
gill-civic|Josefin Civic|clear|'Josefin Sans', sans-serif|'Mulish', sans-serif|'Space Grotesk', sans-serif|44|16|12|1.5|0.01em|geometric lining figures for signage|OFL Josefin Sans headings with Mulish body and Space Grotesk labels for civic wayfinding.
rockwell-slab|Bitter Slab|practical|'Bitter', Georgia, serif|'Bitter', Georgia, serif|'Roboto Mono', monospace|44|16|12|1.52|0em|slab serif tabular figures|OFL Bitter slab headings and body with Roboto Mono labels for trustworthy reports.
cooper-friendly|Fraunces Friendly|friendly|'Fraunces', Georgia, serif|'Nunito', sans-serif|'Quicksand', sans-serif|46|17|13|1.55|0.005em|soft lining figures for counters|OFL Fraunces soft display with Nunito body and Quicksand labels for neighborly local apps.
futura-system|Jost Futura|precise|'Jost', sans-serif|'Jost', sans-serif|'Space Grotesk', sans-serif|46|16|12|1.45|0.015em|geometric lining figures in labels|OFL Jost geometric headings and body with Space Grotesk labels for modern poster systems.
optima-humanist|Red Hat Humanist|friendly|'Red Hat Display', sans-serif|'Red Hat Text', sans-serif|'Red Hat Mono', monospace|46|17|12|1.5|-0.005em|humanist lining figures in tables|OFL Red Hat Display headings with Red Hat Text body and Red Hat Mono labels for warm product UI.
courier-typewriter|Courier Prime Typewriter|technical|'Courier Prime', monospace|'Courier Prime', monospace|'IBM Plex Mono', monospace|38|16|13|1.5|0em|typewriter tabular figures and slashed zero|OFL Courier Prime headings and body with IBM Plex Mono labels for scripts and logs.
lucida-console|Fira Console|technical|'Fira Code', monospace|'Fira Sans', sans-serif|'Fira Code', monospace|36|16|12|1.55|0.005em|ligature-safe tabular figures for code|OFL Fira Code headings and labels over Fira Sans body for console and developer views.
menlo-code|Source Code Pro Code|technical|'Source Code Pro', monospace|'Source Sans 3', sans-serif|'Source Code Pro', monospace|38|16|12|1.5|0em|monospaced tabular figures for diffs|OFL Source Code Pro headings and labels with Source Sans 3 body for code review tools.
chalkboard-school|Caveat School|playful|'Caveat', cursive|'Patrick Hand', cursive|'Kalam', cursive|48|19|14|1.6|0.01em|handwritten lining figures at large size|OFL Caveat display with Patrick Hand body and Kalam labels for classroom and storytelling screens.
bodoni-luxury|DM Serif Luxe|premium|'DM Serif Display', Georgia, serif|'DM Sans', sans-serif|'Montserrat', sans-serif|52|16|11|1.55|0.02em|high-contrast lining figures with wide tracking|OFL DM Serif Display headings with DM Sans body and Montserrat labels for premium campaigns.
didot-fashion|Bodoni Moda Fashion|premium|'Bodoni Moda', Georgia, serif|'Cormorant Garamond', Georgia, serif|'Jost', sans-serif|56|16|11|1.58|0.03em|fashion folio lining figures with airy tracking|OFL Bodoni Moda display with Cormorant Garamond body and Jost labels for fashion editorial.
palatino-editorial|Spectral Editorial|editorial|'Spectral', Georgia, serif|'Spectral', Georgia, serif|'IBM Plex Mono', monospace|44|17|12|1.58|0em|old-style figures for essays|OFL Spectral headings and body with IBM Plex Mono labels for essays and journals.
georgia-data|Lora Data|editorial|'Lora', Georgia, serif|'Source Serif 4', Georgia, serif|'Roboto Mono', monospace|42|16|12|1.52|0em|lining tabular figures in data notes|OFL Lora headings with Source Serif 4 body and Roboto Mono labels for data-rich reports.
helvetica-technical|Space Grotesk Technical|technical|'Space Grotesk', sans-serif|'Inter', sans-serif|'JetBrains Mono', monospace|42|16|12|1.48|-0.01em|tabular lining figures in specs|OFL Space Grotesk headings with Inter body and JetBrains Mono labels for technical specs.
avenir-clean|Manrope Clean|clean|'Manrope', sans-serif|'Manrope', sans-serif|'DM Sans', sans-serif|44|16|12|1.48|-0.015em|proportional lining figures in dashboards|OFL Manrope headings and body with DM Sans labels for clean product dashboards.
trebuchet-editorial|DM Sans Editorial|editorial|'DM Sans', sans-serif|'Newsreader', Georgia, serif|'IBM Plex Mono', monospace|44|17|12|1.5|-0.01em|lining figures in article metadata|OFL DM Sans headings with Newsreader body and IBM Plex Mono labels for modern editorial pages.
times-report|Source Serif Report|editorial|'Source Serif 4', Georgia, serif|'Source Serif 4', Georgia, serif|'Roboto Mono', monospace|46|17|12|1.55|-0.01em|lining figures for report tables|OFL Source Serif 4 headings and body with Roboto Mono labels for formal reports.
system-native|Instrument Native|clean|'Instrument Sans', sans-serif|'Instrument Sans', sans-serif|'IBM Plex Mono', monospace|42|16|12|1.5|-0.015em|native-feeling lining figures in tables|OFL Instrument Sans display and body with IBM Plex Mono labels for zero-friction product UI.
`;

export const OFL_FONTS: Record<string, { licence: string; woff2KbPerWeight: number; weights: number[] }> = {
  'Newsreader': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 24, weights: [400, 600] },
  'Source Serif 4': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 30, weights: [400, 600] },
  'IBM Plex Mono': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 22, weights: [400, 500] },
  'Inter': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 28, weights: [400, 600] },
  'JetBrains Mono': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 24, weights: [400, 700] },
  'IBM Plex Sans': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 26, weights: [400, 600] },
  'Playfair Display': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 28, weights: [600, 700] },
  'Lora': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 26, weights: [400, 600] },
  'Roboto Mono': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 22, weights: [400, 500] },
  'Archivo': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 24, weights: [400, 600] },
  'Public Sans': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 26, weights: [400, 600] },
  'Cormorant Garamond': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 28, weights: [500, 600] },
  'Montserrat': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 24, weights: [500, 600] },
  'Crimson Pro': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 26, weights: [400, 600] },
  'Spectral': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 28, weights: [400, 600] },
  'Fredoka': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 24, weights: [500, 600] },
  'Nunito': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 24, weights: [400, 600] },
  'Quicksand': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 22, weights: [500, 600] },
  'Baloo 2': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 28, weights: [600, 700] },
  'Barlow Condensed': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 20, weights: [500, 600] },
  'Anton': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 18, weights: [400] },
  'Space Grotesk': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 22, weights: [500, 700] },
  'Sora': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 22, weights: [500, 600] },
  'Literata': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 30, weights: [400, 600] },
  'EB Garamond': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 30, weights: [400, 600] },
  'Libre Franklin': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 24, weights: [400, 600] },
  'Atkinson Hyperlegible': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 26, weights: [400, 700] },
  'Lexend': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 26, weights: [400, 600] },
  'Barlow': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 22, weights: [400, 600] },
  'Outfit': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 22, weights: [400, 600] },
  'Fraunces': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 32, weights: [500, 600] },
  'Karla': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 22, weights: [400, 600] },
  'Josefin Sans': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 22, weights: [400, 600] },
  'Mulish': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 24, weights: [400, 600] },
  'Bitter': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 26, weights: [400, 600] },
  'Jost': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 22, weights: [400, 600] },
  'Red Hat Display': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 24, weights: [500, 700] },
  'Red Hat Text': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 24, weights: [400, 600] },
  'Red Hat Mono': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 20, weights: [400, 500] },
  'Courier Prime': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 22, weights: [400, 700] },
  'Fira Code': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 24, weights: [400, 600] },
  'Fira Sans': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 24, weights: [400, 600] },
  'Source Code Pro': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 22, weights: [400, 600] },
  'Source Sans 3': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 24, weights: [400, 600] },
  'Caveat': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 26, weights: [500, 700] },
  'Patrick Hand': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 24, weights: [400] },
  'Kalam': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 24, weights: [400, 700] },
  'DM Serif Display': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 28, weights: [400] },
  'DM Sans': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 24, weights: [400, 600] },
  'Bodoni Moda': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 30, weights: [500, 600] },
  'Manrope': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 24, weights: [400, 600] },
  'Instrument Sans': { licence: 'SIL Open Font License 1.1', woff2KbPerWeight: 24, weights: [400, 600] },
};

function oflMeta(family: string) {
  const meta = OFL_FONTS[family];
  if (!meta) throw new Error(`Typography family ${family} is not in the curated OFL catalogue`);
  return meta;
}

export const TYPOGRAPHY_SEEDS: TypographySeed[] = splitRows(TYPOGRAPHY_ROWS).map((row) => {
  if (row.length !== 13) throw new Error(`Bad typography row: ${row[0]} (${row.length} cells)`);
  const displayFamily = familyOfStack(row[3]);
  const bodyFamily = familyOfStack(row[4]);
  const labelFamily = familyOfStack(row[5]);
  const displayMeta = oflMeta(displayFamily);
  const bodyMeta = oflMeta(bodyFamily);
  const labelMeta = oflMeta(labelFamily);
  const uniqueFamilies = [...new Set([displayFamily, bodyFamily, labelFamily])];
  const loadingKb = displayMeta.woff2KbPerWeight * displayMeta.weights.length + bodyMeta.woff2KbPerWeight * bodyMeta.weights.length + labelMeta.woff2KbPerWeight * labelMeta.weights.length;
  return {
    id: row[0], name: row[1], personality: row[2], display: row[3], body: row[4], label: row[5],
    displaySize: Number(row[6]), bodySize: Number(row[7]), labelSize: Number(row[8]), lineHeight: Number(row[9]),
    letterSpacing: row[10], numeric: row[11], trait: row[12],
    weights: `display ${displayMeta.weights.join('/')} · body ${bodyMeta.weights.join('/')} · label ${labelMeta.weights.join('/')}`,
    loadingCost: `${loadingKb} KB WOFF2 for ${uniqueFamilies.length} curated OFL families (all listed weights)`,
    fontLicence: 'SIL Open Font License 1.1',
  };
});
export interface LayoutSeed { id: string; name: string; structure: string; trait: string; tokens: string; mood: string; cost: 'low' | 'medium' | 'high' }

const LAYOUT_ROWS = `
split-calendar|Split Calendar|split|A narrow month calendar sits beside a wide list of available time cards.|grid-template-columns: 5fr 7fr; gap: 24px; sticky calendar at 900px|calm|low
single-task|Single Task Column|single|One centred column holds a single task with one primary action and no side rail.|max-width: 640px; margin-inline: auto; vertical rhythm 32px|minimal|low
three-pane|Three Pane Workspace|three|A folder rail, a list pane and a detail pane share one screen with independent scroll.|grid-template-columns: 220px 320px 1fr; min-height: 100vh; dividers 1px|technical|low
bento-grid|Bento Grid|bento|Unequal rounded tiles pack different signals into a compact overview grid.|grid-template-columns: repeat(4, 1fr); auto rows 140px; gap 14px; span 2 for hero tile|friendly|low
timeline-rail|Timeline Rail|timeline|A vertical date rail runs left of stacked event cards with connecting dots.|grid-template-columns: 88px 1fr; row-gap 18px; 2px rail line|editorial|low
kanban-board|Kanban Board|board|Status columns hold draggable cards with a count badge in each header.|grid-auto-flow: column; grid-auto-columns: minmax(260px, 1fr); gap 16px; overflow-x auto|technical|medium
magazine-spread|Magazine Spread|magazine|A wide headline spans two columns above an asymmetric image and text spread.|grid-template-columns: repeat(12, 1fr); headline span 8; image span 5; text span 6; gutter 20px|editorial|low
hero-then-sections|Hero Then Sections|hero|A full-width opening statement scrolls into three plain proof sections.|100vh max hero; 72px section padding; 12-column content grid inside|bold|low
map-and-sheet|Map And Sheet|map|A live map fills the left side while a compact detail sheet slides over the right edge.|grid-template-columns: 1.4fr 1fr; map sticky; list scrolls independently|practical|medium
wizard-steps|Wizard Steps|steps|One decision per screen with a numbered progress bar and fixed next/back actions.|max-width: 720px; step bar 4px; footer actions sticky bottom|clear|low
master-detail|Master Detail|master|A filterable record list sits left of the selected record detail with breadcrumb back on mobile.|grid-template-columns: minmax(280px, 360px) 1fr; selected row 2px accent|technical|low
dashboard-grid|Dashboard Grid|dashboard|KPI cards on top and charts below share one aligned 12-column grid.|grid-template-columns: repeat(12, 1fr); KPI span 3; charts span 6; gap 16px|serious|medium
masonry-gallery|Masonry Gallery|gallery|Image cards of different heights flow in three balanced columns with captions below.|columns: 3 220px; column-gap: 16px; break-inside avoid|expressive|medium
sticky-table|Sticky Table|table|A dense data table keeps its header and first column pinned while rows scroll.|thead position sticky top 0; first column sticky left; row height 44px|serious|low
comparison-table|Comparison Table|compare|Two or three plans align feature rows with a highlighted recommended column.|grid-template-columns: 1.2fr repeat(3, 1fr); sticky feature labels; row rules|clear|low
checkout-split|Checkout Split|checkout|Order summary stays pinned left while the payment form steps through the right side.|grid-template-columns: 5fr 7fr; summary sticky top 24px; form max-width 520px|calm|low
feed-stream|Feed Stream|feed|One chronological stream of posts with a compact composer fixed at the top.|max-width: 680px; 1px row dividers; sticky composer 64px|friendly|low
canvas-board|Canvas Board|canvas|A free pan and zoom workspace holds movable cards on an infinite dotted canvas.|position relative; dotted 24px grid; cards absolute; toolbar fixed bottom center|playful|high
filter-rail|Filter Rail And Results|filter|A narrow filter rail sits beside a responsive card grid with active filter chips above.|grid-template-columns: 240px 1fr; results repeat(auto-fill, minmax(220px, 1fr))|practical|low
tabbed-workspace|Tabbed Workspace|tabs|Horizontal tabs switch dense panels without a page reload and keep tab state in the URL.|tablist 44px; panel min-height 60vh; tab underline 2px|technical|low
accordion-faq|Accordion FAQ|faq|Short questions stack as single-open accordion rows with plain answers underneath.|max-width: 760px; row padding 18px 0; 1px dividers; one panel open|clear|low
pricing-columns|Pricing Columns|pricing|Three plan cards align feature lists and one recommended card lifts above the row.|grid-template-columns: repeat(3, 1fr); featured translateY(-8px); same card height|bold|low
profile-header|Profile Header|profile|A banner and avatar row sit above a tabbed body of activity and settings.|header 220px; avatar overlap -40px; tab bar 44px; body 12-column grid|friendly|low
onboarding-checklist|Onboarding Checklist|checklist|A short numbered checklist with progress ring replaces an empty dashboard on day one.|max-width: 560px; checklist rows 56px; progress ring 48px; one primary action|calm|low
calendar-month|Calendar Month|calendar|A full month grid fills the screen with compact event chips inside day cells.|grid-template-columns: repeat(7, 1fr); cell min-height 112px; today outline 2px|practical|low
message-thread|Message Thread|thread|A conversation list and open thread sit side by side with a fixed reply box at the bottom.|grid-template-columns: 300px 1fr; reply box sticky bottom; bubbles max-width 72%|friendly|low
search-first|Search First|search|A large search field is the first focus, with recent items and plain category cards below.|max-width 860px; search input 56px; result cards 2 columns; keyboard hint below|clear|low
feature-alternating|Alternating Feature Rows|feature|Feature text and product images alternate left and right down a calm page.|12-column grid; text span 5 image span 6; reverse every second row; 96px section gap|clean|low
card-catalog|Card Catalog|grid|Dense object cards with fixed image ratio, title, meta line and one action align in a uniform grid.|grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); 4:3 media; 12px gap|practical|low
sticky-notes-wall|Sticky Notes Wall|notes|Colour-coded notes of varied widths sit on a soft board with drag handles and quick add.|columns: 4 200px; note padding 14px; shadow 0 4px 12px; rotate range 0.5deg|playful|medium
`;

export const LAYOUT_SEEDS: LayoutSeed[] = splitRows(LAYOUT_ROWS).map((row) => {
  if (row.length !== 7) throw new Error(`Bad layout row: ${row[0]} (${row.length} cells)`);
  return { id: row[0], name: row[1], structure: row[2], trait: row[3], tokens: row[4], mood: row[5], cost: row[6] as LayoutSeed['cost'] };
});

export interface MaterialSeed { id: string; name: string; trait: string; recipe: string; mood: string; cost: 'low' | 'medium' | 'high' }

const MATERIAL_ROWS = `
flat-matte|Flat Matte|Matte solid surfaces with no gloss, grain or shadow beyond one hairline border.|background: #F4EFE6; border: 1px solid #D8D2C6; border-radius: 8px; box-shadow: none|calm|low
paper-grain|Paper Grain|Warm uncoated paper with fine random grain and soft deckled edge shading.|background: linear-gradient(135deg, #F7F2E8, #EFE6D6); border: 1px solid #D6C9B4; border-radius: 4px; box-shadow: 0 2px 0 #D6C9B4|editorial|low
ruled-paper|Ruled Paper|Cream ledger paper with faint horizontal rules every 28 pixels and a red margin line.|background: repeating-linear-gradient(#FFFDF7 0 27px, #E4DDD0 27px 28px); border: 1px solid #D4CABB; border-radius: 2px|practical|low
brushed-metal|Brushed Metal|Cool aluminium with anisotropic horizontal brushing and a narrow top highlight.|background: repeating-linear-gradient(90deg, #C9CDD2 0 2px, #DDE1E5 2px 5px); border: 1px solid #9EA4AB; border-radius: 6px; box-shadow: inset 0 1px 0 #FFFFFF|technical|low
frosted-glass|Frosted Glass|Translucent smoke glass blurs what sits behind it and adds a bright rim highlight.|background: rgba(220, 230, 245, 0.18); border: 1px solid rgba(255, 255, 255, 0.45); border-radius: 14px; box-shadow: 0 8px 28px rgba(10, 15, 30, 0.35)|futuristic|medium
soft-clay|Soft Clay|Powder-matte clay with pillowed edges and a soft inner shadow that suggests finger pressing.|background: #F1E7FF; border: 1px solid #D7C4F5; border-radius: 22px; box-shadow: inset 0 -6px 10px rgba(120, 90, 180, 0.16), 0 10px 20px rgba(90, 60, 140, 0.12)|friendly|low
ceramic-glaze|Ceramic Glaze|Glossy pooled glaze with a bright uneven reflection and a thin dark foot ring.|background: radial-gradient(circle at 30% 25%, #FFFFFF 0 8%, #C7D9D2 38%, #7F9E95 100%); border: 1px solid #6C887F; border-radius: 50% / 42%; box-shadow: inset 0 -8px 16px rgba(40, 70, 60, 0.28)|crafted|low
oak-wood|Oak Wood|Warm quarter-sawn oak with visible growth lines and a satin finish.|background: repeating-linear-gradient(95deg, #D8B486 0 9px, #C79F70 9px 14px, #E2C49B 14px 21px); border: 1px solid #A77E52; border-radius: 6px|natural|low
linen-weave|Linen Weave|Cross-hatched natural linen with slub variation and a soft woven edge.|background: repeating-linear-gradient(0deg, #E9E1D4 0 2px, #DDD2C0 2px 4px), repeating-linear-gradient(90deg, #EDE6DA 0 2px, #D8CCB9 2px 4px); border: 1px solid #C5B7A2; border-radius: 8px|crafted|low
wool-felt|Wool Felt|Thick felted wool with mottled fibres and a soft fuzzy border.|background: radial-gradient(circle at 20% 30%, #C8D2CB 0 10%, #A9B7AE 35%, #8A9A91 100%); border: 3px solid #7C8C83; border-radius: 16px|natural|low
dot-halftone|Dot Halftone|Printed halftone dots grow larger across a single ink gradient.|background: radial-gradient(circle, #1B1B1B 1.5px, transparent 1.6px) 0 0 / 8px 8px, linear-gradient(135deg, #FFF6E8, #D7C9B8); border: 1px solid #2A2A2A; border-radius: 4px|editorial|low
scanline-crt|Scanline CRT|Dark glass with thin horizontal scanlines and a faint green phosphor bloom.|background: repeating-linear-gradient(0deg, #08130C 0 2px, #0D2417 2px 4px); border: 1px solid #1C4A2E; border-radius: 10px; box-shadow: inset 0 0 24px rgba(80, 255, 150, 0.18)|technical|low
blueprint-grid|Blueprint Grid|Cyan drafting paper with fine 12-pixel grid lines and heavier 60-pixel folds.|background: linear-gradient(#0D3A5E, #0D3A5E) padding-box, repeating-linear-gradient(0deg, rgba(180, 230, 255, 0.25) 0 1px, transparent 1px 12px), repeating-linear-gradient(90deg, rgba(180, 230, 255, 0.25) 0 1px, transparent 1px 12px); border: 1px solid #6FC2E8; border-radius: 2px|technical|low
risograph-ink|Risograph Ink|One fluorescent ink layer with uneven roller density and small missed specks.|background: radial-gradient(circle at 70% 20%, rgba(255, 92, 138, 0.24), transparent 40%), repeating-linear-gradient(45deg, #FB4E78 0 2px, #F03D68 2px 5px); border: 1px solid #B82B4D; border-radius: 2px|expressive|low
watercolor-wash|Watercolor Wash|Soft bleeding pigment pools with darker edges and visible wet bloom.|background: radial-gradient(circle at 25% 35%, rgba(126, 180, 210, 0.75), transparent 42%), radial-gradient(circle at 75% 65%, rgba(220, 160, 190, 0.65), transparent 46%), #F6F1E8; border: 1px solid rgba(90, 110, 130, 0.35); border-radius: 12px|calm|low
concrete-panel|Concrete Panel|Grey cast concrete with fine pores, cold mottling and a chamfered edge.|background: radial-gradient(circle at 30% 20%, #B8B8B4 0 2%, transparent 30%), repeating-linear-gradient(120deg, #9D9D98 0 6px, #A8A8A2 6px 12px); border: 1px solid #777773; border-radius: 4px|utilitarian|low
oxblood-leather|Oxblood Leather|Deep red-brown leather with pebbled grain and a worn edge highlight.|background: radial-gradient(circle at 10% 10%, #6B1F27 0 4%, #481319 35%, #2E0B10 100%); border: 1px solid #22070B; border-radius: 10px; box-shadow: inset 0 1px 0 rgba(255, 190, 190, 0.18)|scholarly|low
velvet-curtain|Velvet Curtain|Dense stage velvet with vertical folds that alternate light and deep shadow.|background: repeating-linear-gradient(90deg, #3B0D1A 0 14px, #6B1D31 14px 22px, #2A0812 22px 36px); border: 1px solid #1F050D; border-radius: 6px|dramatic|low
neon-tube|Neon Tube|Dark glossy panel edged by a glowing coloured tube with a faint inner spill.|background: #0C0A18; border: 2px solid #FF3EA5; border-radius: 12px; box-shadow: 0 0 18px #FF3EA5, inset 0 0 14px rgba(255, 62, 165, 0.45)|energetic|low
chrome-foil|Chrome Foil|Mirror-polished chrome with sharp light and dark bands that bend across the surface.|background: linear-gradient(115deg, #EEF3FA 0 18%, #8D99AD 18% 32%, #F8FBFF 32% 48%, #5F6B7E 48% 63%, #E6ECF4 63% 82%, #9CA8BA 82% 100%); border: 1px solid #5D6878; border-radius: 10px|futuristic|medium
iridescent-foil|Iridescent Foil|Holographic foil that shifts through pink, mint and violet as the angle changes.|background: linear-gradient(125deg, #FFB3D9, #B8FFE3 28%, #B8C7FF 52%, #FFE7A8 74%, #F3B5FF); border: 1px solid #FFFFFF; border-radius: 10px; box-shadow: 0 4px 18px rgba(180, 160, 255, 0.35)|futuristic|medium
chalkboard-slate|Chalkboard Slate|Dark slate board with dusty chalk haze and erased smear marks.|background: radial-gradient(ellipse at 30% 20%, rgba(255, 255, 255, 0.14), transparent 45%), #233B32; border: 4px solid #6B4A2F; border-radius: 4px|friendly|low
cork-board|Cork Board|Granular cork surface with warm brown speckles and a thin wooden frame.|background: radial-gradient(circle, #C58B4E 0 2px, #A96E37 2px 4px, transparent 4px) 0 0 / 9px 9px, #B77C43; border: 6px solid #7A522E; border-radius: 2px|friendly|low
terrazzo-stone|Terrazzo Stone|Pale cement scattered with angular stone chips in muted green, rust and grey.|background: radial-gradient(circle at 20% 30%, #7C9A8E 0 4%, transparent 4.5%), radial-gradient(circle at 65% 55%, #B86A4B 0 3%, transparent 3.5%), radial-gradient(circle at 80% 20%, #55605D 0 3%, transparent 3.5%), #E8E3D8; border: 1px solid #CBC4B5; border-radius: 8px|natural|low
marble-slab|Marble Slab|White marble crossed by soft grey veins with a polished edge highlight.|background: linear-gradient(120deg, transparent 0 40%, rgba(120, 130, 140, 0.45) 41% 43%, transparent 44% 68%, rgba(150, 160, 170, 0.35) 69% 71%, transparent 72%), #F1EFEA; border: 1px solid #C9C5BD; border-radius: 6px|premium|low
sand-ripple|Sand Ripple|Raked zen sand with shallow parallel wave ridges and warm beige grain.|background: repeating-radial-gradient(ellipse at 50% 120%, #E8D8B8 0 6px, #D6C39E 6px 11px, #E6D4B2 11px 17px); border: 1px solid #C7B48E; border-radius: 10px|calm|low
moss-stone|Moss Stone|Damp garden stone with soft moss patches and dark crevice shading.|background: radial-gradient(circle at 30% 35%, #6C8B55 0 16%, transparent 20%), radial-gradient(circle at 75% 65%, #4D6C3E 0 12%, transparent 16%), #8B9388; border: 1px solid #5A6458; border-radius: 8px|natural|low
red-brick|Red Brick|Weathered clay brick with staggered mortar joints and slight colour variation.|background: linear-gradient(#B4482F 0 0) 0 0 / 46px 22px, linear-gradient(90deg, transparent 45%, #D9CBB8 45% 55%, transparent 55%) 0 0 / 46px 22px, #C9B8A2; border: 1px solid #8C5B48; border-radius: 2px|earthy|low
carbon-weave|Carbon Weave|Tight diagonal carbon-fibre weave with a graphite sheen and hard clear edge.|background: repeating-linear-gradient(45deg, #1A1C20 0 4px, #2A2D33 4px 8px), repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.08) 0 3px, transparent 3px 8px); border: 1px solid #0E1013; border-radius: 8px|technical|low
vellum-sheet|Vellum Sheet|Translucent tracing paper with soft show-through and a crisp warm edge.|background: rgba(255, 251, 240, 0.72); border: 1px solid #E1D8C6; border-radius: 3px; box-shadow: 0 2px 10px rgba(140, 125, 100, 0.12)|editorial|low
enamel-tin|Enamel Tin|Glossy chipped enamel with a dark blue depth and a cream rim.|background: radial-gradient(circle at 28% 22%, #F8F4E8 0 9%, #2F5C8A 12%, #17385A 68%, #0D2238 100%); border: 3px solid #EFE6D4; border-radius: 12px; box-shadow: inset 0 2px 4px rgba(255, 255, 255, 0.4)|nostalgic|low
rubber-grip|Rubber Grip|Non-slip dark rubber with fine raised diamonds and a matte finish.|background: repeating-conic-gradient(#2A2A2A 0% 25%, #383838 0% 50%) 0 0 / 8px 8px; border: 1px solid #161616; border-radius: 8px|utilitarian|low
copper-patina|Copper Patina|Aged copper with turquoise oxidation blotches and warm exposed metal lines.|background: radial-gradient(circle at 25% 30%, #6CB7A2 0 14%, transparent 20%), radial-gradient(circle at 70% 65%, #4C9B88 0 18%, transparent 24%), #B46B3F; border: 1px solid #6B4A2C; border-radius: 8px|crafted|low
corrugated-card|Corrugated Card|Recycled kraft cardboard with exposed fluting along one edge and print specks.|background: repeating-linear-gradient(90deg, #C9A578 0 6px, #B68F61 6px 10px, #D4B48A 10px 16px); border: 3px solid #A17C50; border-radius: 2px|earthy|low
wire-mesh|Wire Mesh|Fine steel mesh with diamond openings over a soft shadow behind it.|background: repeating-linear-gradient(45deg, rgba(70, 75, 80, 0.7) 0 1px, transparent 1px 7px), repeating-linear-gradient(-45deg, rgba(70, 75, 80, 0.7) 0 1px, transparent 1px 7px), #DDE2E6; border: 1px solid #7A828A; border-radius: 4px|industrial|low
ceramic-tile|Ceramic Tile|Glossy square tiles in soft cream with grout lines and uneven reflected light.|background: linear-gradient(135deg, rgba(255, 255, 255, 0.5) 0 40%, transparent 42%), repeating-linear-gradient(0deg, #E9E3D8 0 38px, #C2B9AA 38px 42px), repeating-linear-gradient(90deg, #E4DDD2 0 38px, #BDB3A4 38px 42px); border: 1px solid #B2A898; border-radius: 6px|clean|low
wax-seal|Wax Seal|Deep red sealing wax with a pressed circular rim and a raised embossed seal.|background: radial-gradient(circle at 38% 32%, #C84242 0 18%, #8F1F25 46%, #5E1116 100%); border: 2px solid #7B1B20; border-radius: 50%; box-shadow: inset 0 0 0 7px rgba(255, 180, 180, 0.16), 4px 8px 12px rgba(50, 10, 10, 0.35)|antique|low
glass-block|Glass Block|Thick rippled glass squares hold distorted light and soften whatever sits behind them.|background: linear-gradient(135deg, rgba(255, 255, 255, 0.55) 0 18%, transparent 20% 44%, rgba(255, 255, 255, 0.32) 46% 52%, transparent 54%), repeating-linear-gradient(0deg, #BBD7E5 0 30px, #8DAEBE 30px 34px), repeating-linear-gradient(90deg, #B4D0DF 0 30px, #86A6B6 30px 34px); border: 1px solid #7C9AAA; border-radius: 4px|futuristic|low
perforated-metal|Perforated Metal|Powder-coated steel sheet with evenly punched round holes and a soft grey rim.|background: radial-gradient(circle, #3F464D 0 2.4px, transparent 2.6px) 0 0 / 10px 10px, #B7BDC2; border: 2px solid #8D959C; border-radius: 4px|industrial|low
stitched-felt|Stitched Felt|Soft felt patch edged with visible running stitches in a contrasting thread.|background: radial-gradient(circle at 25% 25%, #F2C8B4 0 10%, #E7A98E 100%); border: 2px dashed #8F4F3A; border-radius: 14px; box-shadow: inset 0 0 0 4px rgba(255, 255, 255, 0.25)|friendly|low
`;

export const MATERIAL_SEEDS: MaterialSeed[] = splitRows(MATERIAL_ROWS).map((row) => {
  if (row.length !== 6) throw new Error(`Bad material row: ${row[0]} (${row.length} cells)`);
  return { id: row[0], name: row[1], trait: row[2], recipe: row[3], mood: row[4], cost: row[5] as MaterialSeed['cost'] };
});

export interface EffectSeed { id: string; name: string; trait: string; recipe: string; fallback: string; cost: 'low' | 'medium' | 'high'; mood: string }

const EFFECT_ROWS = `
no-effect|No Extra Effect|Deliberately flat rendering with borders and spacing carrying all hierarchy.|box-shadow: none; filter: none; border: 1px solid currentColor|Plain borders only; remove effect with zero visual loss.|low|minimal
soft-shadow|Soft Shadow|A low diffuse drop shadow lifts a card gently from the ground plane.|box-shadow: 0 10px 28px rgba(20, 18, 30, 0.18)|Replace with a 1px border when shadows are unsupported.|low|calm
hard-offset|Hard Offset Shadow|A solid unblurred shadow offset down and right gives a printed cut-out edge.|box-shadow: 4px 4px 0 #141414|Replace with 2px solid border for the same separation.|low|bold
inner-bevel|Inner Bevel|A light top inner line and dark bottom inner line make a raised pressed-metal button.|box-shadow: inset 0 1px 0 #FFFFFF, inset 0 -2px 0 #8E949B|Use border-top/bottom contrast when inset shadow is unavailable.|low|technical
neon-glow|Neon Glow|A saturated outer glow around a bright line mimics a lit gas tube.|box-shadow: 0 0 16px #FF3EA5; text-shadow: 0 0 10px #FF3EA5|Use a solid 2px bright border and a light tint fill.|low|energetic
duotone-overlay|Duotone Overlay|A two-colour multiply layer maps an image into navy shadows and coral lights.|background: linear-gradient(135deg, #14224A, #FF6B5E); mix-blend-mode: multiply|Fall back to a flat tinted panel with no blend mode.|low|bold
halftone-dots|Halftone Dots|A dot screen grows from small to large across a shaded area like old print.|background-image: radial-gradient(circle, #1B1B1B 1.4px, transparent 1.6px); background-size: 7px 7px|Replace dots with a flat 15% grey tint.|low|editorial
scanlines|Scanlines|Fine dark horizontal lines cover a display and drop brightness slightly between rows.|background: repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0 1px, transparent 1px 4px)|Replace with a darker panel tint.|low|technical
film-grain|Film Grain|Low-opacity random grain adds tactile noise without changing layout colour.|background-image: radial-gradient(rgba(255,255,255,0.08) 0.5px, transparent 0.6px); background-size: 3px 3px|Remove grain and keep flat surface for low-end devices.|low|editorial
backdrop-blur|Backdrop Blur|A translucent panel blurs the content directly behind it for depth separation.|backdrop-filter: blur(14px); background: rgba(255,255,255,0.22)|Use an opaque tinted panel when backdrop-filter is not supported.|high|futuristic
spotlight-beam|Spotlight Beam|A soft conic light cone points down onto the primary card and fades at the edges.|background: conic-gradient(from 170deg at 50% 0%, transparent 0 35%, rgba(255,240,200,0.32) 48%, transparent 62%)|Replace with a centred radial glow behind the card.|medium|dramatic
paper-texture|Paper Texture|A faint warm fibre texture sits over a cream surface at very low contrast.|background-image: repeating-linear-gradient(18deg, rgba(120,100,70,0.05) 0 2px, transparent 2px 9px)|Remove texture and keep the cream fill.|low|editorial
chromatic-edge|Chromatic Edge|Thin cyan and red offset edges on large display text suggest lens fringing.|text-shadow: -2px 0 #22D3EE, 2px 0 #F43F5E|Use a single solid text shadow or none.|low|energetic
text-stroke|Outlined Text|Hollow display letters with a 2px ink outline let the background show through the counters.|-webkit-text-stroke: 2px currentColor; color: transparent|Use a solid-filled heading of the same weight.|low|bold
ink-bleed|Ink Bleed|Soft irregular edges on ink shapes mimic wet ink spreading into paper.|filter: blur(0.4px); border-radius: 42% 58% 46% 54% / 55% 44% 56% 45%|Use crisp vector shapes with rounded corners.|low|crafted
glass-sheen|Glass Sheen|One diagonal white streak crosses a panel to suggest reflection on smooth glass.|background: linear-gradient(115deg, transparent 0 42%, rgba(255,255,255,0.4) 46% 50%, transparent 54%)|Use a flat top highlight line instead.|low|premium
pixel-dither|Pixel Dither|Checkerboard dither patterns step between two inks with no smooth gradient.|background-image: repeating-conic-gradient(#1B1B1B 0 25%, #F4EFE6 0 50%); background-size: 4px 4px|Replace with a single flat mid-tone fill.|low|nostalgic
drop-cap|Drop Cap|The first body letter is enlarged and floats left across three text lines.|float: left; font-size: 3.4em; line-height: 0.85; padding-right: 6px|Use a bold opening sentence with no float.|low|editorial
torn-edge|Torn Edge|A jagged clip-path edge makes a note look torn from a sheet of paper.|clip-path: polygon(0 0, 100% 0, 100% 92%, 94% 96%, 88% 91%, 80% 97%, 70% 92%, 60% 96%, 50% 91%, 40% 97%, 30% 92%, 22% 96%, 12% 92%, 0 97%)|Use a straight bottom border with a small shadow.|low|crafted
vignette|Vignette|Darkened corners pull attention to the centre of a screen or photo.|background: radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.35) 100%)|Remove the overlay and keep even exposure.|low|dramatic
emboss|Emboss|A white and dark edge pair makes text or icons look pressed out of the surface.|text-shadow: 1px 1px 0 #FFFFFF, -1px -1px 0 #9EA4AB|Use a normal solid fill without shadows.|low|technical
letterpress|Letterpress|Text looks pressed into paper with a tiny dark top shadow and soft light bottom edge.|text-shadow: 0 1px 0 rgba(255,255,255,0.55), 0 -1px 0 rgba(0,0,0,0.2)|Use plain ink text on paper fill.|low|crafted
glow-pulse|Glow Pulse|A soft halo breathes around the active control to show a live state or recording.|animation: glowPulse 1.8s ease-in-out infinite|Show a static 2px halo when reduced motion is set.|low|futuristic
parallax-layer|Parallax Layer|Background shapes move slower than foreground content during scroll for depth.|transform: translateY(calc(var(--scroll) * 0.2px))|Keep all layers static at one scroll position.|medium|expressive
dashed-frame|Dashed Frame|A dashed outline frames an empty drop zone without looking like a solid border.|border: 2px dashed #8F8A9A; border-radius: 10px|Use a solid 1px border for zones that are not interactive.|low|practical
stamp-texture|Stamp Texture|A slightly uneven ink stamp adds a rotated approval or status mark.|border: 3px solid #B8362E; color: #B8362E; transform: rotate(-3deg); opacity: 0.86|Use a plain bordered status badge.|low|practical
underline-swash|Underline Swash|A hand-drawn wavy underline marks links and emphasis without extra colour.|text-decoration: underline wavy #D97706 2px; text-underline-offset: 4px|Use a straight 2px underline in the same colour.|low|friendly
focus-halo|Focus Halo|A high-contrast double ring shows keyboard focus clearly on any fill colour.|outline: 3px solid #F5D547; outline-offset: 3px; box-shadow: 0 0 0 6px #141414|Keep the 3px solid outline when shadows are unsupported.|low|clear
sticker-outline|Sticker Outline|A thick white die-cut border and small shadow make a badge read like a sticker.|border: 4px solid #FFFFFF; border-radius: 18px; box-shadow: 0 5px 14px rgba(0,0,0,0.2)|Use a plain 2px white border, no shadow.|low|playful
blend-highlight|Marker Highlight|A translucent skewed colour bar sits behind key words like a marker stroke.|background: linear-gradient(104deg, transparent 2%, rgba(250, 224, 92, 0.75) 3% 97%, transparent 98%)|Use a solid pale yellow background with padding.|low|playful
`;

export const EFFECT_SEEDS: EffectSeed[] = splitRows(EFFECT_ROWS).map((row) => {
  if (row.length !== 7) throw new Error(`Bad effect row: ${row[0]} (${row.length} cells)`);
  return { id: row[0], name: row[1], trait: row[2], recipe: row[3], fallback: row[4], cost: row[5] as EffectSeed['cost'], mood: row[6] };
});

export interface MotionSeed {
  id: string; name: string; trait: string; duration: number; easing: string; property: string;
  staticLabel: string; finalState: string; mood: string; cost: 'low' | 'medium' | 'high';
}

const MOTION_ROWS = `
instant-cut|Instant Cut|No transition at all; the next state replaces the old one in a single frame.|0ms|linear|opacity|Static replacement, no tween|Final state replaces the old card with the button label visible.|minimal|low
quick-fade|Quick Fade|A short opacity fade softens an instant swap without moving layout.|120ms|cubic-bezier(0.2, 0, 0, 1)|opacity|Static replacement at full opacity|Card and button stay at full opacity in final position.|calm|low
slide-up|Slide Up|New content rises 16px while fading in to announce a fresh panel.|180ms|cubic-bezier(0.2, 0.8, 0.2, 1)|transform, opacity|Card sits 16px lower, fully visible|Card rests in its final slot with no offset.|calm|low
slide-down|Slide Down|A panel drops 20px into place and fades in from above.|200ms|cubic-bezier(0.2, 0.8, 0.2, 1)|transform, opacity|Card sits at final top edge|Card rests at its final top edge, fully visible.|practical|low
slide-left|Slide Left|New detail content enters from the right edge of its container.|220ms|cubic-bezier(0.22, 1, 0.36, 1)|transform, opacity|Card shown already in final left slot|Card rests in its final slot with no sideways offset.|technical|low
slide-right|Slide Right|A back action returns content from the left with a short fade.|220ms|cubic-bezier(0.22, 1, 0.36, 1)|transform, opacity|Card shown already in final right slot|Card rests in its final slot with no sideways offset.|technical|low
scale-in|Scale In|A dialog or card grows from 96 percent to full size as it fades in.|180ms|cubic-bezier(0.2, 0.8, 0.2, 1)|transform, opacity|Card shown at 100 percent with no scale|Card remains at 100 percent scale.|calm|low
pop-in|Pop In|A small badge overshoots to 108 percent then settles at 100 percent.|260ms|cubic-bezier(0.34, 1.56, 0.64, 1)|transform|Badge shown at 100 percent, no bounce|Badge stays at 100 percent with no overshoot.|playful|low
gentle-spring|Gentle Spring|A low-stiffness spring settles a moved card with one small overshoot.|420ms|cubic-bezier(0.22, 1.3, 0.36, 1)|transform|Card static in final slot|Card rests in the final slot without bounce.|friendly|low
snap-ease|Snap Ease|A fast start and firm stop make small hover and press feedback feel crisp.|140ms|cubic-bezier(0.2, 0.9, 0.1, 1)|transform|Button shown pressed-then-released|Button shows its normal final state.|technical|low
slow-settle|Slow Settle|Panels ease to rest over a longer beat without crossing 300 milliseconds.|300ms|cubic-bezier(0.2, 0.8, 0.2, 1)|transform, opacity|Panel already in final position|Panel rests in its final position, fully opaque.|calm|low
list-stagger|List Stagger|List rows fade up one after another in a 40ms cascade.|240ms|cubic-bezier(0.2, 0.8, 0.2, 1)|transform, opacity|All rows shown together, fully visible|All three rows stay in place as one static list.|friendly|low
text-typewriter|Text Typewriter|Characters appear left to right to simulate a live message being written.|600ms|steps(12, end)|width|Full message shown at once|Full message is visible with no caret movement.|expressive|low
soft-pulse|Soft Pulse|A status chip gently pulses its opacity to show a live connection.|1200ms|ease-in-out|opacity|Status chip shown steady at full opacity|Status chip stays steady at full opacity.|technical|low
attention-shake|Attention Shake|A short horizontal shake signals a rejected form value.|320ms|cubic-bezier(0.36, 0.07, 0.19, 0.97)|transform|Field shown with a static error border|Field shows its normal position with a steady error outline.|clear|low
card-flip|Card Flip|A card turns 180 degrees on its vertical axis to reveal its back.|360ms|cubic-bezier(0.2, 0.8, 0.2, 1)|transform|Card shown with back face visible|Card shows the back face with no rotation.|playful|low
drawer-slide|Drawer Slide|A side sheet slides in from the right edge over a dimmed page.|260ms|cubic-bezier(0.22, 1, 0.36, 1)|transform|Drawer open over dimmed page|Drawer is open in its final position over a static dim layer.|practical|low
modal-zoom|Modal Zoom|A modal grows slightly from 94 percent and fades over a scrim.|200ms|cubic-bezier(0.2, 0.8, 0.2, 1)|transform, opacity|Modal shown at full size|Modal is shown at full size over a static scrim.|calm|low
page-turn|Page Turn|A subtle 6-degree page tilt and fade suggests turning to a new step.|280ms|cubic-bezier(0.2, 0.8, 0.2, 1)|transform, opacity|Next page shown flat and opaque|Next page is shown flat and opaque.|editorial|low
progress-fill|Progress Fill|A thin progress bar fills left to right to show work in progress.|500ms|cubic-bezier(0.2, 0.8, 0.2, 1)|width|Progress bar at 100 percent|Progress bar shows 100 percent full at rest.|practical|low
skeleton-shimmer|Skeleton Shimmer|A soft light band sweeps across grey skeleton blocks while data loads.|900ms|linear|background-position|Static grey skeleton block with text label|A static grey block shows a Loading label with no sweep.|practical|low
tap-ripple|Tap Ripple|A circular ripple expands from the pointer point on press feedback.|300ms|cubic-bezier(0.2, 0.8, 0.2, 1)|transform, opacity|Button shown with a static pressed tint|Button stays in its normal resting state.|friendly|low
accordion-open|Accordion Open|A closed answer panel expands its height to reveal hidden text.|220ms|cubic-bezier(0.2, 0.8, 0.2, 1)|height, opacity|Answer panel open at full height|Answer panel is open with full text visible.|clean|low
toast-slide|Toast Slide|A small confirmation toast rises from the bottom edge and fades out later.|240ms|cubic-bezier(0.2, 0.9, 0.1, 1)|transform, opacity|Toast shown at final bottom position|Toast remains visible at the bottom in final position.|practical|low
check-draw|Check Draw|A success check stroke draws along its path after a save completes.|360ms|cubic-bezier(0.65, 0, 0.35, 1)|stroke-dashoffset|Static filled check icon|A complete static check icon is shown in the success colour.|friendly|low
number-count|Number Count|A booking total counts from zero to its final value in place.|500ms|cubic-bezier(0.2, 0.8, 0.2, 1)|text content|Final total shown directly with no counting|Final total is shown immediately with no intermediate values.|serious|low
tab-underline|Tab Underline|A short indicator slides from the old tab to the newly selected tab.|180ms|cubic-bezier(0.2, 0.8, 0.2, 1)|transform|Underline already under selected tab|Underline is already under the selected tab.|clean|low
drag-lift|Drag Lift|A dragged card lifts 4px with a stronger shadow while moving.|160ms|cubic-bezier(0.2, 0.8, 0.2, 1)|transform, box-shadow|Card shown at rest with no lift|Card sits at rest in its slot with no lift.|playful|low
orbit-spin|Orbit Spin|A small loading ring rotates steadily while a request is pending.|800ms|linear|transform|Static ring with Loading label|A static ring and Loading label replace the spin.|futuristic|low
parallax-scroll|Parallax Scroll|Background dots drift upward at 20 percent of the page scroll speed.|0ms|linear|transform|Background dots fixed in one position|Background dots stay fixed behind the card.|expressive|medium
confetti-burst|Confetti Burst|A short burst of coloured paper pieces falls once after a milestone.|700ms|cubic-bezier(0.2, 0.8, 0.2, 1)|transform, opacity|Static success badge already shown|Success badge is shown immediately with no paper pieces.|playful|medium
caret-blink|Caret Blink|A text caret blinks steadily at the end of an active input.|1000ms|steps(2, end)|opacity|Caret shown solid in the field|Caret is shown solid at the input end with no blinking.|technical|low
bounce-in|Bounce In|A marker drops from above and bounces once before settling.|480ms|cubic-bezier(0.34, 1.56, 0.64, 1)|transform|Marker shown in final slot, no bounce|Marker stays in its final slot without bouncing.|playful|low
ink-reveal|Ink Reveal|A text block wipes into view from left to right like ink across paper.|320ms|cubic-bezier(0.65, 0, 0.35, 1)|clip-path|Text shown fully revealed|Text is shown fully opaque with no wipe edge.|editorial|low
panel-collapse|Panel Collapse|A dismissed secondary panel folds its height away and fades its contents.|200ms|cubic-bezier(0.4, 0, 0.2, 1)|height, opacity|Panel shown closed with reopen control visible|Panel is closed and the reopen control stays visible.|clean|low
`;

export const MOTION_SEEDS: MotionSeed[] = splitRows(MOTION_ROWS).map((row) => {
  if (row.length !== 10) throw new Error(`Bad motion row: ${row[0]} (${row.length} cells)`);
  return {
    id: row[0], name: row[1], trait: row[2], duration: Number(row[3].replace('ms', '')), easing: row[4], property: row[5],
    staticLabel: row[6], finalState: row[7], mood: row[8], cost: row[9] as MotionSeed['cost'],
  };
});

export interface SoundSeed { id: string; name: string; trait: string; waveform: string; frequency: number; durationMs: number; gain: number; event: string; mood: string }

const SOUND_ROWS = `
silent-default|Silent Default|No audio by default; all feedback is visual or haptic with an explicit opt-in.|silent|0|0|0|all events|calm
soft-click|Soft Click|A tiny sine tick for buttons and toggles with almost no low end.|sine|880|40|0.18|tap, toggle|calm
wood-tap|Wood Tap|A short filtered noise knock that imitates a finger on a wooden counter.|triangle|320|60|0.25|tap, confirm|natural
bell-chime|Bell Chime|A bright two-partial chime for a successful booking or save.|sine|1320|220|0.22|confirm, success|friendly
synth-blip|Synth Blip|A square-wave blip with a fast decay for retro interface feedback.|square|660|70|0.16|tap, select|technical
coin-arcade|Coin Arcade|A rising two-note square chirp for rewards and points.|square|988|160|0.20|reward, confirm|playful
typewriter-key|Typewriter Key|A tiny noise click for each typed character with a slight pitch drop.|triangle|240|28|0.14|keypress|nostalgic
water-drop|Water Drop|A sine drop that bends upward in pitch like a droplet hitting water.|sine|740|180|0.20|notify, success|calm
paper-rustle|Paper Rustle|Short band-limited noise for page turns and list moves.|triangle|180|90|0.12|page, move|editorial
marimba-note|Marimba Note|A warm tuned bar with a quick wooden attack for gentle confirmations.|sine|523|140|0.22|confirm, notify|friendly
kalimba-pluck|Kalimba Pluck|A soft thumb-piano pluck with a small metallic overtone for success states.|triangle|784|160|0.18|success, reward|natural
glass-ping|Glass Ping|A clean high sine ping with a long quiet tail for alerts.|sine|1760|260|0.15|notify, alert|premium
retro-modem|Retro Modem|A short data-burst noise pattern reserved for connection and test events only.|sine|1200|180|0.16|connect, test|technical
cinematic-hit|Cinematic Hit|A low soft thump with a noise tail for dramatic checkpoint moments, never for every click.|sine|110|300|0.30|checkpoint, milestone|dramatic
ambient-pad|Ambient Pad|An optional quiet two-note pad loop for focus modes, off by default and never auto-played.|sine|220|1200|0.10|focus loop|calm
`;

export const SOUND_SEEDS: SoundSeed[] = splitRows(SOUND_ROWS).map((row) => {
  if (row.length !== 9) throw new Error(`Bad sound row: ${row[0]} (${row.length} cells)`);
  return { id: row[0], name: row[1], trait: row[2], waveform: row[3], frequency: Number(row[4]), durationMs: Number(row[5]), gain: Number(row[6]), event: row[7], mood: row[8] };
});

export interface CopySeed { id: string; name: string; trait: string; headline: string; button: string; error: string; maxWords: number; rules: string; mood: string }

const COPY_ROWS = `
plain-direct|Plain Direct|Short declarative sentences name the action first and leave no room for filler.|Book your trim|Book now|That time is taken. Pick another slot.|8|Active voice; no exclamation marks; one idea per sentence.|clear
warm-friendly|Warm Friendly|Kind everyday words with a soft second-person tone make a small shop feel welcoming.|A fresh trim, when you like|Save my spot|We could not save that time. Try again?|11|Contractions allowed; one warm phrase per screen; never pushy.|warm
editorial-precise|Editorial Precise|Measured, well-edited lines favour exact nouns and calm rhythm over hype.|Appointments for a slower chair|Reserve a time|That time is filled. Choose a nearby slot.|12|No hype adjectives; specific nouns; sentence case.|editorial
playful-bouncy|Playful Bouncy|Light verbs and friendly rhythm make simple tasks feel like a small treat.|Grab a chair|Let us go|Oops, that slot is gone. Pick another.|10|Short active verbs; at most one light interjection; no emoji.|playful
technical-terse|Technical Terse|Minimal operator language states status, cause and next step with zero warmth words.|Chair availability|Confirm|Conflict: slot already reserved.|6|State status first; no filler; show exact time when useful.|technical
luxury-restrained|Luxury Restrained|Quiet understatement and generous nouns suggest a premium service without shouting.|The barber's chair|Reserve|That hour is no longer open. May we suggest another?|11|No discounts or hurry; no exclamation marks; polite offer.|premium
civic-clear|Civic Clear|Plain public-service wording uses the simplest word that every reader knows.|Appointments at Chair and Comb|Book a time|This time is not free. Please choose another.|11|Plain words; no idioms; labels match headings; high clarity.|clear
clinical-calm|Clinical Calm|Neutral reassuring phrasing removes blame from errors and gives one clear recovery step.|Choose your appointment time|Continue|That time was just taken. Pick a new time.|10|No blame; no alarm words; one recovery action.|calm
classroom-encouraging|Classroom Encouraging|Supportive phrasing explains what happens next like a patient teacher.|Ready for your trim?|Next step|That time is taken. Pick another and we will carry on.|11|Explain next step; no baby talk; one encouragement at most.|friendly
street-bold|Street Bold|Blunt confident lines with a little edge suit loud brands and late-night venues.|Chairs are open|Lock it in|Slot gone. Grab a different one.|8|Short punches; active verbs; no corporate phrases.|bold
heritage-craft|Heritage Craft|Warm, modest wording mentions the craft and the person, not marketing claims.|A proper beard trim since 1994|Set the time|We cannot hold that slot. Try a nearby hour.|11|Mention craft or place; no invented awards; plain verbs.|crafted
quiet-minimal|Quiet Minimal|The fewest possible words at the lowest volume needed to be understood.|Beard trim|Book|Not available. Try another time.|7|One to four words per label; no adverbs; no exclamation marks.|minimal
`;

export const COPY_SEEDS: CopySeed[] = splitRows(COPY_ROWS).map((row) => {
  if (row.length !== 9) throw new Error(`Bad copy row: ${row[0]} (${row.length} cells)`);
  return { id: row[0], name: row[1], trait: row[2], headline: row[3], button: row[4], error: row[5], maxWords: Number(row[6]), rules: row[7], mood: row[8] };
});

export interface AccessibilitySeed { id: string; name: string; trait: string; rule: string; target: string; budget: string; fallback: string; cost: 'low' | 'medium' | 'high'; mood: string }

const ACCESSIBILITY_ROWS = `
contrast-text|High Contrast Text|Body text meets 7:1 contrast on ground and controls meet 4.5:1 at every state.|WCAG 2.2 AA text 4.5:1 and 7:1 for body; 3:1 for controls|all text and controls|0 extra KB; token contrast check at build|Fall back to near-black ink on near-white ground.|low|clear
touch-target|Large Touch Targets|Every tap target is at least 44 by 44 pixels with 8 pixels between neighbours.|WCAG 2.5.8 target 44px minimum; spacing 8px|buttons, links, icon controls|0 extra KB; layout reflow|Stack controls vertically on narrow screens.|low|clear
reduced-motion|Reduced Motion Default|All motion respects prefers-reduced-motion and offers a static final frame.|prefers-reduced-motion: reduce; motion duration 0ms|all animated components|0 extra KB; static CSS state|Replace animation with the written static equivalent.|low|calm
keyboard-first|Keyboard First|Every action works from the keyboard with visible focus and a logical tab order.|WCAG 2.1.1 keyboard; no positive tabindex; skip link first|forms, dialogs, menus|0 extra KB; no custom key trap|Provide native button, input and select controls.|low|technical
landmarks|Screen Reader Landmarks|One banner, navigation, main and contentinfo landmark with a clear page heading.|ARIA landmark roles; one h1; heading order never skips|page shell and sections|0 extra KB; semantic HTML|Use native header, nav, main and footer elements.|low|clear
plain-labels|Plain Language Labels|Buttons and errors use common words with no jargon, blame or vague verbs.|Plain words; errors state cause and one recovery step|labels, help text, errors|0 extra KB; copy lint|Replace jargon with the simplest concrete verb.|low|clear
focus-visible|Focus Always Visible|A 3px high-contrast focus ring shows on every interactive control and never clips.|:focus-visible outline 3px; offset 3px; contrast 3:1|all interactive controls|0 extra KB; CSS only|Keep a solid 3px outline when shadows are unsupported.|low|clear
low-bandwidth|Low Bandwidth Mode|First screen loads under 100 KB of script and no web fonts or large images block it.|initial JS under 100 KB; LCP image under 60 KB; no web fonts|page shell and media|budget 100 KB first load|Serve system fonts and text-only placeholders.|medium|practical
text-scale|Text Scaling 200|Layout survives 200 percent text zoom and 320 CSS-pixel width without clipping or scroll loss.|WCAG 1.4.4 resize text 200 percent; reflow at 320px|all text containers|0 extra KB; relative rem units|Allow controls and rows to wrap to multiple lines.|low|clear
captions-always|Captions Always On|Every video or audio cue has captions or a text transcript shown by default.|WCAG 1.2.2 captions; transcript available for every cue|media and audio help|transcript adds text only, under 5 KB|Show the transcript with no audio element.|low|clear
colorblind-signals|Colorblind Safe Signals|Status never relies on colour alone; every state adds an icon, label or pattern.|WCAG 1.4.1 use of colour; paired icon plus label|badges, alerts, charts|0 extra KB; inline SVG icons|Use text status labels where icons fail to load.|low|clear
battery-saver|Battery Saver Motion|Background animation, blur and glow pause when the device reports reduced motion or low power.|saveData or reduced-motion; no looping blur or glow|background layers and loops|zero ongoing animation frames|Show one static gradient with no blur or glow.|low|practical
`;

export const ACCESSIBILITY_SEEDS: AccessibilitySeed[] = splitRows(ACCESSIBILITY_ROWS).map((row) => {
  if (row.length !== 9) throw new Error(`Bad accessibility row: ${row[0]} (${row.length} cells)`);
  return { id: row[0], name: row[1], trait: row[2], rule: row[3], target: row[4], budget: row[5], fallback: row[6], cost: row[7] as AccessibilitySeed['cost'], mood: row[8] };
});

export interface LibrarySeed { id: string; name: string; trait: string; implementation: string; cost: 'low' | 'medium' | 'high'; mood: string }

const LIBRARY_ROWS = `
local-form-kit|Local Form Kit|Native inputs with one shared error slot and zero external form runtime.|Copy in one input, label, help and error component. Removal: delete the four fields and use native inputs.|low|practical
virtual-list-rail|Virtual List Rail|Renders only the visible rows of long lists so 10,000 bookings stay smooth.|Add a windowed list wrapper at 80 rows or more. Removal: render the first 100 rows with a show-all control.|medium|technical
offline-sync-queue|Offline Sync Queue|Queues local changes while offline and replays them once in order when the connection returns.|Use IndexedDB with a pending operations table keyed by client id. Removal: turn off the queue and save locally only.|medium|technical
optimistic-save-card|Optimistic Save Card|Shows the saved state at once and rolls back with a plain error if the write fails.|Update local state first, keep the previous value, restore on error. Removal: save first, then update.|low|calm
command-palette-kit|Command Palette Kit|A keyboard search sheet lists commands and recent records with fuzzy match.|Open with Ctrl or Cmd and K, list 12 recent commands, Enter runs. Removal: hide the shortcut and keep plain nav.|low|technical
keyboard-shortcut-map|Keyboard Shortcut Map|One documented shortcut table handles navigation, save and close without hidden keys.|Central map of key plus handler; ignore shortcuts inside inputs. Removal: disable the map; buttons remain.|low|technical
theme-token-switch|Theme Token Switch|A single token sheet swaps theme values without duplicating component styles.|CSS custom properties on root with one data-theme attribute. Removal: keep the default token block only.|low|clean
focus-trap-dialog|Focus Trap Dialog|A modal traps focus, closes on Escape and returns focus to the trigger.|Native dialog with focus return on close. Removal: replace with a normal page section.|low|clear
toast-queue|Toast Queue|One short message at a time, announced politely, with a manual dismiss control.|Queue max three messages, auto dismiss 5s, pause on focus. Removal: inline status text only.|low|practical
empty-state-coach|Empty State Coach|An empty list explains the first action and offers one button instead of blank space.|Title, one sentence, one primary action and no illustration. Removal: show a plain no-items line.|low|calm
optimistic-undo-bar|Optimistic Undo Bar|A five-second undo bar reverses destructive list actions without a confirm dialog.|Store the removed item in memory, restore on undo. Removal: use a confirm dialog instead.|low|friendly
accessible-icon-set|Accessible Icon Set|A small inline SVG icon set with aria-hidden by default and text labels on icon-only buttons.|Twenty inline 24px stroke icons; each icon-only button has aria-label. Removal: use text labels only.|low|clear
print-sheet-style|Print Sheet Style|A print stylesheet removes navigation, expands links and sets clean page margins.|@media print hides chrome, sets 18mm margin and black text. Removal: delete the print block.|low|practical
chart-primitives|Chart Primitives|Simple SVG bar and line charts with labelled axes and a data table fallback.|SVG charts with pattern fills and a details table below. Removal: show the table alone.|medium|serious
drag-reorder-list|Drag Reorder List|Pointer and keyboard reorder controls for short lists with an aria-live position message.|Up and down buttons plus pointer drag, announce new position. Removal: keep the buttons and drop drag.|low|friendly
date-time-guard|Date Time Guard|Stores UTC instants and shop timezone names, never bare local strings.|UTC ISO field plus IANA zone; format at display time. Removal: keep UTC storage only.|low|practical
schema-response-guard|Schema Response Guard|Validates every saved or imported record before it replaces current data.|One validator per record type, reject with field errors. Removal: keep validation on import only.|low|technical
local-backup-slot|Local Backup Slot|Keeps the last good JSON snapshot before a destructive import or bulk edit.|Write backup to local storage with timestamp; offer restore. Removal: skip backup and require export first.|low|practical
scoreboard-hud|Scoreboard HUD|A compact fixed heads-up panel shows score, lives and timer without covering play.|Fixed corner HUD with 44px text and a hide control. Removal: move score into the page heading.|low|playful
sprite-frame-sheet|Sprite Frame Sheet|One sprite sheet holds idle, run and hit frames with a fixed frame grid.|PNG sheet with 32px frames and a CSS steps animation. Removal: show one static frame.|medium|nostalgic
typographic-scale-lock|Typographic Scale Lock|One modular type scale sets every font size in rem to keep hierarchy consistent.|Scale ratio 1.25 from 16px; tokens for h1 to label. Removal: use browser defaults with a single heading size.|low|editorial
colour-role-tokens|Colour Role Tokens|Surface, ink, muted ink, accent and line are named roles with no raw hex in components.|Five custom properties per theme; components use roles only. Removal: keep the default roles only.|low|clean
print-ready-invoice|Print Ready Invoice|A plain invoice sheet prints black on white with totals aligned and page breaks kept whole.|Invoice table with break-inside avoid and 18mm print margin. Removal: show the invoice on screen only.|low|practical
offline-audio-cache|Offline Audio Cache|User-initiated sound samples cache locally after first play, with a clear-cache control.|Cache API for small under-100KB samples; no autoplay. Removal: synthesize the tone live instead.|medium|calm
reduced-motion-guard|Reduced Motion Guard|A build check confirms every animation has a prefers-reduced-motion branch.|Grep test fails on animation rules without a matching reduced-motion block. Removal: manual visual check only.|low|clear
`;

export const LIBRARY_SEEDS: LibrarySeed[] = splitRows(LIBRARY_ROWS).map((row) => {
  if (row.length !== 6) throw new Error(`Bad library row: ${row[0]} (${row.length} cells)`);
  return { id: row[0], name: row[1], trait: row[2], implementation: row[3], cost: row[4] as LibrarySeed['cost'], mood: row[5] };
});

export const SEED_COUNTS = {
  aesthetics: AESTHETIC_SEEDS.length,
  typography: TYPOGRAPHY_SEEDS.length,
  layouts: LAYOUT_SEEDS.length,
  materials: MATERIAL_SEEDS.length,
  motion: MOTION_SEEDS.length,
  effects: EFFECT_SEEDS.length,
  sound: SOUND_SEEDS.length,
  copyVoices: COPY_SEEDS.length,
  accessibility: ACCESSIBILITY_SEEDS.length,
  libraries: LIBRARY_SEEDS.length,
};

export { SLICE2_ARCHETYPE };
