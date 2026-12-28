// Domain pack registry. Gate 1 slice 2 turn 1 ships three pilot packs plus the honest generic fallback.
export { buildSubjects, PACK_ID as LEARNING_GAME_PACK_ID, PACK_VERSION as LEARNING_GAME_PACK_VERSION } from './learningGame.ts';
export { PACK_ID as MUSIC_LIBRARY_PACK_ID, PACK_VERSION as MUSIC_LIBRARY_PACK_VERSION, musicScreensAndScope } from './musicLibrary.ts';
export { PACK_ID as BOOKING_SERVICE_PACK_ID, PACK_VERSION as BOOKING_SERVICE_PACK_VERSION, bookingScreensAndScope } from './bookingService.ts';
export { PACK_ID as CAMPAIGN_OUTREACH_PACK_ID, PACK_VERSION as CAMPAIGN_OUTREACH_PACK_VERSION, campaignScreensAndScope } from './campaignOutreach.ts';
export { PACK_ID as GENERIC_WEB_APP_PACK_ID, PACK_VERSION as GENERIC_WEB_APP_PACK_VERSION, redirectPlan } from './genericWebApp.ts';
