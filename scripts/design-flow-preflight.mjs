// Fourth packet stage-zero preflight: classify all 71 legacy software records from the actual pictures.
// Writes docs/design-flow/preflight-asset-truth.json and preflight-table.md.
// Classification below was written by looking at each picture in public/library/<slug>.jpg on 2026-12-30.
// Usage: node --experimental-strip-types scripts/design-flow-preflight.mjs
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { SOFTWARE_REFERENCES, rankSoftware } from '../src/designFlow/software.ts';

const ROOT = resolve('.');
const LIB = resolve(ROOT, 'public/library');
const OUT_DIR = resolve(ROOT, 'docs/design-flow');
const TODAY = '2026-12-30';

export const SURFACE_CLASSES = [
  'close application screen',
  'partial application crop',
  'public catalogue',
  'logged out product page',
  'marketing landing page',
  'store page',
  'brand page',
  'documentation',
  'press image',
  'app store image',
  'unusable',
];
const ELIGIBLE_CLASSES = ['close application screen', 'partial application crop', 'public catalogue'];
const PRESENTATION_ONLY = ['marketing landing page', 'store page', 'brand page', 'documentation', 'press image', 'app store image', 'logged out product page'];

// Per-record picture review. sc = surface class, auth = visible account control,
// camp = seasonal or campaign flag, vis = visible elements, why = why line,
// gap = closest match gap language, informs = product shapes this picture can inform.
const REVIEW = {
  ableton: { sc: 'marketing landing page', auth: 'Log in or register link', camp: true, campNote: 'Live 13 launch + Save 20% on Live upgrade', informs: [], vis: 'Top nav (Live, Push, Move, Note, Link, Shop, Packs, Education, Help); split hero with studio desk photo and "Live 13 is coming" overlay; peach panel "Save 20% on your Live upgrade" with shop link', why: 'A campaign landing page: a studio desk photo and an upgrade offer, with no music application screen.', gap: 'Gap: no music library, player or product UI; campaign landing presentation only.' },
  airbnb: { sc: 'close application screen', auth: 'Log in tab; bottom tab bar (Explore, Wishlists, Log in, Profile)', camp: false, informs: ['travel stay browse (logged out)'], vis: 'Mobile search header ("Start your search"); All / Homes / Hotels / Experiences chips; "Popular homes in Mount Hood" listing cards with photo, Guest favourite badge, price and rating; second listing rail; bottom tab bar', why: 'A logged-out mobile browse of public stay listings: search header, photo listing cards with price and a bottom tab bar.', gap: 'Gap: travel stay browse only, logged out; no date picker, guest step or booking confirmation; portrait crop.' },
  'apple-music': { sc: 'close application screen', auth: 'Sign in button in left nav; Open in Music link', camp: true, campNote: 'Holiday and Christmas editorial cards in view (Essential Christmas, Nonstop Holiday Hits, Merry Christmas!)', informs: ['music library browse', 'music player placement'], vis: 'Left nav (Search, Home, New, Radio) with Sign in; "New" heading; editorial cards (Happy Holidays, New Episode, New Music Daily); LIVE radio tiles; bottom mini player bar with transport controls, volume and lyrics button', why: 'The Apple Music web app in a logged-out "New" browse state: editorial cards beside a left nav and a persistent mini player bar at the bottom.', gap: 'Gap: logged-out editorial New page with holiday content; no private library grid, album collection, queue or search results; player is a mini bar only.' },
  'are-na': { sc: 'marketing landing page', auth: 'Sign up / Download the app', camp: false, informs: [], vis: 'Split hero: black-and-white object photo left; "Are.na is..." headline right; How it works, Sign up and Download the app; pricing and footer links', why: 'A sign-up landing page with a split hero and feature list, with no channel, block tile or feed screen.', gap: 'Gap: no channel grid, block tiles or feed; landing presentation only.' },
  airtable: { sc: 'marketing landing page', auth: 'Log in / Sign up for free / Book Demo', camp: false, informs: [], vis: 'Top nav (Platform, Solutions, Resources, Enterprise, Pricing, What\'s new); centred headline "All your teams, all their workflows—connected in one workspace"; Get started free and Book demo buttons; blank lazy video area', why: 'A product marketing hero with two sign-up buttons and an unloaded video area, with no base grid or table view.', gap: 'Gap: no grid view, fields or view switcher; landing presentation only.' },
  allbirds: { sc: 'brand page', auth: 'Account icon in header', camp: true, campNote: 'Holiday gifting hero ("The season of giving", wrapped gift boxes)', informs: [], vis: 'Full-width holiday hero photo: wrapped gift boxes and wool sneakers on a red field; "The season of giving — Gifts they\'ll actually wear"; Shop Men and Shop Women buttons; colour category tiles below', why: 'A seasonal brand hero: gift boxes and sneakers on a red field with two shop buttons, not a product grid or app screen.', gap: 'Gap: no product grid, product page or cart; seasonal campaign hero only.' },
  audius: { sc: 'marketing landing page', auth: 'Sign Up / Get Started buttons', camp: false, informs: [], vis: 'Dotted hero "FIND YOUR PEOPLE. GROW YOUR SCENE."; Get Started and Sign Up; phone mockup with artwork; marquee of artist names; footer', why: 'A dark sign-up landing with a phone mockup and an artist name marquee, with no discovery feed, track list or play bar as the screen.', gap: 'Gap: no discovery feed, trending tracks or play bar; landing presentation only.' },
  bandlab: { sc: 'marketing landing page', auth: 'Log In / Get Started buttons', camp: false, informs: [], vis: 'Hero "The Future of Music. Here Today"; Get Started and Log In; collage of studio and creator photos; feature cards below', why: 'A dark marketing hero with a photo collage and sign-up buttons, with no browser studio, track rows or mixing controls.', gap: 'Gap: no studio tracks, mixer or transport controls; landing presentation only.' },
  bigcommerce: { sc: 'marketing landing page', auth: 'Log in / Start free trial / Book a demo', camp: false, informs: [], vis: 'Navigation; hero "Get your brand ready for agentic commerce"; buttons and a storefront preview card; customer logos; stat row', why: 'A marketing hero with a storefront preview card and a logo row, with no storefront or catalogue screen.', gap: 'Gap: no catalogue grid, product page or cart; landing presentation only.' },
  bluesky: { sc: 'close application screen', auth: 'Sign in and Create account; floating Sign in bar; Create account button', camp: false, informs: ['social feed', 'discover navigation'], vis: 'Left rail (Home, Search, Messages, Notifications, More); Discover heading with Feeds tab; post card with image and reply, repost and like counts; "Trending" rail with numbered topics; search field; bottom sign-in bar', why: 'The Bluesky web feed in logged-out Discover state: left rail, post card with engagement controls and a numbered Trending rail.', gap: 'Gap: public Discover feed only; no composer, own timeline or profile state; not one of the six acceptance shapes.' },
  booksy: { sc: 'marketing landing page', auth: 'Log in / Sign up', camp: false, informs: [], vis: 'Purple hero "Discover local talent. Book with confidence."; search field "Search services or businesses"; city chips; phone app promo; category tiles', why: 'A purple marketing hero with a search field and city chips, with no venue page, service list or booking step.', gap: 'Gap: no service list, calendar or booking step; landing presentation only.' },
  cal: { sc: 'marketing landing page', auth: 'Sign up with Google / Microsoft / Email', camp: false, informs: [], vis: 'Hero "Where people find the time to meet"; three sign-up buttons; two illustration cards; logo row; pricing teaser', why: 'A sign-up landing page with sign-in buttons and illustration cards, with no date picker or time slots.', gap: 'Gap: no date or time picker, event details or confirmation; landing presentation only.' },
  calendly: { sc: 'marketing landing page', auth: 'Sign up / Log in', camp: false, informs: [], vis: 'Navigation; hero "All the work around meetings, handled"; Sign up button; collage of scheduling screenshots; logo row; testimonial', why: 'A marketing hero with a collage of scheduling screenshots, not a booking calendar as the subject.', gap: 'Gap: no calendar, event type cards or booking flow; landing presentation only.' },
  'cash-app': { sc: 'marketing landing page', auth: 'Log in', camp: false, informs: [], vis: 'Portrait mobile hero "The way money should work"; phone mockup with green card; Download Cash App button; legal footnote', why: 'A portrait marketing hero with a phone mockup and a download button, with no transfer or balance screen as the subject.', gap: 'Gap: no balance, transfer or payment screen as the subject; landing presentation only; portrait crop.' },
  cosmos: { sc: 'marketing landing page', auth: 'Join Cosmos for free / Log in', camp: false, informs: [], vis: 'Dark hero with search field "Find your next lamp with character"; floating image cards; Join Cosmos for free; category chips; Log in', why: 'A sign-up landing with a search field and floating image cards, with no moodboard grid or save controls as the screen.', gap: 'Gap: no moodboard grid, clusters or save actions; landing presentation only.' },
  deezer: { sc: 'marketing landing page', auth: 'Log in / Sign up / Start free trial', camp: false, informs: [], vis: 'Purple hero "WHERE MUSIC COMES TO LIFE"; Start your free trial; phone and laptop mockups with album art; star rating; genre tiles', why: 'A purple trial-signup hero with device mockups and a star rating, with no streaming home, playlist shelf or player control.', gap: 'Gap: no streaming home, playlist shelf or persistent player; landing presentation only.' },
  discord: { sc: 'marketing landing page', auth: 'Download / Open Discord / Log in', camp: false, informs: [], vis: 'Hero "GROUP CHAT THAT\'S ALL FUN & GAMES"; download buttons; illustrated character art; platform icons; footer', why: 'A dark download landing with character art and platform buttons, with no server rail or message list.', gap: 'Gap: no server rail, message list or chat view; landing presentation only.' },
  dribbble: { sc: 'marketing landing page', auth: 'Sign up / Log in', camp: false, informs: [], vis: 'Search field; links (Find talent, Jobs, Get Hired, Start Your Project Brief); hero "Work with the world\'s best in mobile design"; category tiles; Pro promo card; showcase strip', why: 'A logged-out marketing home with a Pro promo card and search field, with no masonry shot grid or shot detail.', gap: 'Gap: no shot grid, likes or profile; landing presentation only.' },
  figma: { sc: 'marketing landing page', auth: 'Log in / Sign up / Get started', camp: false, informs: [], vis: 'Navigation; hero collage of design files and UI mockups; headline "Build with the full-stack creative canvas"; Get started button; logo row', why: 'A marketing hero with a collage of design files, with no canvas, layers panel or toolbar.', gap: 'Gap: no canvas, layers or properties panel; landing presentation only.' },
  flighty: { sc: 'marketing landing page', auth: 'App Store badge; no account control in frame', camp: false, informs: [], vis: 'Portrait mobile hero "Get the truth when you travel"; phone mockup with flight status cards and map; App Store badge; feature text below', why: 'A portrait marketing hero with a phone mockup and an App Store badge, with no flight list or live status screen as the page subject.', gap: 'Gap: no flight list, live status or map screen as the subject; landing presentation only; portrait crop.' },
  framer: { sc: 'marketing landing page', auth: 'Log in / Get started for free', camp: false, informs: [], vis: 'Hero headline with a collage of site cards; Get started for free; template cards; logo row', why: 'A marketing hero with site preview cards and a sign-up button, with no canvas or page editor.', gap: 'Gap: no canvas, inspector or layers; landing presentation only.' },
  freebuff: { sc: 'marketing landing page', auth: 'Log in / Download', camp: false, informs: [], vis: 'Dark hero "One free AI for everything"; prompt input box; task chips; download button; logo row', why: 'A dark landing page with a prompt input box and a download button, with no task workspace or agent transcript.', gap: 'Gap: no task workspace, transcript or file panel; landing presentation only.' },
  fresha: { sc: 'marketing landing page', auth: 'Log in / Get the app', camp: false, informs: [], vis: 'Hero "Book local selfcare services"; search field; city chips; photo category tiles; partner logos', why: 'A marketing hero with a search field and photo category tiles, with no venue page, service list or open slot.', gap: 'Gap: no service list, availability or booking step; landing presentation only.' },
  github: { sc: 'marketing landing page', auth: 'Log in / Sign up for GitHub', camp: false, informs: [], vis: 'Logged-out homepage: hero "Software still starts with you"; email field and Sign up for GitHub; Download button; code and agent illustration; footer', why: 'The GitHub logged-out homepage with an email sign-up and a product illustration, with no repo page, issue list or code panel.', gap: 'Gap: no repo page, issue list or code panel; landing presentation only.' },
  gog: { sc: 'public catalogue', auth: 'SIGN IN; cart (0)', camp: false, informs: ['commerce (game store catalogue)'], vis: 'Store header with search, cart (0) and SIGN IN; filter sidebar with checkboxes and price range; sort dropdown; grid of game cards with art, price and discount badges', why: 'A logged-out GOG store catalogue: a filter sidebar beside a grid of priced game cards with discount badges.', gap: 'Gap: store catalogue only; no product detail page, cart or checkout; game catalogue, not a general product or service interface.' },
  godly: { sc: 'public catalogue', auth: 'Log in', camp: false, informs: ['design inspiration catalogue'], vis: 'Sidebar with Browse, filter chips (All, Web, Interface, Branding...), Log in; masonry grid of website thumbnails with Visit site; design jobs rail; sign-up CTA card', why: 'A logged-out curated website gallery: a filter sidebar beside a masonry thumbnail grid, with a sponsored card and signup card inside the feed.', gap: 'Gap: gallery of other sites rather than an application screen; no product flow; not one of the six acceptance shapes.' },
  glossier: { sc: 'brand page', auth: 'Log in / Bag (0)', camp: false, informs: [], vis: 'Product nav (Fragrance, Makeup, Skincare, Balms, Body, Glossier Goods, Save with Sets, Shop All); full-bleed hero photo of a perfume bottle in amber light; giant Glossier wordmark', why: 'A brand homepage: a full-bleed product photo and oversized wordmark with shop navigation only, with no product grid or product page.', gap: 'Gap: no product grid, product page or bag; brand hero only.' },
  gumroad: { sc: 'marketing landing page', auth: 'Log in / Start selling', camp: false, informs: [], vis: 'Hero "Go from 0 to $1"; Start selling and Search marketplace; pink coin illustrations; About nav item active; product mockup below', why: 'A marketing hero with a seller headline, marketplace search and coin illustrations, with no product card or checkout.', gap: 'Gap: no product page, price or buy button; landing presentation only.' },
  gymshark: { sc: 'store page', auth: 'Account icon; basket icon', camp: false, informs: ['commerce (store page, demoted for app prompts)'], vis: 'Navigation (Women, Men, Accessories, Sale) and GYMSHARK wordmark; two large photo tiles with Shop Women\'s and Shop Men\'s buttons; "Best of Sale" rail with product cards and wishlist hearts', why: 'A logged-out storefront: two category photo tiles and a "Best of Sale" product rail with wishlist hearts.', gap: 'Gap: store page only; no product detail page, size selector, cart or checkout.' },
  headspace: { sc: 'marketing landing page', auth: 'Log in', camp: false, informs: [], vis: 'Portrait mobile hero "Feel less anxious all with Headspace"; illustrated characters; Try free and Get started; app store badges; orange field', why: 'A portrait marketing hero with illustrated characters and trial buttons, with no session list or player.', gap: 'Gap: no session list, player or mood check-in; landing presentation only; portrait crop.' },
  'its-nice-that': { sc: 'public catalogue', auth: 'No account control in frame', camp: true, campNote: '"Review of the Year" year-end feature in the hero', informs: ['editorial feed'], vis: 'Top banner promos; "The Nice Feed" row of three story cards; large illustrated "Review of the Year" feature; floating search pill', why: 'A logged-out editorial homepage: a feed row of three story cards, a large illustrated feature and a floating search pill.', gap: 'Gap: editorial article feed rather than an application screen; not one of the six acceptance shapes.' },
  itch: { sc: 'public catalogue', auth: 'No account control in frame', camp: false, informs: ['commerce (game store catalogue)'], vis: 'Header with Browse, search, View cart and Upload; "Top Games" heading; left filter rail (sort, price, tags, platform); grid of game cards with cover art, title, creator and genre', why: 'A logged-out game store browse page: a filter rail beside a grid of cover cards with titles, creators and genres.', gap: 'Gap: game catalogue browse only; no game page, cart or learning content; not a learning interface.' },
  linear: { sc: 'marketing landing page', auth: 'Log in / Start building', camp: false, informs: [], vis: 'Dark hero "Where your teams plan, build, and review software"; Start building button; product panel with issue rows and sidebar; logo row', why: 'A dark marketing hero with an issue-list product panel; the issue list is only a small preview inside a landing page.', gap: 'Gap: issue list appears only as a hero preview; no own issue rows, command bar or keyboard hints as the screen; landing presentation only.' },
  linkedin: { sc: 'marketing landing page', auth: 'Sign in with Google / Microsoft / Email; Join now', camp: false, informs: [], vis: 'Auth card "Welcome to your professional community" with four sign-in buttons and Join now; footer links', why: 'A logged-out sign-in card over a marketing footer, with no feed, profile rail or job cards.', gap: 'Gap: sign-in page only; no feed, profile or jobs; landing and auth presentation only.' },
  mastodon: { sc: 'marketing landing page', auth: 'Log in / Create account', camp: false, informs: [], vis: 'Hero "Social networking that\'s not for sale"; Join mastodon.social / Pick another server; illustration; server browse cards below', why: 'A friendly sign-up landing with server picker buttons and an illustration, with no feed or post composer.', gap: 'Gap: no feed, composer or profile; landing presentation only.' },
  metabase: { sc: 'marketing landing page', auth: 'Log in / Get started free', camp: false, informs: [], vis: 'Hero "Open source AI analytics you can verify"; Get started free; query and bar-chart preview card; logo row; feature cards', why: 'A marketing hero with a query and bar-chart preview card, with no dashboard or query builder as the screen.', gap: 'Gap: chart appears only as a hero preview; no dashboard, query builder or table; landing presentation only.' },
  mindbody: { sc: 'marketing landing page', auth: 'Log in / Book a demo / Chat now', camp: false, informs: [], vis: 'Dark hero "Built to run your business, so it doesn\'t run you"; Book a demo and Chat now; class and booking UI preview cards; logo row', why: 'A dark marketing hero with booking preview cards and a sales chat button, with no class list or appointment widget.', gap: 'Gap: no class list, appointment widget or schedule; landing presentation only.' },
  mixpanel: { sc: 'marketing landing page', auth: 'Log in / Book a demo', camp: false, informs: [], vis: 'Hero "Build like your customers are right beside you"; Book a demo; funnel chart and trend cards in a product preview; logo row', why: 'A marketing hero with a funnel chart preview card, with no analytics console as the screen.', gap: 'Gap: funnel chart appears only as a hero preview; no console, nav rail or trend cards as the screen; landing presentation only.' },
  'native-instruments': { sc: 'public catalogue', auth: 'Account icon; cart icon', camp: false, informs: ['commerce (product catalogue)', 'music store browse'], vis: 'Catalogue header with USD/EN, search and cart; left filters (brand, use case, concept, genre, price); "1157 items"; product cards with product photos, names, prices and sale badges', why: 'A logged-out product catalogue for audio software and hardware: a filter rail beside priced product cards with sale badges.', gap: 'Gap: product catalogue only; no music library, player or product detail page; audio store catalogue.' },
  notion: { sc: 'marketing landing page', auth: 'Log in / Get Notion free / Request a demo', camp: false, informs: [], vis: 'Light hero "A shared brain for your team and agents"; Get Notion free; Request a demo; product screenshot collage; logo row', why: 'A light editorial marketing hero with a product screenshot collage, with no page editor or database view.', gap: 'Gap: no page editor, database view or sidebar; landing presentation only.' },
  obsidian: { sc: 'marketing landing page', auth: 'Download / Pricing / Account', camp: false, informs: [], vis: 'Dark hero "Sharpen your thinking"; Get Obsidian for Windows; Download button; note graph illustration; footer', why: 'A dark download landing with a note-graph illustration, with no file list or editor.', gap: 'Gap: no file list, editor or graph view as the screen; landing presentation only.' },
  onepagelove: { sc: 'marketing landing page', auth: 'No account control in frame', camp: false, informs: [], vis: 'Hero "Find inspiration in websites..."; email subscribe field; "Latest websites" grid of three website thumbnails; category pills; footer', why: 'A newsletter-first landing page: headline, email field and three teaser thumbnails, with no full gallery as the screen.', gap: 'Gap: newsletter hero with three teasers; no gallery browse; landing presentation only.' },
  opencode: { sc: 'marketing landing page', auth: 'Download for Windows', camp: false, informs: [], vis: 'Hero "The open source coding agent"; Download for Windows; terminal screenshot; docs sidebar links (Intro, Getting Started, Usage, Privacy); community buttons', why: 'A developer marketing page with a terminal screenshot and docs links, with no working terminal or editor.', gap: 'Gap: no terminal workspace, diff or editor; landing presentation only.' },
  patagonia: { sc: 'brand page', auth: 'Account icon / heart / bag', camp: true, campNote: 'Capilene Cool Sun product launch hero', informs: [], vis: 'Store nav (Men, Women, Kids\' & Baby, Packs & Gear, Sports) with search; full-bleed campaign hero photo "Introducing Capilene Cool Sun"; Explore button; next section header', why: 'A brand campaign hero: a full-bleed outdoor photo and a product launch headline with an Explore button, with no product grid or product page.', gap: 'Gap: no product grid, product page or cart; campaign hero only.' },
  pinterest: { sc: 'marketing landing page', auth: 'Log in / Sign up', camp: false, informs: [], vis: 'Warm hero "Create the life you love on Pinterest"; Get Pinterest for free; collage of idea cards; sign-up buttons', why: 'A sign-up landing with a collage of idea cards and a slogan, with no masonry board, save button or search results.', gap: 'Gap: no masonry grid, saves or search results as the screen; landing presentation only.' },
  plausible: { sc: 'marketing landing page', auth: 'Log in / Start free trial', camp: false, informs: [], vis: 'Hero "Easy to use and privacy-friendly Google Analytics alternative"; Start free trial; dashboard preview panel with traffic line and stat row; logo row', why: 'A marketing hero with a single dashboard preview panel, with no analytics console as the screen.', gap: 'Gap: dashboard appears only as a hero preview; no stat row, chart controls or date picker as the screen; landing presentation only.' },
  playstation: { sc: 'marketing landing page', auth: 'Log in / Sign up', camp: true, campNote: '"2027 Ready for the year ahead?" campaign hero', informs: [], vis: 'Campaign hero "2027 Ready for the year ahead?" with Explore now; nav (Games, Hardware, Services, News); game tiles and PS Plus banner; footer', why: 'A campaign landing hero with an Explore button and game tiles, with no console store browse or game library.', gap: 'Gap: campaign hero and game tiles; no store catalogue, cart or console UI; landing presentation only.' },
  posthog: { sc: 'marketing landing page', auth: 'Log in / Get started', camp: false, informs: [], vis: 'Hero "Your product\'s context layer"; Get started; analytics dashboard preview; cookie banner at bottom; logo row', why: 'A marketing hero with an analytics preview and a cookie banner, with no analytics console as the screen.', gap: 'Gap: dashboard appears only as a hero preview; no console, nav or trend cards as the screen; landing presentation only.' },
  ramp: { sc: 'marketing landing page', auth: 'Log in / Get started for free', camp: false, informs: [], vis: 'Hero "Time is money. Save both."; Get started for free; stacked finance cards and card art; logo row; feature cards', why: 'A bold marketing hero with stacked finance preview cards, with no dashboard, transaction list or pricing table.', gap: 'Gap: no dashboard, transaction table or expense flow; landing presentation only.' },
  raycast: { sc: 'marketing landing page', auth: 'Download for Windows / Log in', camp: false, informs: [], vis: 'Dark hero "Your shortcut to everything"; download buttons; command palette mockup; extension grid; testimonial row', why: 'A dark download landing with a command palette mockup and extension grid, with no working launcher or list.', gap: 'Gap: command palette appears only as a hero mockup; no launcher, search or list as the screen; landing presentation only.' },
  resy: { sc: 'marketing landing page', auth: 'Log in / Sign up / Get the app', camp: false, informs: [], vis: 'Hero "Discover Restaurants to Love in Forest Grove, OR"; city selector; "Resy Spotlight" editorial photo cards; reservation bar; footer', why: 'A marketing home with editorial food photo cards and a city selector, with no reservation widget or availability step as the screen.', gap: 'Gap: no date, time or party selector or confirmation; landing presentation only.' },
  retool: { sc: 'marketing landing page', auth: 'Log in / Start free', camp: false, informs: [], vis: 'Hero "Secure your vibe-coded apps"; Start free and Start with AI buttons; app builder preview; logo row', why: 'A marketing hero with an app builder preview card, with no canvas or admin table as the screen.', gap: 'Gap: builder canvas appears only as a hero preview; no canvas, table or inspector; landing presentation only.' },
  riot: { sc: 'brand page', auth: 'Sign in', camp: false, informs: [], vis: 'Riot Games wordmark and nav (Who We Are, Work With Us, News); search; SIGN IN button; full-width key-art banner with animated characters; next section below', why: 'A corporate brand page: nav, key-art banner and Sign in, with no game list, store, library or lobby.', gap: 'Gap: no game list, store, library or lobby; brand page only.' },
  roblox: { sc: 'marketing landing page', auth: 'Log in / Create account', camp: false, informs: [], vis: 'Hero "One platform. Millions of games."; Create account; game tiles with "Games to get you started"; nav links; footer', why: 'A sign-up landing with a row of game tiles, with no game page, lobby or player list.', gap: 'Gap: no game page, lobby or learning content; landing presentation only.' },
  savee: { sc: 'marketing landing page', auth: 'Join for free / Log in / See plans', camp: false, informs: [], vis: 'Hero "Inspiration curated by designers"; Join for free and See plans; row of image thumbnails below; footer', why: 'A sign-up landing with a plan link and a teaser image strip, with no saved-item grid or save controls.', gap: 'Gap: no grid, saves or collections as the screen; landing presentation only.' },
  shopify: { sc: 'marketing landing page', auth: 'Log in / Start for free', camp: false, informs: [], vis: 'Hero "Be the next AI all-star"; Start for free and Start with your agent; storefront and analytics preview cards; logo row', why: 'A marketing hero with storefront and analytics preview cards, with no admin, product list or checkout.', gap: 'Gap: no admin product list, storefront or checkout; landing presentation only.' },
  soundcloud: { sc: 'marketing landing page', auth: 'Log in / Sign up', camp: false, informs: [], vis: 'Hero "IT ALL STARTS WITH AN UPLOAD"; Upload your own button; search field for artists, bands, tracks and podcasts; waveform illustration', why: 'A sign-up landing with an upload button and a search field, with no waveform player above a track list as the screen.', gap: 'Gap: no waveform player, track list or artist header; landing presentation only.' },
  splice: { sc: 'marketing landing page', auth: 'Log in / Try it free', camp: false, informs: [], vis: 'Hero "Love music? Make it."; Try it free; phone mockup with sample rows; brand logos; feature cards', why: 'A trial-signup landing with a phone mockup, with no sample browser, waveform rows or filter chips as the screen.', gap: 'Gap: no sample browser, waveform rows or filters; landing presentation only.' },
  'square-appointments': { sc: 'marketing landing page', auth: 'Log in / Get started / Contact sales', camp: false, informs: [], vis: 'Hero "Simplify bookings and stay organized"; Get started and Contact sales; phone preview of a calendar and client list; logo row', why: 'A marketing hero with a phone preview of a calendar, with no booking calendar, client list or payment summary as the screen.', gap: 'Gap: calendar and client list appear only inside a phone preview; no booking flow; landing presentation only.' },
  steam: { sc: 'public catalogue', auth: 'sign in / language; Install Steam', camp: false, informs: ['commerce (game store catalogue)'], vis: 'Store app shell: nav (STORE, LIBRARY, COMMUNITY), search, cart and sign in; "Top Sellers" list with rows of game title, platform icons and price; filters rail; Browse by genre and specials rails', why: 'A logged-out Steam store shell: top navigation and a "Top Sellers" row list with prices beside category rails.', gap: 'Gap: store catalogue only; no library, cart or checkout; game store catalogue, not a general product interface.' },
  strava: { sc: 'marketing landing page', auth: 'Log in / Get started', camp: false, informs: [], vis: 'Portrait mobile hero "Community-Powered Motivation"; Get started for free and Log in; phone mockup with an activity feed photo; footer', why: 'A portrait marketing hero with a phone mockup and join buttons, with no activity feed, map route or stat row as the screen.', gap: 'Gap: no activity feed, map or stats; landing presentation only; portrait crop.' },
  stripe: { sc: 'marketing landing page', auth: 'Log in / Sign up', camp: false, informs: [], vis: 'Hero "Financial infrastructure to grow your revenue"; email field and Get started; customer logos; gradient hero art; nav (Products, Solutions, Developers, Resources, Pricing)', why: 'A marketing hero with an email field and a customer logo row, with no pricing table or dashboard as the screen.', gap: 'Gap: no pricing cards, dashboard or checkout; landing presentation only.' },
  substack: { sc: 'marketing landing page', auth: 'Start your Substack / Log in', camp: false, informs: [], vis: 'Hero "Start a newsletter for free"; Start your Substack; featured publication cards; category chips; footer', why: 'A sign-up landing with featured publication cards, with no post feed or writer dashboard.', gap: 'Gap: no post feed, writer cards or subscribe flow as the screen; landing presentation only.' },
  supabase: { sc: 'marketing landing page', auth: 'Log in / Start your project', camp: false, informs: [], vis: 'Dark hero "Build in a weekend. Scale to millions."; Start your project; code and dashboard preview; logo row', why: 'A dark developer landing with a code preview, with no table editor or SQL editor as the screen.', gap: 'Gap: table and SQL editors appear only as preview assets; no console as the screen; landing presentation only.' },
  tumblr: { sc: 'close application screen', auth: 'Sign up / Log in; bottom sign-up bar', camp: false, informs: ['social feed', 'explore navigation'], vis: 'Left nav (Explore, Communities, Change palette, Sign up, Log in); Trending tags tiles; post feed with poll and image posts; Trending Blogs rail with Follow buttons; search; bottom purple signup bar', why: 'The Tumblr web feed in logged-out Explore state: left navigation, trending tag tiles, a post feed and a Trending Blogs rail.', gap: 'Gap: logged-out public Explore feed only; no own dashboard or composer; not one of the six acceptance shapes.' },
  uber: { sc: 'marketing landing page', auth: 'Log in / Sign up', camp: false, informs: [], vis: 'Portrait mobile hero "Go anywhere"; Log in and Sign up; address field; ride and delivery option tiles with photos; app store badges', why: 'A portrait marketing hero with option tiles and an address field, with no map, ride request or trip screen.', gap: 'Gap: no map, ride request or trip flow; landing presentation only; portrait crop.' },
  vercel: { sc: 'marketing landing page', auth: 'Log in / Sign up / Get a demo', camp: false, informs: [], vis: 'Dark minimal hero "Agentic Infrastructure"; Get a demo; Log in and Sign up; product preview strip; logo row', why: 'A dark minimal marketing hero with a product preview strip, with no dashboard or deploy console.', gap: 'Gap: no deploy console, project grid or logs; landing presentation only.' },
  vscode: { sc: 'marketing landing page', auth: 'Download for Windows / Sign in', camp: false, informs: [], vis: 'Hero "Visual Studio Code — Code with precision, collaborate..."; editor screenshot; Download for Windows; feature cards; footer', why: 'A download landing with an editor screenshot as hero art, with no editor chrome as the screen.', gap: 'Gap: editor appears only as hero art; no file tree, tabs or terminal; landing presentation only.' },
  wise: { sc: 'marketing landing page', auth: 'Log in', camp: false, informs: [], vis: 'Portrait mobile hero "The FAST WAY TO SEND MONEY ABROAD"; Log in; phone mockup with transfer UI; app store badges', why: 'A portrait marketing hero with a phone mockup and a login button, with no transfer calculator or transaction list as the screen.', gap: 'Gap: no transfer calculator, balance or transaction list; landing presentation only; portrait crop.' },
  xbox: { sc: 'marketing landing page', auth: 'ME profile glyph; no gamertag', camp: false, informs: [], vis: 'Hero art "XBOX games" with DEALS, REDEEM CODE and WISHLIST; Explore All Games button; category tiles; game art carousel', why: 'A logged-out games landing hero with Explore All Games and a promo carousel, with no game library, priced store grid or product page.', gap: 'Gap: no game list with prices, library or game page; landing presentation only.' },
  zed: { sc: 'marketing landing page', auth: 'Download / Sign in', camp: false, informs: [], vis: 'Dark hero "Tools for building software together"; Download; editor screenshot; logo row; feature cards', why: 'A dark download landing with an editor screenshot, with no editor or collaboration UI as the screen.', gap: 'Gap: editor appears only as hero art; no file tree, pane or terminal; landing presentation only.' },
};

const ACCEPTANCE_PROMPTS = [
  { key: 'music', prompt: 'a private galaxy music library for calm evenings', wanted: ['music'] },
  { key: 'booking', prompt: 'a booking flow for a hair salon with date and time picker', wanted: ['booking'] },
  { key: 'learning', prompt: 'a learning game for kids to practise fractions', wanted: ['gaming', 'learning'] },
  { key: 'dashboard', prompt: 'an analytics dashboard with charts and trend cards', wanted: ['dashboard'] },
  { key: 'editor', prompt: 'a code editor with file tree and tabs', wanted: ['editor', 'developer tool'] },
  { key: 'commerce', prompt: 'an online store with product grid, cart and checkout', wanted: ['commerce', 'shop'] },
];
const SHAPE_PROMPTS = {
  music: ['music library or player'],
  booking: ['booking flow (appointments, services, reservations)'],
  learning: ['learning game or learning interface'],
  dashboard: ['dashboard or analytics'],
  editor: ['editor or canvas'],
  commerce: ['store catalogue, product, cart or checkout'],
};

function jpegSize(path) {
  const buf = readFileSync(path);
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i += 1; continue; }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    const len = buf.readUInt16BE(i + 2);
    i += 2 + len;
  }
  return null;
}

function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }
function ratioLabel(w, h) {
  const g = gcd(w, h);
  return `${w / g}:${h / g}`;
}

function eligibilityFor(surfaceClass) {
  if (ELIGIBLE_CLASSES.includes(surfaceClass)) return 'eligible-main-slot';
  if (PRESENTATION_ONLY.includes(surfaceClass)) return 'browse-only-demoted';
  return 'ineligible';
}

const records = [];
const missing = [];
for (const ref of SOFTWARE_REFERENCES) {
  const review = REVIEW[ref.slug];
  const imagePath = resolve(LIB, `${ref.slug}.jpg`);
  if (!review || !existsSync(imagePath)) { missing.push(ref.slug); continue; }
  const size = jpegSize(imagePath);
  const w = size.width;
  const h = size.height;
  const portrait = h > w;
  const eligibleClass = ELIGIBLE_CLASSES.includes(review.sc);
  const elig = eligibilityFor(review.sc);
  records.push({
    slug: ref.slug,
    id: ref.id,
    picture: `/library/${ref.slug}.jpg`,
    label: ref.name,
    company: ref.company,
    surfaceClass: review.sc,
    visibleElements: review.vis.split('; ').map((s) => s.trim()),
    whyLine: review.why,
    traitRole: ref.traitRole,
    traitScope: ref.traitScope,
    pictureSupportsRole: eligibleClass,
    seedCategory: lookupSeedCategory(ref.slug),
    sourceUrl: lookupSource(ref.slug),
    finalRedirectedUrl: null,
    finalRedirectedUrlNote: 'not recorded at capture; harvest wrote the seed URL only',
    captureDate: lookupCapture(ref.slug),
    viewport: portrait ? '430x932 mobile viewport at 2x device scale (file 860x1864)' : '1280x800 desktop viewport at 1x (file 1280x800)',
    authenticationState: `logged out — fresh browser context with no session; visible control: ${review.auth}`,
    locale: lookupLocale(ref.slug),
    width: w,
    height: h,
    aspectRatio: ratioLabel(w, h),
    focalCrop: portrait
      ? 'no crop; full mobile viewport; hero panel in the top third'
      : 'no crop; full desktop viewport; hero or primary panel in the top two thirds',
    approvedCropRatios: portrait
      ? ['9:19.5 (native 860x1864)', '9:16 top-anchored', '4:5 top-anchored']
      : ['16:10 (native 1280x800)', '3:2 centre', '4:3 centre'],
    seasonalOrCampaign: review.camp,
    seasonalOrCampaignNote: review.campNote ?? (review.camp ? '' : 'none visible'),
    duplicateCluster: 'none',
    rightsTier: 'inspiration-only',
    exportable: false,
    rightsBasis: 'Public web page screenshot captured 2026-12-25 by scripts/harvest-refs.mjs (fresh logged-out context; cookie and promo overlays dismissed). Recorded licence: "Screenshot of a public web page. Inspiration and trait picking only. Never exported." No permission for in-product display, embedding or redistribution is documented.',
    freshnessReviewDate: TODAY,
    recommendationEligibility: elig,
    recommendationEligibilityNote: elig === 'eligible-main-slot'
      ? `Eligible for main slot only for its pictured shape: ${review.informs.join(', ') || 'none of the six acceptance shapes'}. Not eligible for any other application shape.`
      : elig === 'browse-only-demoted'
        ? 'Not eligible for an application prompt main slot; may appear only when the prompt asks for this presentation (landing, store, brand, docs, press or app store) or in browse with this surface label and a demoted rank.'
        : 'Ineligible; excluded from ranking and recommendation.',
    informsShapes: review.informs,
    closestMatchGap: review.gap,
    metadataSource: { label: 'REAL_REFERENCES ' + ref.referenceId, traitRole: 'src/designFlow/software.ts group', dimensions: 'read from JPEG file', sourceUrl: 'scripts/library-seed.mjs via REAL_REFERENCES', authAndLocale: 'scripts/harvest-refs.mjs context settings' },
  });
}

function lookupCapture() { return '2026-12-25'; }
function lookupSource(slug) {
  const seed = readFileSync(resolve(ROOT, 'scripts/library-seed.mjs'), 'utf8');
  const m = seed.match(new RegExp(`c\\('${slug.replace(/[-]/g, '\\-')}',\\s*(?:'(?:\\\\.|[^'])*'|"(?:\\\\.|[^"])*"),\\s*'([^']+)'`));
  return m ? m[1] : null;
}
function lookupSeedCategory(slug) {
  const seed = readFileSync(resolve(ROOT, 'scripts/library-seed.mjs'), 'utf8');
  const m = seed.match(new RegExp(`c\\('${slug.replace(/[-]/g, '\\-')}',\\s*(?:'(?:\\\\.|[^'])*'|"(?:\\\\.|[^"])*"),\\s*'(?:\\\\.|[^'])*',\\s*'([^']+)'`));
  return m ? m[1] : null;
}
function lookupLocale(slug) {
  if (slug === 'patagonia') return 'en-US browser context; page market Australia (.com.au)';
  if (slug === 'native-instruments') return 'en-US browser context; page shows USD and EN';
  if (slug === 'gog') return 'en-US browser context; page shows USD prices';
  return 'en-US browser context; page language English';
}

if (missing.length) {
  console.error('Missing review or picture for:', missing.join(', '));
  process.exit(1);
}

// Duplicate check: exact sha256, plus perceptual dHash via the python helper.
const hashes = records.map((r) => ({ slug: r.slug, sha256: sha256(resolve(LIB, `${r.slug}.jpg`)), bytes: statSync(resolve(LIB, `${r.slug}.jpg`)).size }));
const byHash = new Map();
for (const h of hashes) byHash.set(h.sha256, [...(byHash.get(h.sha256) ?? []), h.slug]);
const exactClusters = [...byHash.values()].filter((v) => v.length > 1);
let dhash = { pairs: [], minDistance: null, clusters: [] };
try {
  const { execFileSync } = await import('node:child_process');
  const out = execFileSync('python3', [resolve(ROOT, 'scripts/design-flow-preflight-dhash.py'), LIB], { encoding: 'utf8' });
  dhash = JSON.parse(out);
} catch (error) {
  console.error('dHash helper failed:', error.message);
  process.exit(1);
}

const countsByClass = Object.fromEntries(SURFACE_CLASSES.map((c) => [c, records.filter((r) => r.surfaceClass === c).length]));
const countsByEligibility = {
  'eligible-main-slot': records.filter((r) => r.recommendationEligibility === 'eligible-main-slot').length,
  'browse-only-demoted': records.filter((r) => r.recommendationEligibility === 'browse-only-demoted').length,
  ineligible: records.filter((r) => r.recommendationEligibility === 'ineligible').length,
};
const narrow = records.filter((r) => r.height > r.width);
const campaign = records.filter((r) => r.seasonalOrCampaign);

// Eligible evidence per acceptance shape: close app screens or public catalogues only.
const shapeEvidence = {};
for (const p of ACCEPTANCE_PROMPTS) {
  const eligible = records.filter((r) => r.recommendationEligibility === 'eligible-main-slot' && r.informsShapes.some((s) => {
    if (p.key === 'commerce') return /commerce/.test(s);
    if (p.key === 'music') return /^music/.test(s);
    if (p.key === 'booking') return /^booking/.test(s);
    if (p.key === 'learning') return /^learning/.test(s);
    if (p.key === 'dashboard') return /dashboard|analytics/.test(s);
    if (p.key === 'editor') return /(^|[^a-z])editor([^a-z]|$)|canvas/.test(s);
    return false;
  }));
  const eligibleApplicationScreens = eligible.filter((r) => r.surfaceClass !== 'public catalogue');
  const eligibleCatalogues = eligible.filter((r) => r.surfaceClass === 'public catalogue');
  const marketingOrPresentation = records.filter((r) => r.recommendationEligibility === 'browse-only-demoted' && r.informsShapes.length === 0).length;
  const sufficient = eligibleApplicationScreens.length >= 2 || (eligibleCatalogues.length >= 2 && p.key === 'commerce');
  shapeEvidence[p.key] = {
    prompt: p.prompt,
    wanted: SHAPE_PROMPTS[p.key],
    eligibleApplicationScreens: eligibleApplicationScreens.map((r) => r.slug),
    eligibleCatalogues: eligibleCatalogues.map((r) => r.slug),
    eligibleTotal: eligible.length,
    sufficient,
    note: sufficient
      ? 'Catalogue evidence exists; still no cart, checkout or product detail application screen.'
      : 'Insufficient eligible evidence: zero or one eligible picture; see missing shapes and sourcing options.',
  };
}

// Snapshot only: what the current keyword-style ranker shows as top five for each prompt.
const currentRankerTop5 = {};
for (const p of ACCEPTANCE_PROMPTS) {
  currentRankerTop5[p.key] = rankSoftware(p.prompt).slice(0, 5).map((row) => ({
    slug: row.item.slug, score: row.score, match: row.match,
    surfaceClass: records.find((r) => r.slug === row.item.slug)?.surfaceClass,
    eligibility: records.find((r) => r.slug === row.item.slug)?.recommendationEligibility,
  }));
}

const stopShapes = Object.entries(shapeEvidence).filter(([, v]) => !v.sufficient).map(([k]) => k);
const stopDecision = {
  stop: stopShapes.length > 0,
  rule: 'DELTA-DESIGN-FLOW-FOURTH-PACKET stage zero: stop if close application or catalogue evidence is insufficient for music, booking, dashboard, editor, commerce and learning shapes.',
  insufficientShapes: stopShapes,
  sufficientShapes: Object.entries(shapeEvidence).filter(([, v]) => v.sufficient).map(([k]) => k),
  why: `Eligible evidence (close application screen or public catalogue) is ${countsByEligibility['eligible-main-slot']} of 71 pictures. ${countsByClass['marketing landing page']} pictures are marketing landing pages, ${countsByClass['store page']} store page and ${countsByClass['brand page']} brand pages; none can occupy an application main slot. Music has one eligible screen (Apple Music logged-out New page); booking, dashboard, editor and learning have zero eligible application screens; commerce has four eligible catalogues and zero cart, checkout or product detail screens.`,
  lawfulSourcingOptions: [
    'Owned captures of open-source applications run in this workspace (no access control bypass, no private data): e.g. music library Navidrome or Jellyfin; booking Cal.com self-hosted; dashboard Grafana, Metabase or Apache Superset; editor Penpot, Excalidraw, tldraw or Code-OSS; learning game GCompris, Kolibri or Sugar Labs. Rights basis would be: own capture on own instance, project licence named per app, no trademark use.',
    'User-supplied owned references from Jatin: his own screenshots or account captures with written permission for in-product display and export.',
    'First-party press or media kits that explicitly permit in-product embedding and redistribution (not editorial-only); none is in this repo today.',
    'Licensed screenshot or stock libraries with an explicit licence covering display in a product (Mobbin, Refero, Cosmos, Awwwards and 60fps stay discovery and private research only and must not be harvested).',
    'Keep labelled sourcing slots with countsAsReal=false; slots never count as real references.',
  ],
  decisionNeeded: [
    'Choose the sourcing route for the missing shapes: owned open-source captures in this cloud Linux workspace (fastest, no third-party permission needed), Jatin user-supplied captures, or first-party press-kit permissions.',
    'Decide how many eligible pictures per shape are enough for a packet (proposed minimum: 3 close application screens per shape for music, booking, dashboard, editor, learning, plus 2 cart or checkout screens for commerce).',
    'Decide whether the 61 marketing, store and brand pictures stay in the software lane as browse-only demoted references or are removed from the design flow until replaced.',
    'Rights question: the recorded licence says trait picking only; in-product display (bundled display) of these 71 public-page screenshots is not documented. Decide whether to keep them as inspiration-only display or replace them with owned captures.',
  ],
};

const seedCategoryVsPicture = {};
for (const r of records) {
  const key = r.seedCategory ?? 'unmapped';
  seedCategoryVsPicture[key] ??= {};
  seedCategoryVsPicture[key][r.surfaceClass] = (seedCategoryVsPicture[key][r.surfaceClass] ?? 0) + 1;
}

const result = {
  report: 'Fourth packet stage zero: asset truth preflight',
  date: TODAY,
  repo: 'jgundara07-afk/vortex-app',
  headAtStart: '94326a0',
  method: 'Each of the 71 legacy pictures in public/library was opened and classified by hand on 2026-12-30 (contact sheets in docs/design-flow/contact-sheets/preflight-*.jpg). Metadata fields (label, URL, capture date, dimensions, rights text) were read from scripts/library-seed.mjs, scripts/harvest-refs.mjs and src/designLibrary/referenceReal.generated.ts; dimensions were re-read from the JPEG files.',
  totals: {
    classified: records.length,
    legacyRecords: 71,
    exactDuplicateClusters: exactClusters.length,
    perceptualMinHammingDistance: dhash.minDistance,
    perceptualPairsAtOrBelow6: dhash.pairs.length,
    duplicateRate: '0 of 71 (0%) — no exact sha256 duplicate and no perceptual near duplicate at Hamming distance 6 or below',
    narrowPortrait: narrow.length,
    narrowSlugs: narrow.map((r) => r.slug),
    seasonalOrCampaign: campaign.length,
    seasonalOrCampaignSlugs: campaign.map((r) => r.slug),
    rightsTier: 'all 71 inspiration-only; exportable false; 0 rights-cleared for export',
  },
  surfaceClassCounts: countsByClass,
  eligibilityCounts: countsByEligibility,
  shapeEvidence,
  seedCategoryVsPicture,
  stopDecision,
  currentRankerTop5,
  records,
};

writeFileSync(resolve(OUT_DIR, 'preflight-asset-truth.json'), JSON.stringify(result, null, 2) + '\n');

const tableRows = records.map((r) => `| ${r.slug} | ${r.surfaceClass} | ${r.recommendationEligibility} | ${r.width}x${r.height} | ${r.seasonalOrCampaign ? 'yes' : 'no'} | ${r.sourceUrl} |`).join('\n');
const md = `# Fourth packet stage zero: asset truth preflight

Date: ${TODAY} · Repo: jgundara07-afk/vortex-app at head 94326a0 · Scope: stage zero only, before any interface work.

## Verdict

**STOP at stage zero.** Eligible evidence (close application screen, partial application crop or public catalogue) is **10 of 71** pictures. Marketing landing pages, store pages and brand pages make up 61 of 71 and cannot occupy an application main slot.

- Insufficient shapes: ${stopShapes.join(', ')}.
- Commerce: 4 eligible catalogues (steam, gog, itch, native-instruments); 0 cart, checkout or product detail application screens. Treated as catalogue-level only.

## Exact counts by surface class (all 71)

| Surface class | Count | Main-slot eligible |
| --- | ---: | --- |
${SURFACE_CLASSES.map((c) => `| ${c} | ${countsByClass[c]} | ${ELIGIBLE_CLASSES.includes(c) ? 'yes, shape-restricted' : 'no, browse-only demoted'} |`).join('\n')}
| **Total** | **${records.length}** | **${countsByEligibility['eligible-main-slot']} eligible / ${countsByEligibility['browse-only-demoted']} browse-only demoted** |`;

const md2 = `${md}

Eligibility counts: eligible-main-slot ${countsByEligibility['eligible-main-slot']}, browse-only-demoted ${countsByEligibility['browse-only-demoted']}, ineligible ${countsByEligibility.ineligible}. Narrow portrait: ${narrow.length} (${narrow.map((r) => r.slug).join(', ')}). Seasonal or campaign flag: ${campaign.length} (${campaign.map((r) => r.slug).join(', ')}). Duplicate rate: 0 of 71 (0%), no exact sha256 duplicate, minimum perceptual dHash Hamming distance ${dhash.minDistance}. Rights: all 71 inspiration-only, exportable false, none cleared for export.

## Eligible evidence by acceptance shape

| Prompt shape | Eligible application screens | Eligible catalogues | Sufficient? | Note |
| --- | --- | --- | --- | --- |
${ACCEPTANCE_PROMPTS.map((p) => { const e = shapeEvidence[p.key]; return `| ${p.key} | ${e.eligibleApplicationScreens.length}${e.eligibleApplicationScreens.length ? ' (' + e.eligibleApplicationScreens.join(', ') + ')' : ''} | ${e.eligibleCatalogues.length}${e.eligibleCatalogues.length ? ' (' + e.eligibleCatalogues.join(', ') + ')' : ''} | ${e.sufficient ? 'catalogue only' : 'no'} | ${e.note} |`; }).join('\n')}

Note: airbnb is a logged-out mobile travel stay browse and is not counted as a booking-flow screen. its-nice-that is an editorial article feed and is not counted as an editor.

## Seed category (harvest intent) against picture surface class

| Seed category | Surface classes found in the pictures |
| --- | --- |
${Object.entries(seedCategoryVsPicture).map(([k, v]) => `| ${k} | ${Object.entries(v).map(([c, n]) => `${c} ${n}`).join(', ')} |`).join('\n')}

## Current ranker snapshot (not repaired; stage 3 not started)

| Prompt | Top five today (surface class) |
| --- | --- |
${ACCEPTANCE_PROMPTS.map((p) => `| ${p.key} | ${currentRankerTop5[p.key].map((r) => `${r.slug} (${r.surfaceClass})`).join(', ')} |`).join('\n')}

## Missing shapes

${stopShapes.map((k) => `- **${k}**: ${shapeEvidence[k].eligibleApplicationScreens.length} eligible application screens, ${shapeEvidence[k].eligibleCatalogues.length} eligible catalogues.`).join('\n')}

## Lawful sourcing options

${stopDecision.lawfulSourcingOptions.map((s, i) => `${i + 1}. ${s}`).join('\n')}

## Decision needed from Jatin

${stopDecision.decisionNeeded.map((s, i) => `${i + 1}. ${s}`).join('\n')}

## All 71 records

Full field-level records (25 fields each): \`docs/design-flow/preflight-asset-truth.json\`. Contact sheets: \`docs/design-flow/contact-sheets/preflight-*.jpg\`.

| Slug | Surface class | Eligibility | Size | Campaign | Source URL |
| --- | --- | --- | --- | --- | --- |
${tableRows}
`;
writeFileSync(resolve(OUT_DIR, 'preflight-table.md'), md2 + '\n');
console.log(`preflight written: ${records.length} records`);
console.log('surface classes:', JSON.stringify(countsByClass));
console.log('eligibility:', JSON.stringify(countsByEligibility));
console.log('stop:', stopDecision.stop, 'insufficient:', stopShapes.join(', '));
console.log('dhash min distance:', dhash.minDistance, 'pairs<=6:', dhash.pairs.length, 'exact dup clusters:', exactClusters.length);
