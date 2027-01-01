// ===========================================================
// Boys Push Up Bonanza — app logic
// Vanilla JS, no build step. Face detection via MediaPipe Tasks Vision (CDN).
// ===========================================================

import {
  CARD_RANK_SPOKEN,
  CHAINOFPAIN_START_LINES,
  CHAINOFPAIN_CHEER_LINES,
  CHAINOFPAIN_RECORD_LINE,
  CHAINOFPAIN_GO_LINE,
  CHAINOFPAIN_PUSHUP_CHEER_LINES,
  CHAINOFPAIN_PLANK_LINES,
  CHAINOFPAIN_FINISH_LINE,
  CHAINOFPAIN_TRANSITION_LINES,
  CHASE_CHAOS_LINES,
  CHASE_FINISH_AHEAD_LINE,
  CHASE_FINISH_BEHIND_LINE,
  CHASE_GAP_LINES,
  CHASE_LEAD_MARGIN_LINE,
  CHASE_TOOK_LEAD_LINE,
  ENCOURAGE_LINES,
  FIXED_PHRASES,
  KETTLEBELL_FINISH_LINE,
  KETTLEBELL_FINISH_NO_WEIGHT_LINE,
  STRETCH_FINISH_LINE,
  FUN_MESSAGES,
  FUN_MESSAGES_PLANK,
  FUN_MESSAGES_DEADHANG,
  DEADHANG_RECORD_LINE,
  FUN_MESSAGES_GRIP,
  GRIP_ENCOURAGE_LINES,
  GRIP_RECORD_LINE,
  GRIP_START_LINE,
  GRIP_SWITCH_LINES,
  HOLLAND_27_LINE,
  HOLLAND_CIRCUIT_COMPLETE_LINE,
  HOLLAND_START_LINES,
  HOLLAND_TO_PULLUP_LINES,
  HOLLAND_TO_PUSHUP_LINES,
  HOLLAND_TO_SQUAT_LINES,
  HORSE_CLEAR_LINES,
  HORSE_ELIMINATED_LINES,
  HORSE_LETTER_LINES,
  HORSE_WIN_LINES,
  LADDER_CHEER_LINES,
  LADDER_RIVAL_APPROACHING_LINE,
  LADDER_RIVAL_MATCHED_LINE,
  LADDER_RIVAL_PASSED_LINE,
  LADDER_LATEST_APPROACHING_LINE,
  LADDER_LATEST_MATCHED_LINE,
  LADDER_LATEST_PASSED_LINE,
  LADDER_SELF_LATEST_PASSED_LINE,
  POKER_CALLOUTS,
  PYRAMID_APEX_LINE,
  PYRAMID_COMPLETE_LINE,
  PYRAMID_ROW_CHEER_LINES,
  PYRAMID_TURNAROUND_LINE,
  PULLUP_CHEER_LINES,
  PULLUP_RECORD_LINE,
  PULLUP_START_LINES,
  FUN_MESSAGES_PULLUP,
  DIP_CHEER_LINES,
  DIP_RECORD_LINE,
  DIP_START_LINES,
  FUN_MESSAGES_DIP,
  PULSE_RECORD_LINE,
  PULSE_START_LINES,
  PULSE_HOT_LINES,
  PULSE_COLD_LINES,
  COCK_START_LINES,
  COCK_TAUNT_LINES,
  COCK_LOSS_LINES,
  COCK_WIN_LINES,
  SHARPSHOOTER_HIT_LINES,
  SITUP_CHEER_LINES,
  SITUP_RECORD_LINE,
  SITUP_START_LINES,
  FUN_MESSAGES_SITUP,
  SQUAT_CHEER_LINES,
  SQUAT_RECORD_LINE,
  SQUAT_START_LINES,
  FUN_MESSAGES_SQUAT,
  TOW_PULL_LINES,
  TOW_WIN_LINES,
  VOICE_PRESETS,
  WHEEL_DOUBLE_PREFIX,
  WHEEL_BOSS_LINE,
  WHEEL_FREEBIE_LINE,
  WHEEL_BUST_LINE,
  WHEEL_TEMPO_LINE,
  numberToWords,
  zenCompletionLine,
} from "./voice-lines.js?v=152";
import { GRIP_DEFAULT_SEC_PER_SQUEEZE, gripHandTotals, gripLapDurations, gripLapHand, gripRateFor, gripSuggestedCount } from "./modes/grip.js?v=2";
import {
  deactivateVoice,
  getVoicePreset,
  initVoice,
  preloadCountingRange,
  preloadVoice,
  playGhostBoo,
  playZenGong,
  playPulseTick,
  playStretchChime,
  playCountdownBeep,
  playSharpshooterHit,
  setVoicePreset,
  speakCalm,
  speakClips,
  speakFallback,
  unlockVoice,
} from "./voice.js?v=159";
import { buildChasePlan, chaseProgress, crossedLeadMilestone } from "./chase.js";
import { buildLadderMarkers, buildLadderRivals, groupLadderMarkers, ladderMarkerMilestones, shouldCompactLadderRivals } from "./ladder-rivals.js?v=3";
import { WHEEL_SEGMENTS, displaySegments, resolveWheelSpin, numberRangeMidpoint } from "./wheel-mode.js?v=4";
import { createWorkerApi, isRetryableError } from "./api.js";
import { createJsonStorage, normalizeSharedData } from "./storage.js";
import { createMutationQueue } from "./sync.js";
import { createRepCounter } from "./rep-counter.js";
import {
  buildPlankProgression,
  buildPulseProgression,
  createHollandProgression,
  createRepProgression,
  finalizeHollandProgression,
  finalizeRepProgression,
  reconcileSavedRepProgression,
  recordProgression,
  progressionChartModel,
} from "./session-progression.js?v=2";
import { createCameraController, createDetectorPool, shareEngineCompile } from "./camera.js?v=4";
import { createFramingTracker, mapRect, IDENTITY_FRAMING } from "./camera-framing.js?v=1";
import { nextGhostCueAt, playGhostSurpassEffect, playSingleGhostEffect } from "./ghost-effect.js";
import { bestFor, computeStreakCore as calculateStreak, filterByMode, goalPaceStatus, periodStart, weightedMultiplier } from "./stats.js?v=4";
import { chaseSummaryResult, chaseSummaryText, correctedSummaryTotals, pushupPaceNote, weightedSummaryText } from "./screens/summary.js";
import { personalStatsModel } from "./screens/dashboard.js";
import { modeStatsModel, modifiersUsedStat, modesUsedStat, exerciseTypesUsedStat, totalTimeStat, countriesVisitedStat, citiesVisitedStat } from "./screens/mode-stats.js?v=153";
import { modeBreakdownModel } from "./screens/mode-breakdown.js?v=10";
import { comparisonModel } from "./screens/comparison.js?v=141";
import { challengeActivityId, challengeLeaderboardRows, challengeOverviewStats, challengePrProgress, challengeShareContext, challengeStatus, challengeStatusLabel, challengeWindow, challengeWindowProgress, daysLeft, daysUntilStart, formatChallengeDates, progressThermometerModel, recentChallengeSessions } from "./screens/challenges.js?v=212";
import { bingoCompletionForUser, bingoCycleById, bingoLeaderboard, bingoSquaresChecked, bingoWinners, cycleFromStart as bingoCycleFromStart, cycleIndexForDate, cycleStartDateForIndex, generateBingoBoard, isBingoCycleId } from "./screens/bingo.js?v=6";
import { isPokerCollectionCycleId, pokerCollectionCycleById, pokerCollectionCycleFromStart, pokerCollectionHandsCollected, pokerCollectionHasBonus, pokerCollectionLeaderboard, pokerCollectionRowsForUser, pokerCollectionWinners, pokerLifetimeCollection, POKER_BONUS_RANK, POKER_COLLECTION_RANKS, POKER_HAND_EXAMPLES, POKER_HAND_KEY_CARDS, POKER_SET_SIZE } from "./screens/poker-collection.js?v=4";
import { weightModifierText } from "./screens/settings.js";
import { EXPLORE_MODES, HOME_START_MODES, WORKOUT_TYPES, modePickerModel, mostUsedOrder, usageByMode, workoutTypeById, workoutTypeForMode } from "./screens/explore-modes.js?v=160";
import { figureIconSrc, modeIconHTML, modifierIconHTML, setIconFigures, trophyStatIconHTML, typeIconHTML } from "./screens/mode-icons.js?v=16";
import { TROPHY_SECTIONS, earnedTierKeys, trophyCards, trophyCaseModel } from "./screens/trophies.js?v=7";
import { FEED_REACTIONS, buildFeedItems, feedExercise, localDayKey, mergeReactions, reactionIndex, unreadReactions } from "./feed.js?v=5";
import { CRUNCH_MODIFIERS, DEADHANG_MODIFIERS, MODIFIERS, PLANK_MODIFIERS, PULLUP_MODIFIERS, DIP_MODIFIERS, SQUAT_MODIFIERS, RESOLVABLE_MODIFIER_IDS, findModifier, modifiersForType, resolveModifier } from "./screens/modifiers.js?v=103";
import { orderedUserNames, renameCachedIdentity, userSelectionModel, visibleUserSessions } from "./screens/users.js";
import { sessionBadges, sessionKeyMetrics, sessionModeId, sessionModeLabel, sessionRings } from "./screens/session-detail.js?v=19";
import { ladderRungRows, workoutHeroModel, workoutHudModel } from "./workout-modes.js?v=155";
import { CHANGELOG, changelogEntryKey, changelogGroups, unseenChangelogCount } from "./changelog.js?v=21";
import { applyTurn, chooseHorseTarget, createHorseGame, currentTurnPlayer, HORSE_TIME_LIMITS, horsePlayerRows, horseTargetLabel, isTimeUp } from "./horse.js";
import { horseChoiceCopy, horseInviteUrl, horseSummaryRows, horseSummaryStats, horseTargetWasLowered, horseTurnHeroCopy, horseWordChips, openHorseJoinModel } from "./screens/horse.js";
import { randomHorseWord } from "./horse-words.js";
import { challengeVisibleTo, groupMemberNames, groupsForUser, isGroupAdmin, pickerUserNames, resolveActiveGroupId, scopeUserNames } from "./groups.js";
import {
  applyBurst as applyTowBurst,
  autoBalanceTeams as towAutoBalanceTeams,
  cancelOpenGame as cancelOpenTowGameLocal,
  createTugOfWarGame,
  currentTurnPlayer as towCurrentTurnPlayer,
  currentTurnTeam as towCurrentTurnTeam,
  declinePlayer as declineTowPlayerLocal,
  joinOpenPlayer as joinOpenTowPlayerLocal,
  startOpenMatch as startOpenTowMatchLocal,
  swapPlayerSide as towSwapPlayerSide,
  teamOfPlayer as towTeamOfPlayer,
} from "./tug-of-war.js";
import {
  openTowJoinModel,
  towBurstResultCopy,
  towInviteUrl,
  towPlayerRows,
  towRemainingLabel,
  towRopeModel,
  towSummaryModel,
  towTurnStatusCopy,
} from "./screens/tug-of-war.js";
import { randomTeamNames as randomTowTeamNames } from "./tug-of-war-words.js";
import { bestPokerHand, bestPokerRank, pokerAchievementIds, pokerAchievementsFromSessions, POKER_HANDS } from "./poker.js?v=2";
import {
  formatTerritoryLocation,
  normalizeDeviceLocationProfile,
  normalizeTerritoryLocation,
  snapshotTerritoryLocation,
} from "./territory-location.js";
import {
  buildRoadtripTerritories,
  detectRoadtripConquests,
  roadtripConquestShareMessage,
  roadtripPeriodPhrase,
  roadtripDetailRows,
  roadtripStateId,
  stateSlugFromCityId,
  roadtripOverviewRows,
} from "./roadtrip.js";
import { buildRecapTier, checkAndQueueRecaps, CHALLENGE_ACTIVITY_TO_EXERCISE_KEY, completedPeriodRange, exportRecapImage, RECAP_TIER_META, roundRect } from "./recap.js?v=3";
import { buildGroupMonthRecap, exportGroupRecapImage, groupRecapSeenKey, HOUSTON_COORDS } from "./group-recap.js?v=1";
import { SHARE_TONE_KEY, SHARE_TONES, addTonedLines, currentShareTone, pickToned, tagTones } from "./share-tone.js";
import { SHARE_TONE_RATINGS } from "./share-tone-ratings.js";
import { APP_SHARE_EXTRA_LINES } from "./share-lines-app.js";
import { compactCount, cullLabels, fitTransform, heatLevel, ISO2_TO_NUMERIC, shouldShowWorld, stateSlug, unionBounds } from "./roadtrip-map.js?v=3";
import { deriveSquatThresholds, estimateSquatRange, replaySquatCalibration, squatCalibrationValid, squatSwing, SQUAT_MIN_SWING } from "./modes/squat.js";
import { createClapGestureDetector } from "./modes/clap-gesture.js";
import { KETTLEBELL_WORKOUTS, kettlebellExercise, kettlebellWorkoutById } from "./modes/kettlebell-workouts.js";
import {
  kettlebellBuildSession,
  kettlebellDecodeSets,
  kettlebellEstimateSeconds,
  kettlebellExerciseRollup,
  kettlebellExpandSets,
  kettlebellFormatClock,
  kettlebellNudges,
  kettlebellPaceFor,
  kettlebellSetDurationSec,
  kettlebellStepWeight,
  kettlebellSuggestedReps,
  kettlebellTargetLabel,
  kettlebellTotals,
  kettlebellUpdatePace,
} from "./modes/kettlebell.js";
import {
  STRETCHES,
  STRETCH_MAX_SEC,
  STRETCH_MIN_SEC,
  stretchBuildSession,
  stretchById,
  stretchDecodeItems,
  stretchFormatClock,
  stretchItemsCustomized,
  stretchRoutineById,
  stretchRoutineItems,
  stretchStepSec,
  stretchTimeLabel,
  stretchTimeline,
  stretchTotals,
} from "./modes/stretch-routines.js?v=2";
import { stretchDemoAspect, stretchFigureSvg } from "./modes/stretch-figures.js?v=2";
import { deriveSitupThresholds, estimateSitupRange, situpCalibrationValid, situpFrameRatio, situpSwing, SITUP_MIN_SWING } from "./modes/situp.js";
import {
  PULSE_BAND_WIDTHS,
  PULSE_RECOVERY_MS,
  pulseBandFromHistory,
  pulseBandWidthById,
  pulseBankRun,
  pulseCreateRunState,
  pulseRecoveryRemainingMs,
  pulseRollingRpm,
  pulseTick,
  pulseUnlockStatus,
} from "./modes/pulse.js";
import {
  COCK_GRACE_MS,
  cockCreateRunState,
  cockEndViaFab,
  cockMedianFromHistory,
  cockPaceRpm,
  cockRollingRpm,
  cockTick,
  cockUnlockStatus,
} from "./modes/cock.js";
import {
  HOLLAND_TARGETS,
  hollandAdvanceSegment,
  hollandApplyCorrection,
  hollandBuildSession,
  hollandComponentSessions,
  hollandCreateState,
  hollandCurrentExercise,
  hollandCyclesLabel,
  hollandDifficultyLabel,
  hollandFinish,
  hollandFormatCycles,
  hollandNormalizedCycles,
  hollandQualifiesForHolland27,
  hollandRecordReps,
  hollandSegmentTarget,
  hollandTotalReps,
} from "./modes/holland.js";
import {
  CHAIN_OF_PAIN_DURATIONS,
  CHAIN_OF_PAIN_EXERCISE_ORDER,
  CHAIN_OF_PAIN_REST_SECONDS,
  chainOfPainAdvanceFromRest,
  chainOfPainApplyCorrection,
  chainOfPainApplyRestCorrection,
  chainOfPainBuildSession,
  chainOfPainCompleteSegment,
  chainOfPainComponentSessions,
  chainOfPainCreateState,
  chainOfPainCurrentExercise,
  chainOfPainNextExercise,
  chainOfPainCountdown,
  chainOfPainSetupRemainingSeconds,
  chainOfPainPushupVoiceCue,
  chainOfPainPlankCueIndex,
  chainOfPainCycles,
  chainOfPainCyclesLabel,
  chainOfPainDurationById,
  chainOfPainFinish,
  chainOfPainFormatCycles,
  chainOfPainIsPlankSegment,
  chainOfPainRecordReps,
  chainOfPainRestExpired,
  chainOfPainRestDurationMs,
  chainOfPainSegmentExpired,
  chainOfPainSegmentDurationMs,
  chainOfPainTickPlank,
} from "./modes/chain-of-pain.js";

// Every camera controller shares this, so each detector type (face, pose)
// boots MediaPipe's engine once per launch instead of once per mode.
const trackerPool = createDetectorPool();
shareEngineCompile();
const FACE_DETECTOR_MODULE_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm";
const FACE_DETECTOR_WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const FACE_DETECTOR_MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";
// Squat mode tracks the whole body, not the face: blaze_face_short_range is
// a selfie-distance model and simply can't see a face 6+ feet away, which is
// exactly where a squatter stands. Pose landmarks work at room scale.
const POSE_LANDMARKER_MODEL_URL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

// Body-tracked types start loading their detector as soon as they're the
// Home selection, not when their workout screen opens.
function warmTrackerForHomeType(type) {
  const tracker = { squats: squatCamera, pullups: pullupCamera, dips: dipCamera, situps: situpCamera }[type];
  tracker?.ensureDetector().catch(() => {});
}

// Once per launch, after the face detector (warmed by Home) is ready, also
// pre-build the body tracker for anyone who's done a body-tracked workout in
// the last 30 days — the shared pool then hands it to every pose mode, so
// their first set doesn't wait on it.
const BODY_TRACKED_SESSION_TYPES = new Set(["squat", "pullup", "dip", "holland", "chainofpain"]);
let bodyTrackerPreloadScheduled = false;
function preloadBodyTrackerIfUsed() {
  if (bodyTrackerPreloadScheduled || !state.currentUser) return;
  bodyTrackerPreloadScheduled = true;
  camera.ensureDetector().catch(() => {}).finally(() => {
    const since = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const used = getAllSessionsForDisplay().some((s) => s.user === state.currentUser && BODY_TRACKED_SESSION_TYPES.has(s.type) && sessionTimestamp(s) >= since);
    if (used) setTimeout(() => squatCamera.ensureDetector().catch(() => {}), 1500);
  });
}

// Pre-downloads the tracker runtime + pose and face models into the service worker's
// tracker cache, once per launch, when idle on Wi-Fi. iOS Safari doesn't
// expose connection type, so there this never fires and the first
// body-tracked workout downloads them instead (cached for good after that).
const BODY_TRACKER_ASSET_URLS = [
  FACE_DETECTOR_MODULE_URL,
  `${FACE_DETECTOR_WASM_URL}/vision_wasm_internal.js`,
  `${FACE_DETECTOR_WASM_URL}/vision_wasm_internal.wasm`,
  POSE_LANDMARKER_MODEL_URL,
  FACE_DETECTOR_MODEL_URL,
];
let bodyTrackerPrefetchScheduled = false;
function scheduleBodyTrackerPrefetch() {
  if (bodyTrackerPrefetchScheduled) return;
  const connection = navigator.connection;
  if (connection?.type !== "wifi" || connection.saveData) return;
  bodyTrackerPrefetchScheduled = true;
  setTimeout(() => {
    navigator.serviceWorker?.controller?.postMessage({ type: "prefetch-trackers", urls: BODY_TRACKER_ASSET_URLS });
  }, 5000);
}

let deadhangModeModule = null;
async function loadDeadhangMode() {
  if (!deadhangModeModule) deadhangModeModule = await import("./modes/deadhang.js");
  return deadhangModeModule;
}

let pullupModeModule = null;
async function loadPullupMode() {
  if (!pullupModeModule) pullupModeModule = await import("./modes/pullup.js");
  return pullupModeModule;
}
let dipModeModule = null;
async function loadDipMode() {
  if (!dipModeModule) dipModeModule = await import("./modes/dip.js");
  return dipModeModule;
}

// Every device talks to this one Worker instead of GitHub directly — it
// holds the GitHub token server-side so no one has to paste a token in.
// Replace with your deployed Worker URL (see README) before shipping.
const WORKER_URL = "https://boys-pushup-bonanza-worker.jhenningbuchholz.workers.dev";
// Must match the APP_KEY secret set on the Worker. Not real security (it's
// visible in this public source) — just a deterrent against casual randoms
// who stumble on the Worker URL.
const APP_KEY = "Bonanza";
const workerApi = createWorkerApi({ baseUrl: WORKER_URL, appKey: APP_KEY });
const jsonStorage = createJsonStorage(localStorage);

const LS = {
  theme: "bpb-theme",
  figures: "bpb-figures",
  modePickerView: "bpb-mode-picker-view",
  gripTrainer: "bpb-grip-trainer",
  lastUser: "bpb-last-user",
  changelogSeen: "bpb-changelog-seen",
  lastAvatar: "bpb-last-avatar",
  thresholdDown: "bpb-threshold-down",
  thresholdUp: "bpb-threshold-up",
  showHighscore: "bpb-show-highscore",
  showFormTips: "bpb-show-form-tips",
  showPaceNote: "bpb-show-pace-note",
  ghostMode: "bpb-ghost-mode",
  pendingQueue: "bpb-pending-queue",
  cacheData: "bpb-cache-data",
  challengesCache: "bpb-challenges-cache",
  plankUnlocked: "bpb-plank-unlocked",
  deadhangTiming: "bpb-deadhang-timing",
  soundEnabled: "bpb-sound-enabled",
  weightedProfiles: "bpb-weighted-profiles",
  squatWeightedProfiles: "bpb-squat-weighted-profiles",
  cardDeck: "bpb-card-deck",
  pokerDeck: "bpb-poker-deck",
  showCameraPreview: "bpb-show-camera-preview",
  cameraPreviewOffMigration: "bpb-camera-preview-off-v1",
  hasCameraStarted: "bpb-camera-started",
  cameraPermissionIssue: "bpb-camera-permission-issue",
  formCueIndex: "bpb-form-cue-index",
  leaderboardMode: "bpb-leaderboard-mode",
  deviceLocation: "bpb-device-location",
  roadtripPeriod: "bpb-roadtrip-period",
  roadtripPrompted: "bpb-roadtrip-location-prompted",
  hollandDifficulty: "bpb-holland-difficulty",
  chainOfPainDuration: "bpb-chainofpain-duration",
  kettlebellProfiles: "bpb-kettlebell-profiles",
  stretchRoutines: "bpb-stretch-routines",
  homeType: "bpb-home-type",
  homeMode: "bpb-home-mode",
  activeGroups: "bpb-active-groups",
  deviceProfiles: "bpb-device-profiles",
  pendingJoin: "bpb-pending-join",
};

// One-time shipped migration: every existing device starts this release with
// the visual preview covered. Users can explicitly turn it back on afterward.
if (localStorage.getItem(LS.cameraPreviewOffMigration) !== "1") {
  localStorage.setItem(LS.showCameraPreview, "0");
  localStorage.setItem(LS.cameraPreviewOffMigration, "1");
}

const DEFAULT_DOWN = 0.55;
const DEFAULT_UP = 0.32;
const FACE_LOST_TIMEOUT_MS = 3000;
// Below this gap between reps, the count is spoken every 5th rep instead of
// every rep, so numbers aren't cut off mid-word at sprint pace.
const REP_SPEECH_MIN_GAP_MS = 1200;

const LEADERBOARD_MODE_OPTIONS = [
  { id: "all", label: "All" },
  { id: "classic", label: "Classic" },
  { id: "countdown", label: "Countdown" },
  { id: "cards", label: "Cards" },
  { id: "poker", label: "Poker" },
  { id: "dice", label: "Dice" },
  { id: "ladder", label: "Ladder" },
  { id: "chase", label: "Chase" },
  { id: "sharpshooter", label: "Sharpshooter" },
  { id: "pyramid", label: "Pyramid" },
  { id: "pulse", label: "Pulse" },
  { id: "cock", label: "Cock" },
  { id: "pullups", label: "Pull-ups" },
  { id: "dips", label: "Dips" },
  { id: "deadhang", label: "Dead hang" },
  { id: "grip", label: "Grip" },
  { id: "squats", label: "Squats" },
  { id: "situps", label: "Crunches" },
  { id: "planks", label: "Planks" },
  { id: "holland", label: "Holland" },
  { id: "chainofpain", label: "Chain of Pain" },
  { id: "kettlebell", label: "Kettlebell" },
  { id: "stretches", label: "Stretches" },
];
const LEADERBOARD_MODE_IDS = new Set(LEADERBOARD_MODE_OPTIONS.map((option) => option.id));

const MY_SESSIONS_MODE_OPTIONS = [
  { id: "all", label: "All" },
  { id: "pushups", label: "Pushups" },
  { id: "pullups", label: "Pull-ups" },
  { id: "dips", label: "Dips" },
  { id: "deadhang", label: "Dead hang" },
  { id: "grip", label: "Grip" },
  { id: "situps", label: "Crunches" },
  { id: "squats", label: "Squats" },
  { id: "planks", label: "Planks" },
  { id: "holland", label: "Holland" },
  { id: "chainofpain", label: "Chain of Pain" },
  { id: "kettlebell", label: "Kettlebell" },
  { id: "stretches", label: "Stretches" },
];

function sessionActivity(s) {
  return s.type === "plank" ? "planks" : s.type === "deadhang" ? "deadhang" : s.type === "grip" ? "grip" : s.type === "pullup" ? "pullups" : s.type === "dip" ? "dips" : s.type === "squat" ? "squats" : s.type === "situp" ? "situps" : s.type === "holland" ? "holland" : s.type === "chainofpain" ? "chainofpain" : s.type === "kettlebell" ? "kettlebell" : s.type === "stretch" ? "stretches" : "pushups";
}

// Activities whose `count` is seconds held rather than reps.
function isTimedActivity(activity) {
  return activity === "planks" || activity === "deadhang" || activity === "stretches";
}

function leaderboardActivity(mode) {
  return ["planks", "deadhang", "grip", "pullups", "dips", "squats", "situps", "holland", "chainofpain", "kettlebell", "stretches"].includes(mode) ? mode : "pushups";
}

function activityLabel(activity, singular = false) {
  const words = {
    pushups: singular ? "pushup" : "pushups",
    pullups: singular ? "pull-up" : "pull-ups",
    dips: singular ? "dip" : "dips",
    squats: singular ? "squat" : "squats",
    situps: singular ? "crunch" : "crunches",
    planks: singular ? "plank" : "planks",
    deadhang: singular ? "dead hang" : "dead hangs",
    grip: singular ? "squeeze" : "squeezes",
    holland: singular ? "Holland cycle" : "Holland cycles",
    chainofpain: singular ? "Chain of Pain cycle" : "Chain of Pain cycles",
    kettlebell: singular ? "kettlebell workout" : "kettlebell workouts",
    stretches: singular ? "stretch" : "stretches",
  };
  return words[activity] || words.pushups;
}

// Same icons as the mode selector (screens/explore-modes.js EXPLORE_MODES) —
// pushups uses Classic's icon since "pushups" is the umbrella activity, not
// a single mode there.
function activityEmoji(activity) {
  const icons = {
    pushups: "💪",
    pullups: "💪",
    dips: "🤸",
    squats: "🦵",
    situps: "🙇",
    planks: "🪵",
    deadhang: "🙌",
    grip: "✊",
    holland: "🇳🇱",
    chainofpain: "⛓️",
    kettlebell: "🏋️",
    stretches: "🧘",
  };
  return icons[activity] || icons.pushups;
}

function savedLeaderboardMode() {
  const saved = localStorage.getItem(LS.leaderboardMode) || "all";
  return LEADERBOARD_MODE_IDS.has(saved) ? saved : "all";
}

function savedHollandDifficulty() {
  const saved = localStorage.getItem(LS.hollandDifficulty);
  return HOLLAND_TARGETS[saved] ? saved : "normal";
}

function savedChainOfPainDuration() {
  const saved = localStorage.getItem(LS.chainOfPainDuration);
  return CHAIN_OF_PAIN_DURATIONS.some((d) => d.id === saved) ? saved : "30s";
}

const AVATARS = [
  { id: "flex", emoji: "💪", bg: "#c9852f" },
  { id: "fire", emoji: "🔥", bg: "#b5482f" },
  { id: "goat", emoji: "🐐", bg: "#7a9b57" },
  { id: "gorilla", emoji: "🦍", bg: "#8a6a3a" },
  { id: "bolt", emoji: "⚡", bg: "#e8c468" },
  { id: "trophy", emoji: "🏆", bg: "#a9781f" },
  { id: "crown", emoji: "👑", bg: "#b9822f" },
  { id: "mech", emoji: "🦾", bg: "#6b5a3e" },
  { id: "hot", emoji: "😤", bg: "#cf6a2e" },
  { id: "rocket", emoji: "🚀", bg: "#9c5a3c" },
  { id: "clown", emoji: "🤡", bg: "#a8493f" },
  { id: "orangutan", emoji: "🦧", bg: "#96632e" },
  { id: "boxing", emoji: "🥊", bg: "#8a3a2e" },
  { id: "lifter", emoji: "🏋️", bg: "#5c4f3a" },
  { id: "cartwheel", emoji: "🤸", bg: "#6f8a52" },
  { id: "turtle", emoji: "🐢", bg: "#587a4a" },
  { id: "chicken", emoji: "🐔", bg: "#c79a3a" },
  { id: "brain", emoji: "🧠", bg: "#9c6b5a" },
  { id: "sweat", emoji: "🥵", bg: "#d1652e" },
  { id: "zany", emoji: "🤪", bg: "#c98a3a" },
  { id: "devil", emoji: "😈", bg: "#7a2e2e" },
  { id: "burger", emoji: "🍔", bg: "#a0692e" },
  { id: "hotdog", emoji: "🌭", bg: "#b8622e" },
  { id: "cheese", emoji: "🧀", bg: "#d1a23a" },
  { id: "beer", emoji: "🍺", bg: "#c9982e" },
  { id: "beers", emoji: "🍻", bg: "#d4a83a" },
  { id: "cheers", emoji: "🥂", bg: "#d9b66a" },
  { id: "eggplant", emoji: "🍆", bg: "#5e3d7a" },
  { id: "lion", emoji: "🦁", bg: "#b8862e" },
  { id: "tiger", emoji: "🐯", bg: "#c97a2e" },
  { id: "bear", emoji: "🐻", bg: "#6b4a2e" },
  { id: "wolf", emoji: "🐺", bg: "#5c5c5c" },
  { id: "eagle", emoji: "🦅", bg: "#8a6a3a" },
  { id: "shark", emoji: "🦈", bg: "#3a5a6b" },
  { id: "bull", emoji: "🐂", bg: "#5a3a2e" },
  { id: "ram", emoji: "🐏", bg: "#8a7a6a" },
  { id: "rhino", emoji: "🦏", bg: "#6b6b5a" },
  { id: "elephant", emoji: "🐘", bg: "#7a7a7a" },
  { id: "snake", emoji: "🐍", bg: "#4a6b3a" },
  { id: "dragon", emoji: "🐉", bg: "#2e6b4a" },
  { id: "unicorn", emoji: "🦄", bg: "#8a5a9c" },
  { id: "owl", emoji: "🦉", bg: "#6b5a3a" },
  { id: "fox", emoji: "🦊", bg: "#c9682e" },
  { id: "panda", emoji: "🐼", bg: "#4a4a4a" },
  { id: "koala", emoji: "🐨", bg: "#8a8a8a" },
  { id: "penguin", emoji: "🐧", bg: "#3a4a5a" },
  { id: "frog", emoji: "🐸", bg: "#4a8a3a" },
  { id: "monkey", emoji: "🐵", bg: "#8a5a3a" },
  { id: "cat", emoji: "🐱", bg: "#c9982e" },
  { id: "horse", emoji: "🐴", bg: "#7a5a3a" },
  { id: "crab", emoji: "🦀", bg: "#b8462e" },
  { id: "octopus", emoji: "🐙", bg: "#7a3a6b" },
  { id: "scorpion", emoji: "🦂", bg: "#4a3a3a" },
  { id: "wrestling", emoji: "🤼", bg: "#7a4a3a" },
  { id: "running", emoji: "🏃", bg: "#3a6b8a" },
  { id: "cycling", emoji: "🚴", bg: "#3a8a6b" },
  { id: "swimming", emoji: "🏊", bg: "#2e6b8a" },
  { id: "climbing", emoji: "🧗", bg: "#8a6b3a" },
  { id: "karate", emoji: "🥋", bg: "#4a4a4a" },
  { id: "medal", emoji: "🥇", bg: "#c9a02e" },
  { id: "dart", emoji: "🎯", bg: "#b83a3a" },
  { id: "pizza", emoji: "🍕", bg: "#c9862e" },
  { id: "taco", emoji: "🌮", bg: "#c9982e" },
  { id: "chili", emoji: "🌶️", bg: "#a83232" },
  { id: "whiskey", emoji: "🥃", bg: "#8a5a2e" },
  { id: "coffee", emoji: "☕", bg: "#5a3a2e" },
  { id: "donut", emoji: "🍩", bg: "#c98a6a" },
  { id: "popcorn", emoji: "🍿", bg: "#c9a83a" },
  { id: "watermelon", emoji: "🍉", bg: "#3a8a4a" },
  { id: "skull", emoji: "💀", bg: "#5a5a5a" },
  { id: "ghost", emoji: "👻", bg: "#6b6b8a" },
  { id: "alien", emoji: "👽", bg: "#3a8a5a" },
  { id: "robot", emoji: "🤖", bg: "#5a6b7a" },
  { id: "ninja", emoji: "🥷", bg: "#3a3a3a" },
  { id: "wizard", emoji: "🧙", bg: "#4a6b8a" },
  { id: "superhero", emoji: "🦸", bg: "#3a5a8a" },
  { id: "cowboy", emoji: "🤠", bg: "#8a6a2e" },
  { id: "party", emoji: "🥳", bg: "#c9682e" },
];

// Prepopulated challenge calendar — static, curated via git, never mutated
// by the client. Only participant lists (in the shared data store) change.
const CHALLENGES_URL = "challenges.json";
let challengeDefs = [];
// The scheduled list rarely changes, so it's refetched at most every ten
// minutes; in between (and across launches, via localStorage) the last copy
// is reused. Resolves to whether a new copy was fetched.
const CHALLENGES_FRESH_MS = 10 * 60 * 1000;
let staticChallenges = jsonStorage.read(LS.challengesCache, null)?.challenges || null;
let staticChallengesFetchedAt = 0;
async function loadChallenges({ force = false } = {}) {
  let fetched = false;
  if (force || !staticChallenges || Date.now() - staticChallengesFetchedAt >= CHALLENGES_FRESH_MS) {
    try {
      const res = await fetch(CHALLENGES_URL, { cache: "no-cache" });
      const json = await res.json();
      staticChallenges = Array.isArray(json.challenges) ? json.challenges : [];
      staticChallengesFetchedAt = Date.now();
      fetched = true;
      try { jsonStorage.write(LS.challengesCache, { challenges: staticChallenges }); } catch (e) { /* quota — memory copy still works */ }
    } catch (e) {
      // keep whatever static list we had before; an empty list just renders empty states
    }
  }
  rebuildChallengeDefs();
  return fetched;
}

function rebuildChallengeDefs() {
  const custom = getCachedData().customChallenges || [];
  challengeDefs = [...(staticChallenges || []), ...custom];
}

// Icon choices offered when creating a custom challenge.
const CHALLENGE_ICONS = [
  "🎯", "🔥", "💪", "🏆", "🚀", "⚡", "🎉", "🎃", "🎄", "🎆",
  "🏈", "⚽", "🏀", "🏋️", "🥊", "🧗", "🏃", "🚴", "🏊", "🥇",
  "👑", "💥", "🌪️", "🌊", "🏔️", "🎖️", "🍺", "🍕", "🌮", "🌶️",
  "🦾", "😤", "🥵", "🤸", "🤘", "🦍", "🐐", "🦁", "🐺", "🦅",
  "🌶", "🍔", "🧀", "🥃", "🍻", "🎸", "🏁", "🎲", "🃏", "🧨",
  "🛠️", "⚔️", "🛡️", "🧊", "☀️", "🌙", "⭐", "🌟", "🎇", "🥶",
  "🦖", "🦈", "🐉", "🦂", "🕷️", "🥷", "🤠", "🎅", "🦃", "🐢",
];

// Deterministic color pair per icon, so custom challenges get a consistent
// gradient without the user having to pick colors themselves.
const CHALLENGE_GRADIENTS = [
  ["#1a5c2e", "#7ec850"],
  ["#8a3a2e", "#e8a04a"],
  ["#c9982e", "#f5e19a"],
  ["#4a2a5e", "#e8762e"],
  ["#2e4a2e", "#a83232"],
  ["#6b4a2e", "#c98a3a"],
  ["#8a5a2e", "#d99a4a"],
  ["#8a2e2e", "#2e6b3a"],
  ["#b5482f", "#e8c468"],
  ["#7a4a2e", "#d9b66a"],
  ["#2e5e3a", "#8a6a3a"],
  ["#2e5e5e", "#7ac8a8"],
  ["#8a2e2e", "#2e3a8a"],
  ["#3a4a2e", "#a8b45e"],
];
function gradientForIcon(emoji) {
  let hash = 0;
  for (const ch of emoji) hash = (hash * 31 + ch.codePointAt(0)) % 100000;
  return CHALLENGE_GRADIENTS[hash % CHALLENGE_GRADIENTS.length];
}

// ------------------- small helpers -------------------

function $(id) { return document.getElementById(id); }
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function getAvatar(id) {
  return AVATARS.find((a) => a.id === id) || AVATARS[hashString(id || "") % AVATARS.length];
}

// A user's avatar is: an explicit override set from Settings, else whatever
// they last picked (derived from their most recent synced session), else a
// name-based fallback so even sessions saved before this feature still get
// a consistent-looking avatar.
function avatarForUser(name) {
  const override = getCachedData().avatars?.[name];
  if (override) return getAvatar(override);
  getAllSessionsForDisplay();
  const sessions = indexedSessionsForUser(name)
    .filter((s) => s.avatar)
    .sort((a, b) => sessionTimestamp(b) - sessionTimestamp(a));
  if (sessions.length) return getAvatar(sessions[0].avatar);
  return AVATARS[hashString(name) % AVATARS.length];
}

function avatarCircleHTML(avatar, size) {
  return `<span class="avatar-circle" style="background:${avatar.bg};width:${size};height:${size};font-size:calc(${size} * 0.55)">${avatar.emoji}</span>`;
}

function setAvatarEl(el, avatarId, size) {
  const a = getAvatar(avatarId);
  el.textContent = a.emoji;
  el.style.background = a.bg;
  if (size) {
    el.style.width = size;
    el.style.height = size;
    el.style.fontSize = `calc(${size} * 0.55)`;
  }
}

function toast(msg, ms = 2600) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.remove("hidden", "glass-toast-fade");
  clearTimeout(toast._t);
  clearTimeout(toast._hideT);
  toast._t = setTimeout(() => {
    el.classList.add("glass-toast-fade");
    toast._hideT = setTimeout(() => el.classList.add("hidden"), 300);
  }, ms);
}

// Prefers the pre-rendered clips in assets/voice (see voice.js); falls back to
// the browser's built-in speech synth for anything not in the shipped corpus.
function soundIsEnabled() {
  return localStorage.getItem(LS.soundEnabled) !== "0";
}

function ghostModeEnabled() {
  return localStorage.getItem(LS.ghostMode) !== "0";
}

function speak(text) {
  if (!soundIsEnabled()) return;
  if (speakClips(text)) return;
  speakFallback(text);
}

// Same as speak(), but degrades to the slow/quiet system-voice settings
// (speakCalm) instead of the peppier default fallback if the "zen" clip
// somehow isn't available — preserving Zen's quieter character even in
// that edge case, rather than only when the custom clip has been generated.
function speakZen(text) {
  if (!soundIsEnabled()) return;
  if (speakClips(text)) return;
  speakCalm(text);
}

function vibrate(ms) {
  if (navigator.vibrate) {
    try { navigator.vibrate(ms); } catch (e) { /* ignore */ }
  }
}

function formatDuration(ms) {
  const totalSeconds = Math.round(ms / 1000);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function formatNumber(n) {
  return Number(n).toLocaleString("en-US");
}

function formatDateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) +
    " · " + d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function formatSessionRowDate(iso) {
  const d = new Date(iso);
  const day = d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return `${day} (${time})`;
}

// ------------------- theme -------------------

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.querySelectorAll("#theme-select .segment").forEach((s) => {
    s.classList.toggle("active", s.dataset.theme === theme);
  });
  // Card art is per-theme and its URL is set in JS, so a theme switch during a
  // Cards session would otherwise leave the wrong art up until the next flip.
  if (state.currentCard) {
    setCardFace($("card-face-front"), state.currentCard);
    setCardFace($("card-face-back"), state.currentCard);
    renderCardPile();
  }
}

// Male/female clay figures. Future renders pick it up via mode-icons.js;
// icons already on screen are re-pointed in place.
function applyFigures(figures) {
  setIconFigures(figures);
  document.querySelectorAll("#figures-select .segment").forEach((s) => {
    s.classList.toggle("active", s.dataset.figures === figures);
  });
  document.querySelectorAll(".type-clay img").forEach((img) => {
    const src = img.getAttribute("src");
    const next = figureIconSrc(src);
    if (next !== src) img.setAttribute("src", next);
  });
}

function initFigures() {
  applyFigures(localStorage.getItem(LS.figures) || "male");
  $("figures-select").addEventListener("click", (e) => {
    const btn = e.target.closest(".segment");
    if (!btn) return;
    localStorage.setItem(LS.figures, btn.dataset.figures);
    applyFigures(btn.dataset.figures);
  });
}

function initTheme() {
  const saved = localStorage.getItem(LS.theme) || "dark";
  applyTheme(saved);
  $("theme-select").addEventListener("click", (e) => {
    const btn = e.target.closest(".segment");
    if (!btn) return;
    const next = btn.dataset.theme;
    localStorage.setItem(LS.theme, next);
    applyTheme(next);
  });
}

// ------------------- shared data (via Worker) -------------------

function workerConfigured() {
  return workerApi.configured();
}

function announce(message) {
  const el = $("a11y-announcer");
  el.textContent = "";
  requestAnimationFrame(() => { el.textContent = message; });
}

function syncAccessibilityState() {
  document.querySelectorAll('[role="tablist"] .segment').forEach((tab) => {
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", String(tab.classList.contains("active")));
  });
}
document.addEventListener("click", () => queueMicrotask(syncAccessibilityState));

async function workerFetchData() {
  return normalizeSharedData(await workerApi.fetchData());
}

async function workerResolveLocation(position) {
  return workerApi.resolveLocation(position);
}

async function workerSearchLocations(query) {
  return workerApi.searchLocations(query);
}

async function workerGeocodeCity(query) {
  return workerApi.geocodeCity(query);
}

async function workerSetAvatar(user, avatar) {
  return workerApi.setAvatar(user, avatar);
}

async function workerSetGoals(user, goals) {
  return workerApi.setGoals(user, goals);
}

async function workerRenameUser(oldName, newName) {
  return workerApi.renameUser(oldName, newName);
}

async function workerPostSession(session) {
  return workerApi.postSession(session);
}

async function deleteSessionRemote(id) {
  return workerApi.deleteSession(id);
}

async function workerJoinChallenge(user, challengeId) {
  return workerApi.joinChallenge(user, challengeId);
}

async function workerCreateChallenge(challenge) {
  return workerApi.createChallenge(challenge);
}

async function workerGroupAction(payload) {
  return workerApi.groupAction(payload);
}

async function workerCreateHorseGame(input) {
  return workerApi.createHorseGame(input);
}
async function workerJoinOpenHorseGame(gameId, user) {
  return workerApi.joinOpenHorseGame(gameId, user);
}
async function workerStartOpenHorseGame(gameId, user) {
  return workerApi.startOpenHorseGame(gameId, user);
}
async function workerCancelOpenHorseGame(gameId, user) {
  return workerApi.cancelOpenHorseGame(gameId, user);
}
async function workerPostHorseTurn(payload) {
  return workerApi.postHorseTurn(payload);
}
async function workerChooseHorseTarget(payload) {
  return workerApi.chooseHorseTarget(payload);
}
async function workerTallyHorseGame(gameId) {
  return workerApi.tallyHorseGame(gameId);
}
async function workerDeclineHorseInvite(gameId, user) {
  return workerApi.declineHorseInvite(gameId, user);
}

// Splices a Horse game into cached shared data immediately (so the bell and
// any open Horse screen reflect it right away) instead of waiting for the
// next full /data refresh.
function upsertLocalHorseGame(game) {
  const cached = getCachedData();
  const idx = cached.horseGames.findIndex((g) => g.id === game.id);
  if (idx === -1) cached.horseGames.push(game);
  else cached.horseGames[idx] = game;
  cacheData(cached);
}

async function workerCreateTowGame(input) {
  return workerApi.createTowGame(input);
}
async function workerJoinOpenTowGame(gameId, user) {
  return workerApi.joinOpenTowGame(gameId, user);
}
async function workerCancelOpenTowGame(gameId, user) {
  return workerApi.cancelOpenTowGame(gameId, user);
}
async function workerStartOpenTowGame(gameId, user) {
  return workerApi.startOpenTowGame(gameId, user);
}
async function workerPostTowBurst(payload) {
  return workerApi.postTowBurst(payload);
}
async function workerDeclineTowInvite(gameId, user) {
  return workerApi.declineTowInvite(gameId, user);
}

// Same immediate-local-splice pattern as upsertLocalHorseGame.
function upsertLocalTowGame(game) {
  const cached = getCachedData();
  const idx = cached.towGames.findIndex((g) => g.id === game.id);
  if (idx === -1) cached.towGames.push(game);
  else cached.towGames[idx] = game;
  cacheData(cached);
}

let sessionIndex = null;
let challengeSessionCache = new Map();

function invalidateSessionIndex() {
  sessionIndex = null;
  challengeSessionCache.clear();
}

function buildSessionIndex(sessions) {
  const byUser = new Map();
  const byActivity = { pushups: [], planks: [], deadhang: [], grip: [], pullups: [], dips: [], squats: [], situps: [], holland: [], chainofpain: [], kettlebell: [], stretches: [] };
  const byUserActivity = new Map();
  const byLeaderboardMode = Object.fromEntries(LEADERBOARD_MODE_OPTIONS.map((option) => [option.id, []]));
  const byUserLeaderboardMode = new Map();
  const timestampBySession = new WeakMap();

  // Whole-body activities get independent leaderboard buckets; pushup
  // sessions continue to use All plus their selected pushup-mode bucket.
  // Shared by both the real session and (for Holland) its projected
  // pullup/pushup/squat component sessions, so Holland reps reach the
  // existing per-exercise leaderboards/personal-bests without a second
  // My Sessions row (byUser is only populated for the real session, below).
  function indexActivityAndLeaderboard(session, activity) {
    byActivity[activity].push(session);
    // Pulse's `count` is seconds held in band, not reps (see
    // docs/pulse-mode-plan.md) — it can't be summed into the "All" pushups
    // aggregate alongside every rep-counted mode without corrupting the
    // total, so it skips "all" the same way Plank's own `type` keeps it out
    // (Pulse stays untyped/`mode`-tagged so it's still grouped with the
    // other pushup modes in Explore Modes and My Sessions).
    const leaderboardModes = session.type ? [activity] : session.mode === "pulse" ? ["pulse"] : ["all", session.mode || "classic"];
    for (const mode of leaderboardModes) {
      if (!byLeaderboardMode[mode]) continue;
      byLeaderboardMode[mode].push(session);
      const userModeKey = `${mode}\0${session.user}`;
      if (!byUserLeaderboardMode.has(userModeKey)) byUserLeaderboardMode.set(userModeKey, []);
      byUserLeaderboardMode.get(userModeKey).push(session);
    }
    const userActivityKey = `${activity}\0${session.user}`;
    if (!byUserActivity.has(userActivityKey)) byUserActivity.set(userActivityKey, []);
    byUserActivity.get(userActivityKey).push(session);
  }

  for (const session of sessions) {
    const activity = sessionActivity(session);
    const timestamp = Date.parse(session.timestamp);
    timestampBySession.set(session, Number.isFinite(timestamp) ? timestamp : 0);

    if (!byUser.has(session.user)) byUser.set(session.user, []);
    byUser.get(session.user).push(session);

    indexActivityAndLeaderboard(session, activity);

    if (session.type === "holland") {
      for (const projected of hollandComponentSessions(session)) {
        indexActivityAndLeaderboard(projected, sessionActivity(projected));
      }
    }
    if (session.type === "chainofpain") {
      for (const projected of chainOfPainComponentSessions(session)) {
        indexActivityAndLeaderboard(projected, sessionActivity(projected));
      }
    }
  }

  const newestFirst = [...sessions].sort((a, b) =>
    (timestampBySession.get(b) || 0) - (timestampBySession.get(a) || 0)
  );
  return { sessions, byUser, byActivity, byUserActivity, byLeaderboardMode, byUserLeaderboardMode, timestampBySession, newestFirst };
}

function indexSessions(sessions) {
  sessionIndex = buildSessionIndex(sessions);
  return sessionIndex;
}

function sessionTimestamp(session) {
  const indexed = sessionIndex?.timestampBySession.get(session);
  if (indexed !== undefined) return indexed;
  const parsed = Date.parse(session.timestamp);
  return Number.isFinite(parsed) ? parsed : 0;
}

function indexedSessionsForUser(user, activity = null) {
  if (!sessionIndex) getAllSessionsForDisplay();
  if (activity) return sessionIndex.byUserActivity.get(`${activity}\0${user}`) || [];
  return sessionIndex.byUser.get(user) || [];
}

function indexedSessionsForUserMode(user, mode = state.leaderboardMode) {
  if (!sessionIndex) getAllSessionsForDisplay();
  return sessionIndex.byUserLeaderboardMode.get(`${mode}\0${user}`) || [];
}

// Parsed once and kept in memory — re-parsing the whole stored dataset on
// every call made list renders (one call per challenge) noticeably slow.
let cachedDataMemo = null;
function cacheData(data) {
  invalidateSessionIndex();
  cachedDataMemo = normalizeSharedData(data);
  jsonStorage.write(LS.cacheData, cachedDataMemo);
}
function getCachedData() {
  if (!cachedDataMemo) cachedDataMemo = normalizeSharedData(jsonStorage.read(LS.cacheData, {}));
  return cachedDataMemo;
}
window.addEventListener("storage", (event) => {
  if (event.key !== LS.cacheData) return;
  cachedDataMemo = null;
  invalidateSessionIndex();
});

const mutationQueue = createMutationQueue({ jsonStorage, key: LS.pendingQueue });

function getQueue() {
  return mutationQueue.read();
}
function setQueue(q) {
  invalidateSessionIndex();
  mutationQueue.write(q);
}
function enqueueSession(session) {
  invalidateSessionIndex();
  return mutationQueue.enqueue("session", session, { id: `session:${session.id}` });
}
function enqueueMutation(type, payload, id) {
  invalidateSessionIndex();
  return mutationQueue.enqueue(type, payload, { id });
}

// Weighted mode: each user's bodyweight + today's added weight (vest, kid on
// back, etc.) lives locally per-user, never synced — it only feeds the
// multiplier applied to that user's own pushup counts before they're shared.
function getWeightedProfiles() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS.weightedProfiles) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch (e) {
    return {};
  }
}
function getWeightedProfile(user) {
  const profiles = getWeightedProfiles();
  return profiles[user] || { bodyweightLbs: 0, addedWeightLbs: 0, enabled: false };
}
function saveWeightedProfile(user, profile) {
  const profiles = getWeightedProfiles();
  profiles[user] = profile;
  localStorage.setItem(LS.weightedProfiles, JSON.stringify(profiles));
}
// The bonus this awards is added weight's fraction of bodyweight, doubled —
// users found the original 1:1 version (bodyweight + added) / bodyweight
// too conservative to feel worth toggling on.

// Squat weighted mode: its own added-weight (kettlebell) + enabled flag per
// user, since the load held during squats is usually different from the
// vest weight used for pushups on the same day. Bodyweight is still shared
// from the pushup profile above — one bodyweight, entered once.
function getSquatWeightedProfiles() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS.squatWeightedProfiles) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch (e) {
    return {};
  }
}
function getSquatWeightedProfile(user) {
  const profiles = getSquatWeightedProfiles();
  return profiles[user] || { addedWeightLbs: 0, enabled: false };
}
function saveSquatWeightedProfile(user, profile) {
  const profiles = getSquatWeightedProfiles();
  profiles[user] = profile;
  localStorage.setItem(LS.squatWeightedProfiles, JSON.stringify(profiles));
}
function getSquatWeightedMultiplierProfile(user) {
  const bodyweightLbs = getWeightedProfile(user).bodyweightLbs || 0;
  const squatProfile = getSquatWeightedProfile(user);
  return { bodyweightLbs, addedWeightLbs: squatProfile.addedWeightLbs || 0 };
}

// Sends a session to the Worker (which handles the GitHub merge/retry
// server-side). A couple of client-side retries just for network flakiness.
async function commitSession(session, attempts = 2) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      await workerPostSession(session);
      return true;
    } catch (e) {
      lastErr = e;
      await sleep(350 * (i + 1));
    }
  }
  throw lastErr;
}

// Retries anything queued locally from failed writes. Safe to call often.
let flushQueuePromise = null;
async function flushQueue() {
  if (!workerConfigured()) return { flushed: 0, remaining: getQueue().length };
  if (flushQueuePromise) return flushQueuePromise;
  flushQueuePromise = mutationQueue.flush(async (operation) => {
    const payload = operation.payload;
    if (operation.type === "session") return commitSession(payload);
    if (operation.type === "avatar") return workerSetAvatar(payload.user, payload.avatar);
    if (operation.type === "goals") return workerSetGoals(payload.user, payload.goals);
    if (operation.type === "rename-user") return workerRenameUser(payload.oldName, payload.newName);
    if (operation.type === "join-challenge") return workerJoinChallenge(payload.user, payload.challengeId);
    if (operation.type === "create-challenge") return workerCreateChallenge(payload);
    if (operation.type === "reaction") return workerApi.react(payload);
    throw new Error(`Unknown queued mutation: ${operation.type}`);
  });
  try {
    return await flushQueuePromise;
  } finally {
    flushQueuePromise = null;
  }
}

// All sessions currently known to this device: last successful remote fetch,
// unioned with anything still queued (not yet confirmed written remotely).
function getAllSessionsForDisplay() {
  if (sessionIndex) return sessionIndex.sessions;
  const cached = getCachedData().sessions;
  const queued = getQueue().filter((operation) => operation.type === "session").map((operation) => operation.payload);
  const byId = new Map();
  for (const s of cached) byId.set(s.id, s);
  for (const s of queued) byId.set(s.id, s);
  return indexSessions(Array.from(byId.values())).sessions;
}

let lastRemoteFetchAt = 0;
async function refreshFromRemote() {
  if (!workerConfigured()) return getAllSessionsForDisplay();
  try {
    const data = await workerFetchData();
    cacheData(data);
    lastRemoteFetchAt = Date.now();
  } catch (e) {
    // offline or Worker unreachable — fall back to cache silently
  }
  return getAllSessionsForDisplay();
}

// Cache-first screens: paint now from what's on the device, then repaint
// once if a background refresh brings back new data while still showing.
function repaintAfterBackgroundRefresh(id, render) {
  render();
  repaintIfRefreshed(id, render);
}

// For screens whose full render also resets local UI (picked mode, paging,
// filters): only the data-driven pieces are passed in to repaint.
function repaintIfRefreshed(id, repaint) {
  refreshFromRemoteIfStale().then((fetched) => {
    if (fetched && state.screen === id) repaint();
  });
}

// Tab switches reuse a fetch made moments ago (e.g. Board → Challenges)
// instead of downloading the whole dataset again. Resolves to whether a
// fetch actually ran, so callers know if a repaint is worthwhile.
const REMOTE_FRESH_MS = 30 * 1000;
async function refreshFromRemoteIfStale() {
  if (Date.now() - lastRemoteFetchAt < REMOTE_FRESH_MS) {
    flushQueue().catch(() => {});
    return false;
  }
  await flushQueue().catch(() => {});
  await refreshFromRemote();
  return true;
}

function chaseLeaderLabel(stage) {
  return stage.leaderNames[0] || "the leader";
}

function prepareChaseFromSessions(sessions, offline = false) {
  const plan = buildChasePlan(sessions, state.currentUser, new Date());
  const first = plan.target || null;
  state.chasePrepared = { plan, offline, eligible: !!first, first };
  return state.chasePrepared;
}

async function refreshChaseAvailability() {
  let offline = !workerConfigured();
  if (workerConfigured()) {
    try {
      const data = await workerFetchData();
      cacheData(data);
    } catch (e) {
      offline = true;
    }
  }
  return prepareChaseFromSessions(getAllSessionsForDisplay(), offline);
}

function prepareLadderRivalsFromSessions(sessions, offline = false) {
  // Best + recent-latest markers for everyone (the player included), grouped by rung.
  state.ladderRivals = groupLadderMarkers(buildLadderMarkers(sessions, state.currentUser)).map((group) => ({
    ...group,
    users: group.users.map((user) => ({ ...user, avatar: avatarForUser(user.name) })),
  }));
  state.ladderRivalsOffline = offline;
  return state.ladderRivals;
}

async function refreshLadderRivals() {
  let offline = !workerConfigured();
  if (workerConfigured()) {
    try {
      const data = await workerFetchData();
      cacheData(data);
    } catch (e) {
      offline = true;
    }
  }
  return prepareLadderRivalsFromSessions(getAllSessionsForDisplay(), offline);
}

// ------------------- cards mode: deck -------------------

// Row order must match the sprite sheet (spades, hearts, diamonds, clubs
// top-to-bottom); column order must match too (A,2..10,J,Q,K left-to-right).
const CARD_RANKS = [
  { label: "A", value: 1 }, { label: "2", value: 2 }, { label: "3", value: 3 }, { label: "4", value: 4 },
  { label: "5", value: 5 }, { label: "6", value: 6 }, { label: "7", value: 7 }, { label: "8", value: 8 },
  { label: "9", value: 9 }, { label: "10", value: 10 }, { label: "J", value: 11 }, { label: "Q", value: 12 }, { label: "K", value: 13 },
];
const CARD_SUITS = ["spades", "hearts", "diamonds", "clubs"];

function buildFreshDeck() {
  const deck = [];
  for (let row = 0; row < CARD_SUITS.length; row++) {
    for (let col = 0; col < CARD_RANKS.length; col++) deck.push({ col, row });
  }
  return shuffleArray(deck);
}

// Pure: given a persisted deck array, pops the next card, reshuffling a
// fresh 52 first if it's empty. No localStorage touched here — kept
// separate and testable like createRepCounter.
function drawFromDeck(deck) {
  const source = deck.length ? deck : buildFreshDeck();
  const [card, ...rest] = source;
  return { card, rest };
}

function cardAt(col, row) {
  const rank = CARD_RANKS[col];
  return { col, row, suit: CARD_SUITS[row], label: rank.label, value: rank.value };
}

function getPersistedDeck() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS.cardDeck) || "[]");
    return Array.isArray(raw) ? raw.filter((c) => c && Number.isInteger(c.col) && Number.isInteger(c.row)) : [];
  } catch (e) {
    return [];
  }
}
function setPersistedDeck(deck) {
  localStorage.setItem(LS.cardDeck, JSON.stringify(deck));
}

// Draws the next card and immediately persists the remainder, so a
// mid-session app kill can't cause duplicate or skipped cards.
function drawNextCard() {
  const { card, rest } = drawFromDeck(getPersistedDeck());
  setPersistedDeck(rest);
  return cardAt(card.col, card.row);
}

// ------------------- dice mode -------------------
// Simpler than Cards: real dice can repeat, so there's no deck/no-repeat
// persistence — just an independent roll each time (confirmed mechanic:
// sum-as-target, re-roll immediately once hit, no timer).

function rollDice() {
  const a = 1 + Math.floor(Math.random() * 6);
  const b = 1 + Math.floor(Math.random() * 6);
  return { a, b, sum: a + b };
}

function diceImageUrl(n) {
  return `assets/dice/dice-${n}.png`;
}

function setDiceFaces(dice) {
  $("die-1").src = diceImageUrl(dice.a);
  $("die-2").src = diceImageUrl(dice.b);
}

// A random whole-turn spin (so the pips always land right-side up) plus a
// horizontal kick, fed into dice-tumble's --tumble-rot/--tumble-x custom
// properties. Direction and turn count are picked independently per die per
// roll so the pair never reads as one synchronized object.
function randomTumble() {
  const turns = 2 + Math.floor(Math.random() * 3); // 2-4 full spins
  const sign = Math.random() < 0.5 ? -1 : 1;
  const x = (Math.random() * 2.4 - 1.2).toFixed(2); // -1.2rem .. 1.2rem
  return { rot: `${sign * turns * 360}deg`, x: `${x}rem` };
}

let diceRollTimer = null;
// Swaps both faces immediately and plays a per-die tumble. Faces show the
// new value spinning in rather than being hidden until the animation ends —
// simpler than Cards' true 3D flip and just as readable. Guards against a
// roll landing mid-animation (fast reps hitting back-to-back low sums) the
// same way the old card flip did: clear any pending cleanup and force a reflow
// so the class always restarts cleanly.
function playDiceRoll(dice) {
  const die1 = $("die-1");
  const die2 = $("die-2");
  clearTimeout(diceRollTimer);
  setDiceFaces(dice);

  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return;

  die1.classList.remove("rolling");
  die2.classList.remove("rolling");
  const t1 = randomTumble();
  const t2 = randomTumble();
  die1.style.setProperty("--tumble-rot", t1.rot);
  die1.style.setProperty("--tumble-x", t1.x);
  die2.style.setProperty("--tumble-rot", t2.rot);
  die2.style.setProperty("--tumble-x", t2.x);
  void die1.offsetWidth;
  die1.classList.add("rolling");
  die2.classList.add("rolling");
  diceRollTimer = setTimeout(() => {
    die1.classList.remove("rolling");
    die2.classList.remove("rolling");
  }, 800);
}

// Rolls again, plays the tumble, and resets the per-roll rep count. Mirrors
// advanceToNextCard — detection/counting never waits on this.
function advanceToNextRoll() {
  const next = rollDice();
  // The outgoing roll was just cleared — record it for the end-of-session share.
  if (state.currentDice) state.diceRollsCleared.push(state.currentDice);
  playDiceRoll(next);
  state.currentDice = next;
  state.diceTarget = next.sum;
  state.diceRepsDone = 0;
  return next;
}

// ------------------- wheel mode -------------------
// Endless, auto-advancing: a spin starts automatically at session start and
// again the instant each set finishes (no manual Spin tap). The dial is
// drawn as 12 EQUAL-size slices (see wheel-mode.js's displaySegments) even
// though the underlying odds stay weighted toward common outcomes — slice
// size is purely visual now, not a probability tell.

function initializeWheelDial() {
  const dial = $("wheel-dial");
  const segments = displaySegments();

  // Each spoke is a chip (dark pill, short label/icon) sitting inside the
  // colored wedge — not a bare floating emoji. Only two neutral tones split
  // the wedges (alternating by index); the landed wedge's own solid
  // accent-orange fill comes from the separate #wheel-landed-highlight
  // overlay (always centered at 0deg post-rotation — see playWheelSpin),
  // and its chip flips to the exact segmented-control "selected" look
  // (solid var(--primary) fill, var(--text-on-accent) text — see
  // .segment.active in style.css) via the .landed class toggled in
  // playWheelSpin's completion handler.
  // Number spokes show a real (representative, not random-flickering)
  // value scaled off the user's PR instead of a generic 🔢 — five
  // identical emoji gave no sense of which spoke was "the big one".
  const pr = getHighScore(state.currentUser);
  dial.innerHTML = segments.map((seg) => {
    const rotDeg = seg.midDeg;
    const content = seg.type === "number" ? String(numberRangeMidpoint(pr, seg.numRange)) : (seg.chip || seg.icon);
    return `<span class="wheel-chip" data-seg-id="${seg.id}" style="transform: rotate(${rotDeg}deg) translateY(-6.1rem) rotate(${-rotDeg}deg)" aria-hidden="true">${content}</span>`;
  }).join("");

  const neutralTones = ["var(--bg-elevated)", "var(--bg-elevated-2)"];
  const gradientStops = segments.map((seg, idx) => `${neutralTones[idx % 2]} ${seg.startDeg}deg ${seg.endDeg}deg`);

  dial.style.background = `conic-gradient(from 0deg, ${gradientStops.join(", ")})`;
  dial.style.transitionDuration = "0ms";
  dial.style.transform = "rotate(0deg)";
  $("wheel-landed-highlight").classList.remove("show");
}

let wheelSpinTimer = null;
let wheelRotationTotal = 0; // accumulates so each landing spins further, never resets to 0

// A landed segment's midpoint always ends up rotated to exactly 0deg (the
// fixed pointer position) — see the rotation math below — so the "you
// landed here" highlight is just a static wedge at the top of the dial
// that fades in on completion, no per-landing angle math needed for it.
function wheelSpokenForResult(result) {
  const finalType = result.landings[result.landings.length - 1].type;
  const hadDouble = result.landings.some((l) => l.type === "double");
  const n = numberToWords(result.targetReps);
  let line;
  if (finalType === "boss") line = WHEEL_BOSS_LINE(n);
  else if (finalType === "freebie") line = WHEEL_FREEBIE_LINE(n);
  else if (finalType === "bust") line = WHEEL_BUST_LINE(n);
  else if (finalType === "grip") {
    const gripLabel = MODIFIERS.find((m) => m.id === result.modifierId)?.cueLabel || "Grip switch";
    line = `${gripLabel}! ${n}!`;
  } else if (finalType === "tempo") line = WHEEL_TEMPO_LINE(n);
  else line = `${n}!`;
  return hadDouble ? `${WHEEL_DOUBLE_PREFIX} ${line}` : line;
}

// Animates the dial through the landings array in sequence, then commits
// the final target/modifier/cue to state. Rotation is applied directly to
// `transform` (not a class-toggled keyframe animation) so the landed angle
// is still showing once the CSS transition finishes — a "forwards"-filled
// animation's end state disappears the instant its triggering class is
// removed, which made the dial snap back to 0deg after every landing.
function playWheelSpin(result) {
  const landings = result.landings;
  const dial = $("wheel-dial");
  const highlight = $("wheel-landed-highlight");

  clearTimeout(wheelSpinTimer);
  highlight.classList.remove("show");

  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let landingIndex = 0;

  function animateNextLanding() {
    if (landingIndex >= landings.length) {
      // All landings done, commit the final result
      state.wheelTarget = result.targetReps;
      state.wheelRepsDone = 0;
      state.wheelSetModifier = result.modifierId;
      const gripModifier = result.modifierId ? MODIFIERS.find((m) => m.id === result.modifierId) : null;
      state.wheelCue = {
        label: result.cueLabel || gripModifier?.cueLabel || null,
        sub: result.cueSub || gripModifier?.cueSub || null,
        targetReps: result.targetReps,
      };
      state.wheelSpinning = false;
      renderWheel();
      highlight.classList.add("show");
      const finalSegId = landings[landings.length - 1].id;
      dial.querySelectorAll(".wheel-chip").forEach((el) => {
        el.classList.toggle("landed", el.dataset.segId === finalSegId);
      });
      speak(wheelSpokenForResult(result));
      return;
    }

    const landing = landings[landingIndex];
    const segments = displaySegments();
    const segment = segments.find((s) => s.id === landing.id);

    if (!segment) {
      landingIndex++;
      animateNextLanding();
      return;
    }

    const isFinal = landingIndex === landings.length - 1;
    const fullSpins = isFinal ? (3 + Math.floor(Math.random() * 3)) : (1 + Math.floor(Math.random() * 2));
    // Advance past the current total by full spins, then land on this
    // segment's mid-angle (pointer is fixed at the top / 0deg).
    const base = Math.ceil(wheelRotationTotal / 360) * 360;
    wheelRotationTotal = base + (fullSpins * 360) + (360 - segment.midDeg);

    const duration = reduceMotion ? 0 : (isFinal ? 1100 : 400);
    dial.style.transitionDuration = `${duration}ms`;
    dial.style.transform = `rotate(${wheelRotationTotal}deg)`;

    const gap = reduceMotion ? 50 : 100;
    wheelSpinTimer = setTimeout(() => {
      landingIndex++;
      animateNextLanding();
    }, duration + gap);
  }

  animateNextLanding();
}

// Resolves + animates one full spin. Called automatically at session start
// and again the instant a set finishes (see setupWorkoutModeState and
// onRepCounted) — there is no manual Spin control.
function advanceWheelSpin() {
  const pr = getHighScore(state.currentUser);
  const pickRandomModifier = (rnd) => RESOLVABLE_MODIFIER_IDS[Math.floor(rnd() * RESOLVABLE_MODIFIER_IDS.length)];
  const result = resolveWheelSpin({ pr, lastTarget: state.wheelLastTarget, pickRandomModifier });
  state.wheelSpinning = true;
  $("wheel-landed-highlight").classList.remove("show");
  $("wheel-dial").querySelectorAll(".wheel-chip.landed").forEach((el) => el.classList.remove("landed"));
  playWheelSpin(result);
}

function renderWheel() {
  const wheelCueEl = $("wheel-cue");
  if (state.wheelCue) {
    const { label, sub, targetReps } = state.wheelCue;
    wheelCueEl.textContent = label ? `${label} — ${formatNumber(targetReps)}` : `${formatNumber(targetReps)} reps`;
    wheelCueEl.title = sub || "";
    wheelCueEl.classList.remove("hidden");
  } else {
    wheelCueEl.classList.add("hidden");
  }
}

// ------------------- app state -------------------

const state = {
  currentUser: localStorage.getItem(LS.lastUser) || "",
  currentAvatar: "",
  screen: "screen-user",
  workoutActive: false,
  pushupMode: "classic",
  countdownTarget: 0,
  currentCard: null,
  cardTarget: 0,
  cardRepsDone: 0,
  cardsCleared: [],
  pokerHand: [],
  pokerCardIndex: 0,
  pokerCardTarget: 0,
  pokerCardRepsDone: 0,
  pokerHandsCompleted: [],
  pokerAchievementsUnlocked: [],
  pokerResolving: false,
  pokerDealing: false,
  currentDice: null,
  diceTarget: 0,
  diceRepsDone: 0,
  diceRollsCleared: [],
  wheelTarget: 0,
  wheelRepsDone: 0,
  wheelLastTarget: 0,
  wheelSetModifier: null,
  wheelCue: null,
  wheelSpinning: false,
  wheelLandings: [],
  ladderRung: 1,
  ladderRepsDone: 0,
  ladderMaxRungCleared: 0,
  sharpshooterTarget: 0,
  sharpshooterRepsDone: 0,
  sharpshooterTargetsDestroyed: 0,
  sharpshooterLongestShot: 0,
  sharpshooterAnimationTimer: null,
  pyramidSize: 10,
  pyramidDirection: "up",
  pyramidRow: 0,
  pyramidRepsDone: 0,
  pyramidPhase: "descending",
  pyramidPeakReached: false,
  pyramidCompleted: false,
  pyramidTotalReps: 0,
  pulseBandWidth: "standard",
  pulseMetronomeEnabled: true,
  pulseBandLow: 0,
  pulseBandHigh: 0,
  pulseMedianRpm: 0,
  pulseRunState: null,
  pulseRepTimestamps: [],
  pulseTraceSamples: [],
  pulseFullTraceSamples: [],
  pulseResult: null,
  cockMedianRpm: 0,
  cockRunState: null,
  cockRepTimestamps: [],
  cockTraceSamples: [],
  cockFullTraceSamples: [],
  modifier: null,
  // Plank / Crunch variation picked on Home (pushups keep `modifier` above),
  // and the concrete one resolved at each session's start.
  typeModifiers: { planks: null, situps: null, pullups: null, dips: "dip-chest-lean", squats: null, deadhang: null },
  plankResolvedModifier: null,
  situpResolvedModifier: null,
  pullupResolvedModifier: null,
  dipResolvedModifier: null,
  squatResolvedModifier: null,
  deadhangResolvedModifier: null,
  resolvedModifier: null,
  ladderRivals: [],
  ladderRivalsOffline: false,
  wakeLock: null,
  lastSessionResult: null,
  dashboardPeriod: "day",
  homeType: "pushups",
  homeMode: "classic",
  dashboardBucketOffset: null,
  myChartFlipped: false,
  myChartDayOffset: 0,
  boysChartFlipped: false,
  boysChartDayOffset: 0,
  highScore: 0,
  pushupLast: 0,
  bonanzaMode: "boys",
  boardScope: null,
  boardSessionsAll: [],
  modeBreakdownScope: "group",
  modeBreakdownPeriod: "week",
  lastSessions: [],
  mySessionsShown: 10,
  mySessionsMode: "all",
  mySessionsSortBy: "date",
  mySessionsSortDirection: "desc",
  sessionStartedAt: null,
  sessionProgression: null,
  challengeTab: "active",
  openChallengeId: null,
  gamesTab: null,
  leaderboardMode: savedLeaderboardMode(),
  activityType: leaderboardActivity(savedLeaderboardMode()),
  lastSessionType: "pushup",
  plankActive: false,
  deadhangActive: false,
  deadhangBest: 0,
  deadhangLast: 0,
  deadhangStartedAt: null,
  deadhangSessionLocation: null,
  gripActive: false,
  gripStartedAt: null,
  gripSessionLocation: null,
  plankBest: 0,
  plankLast: 0,
  plankStartedAt: null,
  squatActive: false,
  squatBest: 0,
  squatLast: 0,
  squatStartedAt: null,
  squatProgression: null,
  squatSessionLocation: null,
  pullupActive: false,
  pullupBest: 0,
  pullupLast: 0,
  pullupStartedAt: null,
  pullupProgression: null,
  pullupSessionLocation: null,
  dipActive: false,
  dipBest: 0,
  dipLast: 0,
  dipStartedAt: null,
  dipProgression: null,
  dipSessionLocation: null,
  situpActive: false,
  situpBest: 0,
  situpLast: 0,
  situpStartedAt: null,
  situpProgression: null,
  situpSessionLocation: null,
  hollandActive: false,
  hollandBest: 0,
  hollandDifficulty: savedHollandDifficulty(),
  hollandSessionLocation: null,
  chainOfPainActive: false,
  kettlebellActive: false,
  stretchActive: false,
  chainOfPainBest: 0,
  chainOfPainDuration: savedChainOfPainDuration(),
  chainOfPainSessionLocation: null,
  summarySessionId: null,
  summaryBaseCount: 0,
  summaryExtra: 0,
  summaryMultiplier: 1,
  summaryWeightLbs: 0,
  summaryPrAchieved: null,
  summaryDurationMs: null,
  chasePrepared: null,
  chasePlan: null,
  chaseProgress: null,
  chasePreviousLead: 0,
  chaseNextShoutAt: 0,
  chaseMultiplier: 1,
  summaryChaseResult: null,
  summaryRoadtripConquests: [],
  roadtripPeriod: ["day", "week", "month", "quarter", "year", "all"].includes(localStorage.getItem(LS.roadtripPeriod)) ? localStorage.getItem(LS.roadtripPeriod) : "week",
  // Derived from the map drill-down: country (world) → city → neighborhood.
  roadtripTier: "country",
  roadtripTerritories: [],
  roadtripDetailId: null,
  recapQueue: [],
  recapTabs: [],
  recapTabIndex: 0,
  recapGroupPayload: null,
  compareUser: "",
  // null means "A side is whoever's device this is" (the normal tap-to-compare
  // path). A shared #compare=A|B link that names someone other than the
  // current device's user sets this explicitly so both sides show the named
  // people instead of "me vs. X" — see openUserCompareFromLink.
  compareUserA: null,
  compareMode: "all",
  comparePeriod: "week",
  sessionDetailSession: null,
  sessionDetailOrigin: "screen-dashboard",
  createGoalType: "individual",
  // A brand-new device is willing to refresh only if the browser already has
  // permission. An explicit Clear stores `unknown`, which disables that refresh.
  deviceLocationProfile: normalizeDeviceLocationProfile(jsonStorage.read(LS.deviceLocation, { mode: "automatic", location: null })),
  sessionLocation: null,
  plankSessionLocation: null,
  horseGame: null,
  horseWord: "HORSE",
  horseSessionType: "live",
  horseTimeLimit: "48h",
  horseSetupPlayers: [],
  horseLetterEvent: null,
  towGame: null,
  towTarget: 300,
  towRounds: 5,
  towSessionType: "live",
  towMaxPlayers: 4,
  towDeathMatch: false,
  towSetupTeams: { a: [], b: [] },
  towTeamNames: { a: "", b: "" },
  towBurstEvent: null,
};
let summaryReconcileTimer = null;

const TRACE_MAX_SAMPLES = 4000; // ~2 min at 30 fps

const repState = {
  counter: null,
  phase: "up",
  count: 0,
  smoothedRatio: null,
  lastSeenAt: 0,
  lastRepSpokenAt: 0,
  paused: false,
  lastCheerAtCount: 0,
  recordBroken: false,
  ladderRecordSpoken: false,
  // Classic pushup Ghost mode races the most recent pushup result before
  // switching back to the existing personal-best chase.
  ghostActive: false,
  ghostPassed: false,
  nextGhostCueAt: 0,
  trace: [],
};

const plankState = {
  seconds: 0,
  lastCheerAtSecond: 0,
  intervalId: null,
  recordBroken: false,
  // Ghost mode: races the last session before switching to the best-record
  // race (see updatePlankThermometer / updatePlankHighscoreMessage).
  ghostActive: false,
  ghostPassed: false,
  nextGhostCueAt: 0,
};

// Sampling window used for each of the 2-tap calibration steps.
// Auto-warmup keeps sampling until it's seen a real stand->squat swing, but
// won't trust a lucky couple of early frames — needs both a minimum time
// and a minimum sample count before it'll even check.
const SQUAT_WARMUP_MIN_MS = 1200;
const SQUAT_WARMUP_MIN_SAMPLES = 10;
// Bound the sample buffer (~10s at ~30fps) so a slow-to-move boy doesn't
// grow it unbounded; percentile only needs a recent window anyway.
const SQUAT_WARMUP_MAX_SAMPLES = 300;
const SQUAT_WARMUP_HINT_MS = 8000;
// Setting the phone down (propping it against something) is often a
// stand->crouch->stand motion indistinguishable from a real squat. Ignore
// samples for this long after warmup starts so setup motion can't seed
// calibration or get replayed as a counted rep once counting begins.
const SQUAT_SETUP_GRACE_MS = 2500;

const squatState = {
  counter: null,
  phase: "up",
  count: 0,
  lastSeenAt: 0,
  lastRepSpokenAt: 0,
  paused: false,
  lastCheerAtCount: 0,
  recordBroken: false,
  // Ghost mode: races the last session before switching to the best-record
  // race (see updateSquatThermometer / updateSquatHighscoreMessage).
  ghostActive: false,
  ghostPassed: false,
  nextGhostCueAt: 0,
  // "idle" | "warmup" | "counting" — read by the shared camera controller's
  // onDetection to decide what to do with each frame.
  stage: "idle",
  calSamples: [],
  warmupStartedAt: 0,
  down: DEFAULT_DOWN,
  up: DEFAULT_UP,
  // Extend-arms, clap, pause, clap-again gesture that ends the session
  // hands-free — only watched while standing at rest between reps.
  clapGesture: null,
  clapBannerShown: false,
};

const PULLUP_WARMUP_MIN_MS = 1200;
const PULLUP_WARMUP_MIN_SAMPLES = 12;
const PULLUP_WARMUP_MAX_SAMPLES = 360;
const PULLUP_WARMUP_HINT_MS = 9000;

const DIP_WARMUP_MIN_MS = 1200;
const DIP_WARMUP_MIN_SAMPLES = 12;
const DIP_WARMUP_MAX_SAMPLES = 360;
const DIP_WARMUP_HINT_MS = 9000;

const dipState = {
  counter: null,
  count: 0,
  phase: "waiting-for-top",
  stage: "idle", // idle | warmup | counting | manual
  calSamples: [],
  warmupStartedAt: 0,
  thresholds: null,
  lastSeenAt: 0,
  paused: false,
  lastRepSpokenAt: 0,
  lastCheerAtCount: 0,
  recordBroken: false,
  ghostActive: false,
  ghostPassed: false,
  nextGhostCueAt: 0,
};

const pullupState = {
  counter: null,
  count: 0,
  phase: "waiting-for-hang",
  stage: "idle",
  calSamples: [],
  warmupStartedAt: 0,
  thresholds: null,
  lastSeenAt: 0,
  paused: false,
  lastRepSpokenAt: 0,
  lastCheerAtCount: 0,
  recordBroken: false,
  // Ghost mode: races the last session before switching to the best-record
  // race (see updatePullupThermometer / updatePullupHighscoreMessage).
  ghostActive: false,
  ghostPassed: false,
  nextGhostCueAt: 0,
};

// Same shape as the squat warmup constants — see docs/situp-mode-plan.md.
const SITUP_WARMUP_MIN_MS = 1200;
const SITUP_WARMUP_MIN_SAMPLES = 10;
const SITUP_WARMUP_MAX_SAMPLES = 300;
const SITUP_WARMUP_HINT_MS = 8000;

const situpState = {
  counter: null,
  phase: "up",
  count: 0,
  lastRepSpokenAt: 0,
  lastCheerAtCount: 0,
  recordBroken: false,
  // Ghost mode: races the last session before switching to the best-record
  // race (see updateSitupThermometer / updateSitupHighscoreMessage).
  ghostActive: false,
  ghostPassed: false,
  nextGhostCueAt: 0,
  // "idle" | "warmup" | "counting" — read by the shared camera controller's
  // onDetection/onNoDetection to decide what to do with each frame.
  stage: "idle",
  calSamples: [],
  warmupStartedAt: 0,
  down: DEFAULT_DOWN,
  up: DEFAULT_UP,
  // situpFrameRatio's caller-owned { lastRatio, lostSinceMs } tracking for
  // the face-dropout clamp/debounce — reset at the start of every warmup.
  dropoutTrack: {},
};

function getThresholdDown() {
  const v = parseFloat(localStorage.getItem(LS.thresholdDown));
  return Number.isFinite(v) ? v : DEFAULT_DOWN;
}
function getThresholdUp() {
  const v = parseFloat(localStorage.getItem(LS.thresholdUp));
  return Number.isFinite(v) ? v : DEFAULT_UP;
}

// ------------------- screen navigation -------------------

function renderStreakBadge() {
  const el = $("streak-badge");
  if (!state.currentUser) {
    el.classList.add("hidden");
    return;
  }
  // Kettlebell workouts keep the streak alive too (docs/kettlebell-mode-plan.md).
  const mine = [...indexedSessionsForUser(state.currentUser, "pushups"), ...indexedSessionsForUser(state.currentUser, "kettlebell")];
  const { streak, restDays } = computeStreakCore(mine);
  el.classList.remove("hidden");
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const restDaySavedStreak = restDays.some((d) => d.toDateString() === yesterday.toDateString());
  // Color carries the state (orange active, blue rest-day-saved, grey at 0)
  // instead of extra emoji; the capsule it sits in is shared with Settings.
  el.classList.toggle("streak-badge-rest", streak > 0 && restDaySavedStreak);
  el.classList.toggle("streak-badge-zero", streak === 0);
  el.title = streak > 0 && restDaySavedStreak ? "Rest day used — streak saved!" : "";
  el.innerHTML = `<svg class="streak-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 10.9c2.3-3.3.2-7.8-1-8.9 0 3.4-2.2 5.3-3.7 6.7C5.9 10.1 5 12.3 5 14.3 5 18 8.1 21 12 21s7-3 7-6.7c0-1.7-1.2-4.4-2.3-5.6-2.1 3.4-3.3 3.4-4.7 2.2"/></svg><span class="streak-num">${streak}</span>`;
}

// ------------------- personal goals -------------------

// Per exercise type: which session activity it tracks, its display label/icon,
// the unit its target is entered in (plank sessions store seconds, not reps),
// and the default target to seed each period with the first time it's picked.
const GOAL_TYPE_META = {
  pushups: { activity: "pushups", label: "Pushups", icon: "💪", unit: "reps", defaults: { daily: 50, weekly: 300, monthly: 1200, streak: 30 } },
  planks: { activity: "planks", label: "Planks", icon: "🪵", unit: "seconds", defaults: { daily: 60, weekly: 300, monthly: 1200, streak: 30 } },
  deadhang: { activity: "deadhang", label: "Dead hang", icon: "🙌", unit: "seconds", defaults: { daily: 60, weekly: 300, monthly: 1200, streak: 30 } },
  grip: { activity: "grip", label: "Grip", icon: "✊", unit: "reps", defaults: { daily: 100, weekly: 500, monthly: 2000, streak: 30 } },
  squats: { activity: "squats", label: "Squats", icon: "🦵", unit: "reps", defaults: { daily: 50, weekly: 300, monthly: 1200, streak: 30 } },
  pullups: { activity: "pullups", label: "Pull-ups", icon: "💪", unit: "reps", defaults: { daily: 10, weekly: 50, monthly: 200, streak: 30 } },
  dips: { activity: "dips", label: "Dips", icon: "🤸", unit: "reps", defaults: { daily: 20, weekly: 100, monthly: 400, streak: 30 } },
  situps: { activity: "situps", label: "Crunches", icon: "🙇", unit: "reps", defaults: { daily: 50, weekly: 300, monthly: 1200, streak: 30 } },
};
// Home can only surface a handful of goal thermometers at once, so Settings
// caps how many goal types can be enabled simultaneously.
const MAX_ENABLED_GOALS = 4;
const GOAL_TYPES = Object.keys(GOAL_TYPE_META);
const GOAL_PERIODS = ["daily", "weekly", "monthly", "streak"];
const GOAL_PERIOD_LABELS = { daily: "Daily", weekly: "Weekly", monthly: "Monthly", streak: "Streak" };
const GOAL_PERIOD_SUFFIX = { daily: "daily", weekly: "weekly", monthly: "monthly", streak: "days" };
const GOAL_STEP = { reps: { daily: 5, weekly: 25, monthly: 100, streak: 1 }, seconds: { daily: 15, weekly: 60, monthly: 300, streak: 1 } };
const GOAL_MIN = GOAL_STEP;

function defaultTypeGoal(type) {
  return { enabled: false, period: "daily", target: GOAL_TYPE_META[type].defaults.daily };
}

// Reads a goal set saved before goals were organized per exercise type (it
// used to be a single set of daily/weekly/monthly/streak targets scoped to
// "pushups" or "all exercises") and carries the first one that was enabled
// over to the new Pushups goal, so nobody silently loses a goal they'd set up.
function migrateLegacyPushupGoal(stored) {
  if (!stored || typeof stored.daily !== "object") return null;
  for (const period of GOAL_PERIODS) {
    const g = stored[period];
    if (g?.enabled && g.target) return { enabled: true, period, target: g.target };
  }
  return null;
}

function goalsFor(user) {
  const stored = getCachedData().goals?.[user];
  const legacyPushup = stored && !stored.pushups ? migrateLegacyPushupGoal(stored) : null;
  const result = {};
  for (const type of GOAL_TYPES) {
    const fromStored = stored?.[type];
    result[type] = { ...defaultTypeGoal(type), ...fromStored };
    if (type === "pushups" && !fromStored && legacyPushup) result[type] = { ...defaultTypeGoal(type), ...legacyPushup };
  }
  return result;
}

async function changeUserGoals(name, nextGoals) {
  const cached = getCachedData();
  const previousGoals = cached.goals[name];
  cached.goals = { ...cached.goals, [name]: nextGoals };
  cacheData(cached);
  try {
    await workerSetGoals(name, nextGoals);
  } catch (e) {
    if (!isRetryableError(e)) {
      if (previousGoals) cached.goals[name] = previousGoals;
      else delete cached.goals[name];
      cacheData(cached);
      toast(`Couldn't update goals.`, 4000);
      return false;
    }
    enqueueMutation("goals", { user: name, goals: nextGoals }, `goals:${name}`);
  }
  return true;
}

function sumForPeriodActivity(user, period, activity) {
  const sessions = indexedSessionsForUser(user, activity);
  const periodKey = period === "daily" ? "day" : period === "weekly" ? "week" : "month";
  const start = periodStart(periodKey).getTime();
  return sessions.reduce((sum, s) => (sessionTimestamp(s) >= start ? sum + s.count : sum), 0);
}

// Every enabled, targeted goal across all four types — up to one per type —
// each with its current progress computed, for the start-screen thermometer row.
function activeGoalsFor(user) {
  const goals = goalsFor(user);
  const out = [];
  for (const type of GOAL_TYPES) {
    const g = goals[type];
    if (!g.enabled || !g.target) continue;
    const meta = GOAL_TYPE_META[type];
    const current = g.period === "streak"
      ? computeStreakCore(indexedSessionsForUser(user, meta.activity)).streak
      : sumForPeriodActivity(user, g.period, meta.activity);
    out.push({ type, label: meta.label, unit: meta.unit, period: g.period, current, target: g.target });
  }
  return out;
}

// Tapping an unmet goal on Home should let you jump straight into that
// exercise; tapping one already hit should jump to its leaderboard instead
// — explore-mode ids are singular ("plank"/"squat"/"pullup") while goal
// types and leaderboard mode ids share the plural GOAL_TYPES spelling.
const GOAL_TYPE_EXPLORE_ID = { pushups: "classic", planks: "plank", deadhang: "deadhang", grip: "grip", squats: "squat", pullups: "pullup", dips: "dip", situps: "situp" };

// Split so the render side can force a line break after the number rather
// than letting it wrap wherever the ~90px column happens to run out —
// otherwise "104/100 daily" wraps but "5/50 daily" doesn't, and the row
// looks ragged.
function goalCountParts(goal) {
  const suffix = GOAL_PERIOD_SUFFIX[goal.period];
  const asDuration = goal.unit === "seconds" && goal.period !== "streak";
  const format = (n) => (asDuration ? formatDuration(n * 1000) : formatNumber(n));
  return { number: `${format(goal.current)}/${format(goal.target)}`, suffix };
}

function renderGoalThermometers() {
  const container = $("goal-thermometers");
  if (!state.currentUser) {
    container.classList.add("hidden");
    container.innerHTML = "";
    return;
  }
  const goals = activeGoalsFor(state.currentUser);
  if (!goals.length) {
    container.classList.add("hidden");
    container.innerHTML = "";
    return;
  }
  container.classList.remove("hidden");
  container.innerHTML = goals.map((goal) => {
    const reached = goal.current >= goal.target;
    const pct = Math.min(100, Math.round((goal.current / goal.target) * 100));
    const count = goalCountParts(goal);
    // Reached: amber + moving sheen; unmet: green when keeping pace with the
    // period so far, red when behind (streaks: plain amber).
    const pace = goalPaceStatus(goal);
    const paceClass = reached ? " thermometer-win" : pace ? ` goal-pace-${pace}` : "";
    const paceTitle = pace === "on-track" ? "On track" : pace === "behind" ? "Behind pace" : pace === "reached" ? "Goal reached" : "";
    return `<button type="button" class="goal-thermo" data-goal-type="${goal.type}" data-goal-reached="${reached ? "1" : "0"}"${paceTitle ? ` title="${paceTitle}"` : ""}>
      <div class="thermometer-wrap"><div class="thermometer-track"><div class="thermometer-fill${paceClass}" style="width:${pct}%"></div></div></div>
      <p class="goal-thermo-count">${escapeHtml(count.number)}${count.suffix ? `<br>${escapeHtml(count.suffix)}` : ""}</p>
      <p class="goal-thermo-label">${escapeHtml(goal.label)}</p>
    </button>`;
  }).join("");
}

// Not-yet-met goal -> pre-select that exercise on Home so Start is one tap
// away; already-met goal -> jump to its leaderboard, pre-filtered to it.
$("goal-thermometers").addEventListener("click", (e) => {
  const card = e.target.closest(".goal-thermo");
  if (!card) return;
  const type = card.dataset.goalType;
  if (card.dataset.goalReached === "1") {
    selectLeaderboardMode(type);
    showScreen("screen-dashboard");
  } else {
    openExploreMode(type === "grip" ? gripModeId() : GOAL_TYPE_EXPLORE_ID[type]);
  }
});

// Which bottom tab lights up for a given screen — every screen not listed
// here (workout, summary, challenge detail, etc.) is reached BY tapping a
// tab and doesn't need its own entry.
const TAB_FOR_SCREEN = {
  "screen-user": "btn-nav-home",
  "screen-workout": "btn-nav-home",
  "screen-explore-modes": "btn-nav-home",
  "screen-type-picker": "btn-nav-home",
  "screen-pyramid-setup": "btn-nav-home",
  "screen-horse-setup": "btn-nav-home",
  "screen-horse-join": "btn-nav-home",
  "screen-horse-turn-order": "btn-nav-home",
  "screen-horse-letter": "btn-nav-home",
  "screen-horse-summary": "btn-nav-home",
  "screen-tow-setup": "btn-nav-home",
  "screen-tow-join": "btn-nav-home",
  "screen-tow-match": "btn-nav-home",
  "screen-tow-handoff": "btn-nav-home",
  "screen-tow-burst-complete": "btn-nav-home",
  "screen-tow-summary": "btn-nav-home",
  "screen-modifier-picker": "btn-nav-home",
  "screen-plank-workout": "btn-nav-home",
  "screen-deadhang-workout": "btn-nav-home",
  "screen-grip-workout": "btn-nav-home",
  "screen-plank-unlock": "btn-nav-home",
  "screen-squat-workout": "btn-nav-home",
  "screen-pullup-workout": "btn-nav-home",
  "screen-dip-workout": "btn-nav-home",
  "screen-situp-workout": "btn-nav-home",
  "screen-holland-workout": "btn-nav-home",
  "screen-chainofpain-workout": "btn-nav-home",
  "screen-kettlebell-preview": "btn-nav-home",
  "screen-kettlebell-workout": "btn-nav-home",
  "screen-stretch-preview": "btn-nav-home",
  "screen-stretch-workout": "btn-nav-home",
  "screen-summary": "btn-nav-home",
  "screen-dashboard": "btn-nav-dashboard",
  "screen-user-compare": "btn-nav-dashboard",
  "screen-games": null,
  "screen-trophies": "btn-nav-trophies",
  "screen-challenges": "btn-nav-challenges",
  "screen-challenge-detail": "btn-nav-challenges",
  "screen-challenge-create": "btn-nav-challenges",
  "screen-roadtrip": "btn-nav-roadtrip",
  "screen-roadtrip-detail": "btn-nav-roadtrip",
  "screen-settings": "btn-nav-settings",
  "screen-settings-mysessions": "btn-nav-settings",
  "screen-settings-workout": "btn-nav-settings",
  "screen-settings-appearance": "btn-nav-settings",
  "screen-settings-goals": "btn-nav-settings",
  "screen-settings-goal-edit": "btn-nav-settings",
  "screen-edit-profile": "btn-nav-settings",
  "screen-mode-breakdown": "btn-nav-settings",
  "screen-poker-showcase": "btn-nav-settings",
  "screen-changelog": "btn-nav-settings",
  "screen-settings-groups": "btn-nav-settings",
  "screen-group-detail": "btn-nav-settings",
};

// Header and tab bar always minimize/hide together — an active rep-counting
// or plank session flips this directly (mid-session, no showScreen() call),
// while every other transition goes through showScreen() below.
function setChromeMinimized(minimized) {
  $("app-header").classList.toggle("minimized", minimized);
  $("tab-bar").classList.toggle("hidden", minimized);
}

// Slides the glass tab bar's inner pill under the active tab; hidden when no
// tab is active. `instant` skips the slide (first paint, resize).
function syncTabIndicator(instant = false) {
  const indicator = $("tab-indicator");
  const active = document.querySelector("#tab-bar .tab-item.active");
  indicator.style.opacity = active ? "1" : "0";
  if (!active) return;
  indicator.classList.toggle("no-anim", instant || !indicator.style.width);
  indicator.style.width = `${active.offsetWidth}px`;
  indicator.style.transform = `translateX(${active.offsetLeft}px)`;
}
window.addEventListener("resize", () => syncTabIndicator(true));

// Drill-in screens keep their in-page back link (hidden by CSS, and still
// the one place its click handler lives); the header swaps "Bonanza" for a
// "‹ Parent" button that just forwards the tap to it.
function activeInPageBack() {
  return document.querySelector(".screen.active .challenge-detail-back");
}
function syncHeaderBack() {
  const inPage = activeInPageBack();
  $("brand-wrap").classList.toggle("hidden", !!inPage);
  $("brand-wrap").classList.toggle("groups-on", groupsOn() && !!state.currentUser);
  document.querySelector('[data-settings-category="groups"]').classList.toggle("hidden", !groupsOn());
  $("btn-header-back").classList.toggle("hidden", !inPage);
  if (inPage) $("header-back-label").textContent = inPage.textContent.replace(/^←\s*/, "");
}
$("btn-header-back").addEventListener("click", () => activeInPageBack()?.click());

function showScreen(id) {
  // The Settings capture-test camera has no place to keep running once the
  // screen it's shown on goes away.
  if (id !== "screen-settings-workout" && squatTraceState.running) stopSquatCaptureTest();
  if (id !== "screen-settings-workout" && situpTraceState.running) stopSitupCaptureTest();
  // Fresh summary starts with the extra actions tucked away; coming back from
  // Review keeps whatever the user left open.
  if (id === "screen-summary" && state.screen !== "screen-summary" && state.screen !== "screen-session-detail") setSummaryMoreOpen(false);
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  $(id).classList.add("active");
  state.screen = id;
  const minimized = (id === "screen-workout" && state.workoutActive) ||
    (id === "screen-plank-workout" && state.plankActive) ||
    (id === "screen-deadhang-workout" && state.deadhangActive) ||
    (id === "screen-grip-workout" && state.gripActive) ||
    (id === "screen-squat-workout" && state.squatActive) ||
    (id === "screen-pullup-workout" && state.pullupActive) ||
    (id === "screen-dip-workout" && state.dipActive) ||
    (id === "screen-situp-workout" && state.situpActive) ||
    (id === "screen-holland-workout" && state.hollandActive) ||
    (id === "screen-chainofpain-workout" && state.chainOfPainActive) ||
    (id === "screen-kettlebell-workout" && state.kettlebellActive) ||
    (id === "screen-stretch-workout" && state.stretchActive);
  setChromeMinimized(minimized);
  syncHeaderBack();
  const activeTab = id === "screen-session-detail" ? TAB_FOR_SCREEN[state.sessionDetailOrigin] : TAB_FOR_SCREEN[id];
  document.querySelectorAll("#tab-bar .tab-item").forEach((btn) => {
    btn.classList.toggle("active", btn.id === activeTab);
    if (btn.id === activeTab) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });
  syncTabIndicator();
  syncAccessibilityState();
  renderStreakBadge();
  renderGoalThermometers();
  renderGamesNavDot();

  if (id === "screen-user") {
    userSelectionExpanded = false;
    userCreationOpen = false;
    renderUserList();
  }
  if (id === "screen-summary" && state.lastSessionType !== "holland") {
    $("summary-holland-result")?.classList.add("hidden");
  }
  if (id === "screen-summary" && state.lastSessionType !== "chainofpain") {
    $("summary-chainofpain-result")?.classList.add("hidden");
  }
  if (id === "screen-summary" && state.lastSessionType !== "pulse") {
    $("summary-pulse-result")?.classList.add("hidden");
    $("summary-count")?.classList.remove("hidden");
  }
  if (id === "screen-summary" && state.lastSessionType !== "cock") {
    $("summary-cock-result")?.classList.add("hidden");
  }
  if (id === "screen-summary" && state.lastSessionType !== "pushup") {
    $("summary-pace-note")?.classList.add("hidden");
  }
  if (id === "screen-dashboard") renderDashboard();
  if (id === "screen-session-detail") renderSessionDetail();
  if (id === "screen-summary") {
    // Type/Mode actions show the current selection's own stroke icon.
    $("summary-type-icon").innerHTML = typeIconHTML(state.homeType);
    $("summary-mode-icon").innerHTML = modeIconHTML(state.homeMode) || modeIconHTML("classic");
    // No mode choice for single-exercise types, so no Mode action either.
    $("btn-summary-different-mode").classList.toggle("hidden", SINGLE_MODE_TYPES.has(state.homeType));
  }
  if (id === "screen-games") repaintAfterBackgroundRefresh(id, renderGamesScreen);
  if (id === "screen-trophies") {
    trophyCaseUser = state.currentUser;
    repaintAfterBackgroundRefresh(id, renderTrophiesScreen);
  }
  if (id === "screen-summary" || id === "screen-horse-summary" || id === "screen-tow-summary") checkTrophyUnlocks();
  if (id === "screen-challenges") renderChallengesScreen();
  if (id === "screen-roadtrip") {
    applyRoadtripStartingCountry();
    repaintAfterBackgroundRefresh(id, renderRoadtrip);
  }
  if (id === "screen-roadtrip-detail") repaintAfterBackgroundRefresh(id, renderRoadtripDetail);
  if (id === "screen-settings" || id === "screen-settings-mysessions" ||
    id === "screen-settings-workout" || id === "screen-settings-appearance" || id === "screen-settings-goals") {
    renderSettings();
    repaintIfRefreshed(id, () => {
      renderSettingsCategoryValues();
      renderMySessions();
      if (id === "screen-settings-goals") renderGoalsSettingsScreen();
    });
  }
  if (id === "screen-settings-goals") renderGoalsSettingsScreen();
  if (id === "screen-settings-groups") repaintAfterBackgroundRefresh(id, renderSettingsGroups);
  if (id === "screen-group-detail") repaintAfterBackgroundRefresh(id, renderGroupDetail);
  if (id === "screen-settings-goal-edit") renderGoalEditScreen();
  if (id === "screen-explore-modes") renderExploreModesScreen();
  if (id === "screen-workout" && !state.workoutActive) {
    // Warm the face detector the moment this idle screen appears rather than
    // waiting for the Start tap — ensureDetector() caches its result, so by
    // the time startWorkout() calls it again, it usually resolves instantly
    // instead of showing "Loading face detector…" for the first time here.
    camera.ensureDetector().catch(() => {});
    $("workout-username").textContent = state.currentUser || "Friend";
    setAvatarEl($("workout-avatar"), state.currentAvatar, "2rem");
    renderWeightedQuickToggle();
    renderWorkoutInstructionLine();
    renderGoalThermometers();
    renderDeviceLocation();
    // Fresh Home visits restore the last Type + Mode picked on this device;
    // arriving with a pushup mode pre-selected (openPushupModeFromExplore,
    // Pulse/Cock start) keeps that mode exactly once.
    if (preserveNextModeSelection) {
      state.homeType = "pushups";
      state.homeMode = state.pushupMode;
    } else {
      restoreHomeSelection();
    }
    preserveNextModeSelection = false;
    warmTrackerForHomeType(state.homeType);
    preloadBodyTrackerIfUsed();
    scheduleBodyTrackerPrefetch();
    renderPushupModePicker();
    renderModifierSlot();
    syncHomePagerHeight();
    renderFeedBadge();
    if (homePage === 1) renderHomeFeed();
    repaintIfRefreshed(id, () => {
      renderGoalThermometers();
      renderStreakBadge();
      refreshHomeFeed();
    });
  }
  if (id === "screen-plank-workout" && !state.plankActive) {
    $("plank-username").textContent = state.currentUser || "Friend";
    setAvatarEl($("plank-avatar"), state.currentAvatar, "2rem");
  }
  if (id === "screen-grip-workout" && !state.gripActive) renderGripIdle();
  if (id === "screen-deadhang-workout" && !state.deadhangActive) {
    renderDeadhangIdle();
    if (savedDeadhangTiming() === "camera") deadhangCamera.ensureDetector().catch(() => {});
  }
  if (id === "screen-squat-workout" && !state.squatActive) {
    squatCamera.ensureDetector().catch(() => {});
    $("squat-username").textContent = state.currentUser || "Friend";
    setAvatarEl($("squat-avatar"), state.currentAvatar, "2rem");
    renderSquatWeightedControls();
  }
  if (id === "screen-pullup-workout" && !state.pullupActive) {
    pullupCamera.ensureDetector().catch(() => {});
    $("pullup-username").textContent = state.currentUser || "Friend";
    setAvatarEl($("pullup-avatar"), state.currentAvatar, "2rem");
  }
  if (id === "screen-dip-workout" && !state.dipActive) {
    dipCamera.ensureDetector().catch(() => {});
    $("dip-username").textContent = state.currentUser || "Friend";
    setAvatarEl($("dip-avatar"), state.currentAvatar, "2rem");
  }
  if (id === "screen-situp-workout" && !state.situpActive) {
    situpCamera.ensureDetector().catch(() => {});
    $("situp-username").textContent = state.currentUser || "Friend";
    setAvatarEl($("situp-avatar"), state.currentAvatar, "2rem");
  }
  if (id === "screen-holland-workout" && !state.hollandActive) {
    $("holland-username").textContent = state.currentUser || "Friend";
    setAvatarEl($("holland-avatar"), state.currentAvatar, "2rem");
    renderHollandIdle();
  }
  if (id === "screen-chainofpain-workout" && !state.chainOfPainActive) {
    $("chainofpain-username").textContent = state.currentUser || "Friend";
    setAvatarEl($("chainofpain-avatar"), state.currentAvatar, "2rem");
    renderChainOfPainIdle();
  }
}

function guardLeaveWorkout(next) {
  if (state.screen === "screen-workout" && state.workoutActive) {
    const ok = confirm("Leave this workout? Your in-progress reps won't be saved.");
    if (!ok) return;
    stopWorkoutHard();
  } else if (state.screen === "screen-plank-workout" && state.plankActive) {
    const ok = confirm("Leave this plank? Your in-progress time won't be saved.");
    if (!ok) return;
    stopPlankHard();
  } else if (state.screen === "screen-grip-workout" && state.gripActive) {
    const ok = confirm("Leave this grip set? It won't be saved.");
    if (!ok) return;
    stopGripHard();
  } else if (state.screen === "screen-deadhang-workout" && state.deadhangActive) {
    const ok = confirm("Leave this dead hang? Your in-progress time won't be saved.");
    if (!ok) return;
    stopDeadhangHard();
  } else if (state.screen === "screen-squat-workout" && state.squatActive) {
    const ok = confirm("Leave this squat set? Your in-progress reps won't be saved.");
    if (!ok) return;
    stopSquatHard();
  } else if (state.screen === "screen-pullup-workout" && state.pullupActive) {
    const ok = confirm("Leave this pull-up set? Your in-progress reps won't be saved.");
    if (!ok) return;
    stopPullupHard();
  } else if (state.screen === "screen-dip-workout" && state.dipActive) {
    const ok = confirm("Leave this dip set? Your in-progress reps won't be saved.");
    if (!ok) return;
    stopDipHard();
  } else if (state.screen === "screen-situp-workout" && state.situpActive) {
    const ok = confirm("Leave this crunch set? Your in-progress reps won't be saved.");
    if (!ok) return;
    stopSitupHard();
  } else if (state.screen === "screen-holland-workout" && state.hollandActive) {
    const ok = confirm("Leave this Holland workout? Your in-progress circuit won't be saved.");
    if (!ok) return;
    stopHollandHard();
  } else if (state.screen === "screen-chainofpain-workout" && state.chainOfPainActive) {
    const ok = confirm("Leave this Chain of Pain workout? Your in-progress circuit won't be saved.");
    if (!ok) return;
    stopChainOfPainHard();
  } else if (state.screen === "screen-kettlebell-workout" && state.kettlebellActive) {
    const ok = confirm("Leave this kettlebell workout? Your in-progress sets won't be saved.");
    if (!ok) return;
    stopKettlebellHard();
  } else if (state.screen === "screen-stretch-workout" && state.stretchActive) {
    const ok = confirm("Leave this stretch routine? Your in-progress time won't be saved.");
    if (!ok) return;
    stopStretchHard();
  }
  next();
}

// Board's scope dropdown (header, beside share): each of my groups, All
// players, and Just me. A group / All players paint the shared "boys" view
// filtered to that pool; Just me is the personal view. Board-only — it never
// changes the app-wide active group (docs/groups-plan.md).
function boardScopeOptions() {
  if (!groupsOn()) {
    return [
      { mode: "boys", scope: "all", label: "Boys Bonanza" },
      { mode: "mine", scope: "me", label: "My Bonanza" },
    ];
  }
  return [
    ...myGroups().map((g) => ({ mode: "boys", scope: g.id, label: g.name })),
    { mode: "boys", scope: "all", label: "All players" },
    { mode: "mine", scope: "me", label: "Just me" },
  ];
}

function boardScopeLabel() {
  if (state.bonanzaMode === "mine") return groupsOn() ? "Just me" : "My Bonanza";
  return boardScopeOptions().find((o) => o.scope === state.boardScope)?.label || "All players";
}

function syncBonanzaModeControl() {
  const mode = state.bonanzaMode;
  const current = mode === "mine" ? "me" : state.boardScope;
  $("bonanza-mode-menu").innerHTML = boardScopeOptions().map((o) => {
    const selected = o.scope === current;
    return `<button type="button" class="leaderboard-mode-option${selected ? " selected" : ""}" role="option" aria-selected="${selected}" data-mode="${o.mode}" data-scope="${escapeHtml(o.scope)}"><span>${escapeHtml(o.label)}</span><span class="leaderboard-mode-check" aria-hidden="true">✓</span></button>`;
  }).join("");
  $("bonanza-mode-label").textContent = boardScopeLabel();
  $("boys-bonanza-view").classList.toggle("hidden", mode !== "boys");
  $("my-bonanza-view").classList.toggle("hidden", mode !== "mine");
}

// The pool every Board surface reads (state.lastSessions): the selected
// group's members, or everyone for All players / Just me (which filters to
// the viewer itself downstream).
function applyBoardScope() {
  const names = state.bonanzaMode === "boys" ? scopeUserNames(state.boardScope, { groups: allGroups(), user: state.currentUser }) : null;
  const all = state.boardSessionsAll || [];
  state.lastSessions = names ? all.filter((s) => names.has(s.user)) : all;
}

function setBonanzaModeMenuOpen(open) {
  $("bonanza-mode-trigger").setAttribute("aria-expanded", String(open));
  $("bonanza-mode-menu").classList.toggle("hidden", !open);
}

function goToDashboard(mode) {
  state.bonanzaMode = mode;
  state.boardScope = activeGroupId() || "all";
  syncBonanzaModeControl();
  showScreen("screen-dashboard");
}

function goHome() {
  showScreen(state.currentUser ? "screen-workout" : "screen-user");
}
// ------------------- groups (docs/groups-plan.md) -------------------

// Off until the Worker reports the 0009 migration has run — until then every
// group surface falls back to exactly today's behavior.
function groupsOn() {
  return getCachedData().groupsEnabled === true;
}

function allGroups() {
  return groupsOn() ? getCachedData().groups : [];
}

function myGroups() {
  return groupsForUser(allGroups(), state.currentUser);
}

function activeGroupId() {
  const stored = jsonStorage.read(LS.activeGroups, {})[state.currentUser];
  return resolveActiveGroupId(allGroups(), state.currentUser, stored);
}

function activeGroup() {
  const id = activeGroupId();
  return allGroups().find((g) => g.id === id) || null;
}

function setActiveGroup(id) {
  const map = jsonStorage.read(LS.activeGroups, {});
  map[state.currentUser] = id;
  jsonStorage.write(LS.activeGroups, map);
  rerenderGroupScopedScreen();
}

// The Board/Challenges/Games each read the active group when they render, so
// switching just repaints whichever of them is showing.
function rerenderGroupScopedScreen() {
  if (["screen-dashboard", "screen-games", "screen-challenges", "screen-settings-groups", "screen-group-detail"].includes(state.screen)) {
    showScreen(state.screen);
  }
}

function upsertLocalGroup(group, removedId = null) {
  const cached = getCachedData();
  cached.groups = cached.groups.filter((g) => g.id !== (group?.id || removedId));
  if (group) cached.groups.push(group);
  cacheData(cached);
}

async function runGroupAction(payload, { failMessage = "Couldn't reach the server — try again." } = {}) {
  try {
    const { group } = await workerGroupAction({ user: state.currentUser, ...payload });
    upsertLocalGroup(group, payload.groupId);
    return group;
  } catch (e) {
    toast(e?.status === 400 && e.message ? e.message.charAt(0).toUpperCase() + e.message.slice(1) : failMessage, 3600);
    return undefined;
  }
}

function groupInviteUrl(group) {
  return `${location.origin}${location.pathname}#join=${encodeURIComponent(group.inviteCode)}`;
}

async function shareGroupInvite(group) {
  const url = groupInviteUrl(group);
  const text = `Join ${group.name} on Bonanza — code ${group.inviteCode}`;
  if (navigator.share) {
    try { await navigator.share({ title: group.name, text: `${text}\n\n${url}` }); } catch (e) { /* cancelled */ }
    return;
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    toast("Invite copied — paste it in the group chat!");
  } catch (e) {
    toast(`Invite code: ${group.inviteCode}`, 5000);
  }
}

function setGroupMenuOpen(open) {
  $("group-menu").classList.toggle("hidden", !open);
  $("btn-home").setAttribute("aria-expanded", String(open));
  if (!open) return;
  const activeId = activeGroupId();
  const groups = myGroups();
  $("group-menu").innerHTML = `
    ${groups.map((g) => `<button type="button" class="leaderboard-mode-option${g.id === activeId ? " selected" : ""}" role="menuitemradio" aria-checked="${g.id === activeId}" data-group-switch="${escapeHtml(g.id)}"><span>${escapeHtml(g.name)}</span><span class="leaderboard-mode-check" aria-hidden="true">✓</span></button>`).join("")}
    ${groups.length ? '<div class="group-menu-divider"></div>' : '<p class="group-menu-empty">Playing solo — no group yet.</p>'}
    <button type="button" class="leaderboard-mode-option" role="menuitem" data-group-manage="1"><span>${groups.length ? "Manage groups" : "Create or join a group"}</span></button>`;
}

$("btn-home").addEventListener("click", (e) => {
  e.stopPropagation();
  if (!state.currentUser || !groupsOn()) return guardLeaveWorkout(goHome);
  setGroupMenuOpen($("group-menu").classList.contains("hidden"));
});
$("group-menu").addEventListener("click", (e) => {
  e.stopPropagation();
  const option = e.target.closest(".leaderboard-mode-option");
  if (!option) return;
  setGroupMenuOpen(false);
  if (option.dataset.groupSwitch) {
    setActiveGroup(option.dataset.groupSwitch);
    toast(`Switched to ${allGroups().find((g) => g.id === option.dataset.groupSwitch)?.name || "group"}`);
  } else if (option.dataset.groupManage) {
    guardLeaveWorkout(() => showScreen("screen-settings-groups"));
  }
});
document.addEventListener("click", () => {
  if (!$("group-menu").classList.contains("hidden")) setGroupMenuOpen(false);
});

function renderSettingsGroups() {
  const activeId = activeGroupId();
  const groups = myGroups();
  $("groups-list").innerHTML = groups.length
    ? groups.map((g) => {
      const meta = `${g.members.length} ${g.members.length === 1 ? "member" : "members"}${isGroupAdmin(g, state.currentUser) ? " · Admin" : ""}`;
      return `<button type="button" class="settings-category-row" data-group-open="${escapeHtml(g.id)}">
          <span class="settings-category-title">${escapeHtml(g.name)}${g.id === activeId ? ' <span class="group-active-tag">Active</span>' : ""}</span>
          <span class="settings-category-value">${meta}</span>
          <span class="settings-category-chevron" aria-hidden="true">›</span>
        </button>`;
    }).join("")
    : `<p class="screen-sub groups-empty">You're playing solo. Create a group or join one with an invite code.</p>`;
  $("group-create-form").classList.add("hidden");
  $("group-join-form").classList.add("hidden");
}

function renderGroupDetail() {
  const group = allGroups().find((g) => g.id === state.groupDetailId);
  if (!group || !group.members.some((m) => m.name === state.currentUser)) {
    showScreen("screen-settings-groups");
    return;
  }
  const admin = isGroupAdmin(group, state.currentUser);
  const isActive = group.id === activeGroupId();
  $("group-detail-title").textContent = group.name;
  $("group-detail-sub").textContent = `${group.members.length} ${group.members.length === 1 ? "member" : "members"}${isActive ? " · Active group" : ""}`;
  $("btn-group-make-active").classList.toggle("hidden", isActive);
  $("group-invite-code").textContent = group.inviteCode;
  $("group-member-list").innerHTML = group.members.map((m) => {
    const isSelf = m.name === state.currentUser;
    const tag = m.role === "admin" ? '<span class="horse-player-tag">Admin</span>' : "";
    const manage = admin && !isSelf
      ? `<button type="button" class="icon-btn group-member-more" data-group-member="${escapeHtml(m.name)}" aria-label="Manage ${escapeHtml(m.name)}">⋯</button>`
      : "";
    return `<div class="tier1-row horse-player-row${isSelf ? " horse-row-active" : ""}">
        <span class="avatar-circle horse-avatar" data-avatar="${avatarForUser(m.name).id}"></span>
        <span class="horse-player-name">${escapeHtml(m.name)}</span>
        ${tag}${manage}
      </div>`;
  }).join("");
  $("group-member-list").querySelectorAll(".horse-avatar").forEach((el) => setAvatarEl(el, el.dataset.avatar));
  $("btn-group-rename").classList.toggle("hidden", !admin);
  $("btn-group-delete").classList.toggle("hidden", !admin);
}

function openGroupDetail(id) {
  state.groupDetailId = id;
  showScreen("screen-group-detail");
}

$("btn-settings-groups-back").addEventListener("click", () => showScreen("screen-settings"));
$("btn-group-detail-back").addEventListener("click", () => showScreen("screen-settings-groups"));
$("groups-list").addEventListener("click", (e) => {
  const row = e.target.closest("[data-group-open]");
  if (row) openGroupDetail(row.dataset.groupOpen);
});
$("btn-group-create-open").addEventListener("click", () => {
  $("group-join-form").classList.add("hidden");
  $("group-create-form").classList.toggle("hidden");
  if (!$("group-create-form").classList.contains("hidden")) $("group-create-name").focus();
});
$("btn-group-join-open").addEventListener("click", () => {
  $("group-create-form").classList.add("hidden");
  $("group-join-form").classList.toggle("hidden");
  if (!$("group-join-form").classList.contains("hidden")) $("group-join-code").focus();
});
$("group-create-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("group-create-name").value.trim();
  if (!name) return;
  const group = await runGroupAction({ action: "create", name });
  if (!group) return;
  $("group-create-name").value = "";
  setActiveGroup(group.id);
  openGroupDetail(group.id);
});
$("group-join-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const code = $("group-join-code").value.trim().toUpperCase();
  if (!code) return;
  await joinGroupByCode(code);
});

// The code is parked in localStorage as soon as it's seen: a first visit's
// service-worker takeover reloads the page, and the hash is gone by then.
function groupJoinLinkCode() {
  const fromHash = location.hash.match(/^#join=([A-Za-z0-9]{6})$/)?.[1]?.toUpperCase();
  if (fromHash) {
    localStorage.setItem(LS.pendingJoin, fromHash);
    history.replaceState(null, "", location.pathname);
  }
  return fromHash || localStorage.getItem(LS.pendingJoin) || null;
}

function clearPendingJoinCode() {
  localStorage.removeItem(LS.pendingJoin);
}

// A group invite link (#join=CODE) for a device that already has a profile:
// already a member → open the group; otherwise confirm, then join.
async function openGroupJoinFromHash() {
  const code = groupJoinLinkCode();
  if (!code || !groupsOn()) return false;
  clearPendingJoinCode();
  const existing = allGroups().find((g) => g.inviteCode === code);
  if (existing?.members.some((m) => m.name === state.currentUser)) {
    openGroupDetail(existing.id);
    return true;
  }
  if (!confirm(`Join ${existing?.name || "this group"} as ${state.currentUser}?`)) return false;
  await joinGroupByCode(code);
  return true;
}

async function joinGroupByCode(code) {
  const group = await runGroupAction({ action: "join", code }, { failMessage: "Couldn't join — check the code and your connection." });
  if (!group) return null;
  $("group-join-code").value = "";
  setActiveGroup(group.id);
  toast(`Joined ${group.name}`);
  openGroupDetail(group.id);
  return group;
}

// New device opening a group invite (#join=CODE, no profile yet): tap your
// name if you're already in the group, or create a new player who joins it.
function openGroupClaim(code) {
  const group = allGroups().find((g) => g.inviteCode === code);
  state.pendingJoinCode = code;
  if (!group) {
    showScreen("screen-user");
    return;
  }
  $("group-claim-title").textContent = `Join ${group.name}`;
  const list = $("group-claim-list");
  list.innerHTML = "";
  for (const m of group.members) {
    const btn = userChoiceButton(m.name);
    list.appendChild(btn);
  }
  showScreen("screen-group-claim");
}

$("btn-group-claim-new").addEventListener("click", () => {
  showScreen("screen-user");
  openNewUserForm();
});

function openSettingsGroupsForm(form) {
  showScreen("screen-settings-groups");
  $(form).classList.remove("hidden");
  $(form).querySelector("input").focus();
}
$("btn-onboard-create").addEventListener("click", () => openSettingsGroupsForm("group-create-form"));
$("btn-onboard-join").addEventListener("click", () => openSettingsGroupsForm("group-join-form"));
$("btn-onboard-solo").addEventListener("click", () => showScreen("screen-workout"));

$("btn-group-make-active").addEventListener("click", () => {
  setActiveGroup(state.groupDetailId);
  toast("Active group updated");
});
$("btn-group-share-invite").addEventListener("click", () => {
  const group = allGroups().find((g) => g.id === state.groupDetailId);
  if (group) shareGroupInvite(group);
});
$("btn-group-rename").addEventListener("click", async () => {
  const group = allGroups().find((g) => g.id === state.groupDetailId);
  const name = group && prompt("Rename group", group.name)?.trim();
  if (!name || name === group.name) return;
  if (await runGroupAction({ action: "rename", groupId: group.id, name })) renderGroupDetail();
});
$("btn-group-leave").addEventListener("click", async () => {
  const group = allGroups().find((g) => g.id === state.groupDetailId);
  if (!group || !confirm(`Leave ${group.name}?${group.members.length === 1 ? " You're the last member, so the group will be deleted." : ""}`)) return;
  if (await runGroupAction({ action: "leave", groupId: group.id }) === undefined) return;
  upsertLocalGroup(null, group.id);
  showScreen("screen-settings-groups");
});
$("btn-group-delete").addEventListener("click", async () => {
  const group = allGroups().find((g) => g.id === state.groupDetailId);
  if (!group || !confirm(`Delete ${group.name} for everyone? Members keep their reps; the group's challenges become personal.`)) return;
  if (await runGroupAction({ action: "delete", groupId: group.id }) === undefined) return;
  upsertLocalGroup(null, group.id);
  showScreen("screen-settings-groups");
});
$("group-member-list").addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-group-member]");
  if (!btn) return;
  const group = allGroups().find((g) => g.id === state.groupDetailId);
  const target = btn.dataset.groupMember;
  const member = group?.members.find((m) => m.name === target);
  if (!member) return;
  if (member.role !== "admin" && confirm(`Make ${target} an admin of ${group.name}?`)) {
    if (await runGroupAction({ action: "promote", groupId: group.id, target })) renderGroupDetail();
  } else if (confirm(`Remove ${target} from ${group.name}?`)) {
    if (await runGroupAction({ action: "remove", groupId: group.id, target })) renderGroupDetail();
  }
});
$("btn-nav-home").addEventListener("click", () => guardLeaveWorkout(() => {
  setHomePage(0, { animate: state.screen === "screen-workout" });
  goHome();
}));
$("streak-badge").addEventListener("click", () => guardLeaveWorkout(() => goToDashboard("mine")));
$("btn-nav-challenges").addEventListener("click", () => guardLeaveWorkout(() => showScreen("screen-challenges")));
$("btn-nav-dashboard").addEventListener("click", () => guardLeaveWorkout(() => goToDashboard("boys")));
$("btn-nav-trophies").addEventListener("click", () => guardLeaveWorkout(() => showScreen("screen-trophies")));
$("btn-header-games").addEventListener("click", () => guardLeaveWorkout(() => showScreen("screen-games")));
$("btn-nav-roadtrip").addEventListener("click", () => guardLeaveWorkout(openRoadtrip));
$("btn-header-settings").addEventListener("click", () => guardLeaveWorkout(() => showScreen("screen-settings")));

// ------------------- user select screen -------------------

let userSelectionExpanded = false;
let userCreationOpen = false;
let userCreationReturnExpanded = false;

function userChoiceButton(name, selected = false) {
  const avatar = avatarForUser(name);
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "user-chip" + (selected ? " selected" : "");
  btn.innerHTML = `${avatarCircleHTML(avatar, "1.7rem")}<span>${escapeHtml(name)}</span>`;
  btn.addEventListener("click", () => selectUser(name));
  return btn;
}

function openNewUserForm() {
  userCreationReturnExpanded = userSelectionExpanded;
  userCreationOpen = true;
  renderUserList();
  $("new-user-input").focus();
}

// Profiles picked or created on this device — the seed for the groups-era
// picker (see pickerUserNames). The remembered last user always counts.
function deviceProfiles() {
  const stored = jsonStorage.read(LS.deviceProfiles, []);
  const last = localStorage.getItem(LS.lastUser);
  return [...new Set([...(Array.isArray(stored) ? stored : []), ...(last ? [last] : [])])];
}

function rememberDeviceProfile(name) {
  jsonStorage.write(LS.deviceProfiles, [...new Set([...deviceProfiles(), name])]);
}

function renderUserList() {
  const sessions = getAllSessionsForDisplay();
  const ordered = orderedUserNames(sessions, state.currentUser);
  const names = groupsOn() ? pickerUserNames(ordered, { deviceProfiles: deviceProfiles(), groups: allGroups() }) : ordered;
  const savedLastUser = localStorage.getItem(LS.lastUser) || "";
  const model = userSelectionModel(names, savedLastUser, { expanded: userSelectionExpanded, creating: userCreationOpen });
  if (model.staleRecentUser) {
    localStorage.removeItem(LS.lastUser);
    if (state.currentUser === savedLastUser) state.currentUser = "";
  }
  const list = $("user-list");
  list.innerHTML = "";
  list.classList.toggle("hidden", model.creating);

  if (!model.creating && model.recentUser) {
    list.appendChild(userChoiceButton(model.recentUser, true));
    const moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.className = "user-chip user-more-chip";
    moreBtn.innerHTML = `<span class="dot-grid-icon" aria-hidden="true"></span><span>More</span>`;
    moreBtn.addEventListener("click", () => {
      userSelectionExpanded = true;
      renderUserList();
    });
    list.appendChild(moreBtn);
  }

  if (!model.creating && !names.length) {
    const p = document.createElement("p");
    p.className = "screen-sub";
    p.textContent = groupsOn()
      ? "New here? Create your player — or open an invite link from your group."
      : "No one's flexed yet — be the first!";
    list.appendChild(p);
  }
  if (!model.creating) {
    for (const name of model.visibleUsers) list.appendChild(userChoiceButton(name));
    const newBtn = document.createElement("button");
    newBtn.type = "button";
    newBtn.className = "user-chip new-user-chip centered-user-chip";
    newBtn.innerHTML = `<span class="new-user-plus">＋</span><span>New user</span>`;
    newBtn.addEventListener("click", openNewUserForm);
    list.appendChild(newBtn);
  }

  $("new-user-form").classList.toggle("hidden", !model.creating);
  if (!model.creating) $("new-user-input").value = "";
  populateAvatarSelect();

}

let newUserSelectedAvatar = null;

function populateAvatarSelect() {
  const last = localStorage.getItem(LS.lastAvatar);
  newUserSelectedAvatar = AVATARS.some((a) => a.id === last) ? last : AVATARS[0].id;
  updateAvatarSelectSwatch();
}

function updateAvatarSelectSwatch() {
  const picked = getAvatar(newUserSelectedAvatar);
  const btn = $("new-user-avatar-btn");
  btn.textContent = picked.emoji;
  btn.style.background = picked.bg;
}

$("new-user-avatar-btn").addEventListener("click", () => {
  openAvatarSheet(newUserSelectedAvatar, (id) => {
    newUserSelectedAvatar = id;
    updateAvatarSelectSwatch();
    localStorage.setItem(LS.lastAvatar, id);
  });
});

function selectUser(name, avatarId) {
  const isNew = !!avatarId && !getAllSessionsForDisplay().some((s) => s.user === name);
  state.currentUser = name;
  state.currentAvatar = avatarId || avatarForUser(name).id;
  localStorage.setItem(LS.lastUser, name);
  rememberDeviceProfile(name);
  if (state.pendingJoinCode) {
    const code = state.pendingJoinCode;
    state.pendingJoinCode = null;
    clearPendingJoinCode();
    showScreen("screen-workout");
    if (!myGroups().some((g) => g.inviteCode === code)) joinGroupByCode(code);
    return;
  }
  if (horseLinkGameId()) {
    openHorseGameFromHash();
    return;
  }
  if (towLinkGameId()) {
    openTowGameFromHash();
    return;
  }
  if (isNew && groupsOn() && !myGroups().length) {
    showScreen("screen-group-onboard");
    return;
  }
  showScreen("screen-workout");
}

$("new-user-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("new-user-input").value.trim();
  if (!name) return;
  selectUser(name, newUserSelectedAvatar);
});

// ------------------- device-wide session location -------------------

function persistDeviceLocationProfile(mode, location) {
  state.deviceLocationProfile = normalizeDeviceLocationProfile({ mode, location });
  jsonStorage.write(LS.deviceLocation, state.deviceLocationProfile);
  renderDeviceLocation();
  if (state.screen === "screen-roadtrip") renderRoadtrip();
}

function renderDeviceLocation() {
  const label = formatTerritoryLocation(state.deviceLocationProfile.location);
  $("device-location-label").textContent = label;
  $("location-sheet-current").textContent = label;
}

function currentSessionLocationSnapshot() {
  return snapshotTerritoryLocation(state.deviceLocationProfile.location);
}

function setLocationControlsBusy(busy) {
  $("btn-location-current").disabled = busy;
  $("btn-location-search").disabled = busy;
  $("btn-location-clear").disabled = busy;
  $("btn-location-search-submit").disabled = busy;
}

function resetLocationSearch() {
  $("location-search-form").classList.add("hidden");
  $("location-search-status").textContent = "";
  $("location-search-results").innerHTML = "";
}

function openLocationSheet() {
  renderDeviceLocation();
  resetLocationSearch();
  $("location-sheet-backdrop").classList.remove("hidden");
  $("btn-location-close").focus();
}

function closeLocationSheet() {
  $("location-sheet-backdrop").classList.add("hidden");
  resetLocationSearch();
  if (state.screen === "screen-workout") $("device-location-row").focus();
  else if (state.screen === "screen-roadtrip") $("btn-roadtrip-location").focus();
}

function browserPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Location is not supported on this device."));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 8000,
      maximumAge: 0,
    });
  });
}

function positionErrorMessage(error) {
  if (error?.code === 1) return "Location permission was not granted.";
  if (error?.code === 2) return "Your location could not be determined.";
  if (error?.code === 3) return "Finding your location timed out.";
  return error?.message || "Your location could not be determined.";
}

async function updateFromCurrentLocation({ interactive = false } = {}) {
  if (interactive) {
    setLocationControlsBusy(true);
    $("btn-location-current").textContent = "Finding location…";
  }
  try {
    const position = await browserPosition();
    const payload = await workerResolveLocation({
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracyM: position.coords.accuracy,
    });
    const location = normalizeTerritoryLocation(payload.location);
    if (!location) throw new Error("That location could not be resolved.");
    persistDeviceLocationProfile("automatic", location);
    if (interactive) {
      closeLocationSheet();
      toast(`Location set to ${formatTerritoryLocation(location)}.`);
    }
    return location;
  } catch (error) {
    if (interactive) toast(positionErrorMessage(error), 4000);
    return null;
  } finally {
    if (interactive) {
      setLocationControlsBusy(false);
      $("btn-location-current").textContent = "Use current location";
    }
  }
}

async function refreshAutomaticDeviceLocation() {
  if (state.deviceLocationProfile.mode !== "automatic" || !navigator.permissions?.query) return;
  try {
    const permission = await navigator.permissions.query({ name: "geolocation" });
    if (permission.state === "granted") await updateFromCurrentLocation();
  } catch (e) {
    // Do not call geolocation when permission state cannot be checked: that
    // could trigger an unexpected prompt during app launch.
  }
}

function renderLocationSearchResults(results) {
  const container = $("location-search-results");
  container.innerHTML = "";
  for (const candidate of results) {
    const location = normalizeTerritoryLocation(candidate);
    if (!location) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "location-result";
    button.textContent = formatTerritoryLocation(location);
    button.addEventListener("click", () => {
      persistDeviceLocationProfile("manual", location);
      closeLocationSheet();
      toast(`Location set to ${formatTerritoryLocation(location)}.`);
    });
    container.appendChild(button);
  }
  return container.childElementCount;
}

$("device-location-row").addEventListener("click", openLocationSheet);
$("btn-location-close").addEventListener("click", closeLocationSheet);
$("location-sheet-backdrop").addEventListener("click", (event) => {
  if (event.target === $("location-sheet-backdrop")) closeLocationSheet();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !$("location-sheet-backdrop").classList.contains("hidden")) closeLocationSheet();
});
$("btn-location-current").addEventListener("click", () => updateFromCurrentLocation({ interactive: true }));
$("btn-location-search").addEventListener("click", () => {
  $("location-search-form").classList.remove("hidden");
  $("location-search-input").focus();
});
$("btn-location-clear").addEventListener("click", () => {
  persistDeviceLocationProfile("unknown", null);
  closeLocationSheet();
  toast("Location cleared.");
});
$("location-search-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const query = $("location-search-input").value.trim();
  if (query.length < 2) {
    $("location-search-status").textContent = "Enter at least two characters.";
    return;
  }
  setLocationControlsBusy(true);
  $("location-search-status").textContent = "Searching…";
  $("location-search-results").innerHTML = "";
  try {
    const payload = await workerSearchLocations(query);
    const count = renderLocationSearchResults(Array.isArray(payload.results) ? payload.results : []);
    $("location-search-status").textContent = count ? "Choose the best match." : "No matching locations found.";
  } catch (error) {
    $("location-search-status").textContent = "Location search is unavailable right now.";
  } finally {
    setLocationControlsBusy(false);
  }
});

// ------------------- settings screen -------------------

// Share message tone (docs/share-tone-plan.md). The preview is a real line
// from the share library at the chosen tone; the fixed sample covers the
// moment before the (lazy-loaded) library arrives, or if it can't load.
const SHARE_TONE_SAMPLES = {
  chill: "120 pushups today 💪 Your turn!",
  spicy: "120 pushups. Pay rent in reps, losers.",
  unhinged: "120 pushups and my pecs have filed for independence. Paperwork is sweaty.",
};
const SHARE_TONE_PREVIEW_CASES = [
  [120, { mode: "classic" }],
  [80, { mode: "squat", isSquat: true }],
  [15, { mode: "pullup", isPullup: true }],
  [60, { mode: "situp", isSitup: true }],
  ["2:30", { mode: "plank", isPlank: true }],
];
let shareTonePreviewRequest = 0;

async function renderShareTonePreview() {
  const tone = currentShareTone();
  const request = ++shareTonePreviewRequest;
  const el = $("share-tone-preview");
  if (!el.textContent) el.textContent = SHARE_TONE_SAMPLES[tone];
  try {
    const { pickShareMessage } = workoutShareMessages || await preloadWorkoutShareMessages();
    if (request !== shareTonePreviewRequest) return;
    const [count, ctx] = SHARE_TONE_PREVIEW_CASES[Math.floor(Math.random() * SHARE_TONE_PREVIEW_CASES.length)];
    el.textContent = pickShareMessage(count, ctx);
  } catch (e) {
    el.textContent = SHARE_TONE_SAMPLES[tone];
  }
}

function renderShareToneSetting() {
  const tone = currentShareTone();
  document.querySelectorAll("#share-tone-select [data-share-tone]").forEach((btn) => btn.classList.toggle("active", btn.dataset.shareTone === tone));
  renderShareTonePreview();
}

$("btn-share-tone-shuffle").addEventListener("click", () => renderShareTonePreview());

$("share-tone-select").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-share-tone]");
  if (!btn || !SHARE_TONES.includes(btn.dataset.shareTone)) return;
  localStorage.setItem(SHARE_TONE_KEY, btn.dataset.shareTone);
  renderShareToneSetting();
});

function renderSettings() {
  renderShareToneSetting();
  $("range-down").value = getThresholdDown();
  $("range-up").value = getThresholdUp();
  $("val-down").textContent = getThresholdDown().toFixed(2);
  $("val-up").textContent = getThresholdUp().toFixed(2);
  $("chk-highscore-message").checked = localStorage.getItem(LS.showHighscore) !== "0";
  $("chk-form-tips").checked = localStorage.getItem(LS.showFormTips) === "1";
  $("chk-pace-note").checked = localStorage.getItem(LS.showPaceNote) === "1";
  document.querySelectorAll("[data-recap-opt]").forEach((chk) => { chk.checked = recapOptedIn(chk.dataset.recapOpt); });
  $("chk-ghost-mode").checked = ghostModeEnabled();
  $("chk-sound-enabled").checked = localStorage.getItem(LS.soundEnabled) !== "0";
  renderVoicePresetSelect();
  $("chk-camera-preview").checked = localStorage.getItem(LS.showCameraPreview) === "1";
  $("btn-download-trace").classList.toggle("hidden", !repState.trace.length);
  $("btn-download-squat-trace").classList.toggle("hidden", !squatTraceState.trace.length);
  $("btn-download-situp-trace").classList.toggle("hidden", !situpTraceState.trace.length);
  renderWeightedSettings();
  renderSquatWeightedControls();

  state.mySessionsShown = 10;
  state.mySessionsMode = "all";
  syncMySessionsModeControl();
  renderMySessions();
  renderSettingsCategoryValues();
}

function renderSettingsCategoryValues() {
  setAvatarEl($("settings-profile-avatar"), avatarForUser(state.currentUser).id);
  $("settings-profile-name").textContent = state.currentUser;
  const theme = document.documentElement.getAttribute("data-theme") === "light" ? "Light" : "Dark";
  $("settings-category-appearance-value").textContent = theme;
  const mySessionCount = getAllSessionsForDisplay().filter((s) => s.user === state.currentUser).length;
  $("settings-category-mysessions-value").textContent = `${mySessionCount} ${mySessionCount === 1 ? "session" : "sessions"}`;
  const activeGoalCount = GOAL_TYPES.filter((type) => goalsFor(state.currentUser)[type].enabled).length;
  $("settings-category-goals-value").textContent = activeGoalCount ? `${activeGoalCount} active` : "Off";
  $("settings-category-groups-value").textContent = activeGroup()?.name || "Solo";
  const mine = indexedSessionsForUser(state.currentUser);
  const poker = pokerLifetimeCollection(mine, state.currentUser, sessionTimestamp);
  $("btn-open-poker-showcase").classList.toggle("hidden", !mine.some((s) => s.mode === "poker"));
  $("settings-category-poker-value").textContent = `${poker.collected}/${POKER_COLLECTION_RANKS.length}`;
  $("settings-changelog-dot").classList.toggle("hidden", !unseenChangelogCount(CHANGELOG, localStorage.getItem(LS.changelogSeen)));
}

// ------------------- settings > changelog -------------------

function paintChangelog() {
  const fmt = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  $("changelog-list").innerHTML = changelogGroups(CHANGELOG, localStorage.getItem(LS.changelogSeen)).map((g) => `
    <div class="tier1-eyebrow">${fmt(g.date)}</div>
    <ul class="changelog-group">
      ${g.entries.map((e) => `<li class="changelog-entry${e.unseen ? " changelog-entry-new" : ""}">${escapeHtml(e.text)}</li>`).join("")}
    </ul>
  `).join("");
  if (CHANGELOG.length) localStorage.setItem(LS.changelogSeen, changelogEntryKey(CHANGELOG[0]));
}

$("btn-open-changelog").addEventListener("click", () => {
  showScreen("screen-changelog");
  paintChangelog();
});
$("btn-changelog-back").addEventListener("click", () => showScreen("screen-settings"));

for (const listId of ["settings-category-list", "settings-category-list-app"]) {
  $(listId).addEventListener("click", (e) => {
    const row = e.target.closest(".settings-category-row");
    if (!row || !row.dataset.settingsCategory) return;
    showScreen(`screen-settings-${row.dataset.settingsCategory}`);
  });
}
$("btn-settings-profile-card").addEventListener("click", () => openEditProfile());
$("btn-settings-switch-user").addEventListener("click", () => guardLeaveWorkout(() => showScreen("screen-user")));
$("btn-settings-mysessions-back").addEventListener("click", () => showScreen("screen-settings"));
$("btn-settings-workout-back").addEventListener("click", () => showScreen("screen-settings"));
$("btn-settings-appearance-back").addEventListener("click", () => showScreen("screen-settings"));
$("btn-settings-goals-back").addEventListener("click", () => showScreen("screen-settings"));
$("btn-settings-goal-edit-back").addEventListener("click", () => showScreen("screen-settings-goals"));

// ------------------- settings > personal goals -------------------

let goalEditType = "pushups";

function goalTargetText(type, target, period) {
  const asDuration = GOAL_TYPE_META[type].unit === "seconds" && period !== "streak";
  return asDuration ? formatDuration(target * 1000) : String(target);
}

function goalValueText(type, g) {
  if (!g.enabled) return "Off";
  return `${goalTargetText(type, g.target, g.period)} · ${GOAL_PERIOD_LABELS[g.period]}`;
}

function renderGoalsSettingsScreen() {
  const goals = goalsFor(state.currentUser);
  for (const type of GOAL_TYPES) {
    const g = goals[type];
    const el = $(`goal-value-${type}`);
    el.textContent = goalValueText(type, g);
    el.classList.toggle("settings-category-value-active", g.enabled);
    document.querySelector(`[data-goal-type-toggle="${type}"]`).checked = g.enabled;
  }
}

$("goal-type-list").addEventListener("click", (e) => {
  if (e.target.closest(".goal-type-switch")) return;
  const row = e.target.closest(".goal-type-row");
  if (!row) return;
  goalEditType = row.dataset.goalType;
  showScreen("screen-settings-goal-edit");
});

$("goal-type-list").addEventListener("change", (e) => {
  const toggle = e.target.closest(".goal-type-switch");
  if (!toggle) return;
  const type = toggle.dataset.goalTypeToggle;
  const goals = goalsFor(state.currentUser);
  if (toggle.checked && GOAL_TYPES.filter((t) => goals[t].enabled).length >= MAX_ENABLED_GOALS) {
    toggle.checked = false;
    toast(`You can only track ${MAX_ENABLED_GOALS} goals at once — turn one off first.`, 3000);
    return;
  }
  changeUserGoals(state.currentUser, { ...goals, [type]: { ...goals[type], enabled: toggle.checked } });
  renderGoalsSettingsScreen();
  renderGoalThermometers();
});

function renderGoalEditScreen() {
  const goals = goalsFor(state.currentUser);
  const g = goals[goalEditType];
  const meta = GOAL_TYPE_META[goalEditType];
  $("goal-edit-title").textContent = `${meta.label} goal`;
  $("goal-edit-period-select").querySelectorAll(".segment").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.goalPeriod === g.period);
  });
  $("goal-edit-target-label").textContent = g.period === "streak" ? "Target (days)" : meta.unit === "seconds" ? "Target" : "Target (reps)";
  $("goal-edit-amount").textContent = goalTargetText(goalEditType, g.target, g.period);
  $("goal-edit-amount").dataset.value = g.target;
}

function saveGoalEdit(patch) {
  const goals = goalsFor(state.currentUser);
  const nextGoal = { ...goals[goalEditType], ...patch };
  changeUserGoals(state.currentUser, { ...goals, [goalEditType]: nextGoal });
  renderGoalsSettingsScreen();
  renderGoalThermometers();
}

$("goal-edit-period-select").addEventListener("click", (e) => {
  const btn = e.target.closest(".segment");
  if (!btn) return;
  const period = btn.dataset.goalPeriod;
  const goals = goalsFor(state.currentUser);
  const meta = GOAL_TYPE_META[goalEditType];
  // Switching period swaps in that period's default target rather than
  // keeping e.g. a "300" weekly target as a nonsensical "300" streak-days target.
  const target = goals[goalEditType].period === period ? goals[goalEditType].target : meta.defaults[period];
  saveGoalEdit({ period, target });
  renderGoalEditScreen();
});

$("btn-goal-edit-minus").addEventListener("click", () => {
  const goals = goalsFor(state.currentUser);
  const period = goals[goalEditType].period;
  const unit = GOAL_TYPE_META[goalEditType].unit === "seconds" && period !== "streak" ? "seconds" : "reps";
  const current = Number($("goal-edit-amount").dataset.value) || GOAL_MIN[unit][period];
  const next = Math.max(GOAL_MIN[unit][period], current - GOAL_STEP[unit][period]);
  saveGoalEdit({ target: next });
  renderGoalEditScreen();
});
$("btn-goal-edit-plus").addEventListener("click", () => {
  const goals = goalsFor(state.currentUser);
  const period = goals[goalEditType].period;
  const unit = GOAL_TYPE_META[goalEditType].unit === "seconds" && period !== "streak" ? "seconds" : "reps";
  const current = Number($("goal-edit-amount").dataset.value) || GOAL_MIN[unit][period];
  const next = current + GOAL_STEP[unit][period];
  saveGoalEdit({ target: next });
  renderGoalEditScreen();
});

function renderWeightedSettings() {
  const profile = getWeightedProfile(state.currentUser);
  $("input-bodyweight").value = profile.bodyweightLbs || "";
  $("weight-amount").textContent = String(profile.addedWeightLbs || 0);
  $("chk-weighted-enabled").checked = !!profile.enabled;
  $("chk-weighted-enabled").disabled = !profile.bodyweightLbs;
  updateWeightModifierReadout(profile);
}

function updateWeightModifierReadout(profile) {
  const el = $("weight-modifier-readout");
  el.textContent = weightModifierText(profile, weightedMultiplier(profile));
}

$("input-bodyweight").addEventListener("change", (e) => {
  const profile = getWeightedProfile(state.currentUser);
  const val = Math.max(0, Math.round(Number(e.target.value) || 0));
  profile.bodyweightLbs = val;
  if (!val) profile.enabled = false;
  saveWeightedProfile(state.currentUser, profile);
  renderWeightedSettings();
});

function adjustAddedWeight(delta) {
  const profile = getWeightedProfile(state.currentUser);
  profile.addedWeightLbs = Math.max(0, (profile.addedWeightLbs || 0) + delta);
  saveWeightedProfile(state.currentUser, profile);
  renderWeightedSettings();
}
$("btn-weight-plus").addEventListener("click", () => adjustAddedWeight(5));
$("btn-weight-minus").addEventListener("click", () => adjustAddedWeight(-5));

$("chk-weighted-enabled").addEventListener("change", (e) => {
  const profile = getWeightedProfile(state.currentUser);
  profile.enabled = e.target.checked && !!profile.bodyweightLbs;
  saveWeightedProfile(state.currentUser, profile);
  renderWeightedSettings();
});

// Squat's kettlebell modifier: same multiplier math as pushup's weighted
// mode, but its own added-weight field, and a control both in Settings and
// inline on the Ready-to-squat screen (kept in sync — they share one
// profile). Bodyweight comes from the pushup weighted profile above.
function renderSquatWeightedControls() {
  const bodyweightLbs = getWeightedProfile(state.currentUser).bodyweightLbs || 0;
  const profile = getSquatWeightedProfile(state.currentUser);
  const enabled = !!profile.enabled && bodyweightLbs > 0;
  const readoutText = weightModifierText({ bodyweightLbs, addedWeightLbs: profile.addedWeightLbs || 0 }, getSquatWeightedMultiplierValue());

  $("squat-weight-amount-settings").textContent = String(profile.addedWeightLbs || 0);
  $("chk-squat-weighted-enabled-settings").checked = enabled;
  $("chk-squat-weighted-enabled-settings").disabled = !bodyweightLbs;
  $("squat-weight-modifier-readout").textContent = readoutText;

  // Unlike the pushup quick-toggle, this stays visible even without a
  // bodyweight on file — enabling it just won't scale the score yet
  // (weightedMultiplier returns 1 with no bodyweight), so nothing to hide.
  $("squat-weight-amount").textContent = String(profile.addedWeightLbs || 0);
  $("chk-squat-weighted-enabled").checked = enabled;
  $("chk-squat-weighted-enabled").disabled = !bodyweightLbs;
  $("squat-weight-readout").textContent = readoutText;
}
function getSquatWeightedMultiplierValue() {
  return weightedMultiplier(getSquatWeightedMultiplierProfile(state.currentUser));
}
function adjustSquatAddedWeight(delta) {
  const profile = getSquatWeightedProfile(state.currentUser);
  profile.addedWeightLbs = Math.max(0, (profile.addedWeightLbs || 0) + delta);
  saveSquatWeightedProfile(state.currentUser, profile);
  renderSquatWeightedControls();
}
function setSquatWeightedEnabled(checked) {
  const bodyweightLbs = getWeightedProfile(state.currentUser).bodyweightLbs || 0;
  const profile = getSquatWeightedProfile(state.currentUser);
  profile.enabled = checked && bodyweightLbs > 0;
  saveSquatWeightedProfile(state.currentUser, profile);
  renderSquatWeightedControls();
}
$("btn-squat-weight-plus-settings").addEventListener("click", () => adjustSquatAddedWeight(5));
$("btn-squat-weight-minus-settings").addEventListener("click", () => adjustSquatAddedWeight(-5));
$("chk-squat-weighted-enabled-settings").addEventListener("change", (e) => setSquatWeightedEnabled(e.target.checked));
$("btn-squat-weight-plus").addEventListener("click", () => adjustSquatAddedWeight(5));
$("btn-squat-weight-minus").addEventListener("click", () => adjustSquatAddedWeight(-5));
$("chk-squat-weighted-enabled").addEventListener("change", (e) => setSquatWeightedEnabled(e.target.checked));

// Quick on/off toggle on the workout start screen mirrors the same profile,
// so you don't have to dig into Settings to turn weighted mode on/off before
// a session — but bodyweight itself is still only set up there.
function renderWeightedQuickToggle() {
  const profile = getWeightedProfile(state.currentUser);
  const btn = $("btn-weighted-quick");
  if (!profile.bodyweightLbs || profile.bodyweightLbs <= 0) {
    btn.classList.add("hidden");
    return;
  }
  btn.classList.remove("hidden");
  btn.classList.toggle("active", !!profile.enabled);
  btn.textContent = profile.enabled
    ? `🏋️ Weighted +${profile.addedWeightLbs || 0} lbs`
    : "🏋️ Weighted mode off";
}
$("btn-weighted-quick").addEventListener("click", () => {
  const profile = getWeightedProfile(state.currentUser);
  profile.enabled = !profile.enabled;
  saveWeightedProfile(state.currentUser, profile);
  renderWeightedQuickToggle();
});

// Set by openPushupModeFromExplore so the very next screen-workout render
// keeps the mode it just pre-selected instead of resetting to Classic.
let preserveNextModeSelection = false;

// ------------------- Home/Start coaching cue -------------------
// The setup line ("Phone flat on the floor...") is a one-time/fallback
// state, not a permanent fixture: once a user has actually started the
// camera successfully, that slot permanently shows a rotating pushup-form
// tip instead — reverting to the literal setup text only for a brand-new
// user (never started camera) or right after a failed camera attempt (see
// the getUserMedia catch in startWorkout), since something just needs
// re-explaining in that case.
const PUSHUP_FORM_CUES = [
  "Squeeze your chest at the top.",
  "Keep elbows at roughly 45°.",
  "Brace your core.",
  "Don't let your hips sag.",
  "Control every lowering phase.",
  "Look slightly ahead.",
];

// Cycles through the library in a fixed order via a persisted index, so
// every cue is shown before any repeat (true least-recently-shown) rather
// than a random pick that could repeat back-to-back. Advances every call —
// callers re-roll once per idle Start-screen visit (see showScreen).
function nextFormCue() {
  const i = Math.max(0, parseInt(localStorage.getItem(LS.formCueIndex), 10) || 0);
  localStorage.setItem(LS.formCueIndex, String(i + 1));
  return PUSHUP_FORM_CUES[i % PUSHUP_FORM_CUES.length];
}

function renderWorkoutInstructionLine() {
  const el = $("workout-instructions");
  const hasCameraStarted = localStorage.getItem(LS.hasCameraStarted) === "1";
  const hasPermissionIssue = localStorage.getItem(LS.cameraPermissionIssue) === "1";
  if (!hasCameraStarted || hasPermissionIssue) {
    el.textContent = "Phone flat on the floor, screen up. Face over the camera.";
    el.classList.remove("is-cue");
    return;
  }
  // Form tips are opt-in (Settings > Preferences); empty collapses the slot.
  if (localStorage.getItem(LS.showFormTips) !== "1") {
    el.textContent = "";
    el.classList.remove("is-cue");
    return;
  }
  el.innerHTML = `<span class="cue-icon" aria-hidden="true">💡</span>${escapeHtml(nextFormCue())}`;
  el.classList.add("is-cue");
}

// ------------------- Home Type → Mode → Modifier -------------------
// Type picks the exercise family, Mode narrows within it, Modifier (grip)
// applies to Pushups only. The selection is remembered per device; a stale
// or now-locked saved mode falls back to its type's default.
function modeSelectableForHome(type, modeId) {
  const items = modePickerModel(type, {
    sessions: getAllSessionsForDisplay(),
    hasPR: getHighScore(state.currentUser) >= 1,
    refresh: false,
    chasePrepared: state.chasePrepared,
    chaseLeaderLabel,
    pulseUnlock: pulseUnlockStatus(pulseHistorySessionsForUser(state.currentUser)),
    cockUnlock: cockUnlockStatus(pulseHistorySessionsForUser(state.currentUser)),
  });
  return items.some((item) => item.mode.id === modeId && item.playable);
}

// Grip's two trainers are Home modes ("grip" = spring, "gripring"); the last
// one picked is remembered per device so Type and goal shortcuts reopen it.
function gripModeId() {
  return localStorage.getItem(LS.gripTrainer) === "ring" ? "gripring" : "grip";
}

function rememberGripMode(modeId) {
  if (modeId === "grip" || modeId === "gripring") localStorage.setItem(LS.gripTrainer, modeId === "gripring" ? "ring" : "spring");
}

function applyHomeSelection(type, modeId) {
  rememberGripMode(modeId);
  state.homeType = type;
  state.homeMode = modeId;
  // Only pushup modes drive the Home workout itself; other types hand off
  // to their own screen on Let's go, so Home stays on plain Classic.
  state.pushupMode = type === "pushups" ? modeId : "classic";
}

function restoreHomeSelection() {
  const savedType = WORKOUT_TYPES.some((t) => t.id === localStorage.getItem(LS.homeType)) ? localStorage.getItem(LS.homeType) : "pushups";
  const savedMode = localStorage.getItem(LS.homeMode);
  const modeOk = savedMode && workoutTypeForMode(savedMode) === savedType && modeSelectableForHome(savedType, savedMode);
  applyHomeSelection(savedType, modeOk ? savedMode : workoutTypeById(savedType).defaultMode);
}

function selectHomeMode(type, modeId) {
  applyHomeSelection(type, modeId);
  localStorage.setItem(LS.homeType, type);
  localStorage.setItem(LS.homeMode, modeId);
  if (modeId === "sharpshooter") loadSharpshooterMode().catch(() => {});
  preserveNextModeSelection = type === "pushups";
  guardLeaveWorkout(() => showScreen("screen-workout"));
}

const SINGLE_MODE_TYPES = new Set(["squats", "pullups", "dips", "deadhang", "situps", "planks"]);

// Each Home selector segment: small caption over the current value, so
// Type | Mode | Modifier fit side by side in one row.
function homeSelectorHTML(caption, value, icon = "") {
  return `<span class="pmode-cap">${caption}</span><span class="pmode-val">${icon ? `<span class="pmode-icon" aria-hidden="true">${icon}</span>` : ""}<span class="pmode-val-text">${escapeHtml(value)}</span></span>`;
}

function renderPushupModePicker() {
  const type = workoutTypeById(state.homeType);
  $("home-type-btn").innerHTML = homeSelectorHTML("Type", type.title, typeIconHTML(type.id));
  $("home-type-btn").title = type.title;
  const current = $("pmode-mode");
  const single = SINGLE_MODE_TYPES.has(type.id);
  const selected = single ? null : EXPLORE_MODES.find((mode) => mode.id === state.homeMode);
  const compactTitles = { "st-quick-reset": "Quick Reset", "st-morning-mobility": "Morning", "st-flexibility-builder": "Builder", dice: "Dice", wheel: "Wheel", chase: "Chase", poker: "Poker", zen: "Zen", holland: "Holland", cock: "Cock", chainofpain: "Chain" };
  // Single-exercise types (Squats, Planks, ...) have no mode to pick.
  const selectedTitle = single ? "None" : selected ? (compactTitles[selected.id] || selected.title) : "Classic";
  const icon = single ? "" : modeIconHTML(selected?.id || "classic");
  current.innerHTML = homeSelectorHTML("Mode", selectedTitle, icon);
  current.title = single ? "No modes for this type" : selected?.title || "Classic";
  current.classList.toggle("segment-disabled", single);
  // Locked "None" matches the Modifier slot's unselected look (no fill).
  current.classList.toggle("active", !single);
  current.setAttribute("aria-disabled", String(single));
}

// Types ordered by the current user's most recent session of each; types they
// haven't done keep their default order after the ones they have.
function typesByRecentUse() {
  const lastUsed = new Map();
  for (const s of getCachedData().sessions || []) {
    if (s.user !== state.currentUser) continue;
    const activity = sessionActivity(s);
    const typeId = s.chainOfPainSourceId || activity === "holland" || activity === "chainofpain" ? "circuits" : activity;
    const ts = sessionTimestamp(s);
    if (ts > (lastUsed.get(typeId) || 0)) lastUsed.set(typeId, ts);
  }
  return WORKOUT_TYPES
    .map((type, index) => ({ type, index, ts: lastUsed.get(type.id) || 0 }))
    .sort((a, b) => b.ts - a.ts || a.index - b.index)
    .map(({ type }) => type);
}

function renderTypePicker() {
  $("type-list").innerHTML = typesByRecentUse().map((type) => `
    <div class="explore-mode-row${type.id === state.homeType ? " selected" : ""}" data-type-id="${type.id}">
      <div class="explore-mode-icon is-clay" aria-hidden="true">${typeIconHTML(type.id)}</div>
      <div class="explore-mode-copy">
        <div class="explore-mode-title">${escapeHtml(type.title)}</div>
        <div class="explore-mode-tagline">${escapeHtml(type.tagline)}</div>
      </div>
      <span class="explore-mode-chev">›</span>
    </div>
  `).join("");
}

$("type-list").addEventListener("click", (e) => {
  const row = e.target.closest(".explore-mode-row");
  if (!row) return;
  const type = row.dataset.typeId;
  if (type === state.homeType) {
    guardLeaveWorkout(() => showScreen("screen-workout"));
    return;
  }
  selectHomeMode(type, type === "grip" ? gripModeId() : workoutTypeById(type).defaultMode);
});

$("home-type-btn").addEventListener("click", () => {
  renderTypePicker();
  guardLeaveWorkout(() => showScreen("screen-type-picker"));
});

// Home's 3rd fixed slot: independent of pushupMode entirely (a Modifier can
// be set while Classic, Cards, Countdown, etc. are active in turn — it only
// resets on a full app reload, never on a mode change). Disabled while Zen
// is selected, since Zen deliberately strips down feedback/coaching.
// The Home-selected modifier id for the current Type (pushup grips, plank or
// crunch variations); null for types without modifiers.
function homeModifierId() {
  if (state.homeType === "pushups") return state.modifier;
  return state.typeModifiers[state.homeType] ?? null;
}

function setHomeModifierId(id) {
  if (state.homeType === "pushups") state.modifier = id;
  else if (state.homeType in state.typeModifiers) state.typeModifiers[state.homeType] = id;
}

function renderModifierSlot() {
  const btn = $("pmode-modifier");
  const list = modifiersForType(state.homeType);
  const picked = list.find((m) => m.id === homeModifierId()) || null;
  btn.innerHTML = homeSelectorHTML("Modifier", picked ? picked.title : "None", picked ? modifierIconHTML(picked.id) || picked.icon : "");
  btn.classList.toggle("active", !!picked);
  // Types without a modifier list show a locked "None"; Zen strips coaching.
  const disabled = !list.length || (state.homeType === "pushups" && state.pushupMode === "zen");
  btn.classList.toggle("segment-disabled", disabled);
  btn.setAttribute("aria-disabled", String(disabled));
}

function renderModifierPicker() {
  const subs = { pushups: "Changes hand position — applies to any mode", planks: "Changes how you hold the plank", situps: "Changes how you do each crunch", pullups: "Changes your grip on the bar", dips: "Changes your body angle or tempo", squats: "Changes your stance or tempo", deadhang: "Changes how you hang" };
  $("modifier-picker-sub").textContent = subs[state.homeType] || "";
  const list = $("modifier-list");
  const current = homeModifierId();
  list.innerHTML = modifiersForType(state.homeType).map((m) => {
    const selected = m.id === current;
    const badge = selected
      ? '<span class="modifier-row-check" aria-hidden="true">✓</span>'
      : '<span class="explore-mode-chev">›</span>';
    return `
    <div class="explore-mode-row${selected ? " selected" : ""}" data-modifier-id="${m.id}">
      <div class="explore-mode-icon is-stroke">${modifierIconHTML(m.id) || m.icon}</div>
      <div class="explore-mode-copy">
        <div class="explore-mode-title">${escapeHtml(m.title)}</div>
        <div class="explore-mode-tagline">${escapeHtml(m.sub)}</div>
      </div>
      ${badge}
    </div>
  `;
  }).join("");
}

$("modifier-list").addEventListener("click", (e) => {
  const row = e.target.closest(".explore-mode-row");
  if (!row) return;
  const id = row.dataset.modifierId;
  setHomeModifierId(id === homeModifierId() ? null : id);
  showScreen("screen-workout");
});

$("pmode-modifier").addEventListener("click", () => {
  if ($("pmode-modifier").classList.contains("segment-disabled")) return;
  renderModifierPicker();
  guardLeaveWorkout(() => showScreen("screen-modifier-picker"));
});

$("pmode-mode").addEventListener("click", () => {
  modePickerOrigin = "home";
  showScreen("screen-explore-modes");
});

// Full mode catalog for the Explore Modes screen — the live modes above plus
// the announced-but-not-built roadmap, shown disabled so the group can see
// what's coming without being able to tap into nothing. Countdown is only
// truly playable once a user has a first session logged (it counts down to
// beating that personal best), so it's gated dynamically in
// renderExploreModesScreen rather than being statically "live" here.
let chaseAvailabilityRequest = 0;
// "home" = picking Home's Mode (selection only); "games" = Games tab's Start,
// limited to the multiplayer games and opening them directly.
let modePickerOrigin = "home";
const GAMES_PICKER_MODES = new Set(["horse", "tow"]);
function renderExploreModesScreen(refresh = true) {
  const list = $("explore-modes-list");
  const hasPR = getHighScore(state.currentUser) >= 1;
  const pulseUnlock = pulseUnlockStatus(pulseHistorySessionsForUser(state.currentUser));
  const cockUnlock = cockUnlockStatus(pulseHistorySessionsForUser(state.currentUser));
  const fromGames = modePickerOrigin === "games";
  const allSessions = getAllSessionsForDisplay();
  const catalog = modePickerModel(fromGames ? "pushups" : state.homeType, { sessions: allSessions, hasPR, refresh, chasePrepared: state.chasePrepared, chaseLeaderLabel, pulseUnlock, cockUnlock })
    .filter((item) => !fromGames || GAMES_PICKER_MODES.has(item.mode.id));
  // Flip between the categorized catalog and "most used" (your own session
  // counts, desc). Only offered where there's an actual choice of modes.
  const canFlip = catalog.length > 1;
  const mostUsed = canFlip && readModePickerView() === "used";
  const flipBtn = $("btn-mode-picker-flip");
  flipBtn.classList.toggle("hidden", !canFlip);
  flipBtn.classList.toggle("active", mostUsed);
  flipBtn.setAttribute("aria-pressed", mostUsed ? "true" : "false");
  flipBtn.setAttribute("aria-label", mostUsed ? "Show all modes by category" : "Show most used modes");
  const items = mostUsed
    ? mostUsedOrder(catalog, usageByMode(allSessions.filter((s) => s.user === state.currentUser)))
    : catalog;
  let lastSection = null;
  list.innerHTML = items.map((item) => {
    const m = item.mode;
    const live = item.playable;
    const countBadge = mostUsed && item.count > 0
      ? `<span class="explore-mode-count" aria-label="${item.count} session${item.count === 1 ? "" : "s"}">${formatNumber(item.count)}</span>` : "";
    const badge = live
      ? `${countBadge}<span class="explore-mode-chev">›</span>`
      : `${countBadge}<span class="explore-mode-soon">${item.status}</span>`;
    const header = item.sectionLabel !== lastSection ? `<p class="explore-mode-section-label">${escapeHtml(item.sectionLabel)}</p>` : "";
    lastSection = item.sectionLabel;
    const selected = !fromGames && m.id === state.homeMode;
    return `
    ${header}
    <div class="explore-mode-row${live ? "" : " disabled"}${selected ? " selected" : ""}" data-explore-mode="${m.id}">
      <div class="explore-mode-icon is-stroke">${modeIconHTML(m.id) || m.icon}</div>
      <div class="explore-mode-copy">
        <div class="explore-mode-title">${escapeHtml(m.title)}</div>
        <div class="explore-mode-tagline">${escapeHtml(item.tagline)}</div>
      </div>
      ${badge}
    </div>
  `;
  }).join("");
  if (refresh) {
    const request = ++chaseAvailabilityRequest;
    refreshChaseAvailability().then(() => {
      if (request === chaseAvailabilityRequest && state.screen === "screen-explore-modes") renderExploreModesScreen(false);
    });
  }
}

function readModePickerView() {
  try { return localStorage.getItem(LS.modePickerView) === "used" ? "used" : "catalog"; } catch { return "catalog"; }
}
$("btn-mode-picker-flip").addEventListener("click", () => {
  const next = readModePickerView() === "used" ? "catalog" : "used";
  try { localStorage.setItem(LS.modePickerView, next); } catch { /* per-device nicety only */ }
  renderExploreModesScreen(false);
});

// Jumps to the workout start screen with a specific mode pre-selected,
// bypassing the normal reset-to-Classic that a fresh Home visit gets.
let pyramidModePromise = null;
let pyramidMode = null;
function loadPyramidMode() {
  if (!pyramidModePromise) pyramidModePromise = import("./modes/pyramid.js?v=148").then((module) => (pyramidMode = module));
  return pyramidModePromise;
}

let sharpshooterModePromise = null;
let sharpshooterMode = null;
function loadSharpshooterMode() {
  if (!sharpshooterModePromise) sharpshooterModePromise = import("./modes/sharpshooter.js?v=149").then((module) => (sharpshooterMode = module));
  return sharpshooterModePromise;
}

function openPushupModeFromExplore(modeId) {
  applyHomeSelection("pushups", modeId);
  if (modeId === "sharpshooter") loadSharpshooterMode().catch(() => {});
  preserveNextModeSelection = true;
  guardLeaveWorkout(() => showScreen("screen-workout"));
}

// Base row bar-chart icon (n bars, tallest = base) — no separate image asset,
// mirrors the mockup's simple bar icon per size tier.
function pyramidSizeIconHTML(base) {
  const bars = 4;
  let html = "";
  for (let i = 0; i < bars; i += 1) {
    const h = 30 + (i / (bars - 1)) * 70;
    html += `<span style="height:${h}%"></span>`;
  }
  return html;
}

function renderPyramidSetup() {
  const sizeList = $("pyramid-size-list");
  sizeList.innerHTML = pyramidMode.PYRAMID_SIZES.map((tier) => {
    const selected = tier.base === state.pyramidSize;
    const reps = pyramidMode.pyramidUpOnlyReps(tier.base);
    return `
    <button type="button" class="pyramid-card${selected ? " selected" : ""}" data-pyramid-size="${tier.base}">
      <span class="pyramid-card-icon" aria-hidden="true">${pyramidSizeIconHTML(tier.base)}</span>
      <span class="pyramid-card-body">
        <span class="pyramid-card-title">${escapeHtml(tier.label)}</span>
        <span class="pyramid-card-sub">${tier.base} down to 1 — ${reps} reps</span>
      </span>
      <span class="pyramid-card-check" aria-hidden="true">✓</span>
    </button>
  `;
  }).join("");

  const directionList = $("pyramid-direction-list");
  const base = state.pyramidSize;
  const directions = [
    { id: "up", title: "Up only", sub: `Descend the ladder once, base to apex — ${pyramidMode.pyramidTotalReps(base, "up")} reps` },
    { id: "updown", title: "Up & down", sub: `Base to apex, then back down to base — ${pyramidMode.pyramidTotalReps(base, "updown")} reps` },
  ];
  directionList.innerHTML = directions.map((d) => {
    const selected = d.id === state.pyramidDirection;
    return `
    <button type="button" class="pyramid-card${selected ? " selected" : ""}" data-pyramid-direction="${d.id}">
      <span class="pyramid-card-body">
        <span class="pyramid-card-title">${escapeHtml(d.title)}</span>
        <span class="pyramid-card-sub">${escapeHtml(d.sub)}</span>
      </span>
      <span class="pyramid-card-check" aria-hidden="true">✓</span>
    </button>
  `;
  }).join("");

  $("btn-pyramid-start").textContent = `Start pyramid — ${pyramidMode.pyramidTotalReps(base, state.pyramidDirection)} reps`;
}

$("pyramid-size-list").addEventListener("click", (e) => {
  const btn = e.target.closest(".pyramid-card[data-pyramid-size]");
  if (!btn) return;
  state.pyramidSize = Number(btn.dataset.pyramidSize);
  renderPyramidSetup();
});

$("pyramid-direction-list").addEventListener("click", (e) => {
  const btn = e.target.closest(".pyramid-card[data-pyramid-direction]");
  if (!btn) return;
  state.pyramidDirection = btn.dataset.pyramidDirection;
  renderPyramidSetup();
});

$("btn-pyramid-start").addEventListener("click", () => {
  state.pushupMode = "pyramid";
  preserveNextModeSelection = true;
  guardLeaveWorkout(() => showScreen("screen-workout"));
  startWorkout();
});

// Pulse setup screen — computes the band fresh from history every render
// (band-width change, or first render) so what's shown always matches what
// Start will actually lock in; the band itself only gets truly fixed once
// startWorkout() copies these state fields into the run at start (see
// setupWorkoutModeState's Pulse branch — the band never recalculates after
// that point, per the mode's own rule).
function renderPulseSetup() {
  const history = pulseHistorySessionsForUser(state.currentUser);
  const band = pulseBandFromHistory(history, state.pulseBandWidth);
  state.pulseBandLow = band ? Math.round(band.low) : 0;
  state.pulseBandHigh = band ? Math.round(band.high) : 0;
  state.pulseMedianRpm = band ? Math.round(band.medianRpm) : 0;

  $("pulse-median-rpm").textContent = band ? String(state.pulseMedianRpm) : "—";
  $("pulse-range-band-label").textContent = band ? `${state.pulseBandLow} – ${state.pulseBandHigh} band` : "Not enough data";

  if (band) {
    // Proportional padding around the median (not a fixed rpm range) so the
    // mini range bar reads sensibly whether someone's median is 15 or 60.
    const scaleMin = Math.max(0, Math.round(band.medianRpm * 0.59));
    const scaleMax = Math.round(band.medianRpm * 1.62);
    const span = Math.max(1, scaleMax - scaleMin);
    const pct = (v) => Math.max(0, Math.min(100, ((v - scaleMin) / span) * 100));
    $("pulse-range-band").style.left = `${pct(state.pulseBandLow)}%`;
    $("pulse-range-band").style.width = `${Math.max(0, pct(state.pulseBandHigh) - pct(state.pulseBandLow))}%`;
    $("pulse-range-median").style.left = `${pct(band.medianRpm)}%`;
    $("pulse-range-median").classList.remove("hidden");
    $("pulse-range-min").textContent = String(scaleMin);
    $("pulse-range-max").textContent = String(scaleMax);
  } else {
    $("pulse-range-band").style.width = "0%";
    $("pulse-range-median").classList.add("hidden");
    $("pulse-range-min").textContent = "0";
    $("pulse-range-max").textContent = "0";
  }

  document.querySelectorAll("#pulse-band-width-select .segment[data-pulse-band-width]").forEach((s) => {
    s.classList.toggle("active", s.dataset.pulseBandWidth === state.pulseBandWidth);
  });
  const width = pulseBandWidthById(state.pulseBandWidth);
  $("pulse-band-width-note").textContent = state.pulseBandWidth === "razor"
    ? "±7% either side of your median — the tightest band."
    : `±${Math.round(width.pct * 100)}% either side of your median. Razor is ±7%.`;

  $("pulse-metronome-toggle").checked = state.pulseMetronomeEnabled;

  const bestSession = getPulseBestSession(state.currentUser);
  $("pulse-best-run").textContent = bestSession
    ? `Best run · ${formatDuration((bestSession.count || 0) * 1000)} on ${new Date(bestSession.timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
    : "No runs yet";

  $("btn-pulse-start").disabled = !band;
  $("btn-pulse-start").textContent = band ? "Start run" : "Log more Classic sessions first";
}

$("btn-pulse-setup-back").addEventListener("click", () => {
  guardLeaveWorkout(() => showScreen("screen-explore-modes"));
});

$("pulse-band-width-select").addEventListener("click", (e) => {
  const btn = e.target.closest(".segment[data-pulse-band-width]");
  if (!btn) return;
  state.pulseBandWidth = btn.dataset.pulseBandWidth;
  renderPulseSetup();
});

$("pulse-metronome-toggle").addEventListener("change", (e) => {
  state.pulseMetronomeEnabled = e.target.checked;
  renderPulseSetup();
});

$("btn-pulse-start").addEventListener("click", () => {
  if (!state.pulseBandHigh) return;
  state.pushupMode = "pulse";
  preserveNextModeSelection = true;
  guardLeaveWorkout(() => showScreen("screen-workout"));
  startWorkout();
});

// Cock Mode setup screen — computes the bot's baseline median fresh from
// history every render (mirrors renderPulseSetup), so what's shown always
// matches what Start will lock in; the median only gets truly fixed once
// startWorkout() copies it into the run.
function renderCockSetup() {
  const history = pulseHistorySessionsForUser(state.currentUser);
  const medianRpm = cockMedianFromHistory(history);
  state.cockMedianRpm = medianRpm ? Math.round(medianRpm) : 0;

  $("cock-median-rpm").textContent = medianRpm ? String(state.cockMedianRpm) : "—";

  const record = getCockRecord(state.currentUser);
  $("cock-best-run").textContent = record.wins + record.losses > 0
    ? `${record.wins}W – ${record.losses}L · current streak ${record.streak}`
    : "No runs yet";

  $("btn-cock-start").disabled = !medianRpm;
  $("btn-cock-start").textContent = medianRpm ? "Start duel" : "Log more Classic sessions first";
}

$("btn-cock-setup-back").addEventListener("click", () => {
  guardLeaveWorkout(() => showScreen("screen-explore-modes"));
});

$("btn-cock-start").addEventListener("click", () => {
  if (!state.cockMedianRpm) return;
  state.pushupMode = "cock";
  preserveNextModeSelection = true;
  guardLeaveWorkout(() => showScreen("screen-workout"));
  startWorkout();
});

// Shared routing for jumping straight into a mode — used by the Explore
// Modes tap handler below and by the #mode= share-link deep link in init().
// `onChaseIneligible` lets the tap handler disable/re-render its row; the
// hash-link path has no row and just no-ops instead.
async function openExploreMode(modeId, { onChaseIneligible } = {}) {
  if (modeId.startsWith("kb-")) {
    openKettlebellPreview(modeId.slice(3));
    return;
  }
  if (modeId.startsWith("st-")) {
    openStretchPreview(modeId.slice(3));
    return;
  }
  if (modeId === "chase") {
    const prepared = await refreshChaseAvailability();
    if (!prepared.eligible) {
      onChaseIneligible?.();
      return;
    }
  }
  // These are whole separate activities/screens, not pushupMode toggles.
  if (modeId === "plank") {
    guardLeaveWorkout(() => showScreen("screen-plank-workout"));
    return;
  }
  if (modeId === "deadhang") {
    guardLeaveWorkout(() => showScreen("screen-deadhang-workout"));
    return;
  }
  if (modeId === "grip" || modeId === "gripring") {
    rememberGripMode(modeId);
    guardLeaveWorkout(() => showScreen("screen-grip-workout"));
    return;
  }
  if (modeId === "squat") {
    guardLeaveWorkout(() => showScreen("screen-squat-workout"));
    return;
  }
  if (modeId === "pullup") {
    await loadPullupMode();
    guardLeaveWorkout(() => showScreen("screen-pullup-workout"));
    return;
  }
  if (modeId === "dip") {
    await loadDipMode();
    guardLeaveWorkout(() => showScreen("screen-dip-workout"));
    return;
  }
  if (modeId === "situp") {
    guardLeaveWorkout(() => showScreen("screen-situp-workout"));
    return;
  }
  // Pyramid needs a size/direction picked before it can start, unlike every
  // other mode (which configures itself automatically) — see screen-pyramid-setup.
  if (modeId === "pyramid") {
    await loadPyramidMode();
    renderPyramidSetup();
    guardLeaveWorkout(() => showScreen("screen-pyramid-setup"));
    return;
  }
  // Pulse needs a band width picked (and its band computed from history)
  // before it can start — see screen-pulse-setup.
  if (modeId === "pulse") {
    renderPulseSetup();
    guardLeaveWorkout(() => showScreen("screen-pulse-setup"));
    return;
  }
  // Cock Mode needs its bot pace median computed from history before it can
  // start — see screen-cock-setup.
  if (modeId === "cock") {
    renderCockSetup();
    guardLeaveWorkout(() => showScreen("screen-cock-setup"));
    return;
  }
  // Horse needs a word/session-type/player picked before it can start — see
  // screen-horse-setup — and is a whole turn-based flow, not a single set.
  if (modeId === "horse") {
    renderHorseSetup();
    guardLeaveWorkout(() => showScreen("screen-horse-setup"));
    return;
  }
  // Tug of War needs a target/rounds/teams picked before it can start — see
  // screen-tow-setup — same reasoning as Horse above.
  if (modeId === "tow") {
    renderTowSetup();
    guardLeaveWorkout(() => showScreen("screen-tow-setup"));
    return;
  }
  if (modeId === "holland") {
    guardLeaveWorkout(() => showScreen("screen-holland-workout"));
    return;
  }
  if (modeId === "chainofpain") {
    loadChainPushupScreen().catch(() => {});
    guardLeaveWorkout(() => showScreen("screen-chainofpain-workout"));
    return;
  }
  openPushupModeFromExplore(modeId);
}

$("explore-modes-list").addEventListener("click", async (e) => {
  const row = e.target.closest(".explore-mode-row:not(.disabled)");
  if (!row) return;
  const modeId = row.dataset.exploreMode;
  if (modeId === "chase") {
    row.classList.add("disabled");
    const prepared = await refreshChaseAvailability();
    if (!prepared.eligible) {
      renderExploreModesScreen(false);
      toast("You’re leading every board. Disgusting behavior.", 3500);
      return;
    }
  }
  if (modePickerOrigin === "games") {
    openExploreMode(modeId);
    return;
  }
  // Modes that run on Home go back there (Home is their Let's go screen);
  // every other mode opens its own screen straight away, as Let's go would.
  const type = workoutTypeForMode(modeId);
  if (type === "pushups" && HOME_START_MODES.has(modeId)) {
    selectHomeMode(type, modeId);
    return;
  }
  applyHomeSelection(type, modeId);
  localStorage.setItem(LS.homeType, type);
  localStorage.setItem(LS.homeMode, modeId);
  openExploreMode(modeId);
});

// ------------------- Horse mode -------------------

function horseWordChipsHTML(word, lettersCollected) {
  return horseWordChips(word, lettersCollected)
    .map((c) => `<span class="horse-word-chip ${c.filled ? "filled" : "empty"}">${escapeHtml(c.letter)}</span>`)
    .join("");
}

function horseMiniStripHTML(word, lettersCollected) {
  return horseWordChips(word, lettersCollected)
    .map((c) => `<span class="horse-mini-chip${c.filled ? " filled" : ""}"></span>`)
    .join("");
}

function renderHorseWordUI() {
  $("horse-word-preview").innerHTML = state.horseWord.split("").map((l) => `<span class="horse-word-chip">${escapeHtml(l)}</span>`).join("");
  $("btn-horse-reset-word").classList.toggle("hidden", state.horseWord === "HORSE");
  $("horse-word-lives").textContent = `${state.horseWord.length} letters = ${state.horseWord.length} lives`;
}

// Session-type copy shared by Horse and Tug of war once groups are on
// (docs/groups-plan.md). "open" is the Group lobby; "public" is an open
// lobby anyone on the app can find.
function lobbySessionNote(type, legacyNotes) {
  if (!groupsOn()) return legacyNotes[type];
  const group = activeGroup();
  return {
    live: "Pass the phone around in person — everyone plays on this device.",
    invite: "Pick specific players; they compete on their own devices.",
    open: group ? `Everyone in ${group.name} gets notified and can join on their own device.` : "Join or create a group to host a group session.",
    public: "Anyone on the app can find and join on their own device.",
  }[type];
}

// The open-lobby tab shows a link icon as "Open" and a people icon as "Group".
function syncSessionTypeIcons(barId, groupsAreOn) {
  const bar = $(barId);
  bar.querySelector(".session-icon-link").classList.toggle("hidden", groupsAreOn);
  bar.querySelector(".session-icon-group").classList.toggle("hidden", !groupsAreOn);
}

function isLobbyType(type) {
  return type === "open" || type === "public";
}

const MAX_PLAYER_CHOICES = [2, 3, 4, 5, 6, 7, 8];

function maxPlayersHTML(selected, attr) {
  return MAX_PLAYER_CHOICES.map((n) => `<button type="button" class="segment${n === selected ? " active" : ""}" ${attr}="${n}">${n}</button>`).join("");
}

// What an open lobby is created with: audience + group + cap once groups
// are on; nothing extra (today's link-only lobby) before that.
function lobbyAudiencePayload(type, maxPlayers) {
  if (!groupsOn() || !isLobbyType(type)) return {};
  return type === "public"
    ? { audience: "public", maxPlayers }
    : { audience: "group", groupId: activeGroupId(), maxPlayers };
}

function renderHorseSessionUI() {
  const on = groupsOn();
  $("horse-session-open-label").textContent = on ? "Group" : "Open";
  syncSessionTypeIcons("horse-session-select", on);
  $("horse-session-open").disabled = on && !activeGroup();
  $("horse-session-public").classList.toggle("hidden", !on);
  document.querySelectorAll("#horse-session-select .segment[data-horse-session]").forEach((s) => {
    s.classList.toggle("active", s.dataset.horseSession === state.horseSessionType);
  });
  const note = $("horse-session-note");
  note.classList.remove("hidden");
  note.textContent = lobbySessionNote(state.horseSessionType, {
    open: "Create a private link. Up to three players can join in link order, even after play starts.",
    invite: "Other players get a bell notification on Home when it's their turn.",
    live: "Everyone plays in turn on this device, one shot after another.",
  });
  $("horse-max-players-section").classList.toggle("hidden", !on || !isLobbyType(state.horseSessionType));
  $("horse-max-players").innerHTML = maxPlayersHTML(state.horseMaxPlayers, "data-horse-max");
  // A match timer only makes sense for async play — Live is one shared
  // device, played through in a single sitting.
  $("horse-time-limit-section").classList.toggle("hidden", state.horseSessionType === "live");
}

$("horse-max-players").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-horse-max]");
  if (!btn) return;
  state.horseMaxPlayers = Number(btn.dataset.horseMax);
  renderHorseSessionUI();
});

function renderHorseTimeUI() {
  document.querySelectorAll("#horse-time-select .segment[data-horse-time]").forEach((s) => {
    s.classList.toggle("active", s.dataset.horseTime === state.horseTimeLimit);
  });
}

let horseInviteExpanded = false;

function renderHorsePlayerList() {
  const list = $("horse-player-list");
  list.innerHTML = state.horseSetupPlayers.map((name) => {
    const isSelf = name === state.currentUser;
    const trailing = isSelf
      ? '<span class="horse-player-tag">Starting</span>'
      : `<button type="button" class="icon-btn" data-remove-horse-player="${escapeHtml(name)}" aria-label="Remove ${escapeHtml(name)}">✕</button>`;
    return `
    <div class="tier1-row horse-player-row${isSelf ? " horse-row-active" : ""}">
      <span class="avatar-circle horse-avatar" data-avatar="${avatarForUser(name).id}"></span>
      <span class="horse-player-name">${escapeHtml(name)}</span>
      ${trailing}
    </div>`;
  }).join("");
  list.querySelectorAll(".horse-avatar").forEach((el) => setAvatarEl(el, el.dataset.avatar));

  const known = orderedUserNames(getAllSessionsForDisplay(), state.currentUser)
    .filter((name) => !state.horseSetupPlayers.includes(name));
  const candidates = $("horse-invite-candidates");
  const isOpen = isLobbyType(state.horseSessionType);
  $("btn-horse-invite-more").classList.toggle("hidden", isOpen);
  candidates.classList.toggle("hidden", isOpen || !horseInviteExpanded);
  if (horseInviteExpanded) {
    candidates.innerHTML = known.length
      ? known.map((name) => `
        <button type="button" class="tier1-row horse-player-row horse-candidate-row" data-add-horse-player="${escapeHtml(name)}">
          <span class="avatar-circle horse-avatar" data-avatar="${avatarForUser(name).id}"></span>
          <span class="horse-player-name">${escapeHtml(name)}</span>
        </button>`).join("")
      : `<p class="screen-sub" style="margin:0.8rem 1rem">No other players on this device yet.</p>`;
    candidates.querySelectorAll(".horse-avatar").forEach((el) => setAvatarEl(el, el.dataset.avatar));
  }
  const startBtn = $("btn-horse-start");
  const enoughPlayers = isOpen || state.horseSetupPlayers.length >= 2;
  startBtn.disabled = !enoughPlayers;
  startBtn.textContent = isOpen
    ? (groupsOn() ? (state.horseSessionType === "public" ? "Create public session" : "Create group session") : "Create open session")
    : enoughPlayers ? "Do your set — sets the bar" : "Add at least one more player";
}

// keepPlayers: true for Rematch, which reuses the same lineup instead of
// resetting to just the current user.
function renderHorseSetup(keepPlayers = false) {
  state.horseWord = "HORSE";
  $("horse-word-form").classList.add("hidden");
  state.horseSessionType = "live";
  state.horseMaxPlayers = 4;
  state.horseTimeLimit = "48h";
  if (!keepPlayers || !state.horseSetupPlayers?.length) state.horseSetupPlayers = [state.currentUser];
  horseInviteExpanded = false;
  renderHorseWordUI();
  renderHorseSessionUI();
  renderHorseTimeUI();
  renderHorsePlayerList();
}

$("btn-horse-setup-back").addEventListener("click", () => {
  guardLeaveWorkout(() => showScreen("screen-explore-modes"));
});

$("btn-horse-randomize-word").addEventListener("click", () => {
  state.horseWord = randomHorseWord(state.horseWord);
  $("horse-word-form").classList.add("hidden");
  renderHorseWordUI();
});

// Custom word: letters only, 3–8 long — its length is everyone's lives.
const HORSE_WORD_MIN = 3;
const HORSE_WORD_MAX = 8;

$("btn-horse-edit-word").addEventListener("click", () => {
  const form = $("horse-word-form");
  form.classList.toggle("hidden");
  if (form.classList.contains("hidden")) return;
  $("horse-word-input").value = "";
  $("horse-word-input").focus();
});
$("horse-word-input").addEventListener("input", (e) => {
  const clean = e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, HORSE_WORD_MAX);
  if (clean !== e.target.value) e.target.value = clean;
});
$("horse-word-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const word = $("horse-word-input").value.toUpperCase().replace(/[^A-Z]/g, "");
  if (word.length < HORSE_WORD_MIN || word.length > HORSE_WORD_MAX) {
    toast(`Pick a word with ${HORSE_WORD_MIN}–${HORSE_WORD_MAX} letters.`);
    return;
  }
  state.horseWord = word;
  $("horse-word-form").classList.add("hidden");
  renderHorseWordUI();
});

$("btn-horse-reset-word").addEventListener("click", () => {
  state.horseWord = "HORSE";
  renderHorseWordUI();
});

$("horse-session-select").addEventListener("click", (e) => {
  const btn = e.target.closest(".segment[data-horse-session]");
  if (!btn || btn.disabled) return;
  state.horseSessionType = btn.dataset.horseSession;
  if (isLobbyType(state.horseSessionType)) {
    state.horseSetupPlayers = [state.currentUser];
    horseInviteExpanded = false;
  }
  renderHorseSessionUI();
  renderHorsePlayerList();
});

$("horse-time-select").addEventListener("click", (e) => {
  const btn = e.target.closest(".segment[data-horse-time]");
  if (!btn) return;
  state.horseTimeLimit = btn.dataset.horseTime;
  renderHorseTimeUI();
});

$("horse-player-list").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-remove-horse-player]");
  if (!btn) return;
  state.horseSetupPlayers = state.horseSetupPlayers.filter((n) => n !== btn.dataset.removeHorsePlayer);
  renderHorsePlayerList();
});

$("btn-horse-invite-more").addEventListener("click", () => {
  horseInviteExpanded = !horseInviteExpanded;
  renderHorsePlayerList();
});

$("horse-invite-candidates").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-add-horse-player]");
  if (!btn) return;
  const name = btn.dataset.addHorsePlayer;
  if (!state.horseSetupPlayers.includes(name)) state.horseSetupPlayers.push(name);
  horseInviteExpanded = false;
  renderHorsePlayerList();
});

// Jumps screen-workout to a specific player's turn — pass-the-phone Live
// mode temporarily relabels the shared active-workout screen as theirs
// (name/avatar only; state.currentUser itself is untouched) rather than
// swapping the logged-in profile, since the rest of the app assumes
// state.currentUser is the device owner.
function beginHorseTurn(name) {
  state.pushupMode = "horse";
  preserveNextModeSelection = true;
  guardLeaveWorkout(() => showScreen("screen-workout"));
  $("workout-username").textContent = name;
  setAvatarEl($("workout-avatar"), avatarForUser(name).id, "2rem");
  startWorkout();
}

$("btn-horse-start").addEventListener("click", async () => {
  const lobby = isLobbyType(state.horseSessionType);
  if (!lobby && state.horseSetupPlayers.length < 2) return;
  // Live is pass-the-phone, played through in one sitting — the match timer
  // only applies to async (invite/open) play, whatever the setup UI shows.
  const timeLimitKey = state.horseSessionType === "live" ? "unlimited" : state.horseTimeLimit;
  const input = {
    id: `hg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    word: state.horseWord,
    sessionType: lobby ? "open" : state.horseSessionType,
    createdBy: state.currentUser,
    players: state.horseSetupPlayers,
    timeLimit: HORSE_TIME_LIMITS[timeLimitKey],
    timeLimitKey,
    ...lobbyAudiencePayload(state.horseSessionType, state.horseMaxPlayers),
  };
  state.horseLetterEvent = null;
  // Invite games are server-authoritative from the start (other players read
  // them via /data on their own devices) — Live games stay purely local
  // until the game finishes, same as any other pushup mode's session.
  if (state.horseSessionType === "invite" || lobby) {
    const btn = $("btn-horse-start");
    btn.disabled = true;
    try {
      const { game } = await workerCreateHorseGame(input);
      state.horseGame = game;
      upsertLocalHorseGame(game);
      if (lobby) await openHorseTurnOrder();
      else beginHorseTurn(state.currentUser);
    } catch (e) {
      toast("Couldn't create the game — check your connection and try again.", 4000);
    } finally {
      btn.disabled = false;
    }
    return;
  }
  state.horseGame = createHorseGame(input);
  beginHorseTurn(state.currentUser);
});

function renderHorseTurnHero() {
  const game = state.horseGame;
  if (!game) return;
  const user = currentTurnPlayer(game);
  const copy = horseTurnHeroCopy(game);
  const mine = horsePlayerRows(game).find((r) => r.name === user);
  $("horse-letters-pill").textContent = `${mine.letters}/5${mine.letters ? ` · ${mine.wordSoFar}` : ""}`;
  $("horse-target-kicker").textContent = copy.kicker || "";
  $("horse-target-kicker").classList.toggle("hidden", !copy.kicker);
  $("horse-target-value").textContent = copy.value;
  $("horse-target-sub").textContent = copy.sub || "";
  $("horse-target-sub").classList.toggle("hidden", !copy.sub);
}

// Rounds down to the minute — a countdown/duration that ticked over every ms
// would be noise; the app only ever re-renders this on load/refetch anyway.
function horseFormatDuration(ms) {
  const totalMinutes = Math.max(0, Math.round(ms / 60000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return "<1m";
}

function renderHorseTurnOrder() {
  const game = state.horseGame;
  const rows = horsePlayerRows(game);
  const isRemote = game.sessionType === "invite" || game.sessionType === "open";
  const timeUp = isRemote && isTimeUp(game, Date.now());
  // Open, host already set the bar, but hasn't pressed Start yet — nobody
  // (including the host) is really "up" until then, whether they're alone
  // or several challengers deep in the lobby. See horse.js's finalizeTarget.
  const notYetStarted = game.sessionType === "open" && game.startedAt == null && game.target != null;
  $("horse-order-title").textContent = game.sessionType === "open" && game.startedAt == null
    ? "Horse · Open lobby"
    : `Horse · Round ${game.round}`;
  const target = horseTargetLabel(game);
  const targetModifierMeta = game.targetModifier ? MODIFIERS.find((m) => m.id === game.targetModifier) : null;
  const forcedReps = horseTargetWasLowered(game);
  const wentLowerNote = forcedReps ? ` · ${game.targetSetBy} could've forced ${forcedReps}` : "";
  $("horse-order-target-line").textContent = target
    ? notYetStarted
      ? `${game.targetSetBy} set ${target}${targetModifierMeta ? ` (${targetModifierMeta.cueLabel})` : ""} · waiting to start`
      : `Beat ${target}${targetModifierMeta ? ` (${targetModifierMeta.cueLabel})` : ""} to stay clean${wentLowerNote}`
    : `${escapeHtml(game.turnOrder[0])} sets the bar`;

  const timerLine = $("horse-order-timer-line");
  if (!isRemote || game.timeLimit == null) {
    timerLine.classList.add("hidden");
  } else if (timeUp) {
    timerLine.textContent = "⏰ Time's up — tally the scores below to crown a winner.";
    timerLine.classList.remove("hidden");
    timerLine.classList.add("horse-timer-line-urgent");
  } else if (game.timerStartedAt == null) {
    timerLine.textContent = "Match timer starts once the second player takes their first turn.";
    timerLine.classList.remove("hidden");
    timerLine.classList.remove("horse-timer-line-urgent");
  } else {
    const remaining = game.timeLimit - (Date.now() - game.timerStartedAt);
    timerLine.textContent = `${horseFormatDuration(remaining)} left on the clock`;
    timerLine.classList.remove("hidden");
    timerLine.classList.remove("horse-timer-line-urgent");
  }

  const playerRowsHTML = rows.map((row) => {
    const displayedUp = row.status === "up" && !notYetStarted;
    const statusHTML = row.status === "out"
      ? '<span class="horse-player-status-out">OUT</span>'
      : displayedUp
        ? '<span class="horse-player-tag">Up now</span>'
        : '<span class="horse-player-status-waiting">Waiting</span>';
    return `
    <div class="tier1-row horse-player-row${displayedUp ? " horse-row-active" : ""}${row.status === "out" ? " horse-row-out" : ""}">
      <span class="avatar-circle horse-avatar" data-avatar="${avatarForUser(row.name).id}"></span>
      <span class="horse-player-name${row.status === "out" ? " horse-summary-name-out" : ""}">${escapeHtml(row.name)}</span>
      <span class="horse-mini-strip">${horseMiniStripHTML(game.word, row.letters)}</span>
      ${statusHTML}
    </div>`;
  }).join("");
  const openSlotsHTML = game.sessionType === "open"
    ? Array.from({ length: Math.max(0, (game.maxPlayers || 8) - rows.length) }, () => `
      <div class="tier1-row horse-player-row horse-open-slot">
        <span class="horse-open-slot-icon">＋</span>
        <span class="horse-player-name horse-open-slot-name">Open player slot</span>
        <button type="button" class="icon-btn horse-open-slot-invite-btn" aria-label="Share invite link"><span class="icon-share" aria-hidden="true"></span></button>
      </div>`).join("")
    : "";
  $("horse-turn-order-list").innerHTML = playerRowsHTML + openSlotsHTML;
  $("horse-turn-order-list").querySelectorAll(".horse-avatar").forEach((el) => setAvatarEl(el, el.dataset.avatar));
  const upNow = currentTurnPlayer(game);
  const canTakeTurn = !timeUp && !notYetStarted && (game.sessionType === "live" || upNow === state.currentUser);
  $("btn-horse-take-turn").classList.toggle("hidden", !canTakeTurn);
  $("btn-horse-take-turn").textContent = upNow === state.currentUser ? "Do your set" : `Pass the phone to ${upNow} — do your set`;
  // Reminding only makes sense for async games where someone else is
  // dragging their feet — Live is a shared device, and there's no reason to
  // nag yourself.
  $("btn-horse-remind").classList.toggle("hidden", !isRemote || timeUp || upNow === state.currentUser);
  // Once the clock runs out, play stops — any player can tally the scores.
  $("btn-horse-tally").classList.toggle("hidden", !timeUp);

  const openControls = $("horse-open-controls");
  const isOpen = game.sessionType === "open";
  openControls.classList.toggle("hidden", !isOpen);
  if (isOpen) {
    const started = game.startedAt != null;
    const slotsLeft = (game.maxPlayers || 8) - game.turnOrder.length;
    $("horse-open-slots").textContent = started
      ? `${game.turnOrder.length} player${game.turnOrder.length === 1 ? "" : "s"} · started`
      : `${game.turnOrder.length}/8 joined · ${slotsLeft} slot${slotsLeft === 1 ? "" : "s"} open`;
    $("btn-horse-open-share").classList.toggle("hidden", started || slotsLeft === 0);
    const isHost = state.currentUser === game.createdBy;
    const startBtn = $("btn-horse-open-startgame");
    startBtn.classList.toggle("hidden", started || !isHost);
    startBtn.disabled = game.turnOrder.length < 2;
    startBtn.textContent = game.turnOrder.length < 2
      ? "Waiting for a challenger to join…"
      : `Start game · ${game.turnOrder.length} joined`;
    const exit = $("btn-horse-open-exit");
    const canCancel = isHost && !started;
    const canLeave = !isHost && !game.sets.some((set) => set.user === state.currentUser);
    exit.classList.toggle("hidden", !canCancel && !canLeave);
    exit.textContent = canCancel ? "Cancel session" : "Leave before my first turn";
    exit.dataset.action = canCancel ? "cancel" : "leave";
  }
}

async function shareHorseReminder() {
  const { pickHorseReminderMessage } = workoutShareMessages || await preloadWorkoutShareMessages();
  const game = state.horseGame;
  const name = currentTurnPlayer(game);
  const message = pickHorseReminderMessage({ name, targetLabel: horseTargetLabel(game) || "the bar" });
  const url = game.sessionType === "open" ? horseInviteUrl(game.id) : location.href;
  if (navigator.share) {
    try {
      await navigator.share(sharePayload("Boys Pushup Bonanza", message, url));
    } catch (e) {
      // user cancelled the share sheet — not an error
    }
    return;
  }
  try {
    await navigator.clipboard.writeText(`${message} ${url}`);
    toast("Copied to clipboard — go nag them!");
  } catch (e) {
    toast("Couldn't share automatically — copy your reminder manually.", 4000);
  }
}

$("btn-horse-remind").addEventListener("click", shareHorseReminder);

async function shareOpenHorseInvite() {
  const game = state.horseGame;
  if (!game) return;
  const { pickHorseOpenInviteMessage } = workoutShareMessages || await preloadWorkoutShareMessages();
  const url = horseInviteUrl(game.id);
  const text = pickHorseOpenInviteMessage({ createdBy: game.createdBy });
  if (navigator.share) {
    try { await navigator.share(sharePayload("Open Horse", text, url)); } catch (e) { /* cancelled */ }
    return;
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    toast("Invite copied", 2500);
  } catch (e) {
    toast("Couldn't copy the link automatically.", 3500);
  }
}

$("btn-horse-open-share").addEventListener("click", shareOpenHorseInvite);
$("horse-turn-order-list").addEventListener("click", (e) => {
  if (e.target.closest(".horse-open-slot-invite-btn")) shareOpenHorseInvite();
});

$("btn-horse-open-startgame").addEventListener("click", async (e) => {
  const game = state.horseGame;
  if (!game) return;
  const btn = e.currentTarget;
  btn.disabled = true;
  try {
    const res = await workerStartOpenHorseGame(game.id, state.currentUser);
    state.horseGame = res.game;
    upsertLocalHorseGame(res.game);
    renderHorseTurnOrder();
  } catch (err) {
    toast(err.message || "Couldn't start the game — check your connection.", 4000);
  } finally {
    btn.disabled = false;
  }
});

$("btn-horse-open-exit").addEventListener("click", async (e) => {
  const game = state.horseGame;
  if (!game) return;
  const button = e.currentTarget;
  const action = button.dataset.action;
  button.disabled = true;
  try {
    const res = action === "cancel"
      ? await workerCancelOpenHorseGame(game.id, state.currentUser)
      : await workerDeclineHorseInvite(game.id, state.currentUser);
    state.horseGame = res.game;
    upsertLocalHorseGame(res.game);
    history.replaceState(null, "", `${location.pathname}${location.search}`);
    toast(action === "cancel" ? "Open session cancelled" : "You left the game", 2500);
    showScreen("screen-user");
  } catch (err) {
    toast(err.message || "Couldn't update the game.", 4000);
    button.disabled = false;
  }
});

function horseLinkGameId() {
  return location.hash.match(/^#horse=([a-z0-9-]{1,64})$/)?.[1] || null;
}

function renderOpenHorseJoin(game) {
  const model = openHorseJoinModel(game, state.currentUser);
  $("horse-join-title").textContent = model.title;
  $("horse-join-sub").textContent = model.state === "ready"
    ? `Joining as ${state.currentUser}. ${model.slotsLeft} player slot${model.slotsLeft === 1 ? "" : "s"} remaining.`
    : model.state === "joined" ? `You're joining as ${state.currentUser}.`
      : model.state === "started" ? "The host already started this match."
        : "Ask the host for a current Open session link.";
  const names = game?.turnOrder || [];
  const playerRows = names.map((name) => `
    <div class="tier1-row horse-player-row">
      <span class="avatar-circle horse-avatar" data-avatar="${avatarForUser(name).id}"></span>
      <span class="horse-player-name">${escapeHtml(name)}</span>
      <span class="horse-player-tag">${name === game.createdBy ? "Host" : "Joined"}</span>
    </div>`).join("");
  const slots = game?.sessionType === "open"
    ? Array.from({ length: Math.max(0, (game.maxPlayers || 8) - names.length) }, () => `
      <div class="tier1-row horse-player-row horse-open-slot">
        <span class="horse-open-slot-icon">＋</span><span class="horse-player-name">Open slot</span>
      </div>`).join("")
    : "";
  $("horse-join-player-list").innerHTML = playerRows + slots;
  $("horse-join-player-list").querySelectorAll(".horse-avatar").forEach((el) => setAvatarEl(el, el.dataset.avatar));
  $("btn-horse-confirm-join").classList.toggle("hidden", !model.canJoin);
  $("btn-horse-view-joined").classList.toggle("hidden", model.state !== "joined");
}

async function openHorseGameFromHash() {
  const gameId = horseLinkGameId();
  if (!gameId || !state.currentUser) return false;
  let game = getCachedData().horseGames.find((item) => item.id === gameId);
  if (!game && workerConfigured()) {
    try {
      await refreshFromRemote();
      game = getCachedData().horseGames.find((item) => item.id === gameId);
    } catch (e) { /* cached missing state below */ }
  }
  state.horseGame = game || null;
  renderOpenHorseJoin(game);
  showScreen("screen-horse-join");
  return true;
}

$("btn-horse-confirm-join").addEventListener("click", async (e) => {
  const game = state.horseGame;
  if (!game) return;
  e.currentTarget.disabled = true;
  try {
    const res = await workerJoinOpenHorseGame(game.id, state.currentUser);
    state.horseGame = res.game;
    upsertLocalHorseGame(res.game);
    await openHorseTurnOrder();
  } catch (err) {
    await refreshFromRemote().catch(() => {});
    const fresh = getCachedData().horseGames.find((item) => item.id === game.id);
    state.horseGame = fresh || game;
    renderOpenHorseJoin(fresh);
    toast(err.message || "Couldn't join the game.", 4000);
  } finally {
    e.currentTarget.disabled = false;
  }
});

$("btn-horse-view-joined").addEventListener("click", async () => {
  await openHorseTurnOrder();
});

$("btn-horse-join-back").addEventListener("click", () => {
  history.replaceState(null, "", `${location.pathname}${location.search}`);
  showScreen("screen-user");
});

// Async (invite) games refresh from the server once on entry — see
// HORSE_PLAN.md's "in-app polling only" decision, no live interval polling.
async function openHorseTurnOrder() {
  const game = state.horseGame;
  if (game && (game.sessionType === "invite" || game.sessionType === "open")) {
    await refreshFromRemote();
    const fresh = getCachedData().horseGames.find((g) => g.id === game.id);
    if (fresh) state.horseGame = fresh;
  }
  if (state.horseGame.status === "complete") {
    renderHorseSummary();
    showScreen("screen-horse-summary");
    return;
  }
  // The match clock ran out but nobody's tallied yet — skip the turn-order
  // screen's "time's up" holding pattern (and any stuck target choice) and
  // go straight to the scores.
  if (state.horseGame.sessionType !== "live" && isTimeUp(state.horseGame)) {
    try {
      const res = await workerTallyHorseGame(state.horseGame.id);
      state.horseGame = res.game;
      upsertLocalHorseGame(res.game);
      renderHorseSummary();
      showScreen("screen-horse-summary");
      return;
    } catch (err) {
      // Fall through — still show whatever's next (choice screen or
      // turn-order) if the auto-tally couldn't reach the server.
    }
  }
  // A set just met/beat an existing bar and is waiting on the shooter's
  // target choice. The shooter gets the interactive picker; anyone else
  // reopening the game mid-choice gets a read-only "waiting on X" view —
  // see renderHorseChoiceScreen.
  if (state.horseGame.pendingChoice) {
    renderHorseChoiceScreen();
    showScreen("screen-horse-target-choice");
    return;
  }
  renderHorseTurnOrder();
  showScreen("screen-horse-turn-order");
}

function renderHorseChoiceScreen() {
  const game = state.horseGame;
  const copy = horseChoiceCopy(game);
  if (!copy) return;
  const isShooter = copy.user === state.currentUser;
  $("horse-choice-kicker").textContent = isShooter ? "YOU CLEARED IT" : `${copy.user.toUpperCase()} CLEARED IT`;
  $("horse-choice-reps").textContent = `${copy.reps}`;
  $("horse-choice-modifier").textContent = copy.modifierLabel ? `Match required: ${copy.modifierLabel}` : "";
  $("horse-choice-modifier").classList.toggle("hidden", !copy.modifierLabel);
  $("horse-choice-prompt").textContent = isShooter
    ? "How do you want to leave it for the next player?"
    : `Waiting on ${copy.user} to set the next target.`;
  $("btn-horse-choice-match").textContent = `Force the full ${copy.reps}`;
  $("btn-horse-choice-match").classList.toggle("hidden", !isShooter);
  const slider = $("horse-choice-slider");
  slider.min = "1";
  slider.max = String(copy.reps);
  slider.value = String(copy.reps);
  $("horse-choice-slider-value").textContent = String(copy.reps);
  // Nowhere to go lower than 1 — hide the custom picker entirely if the
  // shooter's reps were already 1, and always hide it for onlookers.
  $("horse-choice-custom-section").classList.toggle("hidden", !isShooter || copy.reps <= 1);
}

async function resolveHorseChoice(mode, customTarget) {
  const game = state.horseGame;
  if (!game?.pendingChoice) return;
  const user = game.pendingChoice.user;
  let updated;
  if (game.sessionType === "invite" || game.sessionType === "open") {
    try {
      const res = await workerChooseHorseTarget({ gameId: game.id, user, mode, customTarget });
      updated = res.game;
    } catch (e) {
      // Best-effort local fallback so this device's UI still progresses —
      // the server stays the source of truth and the next successful
      // refresh (see openHorseTurnOrder) reconciles it.
      toast("Couldn't sync your pick — check your connection. Your view may be out of date until it reconnects.", 5000);
      updated = chooseHorseTarget(game, { user, mode, customTarget, now: Date.now() });
    }
  } else {
    updated = chooseHorseTarget(game, { user, mode, customTarget, now: Date.now() });
  }
  state.horseGame = updated;
  upsertLocalHorseGame(updated);
  if (updated.status === "complete") {
    renderHorseSummary();
    showScreen("screen-horse-summary");
    launchConfetti("horse-summary-confetti");
    return;
  }
  await openHorseTurnOrder();
}

$("btn-horse-choice-match").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  try { await resolveHorseChoice("match"); } finally { btn.disabled = false; }
});

$("btn-horse-choice-dec").addEventListener("click", () => {
  const slider = $("horse-choice-slider");
  slider.value = String(Math.max(Number(slider.min), Number(slider.value) - 1));
  $("horse-choice-slider-value").textContent = slider.value;
});
$("btn-horse-choice-inc").addEventListener("click", () => {
  const slider = $("horse-choice-slider");
  slider.value = String(Math.min(Number(slider.max), Number(slider.value) + 1));
  $("horse-choice-slider-value").textContent = slider.value;
});
$("horse-choice-slider").addEventListener("input", (e) => {
  $("horse-choice-slider-value").textContent = e.target.value;
});

$("btn-horse-choice-custom").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  try { await resolveHorseChoice("custom", Number($("horse-choice-slider").value)); } finally { btn.disabled = false; }
});

$("btn-horse-take-turn").addEventListener("click", () => {
  beginHorseTurn(currentTurnPlayer(state.horseGame));
});

$("btn-horse-tally").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  try {
    const res = await workerTallyHorseGame(state.horseGame.id);
    state.horseGame = res.game;
    upsertLocalHorseGame(res.game);
    renderHorseSummary();
    showScreen("screen-horse-summary");
  } catch (err) {
    toast("Couldn't tally the scores — check your connection.", 3500);
  } finally {
    btn.disabled = false;
  }
});

function renderHorseLetterScreen() {
  const evt = state.horseLetterEvent;
  const game = state.horseGame;
  $("horse-letter-summary-line").textContent = evt.needed == null ? `You got ${evt.reps}` : `Needed ${evt.needed}+ · you got ${evt.reps}`;
  const collected = game.word.length - evt.lettersLeft;
  const letter = game.word[collected - 1];
  $("horse-letter-badge").textContent = letter;
  $("horse-letter-headline").textContent = `${evt.forUser === state.currentUser ? "You" : evt.forUser} picked up letter ${letter}`;
  $("horse-letter-word").innerHTML = horseWordChipsHTML(game.word, collected);
  $("horse-letter-sub").textContent = evt.justWentOut
    ? `${evt.forUser === state.currentUser ? "You're" : `${evt.forUser} is`} OUT — spelled the whole word.`
    : `${evt.lettersLeft} letter${evt.lettersLeft === 1 ? "" : "s"} left before ${evt.forUser === state.currentUser ? "you're" : `${evt.forUser} is`} out`;
  // This screen only ever shows on a failed set (missed the bar), so it
  // always gets the miss animation — re-triggered via remove/reflow/add the
  // same way updateModeCounterBadge restarts its pop.
  const badge = $("horse-letter-badge");
  badge.classList.remove("horse-letter-badge-fail");
  void badge.offsetWidth;
  badge.classList.add("horse-letter-badge-fail");
  vibrate(200);
}

$("btn-horse-letter-continue").addEventListener("click", async () => {
  if (state.horseGame.status === "complete") {
    renderHorseSummary();
    showScreen("screen-horse-summary");
  } else {
    await openHorseTurnOrder();
  }
});

$("btn-horse-letter-share").addEventListener("click", async () => {
  const { pickHorseLetterFailMessage } = workoutShareMessages || await preloadWorkoutShareMessages();
  const evt = state.horseLetterEvent;
  const game = state.horseGame;
  const nextName = game.status === "complete" ? null : currentTurnPlayer(game);
  const message = pickHorseLetterFailMessage({ name: evt.forUser, letter: game.word[game.word.length - 1 - evt.lettersLeft], nextName });
  const url = game.sessionType === "open" ? horseInviteUrl(game.id) : location.href;
  if (navigator.share) {
    try {
      await navigator.share(sharePayload("Boys Pushup Bonanza", message, url));
    } catch (e) {
      // user cancelled the share sheet — not an error
    }
    return;
  }
  try {
    await navigator.clipboard.writeText(`${message} ${url}`);
    toast("Copied to clipboard — paste it in the group chat!");
  } catch (e) {
    toast("Couldn't share automatically — copy your result manually.", 4000);
  }
});

// Guards against re-announcing the same win if renderHorseSummary happens to
// run again for a game already on screen (e.g. re-entering via the bell).
let horseWinAnnouncedForGameId = null;

function renderHorseSummary() {
  const game = state.horseGame;
  if (game.winner?.includes(state.currentUser) && horseWinAnnouncedForGameId !== game.id) {
    horseWinAnnouncedForGameId = game.id;
    speak(pickFrom(HORSE_WIN_LINES));
  }
  const rows = horseSummaryRows(game);
  $("horse-summary-crown").innerHTML = `👑 ${game.winner.map(escapeHtml).join(" & ")} wins`;
  const stats = horseSummaryStats(game);
  const roundsLabel = `${stats.rounds} round${stats.rounds === 1 ? "" : "s"}`;
  $("horse-summary-stats").textContent = stats.durationMs == null ? roundsLabel : `${roundsLabel} · ${horseFormatDuration(stats.durationMs)}`;
  $("horse-summary-list").innerHTML = rows.map((row) => {
    // Elimination ends the game with the losers all OUT; a match-timer tally
    // can end it with non-winners still in play — "letters" reads truer than
    // a false "OUT" for them.
    const subtitle = row.isWinner
      ? `Winner${row.letters === 0 ? " · never spelled a letter" : ""}`
      : row.out ? `OUT · ${row.wordSoFar}` : `${row.letters} letter${row.letters === 1 ? "" : "s"} · ${row.wordSoFar}`;
    return `
    <div class="tier1-row horse-player-row${row.isWinner ? " horse-summary-row-winner" : ""}">
      <span class="avatar-circle horse-avatar" data-avatar="${avatarForUser(row.name).id}"></span>
      <span class="horse-summary-name-col">
        <span class="horse-summary-name${row.isWinner ? "" : " horse-summary-name-out"}">${escapeHtml(row.name)}</span>
        <span class="horse-summary-subtitle">${escapeHtml(subtitle)}</span>
      </span>
      <span class="horse-summary-total">${row.totalReps}</span>
    </div>`;
  }).join("");
  $("horse-summary-list").querySelectorAll(".horse-avatar").forEach((el) => setAvatarEl(el, el.dataset.avatar));
}

$("btn-horse-rematch").addEventListener("click", () => {
  state.horseSetupPlayers = state.horseGame ? [...state.horseGame.turnOrder] : [state.currentUser];
  renderHorseSetup(true);
  guardLeaveWorkout(() => showScreen("screen-horse-setup"));
});

$("btn-horse-share").addEventListener("click", async () => {
  const game = state.horseGame;
  if (!game) return;
  const rows = horseSummaryRows(game);
  const stats = horseSummaryStats(game);
  const winners = game.winner || [];
  const { pickHorseCompleteMessage } = workoutShareMessages || await preloadWorkoutShareMessages();
  const intro = pickHorseCompleteMessage({
    winnerText: winners.join(" & "),
    winnerIsPlural: winners.length > 1,
    word: game.word,
    rounds: stats.rounds,
    durationText: stats.durationMs != null ? horseFormatDuration(stats.durationMs) : null,
    loserCount: Math.max(0, rows.length - winners.length),
    topTotal: Math.max(0, ...rows.map((r) => r.totalReps)),
  });
  const text = `${intro}\n${rows.map((r) => `${r.isWinner ? "👑" : "❌"} ${r.name} — ${r.isWinner ? "Winner" : r.out ? `OUT · ${r.wordSoFar}` : `${r.wordSoFar || "no letters"}`}`).join("\n")}`;
  if (navigator.share) {
    try { await navigator.share({ text }); } catch (e) { /* user cancelled the share sheet */ }
  } else if (navigator.clipboard) {
    await navigator.clipboard.writeText(text);
    toast("Copied results to clipboard", 2500);
  }
});

// ------------------- Tug of War mode -------------------
// Mirrors the Horse section above structurally: pure rules live in
// tug-of-war.js, pure display helpers in screens/tug-of-war.js, and this
// section wires DOM + Worker calls exactly the way Horse's does. See the
// design doc for the full 7-screen spec.

let towInviteExpanded = false;

function towAllSetupPlayers() {
  return [...state.towSetupTeams.a, ...state.towSetupTeams.b];
}

function towTeamRowHTML(name, readOnly) {
  const isSelf = name === state.currentUser;
  const trailing = readOnly ? "" : `
    <span class="tow-swap-icon" aria-hidden="true">⇄</span>
    <button type="button" class="icon-btn" data-remove-tow-player="${escapeHtml(name)}" aria-label="Remove ${escapeHtml(name)}">✕</button>`;
  return `
  <div class="tier1-row tow-player-row${isSelf ? " tow-row-self" : ""}" data-tow-player-row="${escapeHtml(name)}">
    <span class="avatar-circle tow-avatar" data-avatar="${avatarForUser(name).id}"></span>
    <span class="tow-player-name">${escapeHtml(name)}${isSelf ? " (you)" : ""}</span>
    ${trailing}
  </div>`;
}

function towWaitingRowsHTML(count) {
  let html = "";
  for (let i = 0; i < count; i += 1) {
    html += `<div class="tier1-row tow-player-row tow-waiting-row"><span class="tow-waiting-icon" aria-hidden="true">＋</span><span class="tow-player-name tow-waiting-label">Waiting…</span></div>`;
  }
  return html;
}

function renderTowStatUI() {
  $("tow-target-value").textContent = String(state.towTarget);
  $("tow-rounds-value").textContent = String(state.towRounds);
  const game = state.towGame;
  const inLobby = !!(game && game.sessionType === "open" && game.status === "lobby");
  const deathBtn = $("btn-tow-death-match");
  deathBtn.setAttribute("aria-pressed", String(inLobby ? game.deathMatch : state.towDeathMatch));
  deathBtn.classList.toggle("hidden", inLobby);
}

function renderTowSessionUI() {
  document.querySelectorAll("#tow-session-select .segment[data-tow-session]").forEach((s) => {
    const active = s.dataset.towSession === state.towSessionType;
    s.classList.toggle("active", active);
    s.setAttribute("aria-selected", String(active));
  });
  const on = groupsOn();
  $("tow-session-online-label").textContent = on ? "Invite" : "Pick team";
  $("tow-session-open-label").textContent = on ? "Group" : "Open";
  syncSessionTypeIcons("tow-session-select", on);
  document.querySelector('#tow-session-select [data-tow-session="open"]').disabled = on && !activeGroup();
  $("tow-session-public-tab").classList.toggle("hidden", !on);
  const type = state.towSessionType === "online" ? "invite" : state.towSessionType;
  $("tow-session-note").textContent = lobbySessionNote(type, {
    live: "Pass one phone around the room, turn by turn.",
    invite: "Everyone gets a turn notification, take your burst whenever.",
    open: "Share a join link, anyone taps in until both teams fill or you hit Start.",
  });
  $("tow-max-players-section").classList.toggle("hidden", !on || !isLobbyType(state.towSessionType));
  $("tow-max-players").innerHTML = maxPlayersHTML(state.towMaxPlayers, "data-tow-max");
}

$("tow-max-players").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-tow-max]");
  if (!btn) return;
  state.towMaxPlayers = Number(btn.dataset.towMax);
  renderTowSessionUI();
});

// Renders the TEAMS section for both the normal setup state and the Open
// "filling up" lobby state (screen 1b) — same screen, different data source
// and a few toggled controls, per the spec.
function renderTowTeamsUI() {
  const game = state.towGame;
  const inLobby = !!(game && game.sessionType === "open" && game.status === "lobby");
  const isOpenSetup = isLobbyType(state.towSessionType);
  const isHost = inLobby ? game.createdBy === state.currentUser : true;
  const nameA = inLobby ? game.teams.a.name : state.towTeamNames.a;
  const nameB = inLobby ? game.teams.b.name : state.towTeamNames.b;
  const playersA = inLobby ? game.teams.a.players : state.towSetupTeams.a;
  const playersB = inLobby ? game.teams.b.players : state.towSetupTeams.b;
  const readOnly = inLobby;

  $("tow-team-a-name").textContent = nameA;
  $("tow-team-b-name").textContent = nameB;
  const mineA = playersA.includes(state.currentUser);
  const mineB = playersB.includes(state.currentUser);
  $("tow-team-a-name").classList.toggle("tow-team-name-mine", mineA);
  $("tow-team-b-name").classList.toggle("tow-team-name-mine", mineB);
  $("tow-team-a-summary").classList.toggle("tow-team-summary-mine", mineA);
  $("tow-team-b-summary").classList.toggle("tow-team-summary-mine", mineB);

  const perSide = inLobby ? Math.ceil(game.rosterSize / 2) : 0;
  $("tow-team-a-count").classList.toggle("hidden", !inLobby);
  $("tow-team-b-count").classList.toggle("hidden", !inLobby);
  if (inLobby) {
    $("tow-team-a-count").textContent = `${playersA.length}/${perSide}`;
    $("tow-team-b-count").textContent = `${playersB.length}/${perSide}`;
  }

  $("tow-team-a-list").innerHTML = playersA.map((n) => towTeamRowHTML(n, readOnly)).join("")
    + (inLobby ? towWaitingRowsHTML(Math.max(0, perSide - playersA.length)) : "");
  $("tow-team-b-list").innerHTML = playersB.map((n) => towTeamRowHTML(n, readOnly)).join("")
    + (inLobby ? towWaitingRowsHTML(Math.max(0, perSide - playersB.length)) : "");
  $("tow-team-a-list").querySelectorAll(".tow-avatar").forEach((el) => setAvatarEl(el, el.dataset.avatar));
  $("tow-team-b-list").querySelectorAll(".tow-avatar").forEach((el) => setAvatarEl(el, el.dataset.avatar));

  $("btn-tow-setup-share").classList.toggle("hidden", !(inLobby && isHost));
  $("tow-session-type-section").classList.toggle("hidden", inLobby);
  $("btn-tow-invite-more").classList.toggle("hidden", inLobby || isOpenSetup);
  $("tow-invite-candidates").classList.add("hidden");
  // Open setup has no assigned players yet, so shuffling teams makes no
  // sense — but the auto-generated team names still can (and should) be
  // reroll-able before sharing the join link.
  $("tow-team-actions").classList.toggle("hidden", inLobby);
  $("btn-tow-shuffle-teams").classList.toggle("hidden", inLobby || isOpenSetup);
  $("tow-shuffle-hint").classList.toggle("hidden", inLobby || isOpenSetup);
  $("tow-open-hint").classList.toggle("hidden", !(isOpenSetup || inLobby));

  // In the lobby, target/rounds are locked in — show them as a plain
  // stated line instead of the editable stepper section, and drop the
  // "Teams" label since the two team cards speak for themselves.
  $("tow-stat-section").classList.toggle("hidden", inLobby);
  $("tow-lobby-stats").classList.toggle("hidden", !inLobby);
  if (inLobby) {
    $("tow-lobby-stats").textContent = `Target ${game.target} · ${game.rounds} round${game.rounds === 1 ? "" : "s"}${game.deathMatch ? " · Death match" : ""}`;
  }
  $("tow-teams-label").classList.toggle("hidden", inLobby);
  if (isOpenSetup || inLobby) {
    $("tow-open-hint").textContent = !inLobby || isHost
      ? "Joiners tap a link and land in whichever team has room"
      : `Waiting on ${game.createdBy} to start the match…`;
  }

  const startBtn = $("btn-tow-start");
  const abortBtn = $("btn-tow-abort");
  if (inLobby) {
    const total = playersA.length + playersB.length;
    startBtn.classList.toggle("hidden", !isHost);
    startBtn.textContent = `Start now (${total}/${game.rosterSize})`;
    startBtn.disabled = playersA.length < 1 || playersB.length < 1;
    abortBtn.classList.toggle("hidden", !isHost);
  } else {
    startBtn.classList.remove("hidden");
    startBtn.textContent = "Start match";
    startBtn.disabled = !isOpenSetup && (playersA.length < 1 || playersB.length < 1);
    abortBtn.classList.add("hidden");
  }
}

// mode: "reset" (fresh setup, e.g. from the Explore card), "rematch" (seed
// from the just-finished game's settings/rosters), or "keep" (re-render only
// — used right after creating an Open lobby, so the fresh game stays put).
function renderTowSetup(mode = "reset") {
  if (mode === "reset") {
    state.towGame = null;
    state.towTarget = 300;
    state.towRounds = 5;
    state.towSessionType = "live";
    state.towDeathMatch = false;
    state.towSetupTeams = towAutoBalanceTeams([state.currentUser]);
    state.towTeamNames = randomTowTeamNames();
  } else if (mode === "rematch") {
    const finished = state.towGame;
    if (finished) {
      state.towTarget = finished.target;
      state.towRounds = finished.rounds;
      state.towSessionType = finished.sessionType === "open" ? "live" : finished.sessionType;
      state.towDeathMatch = !!finished.deathMatch;
      state.towSetupTeams = { a: [...finished.teams.a.players], b: [...finished.teams.b.players] };
      state.towTeamNames = { a: finished.teams.a.name, b: finished.teams.b.name };
    }
    state.towGame = null;
  }
  towInviteExpanded = false;
  renderTowStatUI();
  renderTowSessionUI();
  renderTowTeamsUI();
}

$("btn-tow-setup-back").addEventListener("click", () => {
  guardLeaveWorkout(() => showScreen("screen-explore-modes"));
});

function towStepper(key, delta, min, max) {
  state[key] = Math.min(max, Math.max(min, state[key] + delta));
  renderTowStatUI();
}
$("btn-tow-target-dec").addEventListener("click", () => towStepper("towTarget", -10, 10, 5000));
$("btn-tow-target-inc").addEventListener("click", () => towStepper("towTarget", 10, 10, 5000));
$("btn-tow-rounds-dec").addEventListener("click", () => towStepper("towRounds", -1, 1, 30));
$("btn-tow-rounds-inc").addEventListener("click", () => towStepper("towRounds", 1, 1, 30));

$("btn-tow-death-match").addEventListener("click", () => {
  state.towDeathMatch = !state.towDeathMatch;
  renderTowStatUI();
});

$("tow-session-select").addEventListener("click", (e) => {
  const btn = e.target.closest(".segment[data-tow-session]");
  if (!btn || btn.disabled) return;
  state.towSessionType = btn.dataset.towSession;
  renderTowSessionUI();
  renderTowTeamsUI();
});

$("btn-tow-invite-more").addEventListener("click", () => {
  towInviteExpanded = !towInviteExpanded;
  const candidates = $("tow-invite-candidates");
  const known = orderedUserNames(getAllSessionsForDisplay(), state.currentUser)
    .filter((name) => !towAllSetupPlayers().includes(name));
  candidates.classList.toggle("hidden", !towInviteExpanded);
  if (towInviteExpanded) {
    candidates.innerHTML = known.length
      ? known.map((name) => `
        <button type="button" class="tier1-row tow-player-row tow-candidate-row" data-add-tow-player="${escapeHtml(name)}">
          <span class="avatar-circle tow-avatar" data-avatar="${avatarForUser(name).id}"></span>
          <span class="tow-player-name">${escapeHtml(name)}</span>
        </button>`).join("")
      : `<p class="screen-sub">Nobody else has flexed yet.</p>`;
    candidates.querySelectorAll(".tow-avatar").forEach((el) => setAvatarEl(el, el.dataset.avatar));
  }
});

$("tow-invite-candidates").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-add-tow-player]");
  if (!btn) return;
  const name = btn.dataset.addTowPlayer;
  if (!towAllSetupPlayers().includes(name)) {
    const side = state.towSetupTeams.a.length <= state.towSetupTeams.b.length ? "a" : "b";
    state.towSetupTeams = { ...state.towSetupTeams, [side]: [...state.towSetupTeams[side], name] };
  }
  towInviteExpanded = false;
  $("tow-invite-candidates").classList.add("hidden");
  renderTowTeamsUI();
});

function towTeamListClick(e) {
  if (state.towGame && state.towGame.status === "lobby") return; // read-only once real joins are live
  const removeBtn = e.target.closest("[data-remove-tow-player]");
  if (removeBtn) {
    const name = removeBtn.dataset.removeTowPlayer;
    state.towSetupTeams = { a: state.towSetupTeams.a.filter((n) => n !== name), b: state.towSetupTeams.b.filter((n) => n !== name) };
    renderTowTeamsUI();
    return;
  }
  const row = e.target.closest("[data-tow-player-row]");
  if (row) {
    state.towSetupTeams = towSwapPlayerSide(state.towSetupTeams, row.dataset.towPlayerRow);
    renderTowTeamsUI();
  }
}
$("tow-team-a-list").addEventListener("click", towTeamListClick);
$("tow-team-b-list").addEventListener("click", towTeamListClick);

$("btn-tow-reroll-names").addEventListener("click", () => {
  state.towTeamNames = randomTowTeamNames();
  renderTowTeamsUI();
});
$("btn-tow-shuffle-teams").addEventListener("click", () => {
  state.towSetupTeams = towAutoBalanceTeams(towAllSetupPlayers());
  renderTowTeamsUI();
});

async function shareTowInvite() {
  const game = state.towGame;
  if (!game) return;
  const url = towInviteUrl(game.id);
  const { pickTowInviteMessage } = workoutShareMessages || await preloadWorkoutShareMessages();
  const text = pickTowInviteMessage({
    createdBy: game.createdBy,
    teamA: game.teams.a.name,
    teamB: game.teams.b.name,
    target: game.target,
    rounds: game.rounds,
    teamAPlayers: game.teams.a.players,
    teamBPlayers: game.teams.b.players,
    rosterSize: game.rosterSize,
  });
  if (navigator.share) {
    try { await navigator.share(sharePayload("Tug of War", text, url)); } catch (e) { /* cancelled */ }
  } else if (navigator.clipboard) {
    await navigator.clipboard.writeText(`${text} ${url}`);
    toast("Invite link copied", 2500);
  }
}
$("btn-tow-setup-share").addEventListener("click", shareTowInvite);

$("btn-tow-abort").addEventListener("click", async (e) => {
  const game = state.towGame;
  if (!game) return;
  if (!confirm("Abort this Tug of War session? Everyone who's joined will be booted.")) return;
  const button = e.currentTarget;
  button.disabled = true;
  try {
    const res = await workerCancelOpenTowGame(game.id, state.currentUser);
    upsertLocalTowGame(res.game);
    state.towGame = null;
    toast("Session aborted", 2500);
    guardLeaveWorkout(() => showScreen("screen-explore-modes"));
  } catch (err) {
    toast(err.message || "Couldn't abort — check your connection.", 4000);
  } finally {
    button.disabled = false;
  }
});

$("btn-tow-start").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  const game = state.towGame;

  // Already-created Open lobby — this tap means "Start now".
  if (game && game.sessionType === "open" && game.status === "lobby") {
    btn.disabled = true;
    try {
      const res = await workerStartOpenTowGame(game.id, state.currentUser);
      state.towGame = res.game;
      upsertLocalTowGame(res.game);
      await openTowMatch({ skipRefresh: true });
    } catch (err) {
      toast(err.message || "Couldn't start the match — check your connection.", 4000);
    } finally {
      btn.disabled = false;
    }
    return;
  }

  if (isLobbyType(state.towSessionType)) {
    btn.disabled = true;
    try {
      const res = await workerCreateTowGame({
        target: state.towTarget,
        rounds: state.towRounds,
        sessionType: "open",
        createdBy: state.currentUser,
        deathMatch: state.towDeathMatch,
        teams: { a: { name: state.towTeamNames.a }, b: { name: state.towTeamNames.b } },
        ...lobbyAudiencePayload(state.towSessionType, state.towMaxPlayers),
      });
      state.towGame = res.game;
      upsertLocalTowGame(res.game);
      renderTowSetup("keep");
    } catch (err) {
      toast(err.message || "Couldn't create the game — check your connection and try again.", 4000);
    } finally {
      btn.disabled = false;
    }
    return;
  }

  if (state.towSetupTeams.a.length < 1 || state.towSetupTeams.b.length < 1) return;
  const input = {
    target: state.towTarget,
    rounds: state.towRounds,
    sessionType: state.towSessionType,
    createdBy: state.currentUser,
    deathMatch: state.towDeathMatch,
    teams: {
      a: { name: state.towTeamNames.a, players: state.towSetupTeams.a },
      b: { name: state.towTeamNames.b, players: state.towSetupTeams.b },
    },
  };

  if (state.towSessionType === "online") {
    btn.disabled = true;
    try {
      const res = await workerCreateTowGame(input);
      state.towGame = res.game;
      upsertLocalTowGame(res.game);
      await openTowMatch({ skipRefresh: true });
    } catch (err) {
      toast(err.message || "Couldn't create the game — check your connection and try again.", 4000);
    } finally {
      btn.disabled = false;
    }
    return;
  }

  state.towGame = createTugOfWarGame(input);
  showTowHandoff();
});

// ---- Join screen (a new player tapping the #tow= invite link) ----

function towLinkGameId() {
  return location.hash.match(/^#tow=([a-z0-9-]{1,64})$/)?.[1] || null;
}

function renderTowJoin(game) {
  const model = openTowJoinModel(game, state.currentUser);
  $("tow-join-title").textContent = model.title;
  $("tow-join-sub").textContent = model.state === "ready"
    ? `${model.slotsLeft} slot${model.slotsLeft === 1 ? "" : "s"} left`
    : model.state === "joined" ? "You're already in."
      : model.state === "full" ? "Both teams are full."
        : model.state === "started" ? "This match has already started."
          : model.state === "cancelled" ? "The host cancelled this game."
            : "";
  if (game && game.teams) {
    $("tow-join-team-a-name").textContent = game.teams.a.name;
    $("tow-join-team-b-name").textContent = game.teams.b.name;
    $("tow-join-team-a-list").innerHTML = game.teams.a.players.map((n) => towTeamRowHTML(n, true)).join("");
    $("tow-join-team-b-list").innerHTML = game.teams.b.players.map((n) => towTeamRowHTML(n, true)).join("");
    $("tow-join-team-a-list").querySelectorAll(".tow-avatar").forEach((el) => setAvatarEl(el, el.dataset.avatar));
    $("tow-join-team-b-list").querySelectorAll(".tow-avatar").forEach((el) => setAvatarEl(el, el.dataset.avatar));
  } else {
    $("tow-join-team-a-list").innerHTML = "";
    $("tow-join-team-b-list").innerHTML = "";
  }
  $("btn-tow-confirm-join").classList.toggle("hidden", !model.canJoin);
  $("btn-tow-view-joined").classList.toggle("hidden", model.state !== "joined");
}

async function openTowGameFromHash() {
  const gameId = towLinkGameId();
  if (!gameId || !state.currentUser) return false;
  let game = getCachedData().towGames.find((item) => item.id === gameId);
  if (!game && workerConfigured()) {
    try {
      await refreshFromRemote();
      game = getCachedData().towGames.find((item) => item.id === gameId);
    } catch (e) { /* offline or Worker unreachable; show what we have */ }
  }
  state.towGame = game || null;
  renderTowJoin(game);
  showScreen("screen-tow-join");
  return true;
}

$("btn-tow-confirm-join").addEventListener("click", async (e) => {
  const game = state.towGame;
  if (!game) return;
  const button = e.currentTarget;
  button.disabled = true;
  try {
    const res = await workerJoinOpenTowGame(game.id, state.currentUser);
    state.towGame = res.game;
    upsertLocalTowGame(res.game);
    renderTowSetup("keep");
    showScreen("screen-tow-setup");
  } catch (err) {
    toast(err.message || "Couldn't join — check your connection.", 4000);
    const fresh = getCachedData().towGames.find((item) => item.id === game.id);
    state.towGame = fresh || game;
    renderTowJoin(fresh);
  } finally {
    button.disabled = false;
  }
});

$("btn-tow-view-joined").addEventListener("click", async () => {
  await openTowMatch();
});

$("btn-tow-join-back").addEventListener("click", () => {
  guardLeaveWorkout(() => showScreen("screen-explore-modes"));
});

// ---- Match view (the rope) ----

function renderTowRopeInto(fillId, chevronId, game) {
  const rope = towRopeModel(game);
  const pct = rope.position * 100;
  const fill = $(fillId);
  const chevron = $(chevronId);
  fill.style.left = pct >= 50 ? "50%" : `${pct}%`;
  fill.style.width = `${Math.abs(pct - 50)}%`;
  fill.classList.toggle("tow-rope-fill-a", rope.leadingSide === "a");
  fill.classList.toggle("tow-rope-fill-b", rope.leadingSide === "b");
  chevron.style.left = `${pct}%`;
  chevron.textContent = rope.leadingSide === "a" ? "◀" : rope.leadingSide === "b" ? "▶" : "•";
  chevron.classList.toggle("tow-rope-chevron-a", rope.leadingSide === "a");
  chevron.classList.toggle("tow-rope-chevron-b", rope.leadingSide === "b");
}

function renderTowMatch() {
  const game = state.towGame;
  if (!game) return;
  $("tow-round-pill").textContent = game.sudden ? `Sudden death · Round ${game.round}` : `Round ${game.round}/${game.rounds}`;
  $("tow-match-team-a-name").textContent = game.teams.a.name;
  $("tow-match-team-b-name").textContent = game.teams.b.name;
  $("tow-match-team-a-score").textContent = String(game.scores.a);
  $("tow-match-team-b-score").textContent = String(game.scores.b);
  $("tow-match-target-value").textContent = String(game.target);
  renderTowRopeInto("tow-rope-fill", "tow-rope-chevron", game);
  $("tow-remaining-a").textContent = towRemainingLabel(game, "a");
  $("tow-remaining-b").textContent = towRemainingLabel(game, "b");

  const rows = towPlayerRows(game);
  $("tow-mini-tiles").innerHTML = rows.map((r) => `
    <div class="tow-mini-tile tow-mini-tile-${r.team}">
      <span class="avatar-circle tow-avatar" data-avatar="${avatarForUser(r.name).id}"></span>
      <span class="tow-mini-name">${escapeHtml(r.name)}</span>
      <span class="tow-mini-reps">${r.reps}</span>
    </div>`).join("");
  $("tow-mini-tiles").querySelectorAll(".tow-avatar").forEach((el) => setAvatarEl(el, el.dataset.avatar));

  const status = towTurnStatusCopy(game, state.currentUser);
  $("btn-tow-take-burst").classList.toggle("hidden", !status.cta);
  if (status.cta) $("btn-tow-take-burst").textContent = status.cta;
  $("tow-match-status").textContent = status.waiting || "";
  $("tow-match-status").classList.toggle("hidden", !status.waiting);

  // Reminding only makes sense for async games where someone else is
  // dragging their feet — same rule as Horse's btn-horse-remind.
  const isRemote = game.sessionType === "online" || game.sessionType === "open";
  const upNow = towCurrentTurnPlayer(game);
  $("btn-tow-remind").classList.toggle("hidden", !isRemote || game.status !== "active" || upNow === state.currentUser);
}

// Central re-render + navigation after any Tug of War state change — same
// role as Horse's openHorseTurnOrder.
async function openTowMatch({ skipRefresh = false } = {}) {
  const game = state.towGame;
  if (!game) return;
  if (!skipRefresh && game.sessionType !== "live") {
    const fresh = getCachedData().towGames.find((g) => g.id === game.id);
    if (fresh) state.towGame = fresh;
  }
  if (state.towGame.status === "complete" || state.towGame.status === "voided") {
    renderTowSummary();
    showScreen("screen-tow-summary");
    return;
  }
  if (state.towGame.status === "lobby") {
    renderTowSetup("keep");
    showScreen("screen-tow-setup");
    return;
  }
  renderTowMatch();
  showScreen("screen-tow-match");
}

$("btn-tow-match-back").addEventListener("click", () => {
  guardLeaveWorkout(() => showScreen("screen-explore-modes"));
});

$("btn-tow-take-burst").addEventListener("click", () => {
  const game = state.towGame;
  if (!game) return;
  if (game.sessionType === "live") {
    showTowHandoff();
  } else {
    beginTowBurst(state.currentUser);
  }
});

async function shareTowReminder() {
  const { pickTowReminderMessage } = workoutShareMessages || await preloadWorkoutShareMessages();
  const game = state.towGame;
  const name = towCurrentTurnPlayer(game);
  const team = towCurrentTurnTeam(game);
  const message = pickTowReminderMessage({ name, teamName: game.teams[team].name, remaining: towRemainingLabel(game, team) });
  const url = game.sessionType === "open" ? towInviteUrl(game.id) : location.href;
  if (navigator.share) {
    try {
      await navigator.share(sharePayload("Boys Pushup Bonanza", message, url));
    } catch (e) {
      // user cancelled the share sheet — not an error
    }
    return;
  }
  try {
    await navigator.clipboard.writeText(`${message} ${url}`);
    toast("Copied to clipboard — go nag them!");
  } catch (e) {
    toast("Couldn't share automatically — copy your reminder manually.", 4000);
  }
}
$("btn-tow-remind").addEventListener("click", shareTowReminder);

// ---- Live handoff (pass-the-phone) ----

function showTowHandoff() {
  const game = state.towGame;
  const name = towCurrentTurnPlayer(game);
  const team = towCurrentTurnTeam(game);
  $("tow-handoff-round").textContent = game.sudden ? `SUDDEN DEATH · ROUND ${game.round}` : `ROUND ${game.round} OF ${game.rounds}`;
  setAvatarEl($("tow-handoff-avatar"), avatarForUser(name).id, "4.5rem");
  $("tow-handoff-heading").textContent = `Pass to ${name}`;
  $("tow-handoff-sub").textContent = `${game.teams[team].name} · up next`;
  $("btn-tow-handoff-ready").textContent = `Ready, ${name}`;
  showScreen("screen-tow-handoff");
}

$("btn-tow-handoff-ready").addEventListener("click", () => {
  beginTowBurst(towCurrentTurnPlayer(state.towGame));
});

// Jumps screen-workout to a specific player's turn — same pass-the-phone
// relabeling trick as Horse's beginHorseTurn.
function beginTowBurst(name) {
  state.pushupMode = "tow";
  preserveNextModeSelection = true;
  guardLeaveWorkout(() => showScreen("screen-workout"));
  $("workout-username").textContent = name;
  setAvatarEl($("workout-avatar"), avatarForUser(name).id, "2rem");
  startWorkout();
}

// ---- Burst complete (the rope payoff) ----

function renderTowBurstComplete() {
  const game = state.towGame;
  const evt = state.towBurstEvent;
  if (!game || !evt) return;
  $("tow-burst-added").textContent = `+${evt.delta}`;
  $("tow-burst-team-line").textContent = `added to ${game.teams[evt.team].name}`;
  renderTowRopeInto("tow-burst-rope-fill", "tow-burst-rope-chevron", game);
  $("tow-burst-status").textContent = towBurstResultCopy(game, evt.team);

  const nextName = game.status === "active" ? towCurrentTurnPlayer(game) : null;
  const nextTeam = nextName ? towCurrentTurnTeam(game) : null;
  $("tow-burst-upnext").classList.toggle("hidden", !nextName);
  if (nextName) {
    setAvatarEl($("tow-upnext-avatar"), avatarForUser(nextName).id);
    $("tow-upnext-name").textContent = nextName;
    $("tow-upnext-team").textContent = game.teams[nextTeam].name;
  }
}

async function shareTowBurstBrag() {
  const { pickTowBurstBragMessage } = workoutShareMessages || await preloadWorkoutShareMessages();
  const game = state.towGame;
  const evt = state.towBurstEvent;
  if (!game || !evt) return;
  const nextName = game.status === "active" ? towCurrentTurnPlayer(game) : null;
  const nextTeam = nextName ? towCurrentTurnTeam(game) : null;
  const message = pickTowBurstBragMessage({
    name: evt.user,
    teamName: game.teams[evt.team].name,
    delta: evt.delta,
    score: game.scores[evt.team],
    remaining: towRemainingLabel(game, evt.team),
    isGameOver: game.status === "complete",
    won: game.status === "complete" && game.winner === evt.team,
    nextName,
    nextTeamName: nextTeam ? game.teams[nextTeam].name : null,
  });
  const url = location.href;
  if (navigator.share) {
    try {
      await navigator.share(sharePayload("Boys Pushup Bonanza", message, url));
    } catch (e) {
      // user cancelled the share sheet — not an error
    }
    return;
  }
  try {
    await navigator.clipboard.writeText(`${message} ${url}`);
    toast("Copied to clipboard — go brag.");
  } catch (e) {
    toast("Couldn't share automatically — copy your brag manually.", 4000);
  }
}
$("btn-tow-burst-brag").addEventListener("click", shareTowBurstBrag);

$("btn-tow-burst-continue").addEventListener("click", async () => {
  const game = state.towGame;
  if (!game) {
    showScreen("screen-explore-modes");
    return;
  }
  if (game.status === "complete" || game.status === "voided") {
    renderTowSummary();
    showScreen("screen-tow-summary");
    return;
  }
  if (game.sessionType === "live") {
    showTowHandoff();
  } else {
    await openTowMatch();
  }
});

// ---- Match summary ----

function renderTowSummary() {
  const game = state.towGame;
  if (!game) return;
  const model = towSummaryModel(game);
  $("tow-summary-winner").innerHTML = model.winnerName ? `${escapeHtml(model.winnerName)} wins 🎉` : "Match voided — not enough players";
  renderTowRopeInto("tow-summary-rope-fill", "tow-summary-rope-chevron", game);
  $("tow-summary-teams").innerHTML = model.teams.map((t) => `
    <div class="tow-summary-team-block${t.isWinner ? " tow-summary-team-winner" : ""}">
      <div class="tow-summary-team-header">
        <span class="tow-summary-team-name">${escapeHtml(t.name)}</span>
        <span class="tow-summary-team-total">${t.total}</span>
      </div>
      <div class="tow-summary-players">
        ${t.players.map((p) => `
        <div class="tow-summary-player-row">
          <span class="avatar-circle tow-avatar" data-avatar="${avatarForUser(p.name).id}"></span>
          <span class="tow-player-name">${escapeHtml(p.name)}</span>
          <span class="tow-player-reps">${p.reps}</span>
        </div>`).join("")}
      </div>
    </div>`).join("");
  $("tow-summary-teams").querySelectorAll(".tow-avatar").forEach((el) => setAvatarEl(el, el.dataset.avatar));
  if (game.winner) launchConfetti("tow-summary-confetti");
}

$("btn-tow-rematch").addEventListener("click", () => {
  renderTowSetup("rematch");
  guardLeaveWorkout(() => showScreen("screen-tow-setup"));
});

$("btn-tow-share").addEventListener("click", async () => {
  const game = state.towGame;
  if (!game) return;
  const model = towSummaryModel(game);
  const text = `🪢 TUG OF WAR IS OVER. ${model.winnerName ? `${model.winnerName} wins` : "No winner"} — ${model.teams.map((t) => `${t.name} ${t.total}`).join(" vs. ")}.\n`
    + model.teams.map((t) => `${t.isWinner ? "🎉" : "❌"} ${t.name} (${t.total}): ${t.players.map((p) => `${p.name} ${p.reps}`).join(", ")}`).join("\n");
  if (navigator.share) {
    try { await navigator.share({ text }); } catch (e) { /* user cancelled the share sheet */ }
  } else if (navigator.clipboard) {
    await navigator.clipboard.writeText(text);
    toast("Copied results to clipboard", 2500);
  }
});

// ------------------- Horse mode: Games tab (async invite notifications) -------------------
// Only invite/async games ever need an entry here — Live pass-the-phone games
// are entirely resolved within the single active session they're started in.
// Every active invite game this user is part of — "turn"/"invite" are
// actionable (light the dot badge), "waiting" just means they're in a game
// that's progressing without them right now. See renderGamesScreen below for
// how this feeds the Open/Active/Recent toggle.
// Other players in the game besides `user` — appended to bell rows so two
// concurrent games (identical "Your turn in Horse" text otherwise) read as
// distinguishable at a glance instead of two copies of the same line.
function otherHorsePlayers(game, user) {
  return game.turnOrder.filter((name) => name !== user).join(", ");
}

function pendingHorseItems() {
  const user = state.currentUser;
  if (!user) return [];
  const games = getCachedData().horseGames || [];
  const items = [];
  for (const game of games) {
    if (game.status !== "active" || !["invite", "open"].includes(game.sessionType)) continue;
    if (!game.turnOrder.includes(user)) continue;
    const opponents = otherHorsePlayers(game, user);
    // Open host, bar already set, Start not pressed yet — currentTurnPlayer
    // still resolves to the host (see horse.js's finalizeTarget pre-start
    // branch), but there's nothing to "beat" yet. Alone, that's just noise;
    // with challengers waiting, it's "come review the lobby and start" —
    // not "take another set" — so it gets its own "joined" item below.
    const hostWaitingToStart = game.sessionType === "open" && user === game.createdBy
      && game.startedAt == null && game.target != null;
    // Solo host, nobody's joined the open lobby yet — no notification-worthy
    // "come review and start" moment, but the Games tab is a hub for every
    // game you're in, not just a notifier, so the lobby still needs to show
    // up somewhere (to share the invite again, or just confirm it exists).
    if (hostWaitingToStart && game.turnOrder.length === 1) {
      items.push({ kind: "hosting", gameId: game.id, opponents });
    } else if (isTimeUp(game)) {
      items.push({ kind: "expired", gameId: game.id, opponents });
    } else if (game.pendingChoice && game.pendingChoice.user === user) {
      // currentTurnPlayer still resolves to the shooter while their choice
      // is pending — call it out separately from "turn" so the bell doesn't
      // say "do your set" when it's actually "pick the next target".
      items.push({ kind: "choosing", gameId: game.id, opponents });
    } else if (hostWaitingToStart) {
      const newest = game.turnOrder.slice(1).sort((a, b) => (game.players[b]?.joinedAt || 0) - (game.players[a]?.joinedAt || 0))[0];
      items.push({ kind: "joined", gameId: game.id, name: newest, opponents });
    } else if (currentTurnPlayer(game) === user) {
      items.push({ kind: "turn", gameId: game.id, targetLabel: horseTargetLabel(game), opponents });
    } else if (game.sessionType === "invite" && user !== game.createdBy && !game.sets.some((s) => s.user === user)) {
      items.push({ kind: "invite", gameId: game.id, from: game.createdBy, opponents });
    } else {
      items.push({ kind: "waiting", gameId: game.id, upNow: currentTurnPlayer(game), opponents });
    }
  }
  return items;
}

// Tug of War's async (Online/Open, post-start) equivalent of pendingHorseItems
// above — Live pass-the-phone games never need a bell entry, same reasoning.
function otherTowPlayers(game, user) {
  return [...game.teams.a.players, ...game.teams.b.players].filter((n) => n !== user).join(", ");
}

function pendingTowItems() {
  const user = state.currentUser;
  if (!user) return [];
  const games = getCachedData().towGames || [];
  const items = [];
  for (const game of games) {
    if (game.sessionType === "live" || !game.teams || !["active", "lobby"].includes(game.status)) continue;
    const inGame = game.teams.a.players.includes(user) || game.teams.b.players.includes(user);
    if (!inGame) continue;
    const opponents = otherTowPlayers(game, user);
    if (game.status === "lobby") {
      // Open session sitting in its pre-start lobby — Horse's equivalent
      // (hostWaitingToStart/"joined") names the newest joiner via
      // players[name].joinedAt, but Tug of War tracks no per-player join
      // time, so this just lists whoever's in via `opponents`.
      const allPlayers = [...game.teams.a.players, ...game.teams.b.players];
      // Muted while the host is already sitting on this exact lobby screen —
      // the bell exists to pull them TO this page, so wiggling/dotting once
      // they're already here is just noise (still listed if they open the
      // dropdown, just not clamoring for attention).
      const viewingThisLobby = state.screen === "screen-tow-setup" && state.towGame?.id === game.id && state.towGame?.status === "lobby";
      if (user === game.createdBy) {
        // Solo host, nobody's joined yet — no notification-worthy "come
        // start" moment, but the Games tab is a hub for every game you're
        // in, not just a notifier, so the lobby still needs to show up
        // somewhere (to share the invite again, or just confirm it exists).
        if (allPlayers.length === 1) {
          items.push({ mode: "tow", kind: "hosting", gameId: game.id, creator: game.createdBy, opponents, muted: viewingThisLobby });
        } else {
          items.push({ mode: "tow", kind: "ready", gameId: game.id, creator: game.createdBy, opponents, muted: viewingThisLobby });
        }
      } else {
        items.push({ mode: "tow", kind: "waiting", gameId: game.id, creator: game.createdBy, upNow: game.createdBy, opponents });
      }
      continue;
    }
    const side = towTeamOfPlayer(game, user);
    const teamName = game.teams[side]?.name || "Your team";
    if (towCurrentTurnPlayer(game) === user) {
      const other = side === "a" ? "b" : "a";
      const trailBy = game.scores[other] - game.scores[side];
      const trailLabel = trailBy > 0 ? `${teamName} trails by ${trailBy}` : trailBy < 0 ? `${teamName} leads by ${-trailBy}` : `${teamName} is tied`;
      items.push({ mode: "tow", kind: "turn", gameId: game.id, creator: game.createdBy, round: game.round, rounds: game.rounds, trailLabel, opponents });
    } else if (!game.bursts.some((b) => b.user === user) && user !== game.createdBy) {
      items.push({ mode: "tow", kind: "invite", gameId: game.id, creator: game.createdBy, from: game.createdBy, teamName, target: game.target, opponents });
    } else {
      items.push({ mode: "tow", kind: "waiting", gameId: game.id, creator: game.createdBy, upNow: towCurrentTurnPlayer(game), opponents });
    }
  }
  return items;
}

// "A turn due" (turn/choosing — it's literally your move right now) gets the
// bordered highlight box; everything else in the Games list sits plain.
function gamesHighlightClass(item) {
  return item.kind === "turn" || item.kind === "choosing" ? " highlight" : "";
}

function gamesRowWaitingClass(item) {
  return item.kind === "waiting" ? " games-row-status-waiting" : "";
}

// Right-aligned, slightly-overlapping avatar stack for "who else is in this
// game" — takes the same comma-joined name string every item already
// carries as `opponents`. Caps at 3 faces plus a "+N" overflow badge so a
// big Horse/Tug of war roster doesn't blow out the row.
function gamesRowPeopleHTML(namesStr) {
  const names = (namesStr || "").split(", ").map((n) => n.trim()).filter(Boolean);
  if (!names.length) return "";
  const shown = names.slice(0, 3);
  const extra = names.length - shown.length;
  const avatars = shown.map((n) => `<span class="avatar-circle games-row-avatar" data-avatar="${avatarForUser(n).id}"></span>`).join("");
  const extraBadge = extra > 0 ? `<span class="games-row-people-extra">+${extra}</span>` : "";
  return `<span class="games-row-people">${avatars}${extraBadge}</span>`;
}

function towGamesRowHTML(item) {
  if (item.kind === "turn") {
    return `<button type="button" class="games-row${gamesHighlightClass(item)}" data-bell-tow-turn="${item.gameId}">
        <span class="games-row-icon is-stroke" aria-hidden="true">${modeIconHTML("tow")}</span>
        <span class="games-row-info"><span class="games-row-title">Your turn · Tug of war · Round ${item.round} of ${item.rounds} · ${escapeHtml(item.trailLabel)}</span></span>
        ${gamesRowPeopleHTML(item.opponents)}
      </button>`;
  }
  if (item.kind === "invite") {
    return `
      <div class="games-row">
        <span class="games-row-icon is-stroke" aria-hidden="true">${modeIconHTML("tow")}</span>
        <span class="games-row-info"><span class="games-row-title">${escapeHtml(item.from)} invited you to Tug of war · ${escapeHtml(item.teamName)} · target ${item.target}</span></span>
        <span class="games-row-actions">
          <button type="button" class="icon-btn" data-bell-tow-view="${item.gameId}" aria-label="View">→</button>
          <button type="button" class="icon-btn" data-bell-tow-decline="${item.gameId}" aria-label="Decline">✕</button>
        </span>
      </div>`;
  }
  if (item.kind === "ready") {
    return `<button type="button" class="games-row" data-bell-tow-view="${item.gameId}">
        <span class="games-row-icon is-stroke" aria-hidden="true">${modeIconHTML("tow")}</span>
        <span class="games-row-info"><span class="games-row-title">${escapeHtml(item.opponents)} joined your Open Tug of war — start when ready</span></span>
        ${gamesRowPeopleHTML(item.opponents)}
      </button>`;
  }
  if (item.kind === "hosting") {
    return `<button type="button" class="games-row" data-bell-tow-view="${item.gameId}">
        <span class="games-row-icon is-stroke" aria-hidden="true">${modeIconHTML("tow")}</span>
        <span class="games-row-info"><span class="games-row-title">Your Open Tug of war lobby — waiting for players to join</span></span>
      </button>`;
  }
  return `<button type="button" class="games-row${gamesRowWaitingClass(item)}" data-bell-tow-view="${item.gameId}">
        <span class="games-row-icon is-stroke" aria-hidden="true">${modeIconHTML("tow")}</span>
        <span class="games-row-info"><span class="games-row-title">Waiting on ${escapeHtml(item.upNow)} in Tug of war</span></span>
        ${gamesRowPeopleHTML(item.opponents)}
      </button>`;
}

function horseGamesRowHTML(item) {
  {
    if (item.kind === "turn") {
      return `<button type="button" class="games-row${gamesHighlightClass(item)}" data-bell-view="${item.gameId}">
        <span class="games-row-icon is-stroke" aria-hidden="true">${modeIconHTML("horse")}</span>
        <span class="games-row-info"><span class="games-row-title">Your turn in Horse${item.opponents ? ` vs. ${escapeHtml(item.opponents)}` : " · set the opening bar"}${item.targetLabel ? ` · beat ${escapeHtml(item.targetLabel)}` : ""}</span></span>
        ${gamesRowPeopleHTML(item.opponents)}
      </button>`;
    }
    if (item.kind === "invite") {
      // opponents already includes the inviter (item.from) — drop it here so
      // the line doesn't repeat their name right after naming them.
      const others = item.opponents.split(", ").filter((name) => name && name !== item.from).join(", ");
      return `
      <div class="games-row">
        <span class="games-row-icon is-stroke" aria-hidden="true">${modeIconHTML("horse")}</span>
        <span class="games-row-info"><span class="games-row-title">${escapeHtml(item.from)} invited you to Horse${others ? ` vs. ${escapeHtml(others)}` : ""}</span></span>
        <span class="games-row-actions">
          <button type="button" class="icon-btn" data-bell-join="${item.gameId}" aria-label="Join">→</button>
          <button type="button" class="icon-btn" data-bell-decline="${item.gameId}" aria-label="Decline">✕</button>
        </span>
      </div>`;
    }
    if (item.kind === "choosing") {
      return `<button type="button" class="games-row${gamesHighlightClass(item)}" data-bell-view="${item.gameId}">
        <span class="games-row-icon is-stroke" aria-hidden="true">${modeIconHTML("horse")}</span>
        <span class="games-row-info"><span class="games-row-title">Your turn to set the target in Horse${item.opponents ? ` vs. ${escapeHtml(item.opponents)}` : ""}</span></span>
        ${gamesRowPeopleHTML(item.opponents)}
      </button>`;
    }
    if (item.kind === "expired") {
      return `<button type="button" class="games-row" data-bell-view="${item.gameId}">
        <span class="games-row-icon is-stroke" aria-hidden="true">${modeIconHTML("countdown")}</span>
        <span class="games-row-info"><span class="games-row-title">Horse challenge${item.opponents ? ` vs. ${escapeHtml(item.opponents)}` : ""} ended — tally the scores</span></span>
        ${gamesRowPeopleHTML(item.opponents)}
      </button>`;
    }
    if (item.kind === "joined") {
      return `<button type="button" class="games-row" data-bell-view="${item.gameId}">
        <span class="games-row-icon is-stroke" aria-hidden="true">${modeIconHTML("horse")}</span>
        <span class="games-row-info"><span class="games-row-title">${escapeHtml(item.name)} joined your Open Horse game</span></span>
        ${gamesRowPeopleHTML(item.opponents)}
      </button>`;
    }
    if (item.kind === "hosting") {
      return `<button type="button" class="games-row" data-bell-view="${item.gameId}">
        <span class="games-row-icon is-stroke" aria-hidden="true">${modeIconHTML("horse")}</span>
        <span class="games-row-info"><span class="games-row-title">Your Open Horse lobby — waiting for players to join</span></span>
      </button>`;
    }
    const otherWaiting = item.opponents.split(", ").filter((name) => name && name !== item.upNow).join(", ");
    return `<button type="button" class="games-row${gamesRowWaitingClass(item)}" data-bell-view="${item.gameId}">
        <span class="games-row-icon is-stroke" aria-hidden="true">${modeIconHTML("horse")}</span>
        <span class="games-row-info"><span class="games-row-title">Waiting on ${escapeHtml(item.upNow)}${otherWaiting ? ` (vs. ${escapeHtml(otherWaiting)})` : ""} in Horse</span></span>
        ${gamesRowPeopleHTML(item.opponents)}
      </button>`;
  }
}

// ---- Games tab (Open / Active / Recent) — replaces the old header bell.
// Horse and Tug of War still render into the same list/row components the
// bell used, just relocated onto their own screen off the bottom nav.

function pendingGamesItems() {
  return [...pendingHorseItems(), ...pendingTowItems()];
}

// Group/Public lobbies you're not in yet (docs/groups-plan.md): Group ones
// for any group you belong to, Public ones for everyone. Stale lobbies
// (a week old, never started) drop off.
const LOBBY_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function lobbyGamesItems() {
  const user = state.currentUser;
  if (!groupsOn() || !user) return [];
  const myGroupIds = new Set(myGroups().map((g) => g.id));
  const fresh = (game) => Date.now() - (game.createdAt || 0) < LOBBY_MAX_AGE_MS;
  const listed = (game) => game.audience === "public" || (game.audience === "group" && myGroupIds.has(game.groupId));
  const items = [];
  for (const game of getCachedData().horseGames || []) {
    if (game.sessionType !== "open" || game.status !== "active" || game.startedAt != null || !listed(game) || !fresh(game)) continue;
    if (game.turnOrder.includes(user) || game.turnOrder.length >= (game.maxPlayers || 8)) continue;
    items.push({ kind: `lobby-${game.audience}`, mode: "horse", gameId: game.id, host: game.createdBy, groupId: game.groupId, count: game.turnOrder.length, max: game.maxPlayers || 8 });
  }
  for (const game of getCachedData().towGames || []) {
    if (game.sessionType !== "open" || game.status !== "lobby" || !listed(game) || !fresh(game)) continue;
    const players = [...game.teams.a.players, ...game.teams.b.players];
    if (players.includes(user) || players.length >= game.rosterSize) continue;
    items.push({ kind: `lobby-${game.audience}`, mode: "tow", gameId: game.id, host: game.createdBy, groupId: game.groupId, count: players.length, max: game.rosterSize });
  }
  return items;
}

function lobbyRowHTML(item) {
  const where = item.kind === "lobby-public" ? "Public" : (allGroups().find((g) => g.id === item.groupId)?.name || "Group");
  const title = `${escapeHtml(item.host)}'s ${item.mode === "tow" ? "Tug of war" : "Horse"} lobby`;
  return `<button type="button" class="games-row" data-games-lobby="${item.mode}:${escapeHtml(item.gameId)}">
        <span class="games-row-icon is-stroke" aria-hidden="true">${modeIconHTML(item.mode === "tow" ? "tow" : "horse")}</span>
        <span class="games-row-info">
          <span class="games-row-title">${title}</span>
          <span class="games-row-subtitle">${escapeHtml(where)} · ${item.count}/${item.max} joined · tap to join</span>
        </span>
      </button>`;
}

function gamesOpenItems() {
  return [...pendingGamesItems().filter((item) => item.kind === "invite"), ...lobbyGamesItems()];
}

// "A turn due" (turn/choosing) sorts first within Active and keeps the
// highlight box (see gamesHighlightClass); a startable lobby (ready/joined)
// comes next, then an expired match waiting to be tallied, then anyone just
// passively waiting on someone else.
const GAMES_ACTIVE_SORT_PRIORITY = { turn: 0, choosing: 0, ready: 1, joined: 1, expired: 2, waiting: 3, hosting: 4 };

function gamesActiveItems() {
  return pendingGamesItems()
    .filter((item) => item.kind !== "invite")
    .sort((a, b) => (GAMES_ACTIVE_SORT_PRIORITY[a.kind] ?? 9) - (GAMES_ACTIVE_SORT_PRIORITY[b.kind] ?? 9));
}

// Games tab's bottom-nav dot (and the Open/Active tab dots) — lit for
// anything that's actually your move right now (turn/choosing), a lobby you
// can start (ready/joined), or a new invite waiting to be joined. "Waiting
// on someone else" and "expired, needs tallying" both stay quiet.
function gamesNeedsAttention(items) {
  return items.some((item) => !item.muted && ["turn", "choosing", "ready", "joined", "invite", "lobby-group"].includes(item.kind));
}

function lastArrayActivityAt(arr) {
  return arr && arr.length ? arr[arr.length - 1].at : null;
}

function finishedGamesItems(limit = 10) {
  const user = state.currentUser;
  if (!user) return [];
  const cached = getCachedData();
  const items = [];
  for (const game of cached.horseGames || []) {
    if (game.status !== "complete" || !game.turnOrder.includes(user)) continue;
    const at = lastArrayActivityAt(game.sets) ?? game.startedAt ?? game.createdAt ?? 0;
    items.push({ mode: "horse", game, at });
  }
  for (const game of cached.towGames || []) {
    if (!game.teams || (game.status !== "complete" && game.status !== "voided")) continue;
    if (!game.teams.a.players.includes(user) && !game.teams.b.players.includes(user)) continue;
    const at = lastArrayActivityAt(game.bursts) ?? game.startedAt ?? game.createdAt ?? 0;
    items.push({ mode: "tow", game, at });
  }
  items.sort((a, b) => b.at - a.at);
  return items.slice(0, limit);
}

function finishedGameRowHTML(entry) {
  const user = state.currentUser;
  const timeLabel = timeAgoLabel(entry.at);
  if (entry.mode === "horse") {
    const game = entry.game;
    const won = (game.winner || []).includes(user);
    const opponents = otherHorsePlayers(game, user);
    const resultText = won
      ? `won${opponents ? ` vs. ${escapeHtml(opponents)}` : ""}`
      : `lost to ${escapeHtml((game.winner || []).join(" & ") || "?")}`;
    return `<button type="button" class="games-row" data-games-recent-horse="${game.id}">
        <span class="games-row-icon is-stroke" aria-hidden="true">${modeIconHTML("horse")}</span>
        <span class="games-row-info">
          <span class="games-row-title">Horse<span class="games-recent-result"> · ${resultText}</span></span>
          <span class="games-row-subtitle">${timeLabel}</span>
        </span>
        ${gamesRowPeopleHTML(opponents)}
      </button>`;
  }
  const game = entry.game;
  const side = towTeamOfPlayer(game, user);
  const opponents = otherTowPlayers(game, user);
  const resultText = (game.status === "voided" || !side)
    ? "voided"
    : `${game.winner === side ? "won" : "lost"} ${game.scores[side]}-${game.scores[side === "a" ? "b" : "a"]}`;
  return `<button type="button" class="games-row" data-games-recent-tow="${game.id}">
        <span class="games-row-icon is-stroke" aria-hidden="true">${modeIconHTML("tow")}</span>
        <span class="games-row-info">
          <span class="games-row-title">Tug of war<span class="games-recent-result"> · ${resultText}</span></span>
          <span class="games-row-subtitle">${timeLabel}</span>
        </span>
        ${gamesRowPeopleHTML(opponents)}
      </button>`;
}

function viewFinishedHorseGame(game) {
  state.horseGame = game;
  renderHorseSummary();
  showScreen("screen-horse-summary");
}

function viewFinishedTowGame(game) {
  state.towGame = game;
  renderTowSummary();
  showScreen("screen-tow-summary");
}

// ---------------- Trophies (docs/trophies-plan.md) ----------------
let trophyCaseUser = null;
let trophyCaseModelShown = null;

function trophyModelFor(user) {
  const cached = getCachedData();
  const sessions = getAllSessionsForDisplay().filter((s) => s.user === user);
  const lastAt = (list, fallback) => list.reduce((max, x) => Math.max(max, Number(x?.at) || 0), Number(fallback) || 0);
  const horseWins = (cached.horseGames || [])
    .filter((g) => g.status === "complete" && [].concat(g.winner || []).includes(user))
    .map((g) => lastAt(g.sets || [], g.startedAt || g.createdAt));
  const towWins = (cached.towGames || [])
    .filter((g) => g.status === "complete" && g.winner && g.teams?.[g.winner]?.players?.includes(user))
    .map((g) => lastAt(g.bursts || [], g.startedAt || g.createdAt));
  const now = new Date();
  const challengeWins = challengeDefs
    .filter((c) => challengeStatus(c, now) === "past" && challengeParticipantsOf(c).includes(user) && challengeWinners(c).includes(user))
    .map((c) => challengeWindow(c).endDate.getTime());
  return trophyCaseModel({
    sessions, ts: sessionTimestamp, horseWins, towWins, challengeWins,
    totalModes: EXPLORE_MODES.filter((m) => m.live).length,
  });
}

function trophyIconHTML(icon) {
  if (icon.kind === "mode") return modeIconHTML(icon.id);
  if (icon.kind === "type") return typeIconHTML(icon.id);
  return trophyStatIconHTML(icon.id) || challengeStatIconHTML(icon.id);
}

function formatTrophyDate(t) {
  return new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function renderTrophiesScreen() {
  const user = trophyCaseUser || state.currentUser;
  const select = $("trophy-user-select");
  const names = orderedUserNames(getAllSessionsForDisplay(), state.currentUser, { alphabetical: true });
  const all = names.includes(state.currentUser) ? names : [state.currentUser, ...names];
  select.innerHTML = all.map((name) => `<option value="${escapeHtml(name)}"${name === user ? " selected" : ""}>${escapeHtml(name === state.currentUser ? `${name} (you)` : name)}</option>`).join("");
  const model = trophyModelFor(user);
  trophyCaseModelShown = model;
  $("trophy-summary").textContent = `${model.earned} of ${model.total} tiers earned`;
  $("trophy-case").innerHTML = TROPHY_SECTIONS.map((section) => {
    const cards = model.cards.filter((c) => c.section === section.id);
    return `<p class="trophy-section-label">${escapeHtml(section.label)}</p>
      <div class="trophy-grid">${cards.map(trophyCardHTML).join("")}</div>`;
  }).join("");
}

function trophyCardHTML(card) {
  const tierId = card.tier ? card.tier.id : "locked";
  const status = card.tier ? card.tier.label : "Locked";
  const progressText = card.next ? `${card.valueText} / ${card.next.label}` : `${card.valueText} · maxed`;
  return `<button type="button" class="trophy-card tier-${tierId}" data-trophy="${card.id}" aria-haspopup="dialog">
    <span class="trophy-card-top">
      <span class="trophy-card-icon is-stroke" aria-hidden="true">${trophyIconHTML(card.icon)}</span>
      <span class="trophy-card-tier">${escapeHtml(status)}</span>
    </span>
    <span class="trophy-card-title">${escapeHtml(card.title)}</span>
    <span class="trophy-card-bar" aria-hidden="true"><span style="width:${(card.progress * 100).toFixed(1)}%"></span></span>
    <span class="trophy-card-progress">${escapeHtml(progressText)}</span>
  </button>`;
}
const TROPHY_TIER_NAME = { bronze: "Bronze", silver: "Silver", gold: "Gold", platinum: "Platinum", diamond: "Diamond" };

$("trophy-case").addEventListener("click", (e) => {
  const card = e.target.closest(".trophy-card");
  if (!card) return;
  const model = trophyCaseModelShown?.cards.find((c) => c.id === card.dataset.trophy);
  if (model) openTrophySheet(model);
});

// Tapping a card opens its tier ladder in the same bottom sheet as the
// Board's statistic rankings.
function openTrophySheet(card) {
  const mine = trophyCaseUser === state.currentUser || !trophyCaseUser;
  $("trophy-sheet-title").textContent = mine ? card.title : `${card.title} · ${trophyCaseUser}`;
  const status = card.tier ? card.tier.label : "Locked";
  $("trophy-sheet-sub").textContent = card.next
    ? `${status} · ${card.valueText} so far · next: ${card.next.label}`
    : `${status} · ${card.valueText} · every tier earned`;
  $("trophy-sheet-list").innerHTML = card.tiers.map((t, i) => {
    const earned = t.unlockedAt != null;
    return `<li class="metric-sheet-row trophy-sheet-row${earned ? " earned" : ""}${i === card.tierIndex ? " is-me" : ""}" data-tier="${t.id}">
      <span class="trophy-ladder-dot" aria-hidden="true"></span>
      <span class="metric-sheet-name">${TROPHY_TIER_NAME[t.id]}<span class="trophy-sheet-goal">${escapeHtml(t.label)}</span></span>
      <span class="trophy-sheet-date">${earned ? formatTrophyDate(t.unlockedAt) : "Locked"}</span>
    </li>`;
  }).join("");
  $("trophy-sheet-backdrop").classList.remove("hidden");
  $("trophy-sheet").scrollTop = 0;
}
function closeTrophySheet() {
  $("trophy-sheet-backdrop").classList.add("hidden");
}
$("btn-trophy-sheet-close").addEventListener("click", closeTrophySheet);
$("trophy-sheet-backdrop").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) closeTrophySheet();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("trophy-sheet-backdrop").classList.contains("hidden")) closeTrophySheet();
});
$("trophy-user-select").addEventListener("change", (e) => {
  trophyCaseUser = e.target.value;
  renderTrophiesScreen();
});

// Celebrate tiers earned since we last looked (per user, per device). The
// first check on a device just records what's already earned, silently.
function checkTrophyUnlocks() {
  const user = state.currentUser;
  if (!user) return;
  const key = `bpb-trophies-seen:${user}`;
  let model;
  try { model = trophyModelFor(user); } catch { return; }
  const earned = earnedTierKeys(model);
  let seen = null;
  try { seen = JSON.parse(localStorage.getItem(key) || "null"); } catch { seen = null; }
  try { localStorage.setItem(key, JSON.stringify(earned)); } catch { /* nicety only */ }
  if (!Array.isArray(seen)) return;
  const seenSet = new Set(seen);
  const fresh = earned.filter((k) => !seenSet.has(k));
  if (!fresh.length) return;
  // Highest new tier per card, best first.
  const byCard = new Map();
  for (const k of fresh) {
    const [cardId, tierId] = k.split(":");
    byCard.set(cardId, tierId);
  }
  const order = ["diamond", "platinum", "gold", "silver", "bronze"];
  const unlocks = [...byCard].map(([cardId, tierId]) => ({ card: model.cards.find((c) => c.id === cardId), tierId }))
    .filter((u) => u.card)
    .sort((a, b) => order.indexOf(a.tierId) - order.indexOf(b.tierId));
  showTrophyUnlock(unlocks);
}

function showTrophyUnlock(unlocks) {
  const top = unlocks[0];
  const el = $("trophy-unlock-banner");
  const more = unlocks.length > 1 ? `<span class="trophy-unlock-more">+${unlocks.length - 1} more</span>` : "";
  el.className = `trophy-unlock-banner tier-${top.tierId}`;
  el.innerHTML = `<span class="trophy-unlock-icon is-stroke" aria-hidden="true">${trophyIconHTML(top.card.icon)}</span>
    <span class="trophy-unlock-copy"><span class="trophy-unlock-eyebrow">Trophy unlocked</span>
    <span class="trophy-unlock-title">${escapeHtml(top.card.title)} · ${TROPHY_TIER_NAME[top.tierId]}</span></span>${more}`;
  clearTimeout(showTrophyUnlock._t);
  showTrophyUnlock._t = setTimeout(() => el.classList.add("hidden"), 5000);
}
$("trophy-unlock-banner").addEventListener("click", () => {
  $("trophy-unlock-banner").classList.add("hidden");
  guardLeaveWorkout(() => showScreen("screen-trophies"));
});

// Cheap refresh for the nav dot alone — runs on every showScreen (any
// screen, not just Games) so the badge stays current without repainting the
// full list each time.
// Games left the bottom nav (docs/trophies-plan.md): its icon sits in the
// header pill only while you have an open/active game or a lobby/invite.
function renderGamesNavDot() {
  const items = state.currentUser ? [...pendingGamesItems(), ...lobbyGamesItems()] : [];
  $("btn-header-games").classList.toggle("hidden", items.length === 0);
  $("games-nav-dot").classList.toggle("hidden", !gamesNeedsAttention(items));
}

function renderGamesScreen() {
  const openItems = gamesOpenItems();
  const activeItems = gamesActiveItems();
  const hasOpen = openItems.length > 0;
  const hasActive = activeItems.length > 0;
  const finished = finishedGamesItems();

  renderGamesNavDot();

  const toggleEl = $("games-tab-select");
  const listEl = $("games-list");
  const recentSection = $("games-recent-section");
  const recentListEl = $("games-recent-list");

  // Nothing Open or Active — a lone "Recent" option isn't a toggle, so
  // collapse it and show the recent list directly.
  if (!hasOpen && !hasActive) {
    toggleEl.classList.add("hidden");
    listEl.innerHTML = "";
    recentSection.classList.remove("hidden");
    recentListEl.innerHTML = finished.length
      ? finished.map(finishedGameRowHTML).join("")
      : `<p class="screen-sub horse-bell-empty">No completed games yet.</p>`;
    recentListEl.querySelectorAll(".games-row-avatar").forEach((el) => setAvatarEl(el, el.dataset.avatar));
    return;
  }

  recentSection.classList.add("hidden");
  toggleEl.classList.remove("hidden");
  toggleEl.querySelector('[data-gtab="open"]').classList.toggle("hidden", !hasOpen);
  toggleEl.querySelector('[data-gtab="active"]').classList.toggle("hidden", !hasActive);
  toggleEl.querySelector('[data-gtab="open"] .games-tab-dot').classList.toggle("hidden", !hasOpen);
  toggleEl.querySelector('[data-gtab="active"] .games-tab-dot').classList.toggle("hidden", !gamesNeedsAttention(activeItems));

  if (!state.gamesTab || (state.gamesTab === "open" && !hasOpen) || (state.gamesTab === "active" && !hasActive)) {
    state.gamesTab = hasActive ? "active" : hasOpen ? "open" : "recent";
  }
  toggleEl.querySelectorAll(".segment").forEach((s) => s.classList.toggle("active", s.dataset.gtab === state.gamesTab));

  const rowHTML = (item) => (item.kind.startsWith("lobby-") ? lobbyRowHTML(item) : item.mode === "tow" ? towGamesRowHTML(item) : horseGamesRowHTML(item));
  const publicItems = openItems.filter((item) => item.kind === "lobby-public");
  const html = state.gamesTab === "open"
    ? openItems.filter((item) => item.kind !== "lobby-public").map(rowHTML).join("")
      + (publicItems.length ? `<p class="tier1-eyebrow games-public-eyebrow">Public</p>${publicItems.map(rowHTML).join("")}` : "")
    : state.gamesTab === "active"
      ? activeItems.map((item) => (item.mode === "tow" ? towGamesRowHTML(item) : horseGamesRowHTML(item))).join("")
      : finished.length ? finished.map(finishedGameRowHTML).join("") : `<p class="screen-sub horse-bell-empty">No completed games yet.</p>`;
  listEl.innerHTML = html;
  listEl.querySelectorAll(".games-row-avatar").forEach((el) => setAvatarEl(el, el.dataset.avatar));
}

$("games-tab-select").addEventListener("click", (e) => {
  const btn = e.target.closest(".segment");
  if (!btn || btn.classList.contains("hidden")) return;
  state.gamesTab = btn.dataset.gtab;
  renderGamesScreen();
});

// Games' Start opens the mode picker narrowed to the multiplayer games, and
// a tap there jumps straight into that game's setup (no Home round-trip).
$("btn-games-start").addEventListener("click", () => {
  modePickerOrigin = "games";
  guardLeaveWorkout(() => showScreen("screen-explore-modes"));
});

async function handleGamesListClick(e) {
  const lobbyBtn = e.target.closest("[data-games-lobby]");
  if (lobbyBtn) {
    const [mode, gameId] = lobbyBtn.dataset.gamesLobby.split(":");
    if (mode === "tow") {
      state.towGame = getCachedData().towGames.find((g) => g.id === gameId) || null;
      renderTowJoin(state.towGame);
      showScreen("screen-tow-join");
    } else {
      state.horseGame = getCachedData().horseGames.find((g) => g.id === gameId) || null;
      renderOpenHorseJoin(state.horseGame);
      showScreen("screen-horse-join");
    }
    return;
  }
  const joinBtn = e.target.closest("[data-bell-join]");
  if (joinBtn) {
    const game = getCachedData().horseGames.find((g) => g.id === joinBtn.dataset.bellJoin);
    if (game) {
      state.horseGame = game;
      await openHorseTurnOrder();
    }
    return;
  }
  const viewBtn = e.target.closest("[data-bell-view]");
  if (viewBtn) {
    const game = getCachedData().horseGames.find((g) => g.id === viewBtn.dataset.bellView);
    if (game) {
      state.horseGame = game;
      await openHorseTurnOrder();
    }
    return;
  }
  const declineBtn = e.target.closest("[data-bell-decline]");
  if (declineBtn) {
    declineBtn.disabled = true;
    try {
      const res = await workerDeclineHorseInvite(declineBtn.dataset.bellDecline, state.currentUser);
      upsertLocalHorseGame(res.game);
      renderGamesScreen();
    } catch (err) {
      toast("Couldn't decline — check your connection.", 3500);
      declineBtn.disabled = false;
    }
    return;
  }
  const towTurnBtn = e.target.closest("[data-bell-tow-turn]");
  if (towTurnBtn) {
    const game = getCachedData().towGames.find((g) => g.id === towTurnBtn.dataset.bellTowTurn);
    if (game) {
      state.towGame = game;
      beginTowBurst(state.currentUser);
    }
    return;
  }
  const towViewBtn = e.target.closest("[data-bell-tow-view]");
  if (towViewBtn) {
    const game = getCachedData().towGames.find((g) => g.id === towViewBtn.dataset.bellTowView);
    if (game) {
      state.towGame = game;
      await openTowMatch();
    }
    return;
  }
  const towDeclineBtn = e.target.closest("[data-bell-tow-decline]");
  if (towDeclineBtn) {
    towDeclineBtn.disabled = true;
    try {
      const res = await workerDeclineTowInvite(towDeclineBtn.dataset.bellTowDecline, state.currentUser);
      upsertLocalTowGame(res.game);
      renderGamesScreen();
    } catch (err) {
      toast("Couldn't decline — check your connection.", 3500);
      towDeclineBtn.disabled = false;
    }
    return;
  }
  const recentHorseBtn = e.target.closest("[data-games-recent-horse]");
  if (recentHorseBtn) {
    const game = getCachedData().horseGames.find((g) => g.id === recentHorseBtn.dataset.gamesRecentHorse);
    if (game) viewFinishedHorseGame(game);
    return;
  }
  const recentTowBtn = e.target.closest("[data-games-recent-tow]");
  if (recentTowBtn) {
    const game = getCachedData().towGames.find((g) => g.id === recentTowBtn.dataset.gamesRecentTow);
    if (game) viewFinishedTowGame(game);
  }
}
$("games-list").addEventListener("click", handleGamesListClick);
$("games-recent-list").addEventListener("click", handleGamesListClick);

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && state.currentUser) {
    refreshFromRemote().then(() => renderGamesNavDot());
  }
});

async function changeUserAvatar(name, avatarId) {
  const cached = getCachedData();
  const previousAvatar = cached.avatars[name];
  cached.avatars[name] = avatarId;
  cacheData(cached);
  try {
    await workerSetAvatar(name, avatarId);
  } catch (e) {
    if (!isRetryableError(e)) {
      if (previousAvatar) cached.avatars[name] = previousAvatar;
      else delete cached.avatars[name];
      cacheData(cached);
      toast(`Couldn't update avatar.`, 4000);
      return false;
    }
    enqueueMutation("avatar", { user: name, avatar: avatarId }, `avatar:${name}`);
    toast(`Avatar saved on this device — waiting to sync.`, 4000);
    return true;
  }
  toast(`Updated ${name}'s avatar.`);
  return true;
}

// ------------------- edit profile -------------------

// Shared by the Edit Profile screen's inline grid and the avatar-sheet
// popover (see openAvatarSheet) — fills a .avatar-swatch-grid with every
// AVATARS option and wires tap-to-pick.
function renderAvatarSwatchGrid(grid, selectedId, onPick) {
  grid.innerHTML = AVATARS.map((a) => `<button type="button" class="avatar-swatch${a.id === selectedId ? " selected" : ""}" data-avatar="${a.id}" style="background:${a.bg}" aria-label="${a.emoji}">${a.emoji}</button>`).join("");
  grid.querySelectorAll(".avatar-swatch").forEach((btn) => {
    btn.addEventListener("click", () => {
      grid.querySelectorAll(".avatar-swatch").forEach((b) => b.classList.toggle("selected", b === btn));
      onPick(btn.dataset.avatar);
    });
  });
}

let editProfileSelectedAvatar = null;

function openEditProfile() {
  const avatar = avatarForUser(state.currentUser);
  editProfileSelectedAvatar = avatar.id;
  $("edit-profile-avatar").textContent = avatar.emoji;
  $("edit-profile-avatar").style.background = avatar.bg;
  $("edit-profile-name").value = state.currentUser;
  $("edit-profile-error").classList.add("hidden");

  renderAvatarSwatchGrid($("edit-profile-swatch-grid"), avatar.id, (id) => {
    editProfileSelectedAvatar = id;
    const picked = getAvatar(id);
    $("edit-profile-avatar").textContent = picked.emoji;
    $("edit-profile-avatar").style.background = picked.bg;
  });

  showScreen("screen-edit-profile");
}

// Popover grid used by new-user setup to pick an avatar — replaces what
// used to be a native <select> of 75 emoji, which is exactly the wall-of-text list a native picker is worst
// at; a grid lets you see every option at a glance and tap the one you want.
let avatarSheetOnPick = null;
function openAvatarSheet(selectedId, onPick) {
  avatarSheetOnPick = onPick;
  renderAvatarSwatchGrid($("avatar-sheet-grid"), selectedId, (id) => {
    avatarSheetOnPick?.(id);
    closeAvatarSheet();
  });
  $("avatar-sheet-backdrop").classList.remove("hidden");
}
function closeAvatarSheet() {
  $("avatar-sheet-backdrop").classList.add("hidden");
  avatarSheetOnPick = null;
}
$("btn-avatar-sheet-close").addEventListener("click", closeAvatarSheet);
$("avatar-sheet-backdrop").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) closeAvatarSheet();
});

async function saveEditProfile() {
  const oldName = state.currentUser;
  const newName = $("edit-profile-name").value.trim();
  const errEl = $("edit-profile-error");
  errEl.classList.add("hidden");

  if (!newName) {
    errEl.textContent = "Name can't be empty.";
    errEl.classList.remove("hidden");
    return;
  }

  const saveBtn = $("btn-edit-profile-save");
  saveBtn.disabled = true;
  try {
    if (newName !== oldName) {
      try {
        await workerRenameUser(oldName, newName);
      } catch (e) {
        if (!isRetryableError(e)) throw e;
        enqueueMutation("rename-user", { oldName, newName }, `rename-user:${oldName}`);
      }
      const cached = renameCachedIdentity(getCachedData(), oldName, newName);
      cacheData(cached);
      setQueue(getQueue().map((operation) => {
        const payload = { ...operation.payload };
        if (payload.user === oldName) payload.user = newName;
        return { ...operation, payload };
      }));
      state.currentUser = newName;
      localStorage.setItem(LS.lastUser, newName);
    }
    if (editProfileSelectedAvatar && editProfileSelectedAvatar !== avatarForUser(newName).id) {
      const updated = await changeUserAvatar(newName, editProfileSelectedAvatar);
      if (!updated) throw new Error("avatar update failed");
    }
    toast("Profile updated.");
    showScreen("screen-settings");
  } catch (e) {
    errEl.textContent = e.message.includes("already in use") ? `"${newName}" is already in use by someone else.` : "Couldn't save — check your connection.";
    errEl.classList.remove("hidden");
  } finally {
    saveBtn.disabled = false;
  }
}

$("btn-edit-profile-back").addEventListener("click", () => showScreen("screen-settings"));
$("btn-edit-profile-save").addEventListener("click", saveEditProfile);
$("btn-edit-profile-save-shortcut").addEventListener("click", saveEditProfile);

let mySessionsHasMore = false;

function renderMySessions() {
  const filtered = getAllSessionsForDisplay().filter((s) => state.mySessionsMode === "all" || sessionActivity(s) === state.mySessionsMode);
  const model = visibleUserSessions(filtered, state.currentUser, state.mySessionsShown, {
    sortBy: state.mySessionsSortBy,
    direction: state.mySessionsSortDirection,
  });
  mySessionsHasMore = model.hasMore;
  const list = $("my-sessions-list");
  const header = $("my-sessions-header");
  list.innerHTML = "";
  header.classList.toggle("hidden", !model.total);
  header.querySelectorAll("[data-mysessions-sort]").forEach((button) => {
    const active = button.dataset.mysessionsSort === state.mySessionsSortBy;
    button.classList.toggle("active", active);
    button.setAttribute("aria-sort", active
      ? (state.mySessionsSortDirection === "asc" ? "ascending" : "descending")
      : "none");
  });
  if (!model.total) {
    list.innerHTML = '<p class="settings-hint">No sessions yet.</p>';
    return;
  }
  for (const s of model.sessions) {
    const row = document.createElement("div");
    row.className = "my-session-row compare-clickable";
    row.innerHTML = `
      <span class="my-session-date">${formatSessionRowDate(s.timestamp)}</span>
      <span class="session-badge my-session-mode-badge">${sessionModeLabel(s)}</span>
      <span class="my-session-count">${(s.type === "plank" || s.type === "deadhang" || s.type === "stretch" || s.mode === "pulse") ? formatDuration(s.count * 1000) : formatNumber(s.count)}</span>
      <button type="button" class="icon-btn my-session-details-btn" aria-label="Session details">›</button>
    `;
    const open = () => openSessionDetail(s, "screen-settings");
    row.querySelector(".my-session-details-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      open();
    });
    row.addEventListener("click", open);
    list.appendChild(row);
  }
  // The scroll listener below only grows the page once #app-main actually
  // overflows. A short first page (e.g. 10 brief rows) often doesn't fill
  // the screen, so no scroll event ever fires and the list looks stuck even
  // though more sessions exist. Keep paging until it overflows or runs out.
  if (mySessionsHasMore) {
    const main = $("app-main");
    if (main.scrollHeight <= main.clientHeight) {
      state.mySessionsShown += 10;
      renderMySessions();
    }
  }
}

$("my-sessions-header").addEventListener("click", (event) => {
  const button = event.target.closest("[data-mysessions-sort]");
  if (!button) return;
  const sortBy = button.dataset.mysessionsSort;
  if (state.mySessionsSortBy === sortBy) {
    state.mySessionsSortDirection = state.mySessionsSortDirection === "desc" ? "asc" : "desc";
  } else {
    state.mySessionsSortBy = sortBy;
    state.mySessionsSortDirection = "desc";
  }
  state.mySessionsShown = 10;
  renderMySessions();
});

function syncMySessionsModeControl() {
  const selected = MY_SESSIONS_MODE_OPTIONS.find((option) => option.id === state.mySessionsMode) || MY_SESSIONS_MODE_OPTIONS[0];
  $("mysessions-mode-label").textContent = selected.label;
  document.querySelectorAll("#mysessions-mode-menu .leaderboard-mode-option").forEach((option) => {
    const isSelected = option.dataset.mysessionsMode === selected.id;
    option.classList.toggle("selected", isSelected);
    option.setAttribute("aria-selected", String(isSelected));
  });
}

function setMySessionsModeMenuOpen(open, focusSelected = false) {
  $("mysessions-mode-trigger").setAttribute("aria-expanded", String(open));
  $("mysessions-mode-menu").classList.toggle("hidden", !open);
  if (open && focusSelected) {
    $("mysessions-mode-menu").querySelector(`[data-mysessions-mode="${state.mySessionsMode}"]`)?.focus();
  }
}

function selectMySessionsMode(mode) {
  if (!MY_SESSIONS_MODE_OPTIONS.some((option) => option.id === mode)) return;
  state.mySessionsMode = mode;
  state.mySessionsShown = 10;
  syncMySessionsModeControl();
  setMySessionsModeMenuOpen(false);
  renderMySessions();
}

$("mysessions-mode-trigger").addEventListener("click", () => {
  const open = $("mysessions-mode-trigger").getAttribute("aria-expanded") !== "true";
  setMySessionsModeMenuOpen(open, open);
});

$("mysessions-mode-trigger").addEventListener("keydown", (event) => {
  if (["ArrowDown", "Enter", " "].includes(event.key)) {
    event.preventDefault();
    setMySessionsModeMenuOpen(true, true);
  }
});

$("mysessions-mode-menu").addEventListener("click", (event) => {
  const option = event.target.closest(".leaderboard-mode-option");
  if (option) selectMySessionsMode(option.dataset.mysessionsMode);
});

$("mysessions-mode-menu").addEventListener("keydown", (event) => {
  const options = Array.from(document.querySelectorAll("#mysessions-mode-menu .leaderboard-mode-option"));
  const current = options.indexOf(document.activeElement);
  if (event.key === "Escape") {
    event.preventDefault();
    setMySessionsModeMenuOpen(false);
    $("mysessions-mode-trigger").focus();
  } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
    event.preventDefault();
    let next = current;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = options.length - 1;
    else if (event.key === "ArrowDown") next = (current + 1 + options.length) % options.length;
    else next = (current - 1 + options.length) % options.length;
    options[next].focus();
  } else if (["Enter", " "].includes(event.key) && current >= 0) {
    event.preventDefault();
    selectMySessionsMode(options[current].dataset.mysessionsMode);
    $("mysessions-mode-trigger").focus();
  }
});

$("app-main").addEventListener("scroll", () => {
  if (state.screen !== "screen-settings-mysessions" || !mySessionsHasMore) return;
  const el = $("app-main");
  if (el.scrollTop + el.clientHeight >= el.scrollHeight - 150) {
    state.mySessionsShown += 10;
    renderMySessions();
  }
});

// Returns whether the session was actually deleted, so callers outside My
// Sessions (e.g. the session-detail delete button) know whether to navigate
// away afterward.
async function confirmDeleteSession(id) {
  const ok = confirm("Delete this session from the shared leaderboard? This can't be undone.");
  if (!ok) return false;
  if (!navigator.onLine) {
    toast("Deleting a session requires a live connection.", 4000);
    return false;
  }
  try {
    await deleteSessionRemote(id);
  } catch (e) {
    toast("Couldn't delete right now — check your connection.", 4000);
    return false;
  }
  const cached = getCachedData();
  cached.sessions = cached.sessions.filter((s) => s.id !== id);
  cacheData(cached);
  setQueue(getQueue().filter((operation) => !(operation.type === "session" && operation.payload?.id === id)));
  toast("Session deleted.");
  renderMySessions();
  renderStreakBadge();
  renderGoalThermometers();
  return true;
}

$("range-down").addEventListener("input", (e) => {
  localStorage.setItem(LS.thresholdDown, e.target.value);
  $("val-down").textContent = parseFloat(e.target.value).toFixed(2);
});
$("range-up").addEventListener("input", (e) => {
  localStorage.setItem(LS.thresholdUp, e.target.value);
  $("val-up").textContent = parseFloat(e.target.value).toFixed(2);
});
$("chk-highscore-message").addEventListener("change", (e) => {
  localStorage.setItem(LS.showHighscore, e.target.checked ? "1" : "0");
});
$("chk-form-tips").addEventListener("change", (e) => {
  localStorage.setItem(LS.showFormTips, e.target.checked ? "1" : "0");
});
$("recap-opt-list").addEventListener("change", (e) => {
  const chk = e.target.closest("[data-recap-opt]");
  if (chk) localStorage.setItem(recapOptKey(chk.dataset.recapOpt), chk.checked ? "1" : "0");
});
$("chk-pace-note").addEventListener("change", (e) => {
  localStorage.setItem(LS.showPaceNote, e.target.checked ? "1" : "0");
});
$("chk-ghost-mode").addEventListener("change", (e) => {
  localStorage.setItem(LS.ghostMode, e.target.checked ? "1" : "0");
});
$("chk-sound-enabled").addEventListener("change", (e) => {
  const enabled = e.target.checked;
  localStorage.setItem(LS.soundEnabled, enabled ? "1" : "0");
  if (!enabled) deactivateVoice();
});

// ------------------- Roadtrip -------------------

const ROADTRIP_PERIOD_LABELS = { day: "Day", week: "Week", month: "Month", quarter: "Quarter", year: "Year", all: "All-time" };
const ROADTRIP_TIER_LABELS = { neighborhood: "Neighborhood", city: "City", state: "State", country: "Country" };

// Words swapped into the roadtrip share templates below so the same joke
// reads right whether it's about a block, a whole city, or a country.
const TIER_SHARE_FLAVOR = {
  neighborhood: { turf: "block", scope: "neighborhood", ruler: "block captain" },
  city: { turf: "city", scope: "city", ruler: "mayor" },
  state: { turf: "state", scope: "state", ruler: "governor" },
  country: { turf: "country", scope: "nation", ruler: "head of state" },
};

function capitalize(word) {
  return word ? `${word.charAt(0).toUpperCase()}${word.slice(1)}` : word;
}

// Roadtrip: the place tier (Neighborhood/City/Country) is the header
// dropdown; the timeframe is the always-visible underline tab row.

async function openRoadtrip() {
  showScreen("screen-roadtrip");
  await refreshFromRemote();
  if (state.screen !== "screen-roadtrip") return;
  renderRoadtrip();
  if (!state.deviceLocationProfile.location && localStorage.getItem(LS.roadtripPrompted) !== "1") {
    localStorage.setItem(LS.roadtripPrompted, "1");
    const location = await updateFromCurrentLocation({ interactive: true });
    if (!location && state.screen === "screen-roadtrip") renderRoadtrip();
  }
}

function roadtripAge(timestamp) {
  if (!timestamp) return "just now";
  const seconds = Math.max(0, Math.round((Date.now() - timestamp) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return months < 12 ? `${months}mo ago` : `${Math.floor(months / 12)}y ago`;
}

function roadtripPlaceText(row) {
  return `${row.flag ? `${row.flag} ` : ""}${row.name}`;
}

function roadtripPlaceLabel(row) {
  const prefix = row.flag ? `${row.flag} ` : "";
  return `${prefix}${escapeHtml(row.name)}`;
}

function roadtripOverviewRow(row, { pinned = false } = {}) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `roadtrip-row${row.rank === 1 ? " rank-1" : ""}${pinned ? " pinned" : ""}${row.current ? " current" : ""}`;
  button.innerHTML = `
    <span class="leaderboard-rank">${row.rank}</span>
    <span class="roadtrip-place">
      <span class="roadtrip-place-name">${roadtripPlaceLabel(row)}</span>
      ${row.parent ? `<span class="roadtrip-parent">${escapeHtml(row.parent)}</span>` : ""}
    </span>
    ${state.roadtripTier === "neighborhood" ? "" : `<span class="roadtrip-users">${formatNumber(row.contributorCount)} ${row.contributorCount === 1 ? "user" : "users"}</span>`}
    <span class="roadtrip-score">${formatNumber(row.total)}</span>`;
  button.dataset.siblingId = row.id;
  button.addEventListener("click", () => {
    if (row.tier === "country") drillRoadtripMap(row.countryCode);
    else if (row.tier === "city") drillRoadtripCity(row.id);
    else openRoadtripDetail(row.id);
  });
  return button;
}

// ------------------- roadtrip map (docs/roadtrip-map-plan.md) -------------------
// Countries heat-shaded by reps for the selected period; tap one to zoom in
// and see its cities. d3-geo/topojson + the world atlas are vendored and
// only loaded the first time Roadtrip opens.

// Width is fixed; height is cropped to the projected land once the atlas
// loads (no Antarctica, so a fixed 2:1 box left dead space at the bottom).
const MAP_W = 1000;
let MAP_H = 520;
let roadtripMapGeo = null;
let roadtripMapGeoLoading = null;

function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[data-src="${src}"]`)) return resolve();
    const el = document.createElement("script");
    el.src = src;
    el.dataset.src = src;
    el.onload = resolve;
    el.onerror = reject;
    document.head.appendChild(el);
  });
}

async function loadRoadtripMapGeo() {
  if (roadtripMapGeo) return roadtripMapGeo;
  roadtripMapGeoLoading ||= (async () => {
    await loadScriptOnce("vendor/d3-array.min.js");
    await loadScriptOnce("vendor/d3-geo.min.js");
    await loadScriptOnce("vendor/topojson-client.min.js");
    const atlas = await fetch("vendor/countries-110m.json").then((r) => r.json());
    const { d3, topojson } = window;
    const features = topojson.feature(atlas, atlas.objects.countries).features.filter((f) => f.id && f.id !== "010");
    const collection = { type: "FeatureCollection", features };
    const projection = d3.geoNaturalEarth1().fitWidth(MAP_W - 12, collection);
    const path = d3.geoPath(projection);
    const [[, top], [, bottom]] = path.bounds(collection);
    projection.translate([projection.translate()[0] + 6, projection.translate()[1] - top + 6]);
    MAP_H = Math.round(bottom - top + 12);
    $("roadtrip-map-svg").setAttribute("viewBox", `0 0 ${MAP_W} ${MAP_H}`);
    $("roadtrip-map-stage").style.aspectRatio = `${MAP_W} / ${MAP_H}`;
    const byId = new Map();
    for (const feature of features) {
      // Fit and label on the biggest landmass (contiguous US, not Alaska +
      // Hawaii), so a zoom doesn't shrink the main country to fit outliers.
      const polygons = feature.geometry.type === "MultiPolygon"
        ? feature.geometry.coordinates.map((coordinates) => ({ type: "Polygon", coordinates }))
        : [feature.geometry];
      const mainland = polygons.reduce((best, poly) => (d3.geoArea(poly) > d3.geoArea(best) ? poly : best));
      byId.set(feature.id, {
        feature,
        d: path(feature),
        mainlandBounds: path.bounds(mainland),
        labelPoint: projection(d3.geoCentroid(mainland)),
      });
    }
    const svg = $("roadtrip-map-zoom");
    svg.innerHTML = [...byId.entries()].map(([id, c]) => `<path class="roadtrip-map-country" data-country-id="${id}" d="${c.d}"></path>`).join("");
    roadtripMapGeo = { projection, byId };
    return roadtripMapGeo;
  })();
  return roadtripMapGeoLoading;
}

// US states (vendor/us-states.json, ~50KB) load the first time the map
// drills into the US, drawn in their own layer above the countries.
let roadtripStatesGeo = null;
let roadtripStatesGeoLoading = null;
async function loadRoadtripStatesGeo(geo) {
  if (roadtripStatesGeo) return roadtripStatesGeo;
  roadtripStatesGeoLoading ||= (async () => {
    const atlas = await fetch("vendor/us-states.json").then((r) => r.json());
    const { d3, topojson } = window;
    const path = d3.geoPath(geo.projection);
    const bySlug = new Map();
    for (const feature of topojson.feature(atlas, atlas.objects.states).features) {
      // Fit to the state's major landmasses: Michigan's two peninsulas and
      // Hawaii's main islands, but not the Aleutians (which wrap the globe).
      const polygons = feature.geometry.type === "MultiPolygon"
        ? feature.geometry.coordinates.map((coordinates) => ({ type: "Polygon", coordinates }))
        : [feature.geometry];
      const areas = polygons.map((poly) => d3.geoArea(poly));
      const biggest = Math.max(...areas);
      const major = polygons.filter((_, i) => areas[i] >= biggest * 0.1);
      const mainland = polygons[areas.indexOf(biggest)];
      bySlug.set(stateSlug(feature.properties.name), {
        name: feature.properties.name,
        d: path(feature),
        bounds: unionBounds(major.map((poly) => path.bounds(poly))),
        labelPoint: geo.projection(d3.geoCentroid(mainland)),
      });
    }
    const layer = document.createElementNS("http://www.w3.org/2000/svg", "g");
    layer.id = "roadtrip-map-states";
    layer.innerHTML = [...bySlug.entries()].map(([slug, st]) => `<path class="roadtrip-map-state" data-state-slug="${slug}" d="${st.d}"></path>`).join("");
    $("roadtrip-map-zoom").appendChild(layer);
    roadtripStatesGeo = { bySlug };
    return roadtripStatesGeo;
  })();
  roadtripStatesGeoLoading.catch(() => { roadtripStatesGeoLoading = null; });
  return roadtripStatesGeoLoading;
}

const NUMERIC_TO_ISO2 = Object.fromEntries(Object.entries(ISO2_TO_NUMERIC).map(([a2, num]) => [num, a2]));
let roadtripMapView = { k: 1, tx: 0, ty: 0 };
let roadtripMapAnim = 0;

function applyRoadtripMapView(target, animate) {
  const g = $("roadtrip-map-zoom");
  const set = (v) => g.setAttribute("transform", `translate(${v.tx} ${v.ty}) scale(${v.k})`);
  cancelAnimationFrame(roadtripMapAnim);
  const from = roadtripMapView;
  roadtripMapView = target;
  if (!animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return set(target);
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / 450);
    const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    set({ k: from.k + (target.k - from.k) * e, tx: from.tx + (target.tx - from.tx) * e, ty: from.ty + (target.ty - from.ty) * e });
    if (t < 1) roadtripMapAnim = requestAnimationFrame(step);
  };
  roadtripMapAnim = requestAnimationFrame(step);
}

function cityCoordsFor(territory, cache) {
  if (territory.countryCode === "US" && territory.name.trim().toLowerCase() === "houston") return HOUSTON_COORDS;
  return cache[territory.id] || null;
}

async function renderRoadtripMap({ animate = false } = {}) {
  const card = $("roadtrip-map-card");
  const sessions = getAllSessionsForDisplay();
  const countries = buildRoadtripTerritories(sessions, { tier: "country", period: state.roadtripPeriod });
  if (!countries.length) {
    card.classList.add("hidden");
    return;
  }
  card.classList.remove("hidden");
  let geo;
  try {
    geo = await loadRoadtripMapGeo();
  } catch (e) {
    card.classList.add("hidden");
    return;
  }
  const drilled = state.roadtripMapCountry;
  const totals = new Map(countries.map((c) => [ISO2_TO_NUMERIC[c.countryCode], c]));
  const max = Math.max(...countries.map((c) => c.total));
  // States only show once drilled into the US (and only if their atlas loads).
  let statesGeo = null;
  if (drilled === "US") {
    try {
      statesGeo = await loadRoadtripStatesGeo(geo);
    } catch (e) {
      statesGeo = null;
    }
  }
  const drilledState = statesGeo && state.roadtripScope?.state;
  for (const el of $("roadtrip-map-zoom").querySelectorAll(".roadtrip-map-country")) {
    const country = totals.get(el.dataset.countryId);
    const level = country ? heatLevel(country.total, max) : 0;
    el.classList.toggle("active", !!country);
    el.classList.toggle("dimmed", !!drilled && ISO2_TO_NUMERIC[drilled] !== el.dataset.countryId);
    // Zoomed into a country, its fill steps back so the city dots read.
    el.style.fillOpacity = country ? String(drilled ? Math.min(level, 0.35) : level) : "";
    // The US outline steps aside for its (more detailed) state shapes.
    el.classList.toggle("under-states", !!statesGeo && el.dataset.countryId === ISO2_TO_NUMERIC.US);
  }
  $("roadtrip-map-zoom").classList.toggle("show-states", !!statesGeo);
  if (statesGeo) {
    const stateTotals = new Map(buildRoadtripTerritories(sessions, { tier: "state", period: state.roadtripPeriod }).map((s) => [s.slug, s]));
    const stateMax = Math.max(1, ...[...stateTotals.values()].map((s) => s.total));
    for (const el of $("roadtrip-map-states").children) {
      const row = stateTotals.get(el.dataset.stateSlug);
      const level = row ? heatLevel(row.total, stateMax) : 0;
      el.classList.toggle("active", !!row);
      el.classList.toggle("dimmed", !!drilledState && el.dataset.stateSlug !== drilledState.slug);
      // US view: heat, softened a touch so city dots stay readable. State
      // view: the picked state stands out, other active ones fade back.
      const selected = drilledState && el.dataset.stateSlug === drilledState.slug;
      el.style.fillOpacity = !row ? "" : drilledState ? (selected ? "0.55" : "0.2") : String(0.2 + level * 0.6);
    }
  }

  // Marks: country pills (world) or city dots + pills (drilled).
  const stage = $("roadtrip-map-stage");
  const pxPerUnit = (stage.clientWidth || 358) / MAP_W;
  let view;
  let marks = [];
  if (drilled) {
    const id = ISO2_TO_NUMERIC[drilled];
    const cities = buildRoadtripTerritories(sessions, { tier: "city", period: state.roadtripPeriod })
      .filter((t) => t.countryCode === drilled && (!drilledState || stateSlugFromCityId(t.id) === drilledState.slug));
    const cache = loadCityCoordsCache();
    const cityMax = Math.max(1, ...cities.map((c) => c.total));
    const points = cities.map((city) => {
      const coords = cityCoordsFor(city, cache);
      const xy = coords && geo.projection([coords.lon, coords.lat]);
      return xy ? { city, xy } : null;
    }).filter(Boolean);
    const cityBounds = points.length ? [[Math.min(...points.map((p) => p.xy[0])), Math.min(...points.map((p) => p.xy[1]))], [Math.max(...points.map((p) => p.xy[0])), Math.max(...points.map((p) => p.xy[1]))]] : null;
    const stateShape = drilledState && statesGeo.bySlug.get(drilledState.slug);
    view = stateShape
      ? fitTransform(unionBounds([stateShape.bounds, cityBounds]), MAP_W, MAP_H, { pad: 0.1, maxScale: 80 })
      : fitTransform(unionBounds([geo.byId.get(id)?.mainlandBounds, cityBounds]), MAP_W, MAP_H, { pad: 0.1, maxScale: 12 });
    marks = points.map(({ city, xy }) => ({ kind: "city", id: city.id, total: city.total, xy, r: 5 + 9 * Math.sqrt(city.total / cityMax), label: compactCount(city.total), name: city.name, color: city.holder ? avatarForUser(city.holder).bg : "" }));
    // Cities not geocoded yet resolve in the background and appear next render.
    const missing = cities.filter((c) => !cityCoordsFor(c, cache));
    if (missing.length && !renderRoadtripMap.resolving) {
      renderRoadtripMap.resolving = true;
      resolveCityCoords(missing).catch(() => {}).finally(() => {
        renderRoadtripMap.resolving = false;
        if (state.screen === "screen-roadtrip" && state.roadtripMapCountry === drilled && missing.some((c) => loadCityCoordsCache()[c.id])) renderRoadtripMap();
      });
    }
  } else {
    const activity = unionBounds(countries.map((c) => geo.byId.get(ISO2_TO_NUMERIC[c.countryCode])?.mainlandBounds));
    view = shouldShowWorld(activity, MAP_W)
      ? { k: 1, tx: 0, ty: 0 }
      : fitTransform(activity, MAP_W, MAP_H, { pad: 0.12, maxScale: 6 });
    marks = countries.map((c) => {
      const entry = geo.byId.get(ISO2_TO_NUMERIC[c.countryCode]);
      return entry && { kind: "country", id: c.countryCode, total: c.total, xy: entry.labelPoint, label: compactCount(c.total), name: c.name };
    }).filter(Boolean);
  }
  applyRoadtripMapView(view, animate);

  // Labels in screen space: position = base projection × view transform.
  const placed = marks.map((m) => {
    const x = m.xy[0] * view.k + view.tx;
    const y = m.xy[1] * view.k + view.ty;
    const w = (m.label.length * 7.4 + 14) / pxPerUnit;
    const h = 18 / pxPerUnit;
    // Above the dot by default; a crowded city label falls back to below,
    // left or right of its own dot rather than disappearing.
    const gapUnits = (m.kind === "city" ? m.r + 12 : 13) / pxPerUnit;
    const side = (m.kind === "city" ? m.r + 4 : 0) / pxPerUnit + w / 2;
    const alts = m.kind === "city" ? [{ y: y + gapUnits }, { x: x - side, y }, { x: x + side, y }] : [];
    return { ...m, x, y: y - gapUnits, dotY: y, w, h, alts };
  }).filter((m) => m.x > 0 && m.x < MAP_W && m.y > 0 && m.y < MAP_H);
  const dotRects = placed.filter((m) => m.kind === "city").map((m) => ({ id: m.id, x: m.x, y: m.dotY, w: (m.r * 2 + 4) / pxPerUnit, h: (m.r * 2 + 4) / pxPerUnit }));
  const labelled = new Map(cullLabels(placed, 2, { obstacles: dotRects, bounds: { w: MAP_W, h: MAP_H } }).map((m) => [m.id, m]));
  const pct = (v, total) => `${((v / total) * 100).toFixed(2)}%`;
  $("roadtrip-map-marks").innerHTML = placed.map((m) => {
    const dot = m.kind === "city"
      ? `<button type="button" class="roadtrip-map-dot${state.roadtripMapCity ? (m.id === state.roadtripMapCity ? " is-selected" : " is-dimmed") : ""}" data-map-city="${escapeHtml(m.id)}" style="left:${pct(m.x, MAP_W)};top:${pct(m.xy[1] * view.k + view.ty, MAP_H)};width:${m.r * 2}px;height:${m.r * 2}px${m.color ? `;--dot-color:${m.color}` : ""}" aria-label="${escapeHtml(m.name)}: ${formatNumber(m.total)} reps"></button>`
      : "";
    const at = labelled.get(m.id);
    const pill = at
      ? `<span class="roadtrip-map-pill${m.kind === "country" ? " is-country" : ""}" style="left:${pct(at.x, MAP_W)};top:${pct(at.y, MAP_H)}">${m.label}</span>`
      : "";
    return dot + pill;
  }).join("");
  $("roadtrip-map-marks").classList.toggle("is-animating", animate);

  const drilledCountry = drilled && countries.find((c) => c.countryCode === drilled);
  const drilledCity = state.roadtripScope?.city;
  $("roadtrip-map-title").textContent = drilledCity
    ? drilledCity.name
    : drilledState
      ? drilledState.name
      : drilled
        ? `${drilledCountry?.flag ? `${drilledCountry.flag} ` : ""}${drilledCountry?.name || drilled}`
        : `${countries.length} ${countries.length === 1 ? "country" : "countries"}`;
  $("btn-roadtrip-map-zoom").textContent = drilledCity && drilledState
    ? `‹ ${drilledState.name}`
    : drilledCity || drilledState
      ? `‹ ${drilledCountry?.name || drilled}`
      : "‹ All countries";
  // Top level has no zoom control — it always fits the active countries;
  // the pill only appears as a back link once drilled into a country.
  $("btn-roadtrip-map-zoom").classList.toggle("hidden", !drilled);
}

// The first Roadtrip visit each launch opens on the country you're in (when
// a location is set and that country has reps in the period — otherwise
// renderRoadtrip falls back to the world); after that, your own drilling
// is kept.
let roadtripStartingCountryApplied = false;
function applyRoadtripStartingCountry() {
  if (roadtripStartingCountryApplied) return;
  roadtripStartingCountryApplied = true;
  state.roadtripMapCountry = state.deviceLocationProfile.location?.country?.code || null;
  state.roadtripMapState = null;
  state.roadtripMapCity = null;
}

function drillRoadtripMap(countryCode) {
  state.roadtripMapCountry = countryCode;
  state.roadtripMapState = null;
  state.roadtripMapCity = null;
  renderRoadtripAnimated();
}

// US only: country → state → city. The list filters to the state's cities.
function drillRoadtripState(slug) {
  state.roadtripMapState = slug;
  state.roadtripMapCity = null;
  renderRoadtripAnimated();
}

function drillRoadtripCity(cityId) {
  state.roadtripMapCity = cityId;
  renderRoadtrip();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Up one level: city → its state (if drilled via one) or country,
// state → the US, country → the world.
function leaveRoadtripMapDrill() {
  if (state.roadtripMapCity) {
    state.roadtripMapCity = null;
    renderRoadtrip();
    return;
  }
  if (state.roadtripMapState) {
    state.roadtripMapState = null;
    renderRoadtripAnimated();
    return;
  }
  state.roadtripMapCountry = null;
  renderRoadtripAnimated();
}

// The detail screen can show the list's rows or the drilled-into country/city.
function findRoadtripTerritory(id) {
  return state.roadtripTerritories.find((row) => row.id === id)
    || [state.roadtripScope?.country, state.roadtripScope?.state, state.roadtripScope?.city].find((row) => row?.id === id)
    || null;
}

// A shared #roadtrip=id link: find which level the id lives at, drill the
// map/list down to it, then open its detail.
function openRoadtripLink(id) {
  const sessions = getAllSessionsForDisplay();
  for (const tier of ["country", "state", "city", "neighborhood"]) {
    const place = buildRoadtripTerritories(sessions, { tier, period: state.roadtripPeriod }).find((t) => t.id === id);
    if (!place) continue;
    state.roadtripMapCountry = tier === "country" ? null : place.countryCode;
    state.roadtripMapState = tier === "state" ? place.slug : null;
    state.roadtripMapCity = tier === "neighborhood" ? place.cityId : null;
    renderRoadtrip();
    if (findRoadtripTerritory(id)) openRoadtripDetail(id);
    return;
  }
}

function openRoadtripDetail(id) {
  state.roadtripDetailId = id;
  showScreen("screen-roadtrip-detail");
}

// A drill in/out animates the zoom; ordinary repaints snap.
function renderRoadtripAnimated() {
  state.roadtripMapAnimate = true;
  renderRoadtrip();
}

$("roadtrip-map-zoom").addEventListener("click", (e) => {
  const stateEl = e.target.closest(".roadtrip-map-state.active");
  if (stateEl) {
    if (state.roadtripMapCountry === "US" && stateEl.dataset.stateSlug !== state.roadtripMapState) drillRoadtripState(stateEl.dataset.stateSlug);
    return;
  }
  const el = e.target.closest(".roadtrip-map-country.active");
  if (!el || state.roadtripMapCountry) return;
  const code = NUMERIC_TO_ISO2[el.dataset.countryId];
  if (code) drillRoadtripMap(code);
});
$("roadtrip-map-marks").addEventListener("click", (e) => {
  const dot = e.target.closest("[data-map-city]");
  if (!dot) return;
  if (dot.dataset.mapCity === state.roadtripMapCity) openRoadtripDetail(dot.dataset.mapCity);
  else drillRoadtripCity(dot.dataset.mapCity);
});
$("btn-roadtrip-map-zoom").addEventListener("click", () => {
  if (state.roadtripMapCountry) leaveRoadtripMapDrill();
});

function renderRoadtrip() {
  document.querySelectorAll("[data-roadtrip-period]").forEach((option) => option.classList.toggle("active", option.dataset.roadtripPeriod === state.roadtripPeriod));
  const locationMissing = !state.deviceLocationProfile.location;
  $("roadtrip-location-needed").classList.toggle("hidden", !locationMissing);
  const list = $("roadtrip-list");
  list.innerHTML = "";
  const sessions = getAllSessionsForDisplay();
  const period = state.roadtripPeriod;
  // The list follows the map: world → countries, a country → its cities,
  // a city → its neighborhoods. A drilled-into place with no reps in the
  // newly picked period steps back up rather than showing an empty level.
  const countries = buildRoadtripTerritories(sessions, { tier: "country", period });
  const country = state.roadtripMapCountry && countries.find((c) => c.countryCode === state.roadtripMapCountry);
  if (!country) state.roadtripMapCountry = null;
  const usState = country?.countryCode === "US" && state.roadtripMapState
    ? buildRoadtripTerritories(sessions, { tier: "state", period }).find((s) => s.id === roadtripStateId(state.roadtripMapState))
    : null;
  if (!usState) state.roadtripMapState = null;
  const cities = country
    ? buildRoadtripTerritories(sessions, { tier: "city", period })
      .filter((t) => t.countryCode === country.countryCode && (!usState || stateSlugFromCityId(t.id) === usState.slug))
    : [];
  const city = state.roadtripMapCity && cities.find((c) => c.id === state.roadtripMapCity);
  if (!city) state.roadtripMapCity = null;
  state.roadtripScope = { country: country || null, state: usState || null, city: city || null };
  state.roadtripTier = city ? "neighborhood" : country ? "city" : "country";
  const rows = city
    ? buildRoadtripTerritories(sessions, { tier: "neighborhood", period }).filter((t) => t.cityId === city.id)
    : country ? cities : countries;
  state.roadtripTerritories = rows.map((t, i) => ({ ...t, rank: i + 1 }));
  renderRoadtripMap({ animate: !!state.roadtripMapAnimate });
  state.roadtripMapAnimate = false;

  const scopePlace = city || usState || country;
  const { top, pinned } = roadtripOverviewRows(state.roadtripTerritories, state.deviceLocationProfile.location, state.roadtripTier, 10);
  // A city with no neighborhood-level reps has nothing deeper to list, so
  // its people leaderboard shows right here instead of an empty level.
  if (!top.length && city) {
    const label = document.createElement("div");
    label.className = "roadtrip-pinned-label";
    label.textContent = `${roadtripPlaceText(city)} leaderboard`;
    const group = document.createElement("div");
    group.className = "leaderboard-list";
    appendRoadtripPeopleRows(group, city);
    list.append(label, group);
    return;
  }
  if (scopePlace) {
    const link = document.createElement("button");
    link.type = "button";
    link.className = "roadtrip-scope-link";
    link.innerHTML = `<span>${escapeHtml(roadtripPlaceText(scopePlace))} leaderboard</span><span aria-hidden="true">›</span>`;
    link.addEventListener("click", () => openRoadtripDetail(scopePlace.id));
    list.appendChild(link);
  }
  if (!top.length) {
    list.innerHTML = `<div class="leaderboard-empty-card roadtrip-empty"><svg class="leaderboard-empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg><div class="leaderboard-empty-text"><strong>No turf claimed ${{ day: "today", week: "this week", month: "this month", quarter: "this quarter", year: "this year", all: "yet" }[state.roadtripPeriod] || "yet"}</strong><span>One located session claims it</span></div></div>`;
    return;
  }
  const group = document.createElement("div");
  group.className = "roadtrip-ranked-list";
  top.forEach((row) => group.appendChild(roadtripOverviewRow(row)));
  list.appendChild(group);
  if (pinned) {
    const label = document.createElement("div");
    label.className = "roadtrip-pinned-label";
    label.textContent = "Your turf";
    list.append(label, roadtripOverviewRow(pinned, { pinned: true }));
  }
}

function renderRoadtripDetail() {
  const territory = findRoadtripTerritory(state.roadtripDetailId);
  if (!territory) {
    showScreen("screen-roadtrip");
    return;
  }
  const tierLabel = ROADTRIP_TIER_LABELS[territory.tier].toLowerCase();
  const context = territory.parent ? ` · ${territory.parent}` : "";
  $("roadtrip-detail-title").textContent = `${territory.flag ? `${territory.flag} ` : ""}${territory.name}${context}`;
  $("roadtrip-detail-summary").innerHTML = `
    <div class="roadtrip-crown">👑</div>
    <div class="roadtrip-summary-copy">
      <strong>${formatNumber(territory.total)}</strong>
      <span>total reps · ${formatNumber(territory.contributorCount)} ${territory.contributorCount === 1 ? "flexer" : "flexers"} · #${territory.rank} ${tierLabel}</span>
      <span>${escapeHtml(territory.holder)} ${territory.claimedAt === territory.conqueredAt ? "claimed" : "conquered"} it ${roadtripAge(territory.conqueredAt)}</span>
    </div>`;
  const list = $("roadtrip-detail-list");
  list.innerHTML = "";
  appendRoadtripPeopleRows(list, territory);
}

// Ranked people for one place (plus your own row pinned if you're off the
// list) — the detail screen, and inline for a city with no neighborhoods.
function appendRoadtripPeopleRows(list, territory) {
  const { top, pinned } = roadtripDetailRows(territory, state.currentUser, territory.users.length);
  const appendUser = (row, isPinned = false) => {
    const el = document.createElement("div");
    el.className = `leaderboard-row${row.rank === 1 ? " rank-1" : ""}${isPinned ? " roadtrip-user-pinned" : ""}`;
    el.innerHTML = `<div class="leaderboard-rank">${row.rank}</div>${avatarCircleHTML(avatarForUser(row.name), "2rem")}<div class="leaderboard-name">${escapeHtml(row.name)}${row.name === state.currentUser ? " <span class=\"roadtrip-you\">You</span>" : ""}</div><div class="leaderboard-total">${formatNumber(row.total)}</div>`;
    makeNameCompareClickable(el.querySelector(".leaderboard-name"), row.name);
    list.appendChild(el);
  };
  top.forEach((row) => appendUser(row));
  if (pinned) appendUser(pinned, true);
}

// ------------------- roadtrip share -------------------

const ROADTRIP_SHARE_GENERIC = [
  (ctx) => `Sitting ${ctx.rankOrdinal} in ${ctx.placeLabel} 🗺️ ${ctx.scoreText} reps staked into this ${ctx.turf} so far.`,
  (ctx) => `${ctx.rankOrdinal} of ${ctx.participants} across ${ctx.placeLabel} 📍 ${ctx.scoreText} reps and I haven't even started being annoying about it.`,
  (ctx) => `Claimed a chunk of ${ctx.placeLabel} 🚩 ${ctx.rankOrdinal} place, ${ctx.scoreText} reps, one ${ctx.turf} inching closer to mine.`,
  (ctx) => `${ctx.scoreText} reps deep into ${ctx.placeLabel} 🏗️ ${ctx.rankOrdinal} place and building an empire nobody asked for.`,
  (ctx) => `The ${ctx.scope} of ${ctx.placeLabel} has no idea what's coming 😈 ${ctx.rankOrdinal} place with ${ctx.scoreText} reps, patiently plotting.`,
  (ctx) => `${ctx.rankOrdinal} in ${ctx.placeLabel} 🧨 ${ctx.scoreText} reps logged and I've started calling this ${ctx.turf} "mine" out loud, unprompted.`,
  (ctx) => `Currently ${ctx.rankOrdinal} of ${ctx.participants} in ${ctx.placeLabel} 🐺 Hunting the ${ctx.ruler} in packs of one.`,
  (ctx) => `${ctx.scoreText} reps into ${ctx.placeLabel}'s board 📈 ${ctx.rankOrdinal} place. The ${ctx.ruler} should be checking the locks.`,
  (ctx) => `${ctx.rankOrdinal} place in ${ctx.placeLabel} 🦴 ${ctx.scoreText} reps buried like evidence. More coming.`,
  (ctx) => `${ctx.placeLabel}: ${ctx.rankOrdinal} of ${ctx.participants}, ${ctx.scoreText} reps 🌋 This ${ctx.turf} is about to have a very bad geological event.`,
  (ctx) => `${ctx.scoreText} reps in ${ctx.placeLabel} and only ${ctx.rankOrdinal} 😤 Unacceptable. Rectifying immediately.`,
  (ctx) => `${ctx.rankOrdinal} in ${ctx.placeLabel} 🕸️ Quietly weaving myself into every corner of this ${ctx.turf}.`,
  (ctx) => `${ctx.scoreText} reps toward owning ${ctx.placeLabel} 🏹 ${ctx.rankOrdinal} place. The ${ctx.ruler} is now a target, not a title.`,
  (ctx) => `${ctx.rankOrdinal} of ${ctx.participants} in ${ctx.placeLabel} 🌪️ ${ctx.scoreText} reps and a full personality disorder about winning.`,
];

const ROADTRIP_SHARE_LEADING = [
  (ctx) => `👑 ${ctx.ruler} of ${ctx.placeLabel}. ${ctx.scoreText} reps and I will be taking questions never.`,
  (ctx) => `Running ${ctx.placeLabel} like it owes me rent 🏆 ${ctx.scoreText} reps, ${ctx.participants} pretenders behind me.`,
  (ctx) => `${ctx.scoreText} reps and the whole ${ctx.turf} answers to me now 🗿 ${ctx.placeLabel} has a new landlord.`,
  (ctx) => `#1 in ${ctx.placeLabel} 🥇 ${ctx.scoreText} reps. The ${ctx.ruler}'s office has my name on it, informally, in my own handwriting.`,
  (ctx) => `Top of ${ctx.placeLabel} 🔥 ${ctx.scoreText} reps. This ${ctx.turf} pays tribute in pushups now.`,
  (ctx) => `${ctx.placeLabel} is mine 🚨 ${ctx.scoreText} reps, ${Math.max(ctx.participants - 1, 0)} other guys watching from a safe distance.`,
  (ctx) => `${capitalize(ctx.ruler)} energy only 👑 ${ctx.scoreText} reps atop ${ctx.placeLabel}. Bow, or at least do a rep about it.`,
  (ctx) => `Undisputed in ${ctx.placeLabel} 🏔️ ${ctx.scoreText} reps. The view from #1 smells like victory and mild deltoid soreness.`,
  (ctx) => `${ctx.scoreText} reps, #1 in ${ctx.placeLabel} 😌 I'd like to thank the ${ctx.turf} for its continued cooperation.`,
  (ctx) => `Conquered ${ctx.placeLabel} 🌍 ${ctx.scoreText} reps and a throne nobody can afford to challenge.`,
];

const ROADTRIP_SHARE_ABSENT = [
  (ctx) => `${ctx.holderName} runs ${ctx.placeLabel} with ${ctx.holderScoreText} reps 👑 ${ctx.runnerUpName}'s only ${ctx.gapText} behind. Someone go save this ${ctx.turf}.`,
  (ctx) => `${ctx.placeLabel}: ${ctx.holderName} on top with ${ctx.holderScoreText}, ${ctx.runnerUpName} breathing down their neck at ${ctx.runnerUpScoreText} 😤 Where's everybody else?`,
  (ctx) => `The ${ctx.ruler} of ${ctx.placeLabel} is ${ctx.holderName} (${ctx.holderScoreText} reps) 🏆 ${ctx.runnerUpName}'s closing the gap. This ${ctx.turf} needs a third option. Could be you.`,
  (ctx) => `${ctx.holderName} vs ${ctx.runnerUpName} for ${ctx.placeLabel} 🥊 ${ctx.gapText} reps apart. Genuinely nobody is stepping in. Cowardly.`,
  (ctx) => `${ctx.placeLabel} standings: ${ctx.holderName} #1 (${ctx.holderScoreText}), ${ctx.runnerUpName} #2 (${ctx.runnerUpScoreText}) 📊 A whole ${ctx.turf} and only two people showed up to fight for it.`,
  (ctx) => `${ctx.holderName} is squatting on ${ctx.placeLabel} with ${ctx.holderScoreText} reps 🏚️ ${ctx.runnerUpName}'s ${ctx.gapText} behind and gaining. You could be the plot twist.`,
  (ctx) => `${ctx.placeLabel} has a ${ctx.ruler}: ${ctx.holderName}, ${ctx.holderScoreText} reps 👑 ${ctx.runnerUpName} is quietly assembling an uprising. Join it.`,
  (ctx) => `Two-man war for ${ctx.placeLabel} 🗡️ ${ctx.holderName} (${ctx.holderScoreText}) vs ${ctx.runnerUpName} (${ctx.runnerUpScoreText}). This ${ctx.turf} deserves better competition. Bring some.`,
  (ctx) => `${ctx.holderName} leads ${ctx.placeLabel} by ${ctx.gapText} over ${ctx.runnerUpName} 📉📈 The ${ctx.scope} is one bad week away from a coup.`,
  (ctx) => `${ctx.placeLabel} is currently a ${ctx.holderName}-${ctx.runnerUpName} rivalry and nothing else 😐 Show up and make it a trilogy.`,
  (ctx) => `${ctx.holderName} holds ${ctx.placeLabel} at ${ctx.holderScoreText} reps, ${ctx.runnerUpName} is ${ctx.gapText} back and closing 🔥 Grab a floor, this ${ctx.turf} is up for grabs.`,
  (ctx) => `${capitalize(ctx.ruler)} race in ${ctx.placeLabel}: ${ctx.holderName} (${ctx.holderScoreText}) narrowly ahead of ${ctx.runnerUpName} (${ctx.runnerUpScoreText}) 🏁 Get in there before it's decided without you.`,
];

const ROADTRIP_SHARE_ABSENT_SOLO = [
  (ctx) => `${ctx.holderName} owns all of ${ctx.placeLabel} uncontested 👑 ${ctx.holderScoreText} reps and literally nobody else showed up. Embarrassing for the rest of the ${ctx.turf}.`,
  (ctx) => `${ctx.placeLabel} has a ${ctx.ruler} — ${ctx.holderName}, ${ctx.holderScoreText} reps 🏰 — and zero challengers. This is a dictatorship at this point.`,
  (ctx) => `${ctx.holderName} is the entire leaderboard for ${ctx.placeLabel} 😳 ${ctx.holderScoreText} reps of pure, unchallenged tyranny. Someone stop them.`,
  (ctx) => `Solo run in ${ctx.placeLabel}: ${ctx.holderName}, ${ctx.holderScoreText} reps 🎪 The rest of the ${ctx.scope} is apparently allergic to floors.`,
  (ctx) => `${ctx.holderName} claimed ${ctx.placeLabel} by default 🚩 ${ctx.holderScoreText} reps. This ${ctx.turf} is one pushup away from having competition.`,
  (ctx) => `${ctx.placeLabel}'s throne, occupied by ${ctx.holderName} alone, ${ctx.holderScoreText} reps 👑 An empty kingdom is still a kingdom. Come contest it.`,
];

// Same no-immediate-repeat guard as the main leaderboard share, kept separate
// since this pool mixes four different template arrays.
let lastRoadtripShareTemplate = null;
function pickRoadtripShareTemplate(pool) {
  let template, guard = 0;
  do {
    template = pickFrom(pool);
  } while (template === lastRoadtripShareTemplate && pool.length > 1 && ++guard < 10);
  lastRoadtripShareTemplate = template;
  return template;
}

async function shareRoadtripDetail() {
  const territory = findRoadtripTerritory(state.roadtripDetailId);
  if (!territory) return;
  const flavor = TIER_SHARE_FLAVOR[territory.tier] || TIER_SHARE_FLAVOR.city;
  const placeLabel = `${territory.flag ? `${territory.flag} ` : ""}${territory.name}`;
  const base = { placeLabel, turf: flavor.turf, scope: flavor.scope, ruler: flavor.ruler };
  const ranked = territory.users.map((u, i) => ({ ...u, rank: i + 1 }));
  const mine = ranked.find((u) => u.name === state.currentUser);

  let message;
  if (mine) {
    const ctx = { ...base, rankOrdinal: ordinal(mine.rank), scoreText: formatNumber(mine.total), participants: ranked.length };
    const pool = mine.rank === 1 ? [...ROADTRIP_SHARE_LEADING, ...ROADTRIP_SHARE_GENERIC] : ROADTRIP_SHARE_GENERIC;
    message = pickRoadtripShareTemplate(pool)(ctx);
  } else {
    const holder = ranked[0];
    const runnerUp = ranked[1];
    if (!holder) return;
    if (runnerUp) {
      const ctx = {
        ...base,
        holderName: holder.name,
        holderScoreText: formatNumber(holder.total),
        runnerUpName: runnerUp.name,
        runnerUpScoreText: formatNumber(runnerUp.total),
        gapText: formatNumber(holder.total - runnerUp.total),
      };
      message = pickRoadtripShareTemplate(ROADTRIP_SHARE_ABSENT)(ctx);
    } else {
      const ctx = { ...base, holderName: holder.name, holderScoreText: formatNumber(holder.total) };
      message = pickRoadtripShareTemplate(ROADTRIP_SHARE_ABSENT_SOLO)(ctx);
    }
  }

  const url = `${location.origin}${location.pathname}#roadtrip=${encodeURIComponent(territory.id)}`;
  if (navigator.share) {
    try {
      await navigator.share(sharePayload("Boys Pushup Bonanza", message, url));
    } catch (e) {
      // user cancelled the share sheet — not an error
    }
    return;
  }
  try {
    await navigator.clipboard.writeText(`${message} ${url}`);
    toast("Copied to clipboard — paste it in the group chat!");
  } catch (e) {
    toast("Couldn't share automatically — copy your result manually.", 4000);
  }
}
$("btn-roadtrip-share").addEventListener("click", shareRoadtripDetail);

$("roadtrip-period-select").addEventListener("click", (event) => {
  const option = event.target.closest("[data-roadtrip-period]");
  if (!option) return;
  state.roadtripPeriod = option.dataset.roadtripPeriod;
  localStorage.setItem(LS.roadtripPeriod, state.roadtripPeriod);
  renderRoadtrip();
  option.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
});
$("btn-roadtrip-location").addEventListener("click", openLocationSheet);
$("btn-roadtrip-back").addEventListener("click", () => showScreen("screen-roadtrip"));
function renderVoicePresetSelect() {
  const select = $("voice-preset-select");
  if (!select.options.length) {
    select.innerHTML = VOICE_PRESETS.map((p) => `<option value="${p.id}">${escapeHtml(p.label)}</option>`).join("");
  }
  select.value = getVoicePreset();
}
$("voice-preset-select").addEventListener("change", (e) => {
  setVoicePreset(e.target.value);
});
$("chk-camera-preview").addEventListener("change", (e) => {
  localStorage.setItem(LS.showCameraPreview, e.target.checked ? "1" : "0");
  applyCameraPreviewSetting();
});
$("btn-calibration-defaults").addEventListener("click", () => {
  localStorage.setItem(LS.thresholdDown, DEFAULT_DOWN);
  localStorage.setItem(LS.thresholdUp, DEFAULT_UP);
  renderSettings();
});

$("btn-download-trace").addEventListener("click", () => {
  if (!repState.trace.length) return;
  const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), samples: repState.trace }, null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `bpb-trace-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});

// ------------------- squat mode: Phase 0 capture-test spike -------------------
// Standalone camera controller for the Settings "Squat capture test" row,
// independent of the live Squat workout screen's own controller — this row
// exists to answer the go/no-go question (face detected reliably at a
// couple meters, stand->squat swing big enough) before the real screen is
// built, per docs/squat-mode-plan.md. Face vertical position is the signal:
// standing keeps the face near the top of frame, squatting drops it lower.
const squatTraceState = { trace: [], running: false };

function squatCenterY(bbox, video) {
  return (bbox.originY + bbox.height / 2) / video.videoHeight;
}

function updateSquatTestFaceBox(bbox) {
  const video = $("squat-capture-test-video");
  const container = $("squat-capture-test-wrap");
  const cw = container.clientWidth, ch = container.clientHeight;
  const vw = video.videoWidth, vh = video.videoHeight;
  if (!vw || !vh) return;
  const scale = Math.max(cw / vw, ch / vh);
  const offsetX = (cw - vw * scale) / 2, offsetY = (ch - vh * scale) / 2;
  const box = $("squat-capture-test-face-box");
  box.style.left = `${bbox.originX * scale + offsetX}px`;
  box.style.top = `${bbox.originY * scale + offsetY}px`;
  box.style.width = `${bbox.width * scale}px`;
  box.style.height = `${bbox.height * scale}px`;
  box.classList.remove("hidden");
}

const squatTestCamera = createCameraController({
  detectorPool: trackerPool,
  moduleUrl: FACE_DETECTOR_MODULE_URL,
  wasmUrl: FACE_DETECTOR_WASM_URL,
  modelUrl: FACE_DETECTOR_MODEL_URL,
  getVideo: () => $("squat-capture-test-video"),
  onDetection(bbox, inferenceMs) {
    const video = $("squat-capture-test-video");
    updateSquatTestFaceBox(bbox);
    squatTraceState.trace.push({
      t: Math.round(performance.now()),
      centerY: +squatCenterY(bbox, video).toFixed(4),
      bboxHeight: +(bbox.height / video.videoHeight).toFixed(4),
      inferenceMs: Math.round(inferenceMs || 0),
    });
    if (squatTraceState.trace.length > TRACE_MAX_SAMPLES) squatTraceState.trace.shift();
  },
  onNoDetection(inferenceMs, startedAt) {
    $("squat-capture-test-face-box").classList.add("hidden");
    squatTraceState.trace.push({ t: Math.round(startedAt), centerY: null, bboxHeight: null, inferenceMs: Math.round(inferenceMs || 0) });
    if (squatTraceState.trace.length > TRACE_MAX_SAMPLES) squatTraceState.trace.shift();
  },
});

async function startSquatCaptureTest() {
  if (squatTraceState.running) return;
  $("squat-capture-test-status").textContent = "Requesting camera…";
  const detectorReady = squatTestCamera.ensureDetector();
  let stream;
  try {
    stream = await squatTestCamera.requestStream();
  } catch (e) {
    $("squat-capture-test-status").textContent = "Camera access denied.";
    detectorReady.catch(() => {});
    return;
  }
  $("squat-capture-test-status").textContent = "Loading face detector…";
  try {
    await detectorReady;
  } catch (e) {
    $("squat-capture-test-status").textContent = "Couldn't load the face detection model.";
    stream.getTracks().forEach((t) => t.stop());
    return;
  }
  const video = $("squat-capture-test-video");
  video.srcObject = stream;
  try { await video.play(); } catch (e) { /* autoplay quirks */ }
  squatTraceState.trace = [];
  squatTraceState.running = true;
  $("squat-capture-test-wrap").classList.remove("hidden");
  $("btn-squat-capture-test").textContent = "Stop capture test";
  $("squat-capture-test-status").textContent = "Capturing — prop against a wall, stand back, do ten squats.";
  $("btn-download-squat-trace").classList.add("hidden");
  squatTestCamera.startDetection();
}

function stopSquatCaptureTest() {
  if (!squatTraceState.running) return;
  squatTestCamera.stop();
  squatTraceState.running = false;
  $("squat-capture-test-wrap").classList.add("hidden");
  $("btn-squat-capture-test").textContent = "Squat capture test";
  const total = squatTraceState.trace.length;
  const detected = squatTraceState.trace.filter((s) => s.centerY != null).length;
  const rate = total ? Math.round((detected / total) * 100) : 0;
  $("squat-capture-test-status").textContent = total
    ? `Captured ${total} samples, ${rate}% with a detected face.`
    : "";
  $("btn-download-squat-trace").classList.toggle("hidden", !total);
}

$("btn-squat-capture-test").addEventListener("click", () => {
  if (squatTraceState.running) stopSquatCaptureTest();
  else startSquatCaptureTest();
});

$("btn-download-squat-trace").addEventListener("click", () => {
  if (!squatTraceState.trace.length) return;
  const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), samples: squatTraceState.trace }, null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `bpb-squat-trace-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});

// ------------------- situp mode: Phase 0 capture-test spike -------------------
// Standalone camera controller for the Settings "Situp capture test" row,
// independent of the live Situp workout screen's own controller — answers
// the go/no-go question (face detected reliably at ~1-1.5m from the feet,
// crunch<->lie swing big enough) before the real screen is trusted, per
// docs/situp-mode-plan.md. Uses the same face detector as pushups (phone at
// the feet is well within blaze_face_short_range's range) — the signal is
// face SIZE, like pushups, not position like squats. Logs bboxHeight AND
// centerY for diagnostics even though only bboxHeight (inverted) feeds the
// live counter; centerY helps spot framing drift in the downloaded trace.
const situpTraceState = { trace: [], running: false };

function situpCenterY(bbox, video) {
  return (bbox.originY + bbox.height / 2) / video.videoHeight;
}

function updateSitupTestFaceBox(bbox) {
  const video = $("situp-capture-test-video");
  const container = $("situp-capture-test-wrap");
  const cw = container.clientWidth, ch = container.clientHeight;
  const vw = video.videoWidth, vh = video.videoHeight;
  if (!vw || !vh) return;
  const scale = Math.max(cw / vw, ch / vh);
  const offsetX = (cw - vw * scale) / 2, offsetY = (ch - vh * scale) / 2;
  const box = $("situp-capture-test-face-box");
  box.style.left = `${bbox.originX * scale + offsetX}px`;
  box.style.top = `${bbox.originY * scale + offsetY}px`;
  box.style.width = `${bbox.width * scale}px`;
  box.style.height = `${bbox.height * scale}px`;
  box.classList.remove("hidden");
}

const situpTestCamera = createCameraController({
  detectorPool: trackerPool,
  moduleUrl: FACE_DETECTOR_MODULE_URL,
  wasmUrl: FACE_DETECTOR_WASM_URL,
  modelUrl: FACE_DETECTOR_MODEL_URL,
  getVideo: () => $("situp-capture-test-video"),
  onDetection(bbox, inferenceMs) {
    const video = $("situp-capture-test-video");
    updateSitupTestFaceBox(bbox);
    situpTraceState.trace.push({
      t: Math.round(performance.now()),
      bboxHeight: +(bbox.height / video.videoHeight).toFixed(4),
      centerY: +situpCenterY(bbox, video).toFixed(4),
      detected: true,
      inferenceMs: Math.round(inferenceMs || 0),
    });
    if (situpTraceState.trace.length > TRACE_MAX_SAMPLES) situpTraceState.trace.shift();
  },
  onNoDetection(inferenceMs, startedAt) {
    $("situp-capture-test-face-box").classList.add("hidden");
    situpTraceState.trace.push({ t: Math.round(startedAt), bboxHeight: null, centerY: null, detected: false, inferenceMs: Math.round(inferenceMs || 0) });
    if (situpTraceState.trace.length > TRACE_MAX_SAMPLES) situpTraceState.trace.shift();
  },
});

async function startSitupCaptureTest() {
  if (situpTraceState.running) return;
  $("situp-capture-test-status").textContent = "Requesting camera…";
  const detectorReady = situpTestCamera.ensureDetector();
  let stream;
  try {
    stream = await situpTestCamera.requestStream();
  } catch (e) {
    $("situp-capture-test-status").textContent = "Camera access denied.";
    detectorReady.catch(() => {});
    return;
  }
  $("situp-capture-test-status").textContent = "Loading face detector…";
  try {
    await detectorReady;
  } catch (e) {
    $("situp-capture-test-status").textContent = "Couldn't load the face detection model.";
    stream.getTracks().forEach((t) => t.stop());
    return;
  }
  const video = $("situp-capture-test-video");
  video.srcObject = stream;
  try { await video.play(); } catch (e) { /* autoplay quirks */ }
  situpTraceState.trace = [];
  situpTraceState.running = true;
  $("situp-capture-test-wrap").classList.remove("hidden");
  $("btn-situp-capture-test").textContent = "Stop capture test";
  $("situp-capture-test-status").textContent = "Capturing — prop at your feet, do ten crunches.";
  $("btn-download-situp-trace").classList.add("hidden");
  situpTestCamera.startDetection();
}

function stopSitupCaptureTest() {
  if (!situpTraceState.running) return;
  situpTestCamera.stop();
  situpTraceState.running = false;
  $("situp-capture-test-wrap").classList.add("hidden");
  $("btn-situp-capture-test").textContent = "Crunch capture test";
  const total = situpTraceState.trace.length;
  const detected = situpTraceState.trace.filter((s) => s.detected).length;
  const rate = total ? Math.round((detected / total) * 100) : 0;
  $("situp-capture-test-status").textContent = total
    ? `Captured ${total} samples, ${rate}% with a detected face.`
    : "";
  $("btn-download-situp-trace").classList.toggle("hidden", !total);
}

$("btn-situp-capture-test").addEventListener("click", () => {
  if (situpTraceState.running) stopSitupCaptureTest();
  else startSitupCaptureTest();
});

$("btn-download-situp-trace").addEventListener("click", () => {
  if (!situpTraceState.trace.length) return;
  const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), samples: situpTraceState.trace }, null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `bpb-situp-trace-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});

// ------------------- dashboard / leaderboard -------------------

// Paints straight from cache, then repaints once fresh data arrives (skipped
// when another screen fetched it moments ago).
async function renderDashboard() {
  paintDashboardFromSessions(getAllSessionsForDisplay());
  const fetched = await refreshFromRemoteIfStale();
  if (fetched && state.screen === "screen-dashboard") paintDashboardFromSessions(getAllSessionsForDisplay());
}

function paintDashboardFromSessions(sessions) {
  state.boardSessionsAll = sessions;
  if (!state.boardScope || (state.boardScope !== "all" && !myGroups().some((g) => g.id === state.boardScope))) {
    state.boardScope = activeGroupId() || "all";
  }
  syncBonanzaModeControl();
  applyBoardScope();
  // The mode dropdown is gone from the header; the chart cards' arrows/swipe
  // only step whole exercises, so a saved pushup sub-mode (e.g. Dice) would
  // be unreachable — fall back to All.
  if (state.leaderboardMode !== "all" && leaderboardActivity(state.leaderboardMode) === "pushups") {
    state.leaderboardMode = "all";
    state.activityType = "pushups";
    localStorage.setItem(LS.leaderboardMode, "all");
  }
  syncLeaderboardModeControl();
  paintActiveBonanzaView();
  renderStreakBadge();
  renderGoalThermometers();
}

// Every leaderboard surface uses the same mode slice. Sessions without a
// pushup mode tag are Classic; All includes every non-plank session.
function filterByLeaderboardMode(sessions) {
  const mode = state.leaderboardMode;
  if (sessionIndex && sessions === sessionIndex.sessions) return sessionIndex.byLeaderboardMode[mode];
  return filterByMode(sessions, mode);
}

function paintActiveBonanzaView() {
  const typed = filterByLeaderboardMode(state.lastSessions);
  if (state.bonanzaMode === "mine") paintMyBonanza(typed);
  else paintDashboard(typed);
}

$("bonanza-mode-trigger").addEventListener("click", () => {
  setBonanzaModeMenuOpen($("bonanza-mode-trigger").getAttribute("aria-expanded") !== "true");
});
$("bonanza-mode-menu").addEventListener("click", (e) => {
  const option = e.target.closest(".leaderboard-mode-option");
  if (!option) return;
  setBonanzaModeMenuOpen(false);
  const scope = option.dataset.scope;
  if (option.dataset.mode === state.bonanzaMode && (state.bonanzaMode === "mine" || scope === state.boardScope)) return;
  state.bonanzaMode = option.dataset.mode;
  if (state.bonanzaMode === "boys") state.boardScope = scope;
  state.dashboardBucketOffset = null;
  syncBonanzaModeControl();
  applyBoardScope();
  updateLeaderboardModeMenuVisibility();
  paintActiveBonanzaView();
});

function syncLeaderboardModeControl() {
  const selected = LEADERBOARD_MODE_OPTIONS.find((option) => option.id === state.leaderboardMode) || LEADERBOARD_MODE_OPTIONS[0];
  $("leaderboard-mode-label").textContent = selected.label;
  document.querySelectorAll("#leaderboard-mode-menu .leaderboard-mode-option").forEach((option) => {
    const isSelected = option.dataset.leaderboardMode === selected.id;
    option.classList.toggle("selected", isSelected);
    option.setAttribute("aria-selected", String(isSelected));
  });
  updateLeaderboardModeMenuVisibility();
}

// Trims the mode dropdown down to whichever modes actually have a session
// within the selected time horizon, scoped to the same user pool the
// leaderboard/dashboard itself draws from — fewer irrelevant options for
// the user to wade through. The currently selected mode always stays
// visible even if it no longer qualifies, so the trigger label never
// points at an option missing from its own menu.
function updateLeaderboardModeMenuVisibility() {
  const periodStartTime = periodStart(state.dashboardPeriod).getTime();
  const pool = state.bonanzaMode === "mine"
    ? (state.lastSessions || []).filter((s) => s.user === state.currentUser)
    : (state.lastSessions || []);
  document.querySelectorAll("#leaderboard-mode-menu .leaderboard-mode-option").forEach((option) => {
    const mode = option.dataset.leaderboardMode;
    const hasSessions = filterByMode(pool, mode).some((s) => sessionTimestamp(s) >= periodStartTime);
    option.classList.toggle("hidden", !hasSessions && mode !== state.leaderboardMode);
  });
}

function setLeaderboardModeMenuOpen(open, focusSelected = false) {
  $("leaderboard-mode-trigger").setAttribute("aria-expanded", String(open));
  $("leaderboard-mode-menu").classList.toggle("hidden", !open);
  if (open && focusSelected) {
    $("leaderboard-mode-menu").querySelector(`[data-leaderboard-mode="${state.leaderboardMode}"]`)?.focus();
  }
}

function selectLeaderboardMode(mode) {
  if (!LEADERBOARD_MODE_IDS.has(mode)) return;
  state.leaderboardMode = mode;
  state.activityType = leaderboardActivity(mode);
  state.dashboardBucketOffset = null;
  localStorage.setItem(LS.leaderboardMode, mode);
  syncLeaderboardModeControl();
  setLeaderboardModeMenuOpen(false);
  paintActiveBonanzaView();
}

// Arrow/swipe cycling on the "Last 7 days" chart cards — a coarser sibling
// of the mode dropdown that only steps through whole exercises, not pushup
// sub-modes. Landing back on pushups always resets to "All" rather than
// restoring whichever sub-mode was last picked; Holland isn't in the cycle
// (dropdown-only) but still needs a sane index to step from if it's active.
const CHART_ACTIVITY_CYCLE = ["pushups", "planks", "deadhang", "grip", "squats", "pullups", "dips", "situps", "holland", "chainofpain", "kettlebell", "stretches"];
// Only cycle through activities that actually have a session within the
// selected time horizon (state.dashboardPeriod), scoped to the same user
// pool the chart card itself is drawing from — no point swiping to an
// exercise that would just render empty.
function activitiesWithSessionsInPeriod() {
  const periodStartTime = periodStart(state.dashboardPeriod).getTime();
  const pool = state.bonanzaMode === "mine"
    ? state.lastSessions.filter((s) => s.user === state.currentUser)
    : state.lastSessions;
  return CHART_ACTIVITY_CYCLE.filter((activity) => {
    const mode = activity === "pushups" ? "all" : activity;
    return filterByMode(pool, mode).some((s) => sessionTimestamp(s) >= periodStartTime);
  });
}
// Exercises the ‹ › arrows step through: those with a session in the
// selected period, plus whichever one is showing (so it always has an index
// to step from, even after the period changes under it).
function chartActivityCycle() {
  const available = new Set(activitiesWithSessionsInPeriod());
  return CHART_ACTIVITY_CYCLE.filter((a) => a === state.activityType || available.has(a));
}
function cycleLeaderboardActivity(direction) {
  const cycle = chartActivityCycle();
  if (cycle.length < 2) return;
  const fromIndex = Math.max(0, cycle.indexOf(state.activityType));
  const next = cycle[(fromIndex + direction + cycle.length) % cycle.length];
  selectLeaderboardMode(next === "pushups" ? "all" : next);
}
// Nothing else to flip to → hide the arrows (visibility keeps the title centered).
function updateChartActivityArrows() {
  const hide = chartActivityCycle().length < 2;
  document.querySelectorAll(".chart-activity-arrow[data-activity-nav]").forEach((btn) => {
    btn.style.visibility = hide ? "hidden" : "";
  });
}
document.querySelectorAll(".chart-activity-arrow[data-activity-nav]").forEach((btn) => {
  btn.addEventListener("click", () => cycleLeaderboardActivity(Number(btn.dataset.activityNav)));
});
// Swipe cycles whichever face is currently showing: exercise type on the
// front, day-by-day navigation on the flipped-to back (capped at today,
// same as the back's own arrows — see navigateChartDay).
let chartActivityTouchStartX = null;
document.querySelectorAll(".mybonanza-chart-card").forEach((card) => {
  card.addEventListener("touchstart", (event) => {
    chartActivityTouchStartX = event.touches[0].clientX;
  }, { passive: true });
  card.addEventListener("touchend", (event) => {
    if (chartActivityTouchStartX == null) return;
    const deltaX = event.changedTouches[0].clientX - chartActivityTouchStartX;
    chartActivityTouchStartX = null;
    if (Math.abs(deltaX) < 40) return;
    const direction = deltaX < 0 ? 1 : -1;
    if (card.querySelector(".chart-flip").classList.contains("flipped")) {
      navigateChartDay(card.dataset.chartScope, direction);
    } else {
      cycleLeaderboardActivity(direction);
    }
  });
});

$("leaderboard-mode-trigger").addEventListener("click", () => {
  const open = $("leaderboard-mode-trigger").getAttribute("aria-expanded") !== "true";
  setLeaderboardModeMenuOpen(open, open);
});

$("new-user-cancel").addEventListener("click", () => {
  userCreationOpen = false;
  userSelectionExpanded = userCreationReturnExpanded;
  renderUserList();
});

$("leaderboard-mode-trigger").addEventListener("keydown", (event) => {
  if (["ArrowDown", "Enter", " "].includes(event.key)) {
    event.preventDefault();
    setLeaderboardModeMenuOpen(true, true);
  }
});

$("leaderboard-mode-menu").addEventListener("click", (event) => {
  const option = event.target.closest(".leaderboard-mode-option");
  if (option) selectLeaderboardMode(option.dataset.leaderboardMode);
});

$("leaderboard-mode-menu").addEventListener("keydown", (event) => {
  const options = Array.from(document.querySelectorAll(".leaderboard-mode-option"));
  const current = options.indexOf(document.activeElement);
  if (event.key === "Escape") {
    event.preventDefault();
    setLeaderboardModeMenuOpen(false);
    $("leaderboard-mode-trigger").focus();
  } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
    event.preventDefault();
    let next = current;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = options.length - 1;
    else if (event.key === "ArrowDown") next = (current + 1 + options.length) % options.length;
    else next = (current - 1 + options.length) % options.length;
    options[next].focus();
  } else if (["Enter", " "].includes(event.key) && current >= 0) {
    event.preventDefault();
    selectLeaderboardMode(options[current].dataset.leaderboardMode);
    $("leaderboard-mode-trigger").focus();
  }
});

document.addEventListener("click", (event) => {
  if (!event.target.closest("#leaderboard-mode-picker")) setLeaderboardModeMenuOpen(false);
  if (!event.target.closest("#bonanza-mode-picker")) setBonanzaModeMenuOpen(false);
  if (!event.target.closest("#mysessions-mode-picker")) setMySessionsModeMenuOpen(false);
});

// Walks backward day by day, counting a streak that forgives one missed
// day per rolling 7-day window (a "rest day"). Rest days only kick in once
// a real streak is already underway, and must be ≥7 days apart from each
// other. Returns the streak count plus the list of forgiven rest-day Dates
// (most-recent first) so callers (e.g. the streak badge) can show an
// indicator when a rest day is currently propping up the streak.
function computeStreakCore(sessionsForUser) {
  return calculateStreak(sessionsForUser, new Date(), sessionTimestamp);
}

function computeStreak(sessionsForUser) {
  return computeStreakCore(sessionsForUser).streak;
}

// Radial progress ring for the streak tile — progress toward a 30-day
// streak, the "richer viz" called for on the metric that means the most.
const STREAK_RING_GOAL_DAYS = 30;
const STREAK_RING_RADIUS = 18;
function streakRingSvg(streak) {
  const circumference = 2 * Math.PI * STREAK_RING_RADIUS;
  const fraction = Math.max(0, Math.min(1, streak / STREAK_RING_GOAL_DAYS));
  const offset = circumference * (1 - fraction);
  return `
    <svg width="44" height="44" viewBox="0 0 44 44">
      <circle cx="22" cy="22" r="${STREAK_RING_RADIUS}" fill="none" stroke="var(--bg-elevated-2)" stroke-width="5"/>
      <circle cx="22" cy="22" r="${STREAK_RING_RADIUS}" fill="none" stroke="var(--flame)" stroke-width="5"
        stroke-linecap="round" stroke-dasharray="${circumference.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"
        transform="rotate(-90 22 22)"/>
    </svg>
  `;
}

// Shared by "My Bonanza" (one user's sessions) and "Boys Bonanza" (every
// user's sessions, cumulative) — same 7-bar chart + trend-vs-prior-window
// line, just fed a different session set.
// The chart always shows 7 bars; each bar is one calendar unit of the
// selected period (one day, one week, one month, one quarter, one year),
// with the rightmost bar always the current, in-progress unit — so
// switching periods reframes the same chart at a different zoom level
// instead of the chart growing without bound.
const CHART_PERIOD_BUCKETS = {
  day: { headerLabel: "Last 7 days" },
  week: { headerLabel: "Last 7 weeks" },
  month: { headerLabel: "Last 7 months" },
  quarter: { headerLabel: "Last 7 quarters" },
  year: { headerLabel: "Last 7 years" },
};

// The 7-bar trend chart has no natural bucket for "all-time" — it reuses
// yearly buckets instead, while the ranking/stats below it (driven by
// periodStart directly, not this mapping) still reflect the true all-time
// total.
function chartBucketPeriod(period) {
  return period === "all" ? "year" : period;
}

// Start of the calendar unit for `period` that is `offset` units away from
// the current one (offset 0 = the unit containing `now`, -1 = the previous
// unit, etc). Built on the same period-start convention used everywhere
// else (e.g. Monday-start weeks), so bucket boundaries always agree with
// the rest of the app's "this week/month/quarter/year" math.
function periodBoundary(period, now, offset) {
  const d = new Date(periodStart(period, now));
  switch (period) {
    case "week": d.setDate(d.getDate() + offset * 7); break;
    case "month": d.setMonth(d.getMonth() + offset); break;
    case "quarter": d.setMonth(d.getMonth() + offset * 3); break;
    case "year": d.setFullYear(d.getFullYear() + offset); break;
    default: d.setDate(d.getDate() + offset); break;
  }
  return d;
}

const CHART_BUCKET_LABEL_FORMAT = {
  day: { weekday: "short" },
  week: { month: "numeric", day: "numeric" },
  month: { month: "short" },
  quarter: { month: "short" },
  year: { year: "numeric" },
};

// Chart-card title: the leaderboard mode's dropdown label, with pushup
// sub-modes shown as "Pushups · Pulse" and the "All" board as "Pushups".
function chartActivityTitle() {
  const mode = state.leaderboardMode;
  if (mode === "all") return "Pushups";
  const label = (LEADERBOARD_MODE_OPTIONS.find((o) => o.id === mode) || {}).label || "Pushups";
  return leaderboardActivity(mode) === "pushups" ? `Pushups · ${label}` : label;
}

function renderWeekChart(sessions, chartElId, trendElId, isPlank, isHolland = false, period = "day", headerElId = null, options = {}) {
  const { selectedOffset = null, onBucketSelect = null } = options;
  const metricOf = (session) => (isHolland ? Number(session.hollandCycles) || 0 : Number(session.count) || 0);
  const bucketCount = 7;
  const now = new Date();
  const highlightedOffset = selectedOffset !== null ? selectedOffset : 0;

  const buckets = [];
  for (let i = bucketCount - 1; i >= 0; i--) {
    const offset = -i;
    buckets.push({ start: periodBoundary(period, now, offset), end: periodBoundary(period, now, offset + 1), total: 0 });
  }
  const windowStart = buckets[0].start.getTime();
  const windowEnd = buckets[bucketCount - 1].end.getTime();
  // "vs prior period" always compares the highlighted bucket (the selected
  // one, or today/this-week/etc if none is selected) against the single
  // period immediately before it — e.g. today vs yesterday, this month vs
  // last month — rather than a whole rolling window, so the comparison
  // becomes available as soon as one full prior period of history exists.
  const priorBucketStart = periodBoundary(period, now, highlightedOffset - 1).getTime();
  const priorBucketEnd = periodBoundary(period, now, highlightedOffset).getTime();

  let priorBucketTotal = 0;
  let earliestTimestamp = Infinity;
  for (const session of sessions) {
    const timestamp = sessionTimestamp(session);
    earliestTimestamp = Math.min(earliestTimestamp, timestamp);
    if (timestamp >= priorBucketStart && timestamp < priorBucketEnd) {
      priorBucketTotal += metricOf(session);
    }
    if (timestamp >= windowStart && timestamp < windowEnd) {
      const bucket = buckets.find((b) => timestamp >= b.start.getTime() && timestamp < b.end.getTime());
      if (bucket) bucket.total += metricOf(session);
    }
  }
  // Only a fair "vs prior period" comparison if logging actually goes back
  // far enough to cover that entire immediately-preceding period —
  // otherwise it's just a sliver of leftover data (e.g. a few hours of
  // early testing right after launch), and dividing by it produces a huge,
  // meaningless percentage rather than a real trend.
  const hasFullPriorBucket = earliestTimestamp <= priorBucketStart;
  const maxTotal = Math.max(1, ...buckets.map((b) => b.total));

  $(chartElId).innerHTML = buckets.map((bucket, i) => {
    const isCurrent = i === bucketCount - 1;
    const offset = i - (bucketCount - 1);
    const isSelected = selectedOffset === offset;
    const label = isCurrent
      ? (period === "day" ? "Today" : "This")
      : bucket.start.toLocaleDateString(undefined, CHART_BUCKET_LABEL_FORMAT[period] || CHART_BUCKET_LABEL_FORMAT.day);
    const heightPct = bucket.total > 0 ? Math.max(6, Math.round((bucket.total / maxTotal) * 100)) : 3;
    const valueDisplay = bucket.total > 0 ? (isPlank ? formatDuration(bucket.total * 1000) : isHolland ? bucket.total.toFixed(1) : formatNumber(bucket.total)) : "";
    const classes = ["week-bar-col"];
    // Today only keeps its own highlight while it's also the highlighted
    // bucket (nothing selected, or today explicitly selected) — picking a
    // different bar moves the highlight there instead of leaving both lit.
    if (isCurrent && (selectedOffset === null || selectedOffset === 0)) classes.push("week-bar-col-today");
    if (onBucketSelect) classes.push("week-bar-col-clickable");
    if (isSelected) classes.push("week-bar-col-selected");
    return `
      <div class="${classes.join(" ")}" data-bucket-offset="${offset}">
        <div class="week-bar-track">
          <div class="week-bar-value">${valueDisplay}</div>
          <div class="week-bar" style="--h:${heightPct / 100}"></div>
        </div>
        <div class="week-bar-label">${label}</div>
      </div>
    `;
  }).join("");

  if (onBucketSelect) {
    $(chartElId).querySelectorAll(".week-bar-col").forEach((col) => {
      col.addEventListener("click", () => onBucketSelect(Number(col.dataset.bucketOffset)));
    });
  }

  // Trend vs the single period immediately before the highlighted bucket — "are we improving".
  const highlightedTotal = buckets[bucketCount - 1 + highlightedOffset].total;
  const trendEl = $(trendElId);
  if (priorBucketTotal > 0 && hasFullPriorBucket) {
    const pct = Math.round(((highlightedTotal - priorBucketTotal) / priorBucketTotal) * 100);
    trendEl.textContent = `${pct >= 0 ? "▲" : "▼"}${Math.abs(pct).toLocaleString()}%`;
    trendEl.title = "vs prior period";
    trendEl.classList.toggle("week-trend-up", pct >= 0);
    trendEl.classList.toggle("week-trend-down", pct < 0);
    trendEl.classList.remove("hidden");
  } else {
    trendEl.classList.add("hidden");
  }

  // Header names the exercise being charted (the ‹ › arrows cycle it); the
  // highlighted bar itself shows which period is selected.
  if (headerElId) $(headerElId).textContent = chartActivityTitle();
  updateChartActivityArrows();

  return buckets;
}

// ------------------- chart card flip: hourly day view -------------------
// The "Last 7 days" card can flip over (see wireChartFlip) to a single-day,
// hour-by-hour breakdown — a different lens on the same sessions, not a
// separate data source. Boys Bonanza stacks each hour by member color;
// My Bonanza (no ranked list to fall back on) shows a solid accent fill of
// just the current user's reps.
const DAY_HOUR_START = 5;
const DAY_HOUR_END = 23; // inclusive — 5am through 11pm
const DAY_HOUR_TICKS = new Set([5, 8, 11, 14, 17, 20, 23]);

function formatHourLabel(hour) {
  const h = ((hour % 24) + 24) % 24;
  const suffix = h < 12 ? "am" : "pm";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return { h12, suffix, full: `${h12}${suffix}` };
}

function formatHourRangeLabel(hour) {
  const a = formatHourLabel(hour);
  const b = formatHourLabel(hour + 1);
  return a.suffix === b.suffix ? `${a.h12}-${b.h12}${b.suffix}` : `${a.full}-${b.full}`;
}

function formatDayHeaderLabel(dayOffset) {
  const start = periodBoundary("day", new Date(), dayOffset);
  const dateText = start.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  if (dayOffset === 0) return `Today · ${dateText}`;
  if (dayOffset === -1) return `Yesterday · ${dateText}`;
  return dateText;
}

// Hours with zero reps render as a flat 2px dim baseline (.week-bar-empty)
// instead of an empty gap, so the shape of the day (quiet morning, lunch
// spike, evening peak) stays legible even where nothing happened.
function renderDayHourChart(sessions, chartElId, dayOffset, isPlank, isHolland, stacked) {
  const metricOf = (s) => (isHolland ? Number(s.hollandCycles) || 0 : Number(s.count) || 0);
  const start = periodBoundary("day", new Date(), dayOffset).getTime();
  const end = periodBoundary("day", new Date(), dayOffset + 1).getTime();
  const buckets = [];
  for (let h = DAY_HOUR_START; h <= DAY_HOUR_END; h += 1) buckets.push({ hour: h, total: 0, byUser: new Map() });

  const dayTotalsByUser = new Map();
  for (const session of sessions) {
    const ts = sessionTimestamp(session);
    if (ts < start || ts >= end) continue;
    const value = metricOf(session);
    if (stacked) dayTotalsByUser.set(session.user, (dayTotalsByUser.get(session.user) || 0) + value);
    const hour = new Date(ts).getHours();
    if (hour < DAY_HOUR_START || hour > DAY_HOUR_END) continue;
    const bucket = buckets[hour - DAY_HOUR_START];
    bucket.total += value;
    if (stacked) bucket.byUser.set(session.user, (bucket.byUser.get(session.user) || 0) + value);
  }

  // Only users who actually logged something on this specific day, not
  // everyone who has ever logged for this leaderboard mode — the legend and
  // stack order are scoped to the day being viewed, same as the day total.
  const userOrder = stacked
    ? Array.from(dayTotalsByUser.entries()).filter(([, total]) => total > 0).sort((a, b) => b[1] - a[1]).map(([user]) => user)
    : null;

  const maxTotal = Math.max(1, ...buckets.map((b) => b.total));
  const peak = buckets.reduce((best, b) => (b.total > (best ? best.total : 0) ? b : best), null);

  $(chartElId).innerHTML = buckets.map((bucket) => {
    const label = DAY_HOUR_TICKS.has(bucket.hour) ? `${formatHourLabel(bucket.hour).h12}${formatHourLabel(bucket.hour).suffix[0]}` : "";
    const empty = bucket.total <= 0;
    const heightPct = empty ? 0 : Math.max(4, Math.round((bucket.total / maxTotal) * 100));
    let barHTML;
    if (empty) {
      barHTML = `<div class="week-bar week-bar-empty"></div>`;
    } else if (stacked) {
      const segs = userOrder
        .filter((user) => bucket.byUser.has(user))
        .map((user) => {
          const segPct = Math.round((bucket.byUser.get(user) / bucket.total) * 100);
          return `<span class="day-bar-seg" style="height:${segPct}%;background:${avatarForUser(user).bg}"></span>`;
        }).join("");
      barHTML = `<div class="day-bar-stack" style="height:${heightPct}%">${segs}</div>`;
    } else {
      barHTML = `<div class="week-bar week-bar-solid" style="height:${heightPct}%"></div>`;
    }
    return `<div class="week-bar-col"><div class="week-bar-track">${barHTML}</div><div class="week-bar-label">${label}</div></div>`;
  }).join("");

  return { peakHour: peak && peak.total > 0 ? peak.hour : null, userOrder };
}

// Renders one card's back face and returns nothing — called every paint
// alongside the front face so the back stays live even while unseen, same
// as how the front chart already renders regardless of which bonanza-mode
// tab is showing.
function renderChartBackFace(scope, sessions, isPlank, isHolland) {
  const prefix = scope === "boys" ? "boys-week-day" : "week-day";
  const dayOffset = scope === "boys" ? state.boysChartDayOffset : state.myChartDayOffset;
  const stacked = scope === "boys";

  const { peakHour, userOrder } = renderDayHourChart(sessions, `${prefix}-chart`, dayOffset, isPlank, isHolland, stacked);

  $(`${prefix}-header`).textContent = formatDayHeaderLabel(dayOffset);
  const peakEl = $(`${prefix}-peak`);
  peakEl.classList.toggle("hidden", peakHour === null);
  if (peakHour !== null) peakEl.textContent = `Peak ${formatHourRangeLabel(peakHour)}`;

  const legendEl = document.getElementById(`${prefix}-legend`);
  if (legendEl) {
    legendEl.innerHTML = (userOrder || []).map((user) => `
      <span class="chart-day-legend-item"><span class="chart-day-legend-dot" style="background:${avatarForUser(user).bg}"></span>${escapeHtml(user)}</span>
    `).join("");
  }

  const scopeEl = document.querySelector(`.mybonanza-chart-card[data-chart-scope="${scope}"]`);
  const nextArrow = scopeEl?.querySelector('.chart-face-back .chart-activity-arrow[data-day-nav="1"]');
  if (nextArrow) nextArrow.disabled = dayOffset >= 0;
}

// Pins the flip-scene's height to the FRONT face only, always — never the
// back's, even while flipped — so flipping to a longer member legend (Boys
// Bonanza can have far more rows than the front ever does) never grows the
// card. The back face's own overflow:hidden (see .chart-face-back) crops
// anything that doesn't fit rather than pushing the card taller. Both faces
// are position:absolute (needed so they can overlap mid-flip), so the
// scene's own height has to be pinned by JS regardless.
function syncChartFlipHeight(scope) {
  const flipEl = $(`${scope}-chart-flip`);
  if (!flipEl) return;
  const face = flipEl.querySelector(".chart-face-front");
  if (!face) return;
  const height = face.scrollHeight;
  // Hidden screen (display:none) measures 0 — skip, or the next open would
  // animate the card up from 0 and shove the leaderboard below it down.
  if (!height) return;
  const scene = flipEl.closest(".chart-flip-scene");
  // First real measurement snaps into place; only later changes animate.
  const snap = !parseFloat(scene.style.height);
  if (snap) scene.style.transition = "none";
  scene.style.height = `${height}px`;
  if (snap) {
    void scene.offsetHeight;
    scene.style.transition = "";
  }
}

// Shared by the back face's own arrows and whole-card swipe (see the
// touchend handler above) — capped at today, same as the front's own
// 7-bucket window has no future side either.
function navigateChartDay(scope, direction) {
  const key = scope === "boys" ? "boysChartDayOffset" : "myChartDayOffset";
  const next = state[key] + direction;
  if (next > 0) return;
  state[key] = next;
  // Keep the front-face day bucket selection (paintDashboard re-derives
  // boysChartDayOffset from it) in step with the back-face arrows, so
  // navigating hours here doesn't get immediately overwritten back to today.
  if (scope === "boys" && state.dashboardPeriod === "day") state.dashboardBucketOffset = next === 0 ? null : next;
  paintActiveBonanzaView();
  syncChartFlipHeight(scope);
}

function wireChartFlip() {
  document.querySelectorAll(".mybonanza-chart-card").forEach((card) => {
    const scope = card.dataset.chartScope;
    card.querySelectorAll(".chart-flip-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const flipEl = $(`${scope}-chart-flip`);
        const key = scope === "boys" ? "boysChartFlipped" : "myChartFlipped";
        state[key] = !state[key];
        flipEl.classList.toggle("flipped", state[key]);
        syncChartFlipHeight(scope);
      });
    });
    card.querySelectorAll('.chart-face-back .chart-activity-arrow[data-day-nav]').forEach((btn) => {
      btn.addEventListener("click", () => navigateChartDay(scope, Number(btn.dataset.dayNav)));
    });
    // Re-pin the scene height whenever either face's own content size
    // changes — a viewport resize/orientation change reflows both faces'
    // intrinsic height without touching the pinned inline height on the
    // scene itself, which would otherwise go stale (clipped or leaving a gap).
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(() => syncChartFlipHeight(scope));
      card.querySelectorAll(".chart-face").forEach((face) => observer.observe(face));
    }
  });
}
wireChartFlip();

// ------------------- head-to-head comparison -------------------

// Any displayed name (leaderboard, recent flexes, session history) becomes a
// tap-to-compare target against the current user — except the current
// user's own name, which has nothing to compare against.
function makeNameCompareClickable(nameEl, user, stopPropagation = false) {
  if (!nameEl || user === state.currentUser) return;
  nameEl.classList.add("compare-clickable");
  nameEl.addEventListener("click", (e) => {
    if (stopPropagation) e.stopPropagation();
    openUserCompare(user);
  });
}

function openUserCompare(otherUser) {
  state.compareUser = otherUser;
  state.compareUserA = null;
  state.compareMode = state.leaderboardMode;
  state.comparePeriod = state.dashboardPeriod;
  renderUserCompare();
  showScreen("screen-user-compare");
}

// Entry point for a shared #compare=A|B link. If the device's own user is
// one of the two named people, this behaves exactly like the normal
// tap-to-compare flow (self always renders as the "A" side). Otherwise —
// a third person's device, or nobody's picked a name yet — both sides show
// the named users explicitly instead of assuming "me vs. X".
function openUserCompareFromLink(nameA, nameB) {
  if (!nameA || !nameB || nameA === nameB) return;
  let a = nameA, b = nameB;
  if (state.currentUser && b === state.currentUser && a !== state.currentUser) [a, b] = [b, a];
  state.compareUser = b;
  state.compareUserA = a === state.currentUser ? null : a;
  state.compareMode = state.leaderboardMode || "all";
  state.comparePeriod = state.dashboardPeriod;
  renderUserCompare();
  showScreen("screen-user-compare");
}

function getPersistedPokerDeck() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS.pokerDeck) || "[]");
    return Array.isArray(raw) ? raw.filter((c) => c && Number.isInteger(c.col) && Number.isInteger(c.row)) : [];
  } catch (e) {
    return [];
  }
  if (state.pokerHand.length) renderPokerHand();
}

// Seven cards per hand, scored as the best five (see bestPokerHand) — big
// hands (Flush, Full House) are ~15x likelier than a straight 5-card deal.
const POKER_DEAL_SIZE = 7;
function dealPokerHand() {
  let deck = getPersistedPokerDeck();
  if (deck.length < POKER_DEAL_SIZE) deck = buildFreshDeck();
  const dealt = deck.slice(0, POKER_DEAL_SIZE).map((card) => cardAt(card.col, card.row));
  localStorage.setItem(LS.pokerDeck, JSON.stringify(deck.slice(POKER_DEAL_SIZE)));
  return dealt;
}

function renderCompareModeControl() {
  const selected = LEADERBOARD_MODE_OPTIONS.find((option) => option.id === state.compareMode) || LEADERBOARD_MODE_OPTIONS[0];
  $("compare-mode-label").textContent = selected.label;
  $("compare-mode-menu").innerHTML = LEADERBOARD_MODE_OPTIONS.map((option) => `
    <button type="button" class="leaderboard-mode-option${option.id === state.compareMode ? " selected" : ""}" role="option" aria-selected="${option.id === state.compareMode}" data-compare-mode="${option.id}"><span>${option.label}</span><span class="leaderboard-mode-check" aria-hidden="true">✓</span></button>
  `).join("");
}

function setCompareModeMenuOpen(open) {
  $("compare-mode-trigger").setAttribute("aria-expanded", String(open));
  $("compare-mode-menu").classList.toggle("hidden", !open);
}

function compareModeLabel() {
  return (LEADERBOARD_MODE_OPTIONS.find((option) => option.id === state.compareMode) || LEADERBOARD_MODE_OPTIONS[0]).label;
}

// Head-to-head has its own period (seeded from Board's on open) so flipping
// it here never changes the Board.
function buildCompareModel(selfUser, otherUser) {
  const cached = getCachedData();
  // All sessions, not the Board's group-scoped pool: the two people being
  // compared are what matters, and a shared #compare link opens before the
  // Board has ever rendered.
  return comparisonModel(getAllSessionsForDisplay(), {
    userA: selfUser,
    userB: otherUser,
    mode: state.compareMode,
    modeLabel: compareModeLabel(),
    periodStartMs: periodStart(state.comparePeriod).getTime(),
    now: new Date(),
    games: { horseGames: cached.horseGames || [], towGames: cached.towGames || [] },
  });
}

function compareRowHTML(row) {
  const metric = { format: row.format };
  return `
      <div class="compare-row${row.comparable ? "" : " compare-row-unavailable"}">
        <div class="compare-metric-line">
          <div class="compare-row-value${row.aWinner ? " compare-winner" : ""}">${formatModeMetric(metric, row.aValue)}</div>
          <div class="compare-bars">
            <div class="compare-bar-track compare-bar-track-a"><span class="compare-bar-fill${row.aWinner || row.tied ? " is-strong" : ""}" style="width:${row.aPercent}%"></span></div>
            <div class="compare-bar-center"></div>
            <div class="compare-bar-track compare-bar-track-b"><span class="compare-bar-fill${row.bWinner || row.tied ? " is-strong" : ""}" style="width:${row.bPercent}%"></span></div>
          </div>
          <div class="compare-row-value compare-value-b${row.bWinner ? " compare-winner" : ""}">${formatModeMetric(metric, row.bValue)}</div>
        </div>
        <div class="compare-row-label">${challengeStatIconHTML(row.icon)}<span>${escapeHtml(row.label)}</span></div>
      </div>`;
}

function renderUserCompare() {
  const otherUser = state.compareUser;
  const selfUser = state.compareUserA || state.currentUser;
  if (!otherUser || !selfUser) return;
  renderCompareModeControl();
  document.querySelectorAll("[data-compare-period]").forEach((tab) => tab.classList.toggle("active", tab.dataset.comparePeriod === state.comparePeriod));
  const model = buildCompareModel(selfUser, otherUser);

  const avatarA = avatarForUser(selfUser);
  const avatarB = avatarForUser(otherUser);
  $("compare-avatar-a").textContent = avatarA.emoji;
  $("compare-avatar-a").style.background = avatarA.bg;
  $("compare-avatar-b").textContent = avatarB.emoji;
  $("compare-avatar-b").style.background = avatarB.bg;
  $("compare-name-a").textContent = selfUser;
  $("compare-name-b").textContent = otherUser;

  $("compare-table").classList.toggle("hidden", model.empty);
  $("compare-empty").classList.toggle("hidden", !model.empty);
  $("compare-tally").classList.toggle("hidden", model.empty);
  $("compare-table").innerHTML = model.groups.map((group) => `
    <section class="compare-group">
      <div class="tier1-eyebrow">${escapeHtml(group.label)}</div>
      ${group.rows.map(compareRowHTML).join("")}
    </section>`).join("");

  const tallyEl = $("compare-tally");
  if (model.aWins === model.bWins) {
    tallyEl.textContent = `Tied with ${model.aWins} category win${model.aWins === 1 ? "" : "s"} each`;
  } else {
    const leader = model.aWins > model.bWins ? selfUser : otherUser;
    const leaderWins = Math.max(model.aWins, model.bWins);
    const available = model.denominator < model.rows.length ? " available" : "";
    tallyEl.textContent = `${leader} leads ${leaderWins} of ${model.denominator}${available} categories`;
  }
}

$("btn-compare-back").addEventListener("click", () => showScreen("screen-dashboard"));
$("compare-period-select").addEventListener("click", (event) => {
  const tab = event.target.closest("[data-compare-period]");
  if (!tab) return;
  state.comparePeriod = tab.dataset.comparePeriod;
  renderUserCompare();
});
$("compare-mode-trigger").addEventListener("click", () => {
  setCompareModeMenuOpen($("compare-mode-trigger").getAttribute("aria-expanded") !== "true");
});
$("compare-mode-menu").addEventListener("click", (event) => {
  const option = event.target.closest("[data-compare-mode]");
  if (!option) return;
  state.compareMode = option.dataset.compareMode;
  setCompareModeMenuOpen(false);
  renderUserCompare();
});
document.addEventListener("click", (event) => {
  if (!event.target.closest("#compare-mode-picker")) setCompareModeMenuOpen(false);
});

// Same over-the-top voice as the leaderboard/roadtrip share pools (see
// SHARE_MESSAGES_MY_BONANZA) — leader/trailer/tied variants so the line
// actually reacts to who's winning instead of reading generic either way.
const COMPARE_SHARE_LEADING = [
  (ctx) => `${ctx.leader} leads ${ctx.trailer} ${ctx.leaderWins}-${ctx.trailerWins} in ${ctx.activityWord} categories 👑 It's not close.`,
  (ctx) => `${ctx.leader} vs ${ctx.trailer}: ${ctx.leaderWins} categories to ${ctx.trailerWins} 🩸 ${ctx.trailer} should see someone about that.`,
  (ctx) => `Head-to-head: ${ctx.leader} ${ctx.leaderWins}, ${ctx.trailer} ${ctx.trailerWins} 🏛️ History will remember this correctly.`,
  (ctx) => `${ctx.leader} is up ${ctx.leaderWins}-${ctx.trailerWins} on ${ctx.trailer} 😤 ${ctx.trailer}, this is your villain arc, use it.`,
  (ctx) => `${ctx.leaderWins} categories to ${ctx.trailerWins} — ${ctx.leader} over ${ctx.trailer} 🎯 The numbers have spoken and they are savage.`,
  (ctx) => `${ctx.leader} ${ctx.leaderWins}, ${ctx.trailer} ${ctx.trailerWins} 🫡 Somebody check on ${ctx.trailer}'s will to live.`,
];
const COMPARE_SHARE_TIED = [
  (ctx) => `${ctx.leader} and ${ctx.trailer} are dead even, ${ctx.leaderWins} categories apiece ⚖️ Somebody's about to snap.`,
  (ctx) => `${ctx.leaderWins}-${ctx.leaderWins}. ${ctx.leader} vs ${ctx.trailer} 🪢 A rivalry for the ages, tragically unresolved.`,
  (ctx) => `${ctx.leader} and ${ctx.trailer}, tied at ${ctx.leaderWins} each 🤝 Somebody needs to do a set right now and end this.`,
];

// Renders the current head-to-head comparison to a story-format (1080x1920)
// PNG for sharing, hand-drawn the same way exportRecapImage is (no build
// step in this app, so no html2canvas — the card is redrawn from the model
// rather than captured from the live DOM).
function exportCompareImage(model, selfUser, otherUser, modeLabel, tallyText) {
  const W = 1080, H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");

  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, "#241a0f");
  gradient.addColorStop(0.6, "#170f08");
  gradient.addColorStop(1, "#0b0704");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#e9b949";
  ctx.globalAlpha = 0.85;
  ctx.font = "600 34px system-ui, sans-serif";
  ctx.fillText("HEAD-TO-HEAD", W / 2, 150);
  ctx.font = "500 30px system-ui, sans-serif";
  ctx.globalAlpha = 0.6;
  ctx.fillText(modeLabel.toUpperCase(), W / 2, 195);
  ctx.globalAlpha = 1;

  const avatarA = avatarForUser(selfUser);
  const avatarB = avatarForUser(otherUser);
  const r = 110;
  const drawAvatar = (x, avatar) => {
    ctx.beginPath();
    ctx.arc(x, 380, r, 0, Math.PI * 2);
    ctx.fillStyle = avatar.bg;
    ctx.fill();
    ctx.textBaseline = "middle";
    ctx.font = "118px system-ui, sans-serif";
    ctx.fillStyle = "#000000";
    ctx.fillText(avatar.emoji, x, 388);
    ctx.textBaseline = "alphabetic";
  };
  drawAvatar(300, avatarA);
  drawAvatar(780, avatarB);

  ctx.fillStyle = "#8a7c68";
  ctx.font = "800 44px system-ui, sans-serif";
  ctx.fillText("VS", W / 2, 395);

  ctx.fillStyle = "#f4ead8";
  ctx.font = "700 46px system-ui, sans-serif";
  ctx.fillText(truncateForCanvas(ctx, selfUser, 320), 300, 545);
  ctx.fillText(truncateForCanvas(ctx, otherUser, 320), 780, 545);

  ctx.fillStyle = "#e9b949";
  ctx.font = "700 42px system-ui, sans-serif";
  wrapCenteredText(ctx, tallyText, W / 2, 660, W - 160, 52);

  const rowsY = 760;
  // Each row needs ~110px, so the image keeps the first 8 rows both people
  // have numbers for (the screen itself shows every group).
  const rows = model.rows.filter((row) => row.comparable).slice(0, 8);
  const rowH = Math.min(150, (H - 260 - rowsY) / Math.max(1, rows.length));
  rows.forEach((row, i) => {
    const y = rowsY + i * rowH;
    ctx.textAlign = "left";
    ctx.fillStyle = "#8a7c68";
    ctx.font = "600 30px system-ui, sans-serif";
    ctx.fillText(row.label.toUpperCase(), 60, y + 26);

    ctx.textAlign = "right";
    ctx.font = "700 40px system-ui, sans-serif";
    ctx.fillStyle = row.aWinner ? "#e2933f" : "#f4ead8";
    ctx.fillText(formatModeMetric({ format: row.format }, row.aValue), W / 2 - 40, y + 78);
    ctx.textAlign = "left";
    ctx.fillStyle = row.bWinner ? "#e2933f" : "#f4ead8";
    ctx.fillText(formatModeMetric({ format: row.format }, row.bValue), W / 2 + 40, y + 78);

    const barY = y + 96, barH = 14, barHalf = W / 2 - 60;
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    roundRect(ctx, 60, barY, barHalf, barH, 7);
    ctx.fill();
    roundRect(ctx, W - 60 - barHalf, barY, barHalf, barH, 7);
    ctx.fill();
    if (row.comparable) {
      ctx.fillStyle = row.aWinner || row.tied ? "#e9b949" : "#e2933f66";
      const aw = Math.max(6, (row.aPercent / 100) * barHalf);
      roundRect(ctx, 60 + barHalf - aw, barY, aw, barH, 7);
      ctx.fill();
      ctx.fillStyle = row.bWinner || row.tied ? "#e9b949" : "#e2933f66";
      const bw = Math.max(6, (row.bPercent / 100) * barHalf);
      roundRect(ctx, W - 60 - barHalf, barY, bw, barH, 7);
      ctx.fill();
    }
  });

  ctx.textAlign = "center";
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = "#f4ead8";
  ctx.font = "500 30px system-ui, sans-serif";
  ctx.fillText("Boys Pushup Bonanza", W / 2, H - 70);
  ctx.globalAlpha = 1;

  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

function truncateForCanvas(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let truncated = text;
  while (truncated.length > 1 && ctx.measureText(`${truncated}…`).width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return `${truncated}…`;
}

function wrapCenteredText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  const startY = y - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((l, i) => ctx.fillText(l, x, startY + i * lineHeight));
}

async function shareUserCompare() {
  const otherUser = state.compareUser;
  const selfUser = state.compareUserA || state.currentUser;
  if (!otherUser || !selfUser) return;
  const model = buildCompareModel(selfUser, otherUser);
  const activityWord = activityLabel(state.activityType, true);
  let message;
  if (model.aWins === model.bWins) {
    message = pickFrom(COMPARE_SHARE_TIED)({ leader: selfUser, trailer: otherUser, leaderWins: model.aWins, activityWord });
  } else {
    const leading = model.aWins > model.bWins;
    message = pickFrom(COMPARE_SHARE_LEADING)({
      leader: leading ? selfUser : otherUser,
      trailer: leading ? otherUser : selfUser,
      leaderWins: Math.max(model.aWins, model.bWins),
      trailerWins: Math.min(model.aWins, model.bWins),
      activityWord,
    });
  }
  const url = `${location.origin}${location.pathname}#compare=${encodeURIComponent(selfUser)}|${encodeURIComponent(otherUser)}`;
  const tallyText = model.aWins === model.bWins
    ? `Tied ${model.aWins}-${model.aWins}`
    : `${model.aWins > model.bWins ? selfUser : otherUser} leads ${Math.max(model.aWins, model.bWins)}-${Math.min(model.aWins, model.bWins)}`;
  const modeLabel = compareModeLabel();

  if (!model.empty) {
    try {
      const blob = await exportCompareImage(model, selfUser, otherUser, modeLabel, tallyText);
      const file = new File([blob], "head-to-head.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], ...sharePayload("Boys Pushup Bonanza", message, url) });
        return;
      }
    } catch (e) {
      // image export or file-share unsupported — fall through to text share below
    }
  }
  if (navigator.share) {
    try {
      await navigator.share(sharePayload("Boys Pushup Bonanza", message, url));
    } catch (e) {
      // user cancelled the share sheet — not an error
    }
    return;
  }
  try {
    await navigator.clipboard.writeText(`${message} ${url}`);
    toast("Copied to clipboard — paste it in the group chat!");
  } catch (e) {
    toast("Couldn't share automatically — copy the link manually.", 4000);
  }
}
$("btn-compare-share").addEventListener("click", shareUserCompare);

// ------------------- session detail -------------------

// Opened by tapping any session row (leaderboard, challenge recent flexes,
// My sessions) — remembers where it was opened from so the back button
// returns there instead of always landing on the dashboard.
function openSessionDetail(session, originScreenId) {
  state.sessionDetailSession = session;
  state.sessionDetailOrigin = originScreenId;
  // The header's back button mirrors this label (see syncHeaderBack).
  const backLabel = { "screen-dashboard": "Board", "screen-settings": "Settings", "screen-challenge-detail": "Challenge", "screen-summary": "Summary", "screen-workout": "Feed" }[originScreenId] || "Back";
  $("btn-session-detail-back").textContent = `← ${backLabel}`;
  showScreen("screen-session-detail");
}

function renderSessionDetail() {
  const session = state.sessionDetailSession;
  if (!session) return;
  const isPlank = session.type === "plank";
  const isDeadhang = session.type === "deadhang";
  const isGrip = session.type === "grip";
  const isPullup = session.type === "pullup";
  const isDip = session.type === "dip";
  const isSquat = session.type === "squat";
  const isSitup = session.type === "situp";
  const isHolland = session.type === "holland";
  const isChainOfPain = session.type === "chainofpain";
  const isKettlebell = session.type === "kettlebell";
  const isStretch = session.type === "stretch";
  const isPulse = session.mode === "pulse";

  $("session-detail-user").textContent = `${session.user}'s session`;
  $("session-detail-date").textContent = formatDateTime(session.timestamp);
  $("session-detail-count").textContent = (isPlank || isDeadhang || isPulse || isStretch) ? formatDuration(session.count * 1000)
    : isHolland ? hollandFormatCycles(Number(session.hollandCycles) || 0)
    : isChainOfPain ? chainOfPainFormatCycles(Number(session.chainOfPainCycles) || 0)
    : isKettlebell ? formatNumber(Number(session.kettlebellVolumeLbs) || 0)
    : formatNumber(session.count);
  $("session-detail-count-label").textContent = isPlank ? "PLANK HOLD" : isDeadhang ? "DEAD HANG" : isGrip ? "TOTAL SQUEEZES" : isPullup ? "TOTAL PULL-UPS" : isDip ? "TOTAL DIPS" : isSquat ? "TOTAL SQUATS" : isSitup ? "TOTAL CRUNCHES" : isHolland ? "HOLLAND CYCLES" : isChainOfPain ? "CHAIN OF PAIN CYCLES" : isKettlebell ? `LB MOVED · ${(kettlebellWorkoutById(session.kettlebellWorkoutId)?.name || "KETTLEBELL").toUpperCase()}` : isStretch ? `STRETCHED · ${(stretchRoutineById(session.stretchRoutineId)?.name || "STRETCHES").toUpperCase()}` : isPulse ? "TIME IN BAND" : "TOTAL PUSHUPS";

  const badgeHTML = (badge) => `<span class="session-badge${badge.tone === "modifier" ? " session-badge-modifier" : ""}${badge.tone === "weighted" ? " session-badge-weighted" : ""}">${badge.icon} ${escapeHtml(badge.label)}</span>`;
  const allBadges = sessionBadges(session);
  const modeBadge = allBadges.find((b) => b.id === "mode");
  const modifierBadge = allBadges.find((b) => b.id === "modifier");
  // The mode pill is a shortcut: tap it to land on Home set up for the same
  // workout (see startSimilarWorkout).
  $("session-detail-hero-mode").innerHTML = modeBadge
    ? `<button type="button" id="btn-session-detail-mode" class="session-badge session-badge-link" aria-label="Start a ${escapeHtml(modeBadge.label)} workout">${modeBadge.icon} ${escapeHtml(modeBadge.label)}</button>`
    : "";
  // Exercises that take a modifier show an empty pill when none was used, so
  // the hero reads the same either way; combo/kettlebell modes have none.
  const takesModifier = !isHolland && !isChainOfPain && !isKettlebell && !isStretch;
  $("session-detail-hero-modifier").innerHTML = modifierBadge ? badgeHTML(modifierBadge)
    : takesModifier ? `<span class="session-badge session-badge-empty">No modifier</span>` : "";
  $("session-detail-badges").innerHTML = allBadges.filter((b) => b.id !== "mode" && b.id !== "modifier").map(badgeHTML).join("");
  renderSessionProgression(session);

  const rings = sessionRings(session, getAllSessionsForDisplay());
  $("session-detail-rings").innerHTML = rings.map((ring) => {
    if (!ring.hasData) {
      return `
        <div class="session-ring-item no-data">
          <div class="session-ring"><div class="session-ring-inner">Not enough data</div></div>
          <div class="session-ring-label">${escapeHtml(ring.label)}</div>
        </div>
      `;
    }
    const pct = ring.pct != null ? ring.pct : Math.round(ring.fill * 100);
    const displayText = ring.diffPct != null ? `${ring.diffPct >= 0 ? "+" : ""}${ring.diffPct}%` : `${pct}%`;
    const color = ring.diffPct != null ? (ring.diffPct >= 0 ? "var(--success)" : "var(--danger)") : "var(--gold)";
    return `
      <div class="session-ring-item">
        <div class="session-ring" style="--ring-pct:${Math.round(ring.fill * 100)}%;--ring-color:${color}">
          <div class="session-ring-inner">${displayText}</div>
        </div>
        <div class="session-ring-label">${escapeHtml(ring.label)}</div>
        <div class="session-ring-sub">${formatNumber(ring.value)} vs ${formatNumber(ring.compareValue)}</div>
      </div>
    `;
  }).join("");

  $("session-detail-metrics").innerHTML = sessionKeyMetrics(session).map((metric) => `
    <div class="stats-table-row"><span class="stats-table-label">${challengeStatIconHTML(sessionMetricIcon(metric))}<span>${metric.label}</span></span><span class="stats-table-value">${formatSessionMetric(metric)}</span></div>
  `).join("");

  // Matches the old My Sessions delete button's scope — only your own
  // sessions, never someone else's viewed from the leaderboard/challenges.
  $("btn-session-detail-delete").classList.toggle("hidden", session.user !== state.currentUser);
}

function formatSessionMetric(metric) {
  if (metric.format === "boolean") return metric.value ? "Yes" : "No";
  if (metric.format === "text") return escapeHtml(String(metric.value));
  return formatModeMetric(metric);
}

async function shareSessionDetail() {
  const session = state.sessionDetailSession;
  if (!session) return;
  const isPlank = session.type === "plank";
  const isDeadhang = session.type === "deadhang";
  const isGrip = session.type === "grip";
  const isPullup = session.type === "pullup";
  const isDip = session.type === "dip";
  const isSquat = session.type === "squat";
  const isSitup = session.type === "situp";
  const isHolland = session.type === "holland";
  const isChainOfPain = session.type === "chainofpain";
  const isKettlebell = session.type === "kettlebell";
  const isPulse = session.mode === "pulse";
  const hollandDifficultyLabel = (d) => (d ? d.charAt(0).toUpperCase() + d.slice(1) : "Normal");
  const countText = isPlank ? `${formatDuration(session.count * 1000)} plank` : isDeadhang ? `${formatDuration(session.count * 1000)} dead hang` : isGrip ? `${formatNumber(session.count)} gripper squeezes` : isPullup ? `${formatNumber(session.count)} pull-ups` : isDip ? `${formatNumber(session.count)} dips` : isSquat ? `${formatNumber(session.count)} squats` : isSitup ? `${formatNumber(session.count)} crunches` : isHolland ? `${(Number(session.hollandCycles) || 0).toFixed(1)} Holland cycles (${hollandDifficultyLabel(session.hollandDifficulty)})` : isChainOfPain ? `${(Number(session.chainOfPainCycles) || 0).toFixed(1)} Chain of Pain cycles${[30, 60, 150, 300].includes(session.chainOfPainDurationSeconds) ? ` (${session.chainOfPainDurationSeconds} seconds per exercise)` : ""}` : isKettlebell ? `${formatNumber(Number(session.kettlebellVolumeLbs) || 0)} lb moved in ${kettlebellWorkoutById(session.kettlebellWorkoutId)?.name || "a kettlebell workout"}` : session.type === "stretch" ? `${formatDuration(session.count * 1000)} of stretching (${stretchRoutineById(session.stretchRoutineId)?.name || "Stretches"})` : isPulse ? `${formatDuration(session.count * 1000)} held in band (Pulse)` : `${formatNumber(session.count)} pushups`;
  const modifierBadge = sessionBadges(session).find((b) => b.id === "modifier");
  const rings = sessionRings(session, getAllSessionsForDisplay());
  const statRing = [rings.find((r) => r.id === "vsPrior"), rings.find((r) => r.id === "vsAvg")].find((r) => r?.hasData && r.diffPct != null);
  const statLine = statRing ? `${statRing.diffPct >= 0 ? "+" : ""}${statRing.diffPct}% ${statRing.label}.` : null;
  const { pickSessionShareMessage } = workoutShareMessages || await preloadWorkoutShareMessages();
  const message = pickSessionShareMessage({
    user: session.user,
    countText,
    modeLabel: sessionModeLabel(session),
    modifierLabel: modifierBadge?.label || null,
    dateText: formatDateTime(session.timestamp),
    statLine,
  });
  const modeId = isPlank ? "plank" : isDeadhang ? "deadhang" : isGrip ? (session.gripTrainer === "ring" ? "gripring" : "grip") : isPullup ? "pullup" : isDip ? "dip" : isSquat ? "squat" : isSitup ? "situp" : isHolland ? "holland" : isChainOfPain ? "chainofpain" : isKettlebell ? null : isPulse ? "pulse" : (session.mode || "classic");
  const url = modeShareUrl(modeId);
  if (navigator.share) {
    try { await navigator.share(sharePayload("Boys Pushup Bonanza", message, url)); } catch (e) { /* cancelled */ }
    return;
  }
  try {
    await navigator.clipboard.writeText(`${message} ${url}`);
    toast("Copied to clipboard — paste it in the group chat!");
  } catch (e) {
    toast("Couldn't share automatically — copy your result manually.", 4000);
  }
}

// Home's Type/Mode ids for a saved session — sessionModeId names some
// exercises by their type ("planks"), Home's mode picker by mode ("plank").
function homeModeForSession(session) {
  const id = sessionModeId(session);
  const typeIdToMode = { planks: "plank", squats: "squat", pullups: "pullup", dips: "dip", situps: "situp" };
  if (id === "kettlebell") return session.kettlebellWorkoutId ? `kb-${session.kettlebellWorkoutId}` : null;
  if (id === "stretches") return session.stretchRoutineId ? `st-${session.stretchRoutineId}` : null;
  return typeIdToMode[id] || id;
}

// Jump from a reviewed session to Home with the same Type + Mode selected,
// and its modifier applied when it had one. A mode that's since locked
// (Chase/Pulse/Cock unlocks) falls back to its type's default.
function startSimilarWorkout(session) {
  const wanted = homeModeForSession(session);
  const type = workoutTypeForMode(wanted || "kb-");
  const modeId = wanted && modeSelectableForHome(type, wanted) ? wanted : workoutTypeById(type).defaultMode;
  if (session.modifier && modifiersForType(type).some((m) => m.id === session.modifier)) {
    if (type === "pushups") state.modifier = session.modifier;
    else if (type in state.typeModifiers) state.typeModifiers[type] = session.modifier;
  }
  selectHomeMode(type, modeId);
}

$("session-detail-hero-mode").addEventListener("click", (e) => {
  if (e.target.closest("#btn-session-detail-mode") && state.sessionDetailSession) startSimilarWorkout(state.sessionDetailSession);
});
$("btn-session-detail-back").addEventListener("click", () => showScreen(state.sessionDetailOrigin || "screen-dashboard"));
$("btn-session-detail-share").addEventListener("click", shareSessionDetail);
$("btn-session-detail-delete").addEventListener("click", async () => {
  const session = state.sessionDetailSession;
  if (!session) return;
  const deleted = await confirmDeleteSession(session.id);
  if (deleted) showScreen(state.sessionDetailOrigin || "screen-dashboard");
});

function paintMyBonanza(sessions) {
  const isPlank = isTimedActivity(state.activityType);
  const isHolland = state.activityType === "holland";
  const isPulse = state.leaderboardMode === "pulse";
  const activityWord = activityLabel(state.activityType);
  const mine = sessionIndex && sessions === sessionIndex.byLeaderboardMode[state.leaderboardMode]
    ? indexedSessionsForUserMode(state.currentUser)
    : sessions.filter((s) => s.user === state.currentUser);

  renderWeekChart(mine, "week-chart", "week-trend", isPlank || isPulse, isHolland, chartBucketPeriod(state.dashboardPeriod), "week-header");
  renderChartBackFace("mine", mine, isPlank || isPulse, isHolland);
  syncChartFlipHeight("mine");

  const tilesEl = $("personal-stats-tiles");
  const statsEl = $("personal-stats");
  if (!mine.length) {
    tilesEl.innerHTML = "";
    statsEl.innerHTML = `<p class="leaderboard-empty">No sessions yet — go do some ${activityWord}! ${activityEmoji(state.activityType)}</p>`;
    return;
  }
  const streak = computeStreak(mine);
  const metricOf = isHolland ? (s) => Number(s.hollandCycles) || 0 : (s) => s.count;
  const { allTimeTotal, personalBest, avgPerSession } = personalStatsModel(mine, streak, metricOf, !isHolland);
  const fmt = (isPlank || isPulse) ? (n) => formatDuration(n * 1000) : isHolland ? (n) => n.toFixed(1) : formatNumber;

  // The 4 key metrics sit on one line as mini tiles: icon, number, label.
  // A quarter-width tile can't fit "14,421" or "1:02:45", so big values
  // abbreviate (14.4k, 3.2h) and the full value lives in the title.
  const compact = (n) => {
    if (isPlank || isPulse) return n >= 3600 ? `${(n / 3600).toFixed(1).replace(/\.0$/, "")}h` : fmt(n);
    if (isHolland || n < 10000) return fmt(n);
    return n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(/\.0$/, "")}M` : `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  };
  const tile = (icon, value, label, extraClass = "") => `
    <div class="stat-tile${extraClass}" title="${escapeHtml(`${fmt(value)} ${label}`)}">
      <span class="stat-tile-icon" aria-hidden="true">${icon}</span>
      <div class="stat-tile-value">${compact(value)}</div>
      <div class="stat-tile-label">${label}</div>
    </div>`;
  const svg = (paths) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
  tilesEl.innerHTML = [
    `<div class="stat-tile stat-tile-streak" title="${streak} day streak">
      <span class="stat-tile-icon" aria-hidden="true">${svg('<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>')}</span>
      <div class="stat-tile-value">${streak}</div>
      <div class="stat-tile-label">day streak</div>
    </div>`,
    tile(svg('<path d="M18 4H6l6 8-6 8h12"/>'), allTimeTotal, "all-time total"),
    tile(svg('<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>'), personalBest, "personal best"),
    tile(svg('<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>'), avgPerSession, "avg / session"),
  ].join("");

  const periodStartTime = periodStart(state.dashboardPeriod).getTime();
  const periodMine = mine.filter((s) => sessionTimestamp(s) >= periodStartTime);
  const secondary = modeStatsModel(periodMine, state.leaderboardMode);
  const timeStat = totalTimeStat(periodMine, state.leaderboardMode);
  if (timeStat?.available) secondary.push(timeStat);
  const pokerAchievements = state.leaderboardMode === "poker"
    ? pokerAchievementsFromSessions(mine)
    : [];
  const achievementMarkup = state.leaderboardMode === "poker" ? `
    <div class="poker-achievements">
      <div class="poker-achievements-title">Poker achievements</div>
      <div class="poker-achievement-grid">
        ${POKER_HANDS.slice(1).map((label, index) => {
          const rank = index + 1;
          const unlocked = pokerAchievements.includes(rank);
          return `<div class="poker-achievement ${unlocked ? "unlocked" : "locked"}" title="${unlocked ? "Unlocked" : "Not dealt yet"}"><span>${unlocked ? "♠" : "◇"}</span>${label}</div>`;
        }).join("")}
      </div>
    </div>` : "";
  statsEl.innerHTML = secondary.map((metric) => `
    <div class="stats-table-row"><span class="stats-table-label">${challengeStatIconHTML(modeStatIcon(metric))}<span>${metric.label}</span></span><span class="stats-table-value">${formatModeMetric(metric)}</span></div>
  `).join("") + achievementMarkup;
}

function paintModeBreakdown() {
  const base = state.modeBreakdownScope === "me"
    ? sessionIndex.sessions.filter((s) => s.user === state.currentUser)
    : sessionIndex.sessions;
  const filtered = state.modeBreakdownPeriod === "all"
    ? base
    : base.filter((s) => sessionTimestamp(s) >= periodStart(state.modeBreakdownPeriod).getTime());

  const rows = modeBreakdownModel(filtered);
  const el = $("mode-breakdown-list");
  if (!rows.length) {
    el.innerHTML = `<p class="leaderboard-empty">No sessions yet for this period.</p>`;
    return;
  }
  const leaderReps = rows[0].reps;
  const showUsers = state.modeBreakdownScope === "group";
  el.innerHTML = rows.map((row, i) => {
    const pct = Math.max((row.reps / leaderReps) * 100, 8);
    const valueFits = pct > 22;
    const wide = pct > 38;
    const usersLabel = `${row.users} user${row.users === 1 ? "" : "s"}`;
    const valueMarkup = formatNumber(row.reps);
    const outsideBits = [
      !valueFits ? `<span class="mode-breakdown-bar-value outside">${valueMarkup}</span>` : "",
      showUsers && !wide ? `<span class="mode-breakdown-bar-users outside">${usersLabel}</span>` : "",
    ].filter(Boolean).join("");
    return `<div class="mode-breakdown-row">
      <div class="mode-breakdown-row-head">
        <span class="mode-breakdown-row-name"><span class="mode-breakdown-rank${i === 0 ? " gold" : ""}">${i + 1}</span>${escapeHtml(row.label)}</span>
        <span class="mode-breakdown-row-meta">${row.sessions} session${row.sessions === 1 ? "" : "s"}</span>
      </div>
      <div class="mode-breakdown-bar-track">
        <div class="mode-breakdown-bar-fill" style="width:${pct}%">
          ${valueFits ? `<span class="mode-breakdown-bar-value">${valueMarkup}</span>` : ""}
          ${showUsers && wide ? `<span class="mode-breakdown-bar-users">${usersLabel}</span>` : ""}
        </div>
        ${outsideBits ? `<span class="mode-breakdown-bar-outside" style="left:${pct}%">${outsideBits}</span>` : ""}
      </div>
    </div>`;
  }).join("");
}

$("btn-open-mode-breakdown").addEventListener("click", () => {
  showScreen("screen-mode-breakdown");
  paintModeBreakdown();
});
$("btn-mode-breakdown-back").addEventListener("click", () => showScreen("screen-settings"));
$("mode-breakdown-scope").addEventListener("click", (e) => {
  const btn = e.target.closest(".segment");
  if (!btn) return;
  document.querySelectorAll("#mode-breakdown-scope .segment").forEach((s) => s.classList.remove("active"));
  btn.classList.add("active");
  state.modeBreakdownScope = btn.dataset.scope;
  paintModeBreakdown();
});
$("mode-breakdown-period").addEventListener("click", (e) => {
  const btn = e.target.closest(".segment");
  if (!btn) return;
  document.querySelectorAll("#mode-breakdown-period .segment").forEach((s) => s.classList.remove("active"));
  btn.classList.add("active");
  state.modeBreakdownPeriod = btn.dataset.period;
  paintModeBreakdown();
});

function formatModeMetric(metric, value = metric.value) {
  if (value == null || !Number.isFinite(value)) return "—";
  if (metric.format === "duration") return formatDuration(value);
  if (metric.format === "seconds") return formatDuration(value * 1000);
  if (metric.format === "pace") return `${Math.round(value)}/min`;
  if (metric.format === "percent") return `${Math.round(value * 100)}%`;
  if (metric.format === "decimal") return value.toFixed(1);
  if (metric.format === "decimalPoints") return `${value.toFixed(1)} pts`;
  if (metric.format === "pokerHand") return POKER_HANDS[Math.max(0, Math.min(9, Math.round(value)))] || "—";
  return formatNumber(Math.round(value));
}

function boysModeStatsMetrics(sessions, allModeSessions) {
  const metrics = modeStatsModel(sessions, state.leaderboardMode);
  const timeStat = totalTimeStat(sessions, state.leaderboardMode);
  if (timeStat?.available) metrics.push(timeStat);
  const modifiersUsed = modifiersUsedStat(sessions);
  metrics.push(...(modifiersUsed.available ? [modifiersUsed] : []), modesUsedStat(allModeSessions), exerciseTypesUsedStat(allModeSessions));
  return metrics;
}

// Tapping a Group/Leader statistics row opens that metric's full ranking in
// a bottom sheet — every player in the current period/mode/scope selection.
const statMetricsBySection = { group: new Map(), leader: new Map() };
const STAT_ROW_CHEVRON = '<svg class="boys-mode-stat-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';

function openMetricSheet(metric) {
  $("metric-sheet-title").textContent = metric.label;
  const groupValue = metric.available ? formatModeMetric(metric) : "—";
  const qualifier = metric.qualifier ? metric.qualifier.charAt(0).toUpperCase() + metric.qualifier.slice(1) : "Group";
  $("metric-sheet-sub").textContent = metric.leaderTarget != null
    ? `${qualifier}: ${groupValue} · ranked closest to the 30–45/min ideal`
    : `${qualifier}: ${groupValue}`;
  $("metric-sheet-list").innerHTML = (metric.ranking || []).map((entry) => {
    const me = entry.user === state.currentUser;
    return `<li class="metric-sheet-row${me ? " is-me" : ""}">
      <span class="metric-sheet-rank">${entry.rank}</span>
      ${avatarCircleHTML(avatarForUser(entry.user), "1.6rem")}
      <span class="metric-sheet-name">${escapeHtml(entry.user)}${me ? " (you)" : ""}</span>
      <span class="metric-sheet-value">${formatModeMetric(metric, entry.value)}</span>
    </li>`;
  }).join("");
  $("metric-sheet-backdrop").classList.remove("hidden");
  $("metric-sheet").scrollTop = 0;
}
function closeMetricSheet() {
  $("metric-sheet-backdrop").classList.add("hidden");
}
$("btn-metric-sheet-close").addEventListener("click", closeMetricSheet);
$("metric-sheet-backdrop").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) closeMetricSheet();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("metric-sheet-backdrop").classList.contains("hidden")) closeMetricSheet();
});
for (const id of ["boys-mode-stats", "boys-leader-stats"]) {
  $(id).addEventListener("click", (e) => {
    const row = e.target.closest("[data-stat-id]");
    if (!row) return;
    const metric = statMetricsBySection[row.dataset.statSection]?.get(row.dataset.statId);
    if (metric) openMetricSheet(metric);
  });
}

function renderBoysModeStats(sessions, allModeSessions = sessions) {
  const el = $("boys-mode-stats");
  // With a single participant the group numbers are just that boy's own
  // numbers — nothing to compare, so the section is hidden.
  const soloBoard = new Set(sessions.map((s) => s.user)).size <= 1;
  el.closest(".boys-mode-stats-section").classList.toggle("hidden", soloBoard);
  if (soloBoard) return;
  const metrics = boysModeStatsMetrics(sessions, allModeSessions);
  statMetricsBySection.group = new Map(metrics.map((metric) => [metric.id, metric]));
  el.innerHTML = metrics.map((metric) => {
    const icon = challengeStatIconHTML(modeStatIcon(metric));
    const value = metric.available ? formatModeMetric(metric) : "—";
    const tappable = metric.available && metric.ranking?.length;
    return `<${tappable ? `button type="button" data-stat-section="group" data-stat-id="${metric.id}"` : "div"} class="boys-mode-stat${tappable ? " is-tappable" : ""}">
      <span class="boys-mode-stat-label">${icon}<span>${metric.label}</span></span>
      <span class="boys-mode-stat-values"><span class="boys-mode-stat-value">${value}</span>${tappable ? STAT_ROW_CHEVRON : ""}</span>
    </${tappable ? "button" : "div"}>`;
  }).join("");
}

function renderBoysLeaderStats(sessions, allModeSessions = sessions) {
  const el = $("boys-leader-stats");
  const metrics = boysModeStatsMetrics(sessions, allModeSessions);
  // With only one person in the selection, the leader is always them —
  // the avatar would just repeat itself on every row.
  const soloSelection = new Set([...sessions, ...allModeSessions].map((s) => s.user)).size <= 1;
  metrics.push(citiesVisitedStat(allModeSessions), countriesVisitedStat(allModeSessions));
  // Only call out a leader whose value is more than 1 — "1 country" or
  // "1 session" isn't a standout. Percent/duration compare on the shown unit.
  const shownValue = (metric, v) => (metric.format === "percent" ? v * 100 : metric.format === "duration" ? v / 1000 : v);
  const callouts = metrics.filter((metric) => metric.available && metric.leaders.length && shownValue(metric, metric.leaders[0].value) > 1);
  el.closest(".boys-mode-stats-section").classList.toggle("hidden", !callouts.length);
  statMetricsBySection.leader = new Map(callouts.map((metric) => [metric.id, metric]));
  el.innerHTML = callouts.map((metric) => {
    const icon = challengeStatIconHTML(modeStatIcon(metric));
    const leader = metric.leaders[0];
    const avatar = soloSelection ? "" : avatarCircleHTML(avatarForUser(leader.user), "0.95rem");
    return `<button type="button" class="boys-mode-stat is-tappable" data-stat-section="leader" data-stat-id="${metric.id}">
      <span class="boys-mode-stat-label">${icon}<span>${metric.label}</span></span>
      <span class="boys-mode-stat-values">
        <span class="boys-mode-stat-avatars">${avatar}</span>
        <span class="boys-mode-stat-value">${formatModeMetric(metric, leader.value)}</span>
        ${STAT_ROW_CHEVRON}
      </span>
    </button>`;
  }).join("");
}

function paintDashboard(sessions) {
  const isPlank = isTimedActivity(state.activityType);
  const isHolland = state.activityType === "holland";
  const isPulse = state.leaderboardMode === "pulse";
  const activityWord = activityLabel(state.activityType);
  // Kettlebell ranks by volume (reps × weight), not self-reported reps.
  const isKettlebell = state.activityType === "kettlebell";
  const metricOf = (s) => (isHolland ? Number(s.hollandCycles) || 0 : isKettlebell ? Number(s.kettlebellVolumeLbs) || 0 : Number(s.count) || 0);
  const fmtCount = (n) => ((isPlank || isPulse) ? formatDuration(n * 1000) : isHolland ? n.toFixed(1) : isKettlebell ? `${formatNumber(n)} lb` : formatNumber(n));

  const buckets = renderWeekChart(sessions, "boys-week-chart", "boys-week-trend", isPlank || isPulse, isHolland, chartBucketPeriod(state.dashboardPeriod), "boys-week-header", {
    selectedOffset: state.dashboardBucketOffset,
    onBucketSelect: (offset) => {
      state.dashboardBucketOffset = state.dashboardBucketOffset === offset ? null : offset;
      paintDashboard(sessions);
    },
  });
  // The hourly flip view drills into a single day, so it only tracks the
  // clicked bucket when the leaderboard is already sliced by day — a
  // selected week/month bucket has no single matching hour-chart day.
  state.boysChartDayOffset = (state.dashboardPeriod === "day" && state.dashboardBucketOffset !== null)
    ? state.dashboardBucketOffset
    : 0;
  renderChartBackFace("boys", sessions, isPlank || isPulse, isHolland);
  syncChartFlipHeight("boys");

  let startTime, endTime;
  if (state.dashboardBucketOffset !== null) {
    const bucket = buckets[buckets.length - 1 + state.dashboardBucketOffset];
    startTime = bucket.start.getTime();
    endTime = bucket.end.getTime();
  } else {
    startTime = periodStart(state.dashboardPeriod).getTime();
    endTime = Infinity;
  }
  const filtered = sessions.filter((s) => {
    const t = sessionTimestamp(s);
    return t >= startTime && t < endTime;
  });
  // Same time window, but every mode — not just the one the leaderboard is
  // currently sliced to — so "Modes used" reflects the whole group's variety
  // (pushups, planks, squats, ...) rather than just the selected tab.
  const allModesInPeriod = state.lastSessions.filter((s) => {
    const t = sessionTimestamp(s);
    return t >= startTime && t < endTime;
  });

  const totals = new Map();
  for (const s of filtered) {
    totals.set(s.user, (totals.get(s.user) || 0) + metricOf(s));
  }
  const ranked = Array.from(totals.entries()).sort((a, b) => b[1] - a[1]);

  const lbList = $("leaderboard-list");
  lbList.innerHTML = "";
  if (!ranked.length) {
    // Option B empty state: inline card + Start CTA. A past bucket can't be
    // logged into anymore, so it gets the card without the button.
    const pastBucket = state.dashboardBucketOffset !== null && state.dashboardBucketOffset !== 0;
    const periodPhrase = { day: "today", week: "this week", month: "this month", quarter: "this quarter", year: "this year" }[state.dashboardPeriod];
    const unitWord = { day: "day", week: "week", month: "month", quarter: "quarter", year: "year" }[chartBucketPeriod(state.dashboardPeriod)] || "period";
    const title = pastBucket ? `No ${activityWord} that ${unitWord}` : `No ${activityWord} yet${periodPhrase ? ` ${periodPhrase}` : ""}`;
    const sub = pastBucket ? "Nothing was logged in this stretch" : "Be first on the board";
    lbList.innerHTML = `<div class="leaderboard-empty-card">
      <svg class="leaderboard-empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
      <div class="leaderboard-empty-text"><strong>${title}</strong><span>${sub}</span></div>
      ${pastBucket ? "" : `<button type="button" class="btn btn-primary leaderboard-empty-start">Start</button>`}
    </div>`;
    lbList.querySelector(".leaderboard-empty-start")?.addEventListener("click", goHome);
  } else {
    ranked.forEach(([user, total], i) => {
      const row = document.createElement("div");
      row.className = "leaderboard-row" + (i < 3 ? ` rank-${i + 1}` : "");
      row.innerHTML = `
        <div class="leaderboard-rank">${i + 1}</div>
        ${avatarCircleHTML(avatarForUser(user), "1.5rem")}
        <div class="leaderboard-name">${escapeHtml(user)}</div>
        <div class="leaderboard-total">${fmtCount(total)}</div>
      `;
      makeNameCompareClickable(row.querySelector(".leaderboard-name"), user);
      lbList.appendChild(row);
    });
  }

  renderBoysModeStats(filtered, allModesInPeriod);
  renderBoysLeaderStats(filtered, allModesInPeriod);
}

// Short "elapsed since" label for the recent-activity statement (mirrors
// roadtripAge's granularity, but takes a ms timestamp directly).
function timeAgoLabel(timestampMs) {
  const seconds = Math.max(0, Math.round((Date.now() - timestampMs) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  const months = Math.floor(days / 30);
  return months < 12 ? `${months} month${months === 1 ? "" : "s"} ago` : `${Math.floor(months / 12)} year${months < 24 ? "" : "s"} ago`;
}

// Compact elapsed label for History's one-line rows: "now", "12m", "4h",
// "3d", "2mo", "1y" — always followed by " ago" at the call site.
function capitalizeFirst(str) {
  return str ? str[0].toUpperCase() + str.slice(1) : str;
}

function shortAgoLabel(timestampMs) {
  const minutes = Math.floor(Math.max(0, Date.now() - timestampMs) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return months < 12 ? `${months}mo ago` : `${Math.floor(months / 12)}y ago`;
}

// Short and catchy: "a classic" / "a plank" / "a Holland round" — no
// "session"/"push-up" filler, so the Latest feed reads fast.
function sessionActivityPhrase(s) {
  if (s.chainOfPainSourceId) {
    return `${s.type === "plank" ? "a plank" : s.type === "squat" ? "squats" : "pushups"} in Chain of Pain`;
  }
  const modeId = sessionModeId(s);
  if (modeId === "holland") return "a Holland round";
  if (modeId === "deadhang") return "a dead hang";
  if (modeId === "grip") return "a grip set";
  if (["planks", "squats", "pullups", "dips", "situps"].includes(modeId)) {
    return `a ${activityLabel(sessionActivity(s), true)}`;
  }
  return `a ${sessionModeLabel(s).toLowerCase()}`;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

$("period-select").addEventListener("click", (e) => {
  const btn = e.target.closest(".segment");
  if (!btn) return;
  document.querySelectorAll("#period-select .segment").forEach((s) => s.classList.remove("active"));
  btn.classList.add("active");
  state.dashboardPeriod = btn.dataset.period;
  state.dashboardBucketOffset = null;
  updateLeaderboardModeMenuVisibility();
  paintActiveBonanzaView();
  btn.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
});

// Horizontal swipe anywhere on a tabbed screen steps through its underline
// tabs (clamped, no wrap): Board's Day → … → All-time, Challenges' Active /
// Upcoming / Past, Roadtrip's Day → … → All-time. Skips gestures
// that start on the Board chart cards (they swipe between exercise types)
// or inside anything that scrolls horizontally on its own.
function startsInOwnHorizontalGesture(target, root) {
  if (target.closest(".mybonanza-chart-card")) return true;
  for (let el = target; el && el !== root; el = el.parentElement) {
    const ox = getComputedStyle(el).overflowX;
    if ((ox === "auto" || ox === "scroll") && el.scrollWidth > el.clientWidth) return true;
  }
  return false;
}
// onSwipe(+1) for a swipe left (next), onSwipe(-1) for a swipe right.
function attachHorizontalSwipe(screen, onSwipe) {
  let start = null;
  screen.addEventListener("touchstart", (event) => {
    const t = event.touches[0];
    start = event.touches.length === 1 && !startsInOwnHorizontalGesture(event.target, screen)
      ? { x: t.clientX, y: t.clientY }
      : null;
  }, { passive: true });
  screen.addEventListener("touchend", (event) => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    start = null;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    onSwipe(dx < 0 ? 1 : -1);
  });
}
function attachTabSwipe(screenId, tabsSelector) {
  attachHorizontalSwipe($(screenId), (dir) => {
    const segments = [...document.querySelectorAll(tabsSelector)].filter((s) => s.offsetParent !== null);
    const current = segments.findIndex((s) => s.classList.contains("active"));
    const next = segments[current + dir];
    if (next) next.click();
  });
}
// Drill-in screens: a horizontal swipe opens the previous/next sibling from
// the parent screen's list (clamped, no wrap) by clicking that list entry —
// the parent list is still in the DOM, so its own handler does the work.
// Each entry carries data-sibling-id; `current` names the open one.
const DRILL_SIBLINGS = {
  settings: {
    screens: ["screen-settings-groups", "screen-settings-goals", "screen-settings-mysessions", "screen-mode-breakdown", "screen-poker-showcase", "screen-settings-workout", "screen-settings-appearance", "screen-changelog"],
    items: () => document.querySelectorAll("#settings-category-list [data-sibling-id], #settings-category-list-app [data-sibling-id]"),
    current: () => state.screen,
  },
  goal: { screens: ["screen-settings-goal-edit"], items: () => document.querySelectorAll("#goal-type-list .goal-type-row"), current: () => goalEditType, idOf: (el) => el.dataset.goalType },
  challenge: { screens: ["screen-challenge-detail"], items: () => document.querySelectorAll("#challenge-list [data-sibling-id]"), current: () => state.openChallengeId },
  roadtrip: { screens: ["screen-roadtrip-detail"], items: () => document.querySelectorAll("#screen-roadtrip [data-sibling-id]"), current: () => state.roadtripDetailId },
};

function stepDrillSibling(group, dir) {
  const idOf = group.idOf || ((el) => el.dataset.siblingId);
  const ids = [];
  const items = [];
  for (const el of group.items()) {
    if (el.classList.contains("hidden") || ids.includes(idOf(el))) continue;
    ids.push(idOf(el));
    items.push(el);
  }
  const next = items[ids.indexOf(group.current()) + dir];
  if (ids.indexOf(group.current()) === -1 || !next) return;
  next.click();
  const screen = document.querySelector(".screen.active");
  screen.classList.remove("drill-slide-next", "drill-slide-prev");
  void screen.offsetWidth;
  screen.classList.add(dir > 0 ? "drill-slide-next" : "drill-slide-prev");
  screen.addEventListener("animationend", () => screen.classList.remove("drill-slide-next", "drill-slide-prev"), { once: true });
  window.scrollTo(0, 0);
}

for (const group of Object.values(DRILL_SIBLINGS)) {
  for (const screenId of group.screens) attachHorizontalSwipe($(screenId), (dir) => stepDrillSibling(group, dir));
}

attachTabSwipe("screen-dashboard", "#period-select .segment");
attachTabSwipe("screen-challenges", "#challenge-tab-select .segment");
attachTabSwipe("screen-roadtrip", "#roadtrip-period-select .segment");

// ------------------- challenges -------------------

// Dates are YYYY-MM-DD, inclusive, in the device's local timezone.

// Built-in (seasonal) challenges are global, so their standings default to
// the active group's members (plus you); "Everyone" on the detail screen
// lifts that. Custom challenges are already scoped by who can see them.
function challengeScopeNames(c) {
  if (c.createdBy || !groupsOn() || state.challengeScopeAll) return null;
  const group = activeGroup();
  return group ? new Set(groupMemberNames(group)) : null;
}

function challengeScopeKey(c) {
  return challengeScopeNames(c) ? `${c.id}|${activeGroupId()}` : c.id;
}

function challengeParticipantsOf(c) {
  const all = getCachedData().challengeParticipants[c.id] || [];
  const names = challengeScopeNames(c);
  return names ? all.filter((name) => names.has(name) || name === state.currentUser) : all;
}

function challengeVisible(c) {
  if (!groupsOn()) return true;
  return challengeVisibleTo(c, { user: state.currentUser, groups: allGroups(), participants: getCachedData().challengeParticipants[c.id] || [] });
}

// Which logged-session bucket a challenge tracks. plankGauntlet is always
// planks; everything else defaults to pushups unless the config says
// otherwise (e.g. "squats" for a squat-tracking challenge).
function challengeActivity(c) {
  return challengeActivityId(c);
}

function challengeSessions(c) {
  const cached = challengeSessionCache.get(challengeScopeKey(c));
  if (cached) return cached;
  const participants = new Set(challengeParticipantsOf(c));
  if (!participants.size) return [];
  const { startDate, endDate } = challengeWindow(c);
  const startTime = startDate.getTime();
  const endTime = endDate.getTime();
  const activity = challengeActivity(c);
  const sessions = [];
  for (const participant of participants) {
    for (const session of indexedSessionsForUser(participant, activity)) {
      const timestamp = sessionTimestamp(session);
      if (timestamp >= startTime && timestamp <= endTime) sessions.push(session);
    }
  }
  challengeSessionCache.set(challengeScopeKey(c), sessions);
  return sessions;
}

function challengeTotal(c) {
  return challengeSessions(c).reduce((sum, s) => sum + s.count, 0);
}

function userChallengeTotal(c, name) {
  return challengeSessions(c)
    .filter((s) => s.user === name)
    .reduce((sum, s) => sum + s.count, 0);
}

// The single "current" number each goal type progresses toward — used for
// the list card's mini progress bar, matching the detail screen's own math.
function challengeListProgress(c) {
  if (c.goalType === "individual") return userChallengeTotal(c, state.currentUser);
  if (c.goalType === "collective") return challengeTotal(c);
  if (c.goalType === "plankGauntlet") return challengeLeaderboard(c).find((row) => row.name === state.currentUser)?.score || 0;
  const { startDate, endDate } = challengeWindow(c);
  return windowStreak(challengeSessions(c), state.currentUser, startDate, endDate).best;
}

// best = longest run of consecutive local days with >=1 session, anywhere in
// the window. current = run ending today (or yesterday if today has none),
// clamped to the window.
function windowStreak(sessions, name, startDate, endDate) {
  const daySet = new Set(sessions.filter((s) => s.user === name).map((s) => new Date(s.timestamp).toDateString()));

  let current = 0;
  let cursor = new Date();
  if (cursor > endDate) cursor = new Date(endDate);
  if (!daySet.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1);
  while (cursor >= startDate && daySet.has(cursor.toDateString())) {
    current++;
    cursor.setDate(cursor.getDate() - 1);
  }

  let best = 0;
  let run = 0;
  const dayCursor = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const lastDay = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
  while (dayCursor <= lastDay) {
    if (daySet.has(dayCursor.toDateString())) {
      run++;
      best = Math.max(best, run);
    } else {
      run = 0;
    }
    dayCursor.setDate(dayCursor.getDate() + 1);
  }
  return { best, current };
}

// PR baseline: the max single-session pushup count logged before `beforeDate`
// (plank sessions never count toward a pushup PR). This is intentionally NOT
// scoped to the challenge window — it's the user's all-time best set going
// into the challenge, so reps logged during the window can only beat it,
// never quietly raise it out from under them.
function userPriorBestSet(name, beforeDate, activity = "pushups") {
  const beforeTime = beforeDate.getTime();
  return indexedSessionsForUser(name, activity)
    .filter((s) => sessionTimestamp(s) < beforeTime)
    .reduce((max, s) => Math.max(max, s.count), 0);
}

// Per-participant standing for a "pr" challenge: baseline is their best set
// before the window started; achieved flips true at the first in-window
// session that beats it (walked chronologically); bestThisWeek tracks their
// best single-session set anywhere in the window regardless of achievement.
function userPrStanding(c, name) {
  const { startDate } = challengeWindow(c);
  const baseline = userPriorBestSet(name, startDate, challengeActivity(c));
  const sessions = challengeSessions(c)
    .filter((s) => s.user === name)
    .sort((a, b) => sessionTimestamp(a) - sessionTimestamp(b));
  let achieved = false;
  let achievedAt = null;
  let bestThisWeek = 0;
  for (const s of sessions) {
    bestThisWeek = Math.max(bestThisWeek, s.count);
    if (!achieved && s.count > baseline) {
      achieved = true;
      achievedAt = s.timestamp;
    }
  }
  return { name, achieved, achievedAt, bestThisWeek, baseline };
}

function challengeLeaderboard(c) {
  const participants = challengeParticipantsOf(c);
  if (c.goalType === "pr") {
    return participants
      .map((name) => userPrStanding(c, name))
      .sort((a, b) => {
        if (a.achieved !== b.achieved) return a.achieved ? -1 : 1;
        if (a.achieved) return new Date(a.achievedAt) - new Date(b.achievedAt);
        return b.bestThisWeek - a.bestThisWeek;
      })
      .map((row) => ({ ...row, score: row.bestThisWeek }));
  }
  if (c.goalType === "plankGauntlet") {
    const sessions = challengeSessions(c);
    return participants
      .map((name) => {
        const mine = sessions.filter((s) => s.user === name);
        const cumulative = mine.reduce((sum, s) => sum + (Number(s.count) || 0), 0);
        const longest = mine.reduce((max, s) => Math.max(max, Number(s.count) || 0), 0);
        return { name, cumulative, longest, score: cumulative + longest };
      })
      .sort((a, b) => b.score - a.score);
  }
  const sessions = challengeSessions(c);
  const { startDate, endDate } = challengeWindow(c);
  return participants
    .map((name) => ({
      name,
      score: c.goalType === "streak"
        ? windowStreak(sessions, name, startDate, endDate).best
        : sessions.filter((s) => s.user === name).reduce((sum, s) => sum + s.count, 0),
    }))
    .sort((a, b) => b.score - a.score);
}

function challengeWinners(c) {
  const board = challengeLeaderboard(c);
  if (c.goalType === "pr") {
    const achievers = board.filter((row) => row.achieved);
    if (!achievers.length) return [];
    const earliest = achievers[0].achievedAt;
    return achievers.filter((row) => row.achievedAt === earliest).map((row) => row.name);
  }
  if (!board.length || board[0].score <= 0) return [];
  const top = board[0].score;
  return board.filter((row) => row.score === top).map((row) => row.name);
}

// Paints straight from cache, then refreshes data and the scheduled list
// in parallel and repaints only if either actually came back new.
async function renderChallengesScreen() {
  const hadCache = !!staticChallenges;
  if (hadCache) {
    rebuildChallengeDefs();
    paintChallengeList();
  }
  const [dataFetched, listFetched] = await Promise.all([refreshFromRemoteIfStale(), loadChallenges()]);
  if (state.screen !== "screen-challenges") return;
  if (!hadCache || dataFetched || listFetched) paintChallengeList();
}

function paintChallengeList() {
  const now = new Date();
  const tab = state.challengeTab;
  // Past challenges nobody joined are dead entries — leave them off the list.
  const list = challengeDefs.filter((c) => challengeVisible(c) && challengeStatus(c, now) === tab && (tab !== "past" || challengeParticipantsOf(c).length > 0));
  if (tab === "active") list.sort((a, b) => daysLeft(a, now) - daysLeft(b, now));
  else if (tab === "upcoming") list.sort((a, b) => daysUntilStart(a, now) - daysUntilStart(b, now));
  else list.sort((a, b) => challengeWindow(b).endDate - challengeWindow(a).endDate);

  const el = $("challenge-list");
  el.innerHTML = "";
  const derivedCandidate = derivedChallengeForTab(tab, now);
  const derived = derivedCandidate && tab === "past" && !(getCachedData().challengeParticipants[derivedCandidate.cycle.id] || []).length
    ? null
    : derivedCandidate;
  if (!list.length && !derived) {
    const msg = tab === "active"
      ? "No challenge running right now — check Upcoming."
      : tab === "upcoming"
        ? "Nothing on the calendar yet. Tell Henning."
        : "No completed challenges yet.";
    el.innerHTML = `<p class="leaderboard-empty">${msg}</p>`;
    return;
  }
  // The derived slot (Bingo / Royal Flush Rush, alternating) is recurring
  // rather than curated, so it always leads whichever tab its current/next/
  // previous cycle belongs to.
  if (derived) el.appendChild(derived.type === "bingo" ? buildBingoCard(derived.cycle, now) : buildPokerCollectionCard(derived.cycle, now));
  // Ten rows at first, then ten more each time the end of the list scrolls
  // into view — Upcoming alone runs to 200+ scheduled challenges.
  let shown = 0;
  const sentinel = document.createElement("div");
  sentinel.className = "challenge-list-sentinel";
  const appendPage = () => {
    for (const c of list.slice(shown, shown + CHALLENGE_PAGE_SIZE)) el.insertBefore(buildChallengeCard(c, now), sentinel);
    shown = Math.min(list.length, shown + CHALLENGE_PAGE_SIZE);
    if (shown >= list.length) {
      challengeListObserver?.disconnect();
      sentinel.remove();
    }
  };
  challengeListObserver?.disconnect();
  el.appendChild(sentinel);
  appendPage();
  if (shown < list.length) {
    challengeListObserver = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) appendPage();
    }, { root: el, rootMargin: "0px 0px 80px 0px" });
    // Ten rows nearly fill the screen and the list's tab-bar padding keeps
    // the end in view, so only start loading once the user scrolls.
    const observer = challengeListObserver;
    el.addEventListener("scroll", () => observer.observe(sentinel), { once: true, passive: true });
  }
}

const CHALLENGE_PAGE_SIZE = 10;
let challengeListObserver = null;

// Floating confirmation above the tab bar, instead of a banner inserted
// inline between cards. Checkmark glyph built from CSS borders.
function showChallengeJoinToast(c, now) {
  const el = $("challenge-join-toast");
  const text = challengeStatus(c, now) === "upcoming"
    ? `You're in — first flex logs when it starts in ${daysUntilStart(c, now)} day${daysUntilStart(c, now) === 1 ? "" : "s"}`
    : "You're in — first flex logs today";
  el.innerHTML = `
    <span class="join-success-check" aria-hidden="true"></span>
    <span>${text}</span>
  `;
  clearTimeout(showChallengeJoinToast._fadeT);
  clearTimeout(showChallengeJoinToast._hideT);
  el.classList.remove("hidden", "challenge-join-toast-fade");
  showChallengeJoinToast._fadeT = setTimeout(() => {
    el.classList.add("challenge-join-toast-fade");
    showChallengeJoinToast._hideT = setTimeout(() => el.classList.add("hidden"), 400);
  }, 2600);
}

// Challenge stats use the same simple, rounded, stroke-only visual language
// as the bottom navigation. Hero and celebration emoji remain expressive
// artwork; these icons are strictly for compact data labels.
function challengeStatIconHTML(icon) {
  const drawings = {
    participants: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    total: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    duration: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
    status: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    time: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
    pace: '<path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z"/>',
    percent: '<line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    trend: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
    award: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    shuffle: '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    flame: '<path d="M12 22c4 0 7-2.8 7-7 0-3.2-2-5.6-3.5-7.2-.4 1.6-1.3 2.7-2.5 3.2.3-3-1-6-4-9 0 3.5-4 6.4-4 11.5C5 18.7 8 22 12 22z"/>',
    hash: '<line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    check: '<circle cx="12" cy="12" r="9"/><polyline points="8 12.5 11 15.5 16 9.5"/>',
    flag: '<path d="M4 22V4"/><path d="M4 4h13l-2 4 2 4H4"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  };
  return `<svg class="challenge-stat-icon challenge-stat-icon-${icon}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawings[icon] || drawings.total}</svg>`;
}

// Maps a mode-stat's numeric format to the stroke icon that best represents
// it, so every leaderboard mode (not just the default) gets a sensible glyph.
// A couple of cross-mode stats (id-keyed) get their own glyph regardless of
// their (shared, generic) "integer" format.
function modeStatIcon(metric) {
  const byId = { modifiersUsed: "shuffle", modesUsed: "layers", sessions: "duration", countriesVisited: "globe", citiesVisited: "pin" };
  if (byId[metric.id]) return byId[metric.id];
  if (metric.qualifier === "group best") return "award";
  return { integer: "total", duration: "time", seconds: "time", pace: "pace", percent: "percent", decimal: "trend", decimalPoints: "trend", pokerHand: "award" }[metric.format] || "total";
}

// Session-detail metrics reuse the leaderboard's stroke icons; the mode-
// specific ones get a glyph by id, anything else falls back by format.
const SESSION_METRIC_ICONS = {
  duration: "time", pace: "pace", rawCount: "hash",
  pulseBand: "target", pulseEndReason: "flag", pulseBreakRpm: "pace",
  cockResult: "award", cockFinalCockRpm: "pace",
  pyramidSize: "layers", pyramidCompleted: "check", ladderMaxRung: "trend",
  countdownTarget: "target", countdownBeat: "check", cardsCleared: "layers",
  pokerHandsCompleted: "hash", pokerBestHand: "award", diceRollsCleared: "hash",
  sharpshooterTargets: "target", sharpshooterLongestShot: "trend",
  hollandCircuits: "shuffle", chainOfPainCycles: "shuffle", chainOfPainPlankSeconds: "time",
  chaseFinalLead: "trend", kettlebellSets: "layers",
};
function sessionMetricIcon(metric) {
  if (SESSION_METRIC_ICONS[metric.id]) return SESSION_METRIC_ICONS[metric.id];
  if (metric.format === "boolean") return "check";
  return modeStatIcon(metric);
}

// One row per challenge, matching the Games/Roadtrip lists: icon, title,
// one meta line, and on the right either a Join pill, your progress (with a
// slim bar under the number) or, once it's over, the winner.
function challengeRowEl({ id, icon, title, meta, onOpen, onJoin, joined, status, progress, winner }) {
  const row = document.createElement("div");
  row.className = "games-row challenge-row";
  row.dataset.siblingId = id;
  row.setAttribute("role", "button");
  row.tabIndex = 0;
  row.addEventListener("click", onOpen);
  const right = status === "past"
    ? (winner ? `<span class="challenge-row-winner">🥇 ${winner}</span>` : "")
    : joined
      ? `<span class="challenge-row-right"><span class="challenge-row-progress">${progress?.text || "Joined"}</span>${progress ? challengeRowBarHTML(progress) : ""}</span>`
      : `<button type="button" class="challenge-row-join">Join</button>`;
  row.innerHTML = `
    <span class="games-row-icon is-stroke" aria-hidden="true">${icon}</span>
    <span class="games-row-info">
      <span class="games-row-title">${escapeHtml(title)}</span>
      <span class="games-row-subtitle">${meta}</span>
    </span>
    ${right}`;
  row.querySelector(".challenge-row-join")?.addEventListener("click", (e) => {
    e.stopPropagation();
    onJoin();
  });
  return row;
}

// Slim bar under the progress number — lighter than the full thermometer.
// Colored like the Home goal thermometers: reached → amber + sheen; otherwise
// green when keeping pace with the elapsed share of the window, red when
// behind. Rows without an `elapsed` fraction (PR rate, Plank window) stay amber.
function challengeRowBarHTML({ current, goal, label, elapsed, pace: paceable = true }) {
  const pct = goal > 0 ? Math.max(0, Math.min(100, (current / goal) * 100)) : 0;
  const pace = !paceable ? "" : goal > 0 && current >= goal ? "reached"
    : elapsed == null ? "" : current >= goal * elapsed ? "on-track" : "behind";
  const cls = pace === "reached" ? " thermometer-win" : pace ? ` goal-pace-${pace}` : "";
  return `<span class="challenge-row-bar" role="progressbar" aria-label="${escapeHtml(label)}" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(current, goal)}"><span class="${cls.trim()}" style="width:${pct.toFixed(1)}%"></span></span>`;
}
function windowElapsedFraction(startDate, endDate, now) {
  if (now <= startDate) return 0;
  if (now >= endDate) return 1;
  return (now - startDate) / (endDate - startDate);
}

function challengeRowTiming(status, dateLabel, dateRange, participantCount) {
  const joinedText = `${participantCount} joined`;
  return status === "past" ? `${dateRange} · ${joinedText}` : `${dateLabel} · ${joinedText}`;
}

function buildChallengeCard(c, now) {
  const status = challengeStatus(c, now);
  const participants = challengeParticipantsOf(c);
  const joined = participants.includes(state.currentUser);

  let dateLabel;
  if (status === "active") {
    const d = daysLeft(c, now);
    dateLabel = `${d} day${d === 1 ? "" : "s"} left`;
  } else if (status === "upcoming") {
    const d = daysUntilStart(c, now);
    dateLabel = `in ${d} day${d === 1 ? "" : "s"}`;
  }

  let prAchievedCount = 0;
  if (c.goalType === "pr") prAchievedCount = challengeLeaderboard(c).filter((row) => row.achieved).length;

  let winner = "";
  if (status === "past") {
    const winners = challengeWinners(c);
    if (winners.length) winner = winners.map(escapeHtml).join(" & ");
  }

  // Your progress, shown on the right (and as a thin bar) once you've joined.
  // PR shows the group's success rate; Plank has no fixed target, so it
  // shows how much of the window has elapsed.
  const isPrProgress = c.goalType === "pr";
  const isWindowProgress = c.goalType === "plankGauntlet";
  const current = isPrProgress ? challengePrProgress(prAchievedCount, participants.length)
    : isWindowProgress ? challengeWindowProgress(c, now)
    : challengeListProgress(c);
  const goal = isPrProgress || isWindowProgress ? 100 : c.goal;
  const progress = {
    current,
    goal,
    text: isPrProgress ? `${prAchievedCount}/${participants.length} PRs`
      : isWindowProgress ? `${current}%`
      : c.goalType === "streak" ? `${formatNumber(current)}/${formatNumber(goal)} days`
      : `${formatNumber(current)}/${formatNumber(goal)}`,
    label: isPrProgress ? `${prAchievedCount} of ${participants.length} participants set a new PR`
      : isWindowProgress ? `${current}% of challenge window elapsed`
      : `${formatNumber(current)} of ${formatNumber(goal)}`,
    pace: !isWindowProgress,
    elapsed: isPrProgress || isWindowProgress ? undefined : challengeWindowProgress(c, now) / 100,
  };

  return challengeRowEl({
    id: c.id,
    icon: typeIconHTML(challengeActivity(c)),
    title: c.title,
    meta: challengeRowTiming(status, dateLabel, formatChallengeDates(c, undefined, { includeYear: true }), participants.length),
    onOpen: () => openChallengeDetail(c.id),
    onJoin: () => joinChallenge(c.id),
    joined,
    status,
    progress,
    winner,
  });
}

function openChallengeDetail(id) {
  state.openChallengeId = id;
  history.replaceState(null, "", `#challenge=${id}`);
  renderChallengeDetail();
  showScreen("screen-challenge-detail");
}

// Bundles everything a share message might reference so the variations
// below can freely mix and match without recomputing anything.
function buildChallengeShareContext(c) {
  return challengeShareContext(c, challengeLeaderboard(c), {
    formatNumber,
    formatDuration: (seconds) => formatDuration(seconds * 1000),
    activityLabel: challengeActivity(c),
    groupTotal: c.goalType === "collective" ? challengeTotal(c) : undefined,
  });
}

const CHALLENGE_INVITE_MESSAGES = [
  (ctx) => `Yo, come join ${ctx.titleWithEmoji} 🎯 ${ctx.goalAmountText} by ${ctx.deadlineText}${ctx.hasLeader ? ` — ${ctx.leaderName}'s leading with ${ctx.leaderScoreText} (${ctx.leaderPct}%)` : ""}. Let's go!`,
  (ctx) => `Just jumped into ${ctx.titleWithEmoji} — you in? 💪 ${ctx.goalAmountText} by ${ctx.deadlineText}.`,
  (ctx) => ctx.exceeded
    ? `${ctx.titleWithEmoji} is live and ${ctx.leaderName} already smashed the ${ctx.goalAmountText} goal with ${ctx.leaderScoreText} (${ctx.leaderPct}%) 🔥 Go beat them before it's over!`
    : `${ctx.titleWithEmoji} is live. Get in before it's over 🔥 ${ctx.goalAmountText} by ${ctx.deadlineText}.`,
  (ctx) => ctx.hasRemaining
    ? `Boys, ${ctx.titleWithEmoji} needs you 🚀 ${ctx.remainingText} left ${ctx.urgencyPhrase}${ctx.hasLeader ? ` — don't let ${ctx.leaderName} run away with it` : ""}. Tap in before ${ctx.deadlineText}.`
    : `Boys, ${ctx.titleWithEmoji} needs you 🚀 ${ctx.hasLeader ? `${ctx.leaderName}'s out front with ${ctx.leaderScoreText} (${ctx.leaderPct}%) — ` : ""}tap in before ${ctx.deadlineText}.`,
  (ctx) => ctx.hasRemaining
    ? `${ctx.remainingText} left on ${ctx.titleWithEmoji} ${ctx.urgencyPhrase} 🏆${ctx.hasLeader ? ` Don't let ${ctx.leaderName} take the crown!` : ""}`
    : `Don't sleep on ${ctx.titleWithEmoji} 🏆 ${ctx.goalAmountText} by ${ctx.deadlineText}${ctx.hasLeader ? `, ${ctx.leaderName} leading at ${ctx.leaderPct}%` : ""}.`,
  (ctx) => ctx.exceeded
    ? `${ctx.leaderName} already crushed ${ctx.titleWithEmoji}'s goal (${ctx.leaderScoreText}, ${ctx.leaderPct}%) 😤 Go beat them before it's over!`
    : `${ctx.titleWithEmoji}: ${ctx.goalAmountText} by ${ctx.deadlineText}. Join the bonanza before it's too late 👀`,
  (ctx) => ctx.hasRemaining
    ? `⛰️ ${ctx.remainingText} left ${ctx.urgencyPhrase} on ${ctx.titleWithEmoji}${ctx.hasLeader ? ` — ${ctx.leaderName}'s wearing the crown for now` : ""}. Let's close it out, boys!`
    : `${ctx.titleWithEmoji}: ${ctx.goalAmountText} by ${ctx.deadlineText}. Join the bonanza before it's too late 👀`,
  (ctx) => `Boys, ${ctx.titleWithEmoji} is live and it needs bodies 🎯 ${ctx.goalAmountText} by ${ctx.deadlineText}${ctx.hasLeader ? `. ${ctx.leaderName}'s already out front with ${ctx.leaderScoreText} (${ctx.leaderPct}%)` : ""}. Get in here.`,
  (ctx) => ctx.exceeded
    ? `Boys, ${ctx.leaderName} already torched the goal on ${ctx.titleWithEmoji} (${ctx.leaderScoreText}, ${ctx.leaderPct}%) 🔥 Somebody go dethrone them.`
    : `${ctx.titleWithEmoji} just went live, boys 🚨 ${ctx.goalAmountText} by ${ctx.deadlineText}. Don't make me do this alone.`,
  (ctx) => ctx.hasRemaining
    ? `${ctx.remainingText} left on ${ctx.titleWithEmoji} ${ctx.urgencyPhrase} 😤${ctx.hasLeader ? ` ${ctx.leaderName}'s currently the one to beat.` : ""} Tap in.`
    : `${ctx.titleWithEmoji} is open for business 💪 ${ctx.goalAmountText} by ${ctx.deadlineText}${ctx.hasLeader ? `, ${ctx.leaderName} setting the pace at ${ctx.leaderPct}%` : ""}.`,
  (ctx) => `Group chat, ${ctx.titleWithEmoji} is happening whether you show up or not 🚀 ${ctx.goalAmountText} by ${ctx.deadlineText}${ctx.hasLeader ? ` — ${ctx.leaderName}'s leading at ${ctx.leaderPct}%` : ""}.`,
  (ctx) => ctx.exceeded
    ? `The ${ctx.titleWithEmoji} goal is dead, ${ctx.leaderName} killed it (${ctx.leaderScoreText}, ${ctx.leaderPct}%) 💀 Come avenge it.`
    : `${ctx.titleWithEmoji}: still time to get in before ${ctx.deadlineText} 👀 ${ctx.goalAmountText} on the line.`,
  (ctx) => ctx.hasRemaining
    ? `Boys, ${ctx.remainingText} left on ${ctx.titleWithEmoji} ${ctx.urgencyPhrase} 🏁${ctx.hasLeader ? ` ${ctx.leaderName} is not sharing that lead willingly.` : ""}`
    : `${ctx.titleWithEmoji} kicks off now 🏁 ${ctx.goalAmountText} by ${ctx.deadlineText}${ctx.hasLeader ? `, ${ctx.leaderName} already ${ctx.leaderPct}% in` : ""}.`,
  (ctx) => `${ctx.titleWithEmoji} needs one more body 🎯 ${ctx.goalAmountText} by ${ctx.deadlineText}${ctx.hasLeader ? `. ${ctx.leaderName}'s at ${ctx.leaderScoreText} (${ctx.leaderPct}%) and getting comfortable` : ""}. Fix that.`,
  (ctx) => ctx.exceeded
    ? `${ctx.leaderName} blew past the ${ctx.titleWithEmoji} goal already (${ctx.leaderScoreText}, ${ctx.leaderPct}%) 🚀 The rest of us look bad, come fix it.`
    : `Boys, ${ctx.titleWithEmoji} is live 💪 ${ctx.goalAmountText} due ${ctx.deadlineText}. Zero excuses.`,
  (ctx) => ctx.hasRemaining
    ? `${ctx.remainingText} standing between ${ctx.titleWithEmoji} and completion ${ctx.urgencyPhrase} 🔥${ctx.hasLeader ? ` ${ctx.leaderName}'s out front for now.` : ""}`
    : `${ctx.titleWithEmoji} is officially a thing now 🔥 ${ctx.goalAmountText} by ${ctx.deadlineText}${ctx.hasLeader ? `, ${ctx.leaderName} leading at ${ctx.leaderPct}%` : ""}.`,
  (ctx) => `Yo, ${ctx.titleWithEmoji} is happening and you're not in it yet 👀 ${ctx.goalAmountText} by ${ctx.deadlineText}${ctx.hasLeader ? ` — ${ctx.leaderName}'s currently winning` : ""}. Fix that.`,
  (ctx) => ctx.exceeded
    ? `Boys, ${ctx.leaderName} finished ${ctx.titleWithEmoji} early (${ctx.leaderScoreText}, ${ctx.leaderPct}%) 🏆 Somebody needs to make this competitive again.`
    : `${ctx.titleWithEmoji}: the clock's running 🕐 ${ctx.goalAmountText} by ${ctx.deadlineText}. Get in before it's too late.`,
  (ctx) => ctx.hasRemaining
    ? `Boys, ${ctx.remainingText} left on ${ctx.titleWithEmoji} ${ctx.urgencyPhrase} 🎯${ctx.hasLeader ? ` ${ctx.leaderName}'s wearing the crown, temporarily.` : ""}`
    : `${ctx.titleWithEmoji} just opened, boys 🎯 ${ctx.goalAmountText} by ${ctx.deadlineText}${ctx.hasLeader ? `, ${ctx.leaderName} already moving at ${ctx.leaderPct}%` : ""}.`,
];

async function shareViaSheetOrClipboard(message, url) {
  if (navigator.share) {
    try {
      await navigator.share(sharePayload("Boys Pushup Bonanza", message, url));
    } catch (e) {
      // user cancelled the share sheet — not an error
    }
    return;
  }
  try {
    await navigator.clipboard.writeText(`${message} ${url}`);
    toast("Copied to clipboard — paste it in the group chat!");
  } catch (e) {
    toast("Couldn't share automatically — copy the link manually.", 4000);
  }
}

async function shareBingoInvite(cycleId) {
  const cycle = bingoCycleById(cycleId);
  if (!cycle) return;
  const fmt = (d) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const message = `Reps Bingo is live 🧩 Blackout the 5x5 board by ${fmt(cycle.endDate)} — join the boys!`;
  const url = `${location.origin}${location.pathname}#challenge=${cycle.id}`;
  await shareViaSheetOrClipboard(message, url);
}

async function sharePokerCollectionInvite(cycleId) {
  const cycle = pokerCollectionCycleById(cycleId);
  if (!cycle) return;
  const fmt = (d) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const message = `Royal Flush Rush is live ♠️ Collect all ${POKER_SET_SIZE} winning poker hands by ${fmt(cycle.endDate)} (Royal Flush is a bonus) — join the boys!`;
  const url = `${location.origin}${location.pathname}#challenge=${cycle.id}`;
  await shareViaSheetOrClipboard(message, url);
}

async function shareChallengeInvite() {
  if (isBingoCycleId(state.openChallengeId)) {
    await shareBingoInvite(state.openChallengeId);
    return;
  }
  if (isPokerCollectionCycleId(state.openChallengeId)) {
    await sharePokerCollectionInvite(state.openChallengeId);
    return;
  }
  const c = challengeDefs.find((x) => x.id === state.openChallengeId);
  if (!c) return;
  const ctx = buildChallengeShareContext(c);
  const message = pickFrom(CHALLENGE_INVITE_MESSAGES)(ctx);
  const url = `${location.origin}${location.pathname}#challenge=${c.id}`;
  await shareViaSheetOrClipboard(message, url);
}

// Share lives as a small icon inside each detail screen's hero card (the hero
// is re-rendered, so listen on the stable body).
$("challenge-detail-body").addEventListener("click", (e) => {
  if (e.target.closest(".challenge-hero-share")) shareChallengeInvite();
});

// ------------------- leaderboard share -------------------

function ordinal(n) {
  const j = n % 10, k = n % 100;
  if (j === 1 && k !== 11) return `${n}st`;
  if (j === 2 && k !== 12) return `${n}nd`;
  if (j === 3 && k !== 13) return `${n}rd`;
  return `${n}th`;
}

const PERIOD_LABELS = { day: "today", week: "this week", month: "this month", quarter: "this quarter", year: "this year", all: "all-time" };

function computeMyDayWeekTotals() {
  const mine = indexedSessionsForUserMode(state.currentUser);
  const dayStart = periodStart("day");
  const weekStart = periodStart("week");
  const dayStartTime = dayStart.getTime();
  const weekStartTime = weekStart.getTime();
  const dayTotal = mine.filter((s) => sessionTimestamp(s) >= dayStartTime).reduce((sum, s) => sum + s.count, 0);
  const weekTotal = mine.filter((s) => sessionTimestamp(s) >= weekStartTime).reduce((sum, s) => sum + s.count, 0);
  return { dayTotal, weekTotal };
}

function computeUserPeriodStanding(period) {
  const typed = filterByLeaderboardMode(state.lastSessions);
  const start = periodStart(period);
  const startTime = start.getTime();
  const filtered = typed.filter((s) => sessionTimestamp(s) >= startTime);
  const totals = new Map();
  for (const s of filtered) totals.set(s.user, (totals.get(s.user) || 0) + s.count);
  const ranked = Array.from(totals.entries()).sort((a, b) => b[1] - a[1]);
  const myIdx = ranked.findIndex(([u]) => u === state.currentUser);
  return {
    total: totals.get(state.currentUser) || 0,
    rank: myIdx === -1 ? null : myIdx + 1,
    participants: ranked.length,
  };
}

const SHARE_MESSAGES_MY_BONANZA = [
  (ctx) => `${ctx.dayText} ${ctx.activityWord} today, ${ctx.weekText} this week 💪 Keeping the bonanza alive.`,
  (ctx) => `Today: ${ctx.dayText}. This week: ${ctx.weekText}. 🔥 Who's catching up?`,
  (ctx) => `${ctx.weekText} ${ctx.activityWord} this week and counting, ${ctx.dayText} of them today 📈`,
  (ctx) => `Put up ${ctx.dayText} ${ctx.activityWord} today 😤 ${ctx.weekText} on the week.`,
  (ctx) => `Weekly grind: ${ctx.weekText} ${ctx.activityWord} 🚀 (${ctx.dayText} today alone)`,
  (ctx) => `Day total ${ctx.dayText}, week total ${ctx.weekText} 🏆 The bonanza never sleeps.`,
  (ctx) => `My floor has a permanent dent shaped like me 🕳️ ${ctx.dayText} today, ${ctx.weekText} this week.`,
  (ctx) => `Gravity filed a restraining order 📄 ${ctx.dayText} today, ${ctx.weekText} on the week.`,
  (ctx) => `${ctx.dayText} today. ${ctx.weekText} this week. My chest has its own gravitational field 🪐`,
  (ctx) => `Doctor said "any more ${ctx.activityWord}?" I said ${ctx.weekText} this week. He left the room 🚪`,
  (ctx) => `${ctx.dayText} ${ctx.activityWord} today 🫡 ${ctx.weekText} this week. I am legally a load-bearing wall now.`,
  (ctx) => `Woke up. Assaulted the floor ${ctx.dayText} times 🥊 ${ctx.weekText} on the week. Floor pressing charges.`,
  (ctx) => `${ctx.weekText} this week 📊 My shadow has visible triceps.`,
  (ctx) => `Today's damage: ${ctx.dayText}. Weekly damage: ${ctx.weekText} 💥 Somebody check on the floorboards.`,
  (ctx) => `${ctx.dayText} today, ${ctx.weekText} this week 🧱 I have transcended the concept of "rest day."`,
  (ctx) => `Pushed the earth down ${ctx.dayText} times today 🌍 ${ctx.weekText} this week. Orbit slightly off now. My bad.`,
  (ctx) => `${ctx.weekText} ${ctx.activityWord} this week 😇 My guardian angel has started lifting too, just to keep up.`,
  (ctx) => `${ctx.dayText} today ⚡ ${ctx.weekText} this week. Mirrors are starting to feel intimidated.`,
  (ctx) => `${ctx.dayText} today, ${ctx.weekText} this week 🧾 The bonanza sends an invoice.`,
  (ctx) => `Logged ${ctx.dayText} today. ${ctx.weekText} for the week. My reflection gave me a nod of respect.`,
  (ctx) => `${ctx.weekText} ${ctx.activityWord} this week 🏗️ I am basically a construction project at this point.`,
  (ctx) => `Today: ${ctx.dayText}. Week: ${ctx.weekText}. The couch has stopped waiting for me.`,
  (ctx) => `${ctx.dayText} ${ctx.activityWord} down today, ${ctx.weekText} on the week. Somewhere a personal trainer is nervous.`,
  (ctx) => `${ctx.weekText} this week, ${ctx.dayText} of it today 📐 My form has its own zip code.`,
  (ctx) => `Put in ${ctx.dayText} today. ${ctx.weekText} for the week. The bathroom scale requested a raise.`,
  (ctx) => `${ctx.dayText} today, ${ctx.weekText} this week 🧠 My brain has started counting reps in its sleep.`,
  (ctx) => `Weekly total: ${ctx.weekText}. Today's cut: ${ctx.dayText}. The bonanza does not believe in rest days, apparently.`,
  (ctx) => `${ctx.dayText} ${ctx.activityWord} today 🎯 ${ctx.weekText} this week. My shadow is getting jacked too.`,
  (ctx) => `${ctx.weekText} on the week, ${ctx.dayText} freshly added 🧱 Building something, not sure what yet.`,
  (ctx) => `Today's number: ${ctx.dayText}. Weekly number: ${ctx.weekText}. My gym membership feels personally attacked.`,
  (ctx) => `${ctx.dayText} ${ctx.activityWord} today, ${ctx.weekText} this week 🥵 The floor and I need a mediator.`,
  (ctx) => `${ctx.weekText} this week 📈 ${ctx.dayText} of it happened before I fully woke up.`,
  (ctx) => `Racked up ${ctx.dayText} today, ${ctx.weekText} for the week. My arms have started sending group texts.`,
  (ctx) => `${ctx.dayText} today. ${ctx.weekText} this week. I am contractually obligated to keep going now.`,
  (ctx) => `${ctx.weekText} ${ctx.activityWord} this week, ${ctx.dayText} today alone 🚨 Send help, or don't, I'm having fun.`,
  (ctx) => `Today: ${ctx.dayText}. Week: ${ctx.weekText}. My chiropractor just blocked my number.`,
  (ctx) => `${ctx.dayText} ${ctx.activityWord} logged 📊 ${ctx.weekText} for the week. The bonanza is undefeated.`,
  (ctx) => `${ctx.weekText} on the books this week, ${ctx.dayText} of it fresh 🔥 My joints have filed a joint statement.`,
  (ctx) => `${ctx.dayText} today, ${ctx.weekText} this week 🫠 I have become a cautionary tale with good form.`,
  (ctx) => `Weekly damage report: ${ctx.weekText}. Today's contribution: ${ctx.dayText}. The floor keeps a diary now.`,
  (ctx) => `${ctx.dayText} ${ctx.activityWord} today 💼 ${ctx.weekText} this week. This is technically a full-time job now.`,
  (ctx) => `${ctx.weekText} this week, capped off with ${ctx.dayText} today 🧊 My cool-down never actually cools down.`,
  (ctx) => `Today's grind: ${ctx.dayText}. Weekly grind: ${ctx.weekText}. My towel has given up on drying anything.`,
  (ctx) => `${ctx.dayText} today, ${ctx.weekText} this week 🛠️ I am under renovation and slightly over budget.`,
  (ctx) => `${ctx.weekText} ${ctx.activityWord} this week 🐘 ${ctx.dayText} of it today. Never forgetting, apparently, because I keep doing this.`,
  (ctx) => `Logged ${ctx.dayText} today, ${ctx.weekText} this week 🏔️ The summit keeps moving, rudely.`,
  (ctx) => `${ctx.dayText} ${ctx.activityWord} today. ${ctx.weekText} this week. My playlist has started requesting hazard pay.`,
  (ctx) => `Today: ${ctx.dayText}. This week: ${ctx.weekText}. The bonanza does not RSVP, it just shows up.`,
  (ctx) => `${ctx.weekText} on the week, ${ctx.dayText} today 🧯 My motivation caught fire and I let it.`,
  (ctx) => `${ctx.dayText} ${ctx.activityWord} down 🧮 ${ctx.weekText} this week. My calculator needed a minute.`,
  (ctx) => `Weekly tally sits at ${ctx.weekText}, ${ctx.dayText} freshly baked in 🥧 Nothing about this is a coincidence.`,
  (ctx) => `${ctx.dayText} today, ${ctx.weekText} this week 🪤 The floor keeps setting traps and I keep walking in.`,
  (ctx) => `${ctx.weekText} ${ctx.activityWord} this week, ${ctx.dayText} of it just now 🎬 Directed, produced, and suffered by me.`,
  (ctx) => `Today's count: ${ctx.dayText}. Week's count: ${ctx.weekText}. My arms have opened a formal complaint department.`,
];

const SHARE_MESSAGES_BOYS_GENERIC = [
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} — sitting ${ctx.rankOrdinal} place 🏆`,
  (ctx) => `Currently ${ctx.rankOrdinal} on the board ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 😤`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel}, good for ${ctx.rankOrdinal} of ${ctx.participants} 📊`,
  (ctx) => `Holding ${ctx.rankOrdinal} place ${ctx.periodLabel} 🔥 ${ctx.scoreText} and climbing.`,
  (ctx) => `${ctx.rankOrdinal} place, ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🚀 Come take it from me.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} banked ${ctx.periodLabel} — ${ctx.rankOrdinal} and pushing 💪`,
  (ctx) => `${ctx.rankOrdinal} place ${ctx.periodLabel} 🪜 I can see the guy above me. He should be nervous.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} and only ${ctx.rankOrdinal}?? 😳 This leaderboard is a war crime.`,
  (ctx) => `Sitting ${ctx.rankOrdinal} of ${ctx.participants} ${ctx.periodLabel} 🥲 I'm not mad, I'm just plotting.`,
  (ctx) => `${ctx.rankOrdinal} place with ${ctx.scoreText} 🧗 Climbing this board like a raccoon up a drainpipe.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel}, ${ctx.rankOrdinal} overall 🐍 Slowly slithering up the rankings.`,
  (ctx) => `${ctx.rankOrdinal} ${ctx.periodLabel} 📈 ${ctx.scoreText} logged. The comeback arc has officially begun.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} → ${ctx.rankOrdinal} place 🫠 Someone above me is about to have a bad week.`,
  (ctx) => `${ctx.rankOrdinal} of ${ctx.participants} 🎯 ${ctx.scoreText} ${ctx.activityWord}. I've started doing reps out of spite.`,
  (ctx) => `${ctx.scoreText} ${ctx.periodLabel}, ${ctx.rankOrdinal} on the board 👀 Taking names. Mostly the ones above mine.`,
  (ctx) => `${ctx.rankOrdinal} place 🦖 ${ctx.scoreText} ${ctx.activityWord} and an unreasonable amount of rage.`,
  (ctx) => `Boys, ${ctx.rankOrdinal} place ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🏆 Whoever's above me should be nervous.`,
  (ctx) => `Boys, ${ctx.rankOrdinal} place ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 📊 The comeback arc starts now.`,
  (ctx) => `Boys, ${ctx.rankOrdinal} place ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 😤 Not settling for this spot much longer.`,
  (ctx) => `Boys, ${ctx.rankOrdinal} place ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🧗 Climbing this board one rep at a time.`,
  (ctx) => `Boys, ${ctx.rankOrdinal} place ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🎯 Taking names, mostly the ones ranked higher.`,
  (ctx) => `Boys, ${ctx.rankOrdinal} place ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🔥 This is temporary, I promise.`,
  (ctx) => `${ctx.rankOrdinal} of ${ctx.participants} ${ctx.periodLabel}, ${ctx.scoreText} ${ctx.activityWord} banked 🏆 Whoever's above me should be nervous.`,
  (ctx) => `${ctx.rankOrdinal} of ${ctx.participants} ${ctx.periodLabel}, ${ctx.scoreText} ${ctx.activityWord} banked 📊 The comeback arc starts now.`,
  (ctx) => `${ctx.rankOrdinal} of ${ctx.participants} ${ctx.periodLabel}, ${ctx.scoreText} ${ctx.activityWord} banked 😤 Not settling for this spot much longer.`,
  (ctx) => `${ctx.rankOrdinal} of ${ctx.participants} ${ctx.periodLabel}, ${ctx.scoreText} ${ctx.activityWord} banked 🧗 Climbing this board one rep at a time.`,
  (ctx) => `${ctx.rankOrdinal} of ${ctx.participants} ${ctx.periodLabel}, ${ctx.scoreText} ${ctx.activityWord} banked 🎯 Taking names, mostly the ones ranked higher.`,
  (ctx) => `${ctx.rankOrdinal} of ${ctx.participants} ${ctx.periodLabel}, ${ctx.scoreText} ${ctx.activityWord} banked 🔥 This is temporary, I promise.`,
  (ctx) => `Sitting at ${ctx.rankOrdinal} ${ctx.periodLabel} — ${ctx.scoreText} ${ctx.activityWord} so far 🏆 Whoever's above me should be nervous.`,
  (ctx) => `Sitting at ${ctx.rankOrdinal} ${ctx.periodLabel} — ${ctx.scoreText} ${ctx.activityWord} so far 📊 The comeback arc starts now.`,
  (ctx) => `Sitting at ${ctx.rankOrdinal} ${ctx.periodLabel} — ${ctx.scoreText} ${ctx.activityWord} so far 😤 Not settling for this spot much longer.`,
  (ctx) => `Sitting at ${ctx.rankOrdinal} ${ctx.periodLabel} — ${ctx.scoreText} ${ctx.activityWord} so far 🧗 Climbing this board one rep at a time.`,
  (ctx) => `Sitting at ${ctx.rankOrdinal} ${ctx.periodLabel} — ${ctx.scoreText} ${ctx.activityWord} so far 🎯 Taking names, mostly the ones ranked higher.`,
  (ctx) => `Sitting at ${ctx.rankOrdinal} ${ctx.periodLabel} — ${ctx.scoreText} ${ctx.activityWord} so far 🔥 This is temporary, I promise.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel}, currently ${ctx.rankOrdinal} 🏆 Whoever's above me should be nervous.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel}, currently ${ctx.rankOrdinal} 📊 The comeback arc starts now.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel}, currently ${ctx.rankOrdinal} 😤 Not settling for this spot much longer.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel}, currently ${ctx.rankOrdinal} 🧗 Climbing this board one rep at a time.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel}, currently ${ctx.rankOrdinal} 🎯 Taking names, mostly the ones ranked higher.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel}, currently ${ctx.rankOrdinal} 🔥 This is temporary, I promise.`,
  (ctx) => `Holding ${ctx.rankOrdinal} place ${ctx.periodLabel} with ${ctx.scoreText} 🏆 Whoever's above me should be nervous.`,
  (ctx) => `Holding ${ctx.rankOrdinal} place ${ctx.periodLabel} with ${ctx.scoreText} 📊 The comeback arc starts now.`,
  (ctx) => `Holding ${ctx.rankOrdinal} place ${ctx.periodLabel} with ${ctx.scoreText} 😤 Not settling for this spot much longer.`,
  (ctx) => `Holding ${ctx.rankOrdinal} place ${ctx.periodLabel} with ${ctx.scoreText} 🧗 Climbing this board one rep at a time.`,
  (ctx) => `Holding ${ctx.rankOrdinal} place ${ctx.periodLabel} with ${ctx.scoreText} 🎯 Taking names, mostly the ones ranked higher.`,
  (ctx) => `Holding ${ctx.rankOrdinal} place ${ctx.periodLabel} with ${ctx.scoreText} 🔥 This is temporary, I promise.`,
  (ctx) => `Boys, ${ctx.rankOrdinal} of ${ctx.participants} ${ctx.periodLabel} with ${ctx.scoreText} 🦖 unreasonable amount of rage included.`,
  (ctx) => `Boys, ${ctx.rankOrdinal} of ${ctx.participants} ${ctx.periodLabel} with ${ctx.scoreText} 🐍 slowly slithering up the rankings.`,
  (ctx) => `Boys, ${ctx.rankOrdinal} of ${ctx.participants} ${ctx.periodLabel} with ${ctx.scoreText} 🫠 someone above me is about to have a bad week.`,
  (ctx) => `Boys, ${ctx.rankOrdinal} of ${ctx.participants} ${ctx.periodLabel} with ${ctx.scoreText} 🥲 not mad, just plotting.`,
];

const SHARE_MESSAGES_BOYS_LEADING = [
  (ctx) => `Leading the pack ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 👑 Catch me if you can.`,
  (ctx) => `#1 ${ctx.periodLabel} 🥇 ${ctx.scoreText} ${ctx.activityWord} and holding the top spot.`,
  (ctx) => `Top of the board ${ctx.periodLabel} — ${ctx.scoreText} ${ctx.activityWord} 🔥 Who's coming for it?`,
  (ctx) => `👑 ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel}. I don't want to talk about it. I want to be worshipped about it.`,
  (ctx) => `#1 with ${ctx.scoreText} ${ctx.activityWord} 🗿 The rest of you are playing for second and it shows.`,
  (ctx) => `${ctx.scoreText} ${ctx.periodLabel}. First place. 🍾 I'd like to thank the floor for its continued cooperation.`,
  (ctx) => `Undisputed 🥇 ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel}. Bow. Genuinely, bow.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} and the throne ${ctx.periodLabel} 👑 Beating ${ctx.participants - 1} other guys who tried their little best.`,
  (ctx) => `Number one ${ctx.periodLabel} 🦅 ${ctx.scoreText} ${ctx.activityWord}. Freedom. Power. Slightly sore wrists.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord}, first place, zero humility 😌 ${ctx.periodLabel} belongs to me.`,
  (ctx) => `Top of the leaderboard ${ctx.periodLabel} 🏔️ ${ctx.scoreText} ${ctx.activityWord}. The air is thin up here and smells like victory.`,
  (ctx) => `Boys, #1 ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 👑 The rest of you are playing for second.`,
  (ctx) => `Boys, #1 ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🥇 Come take it from me, I'll wait.`,
  (ctx) => `Boys, #1 ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🔥 Undisputed, and I plan on staying that way.`,
  (ctx) => `Boys, #1 ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🗿 Bow, genuinely, bow.`,
  (ctx) => `Boys, #1 ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🍾 The floor deserves a thank-you speech at this point.`,
  (ctx) => `Boys, #1 ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🦅 Freedom, power, slightly sore everything.`,
  (ctx) => `Top of the board ${ctx.periodLabel} — ${ctx.scoreText} ${ctx.activityWord} 👑 The rest of you are playing for second.`,
  (ctx) => `Top of the board ${ctx.periodLabel} — ${ctx.scoreText} ${ctx.activityWord} 🥇 Come take it from me, I'll wait.`,
  (ctx) => `Top of the board ${ctx.periodLabel} — ${ctx.scoreText} ${ctx.activityWord} 🔥 Undisputed, and I plan on staying that way.`,
  (ctx) => `Top of the board ${ctx.periodLabel} — ${ctx.scoreText} ${ctx.activityWord} 🗿 Bow, genuinely, bow.`,
  (ctx) => `Top of the board ${ctx.periodLabel} — ${ctx.scoreText} ${ctx.activityWord} 🍾 The floor deserves a thank-you speech at this point.`,
  (ctx) => `Top of the board ${ctx.periodLabel} — ${ctx.scoreText} ${ctx.activityWord} 🦅 Freedom, power, slightly sore everything.`,
  (ctx) => `Leading ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 👑 The rest of you are playing for second.`,
  (ctx) => `Leading ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🥇 Come take it from me, I'll wait.`,
  (ctx) => `Leading ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🔥 Undisputed, and I plan on staying that way.`,
  (ctx) => `Leading ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🗿 Bow, genuinely, bow.`,
  (ctx) => `Leading ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🍾 The floor deserves a thank-you speech at this point.`,
  (ctx) => `Leading ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🦅 Freedom, power, slightly sore everything.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} and first place ${ctx.periodLabel} 👑 The rest of you are playing for second.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} and first place ${ctx.periodLabel} 🥇 Come take it from me, I'll wait.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} and first place ${ctx.periodLabel} 🔥 Undisputed, and I plan on staying that way.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} and first place ${ctx.periodLabel} 🗿 Bow, genuinely, bow.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} and first place ${ctx.periodLabel} 🍾 The floor deserves a thank-you speech at this point.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} and first place ${ctx.periodLabel} 🦅 Freedom, power, slightly sore everything.`,
  (ctx) => `Sitting on the throne ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 👑 The rest of you are playing for second.`,
  (ctx) => `Sitting on the throne ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🥇 Come take it from me, I'll wait.`,
  (ctx) => `Sitting on the throne ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🔥 Undisputed, and I plan on staying that way.`,
  (ctx) => `Sitting on the throne ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🗿 Bow, genuinely, bow.`,
  (ctx) => `Sitting on the throne ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🍾 The floor deserves a thank-you speech at this point.`,
  (ctx) => `Sitting on the throne ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🦅 Freedom, power, slightly sore everything.`,
  (ctx) => `Boys, first place ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 👑 and I don't plan on giving it back.`,
  (ctx) => `Boys, first place ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🥇 the rest of you can fight for second.`,
  (ctx) => `Boys, first place ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🔥 top spot, zero humility.`,
  (ctx) => `Boys, first place ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🍾 thanking the floor for its cooperation.`,
  (ctx) => `Boys, first place ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🗿 bow, I mean it.`,
  (ctx) => `Boys, first place ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🦅 the air up here smells like victory.`,
  (ctx) => `Boys, first place ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 😌 first place and completely insufferable about it.`,
  (ctx) => `Boys, first place ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 🏔️ the view from up here is incredible.`,
  (ctx) => `Boys, first place ${ctx.periodLabel} with ${ctx.scoreText} ${ctx.activityWord} 👑 catch me if you somehow can.`,
];

const SHARE_MESSAGES_BOYS_NO_RANK = [
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 💪 Get after it, boys.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} logged ${ctx.periodLabel} 🚀 The bonanza continues.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🫥 Not on the board yet. Sleeping giant behavior.`,
  (ctx) => `${ctx.scoreText} ${ctx.periodLabel} 🌱 Every empire starts somewhere. This is the somewhere.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🐌 Slow start, terrifying finish. You'll see.`,
  (ctx) => `Boys, ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 💪 Not on the board yet, but the board should be worried.`,
  (ctx) => `Boys, ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🌱 Every empire starts somewhere, this is the somewhere.`,
  (ctx) => `Boys, ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🐌 Slow start, terrifying finish, you'll see.`,
  (ctx) => `Boys, ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🚀 The bonanza continues regardless of rank.`,
  (ctx) => `Boys, ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🫥 Invisible on the leaderboard, loud in the group chat.`,
  (ctx) => `Boys, ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 😤 Building a case for myself, one rep at a time.`,
  (ctx) => `Boys, ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🔧 Under construction, please excuse the current numbers.`,
  (ctx) => `Boys, ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🕳️ Currently a rumor on this leaderboard. Not for long.`,
  (ctx) => `Boys, ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🎬 This is the origin story, not the whole movie.`,
  (ctx) => `Boys, ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🧊 Cold start, hot finish, watch this space.`,
  (ctx) => `Boys, ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🐣 Early days. The board hasn't met me yet.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} logged ${ctx.periodLabel} 💪 Not on the board yet, but the board should be worried.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} logged ${ctx.periodLabel} 🌱 Every empire starts somewhere, this is the somewhere.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} logged ${ctx.periodLabel} 🐌 Slow start, terrifying finish, you'll see.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} logged ${ctx.periodLabel} 🚀 The bonanza continues regardless of rank.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} logged ${ctx.periodLabel} 🫥 Invisible on the leaderboard, loud in the group chat.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} logged ${ctx.periodLabel} 😤 Building a case for myself, one rep at a time.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} logged ${ctx.periodLabel} 🔧 Under construction, please excuse the current numbers.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} logged ${ctx.periodLabel} 🕳️ Currently a rumor on this leaderboard. Not for long.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} logged ${ctx.periodLabel} 🎬 This is the origin story, not the whole movie.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} logged ${ctx.periodLabel} 🧊 Cold start, hot finish, watch this space.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} logged ${ctx.periodLabel} 🐣 Early days. The board hasn't met me yet.`,
  (ctx) => `Put up ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 💪 Not on the board yet, but the board should be worried.`,
  (ctx) => `Put up ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🌱 Every empire starts somewhere, this is the somewhere.`,
  (ctx) => `Put up ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🐌 Slow start, terrifying finish, you'll see.`,
  (ctx) => `Put up ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🚀 The bonanza continues regardless of rank.`,
  (ctx) => `Put up ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🫥 Invisible on the leaderboard, loud in the group chat.`,
  (ctx) => `Put up ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 😤 Building a case for myself, one rep at a time.`,
  (ctx) => `Put up ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🔧 Under construction, please excuse the current numbers.`,
  (ctx) => `Put up ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🕳️ Currently a rumor on this leaderboard. Not for long.`,
  (ctx) => `Put up ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🎬 This is the origin story, not the whole movie.`,
  (ctx) => `Put up ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🧊 Cold start, hot finish, watch this space.`,
  (ctx) => `Put up ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🐣 Early days. The board hasn't met me yet.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} banked ${ctx.periodLabel} 💪 Not on the board yet, but the board should be worried.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} banked ${ctx.periodLabel} 🌱 Every empire starts somewhere, this is the somewhere.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} banked ${ctx.periodLabel} 🐌 Slow start, terrifying finish, you'll see.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} banked ${ctx.periodLabel} 🚀 The bonanza continues regardless of rank.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} banked ${ctx.periodLabel} 🫥 Invisible on the leaderboard, loud in the group chat.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} banked ${ctx.periodLabel} 😤 Building a case for myself, one rep at a time.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} banked ${ctx.periodLabel} 🔧 Under construction, please excuse the current numbers.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} banked ${ctx.periodLabel} 🕳️ Currently a rumor on this leaderboard. Not for long.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} banked ${ctx.periodLabel} 🎬 This is the origin story, not the whole movie.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} banked ${ctx.periodLabel} 🧊 Cold start, hot finish, watch this space.`,
  (ctx) => `${ctx.scoreText} ${ctx.activityWord} banked ${ctx.periodLabel} 🐣 Early days. The board hasn't met me yet.`,
  (ctx) => `Boys, ${ctx.scoreText} ${ctx.activityWord} ${ctx.periodLabel} 🐣 early days, the board hasn't met me yet.`,
];

// Leaderboard shares previously used a bare pickFrom(), so the same line could
// come up twice in a row. Mirrors the lastShareTemplate guard used by the
// session-complete share messages.
let lastLeaderboardTemplate = null;
function pickLeaderboardTemplate(pool) {
  let template, guard = 0;
  do {
    template = pickFrom(pool);
  } while (template === lastLeaderboardTemplate && pool.length > 1 && ++guard < 10);
  lastLeaderboardTemplate = template;
  return template;
}

async function shareLeaderboardStats() {
  const isPlank = isTimedActivity(state.activityType);
  const isPulse = state.leaderboardMode === "pulse";
  const activityWord = activityLabel(state.activityType);
  const fmt = (n) => ((isPlank || isPulse) ? formatDuration(n * 1000) : formatNumber(n));

  let message;
  if (state.bonanzaMode === "mine") {
    const { dayTotal, weekTotal } = computeMyDayWeekTotals();
    const ctx = { activityWord, dayText: fmt(dayTotal), weekText: fmt(weekTotal) };
    message = pickLeaderboardTemplate(SHARE_MESSAGES_MY_BONANZA)(ctx);
  } else {
    const { total, rank, participants } = computeUserPeriodStanding(state.dashboardPeriod);
    const periodLabel = PERIOD_LABELS[state.dashboardPeriod] || "recently";
    if (rank) {
      const ctx = { activityWord, periodLabel, scoreText: fmt(total), rankOrdinal: ordinal(rank), participants };
      const pool = rank === 1 ? [...SHARE_MESSAGES_BOYS_LEADING, ...SHARE_MESSAGES_BOYS_GENERIC] : SHARE_MESSAGES_BOYS_GENERIC;
      message = pickLeaderboardTemplate(pool)(ctx);
    } else {
      message = pickLeaderboardTemplate(SHARE_MESSAGES_BOYS_NO_RANK)({ activityWord, periodLabel, scoreText: fmt(total) });
    }
  }

  // leaderboardMode uses the plural activity ids (pullups/squats/situps/
  // planks) that LEADERBOARD_MODE_OPTIONS shows, but the #mode= link and
  // EXPLORE_MODES use the singular exercise ids — translate; "all" has no
  // single mode to deep-link into, so it falls back to the bare app URL.
  const leaderboardModeToShareId = { pullups: "pullup", dips: "dip", squats: "squat", situps: "situp", planks: "plank", deadhang: "deadhang", grip: "grip" };
  const shareModeId = state.leaderboardMode === "all" ? null : (leaderboardModeToShareId[state.leaderboardMode] || state.leaderboardMode);
  const url = modeShareUrl(shareModeId);
  if (navigator.share) {
    try {
      await navigator.share(sharePayload("Boys Pushup Bonanza", message, url));
    } catch (e) {
      // user cancelled the share sheet — not an error
    }
    return;
  }
  try {
    await navigator.clipboard.writeText(`${message} ${url}`);
    toast("Copied to clipboard — paste it in the group chat!");
  } catch (e) {
    toast("Couldn't share automatically — copy your result manually.", 4000);
  }
}
$("btn-leaderboard-share").addEventListener("click", shareLeaderboardStats);

// Normally a single-color fill toward the goal. Once `current` exceeds
// `goal`, the bar's 100% becomes `current` itself, split into a green
// "goal" segment and a red "excess" segment, with a flame next to it.
// `notched` opts into the chunky-block PB styling (see setThermometerSegments)
// — only Horse's "bar to beat" meter uses it; the Challenges screen's totals
// (often in the hundreds/thousands, and sometimes percentages rather than
// reps) keep the plain continuous fill.
function buildProgressThermometer(current, goal, notched = false) {
  const model = progressThermometerModel(current, goal);
  const segCount = notched && goal > 0 ? Math.min(THERMOMETER_MAX_SEGMENTS, goal) : null;
  const notchClass = segCount ? " thermometer-track-notched" : "";
  const notchAttr = segCount ? ` style="--seg-count:${segCount}"` : "";
  if (!model.segmented) return `
    <div class="thermometer-wrap"><div class="thermometer-track${notchClass}"${notchAttr}>
      <div class="thermometer-fill${model.won ? " thermometer-win" : ""}" style="width:${model.percent}%"></div>
    </div></div>`;
  return `
    <div class="thermometer-wrap thermometer-wrap-flame">
      <div class="thermometer-track thermometer-track-segmented${notchClass}"${notchAttr}>
        <div class="thermometer-segment thermometer-segment-goal" style="width:${model.goalPercent}%"></div>
        <div class="thermometer-segment thermometer-segment-excess" style="width:${model.excessPercent}%"></div>
      </div><span class="thermometer-flame" aria-hidden="true">🔥</span>
    </div>`;
}

function renderChallengeDetail() {
  if (isBingoCycleId(state.openChallengeId)) {
    renderBingoDetail();
    return;
  }
  if (isPokerCollectionCycleId(state.openChallengeId)) {
    renderPokerCollectionDetail();
    return;
  }
  const c = challengeDefs.find((x) => x.id === state.openChallengeId);
  const body = $("challenge-detail-body");
  if (!c) {
    body.innerHTML = '<p class="leaderboard-empty">Challenge not found.</p>';
    return;
  }

  const now = new Date();
  const status = challengeStatus(c, now);
  const participants = challengeParticipantsOf(c);
  const joined = participants.includes(state.currentUser);
  const total = challengeTotal(c);
  const sessions = challengeSessions(c);
  const { startDate, endDate } = challengeWindow(c);

  const statusLabel = challengeStatusLabel(c, now);

  let html = `
    <div class="challenge-hero" style="background: linear-gradient(135deg, ${c.gradient[0]}, ${c.gradient[1]})">
      <button type="button" class="challenge-hero-share" aria-label="Share challenge"><span class="icon-share" aria-hidden="true"></span></button>
      <div class="challenge-hero-emoji is-stroke">${typeIconHTML(challengeActivity(c))}</div>
      <div class="challenge-hero-title">${escapeHtml(c.title)}</div>
      <div class="challenge-hero-tagline">${escapeHtml(c.tagline)}</div>
      <div class="challenge-hero-dates">${formatChallengeDates(c)} <span class="challenge-status-chip">${statusLabel}</span></div>
    </div>
  `;

  if (!c.createdBy && groupsOn() && activeGroup()) {
    html += `<div id="challenge-scope-select" class="segmented segmented-subtle challenge-scope-select" role="tablist">
      <button type="button" class="segment${state.challengeScopeAll ? "" : " active"}" data-challenge-scope="group">${escapeHtml(activeGroup().name)}</button>
      <button type="button" class="segment${state.challengeScopeAll ? " active" : ""}" data-challenge-scope="all">Everyone</button>
    </div>`;
  }

  if (status !== "past" && !joined) {
    html += `<button type="button" id="btn-challenge-join" class="btn btn-primary btn-large">JOIN this challenge</button>`;
  }

  if (joined) {
    const daysLeftText = status === "active"
      ? `${daysLeft(c, now)} days left`
      : status === "upcoming"
        ? `starts in ${daysUntilStart(c, now)} days`
        : "ended";
    const daysLeftLabel = `<span class="challenge-days-left">${daysLeftText}</span>`;
    if (c.goalType === "individual") {
      const mine = userChallengeTotal(c, state.currentUser);
      const pctDisplay = Math.round((mine / c.goal) * 100);
      html += `
        <div class="challenge-progress-card">
          <div class="challenge-progress-label">${formatNumber(mine)} / ${formatNumber(c.goal)} (${pctDisplay}%) · ${daysLeftLabel}</div>
          ${buildProgressThermometer(mine, c.goal)}
        </div>
      `;
    } else if (c.goalType === "collective") {
      const mine = userChallengeTotal(c, state.currentUser);
      const pctDisplay = Math.round((total / c.goal) * 100);
      html += `
        <div class="challenge-progress-card">
          <div class="challenge-progress-label">${formatNumber(total)} / ${formatNumber(c.goal)} together (${pctDisplay}%) · ${daysLeftLabel}</div>
          ${buildProgressThermometer(total, c.goal)}
          <div class="challenge-contribution">Your contribution: ${formatNumber(mine)}</div>
        </div>
      `;
    } else if (c.goalType === "pr") {
      const standing = userPrStanding(c, state.currentUser);
      if (standing.achieved) {
        html += `
          <div class="challenge-progress-card challenge-pr-achieved">
            <div class="challenge-pr-achieved-title">🎉 New PR!</div>
            <div class="challenge-pr-achieved-detail">${formatNumber(standing.bestThisWeek)} reps (was ${formatNumber(standing.baseline)}) · ${formatDateTime(standing.achievedAt)}</div>
          </div>
        `;
      } else {
        html += `
          <div class="challenge-progress-card">
            <div class="challenge-progress-label">${daysLeftLabel}</div>
            ${buildProgressThermometer(standing.bestThisWeek, standing.baseline || 1)}
          </div>
        `;
      }
    } else if (c.goalType === "plankGauntlet") {
      const mine = challengeLeaderboard(c).find((row) => row.name === state.currentUser);
      const cumulativeText = formatDuration((mine?.cumulative || 0) * 1000);
      const longestText = formatDuration((mine?.longest || 0) * 1000);
      const scoreText = formatDuration((mine?.score || 0) * 1000);
      html += `
        <div class="challenge-progress-card">
          <div class="challenge-progress-label">Cumulative: ${cumulativeText} · Longest hold: ${longestText} · Composite: ${scoreText} · ${daysLeftLabel}</div>
        </div>
      `;
    } else {
      const { best, current } = windowStreak(sessions, state.currentUser, startDate, endDate);
      const pctDisplay = Math.round((best / c.goal) * 100);
      html += `
        <div class="challenge-progress-card">
          <div class="challenge-progress-label">Current streak: ${current} day${current === 1 ? "" : "s"} · Best: ${formatNumber(best)} / ${formatNumber(c.goal)} days (${pctDisplay}%)</div>
          ${buildProgressThermometer(best, c.goal)}
        </div>
      `;
    }
  }

  // Mid-challenge, Duration and Days-left already live in the hero card's
  // countdown pill — repeating them here would just be noise, so only the 2
  // numbers that actually change day to day get their own row.
  const challengeStats = challengeOverviewStats(c, {
    participantCount: participants.length,
    total: c.goalType === "plankGauntlet" ? formatDuration(total * 1000) : total,
    now,
    totalLabel: c.goalType === "plankGauntlet" ? "Total plank time" : `Total ${challengeActivity(c)}`,
  }).map((stat) => ({ ...stat, value: typeof stat.value === "number" ? formatNumber(stat.value) : stat.value }));

  html += `
    <div class="stats-table">
      ${challengeStats.map((s) => `
        <div class="stats-table-row">
          <span class="stats-table-label">${challengeStatIconHTML(s.icon)}<span>${s.label}</span></span>
          <span class="stats-table-value">${s.value}</span>
        </div>
      `).join("")}
    </div>

    <h2 class="section-title">Leaderboard</h2>
    <div id="challenge-leaderboard-list" class="leaderboard-list"></div>

    <h2 class="section-title">Recent flexes</h2>
    <div id="challenge-recent-list" class="challenge-recent-list"></div>
  `;

  body.innerHTML = html;

  $("challenge-scope-select")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-challenge-scope]");
    if (!btn) return;
    state.challengeScopeAll = btn.dataset.challengeScope === "all";
    renderChallengeDetail();
  });
  if (status !== "past" && !joined) {
    $("btn-challenge-join").addEventListener("click", () => joinChallenge(c.id));
  }

  paintChallengeLeaderboard(c);
  paintChallengeRecent(sessions);
}

function paintChallengeLeaderboard(c) {
  const board = challengeLeaderboard(c);
  const el = $("challenge-leaderboard-list");
  el.innerHTML = "";
  if (!board.length) {
    el.innerHTML = '<p class="leaderboard-empty">No participants yet.</p>';
    return;
  }
  challengeLeaderboardRows(board, c.goalType).forEach((row) => {
    // "pr" rows spell out best-this-window vs. the record it's chasing
    // (or beat) instead of a bare total, so the number carries context on
    // its own without needing the detail card underneath.
    const scoreText = c.goalType === "pr" ? "" : c.goalType === "streak" ? `${formatNumber(row.score)} day${row.score === 1 ? "" : "s"}` : c.goalType === "plankGauntlet" ? formatDuration(row.score * 1000) : formatNumber(row.score);
    const priorHtml = row.baseline > 0 ? `<span class="leaderboard-pr-prior">(${formatNumber(row.baseline)})</span>` : `<span class="leaderboard-pr-prior">(new)</span>`;
    const totalHtml = c.goalType === "pr"
      ? `<span class="leaderboard-pr-score${row.achieved ? " is-achieved" : ""}">${formatNumber(row.bestThisWeek)}</span>${priorHtml}`
      : scoreText;
    const rowEl = document.createElement("div");
    rowEl.className = "leaderboard-row" + (row.topRank ? ` rank-${row.topRank}` : "");
    // "pr" rows show a green check for achievers instead of a numeric rank;
    // non-achievers get their own restart-at-1 numbering since achievers are
    // already visually distinct.
    const rankHtml = `<div class="leaderboard-rank${row.rankIsCheck ? " leaderboard-rank-check" : ""}">${row.displayRank}</div>`;
    rowEl.innerHTML = `
      ${rankHtml}
      ${avatarCircleHTML(avatarForUser(row.name), "1.8rem")}
      <div class="leaderboard-name">${escapeHtml(row.name)}</div>
      <div class="leaderboard-total">${totalHtml}</div>
    `;
    makeNameCompareClickable(rowEl.querySelector(".leaderboard-name"), row.name);
    el.appendChild(rowEl);
  });
}

function paintChallengeRecent(sessions) {
  const el = $("challenge-recent-list");
  const recent = recentChallengeSessions(sessions, sessionTimestamp);
  el.innerHTML = "";
  if (!recent.length) {
    el.innerHTML = '<p class="history-empty">No sessions yet.</p>';
    return;
  }
  for (const s of recent) {
    const row = document.createElement("div");
    row.className = "recent-row compare-clickable";
    row.innerHTML = `
      ${avatarCircleHTML(avatarForUser(s.user), "1.8rem")}
      <div class="recent-statement">
        <span class="recent-name">${escapeHtml(s.user)}</span> · ${escapeHtml(capitalizeFirst(sessionActivityPhrase(s).replace(/^a /, "")))} · ${shortAgoLabel(sessionTimestamp(s))}
      </div>
      <div class="recent-count-col">
        <span class="recent-count">${(s.type === "plank" || s.type === "deadhang" || s.type === "stretch") ? formatDuration(s.count * 1000) : formatNumber(s.count)}</span>
      </div>
    `;
    row.addEventListener("click", () => openSessionDetail(s, "screen-challenge-detail"));
    el.appendChild(row);
  }
}

async function joinChallenge(id) {
  if (!state.currentUser) {
    toast("Pick your name on the home screen first.");
    return;
  }
  const cached = getCachedData();
  if (!cached.challengeParticipants[id]) cached.challengeParticipants[id] = [];
  if (!cached.challengeParticipants[id].includes(state.currentUser)) {
    cached.challengeParticipants[id].push(state.currentUser);
  }
  cacheData(cached);
  let queued = false;
  try {
    await workerJoinChallenge(state.currentUser, id);
  } catch (e) {
    if (!isRetryableError(e)) {
      cached.challengeParticipants[id] = cached.challengeParticipants[id].filter((user) => user !== state.currentUser);
      cacheData(cached);
      toast("Couldn't join this challenge.", 4000);
      return;
    }
    enqueueMutation("join-challenge", { user: state.currentUser, challengeId: id }, `join-challenge:${id}:${state.currentUser}`);
    queued = true;
  }
  if (state.screen === "screen-challenge-detail") {
    toast(queued ? "Joined on this device — waiting to sync." : "You're in! 💪");
    renderChallengeDetail();
  } else {
    paintChallengeList();
    const c = challengeDefs.find((x) => x.id === id);
    if (c) showChallengeJoinToast(c, new Date());
    else if (isBingoCycleId(id)) toast(queued ? "Joined on this device — waiting to sync." : "You're in — go fill the board! 🧩");
    else if (isPokerCollectionCycleId(id)) toast(queued ? "Joined on this device — waiting to sync." : "You're in — go chase some hands! ♠️");
  }
}

// ------------------- reps bingo -------------------
//
// A recurring 14-day board challenge layered onto the Challenges module (see
// screens/bingo.js for the pure logic + design rationale). Unlike the
// curated challenges.json entries, its board is generated on the fly from
// the cycle id (deterministic, so every device draws the identical shared
// board) rather than looked up in challengeDefs — so it needs its own small
// set of render/lookup functions instead of challengeDefs.find(...).

function bingoParticipantsOf(cycleId) {
  return getCachedData().challengeParticipants[cycleId] || [];
}

// All sessions (any type/mode) logged by any of the cycle's participants
// within the cycle window — the shared pool every square/leaderboard/
// category-point calc below filters down from.
function bingoSessionsForCycle(cycle, participants) {
  const startTime = cycle.startDate.getTime();
  const endTime = cycle.endDate.getTime();
  const sessions = [];
  for (const participant of participants) {
    for (const session of indexedSessionsForUser(participant)) {
      const t = sessionTimestamp(session);
      if (t >= startTime && t <= endTime) sessions.push(session);
    }
  }
  return sessions;
}

// Reps Bingo and Royal Flush Rush share one recurring-challenge card slot,
// alternating every cycle (even cycle index = Bingo, odd = Royal Flush
// Rush) on bingo.js's shared cycleIndexForDate/cycleStartDateForIndex clock.
// One card per relevant tab: the cycle in progress for Active, the next one
// for Upcoming, the immediately-preceding one for Past (older cycles are
// still reachable by id via a share link, just not listed).
function derivedChallengeForTab(tab, now) {
  const currentIndex = cycleIndexForDate(now);
  const index = tab === "upcoming" ? currentIndex + 1 : tab === "past" ? currentIndex - 1 : currentIndex;
  const startDate = cycleStartDateForIndex(index);
  return index % 2 === 0
    ? { type: "bingo", cycle: bingoCycleFromStart(startDate) }
    : { type: "poker", cycle: pokerCollectionCycleFromStart(startDate) };
}

function buildBingoCard(cycle, now) {
  const board = generateBingoBoard(cycle.id);
  const participants = bingoParticipantsOf(cycle.id);
  const joined = participants.includes(state.currentUser);
  const status = now < cycle.startDate ? "upcoming" : now > cycle.endDate ? "past" : "active";

  let dateLabel;
  if (status === "active") {
    const d = Math.max(0, Math.ceil((cycle.endDate - now) / 86400000));
    dateLabel = `${d} day${d === 1 ? "" : "s"} left`;
  } else if (status === "upcoming") {
    const d = Math.max(0, Math.ceil((cycle.startDate - now) / 86400000));
    dateLabel = `in ${d} day${d === 1 ? "" : "s"}`;
  }

  const fmt = (d) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const dateRange = `${fmt(cycle.startDate)} – ${fmt(cycle.endDate)}`;

  let winner = "";
  if (status === "past") {
    const sessions = bingoSessionsForCycle(cycle, participants);
    const result = bingoWinners(board, participants, sessions, cycle, sessionTimestamp);
    if (result.winners.length) {
      winner = result.winners.map(escapeHtml).join(" & ");
    }
  }

  let progress = null;
  if (joined && status !== "past") {
    const sessions = bingoSessionsForCycle(cycle, participants);
    const mySquares = bingoSquaresChecked(bingoCompletionForUser(board, sessions, state.currentUser, cycle, sessionTimestamp));
    progress = { current: mySquares, goal: 25, text: `${mySquares}/25`, label: `${mySquares} of 25 squares`, elapsed: windowElapsedFraction(cycle.startDate, cycle.endDate, now) };
  }

  return challengeRowEl({
    id: cycle.id,
    icon: BINGO_GRID_ICON,
    title: "Reps Bingo",
    meta: challengeRowTiming(status, dateLabel, dateRange, participants.length),
    onOpen: () => openBingoDetail(cycle.id),
    onJoin: () => joinChallenge(cycle.id),
    joined,
    status,
    progress,
    winner,
  });
}

function openBingoDetail(cycleId) {
  state.openChallengeId = cycleId;
  history.replaceState(null, "", `#challenge=${cycleId}`);
  renderBingoDetail();
  showScreen("screen-challenge-detail");
}

// Which existing entry point re-fills a square's mode/type/modifier on the
// workout start screen. Reuses openPushupModeFromExplore (the same jump
// Explore Modes uses) for every pushup-family square, and the plain
// per-exercise workout screens for squats/situps/planks — both already
// exist and need no new navigation plumbing.
function navigateToBingoSquare(item) {
  if (!item) return; // FREE square — nothing to log
  if (item.kind === "mode") {
    openPushupModeFromExplore(item.key);
    return;
  }
  if (item.kind === "exercise") {
    if (item.key === "pushups") {
      openPushupModeFromExplore("classic");
      return;
    }
    const screenByExercise = { squats: "screen-squat-workout", situps: "screen-situp-workout", planks: "screen-plank-workout" };
    guardLeaveWorkout(() => showScreen(screenByExercise[item.key]));
    return;
  }
  if (item.kind === "modifier") {
    if (item.key === "weighted") {
      const profile = getWeightedProfile(state.currentUser);
      if (profile.bodyweightLbs) {
        profile.enabled = true;
        saveWeightedProfile(state.currentUser, profile);
      } else {
        toast("Set your bodyweight in Settings first to log weighted reps.");
      }
    }
    // "location" auto-tags on save whenever location permission is already
    // granted (see updateFromCurrentLocation) — there's no separate toggle
    // to pre-set, so it lands on the same classic pushup screen as weighted.
    openPushupModeFromExplore("classic");
  }
}

// Bingo squares use the same stroke icons as the Type/Mode pickers.
const BINGO_GRID_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M9.2 3.5v17"/><path d="M14.8 3.5v17"/><path d="M3.5 9.2h17"/><path d="M3.5 14.8h17"/></svg>';
const BINGO_FREE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z"/></svg>';
const BINGO_LOCATION_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 0 1 13 0c0 5.3-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/></svg>';
function bingoItemIconSvg(item) {
  if (item.kind === "mode") return modeIconHTML(item.key);
  if (item.kind === "exercise") return typeIconHTML(item.key);
  if (item.key === "location") return BINGO_LOCATION_ICON;
  return "";
}

function bingoCellClassAndBadge(cell) {
  if (cell.free) return { cls: " bingo-cell-free", badge: "★" };
  return { cls: cell.done ? " bingo-cell-done" : "", badge: cell.done ? "✓" : "" };
}

function buildBingoGridHTML(completedBoard) {
  const cells = completedBoard.map((cell) => {
    const { cls, badge } = bingoCellClassAndBadge(cell);
    const emoji = cell.free ? BINGO_FREE_ICON : bingoItemIconSvg(cell.item) || cell.item.emoji;
    const label = cell.free ? "FREE" : cell.item.label;
    return `
      <button type="button" class="bingo-cell${cls}" data-bingo-index="${cell.index}" aria-label="${escapeHtml(label)}${cell.done ? " (done)" : ""}">
        ${badge ? `<span class="bingo-cell-badge">${badge}</span>` : ""}
        <span class="bingo-cell-emoji">${emoji}</span>
        <span class="bingo-cell-label">${escapeHtml(label)}</span>
      </button>
    `;
  }).join("");
  return `<div class="bingo-grid">${cells}</div>`;
}

function renderBingoDetail() {
  const cycle = bingoCycleById(state.openChallengeId);
  const body = $("challenge-detail-body");
  if (!cycle) {
    body.innerHTML = '<p class="leaderboard-empty">Challenge not found.</p>';
    return;
  }

  const now = new Date();
  const status = now < cycle.startDate ? "upcoming" : now > cycle.endDate ? "past" : "active";
  const board = generateBingoBoard(cycle.id);
  const participants = bingoParticipantsOf(cycle.id);
  const joined = participants.includes(state.currentUser);
  const sessions = bingoSessionsForCycle(cycle, participants);

  const fmt = (d) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const dateRange = `${fmt(cycle.startDate)} – ${fmt(cycle.endDate)}`;
  const statusLabel = status === "active"
    ? `${Math.max(0, Math.ceil((cycle.endDate - now) / 86400000))} days left`
    : status === "upcoming"
      ? `starts in ${Math.max(0, Math.ceil((cycle.startDate - now) / 86400000))} days`
      : "Ended";

  let html = `
    <div class="challenge-hero" style="background: linear-gradient(135deg, #4a2e6b, #f2c94c)">
      <button type="button" class="challenge-hero-share" aria-label="Share challenge"><span class="icon-share" aria-hidden="true"></span></button>
      <div class="challenge-hero-emoji is-stroke">${BINGO_GRID_ICON}</div>
      <div class="challenge-hero-title">Reps Bingo</div>
      <div class="challenge-hero-tagline">One shared 25-square board every two weeks. Tap a square to go log it — blackout the whole card to be in the running.</div>
      <div class="challenge-hero-dates">${dateRange} <span class="challenge-status-chip">${statusLabel}</span></div>
    </div>
  `;

  if (status !== "past" && !joined) {
    html += `<button type="button" id="btn-challenge-join" class="btn btn-primary btn-large">JOIN this challenge</button>`;
  }

  const myCompleted = bingoCompletionForUser(board, sessions, state.currentUser, cycle, sessionTimestamp);
  if (joined) {
    const mySquares = bingoSquaresChecked(myCompleted);
    html += `
      <div class="challenge-progress-card">
        <div class="challenge-progress-label">${mySquares} / 25 squares · ${statusLabel}</div>
        ${buildProgressThermometer(mySquares, 25)}
      </div>
    `;
  }

  html += buildBingoGridHTML(joined ? myCompleted : board.map((c) => ({ ...c, done: c.free })));

  if (status === "past") {
    const result = bingoWinners(board, participants, sessions, cycle, sessionTimestamp);
    if (result.winners.length) {
      const detail = result.mode === "categoryPoints"
        ? result.winners.map((n) => `${escapeHtml(n)} (${result.categoryPoints[n]} category win${result.categoryPoints[n] === 1 ? "" : "s"})`).join(" & ")
        : result.mode === "squaresTiebreak"
          ? result.winners.map((n) => `${escapeHtml(n)} (${result.categoryPoints[n]} category win${result.categoryPoints[n] === 1 ? "" : "s"} on a squares tie)`).join(" & ")
          : result.winners.map(escapeHtml).join(" & ");
      html += `<div class="challenge-winner-line">🥇 ${detail}</div>`;
    } else {
      html += `<p class="leaderboard-empty">Nobody logged a session this cycle.</p>`;
    }
  }

  html += `
    <h2 class="section-title">Leaderboard</h2>
    <div id="challenge-leaderboard-list" class="leaderboard-list"></div>
  `;

  body.innerHTML = html;

  if (status !== "past" && !joined) {
    $("btn-challenge-join").addEventListener("click", () => joinChallenge(cycle.id));
  }

  body.querySelectorAll(".bingo-cell").forEach((btn) => {
    const index = Number(btn.dataset.bingoIndex);
    const cell = board[index];
    btn.addEventListener("click", () => navigateToBingoSquare(cell.item));
  });

  const rows = bingoLeaderboard(board, participants, sessions, cycle, sessionTimestamp);
  const el = $("challenge-leaderboard-list");
  el.innerHTML = "";
  if (!rows.length) {
    el.innerHTML = '<p class="leaderboard-empty">No participants yet.</p>';
  } else {
    rows.forEach((row, index) => {
      const rowEl = document.createElement("div");
      rowEl.className = "leaderboard-row" + (index < 3 ? ` rank-${index + 1}` : "");
      rowEl.innerHTML = `
        <div class="leaderboard-rank">${index + 1}</div>
        ${avatarCircleHTML(avatarForUser(row.name), "1.8rem")}
        <div class="leaderboard-name">${escapeHtml(row.name)}</div>
        <div class="leaderboard-total">${row.squares}/25${row.fullCard ? " ✓" : ""}</div>
      `;
      makeNameCompareClickable(rowEl.querySelector(".leaderboard-name"), row.name);
      el.appendChild(rowEl);
    });
  }
}

// ------------------- royal flush rush (poker hand collection) -------------------
//
// Shares the Bingo derived-challenge card slot, alternating cycle to cycle
// (see derivedChallengeForTab). Like Bingo, the collectible set is derived
// entirely from existing session data (each poker-mode session's
// `pokerHandRanks`) — see screens/poker-collection.js for the pure logic.

function pokerCollectionParticipantsOf(cycleId) {
  return getCachedData().challengeParticipants[cycleId] || [];
}

function pokerCollectionSessionsForCycle(cycle, participants) {
  const startTime = cycle.startDate.getTime();
  const endTime = cycle.endDate.getTime();
  const sessions = [];
  for (const participant of participants) {
    for (const session of indexedSessionsForUser(participant)) {
      const t = sessionTimestamp(session);
      if (t >= startTime && t <= endTime) sessions.push(session);
    }
  }
  return sessions;
}

function buildPokerCollectionCard(cycle, now) {
  const participants = pokerCollectionParticipantsOf(cycle.id);
  const joined = participants.includes(state.currentUser);
  const status = now < cycle.startDate ? "upcoming" : now > cycle.endDate ? "past" : "active";

  let dateLabel;
  if (status === "active") {
    const d = Math.max(0, Math.ceil((cycle.endDate - now) / 86400000));
    dateLabel = `${d} day${d === 1 ? "" : "s"} left`;
  } else if (status === "upcoming") {
    const d = Math.max(0, Math.ceil((cycle.startDate - now) / 86400000));
    dateLabel = `in ${d} day${d === 1 ? "" : "s"}`;
  }

  const fmt = (d) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const dateRange = `${fmt(cycle.startDate)} – ${fmt(cycle.endDate)}`;

  let winner = "";
  if (status === "past") {
    const sessions = pokerCollectionSessionsForCycle(cycle, participants);
    const result = pokerCollectionWinners(participants, sessions, cycle, sessionTimestamp);
    if (result.winners.length) {
      winner = result.winners.map(escapeHtml).join(" & ");
    }
  }

  let progress = null;
  if (joined && status !== "past") {
    const sessions = pokerCollectionSessionsForCycle(cycle, participants);
    const rows = pokerCollectionRowsForUser(sessions, state.currentUser, cycle, sessionTimestamp);
    const myHands = pokerCollectionHandsCollected(rows);
    progress = { current: myHands, goal: POKER_SET_SIZE, text: `${myHands}/${POKER_SET_SIZE}`, label: `${myHands} of ${POKER_SET_SIZE} hands`, elapsed: windowElapsedFraction(cycle.startDate, cycle.endDate, now) };
  }

  return challengeRowEl({
    id: cycle.id,
    icon: modeIconHTML("poker"),
    title: "Royal Flush Rush",
    meta: challengeRowTiming(status, dateLabel, dateRange, participants.length),
    onOpen: () => openPokerCollectionDetail(cycle.id),
    onJoin: () => joinChallenge(cycle.id),
    joined,
    status,
    progress,
    winner,
  });
}

function openPokerCollectionDetail(cycleId) {
  state.openChallengeId = cycleId;
  history.replaceState(null, "", `#challenge=${cycleId}`);
  renderPokerCollectionDetail();
  showScreen("screen-challenge-detail");
}

// Tapping a hand row jumps to Poker mode — same "reuse the existing
// entry point" approach as navigateToBingoSquare.
function navigateToPokerHandRow() {
  openPushupModeFromExplore("poker");
}

function pokerHandRowHTML(row) {
  const cardsHTML = row.cards.map((c) => `<div class="poker-hand-mini-card" style="background-image:url('${cardImageUrl(c)}')" aria-hidden="true"></div>`).join("");
  return `
    <button type="button" class="poker-hand-row${row.done ? " poker-hand-row-done" : " poker-hand-row-empty"}">
      <div class="poker-hand-mini-cards">${cardsHTML}</div>
      <div class="poker-hand-info">
        <div class="poker-hand-name">${escapeHtml(row.label)}${row.bonus ? ' <span class="poker-hand-bonus">Bonus</span>' : ""}</div>
        <div class="poker-hand-count">${row.count === 0 ? "Not yet" : `${row.count}×`}</div>
      </div>
    </button>
  `;
}

// Settings > Poker collection: lifetime showcase of every winning hand as a
// 2-col binder of fanned example cards, each with an overlaid ×N badge.
function paintPokerShowcase() {
  const { rows, collected, handsPlayed } = pokerLifetimeCollection(indexedSessionsForUser(state.currentUser), state.currentUser, sessionTimestamp);
  $("poker-showcase-summary").textContent = `${collected} of ${rows.length} hands collected · ${handsPlayed} hand${handsPlayed === 1 ? "" : "s"} played`;
  $("poker-showcase-grid").innerHTML = rows.map((row) => {
    const mid = (row.cards.length - 1) / 2;
    const cardsHTML = row.cards.map((c, i) => `<div class="poker-showcase-card${i >= POKER_HAND_KEY_CARDS[row.rank] ? " poker-showcase-card-kicker" : ""}" style="--i:${i - mid};background-image:url('${cardImageUrl(c)}')"></div>`).join("");
    return `
      <button type="button" class="poker-showcase-tile${row.done ? "" : " poker-showcase-tile-empty"}${row.bonus ? " poker-showcase-tile-royal" : ""}">
        <div class="poker-showcase-fan" aria-hidden="true">${cardsHTML}</div>
        <div class="poker-showcase-count">×${row.count}</div>
        <div class="poker-showcase-name">${escapeHtml(row.label)}</div>
      </button>
    `;
  }).join("");
  $("poker-showcase-grid").querySelectorAll(".poker-showcase-tile").forEach((btn) => btn.addEventListener("click", navigateToPokerHandRow));
}

$("btn-open-poker-showcase").addEventListener("click", () => {
  showScreen("screen-poker-showcase");
  paintPokerShowcase();
});
$("btn-poker-showcase-back").addEventListener("click", () => showScreen("screen-settings"));

function buildPokerHandRowsHTML(rows) {
  return `<div class="poker-hand-list">${rows.map(pokerHandRowHTML).join("")}</div>`;
}

function renderPokerCollectionDetail() {
  const cycle = pokerCollectionCycleById(state.openChallengeId);
  const body = $("challenge-detail-body");
  if (!cycle) {
    body.innerHTML = '<p class="leaderboard-empty">Challenge not found.</p>';
    return;
  }

  const now = new Date();
  const status = now < cycle.startDate ? "upcoming" : now > cycle.endDate ? "past" : "active";
  const participants = pokerCollectionParticipantsOf(cycle.id);
  const joined = participants.includes(state.currentUser);
  const sessions = pokerCollectionSessionsForCycle(cycle, participants);

  const fmt = (d) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const dateRange = `${fmt(cycle.startDate)} – ${fmt(cycle.endDate)}`;
  const statusLabel = status === "active"
    ? `${Math.max(0, Math.ceil((cycle.endDate - now) / 86400000))} days left`
    : status === "upcoming"
      ? `starts in ${Math.max(0, Math.ceil((cycle.startDate - now) / 86400000))} days`
      : "Ended";

  let html = `
    <div class="challenge-hero" style="background: linear-gradient(135deg, #2e6b4a, #f2c94c)">
      <button type="button" class="challenge-hero-share" aria-label="Share challenge"><span class="icon-share" aria-hidden="true"></span></button>
      <div class="challenge-hero-emoji is-stroke">${modeIconHTML("poker")}</div>
      <div class="challenge-hero-title">Royal Flush Rush</div>
      <div class="challenge-hero-tagline">Collect all ${POKER_SET_SIZE} winning hands, Pair to Straight Flush, in Poker mode before the cycle ends. A Royal Flush is a bonus that wins ties. Tap a hand to go chase it.</div>
      <div class="challenge-hero-dates">${dateRange} <span class="challenge-status-chip">${statusLabel}</span></div>
    </div>
  `;

  if (status !== "past" && !joined) {
    html += `<button type="button" id="btn-challenge-join" class="btn btn-primary btn-large">JOIN this challenge</button>`;
  }

  const myRows = joined
    ? pokerCollectionRowsForUser(sessions, state.currentUser, cycle, sessionTimestamp)
    : POKER_COLLECTION_RANKS.map((rank) => ({ rank, label: POKER_HANDS[rank], cards: POKER_HAND_EXAMPLES[rank], count: 0, done: false, bonus: rank === POKER_BONUS_RANK }));

  if (joined) {
    const myHands = pokerCollectionHandsCollected(myRows);
    html += `
      <div class="challenge-progress-card">
        <div class="challenge-progress-label">${myHands} / ${POKER_SET_SIZE} hands${pokerCollectionHasBonus(myRows) ? " + Royal Flush bonus" : ""} · ${statusLabel}</div>
        ${buildProgressThermometer(myHands, POKER_SET_SIZE)}
      </div>
    `;
  }

  html += buildPokerHandRowsHTML(myRows);

  if (status === "past") {
    const result = pokerCollectionWinners(participants, sessions, cycle, sessionTimestamp);
    if (result.winners.length) {
      const detail = result.mode === "premium" || result.mode === "handsTiebreak"
        ? result.winners.map((n) => `${escapeHtml(n)} (${result.premium[n]} premium hand${result.premium[n] === 1 ? "" : "s"})`).join(" & ")
        : result.winners.map(escapeHtml).join(" & ");
      html += `<div class="challenge-winner-line">🥇 ${detail}</div>`;
    } else {
      html += `<p class="leaderboard-empty">Nobody logged a poker session this cycle.</p>`;
    }
  }

  html += `
    <h2 class="section-title">Leaderboard</h2>
    <div id="challenge-leaderboard-list" class="leaderboard-list"></div>
  `;

  body.innerHTML = html;

  if (status !== "past" && !joined) {
    $("btn-challenge-join").addEventListener("click", () => joinChallenge(cycle.id));
  }

  body.querySelectorAll(".poker-hand-row").forEach((btn) => btn.addEventListener("click", navigateToPokerHandRow));

  const rows = pokerCollectionLeaderboard(participants, sessions, cycle, sessionTimestamp);
  const el = $("challenge-leaderboard-list");
  el.innerHTML = "";
  if (!rows.length) {
    el.innerHTML = '<p class="leaderboard-empty">No participants yet.</p>';
  } else {
    rows.forEach((row, index) => {
      const rowEl = document.createElement("div");
      rowEl.className = "leaderboard-row" + (index < 3 ? ` rank-${index + 1}` : "");
      rowEl.innerHTML = `
        <div class="leaderboard-rank">${index + 1}</div>
        ${avatarCircleHTML(avatarForUser(row.name), "1.8rem")}
        <div class="leaderboard-name">${escapeHtml(row.name)}</div>
        <div class="leaderboard-total">${row.hands}/${POKER_SET_SIZE}${row.fullSet ? " ✓" : ""}${row.bonus ? " + Royal" : ""}</div>
      `;
      makeNameCompareClickable(rowEl.querySelector(".leaderboard-name"), row.name);
      el.appendChild(rowEl);
    });
  }
}

$("challenge-tab-select").addEventListener("click", (e) => {
  const btn = e.target.closest(".segment");
  if (!btn) return;
  document.querySelectorAll("#challenge-tab-select .segment").forEach((s) => s.classList.remove("active"));
  btn.classList.add("active");
  state.challengeTab = btn.dataset.ctab;
  paintChallengeList();
});

$("btn-challenge-back").addEventListener("click", () => {
  history.replaceState(null, "", location.pathname + location.search);
  showScreen("screen-challenges");
});

// ------------------- create challenge -------------------

function openCreateChallenge() {
  const select = $("create-emoji");
  select.innerHTML = CHALLENGE_ICONS.map((e) => `<option value="${e}">${e}</option>`).join("");
  $("create-title").value = "";
  $("create-tagline").value = "";
  $("create-goal").value = "";
  state.createGoalType = "individual";
  document.querySelectorAll("#create-goal-type .segment").forEach((s, i) => s.classList.toggle("active", i === 0));
  state.createVisibility = activeGroup() ? "group" : "public";
  renderCreateVisibility();

  const today = new Date();
  const inTwoWeeks = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000);
  const fmt = (d) => d.toISOString().slice(0, 10);
  $("create-start").value = fmt(today);
  $("create-end").value = fmt(inTwoWeeks);

  showScreen("screen-challenge-create");
}

$("btn-challenge-create").addEventListener("click", () => {
  if (!state.currentUser) {
    toast("Pick your name on the home screen first.");
    return;
  }
  openCreateChallenge();
});
$("btn-create-back").addEventListener("click", () => showScreen("screen-challenges"));

function renderCreateVisibility() {
  $("create-visibility-section").classList.toggle("hidden", !groupsOn());
  // "Group" now means visibility — the shared-goal type reads as Team instead.
  document.querySelector('#create-goal-type [data-goaltype="collective"]').textContent = groupsOn() ? "Team" : "Group";
  const group = activeGroup();
  $("create-visibility-group").disabled = !group;
  document.querySelectorAll("#create-visibility .segment").forEach((s) => s.classList.toggle("active", s.dataset.visibility === state.createVisibility));
  $("create-visibility-note").textContent = state.createVisibility === "personal"
    ? "Only you can see and join it."
    : state.createVisibility === "group"
      ? `Only ${group?.name || "your group"} can see and join it.`
      : "Anyone on the app can see and join it.";
}

$("create-visibility").addEventListener("click", (e) => {
  const btn = e.target.closest(".segment");
  if (!btn || btn.disabled) return;
  state.createVisibility = btn.dataset.visibility;
  renderCreateVisibility();
});

$("create-goal-type").addEventListener("click", (e) => {
  const btn = e.target.closest(".segment");
  if (!btn) return;
  document.querySelectorAll("#create-goal-type .segment").forEach((s) => s.classList.remove("active"));
  btn.classList.add("active");
  state.createGoalType = btn.dataset.goaltype;
});

$("create-challenge-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = $("create-title").value.trim();
  const tagline = $("create-tagline").value.trim();
  const emoji = $("create-emoji").value;
  const goal = Math.floor(Number($("create-goal").value));
  const start = $("create-start").value;
  const end = $("create-end").value;

  if (!title || !tagline || !goal || goal <= 0) {
    toast("Fill in a title, description, and goal.");
    return;
  }
  if (!start || !end || new Date(end) < new Date(start)) {
    toast("End date must be on or after the start date.");
    return;
  }

  const challenge = {
    id: `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    tagline,
    emoji,
    goalType: state.createGoalType,
    goal,
    start,
    end,
    gradient: gradientForIcon(emoji),
    createdBy: state.currentUser,
    ...(groupsOn() ? {
      visibility: state.createVisibility,
      groupId: state.createVisibility === "group" ? activeGroupId() : null,
    } : {}),
  };

  const submitBtn = e.target.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  try {
    let savedChallenge = challenge;
    let queued = false;
    try {
      const res = await workerCreateChallenge(challenge);
      savedChallenge = res.challenge;
    } catch (err) {
      if (!isRetryableError(err)) throw err;
      enqueueMutation("create-challenge", challenge, `create-challenge:${challenge.id}`);
      queued = true;
    }
    const cached = getCachedData();
    if (!cached.customChallenges.some((item) => item.id === savedChallenge.id)) cached.customChallenges.push(savedChallenge);
    cacheData(cached);
    toast(queued ? "Challenge saved on this device — waiting to sync." : "Challenge created!");
    await renderChallengesScreen();
    showScreen("screen-challenges");
  } catch (err) {
    toast("Couldn't create the challenge — check your connection.", 4000);
  } finally {
    submitBtn.disabled = false;
  }
});

// ------------------- workout screen: camera + face detection -------------------

async function acquireWakeLock() {
  if (!("wakeLock" in navigator)) {
    toast("Screen auto-lock can't be prevented on this browser — disable auto-lock in Settings if the screen dims.", 4500);
    return;
  }
  try {
    state.wakeLock = await navigator.wakeLock.request("screen");
    state.wakeLock.addEventListener("release", () => { state.wakeLock = null; });
  } catch (e) {
    toast("Couldn't keep the screen awake automatically.", 3500);
  }
}

async function releaseWakeLock() {
  if (state.wakeLock) {
    try { await state.wakeLock.release(); } catch (e) { /* ignore */ }
    state.wakeLock = null;
  }
}

document.addEventListener("visibilitychange", async () => {
  if (document.visibilityState === "visible" && state.workoutActive && !state.wakeLock) {
    await acquireWakeLock();
  }
});

function resetRepState() {
  repState.counter = createRepCounter({ down: getThresholdDown(), up: getThresholdUp() });
  repState.phase = "up";
  repState.count = 0;
  repState.smoothedRatio = null;
  repState.lastSeenAt = performance.now();
  repState.lastRepSpokenAt = 0;
  repState.paused = false;
  repState.lastCheerAtCount = 0;
  repState.recordBroken = false;
  repState.ladderRecordSpoken = false;
  repState.ghostActive = state.pushupMode === "classic" && ghostModeEnabled() && !!state.pushupLast;
  repState.ghostPassed = false;
  repState.nextGhostCueAt = nextGhostCueAt(0, "reps");
  repState.trace = [];
  $("pushup-ghost-transition").classList.remove("playing");
  $("rep-count").textContent = "0";
  updateHighscoreMessage(0);
  updateThermometer(0);
  hideStatusBanner();
}

// Keep detection active when the preview is disabled, but clip the complete
// visual out of layout instead of replacing it with a status tile.
function applyCameraPreviewSetting() {
  const show = state.pushupMode !== "chase" && (state.pushupMode === "zen" || localStorage.getItem(LS.showCameraPreview) === "1");
  document.querySelector(".camera-wrap").classList.toggle("preview-hidden", !show);
}

// Share pools carry tone ratings (share-tone.js); everything else passes
// through untouched.
function pickFrom(arr) {
  return arr.tones ? pickToned(arr) : arr[Math.floor(Math.random() * arr.length)];
}

// Chance of a random cheer, as a function of progress toward personal best
// (0..1+). Low and steady in the first half, then ramps up so cheers land
// more and more often as the record gets close.
function cheerProbability(fraction) {
  const f = Math.max(0, fraction);
  if (f < 0.5) return 0.07;
  return 0.15 + Math.min(1.3, f - 0.5) * 0.5;
}

// Returns a random encouragement line, more likely (and more often) the
// closer `count` is to the user's personal best — else null. A small
// cooldown (in reps) keeps cheers from clustering back-to-back.
function maybeEncourage(count) {
  if (!state.highScore || state.highScore <= 1) return null;
  if (count - repState.lastCheerAtCount < 3) return null;
  if (Math.random() < cheerProbability(count / state.highScore)) {
    repState.lastCheerAtCount = count;
    return pickFrom(ENCOURAGE_LINES);
  }
  return null;
}

// Chunky-segment count for a personal-best bar: one block per rep below the
// cap, capped above it so a high goal still reads as a handful of big
// blocks instead of illegible hairlines (see .thermometer-track-notched).
const THERMOMETER_MAX_SEGMENTS = 12;
function setThermometerSegments(fillEl, goal) {
  const segments = goal > 0 ? Math.min(THERMOMETER_MAX_SEGMENTS, goal) : 1;
  fillEl.parentElement.style.setProperty("--seg-count", segments);
}

function updateThermometer(count) {
  const wrap = $("thermometer-wrap");
  // Rep updates run this after every detection, so honor the centralized HUD
  // visibility rule here as well as during initial screen setup. Otherwise
  // Horse's hidden personal-best meter reappears after rep one beneath its
  // opponent-overtake meter.
  const hud = workoutHudModel(state.pushupMode, state.highScore);
  if (hud.hideThermometer) {
    wrap.classList.add("hidden");
    return;
  }
  // Countdown mode fills toward the countdown target (PR+1); Classic and
  // Cards both fill toward the plain high score, same as always.
  const inGhostPhase = pushupInGhostPhase();
  const goal = state.pushupMode === "countdown"
    ? state.countdownTarget
    : inGhostPhase
      ? state.pushupLast
      : state.highScore;
  if (!goal) {
    wrap.classList.add("hidden");
    return;
  }
  wrap.classList.remove("hidden");
  const fill = $("thermometer-fill");
  const pct = Math.min(100, Math.round((count / goal) * 100));
  fill.style.width = `${pct}%`;
  fill.classList.toggle("thermometer-ghost", inGhostPhase);
  fill.classList.toggle("thermometer-win", !inGhostPhase && count > goal);
  setThermometerSegments(fill, goal);
}

// Horse's live-count meter tracks the bar to beat (game.target), not the
// player's own personal best — reuses the same goal/excess thermometer as
// the Challenges detail screen (see buildProgressThermometer) so clearing
// the bar reads the same "exceeded the goal" way everywhere else in the app.
function updateHorseMeter(count) {
  const meter = $("horse-meter");
  const target = state.horseGame?.target;
  if (target == null) {
    meter.classList.add("hidden");
    return;
  }
  meter.classList.remove("hidden");
  meter.innerHTML = buildProgressThermometer(count, target, true);
}

// Tug of War's live-burst meter — same rope bar and pulsing-chevron
// animation as the match/summary screens (see .tow-rope-live in style.css),
// projected forward by this burst's not-yet-submitted count so the rope
// visibly creeps toward the current player's own side as they count reps.
function updateTowRopeMeter(count) {
  const wrap = $("tow-rope-meter-wrap");
  const game = state.towGame;
  const team = game ? towTeamOfPlayer(game, state.currentUser) : null;
  if (!game || !team) {
    wrap.classList.add("hidden");
    return;
  }
  wrap.classList.remove("hidden");
  const projected = { ...game, scores: { ...game.scores, [team]: game.scores[team] + count } };
  renderTowRopeInto("tow-rope-meter-fill", "tow-rope-meter-chevron", projected);
}

function getHighScore(name) {
  // Pulse's `count` is seconds held in band, not reps — it has to be
  // excluded here or a long Pulse run could masquerade as a huge Classic
  // rep PR and corrupt the thermometer/countdown-target/record-line logic
  // for every other pushup mode (see getPulseBest for Pulse's own record).
  return bestFor(indexedSessionsForUser(name, "pushups"), name, (s) => s.mode !== "pulse");
}

function renderSessionProgression(session) {
  const model = progressionChartModel(session);
  const chart = $("session-detail-progression");
  const unavailable = $("session-detail-progression-unavailable");
  // No meaningful progression → no chart and no placeholder either.
  unavailable.classList.add("hidden");
  if (!model.available) {
    chart.classList.add("hidden");
    return;
  }
  chart.classList.remove("hidden");
  chart.setAttribute("aria-label", model.title);
  // Single-series charts need no legend — the bars are the session's own unit.
  const legend = $("session-progression-legend");
  legend.classList.toggle("hidden", model.series.length < 2);
  legend.innerHTML = model.series.length < 2 ? "" : model.series.map((series) => `
    <span class="progression-legend-item"><span class="progression-swatch progression-${series.id}"></span>${escapeHtml(series.label)}</span>
  `).join("");

  const stride = Math.max(1, Math.ceil(model.buckets.length / 6));
  const band = model.band && Number.isFinite(Number(model.band.low)) && Number.isFinite(Number(model.band.high))
    ? `<div class="progression-target-band" style="--band-bottom:${(model.band.low / model.max) * 100}%;--band-height:${((model.band.high - model.band.low) / model.max) * 100}%"><span>Target band</span></div>`
    : "";
  const bars = model.buckets.map((bucket, index) => {
    const detail = model.kind === "holland"
      ? model.series.map((series, seriesIndex) => `${bucket.values[seriesIndex]} ${series.label.toLowerCase()}`).join(" · ")
      : model.kind === "pulse" ? `${bucket.total} rpm · ${bucket.rawReps} rep${bucket.rawReps === 1 ? "" : "s"}`
        : `${bucket.total} ${model.unit}`;
    const label = `${bucket.startLabel}–${bucket.endLabel}: ${detail}`;
    const stackHeight = Math.max(0, Math.min(100, bucket.total / model.max * 100));
    const segments = bucket.values.map((value, seriesIndex) => {
      const segmentHeight = bucket.total > 0 ? value / bucket.total * 100 : 0;
      return `<span class="progression-segment progression-${model.series[seriesIndex].id}" style="height:${segmentHeight}%"></span>`;
    }).join("");
    const tick = index % stride === 0 || index === model.buckets.length - 1
      ? `<span class="progression-time-tick">${bucket.startLabel}</span>` : "";
    return `<div class="progression-bar-column" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}">
      <div class="progression-bar-track"><div class="progression-bar-stack" style="height:${stackHeight}%">${segments}</div><span class="progression-bar-total" style="bottom:${stackHeight}%">${bucket.total}</span></div>${tick}
    </div>`;
  }).join("");
  $("session-progression-plot").innerHTML = `
    ${band}
    <div class="progression-bars" style="--progression-columns:${model.buckets.length}">${bars}</div>
  `;
}

// Most recent pushup result, excluding Pulse because its count is elapsed
// seconds rather than reps. Holland's projected pushups remain eligible just
// like they are for the standard pushup best and aggregate totals.
function getPushupLast(name) {
  const sessions = indexedSessionsForUser(name, "pushups")
    .filter((s) => s.user === name && s.mode !== "pulse");
  if (!sessions.length) return 0;
  const latest = sessions.reduce((a, b) => (sessionTimestamp(b) > sessionTimestamp(a) ? b : a));
  return latest.count || 0;
}

// Ladder's own record: the highest rung ever fully cleared, across all past
// Ladder sessions — parallel to getHighScore, but keyed on the explicit
// ladderMaxRung field each Ladder session saves (see completeWorkout).
function getLadderBestRung(name) {
  return bestFor(indexedSessionsForUser(name, "pushups"), name, (s) => s.mode === "ladder", "ladderMaxRung");
}

function getDeadhangBest(name) {
  return bestFor(indexedSessionsForUser(name, "deadhang"), name, () => true);
}

function getDeadhangLast(name) {
  const sessions = indexedSessionsForUser(name, "deadhang").filter((s) => s.user === name);
  if (!sessions.length) return 0;
  const latest = sessions.reduce((a, b) => (sessionTimestamp(b) > sessionTimestamp(a) ? b : a));
  return latest.count || 0;
}

function getPlankBest(name) {
  return bestFor(indexedSessionsForUser(name, "planks"), name, () => true);
}

// Most recent plank session's duration, regardless of how it compares to
// the best — the "ghost" the active session races before switching to
// racing the best (see startPlank).
function getPlankLast(name) {
  const sessions = indexedSessionsForUser(name, "planks").filter((s) => s.user === name);
  if (!sessions.length) return 0;
  const latest = sessions.reduce((a, b) => (sessionTimestamp(b) > sessionTimestamp(a) ? b : a));
  return latest.count || 0;
}

function getSquatBest(name) {
  return bestFor(indexedSessionsForUser(name, "squats"), name, () => true);
}

// Most recent squat session's rep count, regardless of how it compares to
// the best — the "ghost" the active session races before switching to
// racing the best (see beginSquatCounting).
function getSquatLast(name) {
  const sessions = indexedSessionsForUser(name, "squats").filter((s) => s.user === name);
  if (!sessions.length) return 0;
  const latest = sessions.reduce((a, b) => (sessionTimestamp(b) > sessionTimestamp(a) ? b : a));
  return latest.count || 0;
}

function getPullupBest(name) {
  return bestFor(indexedSessionsForUser(name, "pullups"), name, () => true);
}

function getDipBest(name) {
  return bestFor(indexedSessionsForUser(name, "dips"), name, () => true);
}

function getDipLast(name) {
  const sessions = indexedSessionsForUser(name, "dips").filter((s) => s.user === name);
  if (!sessions.length) return 0;
  const latest = sessions.reduce((a, b) => (sessionTimestamp(b) > sessionTimestamp(a) ? b : a));
  return latest.count || 0;
}

// Most recent pull-up session's rep count — see getSquatLast.
function getPullupLast(name) {
  const sessions = indexedSessionsForUser(name, "pullups").filter((s) => s.user === name);
  if (!sessions.length) return 0;
  const latest = sessions.reduce((a, b) => (sessionTimestamp(b) > sessionTimestamp(a) ? b : a));
  return latest.count || 0;
}

function getHollandBest(name) {
  return bestFor(indexedSessionsForUser(name, "holland"), name, () => true, "hollandCycles");
}

function getChainOfPainBest(name) {
  return bestFor(indexedSessionsForUser(name, "chainofpain"), name, () => true, "chainOfPainCycles");
}

function getSitupBest(name) {
  return bestFor(indexedSessionsForUser(name, "situps"), name, () => true);
}

// Most recent crunch session's rep count — see getSquatLast.
function getSitupLast(name) {
  const sessions = indexedSessionsForUser(name, "situps").filter((s) => s.user === name);
  if (!sessions.length) return 0;
  const latest = sessions.reduce((a, b) => (sessionTimestamp(b) > sessionTimestamp(a) ? b : a));
  return latest.count || 0;
}

// Pulse's band comes from the boy's own Classic pushup history — most
// recent first, so pulseValidHistoryRpms (modes/pulse.js) can just take the
// first N with usable duration data. Classic sessions carry no `type` and
// no `mode` (see pulseIsClassicSession), so this is every pushup session,
// not a narrower "pushups" + mode filter — modes/pulse.js does that filtering.
function pulseHistorySessionsForUser(name) {
  return indexedSessionsForUser(name, "pushups")
    .filter((s) => s.user === name)
    .sort((a, b) => sessionTimestamp(b) - sessionTimestamp(a));
}

// count is seconds held in band for Pulse (Plank's overload), so this is a
// straight bestFor on the default "count" field, scoped to mode === "pulse".
function getPulseBest(name) {
  return bestFor(indexedSessionsForUser(name, "pushups"), name, (s) => s.mode === "pulse");
}

// The actual best Pulse session (not just its value), for the setup
// screen's "Best run · 4:06 on 14 Aug" readout.
function getPulseBestSession(name) {
  const sessions = indexedSessionsForUser(name, "pushups").filter((s) => s.user === name && s.mode === "pulse");
  if (!sessions.length) return null;
  return sessions.reduce((a, b) => ((b.count || 0) > (a.count || 0) ? b : a));
}

// Cock Mode's own record: total wins/losses plus the current streak (wins
// in a row counting back from the most recent session, broken by any loss).
// Leaderboard ranks on total wins — see docs/cock-mode-plan.md.
function cockSessionsForUser(name) {
  return indexedSessionsForUser(name, "pushups")
    .filter((s) => s.user === name && s.mode === "cock")
    .sort((a, b) => sessionTimestamp(b) - sessionTimestamp(a));
}

function getCockRecord(name) {
  const sessions = cockSessionsForUser(name);
  let wins = 0, losses = 0, streak = 0, streakBroken = false;
  for (const s of sessions) {
    if (s.cockResult === "win") {
      wins += 1;
      if (!streakBroken) streak += 1;
    } else if (s.cockResult === "loss") {
      losses += 1;
      streakBroken = true;
    }
  }
  return { wins, losses, streak };
}

function pushupInGhostPhase() {
  return repState.ghostActive && !repState.ghostPassed;
}

function updateHighscoreMessage(count) {
  const el = $("highscore-message");
  const inGhostPhase = pushupInGhostPhase();
  el.classList.toggle("ghost-message", inGhostPhase);
  const enabled = localStorage.getItem(LS.showHighscore) !== "0";
  const target = inGhostPhase ? state.pushupLast : state.highScore;
  if ((!inGhostPhase && !enabled) || !target) {
    el.textContent = "";
    return;
  }
  const remaining = target - count;
  if (inGhostPhase) {
    el.textContent = remaining > 0
      ? `${remaining} pushup${remaining === 1 ? "" : "s"} behind your ghost 👻`
      : "Tied your ghost — don't let it catch up! 👻";
    return;
  }
  if (remaining > 0) {
    el.textContent = `${remaining} pushup${remaining === 1 ? "" : "s"} away from your high score!`;
  } else if (remaining === 0) {
    el.textContent = "Tied your high score — one more!";
  } else {
    el.textContent = "New high score! 🔥";
  }
}

function hideStatusBanner() { $("status-banner").classList.add("hidden"); }
function showStatusBanner(text) {
  $("status-banner").textContent = text;
  $("status-banner").classList.remove("hidden");
  announce(text);
}

function updateFaceBox(bbox) {
  const video = $("camera-video");
  const container = document.querySelector(".camera-wrap");
  const cw = container.clientWidth, ch = container.clientHeight;
  const vw = video.videoWidth, vh = video.videoHeight;
  if (!vw || !vh) return;
  const scale = Math.max(cw / vw, ch / vh);
  const scaledW = vw * scale, scaledH = vh * scale;
  const offsetX = (cw - scaledW) / 2, offsetY = (ch - scaledH) / 2;
  const box = $("face-box");
  box.style.left = `${bbox.originX * scale + offsetX}px`;
  box.style.top = `${bbox.originY * scale + offsetY}px`;
  box.style.width = `${bbox.width * scale}px`;
  box.style.height = `${bbox.height * scale}px`;
  box.classList.remove("hidden");
}
function hideFaceBox() { $("face-box").classList.add("hidden"); }

function processRatio(ratio, inferenceMs) {
  const now = performance.now();
  repState.lastSeenAt = now;

  if (repState.paused) {
    repState.paused = false;
    hideStatusBanner();
    if (state.pushupMode !== "zen") speak("Back to it");
  }

  if (!repState.counter) resetRepState();
  repState.counter.setThresholds(getThresholdDown(), getThresholdUp());
  const result = repState.counter.advance(ratio, now);
  repState.smoothedRatio = result.smoothed;
  repState.phase = result.phase;

  repState.trace.push({ t: Math.round(now), raw: +ratio.toFixed(4), s: +result.smoothed.toFixed(4), p: result.phase, ms: Math.round(inferenceMs || 0) });
  if (repState.trace.length > TRACE_MAX_SAMPLES) repState.trace.shift();

  if (result.counted) {
    repState.count = result.count;
    recordProgression(state.sessionProgression, Date.now() - state.sessionStartedAt.getTime());
    if (state.pushupMode === "pulse") state.pulseRepTimestamps.push(now);
    if (state.pushupMode === "cock") state.cockRepTimestamps.push(now);
    onRepCounted(result.count);
  }
}

// Sets the big hero number + its label for whichever mode is active. Kept
// synchronous (called straight from onRepCounted, off the deferred chain)
// so the number that matters most in each mode updates with zero lag.
function renderHeroForCount(count) {
  const heroEl = $("rep-count");
  const labelEl = $("rep-label");
  const model = workoutHeroModel(state.pushupMode, count, state);
  if (model.kind === "cards") {
    // Cards mode has no giant hero number — the card art itself is the
    // focal point (see setupWorkoutModeState, which hides #rep-count/#rep-label
    // for this mode). Both counts live together in one subordinate line.
    const remaining = model.remaining;
    // The badge on the card already shows reps left, so this line is just the
    // running total.
    $("cards-session-total").innerHTML = `<strong>${formatNumber(count)}</strong> pushup${count === 1 ? "" : "s"}`;
    updateModeCounterBadge("card-counter-badge", remaining, pulseIntensityFromCardValue(state.cardTarget, remaining));
  } else if (model.kind === "poker") {
    const remaining = model.remaining;
    const hands = state.pokerHandsCompleted.length;
    const handText = `${hands} hand${hands === 1 ? "" : "s"}`;
    $("poker-session-total").innerHTML = state.pokerResolving
      ? `${handText} completed · <strong>${formatNumber(count)} total</strong>`
      : `${remaining} left on ${state.pokerHand[state.pokerCardIndex]?.label || "card"} · ${handText} · <strong>${formatNumber(count)} total</strong>`;
    if (!state.pokerResolving) updateModeCounterBadge("poker-counter-badge", remaining, pulseIntensityFromCardValue(state.pokerCardTarget, remaining));
  } else if (model.kind === "dice") {
    // Same subordinate-line pattern as Cards — the dice pair is the focal
    // point (see setupWorkoutModeState), not a giant number.
    const remaining = model.remaining;
    $("dice-session-total").textContent = `${remaining} left this roll · ${formatNumber(count)} total`;
    updateModeCounterBadge("dice-counter-badge", remaining);
  } else if (model.kind === "wheel") {
    // Same subordinate-line pattern as Cards/Dice — the wheel dial is the focal
    // point, not a giant number.
    const remaining = model.remaining;
    $("wheel-session-total").textContent = `${remaining} left this spin · ${formatNumber(count)} total`;
    updateModeCounterBadge("wheel-counter-badge", remaining);
    const pct = state.wheelTarget > 0 ? Math.min(100, (state.wheelRepsDone / state.wheelTarget) * 100) : 0;
    $("wheel-progress-fill").style.width = `${pct}%`;
  } else if (model.kind === "ladder") {
    // Like Cards/Dice, no giant hero number — the rung window itself is the
    // focal visual (see setupWorkoutModeState). Reps-remaining-on-this-rung
    // shows as a pop badge on the active row instead.
    const remaining = model.remaining;
    renderLadderRungWindow();
    updateModeCounterBadge("ladder-counter-badge", remaining, pulseIntensityNearZero(remaining));
    $("ladder-session-total").textContent = `${formatNumber(count)} total · Best rung ${getLadderBestRung(state.currentUser)}`;
  } else if (model.kind === "pyramid") {
    // Same focal-visual pattern as Ladder — the pyramid stack is the focal
    // point, reps-remaining-on-this-row shows as a pop badge over the active row.
    const remaining = model.remaining;
    renderPyramidWindow();
    updateModeCounterBadge("pyramid-counter-badge", remaining, pulseIntensityNearZero(remaining));
    $("pyramid-session-total").textContent = `${formatNumber(count)} / ${formatNumber(state.pyramidTotalReps)} total`;
  } else if (model.kind === "sharpshooter") {
    const remaining = model.remaining;
    $("sharpshooter-count").textContent = String(remaining);
    const destroyed = state.sharpshooterTargetsDestroyed;
    $("sharpshooter-session-total").textContent = `${formatNumber(count)} total · ${destroyed} target${destroyed === 1 ? "" : "s"} destroyed`;
  } else if (model.kind === "horse") {
    // No giant hero number here — the target-to-beat is the static focal
    // number rendered once by renderHorseTurnHero(); the live running count
    // shows both as a persistent subordinate line and as the same
    // pop-on-each-rep badge Cards/Dice/Ladder/Pyramid use, since the small
    // text line alone is easy to miss mid-set.
    $("horse-session-total").textContent = `Live count: ${formatNumber(count)}`;
    updateModeCounterBadge("horse-counter-badge", count);
    updateHorseMeter(count);
  } else {
    heroEl.textContent = model.display;
    heroEl.classList.toggle("rep-count-over", model.over);
    labelEl.textContent = model.label;
  }
}

// The number that gets spoken per rep is whatever the hero number shows in
// the active mode, not always the raw rep count.
function heroSpokenNumber(count) {
  const model = workoutHeroModel(state.pushupMode, count, state);
  return `${model.spokenPrefix}${numberToWords(model.spokenValue)}`;
}

// Pops the "reps left" badge over the mode's focal art (card or dice pair).
// Re-triggered on every rep by removing/re-adding "pop" with a forced reflow
// in between — the same forced-reflow restart pattern used elsewhere — so back-to-back reps each get their own full grow-then-fade
// cycle. Shared by Cards (#card-counter-badge) and Dice (#dice-counter-badge).
// `intensity` (0-1, default 0) feeds --pulse-intensity in CSS for the
// bigger-pulse-as-you-approach-the-peak effect — see pulseIntensityFromCardValue
// and pulseIntensityNearZero for how each mode computes it.
function updateModeCounterBadge(elId, remaining, intensity = 0) {
  const badge = $(elId);
  if (!badge) return;
  badge.textContent = String(remaining);
  badge.style.setProperty("--pulse-intensity", String(Math.max(0, Math.min(1, intensity))));
  badge.classList.remove("pop");
  void badge.offsetWidth;
  badge.classList.add("pop");
}

// Cards/Poker: how deep into a high-value card you are. A King (13, the
// deck's max) ramps close to full intensity by its last rep; a low card like
// a 2 stays subtle throughout since it can never rack up many reps-done.
function pulseIntensityFromCardValue(value, remaining) {
  if (!value) return 0;
  return Math.max(0, Math.min(1, (value - remaining) / 13));
}

// Ladder/Pyramid: reversed vs. Cards/Poker — these targets have no fixed
// ceiling (rungs climb indefinitely; row size is session-configured), so
// instead of scaling off the total, intensity ramps up during the last 10
// reps of any row/rung as it counts down toward 0.
function pulseIntensityNearZero(remaining, window = 10) {
  return Math.max(0, Math.min(1, (window - remaining) / window));
}

// A perspective ladder: 5 fixed slots (design box 260x342) with the live rung
// always centered at slot 3. Slot geometry is expressed as % of the stage box
// so .ladder-rung-window can scale to any width while staying proportional.
// #ladder-counter-badge (a .mode-counter-badge, same component Cards/Dice
// use) isn't part of this markup — it's a persistent element repositioned
// here to sit over whichever row is active, since it needs to survive across
// this function's re-renders to animate its "pop" correctly.
const LADDER_SLOT_STYLE = {
  1: { top: 22 / 342, inset: 52 / 260, height: 30 / 342, font: 13, pad: 10 },
  2: { top: 80 / 342, inset: 42 / 260, height: 36 / 342, font: 15, pad: 12 },
  3: { top: 146 / 342, inset: 31 / 260, height: 44 / 342, font: 21, pad: 12 },
  4: { top: 216 / 342, inset: 20 / 260, height: 48 / 342, font: 19, pad: 14 },
  5: { top: 288 / 342, inset: 8 / 260, height: 52 / 342, font: 21, pad: 16 },
};
// Where a rung that has fallen off the bottom (slot 5 -> gone) animates to
// before it's removed from the DOM.
const LADDER_EXIT_SLOT_STYLE = { top: 1.05, inset: 0, height: 52 / 342, font: 21, pad: 16 };

function applyLadderSlotStyle(el, slotStyle) {
  el.style.top = `${slotStyle.top * 100}%`;
  el.style.left = `${slotStyle.inset * 100}%`;
  el.style.right = `${slotStyle.inset * 100}%`;
  el.style.height = `${slotStyle.height * 100}%`;
  el.style.fontSize = `${slotStyle.font}px`;
  el.style.padding = `0 ${slotStyle.pad}px`;
}

function ladderNames(names) {
  if (names.length <= 1) return names[0] || "the competition";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

function ladderRivalCallout(enteredRung) {
  // Per milestone rung, a rival's best outranks anyone's latest ghost, which
  // outranks the player's own last climb — one line per rung.
  const bestLines = { passed: LADDER_RIVAL_PASSED_LINE, matched: LADDER_RIVAL_MATCHED_LINE, approaching: LADDER_RIVAL_APPROACHING_LINE };
  const latestLines = { passed: LADDER_LATEST_PASSED_LINE, matched: LADDER_LATEST_MATCHED_LINE, approaching: LADDER_LATEST_APPROACHING_LINE };
  const lines = ladderMarkerMilestones(state.ladderRivals, enteredRung).map((milestone) => {
    if (milestone.best.length) return bestLines[milestone.type](ladderNames(milestone.best));
    if (milestone.latest.length) return latestLines[milestone.type](ladderNames(milestone.latest));
    return milestone.selfLatest ? LADDER_SELF_LATEST_PASSED_LINE : null;
  }).filter(Boolean);
  // More markers means more overlaps: keep it to two lines, and only cheer
  // the player's own last climb when no rival line is competing.
  const rivalLines = lines.filter((line) => line !== LADDER_SELF_LATEST_PASSED_LINE);
  const spoken = (rivalLines.length ? rivalLines : lines).slice(0, 2);
  return spoken.length ? spoken.join(" ") : null;
}

// Right side of a rung row: a rival indicator (when someone's best sits on
// this rung) alongside the status glyph — a pacer chip with name on the
// current rung, a compact dot/chip elsewhere, never replacing the lock/check.
function ladderMarkerAge(days) {
  return days === 0 ? "today" : `${days}d`;
}

// Best (incl. a latest climb that landed on the best rung) = solid chip,
// name only. Latest = greyed-out chip with a small age tag.
function ladderMarkerTags(user) {
  return user.kind === "latest" && user.ageDays != null ? `<span class="ladder-marker-age">${ladderMarkerAge(user.ageDays)}</span>` : "";
}

function ladderMarkerLabel(user) {
  const who = user.self ? "You" : user.name;
  if (user.kind === "latest") return `${who}: last climb, ${ladderMarkerAge(user.ageDays)}`;
  if (user.kind === "both") return `${who}: best rung${user.freshPB ? ", set" : ", reached again"} ${ladderMarkerAge(user.ageDays)}`;
  return `${who}: best rung`;
}

const LADDER_LOCK_ICON = '<svg class="ladder-lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
const LADDER_CHECK_ICON = '<svg class="ladder-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

function ladderRungStatusHTML(row) {
  const icon = row.status === "locked" ? LADDER_LOCK_ICON
    : row.status === "done" ? LADDER_CHECK_ICON
    : "";
  if (!row.rival) return icon;
  const isCurrent = row.status === "active";
  // 1 person: named chip; 2: avatar + tags (names don't fit side by side,
  // they stay in title/aria); 3+: overlapping avatar pile.
  const wrapClass = `ladder-rivals ${row.compactRivals ? "distant" : "near"}${row.rival.users.length === 2 ? " pair" : ""}`;
  const rivalMarkup = `<div class="${wrapClass}" aria-label="${escapeHtml(row.rival.users.map(ladderMarkerLabel).join("; "))}">
    ${row.rival.users.map((user) => {
      const { name, avatar, self } = user;
      const cls = `${self ? " self" : ""} kind-${user.kind}`;
      const label = escapeHtml(self ? "You" : name);
      if (isCurrent && !row.compactRivals) return `<span class="ladder-pacer-chip${cls}" title="${escapeHtml(ladderMarkerLabel(user))}">${avatarCircleHTML(avatar, "20px")}<span class="ladder-marker-name">${label}</span>${ladderMarkerTags(user)}</span>`;
      if (row.compactRivals) return `<span class="ladder-rival-dot${cls}" title="${escapeHtml(ladderMarkerLabel(user))}" style="background:${avatar.bg}">${avatar.emoji}</span>`;
      return `<span class="ladder-rival-chip${cls}" title="${escapeHtml(ladderMarkerLabel(user))}">${avatarCircleHTML(avatar, "1.25rem")}<span class="ladder-marker-name">${label}</span>${ladderMarkerTags(user)}</span>`;
    }).join("")}
  </div>`;
  return `${rivalMarkup}${icon}`;
}

function renderLadderRungWindow() {
  const container = $("ladder-rung-window");
  const current = state.ladderRung;
  const renderKey = `${current}|${state.ladderRivals.map((group) => `${group.rung}:${group.users.map((user) => `${user.name}/${user.kind}`).join(",")}`).join(";")}`;
  if (container.dataset.renderKey === renderKey) return;

  if (!container.querySelector(".ladder-rail-left")) {
    container.insertAdjacentHTML("afterbegin", `
      <div class="ladder-rail ladder-rail-left"></div>
      <div class="ladder-rail ladder-rail-right"></div>
      <div class="ladder-top-fade"></div>
    `);
  }

  const rows = ladderRungRows(current, state.ladderRivals, shouldCompactLadderRivals);
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const seenRungs = new Set();

  for (const row of rows) {
    if (row.rung == null) continue;
    seenRungs.add(row.rung);
    let el = container.querySelector(`.ladder-rung-row[data-rung="${row.rung}"]`);
    if (!el) {
      el = document.createElement("div");
      el.className = "ladder-rung-row";
      el.dataset.rung = row.rung;
      el.innerHTML = '<span class="ladder-rung-number"></span><span class="ladder-rung-status"></span>';
      container.appendChild(el);
    }
    el.className = `ladder-rung-row ${row.status}`;
    el.dataset.slot = row.slot;
    el.querySelector(".ladder-rung-number").textContent = row.rung;
    el.querySelector(".ladder-rung-status").innerHTML = ladderRungStatusHTML(row);
    applyLadderSlotStyle(el, LADDER_SLOT_STYLE[row.slot]);
  }

  // Anything still in the DOM that isn't part of the new 5-slot window has
  // fallen off the bottom (a rung completed and everything shifted down) —
  // slide it out below the stage, then remove it.
  container.querySelectorAll(".ladder-rung-row[data-rung]").forEach((el) => {
    if (seenRungs.has(Number(el.dataset.rung))) return;
    el.className = "ladder-rung-row done";
    applyLadderSlotStyle(el, LADDER_EXIT_SLOT_STYLE);
    setTimeout(() => el.remove(), reducedMotion ? 0 : 460);
  });

  container.dataset.renderKey = renderKey;

  const activeRow = container.querySelector(".ladder-rung-row.active");
  const badge = $("ladder-counter-badge");
  if (activeRow && badge) {
    const hudRect = $("ladder-hud").getBoundingClientRect();
    const rowRect = activeRow.getBoundingClientRect();
    badge.style.top = `${rowRect.top - hudRect.top + rowRect.height / 2}px`;
    badge.style.left = `${rowRect.left - hudRect.left + rowRect.width / 2}px`;
  }
}

// ------------------- pyramid mode -------------------
// Solo mode: descend base(n)..1, and on Up & Down reclimb 2..n. Unlike Ladder,
// the whole pyramid renders at once (tapered rows, base widest at the
// bottom) and the active row additionally shows one stone per rep so
// progress within the row is visible, not just which row is active.

function renderPyramidWindow() {
  const container = $("pyramid-window");
  const rows = pyramidMode.pyramidRows(state.pyramidSize, state.pyramidDirection, state.pyramidRow, state.pyramidPhase);
  const maxBase = state.pyramidSize;
  const structureKey = `${state.pyramidSize}|${state.pyramidDirection}|${state.pyramidRow}|${state.pyramidPhase}`;
  const structureChanged = container.dataset.renderKey !== structureKey;
  // Ascending (the "down" climb back to base, Up & Down only) reverses the
  // reveal direction: on the way up stones/rows start dim and light up as
  // they clear; on the way down everything starts lit and dims as it clears.
  container.classList.toggle("phase-ascending", state.pyramidPhase === "ascending");
  container.classList.toggle("phase-descending", state.pyramidPhase === "descending");
  if (structureChanged) {
    let html = "";
    for (const row of rows) {
      const widthPct = 30 + (row.row / maxBase) * 70;
      let stones = "";
      for (let i = 0; i < row.row; i += 1) stones += '<span class="pyramid-stone"></span>';
      html += `<div class="pyramid-row ${row.status}" style="width:${widthPct}%">${stones}</div>`;
    }
    container.innerHTML = html;
    container.dataset.renderKey = structureKey;
  }

  const activeRow = container.querySelector(".pyramid-row.active");
  if (activeRow) {
    activeRow.querySelectorAll(".pyramid-stone").forEach((stone, index) => {
      stone.classList.toggle("stone-cleared", index < state.pyramidRepsDone);
    });
  }

  // Floating "reps left on this row" badge, same pop-on-rep component and
  // positioning approach as #ladder-counter-badge — repositioned over
  // whichever row is active since the stack reflows every render.
  const badge = $("pyramid-counter-badge");
  if (structureChanged && activeRow && badge) {
    const hudRect = $("pyramid-hud").getBoundingClientRect();
    const rowRect = activeRow.getBoundingClientRect();
    badge.style.top = `${rowRect.top - hudRect.top + rowRect.height / 2}px`;
    badge.style.left = `${rowRect.left - hudRect.left + rowRect.width / 2}px`;
  }
}

// Advances pyramidRow/pyramidPhase after the active row's reps are done.
// Returns a short event tag for the voice/celebration layer to react to.
function advancePyramidRow() {
  state.pyramidRepsDone = 0;
  if (state.pyramidPhase === "descending") {
    if (state.pyramidRow > 1) {
      state.pyramidRow -= 1;
      return "row";
    }
    state.pyramidPeakReached = true;
    if (state.pyramidDirection === "updown") {
      state.pyramidPhase = "ascending";
      state.pyramidRow = 2;
      return "turnaround";
    }
    state.pyramidCompleted = true;
    return "complete";
  }
  if (state.pyramidRow < state.pyramidSize) {
    state.pyramidRow += 1;
    return "row";
  }
  state.pyramidCompleted = true;
  return "complete";
}

function getPyramidBest(user, size, direction) {
  return bestFor(indexedSessionsForUser(user, "pushups"), user, (s) => s.mode === "pyramid" && s.pyramidSize === size && s.pyramidDirection === direction, "count");
}

function cardRankSpokenWord(card) {
  return CARD_RANK_SPOKEN[card.label] || numberToWords(card.value);
}

// One high-resolution WebP per card rather than a sprite sheet. Only one or
// two cards are ever on screen, and the service worker caches each card after
// its first fetch.
function cardImageUrl(card) {
  const theme = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  return `assets/cards/${theme}/${card.label}${card.suit[0]}.webp`;
}

// Warm the next card while the user is still doing reps on the current one, so
// the flip never waits on a network fetch.
function preloadCard(card) {
  if (!card) return;
  const img = new Image();
  img.src = cardImageUrl(card);
}

// Floating bottom-left fan of the most-recently completed cards (up to 5 —
// see .cards-completed-stack in style.css). Called after every card clears;
// state.cardsCleared already holds the full session history, so this just
// slices the tail and re-renders. The count badge always reflects the full
// session total, not just the cards currently shown.
const CARDS_STACK_OFFSETS = [
  { x: "0rem", y: "0rem", rotate: "-12deg" },
  { x: "0.4rem", y: "-0.2rem", rotate: "-6deg" },
  { x: "0.8rem", y: "-0.4rem", rotate: "0deg" },
  { x: "1.2rem", y: "-0.6rem", rotate: "6deg" },
  { x: "1.6rem", y: "-0.8rem", rotate: "12deg" },
];
function renderCardsCompletedStack() {
  const stack = $("cards-completed-stack");
  const cleared = state.cardsCleared || [];
  stack.classList.toggle("hidden", cleared.length === 0);
  if (!cleared.length) return;
  const visible = cleared.slice(-5);
  $("cards-completed-fan").innerHTML = visible.map((card, i) => {
    const offset = CARDS_STACK_OFFSETS[i];
    return `<div class="cards-completed-card" style="--stack-x:${offset.x};--stack-y:${offset.y};--stack-rotate:${offset.rotate};z-index:${i + 1};background-image:url('${cardImageUrl(card)}')" aria-label="${card.label} of ${card.suit}, completed"></div>`;
  }).join("");
  $("cards-completed-count").textContent = formatNumber(cleared.length);
}

function peekNextCard() {
  const deck = getPersistedDeck();
  if (!deck.length) return null;
  const c = deck[0];
  return cardAt(c.col, c.row);
}

function setCardFace(el, card) {
  if (!el || !card) return;
  el.style.backgroundImage = `url("${cardImageUrl(card)}")`;
  el.setAttribute("aria-label", `${card.label} of ${card.suit}`);
}

// Deal intro: a face-down deck riffles, the cards fly out left to right and
// flip face up, then the active card rises front and center. Timings mirror
// the poker-deal-* keyframes in style.css.
const POKER_DEAL_MS = 1500;
let pokerDealTimer = null;
function pokerReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}
function endPokerDeal() {
  if (!state.pokerDealing) return;
  clearTimeout(pokerDealTimer);
  pokerDealTimer = null;
  state.pokerDealing = false;
  $("poker-hand")?.classList.remove("dealing");
  renderPokerHand();
}
function startPokerDeal() {
  clearTimeout(pokerDealTimer);
  state.pokerDealing = !pokerReducedMotion();
  if (state.pokerDealing) pokerDealTimer = setTimeout(endPokerDeal, POKER_DEAL_MS);
}

function renderPokerHand() {
  const hand = $("poker-hand");
  if (!hand) return;
  // Fan spacing/rotation centred on the middle card, for any hand size.
  const mid = (state.pokerHand.length - 1) / 2;
  const offsets = state.pokerHand.map((_, i) => (i - mid) * 2.7);
  const rotations = state.pokerHand.map((_, i) => (i - mid) * 1.8);
  // Once the hand resolves, the five scoring cards stay lit and the other
  // two fade out, so it's clear which cards made the hand.
  const used = state.pokerResolvedUsed ? new Set(state.pokerResolvedUsed) : null;
  // Same hand → update the existing card elements in place so the active
  // card's move to/from front-and-center animates; a new hand rebuilds.
  const key = state.pokerHand.map((c) => `${c.label}${c.suit[0]}`).join(",");
  if (hand.dataset.key !== key) {
    hand.dataset.key = key;
    hand.classList.toggle("poker-hand-seven", state.pokerHand.length > 5);
    hand.classList.toggle("dealing", !!state.pokerDealing);
    const deck = state.pokerDealing ? '<div class="poker-deck" aria-hidden="true"><div class="poker-card-back"></div><div class="poker-card-back"></div><div class="poker-card-back"></div></div>' : "";
    hand.innerHTML = deck + state.pokerHand.map((card, index) =>
      `<div class="poker-card" style="--poker-x:${offsets[index]}rem;--poker-rotate:${rotations[index]}deg;--deal-i:${index}"></div>`).join("");
  }
  const focus = !used && !state.pokerDealing && state.pokerCardIndex < state.pokerHand.length;
  hand.classList.toggle("has-focus", focus);
  hand.querySelectorAll(".poker-card").forEach((el, index) => {
    const card = state.pokerHand[index];
    const done = index < state.pokerCardIndex;
    const current = index === state.pokerCardIndex;
    el.classList.toggle("scoring", !!used && used.has(index));
    el.classList.toggle("unused", !!used && !used.has(index));
    el.classList.toggle("completed", !used && done);
    el.classList.toggle("active", focus && current);
    el.style.backgroundImage = `url('${cardImageUrl(card)}')`;
    el.setAttribute("aria-label", `${card.label} of ${card.suit}${current ? ", active" : ""}`);
    const check = done ? '<span class="poker-card-check" aria-hidden="true">✓</span>' : "";
    const counter = current ? '<span id="poker-counter-badge" class="mode-counter-badge" aria-hidden="true"></span>' : "";
    const markup = check + counter;
    if (el.dataset.markup !== markup) {
      el.dataset.markup = markup;
      el.innerHTML = markup;
    }
  });
}

function priorPokerAchievements() {
  const ids = new Set();
  for (const session of indexedSessionsForUser(state.currentUser, "pushups")) {
    if (session.mode !== "poker") continue;
    for (const id of session.pokerAchievementsUnlocked || []) ids.add(id);
    for (const rank of session.pokerHandRanks || []) {
      if (Number(rank) >= 1) ids.add(POKER_HANDS[Number(rank)].toLowerCase().replaceAll(" ", "-"));
    }
  }
  for (const id of state.pokerAchievementsUnlocked) ids.add(id);
  return ids;
}

function pokerCallout(result) {
  const pool = POKER_CALLOUTS[result.id] || [];
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : "";
}

function dealNextPokerHand() {
  state.pokerHand = dealPokerHand();
  state.pokerCardIndex = 0;
  state.pokerCardRepsDone = 0;
  state.pokerCardTarget = state.pokerHand[0].value;
  state.pokerResolving = false;
  state.pokerResolvedUsed = null;
  $("poker-result").classList.add("hidden");
  const handEl = $("poker-hand");
  if (handEl) delete handEl.dataset.key;
  startPokerDeal();
  renderPokerHand();
  state.pokerHand.forEach(preloadCard);
}

function completePokerHand() {
  const best = bestPokerHand(state.pokerHand);
  if (!best) return;
  const { used, ...result } = best;
  state.pokerHandsCompleted.push(result);
  state.pokerResolving = true;
  state.pokerResolvedUsed = used;
  state.pokerCardIndex = state.pokerHand.length;
  renderPokerHand();
  const achieved = priorPokerAchievements();
  const newIds = pokerAchievementIds(result.rank).filter((id) => !achieved.has(id));
  state.pokerAchievementsUnlocked.push(...newIds);
  showPokerHandToast(result, newIds.length > 0);
  if (result.rank >= 1) {
    const line = pokerCallout(result);
    if (line) speak(line);
    launchConfetti("workout-confetti", result.rank >= 6 ? ["♠️", "♥️", "♦️", "♣️", "🔥", "👑"] : ["♠️", "♥️", "♦️", "♣️"], result.rank >= 6 ? 34 : 18);
  }
  // A short beat to see the scoring cards light up, then the next hand —
  // and a rep landing sooner deals it immediately (see the rep handler).
  clearTimeout(pokerNextHandTimer);
  pokerNextHandTimer = setTimeout(dealPokerHandAfterResult, 1200);
}

let pokerNextHandTimer = null;
function dealPokerHandAfterResult() {
  clearTimeout(pokerNextHandTimer);
  if (!state.workoutActive || state.pushupMode !== "poker" || !state.pokerResolving) return;
  dealNextPokerHand();
  renderHeroForCount(repState.count);
}

// Hand result as a glass toast above the Complete button (same look as the
// challenge-join toast) instead of a banner over the cards.
function showPokerHandToast(result, newAchievement) {
  const el = $("poker-hand-toast");
  const suit = ["♠️", "♥️", "♦️", "♣️"][result.rank % 4];
  el.innerHTML = `<span class="poker-toast-suit" aria-hidden="true">${suit}</span>`
    + `<span><span class="poker-toast-hand rank-${result.rank}">${escapeHtml(result.label)}</span>`
    + `<span class="poker-toast-sub"> · ${newAchievement ? "New achievement unlocked" : "Hand complete"}</span></span>`;
  clearTimeout(showPokerHandToast._fadeT);
  clearTimeout(showPokerHandToast._hideT);
  el.classList.remove("hidden", "glass-toast-fade");
  showPokerHandToast._fadeT = setTimeout(() => {
    el.classList.add("glass-toast-fade");
    showPokerHandToast._hideT = setTimeout(() => el.classList.add("hidden"), 400);
  }, 2400);
}

function advancePokerCard() {
  // Finishing card 1 mid-intro skips the rest of the deal animation.
  if (state.pokerDealing) {
    clearTimeout(pokerDealTimer);
    state.pokerDealing = false;
    $("poker-hand")?.classList.remove("dealing");
  }
  state.pokerCardIndex += 1;
  state.pokerCardRepsDone = 0;
  if (state.pokerCardIndex >= state.pokerHand.length) completePokerHand();
  else {
    state.pokerCardTarget = state.pokerHand[state.pokerCardIndex].value;
    renderPokerHand();
  }
}

// Loose-pile look: each card gets a small random offset/tilt the first time
// it's seen, kept while it works its way up the pile; the active (top) card
// sits squarer than the ones underneath. Purely cosmetic.
const cardPileJitter = new Map();
const pileRand = (a, b) => a + Math.random() * (b - a);
function cardPileKey(card) { return `${card.col}-${card.row}`; }
function applyPileJitter(el, card, depth) {
  const key = cardPileKey(card) + (depth === 0 ? "-top" : "");
  let j = cardPileJitter.get(key);
  if (!j) {
    j = depth === 0
      ? { x: pileRand(-3, 3), y: pileRand(-2, 2), r: pileRand(-1, 1) }
      : { x: pileRand(-4, 4), y: pileRand(-2, 4), r: pileRand(-2.4, 2.4) * (depth >= 2 ? 1.3 : 1) };
    cardPileJitter.set(key, j);
  }
  el.style.setProperty("--pile-x", `${j.x.toFixed(1)}px`);
  el.style.setProperty("--pile-y", `${(j.y + depth * 2).toFixed(1)}px`);
  el.style.setProperty("--pile-r", `${j.r.toFixed(2)}deg`);
}
// Up to 3 upcoming cards (real faces, straight off the persisted deck) peek
// out under the active one.
function renderCardPile() {
  const under = $("card-pile-under");
  if (!under) return;
  const upcoming = getPersistedDeck().slice(0, 3).map((c) => cardAt(c.col, c.row));
  under.innerHTML = "";
  for (let i = upcoming.length - 1; i >= 0; i--) {
    const el = document.createElement("div");
    el.className = "card-face card-pile-card";
    el.style.backgroundImage = `url("${cardImageUrl(upcoming[i])}")`;
    applyPileJitter(el, upcoming[i], i + 1);
    under.appendChild(el);
  }
  if (state.currentCard) applyPileJitter($("card-face-front"), state.currentCard, 0);
}

// Toss: the incoming card is put on the front face straight away (it was
// "underneath" the outgoing one), and a throwaway copy of the outgoing card
// is flung off a random side of the screen over it, spinning as it goes. Each
// toss is its own element and removes itself, so back-to-back reps on
// 1-value cards just throw several at once instead of interrupting a flip.
function playCardToss(outgoing, incoming) {
  const scene = $("card-flip");
  const front = $("card-face-front");
  if (!scene) return;
  setCardFace(front, incoming);
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !outgoing) return;

  const dir = Math.random() < 0.5 ? -1 : 1;
  const tossed = document.createElement("div");
  tossed.className = "card-face card-toss";
  tossed.setAttribute("aria-hidden", "true");
  tossed.style.backgroundImage = `url("${cardImageUrl(outgoing)}")`;
  tossed.style.setProperty("--toss-dir", dir);
  // Start the swoosh from the outgoing card's own resting tilt on the pile.
  for (const v of ["--pile-x", "--pile-y", "--pile-r"]) tossed.style.setProperty(v, front.style.getPropertyValue(v));
  tossed.addEventListener("animationend", () => tossed.remove(), { once: true });
  setTimeout(() => tossed.remove(), 900); // safety net if animationend never fires
  scene.parentElement.appendChild(tossed);

  scene.classList.remove("card-settle");
  void scene.offsetWidth;
  scene.classList.add("card-settle");
}

// Draws the next card, plays its toss, and resets the per-card rep count.
// Detection/counting never waits on this — it's pure DOM/CSS from here.
function advanceToNextCard() {
  const next = drawNextCard();
  // The outgoing card was just cleared — record it for the end-of-session share.
  if (state.currentCard) {
    state.cardsCleared.push(state.currentCard);
    renderCardsCompletedStack();
  }
  preloadCard(peekNextCard());
  playCardToss(state.currentCard, next);
  state.currentCard = next;
  state.cardTarget = next.value;
  state.cardRepsDone = 0;
  renderCardPile();
  return next;
}

// Pure ascent, no ceiling: once the current rung's reps are done, record it
// as the highest rung cleared this session (saved onto the session as
// ladderMaxRung — see completeWorkout) and move to the next rung up.
function advanceLadderRung() {
  state.ladderMaxRungCleared = state.ladderRung;
  state.ladderRung += 1;
  state.ladderRepsDone = 0;
}

function loadNextSharpshooterTarget() {
  state.sharpshooterTarget = sharpshooterMode.sharpshooterTargetForBest(state.highScore);
  state.sharpshooterRepsDone = 0;
  return state.sharpshooterTarget;
}

function pulseSharpshooterTarget() {
  const target = $("sharpshooter-target");
  if (!target || target.classList.contains("shatter")) return;
  target.classList.remove("rep-hit");
  void target.offsetWidth;
  target.classList.add("rep-hit");
}

// One hole per rep, placed uniformly over the target's disk (sqrt(random)
// radius, not plain random, so hits don't bunch up toward the center).
function addSharpshooterShot() {
  const container = $("sharpshooter-shots");
  if (!container) return;
  const maxR = 42;
  const r = maxR * Math.sqrt(Math.random());
  const theta = Math.random() * Math.PI * 2;
  const shot = document.createElement("div");
  shot.className = "sharpshooter-shot";
  shot.style.left = `${50 + r * Math.cos(theta)}%`;
  shot.style.top = `${50 + r * Math.sin(theta)}%`;
  shot.style.setProperty("--shot-rot", `${Math.random() * 40 - 20}deg`);
  container.appendChild(shot);
}

function clearSharpshooterShots() {
  $("sharpshooter-shots")?.replaceChildren();
}

// Wooden target breaking apart: jagged shards cut from the painted target
// (random every hit), thin splinters and a sawdust puff, thrown outward past
// the target's edge with a little lift and then gravity, plus a short shake.
const SHARPSHOOTER_BREAK_MS = 1100;

function buildSharpshooterBreak(target) {
  const layer = $("sharpshooter-shatter");
  layer.replaceChildren();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const size = target.getBoundingClientRect().width || 280;
  const rand = (min, max) => min + Math.random() * (max - min);
  const polar = (deg, r) => [50 + r * Math.cos((deg * Math.PI) / 180), 50 + r * Math.sin((deg * Math.PI) / 180)];
  const pct = ([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`;

  const count = 9;
  const cuts = Array.from({ length: count }, (_, i) => (i * 360) / count + rand(-10, 10));
  cuts.forEach((a0, i) => {
    const a1 = i === count - 1 ? cuts[0] + 360 : cuts[i + 1];
    const mid = (a0 + a1) / 2;
    const center = [50 + rand(-7, 7), 50 + rand(-7, 7)];
    const points = [center, polar(a0 + rand(-4, 4), rand(22, 40)), polar(a0, 52), polar(mid + rand(-8, 8), rand(50, 53)), polar(a1, 52), polar(a1 + rand(-4, 4), rand(22, 40))];
    const cx = points.reduce((sum, p) => sum + p[0], 0) / points.length;
    const cy = points.reduce((sum, p) => sum + p[1], 0) / points.length;
    const shard = document.createElement("div");
    shard.className = "ss-shard";
    shard.style.clipPath = `polygon(${points.map(pct).join(", ")})`;
    shard.style.transformOrigin = `${cx.toFixed(1)}% ${cy.toFixed(1)}%`;
    layer.appendChild(shard);
    const rad = (mid * Math.PI) / 180;
    const distance = size * rand(0.45, 0.85);
    const dx = Math.cos(rad) * distance;
    const dy = Math.sin(rad) * distance;
    const spin = rand(180, 540) * (Math.random() < 0.5 ? -1 : 1);
    shard.animate([
      { transform: "translate(0, 0) rotate(0deg) scale(1)", opacity: 1 },
      { offset: 0.12, transform: `translate(${dx * 0.25}px, ${dy * 0.25 - size * 0.06}px) rotate(${spin * 0.12}deg) scale(1.12)`, opacity: 1 },
      { offset: 0.45, transform: `translate(${dx * 0.7}px, ${dy * 0.7 - size * 0.12}px) rotate(${spin * 0.5}deg) scale(1.05)`, opacity: 1 },
      { offset: 0.8, opacity: 1 },
      { transform: `translate(${dx}px, ${dy + size * 0.7}px) rotate(${spin}deg) scale(0.95)`, opacity: 0 },
    ], { duration: rand(950, SHARPSHOOTER_BREAK_MS), easing: "cubic-bezier(.3,.6,.5,1)", fill: "forwards" });
  });

  for (let i = 0; i < 10; i++) {
    const splinter = document.createElement("div");
    splinter.className = "ss-splinter";
    const angle = rand(0, 360);
    splinter.style.width = `${rand(6, 15)}%`;
    layer.appendChild(splinter);
    const rad = (angle * Math.PI) / 180;
    const distance = size * rand(0.55, 1.1);
    const spin = rand(360, 1080) * (Math.random() < 0.5 ? -1 : 1);
    splinter.animate([
      { transform: `translate(-50%, -50%) rotate(${angle}deg)`, opacity: 1 },
      { offset: 0.7, opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(rad) * distance}px), calc(-50% + ${Math.sin(rad) * distance + size * 0.4}px)) rotate(${angle + spin}deg)`, opacity: 0 },
    ], { duration: rand(750, 1000), easing: "cubic-bezier(.25,.6,.45,1)", fill: "forwards" });
  }

  const dust = document.createElement("div");
  dust.className = "ss-dust";
  layer.appendChild(dust);
  dust.animate([
    { transform: "scale(0.35)", opacity: 0.9 },
    { transform: "scale(2.6)", opacity: 0 },
  ], { duration: 900, easing: "ease-out", fill: "forwards" });

  target.animate([
    { transform: "translate(0, 0)" },
    { transform: "translate(-6px, 3px)" },
    { transform: "translate(5px, -4px)" },
    { transform: "translate(-3px, 2px)" },
    { transform: "translate(0, 0)" },
  ], { duration: 240, easing: "ease-out" });
}

function celebrateSharpshooterHit() {
  const target = $("sharpshooter-target");
  clearTimeout(state.sharpshooterAnimationTimer);
  clearTimeout(state.sharpshooterRebuildTimer);
  target.classList.remove("rep-hit", "shatter", "rebuild");
  void target.offsetWidth;
  $("sharpshooter-count").textContent = "0";
  target.classList.add("shatter");
  buildSharpshooterBreak(target);
  if (soundIsEnabled()) playSharpshooterHit();
  vibrate([60, 30, 90]);
  state.sharpshooterAnimationTimer = setTimeout(() => {
    target.classList.remove("shatter");
    $("sharpshooter-shatter").replaceChildren();
    clearSharpshooterShots();
    void target.offsetWidth;
    target.classList.add("rebuild");
    const remaining = Math.max(0, state.sharpshooterTarget - state.sharpshooterRepsDone);
    $("sharpshooter-count").textContent = String(remaining);
    state.sharpshooterRebuildTimer = setTimeout(() => {
      target.classList.remove("rebuild");
    }, 280);
  }, SHARPSHOOTER_BREAK_MS);
}

function onRepCounted(count) {
  // Only the counter itself updates synchronously — everything else is
  // deferred off the detection hot path so a burst of fast reps isn't
  // starved of camera samples by speech/DOM work. Card-target bookkeeping
  // stays in this synchronous part too, since a rep landing mid-flip must
  // still count toward the next card immediately.
  let flippedCard = null;
  let rolledDice = null;
  let newRung = null;
  let sharpshooterHit = false;
  let pyramidEvent = null;
  if (state.pushupMode === "cards") {
    state.cardRepsDone += 1;
    if (state.cardRepsDone >= state.cardTarget) {
      flippedCard = advanceToNextCard();
    }
  } else if (state.pushupMode === "poker") {
    // Don't make the next rep wait for the result beat — deal now.
    if (state.pokerResolving) dealPokerHandAfterResult();
    state.pokerCardRepsDone += 1;
    if (state.pokerCardRepsDone >= state.pokerCardTarget) advancePokerCard();
  } else if (state.pushupMode === "dice") {
    state.diceRepsDone += 1;
    if (state.diceRepsDone >= state.diceTarget) {
      rolledDice = advanceToNextRoll();
    }
  } else if (state.pushupMode === "wheel" && !state.wheelSpinning) {
    // Guarded on !wheelSpinning: wheelTarget is 0 while the dial is
    // mid-animation, and 0 reps would otherwise instantly "complete" a
    // set that hasn't been assigned yet.
    state.wheelRepsDone += 1;
    if (state.wheelRepsDone >= state.wheelTarget) {
      state.wheelLastTarget = state.wheelTarget;
      state.wheelSetModifier = null;
      state.wheelCue = null;
      renderWheel();
      advanceWheelSpin(); // auto-respin immediately, no tap
    }
  } else if (state.pushupMode === "ladder") {
    state.ladderRepsDone += 1;
    if (state.ladderRepsDone >= state.ladderRung) {
      advanceLadderRung();
      newRung = state.ladderRung;
    }
  } else if (state.pushupMode === "sharpshooter") {
    state.sharpshooterRepsDone += 1;
    addSharpshooterShot();
    if (state.sharpshooterRepsDone >= state.sharpshooterTarget) {
      state.sharpshooterTargetsDestroyed += 1;
      state.sharpshooterLongestShot = Math.max(state.sharpshooterLongestShot, state.sharpshooterTarget);
      loadNextSharpshooterTarget();
      sharpshooterHit = true;
    }
  } else if (state.pushupMode === "pyramid") {
    state.pyramidRepsDone += 1;
    if (state.pyramidRepsDone >= state.pyramidRow) {
      pyramidEvent = advancePyramidRow();
    }
  }
  renderHeroForCount(count);
  if (state.pushupMode === "sharpshooter") {
    if (sharpshooterHit) celebrateSharpshooterHit();
    else pulseSharpshooterTarget();
  }
  // Pulse has no rep-number callouts or per-rep buzz — its own haptics fire
  // only on hot/cold phase transitions (see pulseEvaluateTick), and the pace
  // readout is driven by the eval tick, not individual reps.
  if (state.pushupMode === "zen" || state.pushupMode === "pulse" || state.pushupMode === "cock") return;
  setTimeout(() => {
    let ghostJustPassed = false;
    if (repState.ghostActive && !repState.ghostPassed && count > state.pushupLast) {
      repState.ghostPassed = true;
      ghostJustPassed = true;
      playGhostSurpassEffect($("pushup-ghost-transition"), { sound: soundIsEnabled(), playSound: playGhostBoo });
    }
    maybePlayRecurringGhostCue(repState, count, "reps", "pushup-ghost-transition", ghostJustPassed);
    updateHighscoreMessage(count);
    updateThermometer(count);
    if (state.pushupMode === "tow") updateTowRopeMeter(count);

    let spoken = null;
    let mustSpeak = false;
    const chaseCallout = state.pushupMode === "chase" ? renderChaseProgress(count, true) : null;
    const rivalCallout = state.pushupMode === "ladder" && newRung ? ladderRivalCallout(newRung) : null;
    if (sharpshooterHit) {
      spoken = pickFrom(SHARPSHOOTER_HIT_LINES);
      mustSpeak = true;
    } else if (chaseCallout) {
      spoken = chaseCallout;
      mustSpeak = true;
    } else if (rivalCallout) {
      const isNewRungRecord = newRung > getLadderBestRung(state.currentUser) && !repState.ladderRecordSpoken;
      if (isNewRungRecord) {
        repState.ladderRecordSpoken = true;
        launchConfetti("workout-confetti");
      }
      spoken = `${isNewRungRecord ? "New rung record! " : ""}${rivalCallout}`;
      mustSpeak = true;
    } else if (state.pushupMode !== "chase" && state.highScore && count === state.highScore + 1 && !repState.recordBroken) {
      repState.recordBroken = true;
      spoken = "New personal record! Absolute legend!";
      mustSpeak = true;
      launchConfetti("workout-confetti");
    } else if (flippedCard) {
      spoken = cardRankSpokenWord(flippedCard);
      mustSpeak = true;
    } else if (rolledDice) {
      spoken = numberToWords(rolledDice.sum);
      mustSpeak = true;
    } else if (newRung && newRung > getLadderBestRung(state.currentUser) && !repState.ladderRecordSpoken) {
      repState.ladderRecordSpoken = true;
      spoken = "New rung record!";
      mustSpeak = true;
      launchConfetti("workout-confetti");
    } else if (newRung) {
      // Every other rung gets a short cheer instead of the plain number, so
      // a long climb doesn't just sound like a flat count-up the whole way.
      spoken = newRung % 2 === 0 ? pickFrom(LADDER_CHEER_LINES) : numberToWords(newRung);
      mustSpeak = true;
    } else if (pyramidEvent === "complete") {
      spoken = PYRAMID_COMPLETE_LINE;
      mustSpeak = true;
      launchConfetti("workout-confetti");
    } else if (pyramidEvent === "turnaround") {
      spoken = PYRAMID_TURNAROUND_LINE;
      mustSpeak = true;
    } else if (pyramidEvent === "row" && state.pyramidRow === 1) {
      spoken = PYRAMID_APEX_LINE;
      mustSpeak = true;
    } else if (pyramidEvent === "row") {
      spoken = state.pyramidRow % 2 === 0 ? pickFrom(PYRAMID_ROW_CHEER_LINES) : numberToWords(state.pyramidRow);
      mustSpeak = true;
    } else {
      spoken = maybeEncourage(count);
      if (spoken) mustSpeak = true;
    }

    // At sprint pace a spoken number is still ~0.7s of audio, so back-to-back
    // reps would cut each other off mid-word — speak only every 5th rep unless
    // it's a cheer/record. (The old 1200ms threshold also covered speech-synth
    // startup lag; the pre-rendered clips start instantly, so this is now purely
    // about audio length. Lower REP_SPEECH_MIN_GAP_MS for a chattier count.)
    const now = performance.now();
    const fastPace = now - repState.lastRepSpokenAt < REP_SPEECH_MIN_GAP_MS;
    if (mustSpeak || !fastPace || count % 5 === 0) {
      repState.lastRepSpokenAt = now;
      speak(spoken || heroSpokenNumber(count));
    }
    vibrate(45);
  }, 0);
}

function checkFaceLostTimeout() {
  if (repState.paused) return;
  const now = performance.now();
  if (now - repState.lastSeenAt > FACE_LOST_TIMEOUT_MS) {
    repState.paused = true;
    if (state.pushupMode === "zen") return;
    showStatusBanner("PAUSED — find your face");
    speak("Paused");
  }
}

const camera = createCameraController({
  detectorPool: trackerPool,
  moduleUrl: FACE_DETECTOR_MODULE_URL,
  wasmUrl: FACE_DETECTOR_WASM_URL,
  modelUrl: FACE_DETECTOR_MODEL_URL,
  getVideo: () => $("camera-video"),
  onDetection(bbox, inferenceMs) {
    const video = $("camera-video");
    updateFaceBox(bbox);
    processRatio(bbox.height / video.videoHeight, inferenceMs);
  },
  onNoDetection(inferenceMs, startedAt) {
    repState.trace.push({ t: Math.round(startedAt), raw: null, ms: Math.round(inferenceMs) });
    if (repState.trace.length > TRACE_MAX_SAMPLES) repState.trace.shift();
    hideFaceBox();
    checkFaceLostTimeout();
  },
});

function creditedChasePoints(rawCount) {
  return Math.round(rawCount * state.chaseMultiplier);
}

function renderChaseProgress(rawCount, announce = false) {
  if (!state.chasePlan) return null;
  const previous = state.chaseProgress;
  const progress = chaseProgress(state.chasePlan, creditedChasePoints(rawCount));
  state.chaseProgress = progress;
  const current = progress.current;
  const displayStage = progress.target;
  if (!displayStage) return null;
  const leading = progress.complete;
  const leader = chaseLeaderLabel(displayStage);
  const identityName = leading ? state.currentUser : leader;
  const identityAvatar = avatarForUser(identityName);
  $("chase-hud").classList.toggle("is-leading", leading);
  $("chase-identity").classList.toggle("is-leading", leading);
  $("chase-identity").innerHTML = `${leading ? '<span class="chase-crown">👑</span>' : ""}${avatarCircleHTML(identityAvatar, "4.75rem")}<div class="chase-identity-name">${escapeHtml(identityName)}</div><div class="chase-identity-role">${leading ? `New ${displayStage.label} leader` : `${displayStage.label} leader`}</div>`;
  $("chase-remaining").textContent = leading ? `+${formatNumber(Math.max(1, displayStage.lead))}` : formatNumber(current.remaining);
  $("chase-remaining").classList.toggle("is-leading", leading);
  $("chase-target-copy").textContent = leading ? "Ahead — extend your lead" : "Points to take the lead";
  $("chase-offline").classList.toggle("hidden", !state.chasePrepared?.offline);
  const adjusted = creditedChasePoints(rawCount);
  const weightedEl = $("chase-weighted-copy");
  weightedEl.classList.toggle("hidden", state.chaseMultiplier === 1);
  weightedEl.textContent = state.chaseMultiplier === 1 ? "" : `${rawCount} physical · ${adjusted} leaderboard points`;
  const thresholdPosition = 82;
  const fillPercent = leading ? 100 : Math.min(thresholdPosition, (adjusted / displayStage.pointsNeeded) * thresholdPosition);
  $("chase-tug-fill").style.width = `${fillPercent}%`;
  $("chase-you-label").textContent = "You";
  $("chase-rival-label").textContent = leading ? `${leader}, trailing` : leader;
  $("chase-session-count").textContent = `${formatNumber(rawCount)} pushup${rawCount === 1 ? "" : "s"} this session`;

  if (!announce || !previous) return null;
  if (progress.complete && !previous.complete) {
    launchConfetti("workout-confetti");
    state.chasePreviousLead = 0;
    return CHASE_TOOK_LEAD_LINE(leader, displayStage.label.toLowerCase());
  }
  if (progress.complete && progress.finalStage) {
    const milestone = crossedLeadMilestone(state.chasePreviousLead, progress.finalStage.lead);
    state.chasePreviousLead = progress.finalStage.lead;
    if (milestone) return milestone === 1
      ? "One point ahead. Crown acquired. Dignity optional."
      : CHASE_LEAD_MARGIN_LINE(milestone, leader);
  }
  if (current && adjusted > 0 && adjusted % 5 === 0) {
    return CHASE_GAP_LINES[Math.floor(adjusted / 5) % CHASE_GAP_LINES.length](current.remaining, leader, displayStage.label.toLowerCase());
  }
  if (rawCount >= state.chaseNextShoutAt) {
    state.chaseNextShoutAt = rawCount + 10 + Math.floor(Math.random() * 6);
    return pickFrom(CHASE_CHAOS_LINES);
  }
  return null;
}

async function startWorkout() {
  // Keep this synchronous with the tap so iOS unlocks audio before any
  // leaderboard refresh awaits below.
  if (soundIsEnabled()) unlockVoice();
  // Resolved once per session start (not once per pick) so "Random" draws a
  // fresh modifier every time — see resolveModifier in screens/modifiers.js.
  // Zen deliberately strips down feedback, so it never gets a modifier.
  // Horse is the one exception to "whatever's picked on Home": once a
  // target has been set with a modifier, every subsequent player is
  // required to match it (a beat-the-number-only comparison isn't fair if
  // the grip changed), so their own Home selection is overridden for that
  // turn only — see horseTurnHeroCopy in screens/horse.js for the matching
  // "Match required" copy shown alongside it.
  state.resolvedModifier = state.pushupMode === "zen"
    ? null
    : state.pushupMode === "horse" && state.horseGame?.targetModifier
      ? state.horseGame.targetModifier
      : resolveModifier(state.modifier);
  state.sessionLocation = currentSessionLocationSnapshot();
  if (state.pushupMode === "chase") {
    if (!state.chasePrepared?.eligible || state.chasePrepared.plan.user !== state.currentUser) await refreshChaseAvailability();
    if (!state.chasePrepared?.eligible) {
      toast("You’re leading every board. There’s nobody left to chase.", 3500);
      return;
    }
    state.chasePlan = JSON.parse(JSON.stringify(state.chasePrepared.plan));
    const chaseProfile = getWeightedProfile(state.currentUser);
    state.chaseMultiplier = chaseProfile.enabled && chaseProfile.bodyweightLbs > 0 ? weightedMultiplier(chaseProfile) : 1;
    state.chaseProgress = null;
    state.chasePreviousLead = 0;
    state.chaseNextShoutAt = 10 + Math.floor(Math.random() * 6);
  }
  if (state.pushupMode === "ladder") await refreshLadderRivals();
  // Warm every number this set could realistically reach so the first rep
  // (and every rep after it) plays with zero decode latency.
  try {
    preloadCountingRange(Math.max(60, (state.highScore || 0) + 40)).catch(() => {});
  } catch (e) { /* best-effort preload */ }
  if (state.pushupMode !== "zen") speak("Let's go");

  // Started in parallel with the permission prompt below instead of after it
  // — combined with the speculative warmup in showScreen(), this is usually
  // already resolved by the time we get here, so the await below is instant.
  const detectorReady = camera.ensureDetector();
  let stream;
  try {
    stream = await camera.requestStream();
    localStorage.setItem(LS.hasCameraStarted, "1");
    localStorage.removeItem(LS.cameraPermissionIssue);
  } catch (e) {
    localStorage.setItem(LS.cameraPermissionIssue, "1");
    toast("Camera access is required to count reps. Please allow camera permission.", 4000);
    detectorReady.catch(() => {});
    return;
  }

  toast("Loading face detector…", 2000);
  try {
    await detectorReady;
  } catch (e) {
    toast("Couldn't load the face detection model. Check your connection and try again.", 4500);
    stream.getTracks().forEach((t) => t.stop());
    return;
  }

  const video = $("camera-video");
  video.srcObject = stream;
  try { await video.play(); } catch (e) { /* autoplay quirks */ }
  applyCameraPreviewSetting();

  await acquireWakeLock();

  state.highScore = getHighScore(state.currentUser);
  state.pushupLast = getPushupLast(state.currentUser);
  resetRepState();
  await setupWorkoutModeState();
  state.workoutActive = true;
  state.sessionStartedAt = new Date();
  state.sessionProgression = createRepProgression();
  $("workout-idle").classList.add("hidden");
  $("workout-active").classList.remove("hidden");
  setChromeMinimized(true);

  // Pyramid's initial stack + counter badge position depend on layout
  // (getBoundingClientRect), so this can't render until #workout-active is
  // actually visible — doing it inside setupWorkoutModeState (still hidden
  // at that point) measured a zero-sized rect and left the badge pinned to
  // the HUD's top-left corner for the whole first row.
  if (state.pushupMode === "pyramid") renderPyramidWindow();

  if (state.pushupMode === "ladder") {
    const openingRivalCallout = ladderRivalCallout(1);
    if (openingRivalCallout) speak(openingRivalCallout);
  }

  camera.startDetection();
}

// Sets up the per-mode session state (countdown target / first card) and
// the HUD to match, once the mode is locked in for this session.
async function setupWorkoutModeState() {
  state.countdownTarget = state.pushupMode === "countdown" ? state.highScore + 1 : 0;
  state.cardRepsDone = 0;
  state.cardsCleared = [];
  renderCardsCompletedStack();
  const isCards = state.pushupMode === "cards";
  if (isCards) {
    const first = drawNextCard();
    preloadCard(peekNextCard());
    state.currentCard = first;
    state.cardTarget = first.value;
    $("card-flip").classList.remove("card-settle");
    document.querySelectorAll(".card-toss").forEach((el) => el.remove());
    setCardFace($("card-face-front"), first);
    setCardFace($("card-face-back"), first);
    cardPileJitter.clear();
    renderCardPile();
  } else {
    state.currentCard = null;
    state.cardTarget = 0;
  }
  $("cards-hud").classList.toggle("hidden", !isCards);
  $("cards-session-total").classList.toggle("hidden", !isCards);
  // Scopes the redesigned Classic/Countdown treatment (FAB complete button,
  // hero rep count) away from Cards mode, which is explicitly unchanged.
  $("workout-active").classList.toggle("mode-cards", isCards);

  state.pokerHandsCompleted = [];
  state.pokerAchievementsUnlocked = [];
  state.pokerResolving = false;
  const isPoker = state.pushupMode === "poker";
  if (isPoker) dealNextPokerHand();
  else {
    state.pokerHand = [];
    state.pokerCardIndex = 0;
    state.pokerCardTarget = 0;
    state.pokerCardRepsDone = 0;
  }
  $("poker-hud").classList.toggle("hidden", !isPoker);
  $("poker-session-total").classList.toggle("hidden", !isPoker);
  $("workout-active").classList.toggle("mode-poker", isPoker);

  state.diceRollsCleared = [];
  const isDice = state.pushupMode === "dice";
  if (isDice) {
    const first = rollDice();
    state.currentDice = first;
    state.diceTarget = first.sum;
    $("die-1").classList.remove("rolling");
    $("die-2").classList.remove("rolling");
    setDiceFaces(first);
  } else {
    state.currentDice = null;
    state.diceTarget = 0;
  }
  $("dice-hud").classList.toggle("hidden", !isDice);
  $("dice-session-total").classList.toggle("hidden", !isDice);

  const isWheel = state.pushupMode === "wheel";
  if (isWheel) {
    state.wheelTarget = 0;
    state.wheelRepsDone = 0;
    state.wheelLastTarget = 0;
    state.wheelSetModifier = null;
    state.wheelCue = null;
    state.wheelSpinning = false;
    state.wheelLandings = [];
    wheelRotationTotal = 0;
    initializeWheelDial();
    renderWheel();
    advanceWheelSpin(); // auto-spin the first set, no tap needed
  } else {
    state.wheelTarget = 0;
    state.wheelRepsDone = 0;
  }
  $("wheel-hud").classList.toggle("hidden", !isWheel);
  $("wheel-session-total").classList.toggle("hidden", !isWheel);
  $("wheel-progress-track").classList.toggle("hidden", !isWheel);
  $("wheel-progress-fill").style.width = "0%";

  const isLadder = state.pushupMode === "ladder";
  if (isLadder) {
    state.ladderRung = 1;
    state.ladderRepsDone = 0;
    state.ladderMaxRungCleared = 0;
    const ladderWindow = $("ladder-rung-window");
    ladderWindow.innerHTML = "";
    delete ladderWindow.dataset.renderKey;
  }
  $("ladder-hud").classList.toggle("hidden", !isLadder);
  $("ladder-session-total").classList.toggle("hidden", !isLadder);
  $("ladder-rivals-offline").classList.toggle("hidden", !isLadder || !state.ladderRivalsOffline);

  const isSharpshooter = state.pushupMode === "sharpshooter";
  if (isSharpshooter) await loadSharpshooterMode();
  clearTimeout(state.sharpshooterAnimationTimer);
  state.sharpshooterAnimationTimer = null;
  state.sharpshooterTargetsDestroyed = 0;
  state.sharpshooterLongestShot = 0;
  if (isSharpshooter) loadNextSharpshooterTarget();
  else {
    state.sharpshooterTarget = 0;
    state.sharpshooterRepsDone = 0;
  }
  $("sharpshooter-target").classList.remove("rep-hit", "shatter", "rebuild");
  clearSharpshooterShots();
  $("sharpshooter-hud").classList.toggle("hidden", !isSharpshooter);
  $("workout-active").classList.toggle("mode-sharpshooter", isSharpshooter);

  const isPyramid = state.pushupMode === "pyramid";
  if (isPyramid) await loadPyramidMode();
  if (isPyramid) {
    state.pyramidRow = state.pyramidSize;
    state.pyramidRepsDone = 0;
    state.pyramidPhase = "descending";
    state.pyramidPeakReached = false;
    state.pyramidCompleted = false;
    state.pyramidTotalReps = pyramidMode.pyramidTotalReps(state.pyramidSize, state.pyramidDirection);
    delete $("pyramid-window").dataset.renderKey;
  }
  $("pyramid-hud").classList.toggle("hidden", !isPyramid);
  $("pyramid-session-total").classList.toggle("hidden", !isPyramid);

  const isHorse = state.pushupMode === "horse";
  if (isHorse) renderHorseTurnHero();
  $("horse-hud").classList.toggle("hidden", !isHorse);
  $("horse-session-total").classList.toggle("hidden", !isHorse);
  if (isHorse) $("horse-session-total").textContent = "Live count: 0";
  if (isHorse) updateHorseMeter(0); else $("horse-meter").classList.add("hidden");

  // Tug of War's burst screen is otherwise the plain Active Session shell —
  // the only addition is a "Round N/5" pill in the header, see the spec.
  const isTow = state.pushupMode === "tow";
  $("tow-workout-round-pill").classList.toggle("hidden", !isTow);
  if (isTow && state.towGame) {
    $("tow-workout-round-pill").textContent = state.towGame.sudden
      ? `Sudden death · Round ${state.towGame.round}`
      : `Round ${state.towGame.round}/${state.towGame.rounds}`;
  }
  if (isTow) updateTowRopeMeter(0); else $("tow-rope-meter-wrap").classList.add("hidden");

  // Pulse's band was already computed and locked in on the setup screen
  // (state.pulseBandLow/High/Width) — this just starts the live run's
  // clock, timers, and per-run bookkeeping. See pulseStartLiveRun.
  const isPulse = state.pushupMode === "pulse";
  if (isPulse) pulseStartLiveRun(); else pulseStopLiveTimers();
  $("pulse-hud").classList.toggle("hidden", !isPulse);
  $("workout-active").classList.toggle("mode-pulse", isPulse);

  // Cock Mode's median was already computed and locked in on the setup
  // screen (state.cockMedianRpm) — this just starts the live run's clock,
  // timers, and per-run bookkeeping. See cockStartLiveRun.
  const isCock = state.pushupMode === "cock";
  if (isCock) cockStartLiveRun(); else cockStopLiveTimers();
  $("cock-hud").classList.toggle("hidden", !isCock);
  $("workout-active").classList.toggle("mode-cock", isCock);

  const hud = workoutHudModel(state.pushupMode, state.highScore);
  $("chase-hud").classList.toggle("hidden", !hud.chase);
  if (hud.chase) renderChaseProgress(0);

  // Classic/Countdown keep the giant hero number; Cards', Dice's, and
  // Ladder's focal point is their own visual, so the number/label live only
  // in the subordinate line for those three.
  $("workout-active").classList.toggle("mode-zen", hud.zen);
  $("rep-count").classList.toggle("hidden", hud.hideHero);
  $("rep-label").classList.toggle("hidden", hud.hideHero);
  // Dice's own subordinate line already carries the meaningful number, so
  // the high-score countdown (Classic/Countdown framing) doesn't fit there.
  $("highscore-message").classList.toggle("hidden", hud.hideHighscore);
  $("thermometer-wrap").classList.toggle("hidden", hud.hideThermometer);
  renderHeroForCount(0);

  const modifierPicked = state.resolvedModifier ? MODIFIERS.find((m) => m.id === state.resolvedModifier) : null;
  $("modifier-cue").classList.toggle("hidden", !modifierPicked);
  if (modifierPicked) {
    $("modifier-cue-icon").innerHTML = modifierIconHTML(modifierPicked.id) || escapeHtml(modifierPicked.icon);
    $("modifier-cue-label").textContent = modifierPicked.cueLabel;
    $("modifier-cue-sub").textContent = modifierPicked.cueSub;
  }
}

function stopCameraAndDetection() {
  camera.stop();
}

function stopWorkoutHard() {
  clearTimeout(state.sharpshooterAnimationTimer);
  state.sharpshooterAnimationTimer = null;
  pulseStopLiveTimers();
  cockStopLiveTimers();
  stopCameraAndDetection();
  releaseWakeLock();
  state.workoutActive = false;
  $("workout-active").classList.add("hidden");
  $("workout-idle").classList.remove("hidden");
  setChromeMinimized(false);
}

let lastFunMessageIndex = -1;
function pickFunMessage(n) {
  let idx;
  do {
    idx = Math.floor(Math.random() * FUN_MESSAGES.length);
  } while (idx === lastFunMessageIndex && FUN_MESSAGES.length > 1);
  lastFunMessageIndex = idx;
  return FUN_MESSAGES[idx](n);
}

const CONFETTI_EMOJI = ["🎉", "💪", "🔥", "⭐", "🏆", "😤", "🚀", "👑"];
const PLANK_EMOJI = ["🪵", "🪓", "🧱", "📏", "🪚"];
const confettiTimers = new WeakMap();
function launchConfetti(targetId = "confetti", emojiSet = CONFETTI_EMOJI, pieceCount = 24) {
  const el = $(targetId);
  el.innerHTML = "";
  for (let i = 0; i < pieceCount; i++) {
    const span = document.createElement("span");
    span.className = "confetti-piece";
    span.textContent = emojiSet[Math.floor(Math.random() * emojiSet.length)];
    span.style.left = `${Math.random() * 100}%`;
    span.style.fontSize = `${1 + Math.random() * 1.2}rem`;
    span.style.animationDuration = `${1.8 + Math.random() * 1.4}s`;
    span.style.animationDelay = `${Math.random() * 0.4}s`;
    el.appendChild(span);
  }
  clearTimeout(confettiTimers.get(el));
  confettiTimers.set(el, setTimeout(() => { el.innerHTML = ""; }, 4000));
}

// Detects whether the just-logged session is the specific moment a user
// breaks their own PR in an active "pr" challenge they're enrolled in — i.e.
// no earlier in-window session already beat their baseline, but this one
// does. Guards against re-firing the celebration on every session after the
// PR is already broken. Only the first matching challenge is reported (an
// exceedingly rare edge case if multiple "pr" windows overlap).
function detectPrAchievement(session) {
  const now = new Date();
  // Only challenges tracking the same activity bucket as this session can be
  // affected by it — a squat PR challenge can't be won with a pushup set.
  const activeChallenges = challengeDefs.filter(
    (c) => c.goalType === "pr" && challengeActivity(c) === "pushups" && challengeStatus(c, now) === "active" && challengeParticipantsOf(c).includes(state.currentUser)
  );
  for (const c of activeChallenges) {
    const { startDate } = challengeWindow(c);
    const baseline = userPriorBestSet(state.currentUser, startDate, challengeActivity(c));
    const priorSessionsInWindow = challengeSessions(c).filter((s) => s.user === state.currentUser && s.id !== session.id);
    const alreadyAchieved = priorSessionsInWindow.some((s) => s.count > baseline);
    if (!alreadyAchieved && session.count > baseline) {
      return { title: c.title, newCount: session.count, oldBest: baseline };
    }
  }
  return null;
}

// Horse's completion flow branches off completeWorkout entirely — it saves a
// real session (so it counts toward stats/streaks like every other mode, see
// HORSE_PLAN.md) but then routes into the game's own letter/turn-order/
// summary screens instead of the shared screen-summary.
async function completeHorseTurn(rawCount) {
  clearTimeout(state.sharpshooterAnimationTimer);
  state.sharpshooterAnimationTimer = null;
  stopCameraAndDetection();
  await releaseWakeLock();
  state.workoutActive = false;
  $("workout-active").classList.add("hidden");
  $("workout-idle").classList.remove("hidden");

  const game = state.horseGame;
  const user = currentTurnPlayer(game);
  const lettersBefore = game.players[user].letters;
  const targetBeforeTurn = game.target;
  const completedAt = new Date();

  const session = {
    id: uuid(),
    user,
    timestamp: completedAt.toISOString(),
    count: rawCount,
    avatar: avatarForUser(user).id,
    startedAt: state.sessionStartedAt ? state.sessionStartedAt.toISOString() : undefined,
    sessionProgression: finalizeRepProgression(state.sessionProgression, completedAt - state.sessionStartedAt, rawCount),
    mode: "horse",
    horseGameId: game.id,
    horseTarget: game.target,
    ...(state.resolvedModifier ? { modifier: state.resolvedModifier } : {}),
    ...(state.sessionLocation ? { location: state.sessionLocation } : {}),
  };
  const cached = getCachedData();
  cached.sessions.push(session);
  cacheData(cached);
  try { await commitSession(session); } catch (e) { enqueueSession(session); }

  let updated;
  if (game.sessionType === "invite" || game.sessionType === "open") {
    try {
      const res = await workerPostHorseTurn({ gameId: game.id, user, reps: rawCount, modifier: state.resolvedModifier });
      updated = res.game;
    } catch (e) {
      // Best-effort local fallback so this device's UI still progresses —
      // the server stays the source of truth and the next successful
      // refresh (see openHorseTurnOrder) reconciles it.
      toast("Couldn't sync your set — check your connection. Your view may be out of date until it reconnects.", 5000);
      updated = applyTurn(game, { user, reps: rawCount, modifier: state.resolvedModifier, now: Date.now() });
    }
  } else {
    updated = applyTurn(game, { user, reps: rawCount, modifier: state.resolvedModifier, now: Date.now() });
  }
  state.horseGame = updated;
  upsertLocalHorseGame(updated);

  const gotLetter = updated.players[user].letters > lettersBefore;
  if (gotLetter) {
    speak(pickFrom(updated.players[user].out ? HORSE_ELIMINATED_LINES : HORSE_LETTER_LINES));
    state.horseLetterEvent = {
      forUser: user,
      needed: game.target,
      reps: rawCount,
      lettersLeft: updated.word.length - updated.players[user].letters,
      justWentOut: updated.players[user].out,
    };
    renderHorseLetterScreen();
    showScreen("screen-horse-letter");
    return;
  }
  speak(pickFrom(HORSE_CLEAR_LINES));
  // Only a real celebration if there was a bar to beat — the very first set
  // of the game (targetBeforeTurn == null) just sets it, nothing was cleared.
  const beatTheBar = targetBeforeTurn != null;
  if (updated.status === "complete") {
    renderHorseSummary();
    showScreen("screen-horse-summary");
    if (beatTheBar) launchConfetti("horse-summary-confetti");
    return;
  }
  await openHorseTurnOrder();
  if (beatTheBar) {
    const confettiId = state.screen === "screen-horse-summary" ? "horse-summary-confetti"
      : state.screen === "screen-horse-target-choice" ? "horse-choice-confetti"
      : "horse-turnorder-confetti";
    launchConfetti(confettiId);
  }
}

// Tug of War's completion flow branches off completeWorkout entirely, same
// reasoning as Horse's completeHorseTurn just above: it saves a real session
// (mode: "tow", counts toward stats/streaks like every other mode) but then
// routes into the game's own burst-complete/handoff/summary screens instead
// of the shared screen-summary.
async function completeTowBurst(rawCount) {
  clearTimeout(state.sharpshooterAnimationTimer);
  state.sharpshooterAnimationTimer = null;
  stopCameraAndDetection();
  await releaseWakeLock();
  state.workoutActive = false;
  $("workout-active").classList.add("hidden");
  $("workout-idle").classList.remove("hidden");

  const game = state.towGame;
  const user = towCurrentTurnPlayer(game);
  const team = towCurrentTurnTeam(game);
  const completedAt = new Date();

  const session = {
    id: uuid(),
    user,
    timestamp: completedAt.toISOString(),
    count: rawCount,
    avatar: avatarForUser(user).id,
    startedAt: state.sessionStartedAt ? state.sessionStartedAt.toISOString() : undefined,
    sessionProgression: finalizeRepProgression(state.sessionProgression, completedAt - state.sessionStartedAt, rawCount),
    mode: "tow",
    towGameId: game.id,
    ...(state.sessionLocation ? { location: state.sessionLocation } : {}),
  };
  const cached = getCachedData();
  cached.sessions.push(session);
  cacheData(cached);
  try { await commitSession(session); } catch (e) { enqueueSession(session); }

  let updated;
  if (game.sessionType !== "live") {
    try {
      const res = await workerPostTowBurst({ gameId: game.id, user, reps: rawCount });
      updated = res.game;
    } catch (e) {
      // Best-effort local fallback so this device's UI still progresses —
      // the server stays the source of truth and the next successful
      // refresh (see openTowMatch) reconciles it.
      toast("Couldn't sync your burst — check your connection. Your view may be out of date until it reconnects.", 5000);
      updated = applyTowBurst(game, { user, reps: rawCount, now: Date.now() });
    }
  } else {
    updated = applyTowBurst(game, { user, reps: rawCount, now: Date.now() });
  }
  state.towGame = updated;
  upsertLocalTowGame(updated);

  speak(pickFrom(updated.status === "complete" && updated.winner === team ? TOW_WIN_LINES : TOW_PULL_LINES));

  state.towBurstEvent = { team, delta: rawCount, user };
  renderTowBurstComplete();
  showScreen("screen-tow-burst-complete");
  if (updated.status === "complete" && updated.winner === team) launchConfetti("tow-burst-confetti");
}

// ------------------- Pulse mode (live run) -------------------
// Pulse reuses the Classic camera/rep-counter pipeline unchanged (see
// processRatio/onRepCounted) — this section is only the pacing overlay on
// top: an evaluation tick that turns rep timestamps into a rolling rpm and
// runs the modes/pulse.js state machine, plus the HUD/trace rendering and
// the metronome. See docs/pulse-mode-plan.md.
const PULSE_EVAL_TICK_MS = 150;
const PULSE_TRACE_WINDOW_MS = 60000;
// How much of the trace is drawn "hot" (full weight/colour) vs faded into
// history — see the live trace's design note in the mode plan.
const PULSE_TRACE_RECENT_MS = 8000;
// Where "now" sits across the 280-wide trace viewBox — 70%, not the far
// edge (see renderPulseTrace/pulse-now-marker in style.css, which must
// match this as a matching `left: 70%`).
const PULSE_TRACE_NOW_X = 280 * 0.7;
let pulseEvalTimer = null;
let pulseMetronomeTimer = null;
let pulseMetronomeNextTickMs = null;

function pulseStopLiveTimers() {
  if (pulseEvalTimer != null) clearInterval(pulseEvalTimer);
  if (pulseMetronomeTimer != null) clearTimeout(pulseMetronomeTimer);
  pulseEvalTimer = null;
  pulseMetronomeTimer = null;
}

function pulseStartLiveRun() {
  pulseStopLiveTimers();
  const now = performance.now();
  state.pulseRunState = pulseCreateRunState(now);
  state.pulseRepTimestamps = [];
  state.pulseTraceSamples = [];
  state.pulseFullTraceSamples = [];
  state.pulseResult = null;
  $("pulse-band-caption").textContent = `Band ${state.pulseBandLow} – ${state.pulseBandHigh}`;
  $("pulse-elapsed").classList.remove("pulse-elapsed-hot", "pulse-elapsed-cold");
  renderPulseLiveHud(0);
  pulseEvalTimer = setInterval(pulseEvaluateTick, PULSE_EVAL_TICK_MS);
  pulseMetronomeNextTickMs = now + pulseMetronomeIntervalMs();
  if (state.pulseMetronomeEnabled) pulseScheduleMetronomeTick();
}

// One tick per full rep (push + down) at the band-centre rate — so a tick
// lands roughly when he should be starting the next rep. Was one tick per
// *phase* (30000/centerRpm), which at real measured paces (~50-70rpm) came
// out to a click every 400-600ms, doubling to ~200-300ms out-of-band —
// fast enough to read as broken clicking rather than a pace cue. Full-rep
// period halves that rate at both the base and out-of-band-warning speed.
function pulseMetronomeIntervalMs() {
  const centerRpm = (state.pulseBandLow + state.pulseBandHigh) / 2 || 30;
  const periodMs = 60000 / centerRpm;
  const outOfBand = state.pulseRunState && (state.pulseRunState.phase === "hot" || state.pulseRunState.phase === "cold");
  return Math.max(150, outOfBand ? periodMs / 2 : periodMs);
}

// A metronome is the reference you play against, not an echo of what you
// just did — so this is a steady clock ticking at the *ideal* target rate
// from run start (pulseMetronomeNextTickMs), and it is never resynced to
// an actual camera-detected rep. Each tick schedules the next one by
// advancing the ideal schedule (`+= interval`), not by measuring from
// "now" — that's what keeps it drift-free over a long run instead of
// compounding setTimeout slop, and it's also why one early/late real push
// can't knock the beat off: only a genuine tempo change (entering/leaving
// hot/cold, which changes the interval itself) moves it.
function pulseScheduleMetronomeTick() {
  if (pulseMetronomeTimer != null) clearTimeout(pulseMetronomeTimer);
  pulseMetronomeTimer = null;
  if (!state.pulseMetronomeEnabled || !state.pulseRunState || state.pulseRunState.ended) return;
  const delay = Math.max(0, pulseMetronomeNextTickMs - performance.now());
  pulseMetronomeTimer = setTimeout(() => {
    pulseMetronomeTimer = null;
    if (!state.pulseRunState || state.pulseRunState.ended) return;
    if (state.pulseMetronomeEnabled && soundIsEnabled()) playPulseTick();
    pulseMetronomeNextTickMs += pulseMetronomeIntervalMs();
    pulseScheduleMetronomeTick();
  }, delay);
}

function pulseEvaluateTick() {
  if (!state.pulseRunState || state.pulseRunState.ended) return;
  const now = performance.now();
  const rollingRpm = pulseRollingRpm(state.pulseRepTimestamps, now);
  const prevPhase = state.pulseRunState.phase;
  state.pulseRunState = pulseTick(state.pulseRunState, { nowMs: now, rollingRpm, bandLow: state.pulseBandLow, bandHigh: state.pulseBandHigh });

  const sample = { t: now, rpm: rollingRpm };
  state.pulseTraceSamples.push(sample);
  const cutoff = now - PULSE_TRACE_WINDOW_MS;
  while (state.pulseTraceSamples.length && state.pulseTraceSamples[0].t < cutoff) state.pulseTraceSamples.shift();
  state.pulseFullTraceSamples.push(sample);

  renderPulseLiveHud(rollingRpm);

  if (state.pulseRunState.phase !== prevPhase) {
    if (state.pulseRunState.phase === "hot") {
      vibrate([60, 50, 60, 50, 60]);
      speak(pickFrom(PULSE_HOT_LINES));
    } else if (state.pulseRunState.phase === "cold") {
      vibrate([150, 100, 150]);
      speak(pickFrom(PULSE_COLD_LINES));
    }
  }

  if (state.pulseRunState.ended) completePulseRun();
}

function pulseTraceY(rpm) {
  const low = state.pulseBandLow, high = state.pulseBandHigh;
  const span = Math.max(1, high - low);
  const y = 104 - ((rpm - low) / span) * 58;
  return Math.max(4, Math.min(146, y));
}

// Catmull-Rom -> cubic Bezier, uniform parametrization (tension 1/6) — the
// standard way to draw a smooth curve through a series of raw points
// without a charting library. Used for every Pulse trace (live + recap)
// since 150ms-sampled rpm is noisy enough that straight polyline segments
// between points look visibly jagged. 1 or 2 points fall back to a dot/line
// since there's nothing to curve.
function pulseSmoothPathD(points) {
  if (!points.length) return "";
  if (points.length === 1) return `M ${points[0][0]},${points[0][1]}`;
  if (points.length === 2) return `M ${points[0][0]},${points[0][1]} L ${points[1][0]},${points[1][1]}`;
  let d = `M ${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
  }
  return d;
}

function renderPulseTrace() {
  const samples = state.pulseTraceSamples;
  const dot = $("pulse-trace-dot");
  if (!samples.length) {
    $("pulse-trace-fade").setAttribute("d", "");
    $("pulse-trace-head").setAttribute("d", "");
    dot.classList.add("hidden");
    return;
  }
  const now = samples[samples.length - 1].t;
  const toXY = (s) => {
    const ageMs = now - s.t;
    // "Now" sits at PULSE_TRACE_NOW_X (70% across), not the far edge — an
    // edge-pinned head anchors the eye there with no room to read the
    // approach of the line. History compresses into the space to its left;
    // the remaining ~30% to the right stays deliberately empty.
    const x = Math.max(0, Math.min(PULSE_TRACE_NOW_X, PULSE_TRACE_NOW_X * (1 - ageMs / PULSE_TRACE_WINDOW_MS)));
    return [x, pulseTraceY(s.rpm)];
  };
  const fadeSamples = samples.filter((s) => now - s.t > PULSE_TRACE_RECENT_MS);
  const headSamples = samples.filter((s) => now - s.t <= PULSE_TRACE_RECENT_MS);
  // Carry the fade segment's last point into the head segment so the two
  // curves connect with no visible gap at the recent/history seam.
  if (fadeSamples.length) headSamples.unshift(fadeSamples[fadeSamples.length - 1]);
  $("pulse-trace-fade").setAttribute("d", pulseSmoothPathD(fadeSamples.map(toXY)));
  $("pulse-trace-head").setAttribute("d", pulseSmoothPathD(headSamples.map(toXY)));

  const last = samples[samples.length - 1];
  dot.classList.remove("hidden");
  dot.setAttribute("cx", PULSE_TRACE_NOW_X);
  dot.setAttribute("cy", String(pulseTraceY(last.rpm)));
}

function renderPulseRecovery(label, tone) {
  const remainingMs = pulseRecoveryRemainingMs(state.pulseRunState, performance.now());
  if (remainingMs == null) {
    $("pulse-recovery").classList.remove("pulse-recovery-active");
    return;
  }
  $("pulse-recovery").classList.add("pulse-recovery-active");
  $("pulse-recovery-label").textContent = label;
  $("pulse-recovery-label").className = `pulse-recovery-label pulse-recovery-${tone}`;
  $("pulse-recovery-time").textContent = `${(remainingMs / 1000).toFixed(1)}s`;
  $("pulse-recovery-time").className = `pulse-recovery-time pulse-recovery-${tone}`;
  $("pulse-recovery-fill").style.width = `${Math.max(0, Math.min(100, (remainingMs / PULSE_RECOVERY_MS) * 100))}%`;
  $("pulse-recovery-fill").className = `pulse-recovery-fill pulse-recovery-fill-${tone}`;
}

function renderPulseLiveHud(rollingRpm) {
  const r = state.pulseRunState;
  if (!r) return;
  const elapsedMs = performance.now() - r.runStartMs;
  const elapsedEl = $("pulse-elapsed");
  elapsedEl.textContent = formatDuration(Math.max(0, elapsedMs));
  $("pulse-stat-pace").innerHTML = `${Math.round(rollingRpm)}<span class="pulse-stat-unit">rpm</span>`;
  $("pulse-stat-reps").textContent = String(state.pulseRepTimestamps.length);

  const pill = $("pulse-status-pill");
  const traceWrap = $("pulse-trace-wrap");
  // The out-of-band cue used to be a full inset frame around the whole
  // screen — distracting. It's the elapsed-time number itself that changes
  // color now, same readable-without-looking-directly signal, less noise.
  elapsedEl.classList.remove("pulse-elapsed-hot", "pulse-elapsed-cold");
  if (r.phase === "grace") {
    pill.textContent = "FINDING PACE…";
    pill.className = "pulse-status-pill pulse-pill-neutral";
    $("pulse-recovery").classList.remove("pulse-recovery-active");
  } else if (r.phase === "in-band") {
    pill.textContent = "IN BAND";
    pill.className = "pulse-status-pill pulse-pill-good";
    $("pulse-recovery").classList.remove("pulse-recovery-active");
  } else if (r.phase === "hot") {
    pill.textContent = "TOO HOT";
    pill.className = "pulse-status-pill pulse-pill-hot";
    elapsedEl.classList.add("pulse-elapsed-hot");
    renderPulseRecovery("Above the ceiling — ease off", "hot");
  } else {
    pill.textContent = "TOO COLD";
    pill.className = "pulse-status-pill pulse-pill-cold";
    elapsedEl.classList.add("pulse-elapsed-cold");
    renderPulseRecovery("Below the floor — pick it up", "cold");
  }
  traceWrap.classList.toggle("pulse-trace-hot", r.phase === "hot");
  traceWrap.classList.toggle("pulse-trace-cold", r.phase === "cold");
  $("pulse-ceiling-line").classList.toggle("pulse-line-active", r.phase === "hot");
  $("pulse-floor-line").classList.toggle("pulse-line-active", r.phase === "cold");

  renderPulseTrace();
}

// "hot"/"cold"/"in" relative to the band this run was played against —
// shared by the results trace's per-segment coloring and its endpoint dot.
function pulseZoneOf(rpm) {
  if (rpm > state.pulseBandHigh) return "hot";
  if (rpm < state.pulseBandLow) return "cold";
  return "in";
}

// ------------------- Cock Mode (live run) -------------------
// Cock Mode reuses the Classic camera/rep-counter pipeline unchanged (see
// state.cockRepTimestamps pushed in updateRepCount) — cockStartLiveRun just
// runs the modes/cock.js state machine, plus the HUD/trace rendering. See
// docs/cock-mode-plan.md.
const COCK_EVAL_TICK_MS = 150;
const COCK_TRACE_WINDOW_MS = 30000;
const COCK_TRACE_NOW_X = 280 * 0.7;
let cockEvalTimer = null;

function cockStopLiveTimers() {
  if (cockEvalTimer != null) clearInterval(cockEvalTimer);
  cockEvalTimer = null;
}

function cockStartLiveRun() {
  cockStopLiveTimers();
  const now = performance.now();
  state.cockRunState = cockCreateRunState(now);
  state.cockRepTimestamps = [];
  state.cockTraceSamples = [];
  state.cockFullTraceSamples = [];
  renderCockLiveHud(0);
  cockEvalTimer = setInterval(cockEvaluateTick, COCK_EVAL_TICK_MS);
}

// Nerve/resolve threshold crossings that get a spoken taunt — fires once per
// downward crossing, not on a timer (mirrors Pulse's phase-change guard).
const COCK_TAUNT_THRESHOLDS = [50, 25];

function cockEvaluateTick() {
  if (!state.cockRunState || state.cockRunState.ended) return;
  const now = performance.now();
  const rollingRpm = cockRollingRpm(state.cockRepTimestamps, now);
  const prevState = state.cockRunState;
  state.cockRunState = cockTick(prevState, { nowMs: now, rollingRpm, medianRpm: state.cockMedianRpm });

  const cockRpm = cockPaceRpm(state.cockMedianRpm, now - state.cockRunState.runStartMs);
  const sample = { t: now, youRpm: rollingRpm, cockRpm };
  state.cockTraceSamples.push(sample);
  const cutoff = now - COCK_TRACE_WINDOW_MS;
  while (state.cockTraceSamples.length && state.cockTraceSamples[0].t < cutoff) state.cockTraceSamples.shift();
  state.cockFullTraceSamples.push(sample);

  renderCockLiveHud(rollingRpm);

  for (const threshold of COCK_TAUNT_THRESHOLDS) {
    if (prevState.cockNerve > threshold && state.cockRunState.cockNerve <= threshold) {
      vibrate([60, 50, 60]);
      speak(pickFrom(COCK_TAUNT_LINES));
      break;
    }
  }

  if (state.cockRunState.ended) completeCockRun();
}

function cockSmoothPathD(points) {
  return pulseSmoothPathD(points);
}

function renderCockTrace() {
  const samples = state.cockTraceSamples;
  const youDot = $("cock-trace-you-dot");
  const botDot = $("cock-trace-bot-dot");
  if (!samples.length) {
    $("cock-trace-you").setAttribute("d", "");
    $("cock-trace-bot").setAttribute("d", "");
    youDot.classList.add("hidden");
    botDot.classList.add("hidden");
    return;
  }
  const now = samples[samples.length - 1].t;
  // Auto-scaled y-axis (unlike Pulse's fixed band) — Cock Mode has no fixed
  // bounds, both lines just need to fit the visible window with headroom.
  const maxRpm = Math.max(20, ...samples.map((s) => Math.max(s.youRpm, s.cockRpm))) * 1.15;
  const toXY = (rpm, t) => {
    const ageMs = now - t;
    const x = Math.max(0, Math.min(COCK_TRACE_NOW_X, COCK_TRACE_NOW_X * (1 - ageMs / COCK_TRACE_WINDOW_MS)));
    const y = Math.max(4, Math.min(146, 146 - (rpm / maxRpm) * 140));
    return [x, y];
  };
  $("cock-trace-you").setAttribute("d", cockSmoothPathD(samples.map((s) => toXY(s.youRpm, s.t))));
  $("cock-trace-bot").setAttribute("d", cockSmoothPathD(samples.map((s) => toXY(s.cockRpm, s.t))));

  const last = samples[samples.length - 1];
  const [youX, youY] = toXY(last.youRpm, last.t);
  const [botX, botY] = toXY(last.cockRpm, last.t);
  youDot.classList.remove("hidden");
  youDot.setAttribute("cx", String(youX));
  youDot.setAttribute("cy", String(youY));
  botDot.classList.remove("hidden");
  botDot.setAttribute("cx", String(botX));
  botDot.setAttribute("cy", String(botY));
}

function renderCockLiveHud(rollingRpm) {
  const r = state.cockRunState;
  if (!r) return;
  const elapsedMs = performance.now() - r.runStartMs;
  $("cock-elapsed").textContent = formatDuration(Math.max(0, elapsedMs));
  $("cock-stat-pace").innerHTML = `${Math.round(rollingRpm)}<span class="cock-stat-unit">rpm</span>`;
  $("cock-stat-reps").textContent = String(state.cockRepTimestamps.length);

  const cockRpm = cockPaceRpm(state.cockMedianRpm, elapsedMs);
  $("cock-bot-rpm-value").textContent = String(Math.round(cockRpm));

  const pill = $("cock-status-pill");
  if (r.phase === "grace") {
    pill.textContent = "FINDING PACE…";
    pill.className = "cock-status-pill cock-pill-neutral";
  } else if (r.phase === "ahead") {
    pill.textContent = "YOU'RE AHEAD";
    pill.className = "cock-status-pill cock-pill-good";
  } else {
    pill.textContent = "FALLING BEHIND";
    pill.className = "cock-status-pill cock-pill-bad";
  }

  $("cock-nerve-fill").style.width = `${Math.max(0, Math.min(100, r.cockNerve))}%`;
  $("cock-bot-line").textContent = r.cockNerve <= 25 ? "One step from folding" : r.cockNerve <= 50 ? "Wobbling" : r.cockNerve <= 75 ? "Uneasy" : "Steady";

  renderCockTrace();
}

function renderCockSummary() {
  const r = state.cockResult;
  if (!r) return;
  $("summary-count").textContent = formatNumber(r.reps);
  const win = r.result === "win";
  $("summary-cock-outcome").textContent = win ? "You win! 🐓" : "The cock wins";
  $("summary-cock-outcome").className = `summary-cock-outcome ${win ? "summary-cock-outcome-win" : "summary-cock-outcome-loss"}`;
  const causeText = r.endReason === "nerve_zero" ? "The cock chickened out"
    : r.endReason === "resolve_zero" ? "You chickened out"
    : r.endReason === "fab_ahead" ? "You banked it while ahead"
    : "You stopped while behind";
  $("summary-cock-cause").textContent = causeText;
  const record = getCockRecord(state.currentUser);
  if (win && record.streak > 1) {
    $("summary-cock-streak").textContent = `${record.streak} wins in a row!`;
    $("summary-cock-streak").classList.remove("hidden");
  } else {
    $("summary-cock-streak").classList.add("hidden");
  }
  $("summary-cock-result").classList.remove("hidden");
}

async function completeCockRun() {
  cockStopLiveTimers();
  const result = state.cockRunState;
  const reps = state.cockRepTimestamps.length;
  stopCameraAndDetection();
  await releaseWakeLock();
  state.workoutActive = false;
  $("workout-active").classList.add("hidden");
  $("workout-idle").classList.remove("hidden");
  setChromeMinimized(false);

  const session = {
    id: uuid(),
    user: state.currentUser,
    timestamp: new Date().toISOString(),
    count: reps,
    avatar: state.currentAvatar,
    startedAt: state.sessionStartedAt ? state.sessionStartedAt.toISOString() : undefined,
    mode: "cock",
    cockResult: result.result,
    cockEndReason: result.endReason,
    cockMedianRpm: state.cockMedianRpm,
    cockFinalCockRpm: result.finalCockRpm,
    ...(state.sessionLocation ? { location: state.sessionLocation } : {}),
  };

  // Optimistically reflect it locally right away so it shows up immediately.
  const cached = getCachedData();
  cached.sessions.push(session);
  cacheData(cached);

  state.lastSessionType = "cock";
  state.cockResult = { ...result, reps };
  state.summarySessionId = session.id;
  state.summaryPrAchieved = null;
  state.summaryChaseResult = null;
  state.summaryRoadtripConquests = [];

  renderCockSummary();
  $("missed-reps-wrap").classList.add("hidden");
  $("summary-weighted-note").classList.add("hidden");
  $("summary-sync-status").textContent = "";
  preloadWorkoutShareMessages();
  showScreen("screen-summary");
  const win = result.result === "win";
  if (win) launchConfetti("confetti", CONFETTI_EMOJI, 24);
  speak(win ? pickFrom(COCK_LOSS_LINES) : pickFrom(COCK_WIN_LINES));

  try {
    await commitSession(session);
  } catch (e) {
    enqueueSession(session);
    $("summary-sync-status").textContent = "Saved on this device — will sync automatically when back online.";
  }
}

function renderPulseSummaryTrace() {
  const samples = state.pulseFullTraceSamples;
  const r = state.pulseResult;
  const lineGroup = $("summary-pulse-trace-line");
  const dot = $("summary-pulse-trace-dot");
  const svgW = 240, bandTop = 22, bandBottom = 48;
  if (!samples.length || !r) {
    lineGroup.innerHTML = "";
    dot.classList.add("hidden");
    $("summary-pulse-trace-end").textContent = formatDuration((r?.secondsHeld || 0) * 1000);
    return;
  }
  const startT = samples[0].t;
  const totalMs = Math.max(1, samples[samples.length - 1].t - startT);
  const span = Math.max(1, state.pulseBandHigh - state.pulseBandLow);
  const points = samples.map((s) => {
    const x = Math.max(0, Math.min(svgW, ((s.t - startT) / totalMs) * svgW));
    const y = Math.max(2, Math.min(66, bandBottom - ((s.rpm - state.pulseBandLow) / span) * (bandBottom - bandTop)));
    return { x, y, zone: pulseZoneOf(s.rpm) };
  });

  // One smooth <path> per contiguous same-zone run, colored for the
  // stretches that ran above/below the band rather than a single tint for
  // the whole trace — makes it obvious at a glance where he was fighting
  // vs. steady.
  const segments = [];
  let current = null;
  for (const p of points) {
    if (!current || current.zone !== p.zone) {
      const bridge = current ? current.pts[current.pts.length - 1] : null;
      if (current) segments.push(current);
      current = { zone: p.zone, pts: bridge ? [bridge, p] : [p] };
    } else {
      current.pts.push(p);
    }
  }
  if (current) segments.push(current);
  lineGroup.innerHTML = segments.map((seg) => {
    const cls = seg.zone === "hot" ? " summary-pulse-trace-hot" : seg.zone === "cold" ? " summary-pulse-trace-cold" : "";
    const d = pulseSmoothPathD(seg.pts.map((p) => [p.x, p.y]));
    return `<path class="summary-pulse-trace-line${cls}" d="${d}"></path>`;
  }).join("");

  const last = points[points.length - 1];
  dot.classList.remove("hidden");
  dot.setAttribute("cx", last.x);
  dot.setAttribute("cy", last.y);
  dot.classList.toggle("summary-pulse-trace-dot-hot", last.zone === "hot");
  dot.classList.toggle("summary-pulse-trace-dot-cold", last.zone === "cold");
  $("summary-pulse-trace-end").textContent = formatDuration(r.secondsHeld * 1000);
}

function renderPulseSummary() {
  const r = state.pulseResult;
  if (!r) return;
  const breakRpm = r.endedAtRpm != null ? Math.round(r.endedAtRpm) : null;
  const causeText = r.endReason === "banked" ? "Run banked"
    : r.endReason === "ceiling" ? `Broke the ceiling at ${breakRpm} rpm`
    : `Dropped below the floor at ${breakRpm} rpm`;
  $("summary-pulse-cause").textContent = causeText;
  $("summary-pulse-cause").className = "summary-pulse-cause"
    + (r.endReason === "ceiling" ? " summary-pulse-cause-hot" : r.endReason === "floor" ? " summary-pulse-cause-cold" : "");
  $("summary-pulse-time").textContent = formatDuration(r.secondsHeld * 1000);
  $("summary-pulse-sub").textContent = `held in band · ${r.reps} rep${r.reps === 1 ? "" : "s"}`;
  if (r.isNewBest) {
    const delta = Math.max(0, r.secondsHeld - r.previousBest);
    $("summary-pulse-pb").textContent = `New personal best${r.previousBest ? ` · +${formatDuration(delta * 1000)}` : ""}`;
    $("summary-pulse-pb").classList.remove("hidden");
  } else {
    $("summary-pulse-pb").classList.add("hidden");
  }
  renderPulseSummaryTrace();
  $("summary-count").classList.add("hidden");
  $("summary-pulse-result").classList.remove("hidden");
}

async function completePulseRun() {
  pulseStopLiveTimers();
  const result = state.pulseRunState;
  const secondsHeld = Math.max(0, Math.round((result.endedAtElapsedMs ?? 0) / 1000));
  const reps = state.pulseRepTimestamps.length;
  stopCameraAndDetection();
  await releaseWakeLock();
  state.workoutActive = false;
  $("pulse-elapsed").classList.remove("pulse-elapsed-hot", "pulse-elapsed-cold");
  $("workout-active").classList.add("hidden");
  $("workout-idle").classList.remove("hidden");
  setChromeMinimized(false);

  const previousBest = getPulseBest(state.currentUser);
  const isNewBest = secondsHeld > previousBest;

  const session = {
    id: uuid(),
    user: state.currentUser,
    timestamp: new Date().toISOString(),
    count: secondsHeld,
    avatar: state.currentAvatar,
    startedAt: state.sessionStartedAt ? state.sessionStartedAt.toISOString() : undefined,
    mode: "pulse",
    pulseBandWidth: state.pulseBandWidth,
    pulseBandLow: state.pulseBandLow,
    pulseBandHigh: state.pulseBandHigh,
    pulseEndReason: result.endReason,
    pulseReps: reps,
    sessionProgression: buildPulseProgression(state.pulseRepTimestamps, result.runStartMs, secondsHeld),
    ...(result.endedAtRpm != null ? { pulseBreakRpm: Math.round(result.endedAtRpm) } : {}),
    ...(state.sessionLocation ? { location: state.sessionLocation } : {}),
  };

  // Optimistically reflect it locally right away so it shows up immediately.
  const cached = getCachedData();
  cached.sessions.push(session);
  cacheData(cached);

  state.lastSessionType = "pulse";
  state.pulseResult = { ...result, secondsHeld, reps, isNewBest, previousBest };
  state.summarySessionId = session.id;
  state.summaryPrAchieved = null;
  state.summaryChaseResult = null;
  state.summaryRoadtripConquests = [];

  renderPulseSummary();
  $("missed-reps-wrap").classList.add("hidden");
  $("summary-weighted-note").classList.add("hidden");
  $("summary-sync-status").textContent = "";
  preloadWorkoutShareMessages();
  showScreen("screen-summary");
  if (isNewBest) launchConfetti("confetti", CONFETTI_EMOJI, 24);
  speak(isNewBest ? PULSE_RECORD_LINE : "Session complete.");

  try {
    await commitSession(session);
  } catch (e) {
    enqueueSession(session);
    $("summary-sync-status").textContent = "Saved on this device — will sync automatically when back online.";
  }
}

async function completeWorkout() {
  const rawCount = repState.count;
  if (state.pushupMode === "horse") {
    await completeHorseTurn(rawCount);
    return;
  }
  if (state.pushupMode === "tow") {
    await completeTowBurst(rawCount);
    return;
  }
  // Pulse reuses the shared checkmark FAB as its "Bank run" action — see
  // completePulseRun. Its score is time held in band, not reps, so it needs
  // its own save path rather than falling through to the generic one below.
  if (state.pushupMode === "pulse") {
    if (!state.pulseRunState || state.pulseRunState.ended) return;
    state.pulseRunState = pulseBankRun(state.pulseRunState, performance.now());
    await completePulseRun();
    return;
  }
  // Cock Mode reuses the shared checkmark FAB too — it resolves the CURRENT
  // position (ahead -> win, behind -> loss; no-op during the grace period),
  // rather than banking a score, so it needs its own save path.
  if (state.pushupMode === "cock") {
    if (!state.cockRunState || state.cockRunState.ended) return;
    const nowMs = performance.now();
    const ended = cockEndViaFab(state.cockRunState, { nowMs, medianRpm: state.cockMedianRpm });
    state.cockRunState = ended;
    if (ended.result == null) {
      // Grace-period tap: no result to record, just stop the run cleanly.
      cockStopLiveTimers();
      stopCameraAndDetection();
      await releaseWakeLock();
      state.workoutActive = false;
      $("workout-active").classList.add("hidden");
      $("workout-idle").classList.remove("hidden");
      showScreen("screen-workout");
      return;
    }
    await completeCockRun();
    return;
  }
  const isZen = state.pushupMode === "zen";
  clearTimeout(state.sharpshooterAnimationTimer);
  state.sharpshooterAnimationTimer = null;
  stopCameraAndDetection();
  await releaseWakeLock();
  state.workoutActive = false;
  $("workout-active").classList.add("hidden");
  $("workout-idle").classList.remove("hidden");

  const profile = getWeightedProfile(state.currentUser);
  const weighted = profile.enabled && profile.bodyweightLbs > 0;
  const multiplier = weighted ? weightedMultiplier(profile) : 1;
  const count = weighted ? Math.round(rawCount * multiplier) : rawCount;
  const chaseSessionProgress = state.pushupMode === "chase" && state.chasePlan
    ? chaseProgress(state.chasePlan, count)
    : null;
  const chaseTarget = chaseSessionProgress?.target || null;

  const completedAt = new Date();
  const session = {
    id: uuid(),
    user: state.currentUser,
    timestamp: completedAt.toISOString(),
    count,
    avatar: state.currentAvatar,
    startedAt: state.sessionStartedAt ? state.sessionStartedAt.toISOString() : undefined,
    sessionProgression: finalizeRepProgression(
      state.sessionProgression,
      state.sessionStartedAt ? completedAt.getTime() - state.sessionStartedAt.getTime() : 0,
      rawCount,
    ),
    ...(weighted ? { rawCount, weightLbs: profile.addedWeightLbs || 0 } : {}),
    ...(state.pushupMode !== "classic" ? { mode: state.pushupMode } : {}),
    ...(state.pushupMode === "ladder" ? { ladderMaxRung: state.ladderMaxRungCleared } : {}),
    ...(state.pushupMode === "pyramid" ? {
      pyramidSize: state.pyramidSize,
      pyramidDirection: state.pyramidDirection,
      pyramidPeakReached: state.pyramidPeakReached,
      pyramidCompleted: state.pyramidCompleted,
    } : {}),
    ...(state.pushupMode === "sharpshooter" ? {
      sharpshooterTargetsDestroyed: state.sharpshooterTargetsDestroyed,
      sharpshooterLongestShot: state.sharpshooterLongestShot,
      sharpshooterCurrentTarget: state.sharpshooterTarget,
      sharpshooterCurrentProgress: state.sharpshooterRepsDone,
    } : {}),
    ...(state.pushupMode === "countdown" ? {
      countdownTarget: state.countdownTarget,
      countdownBeat: count >= state.countdownTarget,
    } : {}),
    ...(state.pushupMode === "cards" ? {
      cardsCleared: state.cardsCleared.length,
      cardsClearedValue: state.cardsCleared.reduce((total, card) => total + (Number(card.value) || 0), 0),
    } : {}),
    ...(state.pushupMode === "poker" ? {
      pokerHandsCompleted: state.pokerHandsCompleted.length,
      ...(state.pokerHandsCompleted.length ? { pokerBestRank: bestPokerRank(state.pokerHandsCompleted) } : {}),
      pokerPremiumHands: state.pokerHandsCompleted.filter((hand) => hand.premium).length,
      pokerHandRanks: state.pokerHandsCompleted.map((hand) => hand.rank),
      pokerAchievementsUnlocked: [...new Set(state.pokerAchievementsUnlocked)],
    } : {}),
    ...(state.pushupMode === "dice" ? {
      diceRollsCleared: state.diceRollsCleared.length,
      diceRollsClearedValue: state.diceRollsCleared.reduce((total, roll) => total + (Number(roll.sum) || 0), 0),
    } : {}),
    ...(chaseSessionProgress && chaseTarget ? {
      chasePeriod: chaseTarget.id,
      chaseRival: chaseTarget.leaderNames?.[0] || "",
      chasePointsNeeded: chaseTarget.pointsNeeded,
      chaseOvertaken: chaseSessionProgress.complete,
      chaseRemaining: chaseSessionProgress.current?.remaining || 0,
      chaseFinalLead: chaseSessionProgress.complete ? Math.max(1, chaseTarget.lead) : 0,
    } : {}),
    ...(state.sessionLocation ? { location: state.sessionLocation } : {}),
    ...(state.resolvedModifier ? { modifier: state.resolvedModifier } : {}),
  };

  // Optimistically reflect it locally right away so it shows up immediately.
  const cached = getCachedData();
  cached.sessions.push(session);
  cacheData(cached);
  state.summaryPrAchieved = detectPrAchievement(session);
  state.summaryRoadtripConquests = detectRoadtripConquests(getAllSessionsForDisplay(), session.id);

  const message = pickFunMessage(count);
  state.lastSessionType = "pushup";
  state.summarySessionId = session.id;
  state.summaryBaseCount = rawCount;
  state.summaryExtra = 0;
  state.summaryMultiplier = multiplier;
  state.summaryWeightLbs = weighted ? (profile.addedWeightLbs || 0) : 0;
  state.summaryChaseResult = null;
  if (state.pushupMode === "chase" && state.chasePlan) {
    state.summaryChaseResult = chaseSummaryResult(chaseSessionProgress);
  }
  $("summary-count").textContent = formatNumber(count);
  $("missed-reps-count").textContent = "0";
  $("missed-reps-wrap").classList.remove("hidden");
  state.summaryDurationMs = state.sessionStartedAt ? completedAt.getTime() - state.sessionStartedAt.getTime() : null;
  renderSummaryWeightedNote(rawCount, count);
  renderSummaryPaceNote(rawCount, state.summaryDurationMs);
  renderSummaryChaseResult();
  renderSummaryRoadtripResult();
  $("summary-sync-status").textContent = "";
  preloadWorkoutShareMessages();
  showScreen("screen-summary");
  launchConfetti("confetti", isZen ? ["🪷", "🍃", "·"] : CONFETTI_EMOJI, isZen ? 12 : 24);
  const chaseFinish = state.summaryChaseResult;
  if (isZen) {
    const voiceDelay = soundIsEnabled() ? playZenGong() : 0;
    // speakZen(), not speakCalm directly — the "zen" tone clip (see
    // voice-lines.js) now carries the quieter character this line always
    // wanted; speakCalm is only the last-resort net if that clip somehow
    // isn't available yet.
    setTimeout(() => speakZen(zenCompletionLine(count)), voiceDelay);
  } else speak(chaseFinish
    ? chaseFinish.finalLead > 0
      ? CHASE_FINISH_AHEAD_LINE(chaseFinish.finalLead, chaseFinish.rival, chaseFinish.finalStage)
      : CHASE_FINISH_BEHIND_LINE(chaseFinish.remaining, chaseFinish.rival, chaseFinish.currentStage)
    : `Session complete. ${message}`);

  try {
    await commitSession(session);
  } catch (e) {
    enqueueSession(session);
    $("summary-sync-status").textContent = "Saved on this device — will sync automatically when back online.";
  }
}

function renderSummaryChaseResult() {
  const el = $("summary-chase-result");
  const result = state.summaryChaseResult;
  if (!result) {
    el.classList.add("hidden");
    el.textContent = "";
    return;
  }
  el.classList.remove("hidden");
  el.textContent = chaseSummaryText(result);
}

function renderSummaryWeightedNote(rawTotal, adjustedTotal) {
  const el = $("summary-weighted-note");
  if (state.summaryMultiplier === 1) {
    el.classList.add("hidden");
    el.textContent = "";
    return;
  }
  el.classList.remove("hidden");
  el.textContent = weightedSummaryText({ weightLbs: state.summaryWeightLbs, rawTotal, multiplier: state.summaryMultiplier, adjustedTotal, formatNumber });
}

function renderSummaryPaceNote(rawCount, durationMs) {
  const el = $("summary-pace-note");
  const note = localStorage.getItem(LS.showPaceNote) === "1" ? pushupPaceNote({ rawCount, durationMs }) : null;
  if (!note) {
    el.classList.add("hidden");
    el.textContent = "";
    return;
  }
  el.classList.remove("hidden");
  el.textContent = note.text;
}

function adjustMissedReps(delta) {
  if (!state.summarySessionId) return;
  // −5 near zero clamps to a total of 0 rather than doing nothing.
  const nextExtra = Math.max(state.summaryExtra + delta, -state.summaryBaseCount);
  if (nextExtra === state.summaryExtra) return;
  state.summaryExtra = nextExtra;
  $("missed-reps-count").textContent = String(state.summaryExtra);
  const { rawTotal, adjustedTotal: newTotal } = correctedSummaryTotals(state.summaryBaseCount, state.summaryExtra, state.summaryMultiplier);
  $("summary-count").textContent = formatNumber(newTotal);
  renderSummaryWeightedNote(rawTotal, newTotal);
  renderSummaryPaceNote(rawTotal, state.summaryDurationMs);
  if (state.summaryChaseResult && state.chasePlan) {
    const result = chaseProgress(state.chasePlan, newTotal);
    state.summaryChaseResult = chaseSummaryResult(result);
    renderSummaryChaseResult();
  }

  const cached = getCachedData();
  const cachedSession = cached.sessions.find((s) => s.id === state.summarySessionId);
  if (cachedSession) {
    cachedSession.count = newTotal;
    cachedSession.sessionProgression = reconcileSavedRepProgression(cachedSession.sessionProgression, rawTotal);
    if (state.summaryMultiplier !== 1) {
      cachedSession.rawCount = rawTotal;
      cachedSession.weightLbs = state.summaryWeightLbs;
    }
    cacheData(cached);
  }
  refreshSummaryRoadtripConquests();
  scheduleSummaryReconcile();
}

function scheduleSummaryReconcile() {
  clearTimeout(summaryReconcileTimer);
  summaryReconcileTimer = setTimeout(reconcileSummaryCount, 900);
}

// The Worker's /session endpoint only inserts (no update), so a corrected
// count is synced by deleting the old session id and creating a fresh one.
// If the original never made it past the local queue yet, just patch it
// in place instead — no remote write to undo.
async function reconcileSummaryCount() {
  const id = state.summarySessionId;
  if (!id) return;
  const rawTotal = state.summaryBaseCount + state.summaryExtra;
  const newTotal = Math.round(rawTotal * state.summaryMultiplier);
  const weighted = state.summaryMultiplier !== 1;
  const correctedChase = state.chasePlan ? chaseProgress(state.chasePlan, newTotal) : null;
  const correctedChaseFields = correctedChase?.target ? {
    chaseOvertaken: correctedChase.complete,
    chaseRemaining: correctedChase.current?.remaining || 0,
    chaseFinalLead: correctedChase.complete ? Math.max(1, correctedChase.target.lead) : 0,
  } : {};

  const queue = getQueue();
  const queuedIdx = queue.findIndex((operation) => operation.type === "session" && operation.payload?.id === id);
  if (queuedIdx !== -1) {
    queue[queuedIdx] = {
      ...queue[queuedIdx],
      payload: {
        ...queue[queuedIdx].payload,
        count: newTotal,
        sessionProgression: reconcileSavedRepProgression(queue[queuedIdx].payload?.sessionProgression, rawTotal),
        ...(weighted ? { rawCount: rawTotal, weightLbs: state.summaryWeightLbs } : {}),
        ...(queue[queuedIdx].payload?.countdownTarget ? { countdownBeat: newTotal >= queue[queuedIdx].payload.countdownTarget } : {}),
        ...correctedChaseFields,
      },
    };
    setQueue(queue);
    refreshSummaryRoadtripConquests();
    return;
  }

  const cached = getCachedData();
  const idx = cached.sessions.findIndex((s) => s.id === id);
  const existing = idx !== -1 ? cached.sessions[idx] : null;
  const newSession = {
    ...(existing || {}),
    id: uuid(),
    user: existing?.user || state.currentUser,
    timestamp: existing?.timestamp || new Date().toISOString(),
    count: newTotal,
    avatar: existing?.avatar || state.currentAvatar,
    startedAt: existing?.startedAt,
    ...(weighted ? { rawCount: rawTotal, weightLbs: state.summaryWeightLbs } : {}),
    ...(existing?.countdownTarget ? { countdownBeat: newTotal >= existing.countdownTarget } : {}),
    ...correctedChaseFields,
  };
  if (idx !== -1) cached.sessions[idx] = newSession;
  else cached.sessions.push(newSession);
  cacheData(cached);
  state.summarySessionId = newSession.id;
  refreshSummaryRoadtripConquests();

  try {
    await deleteSessionRemote(id);
  } catch (e) {
    // best effort — worst case a stale duplicate lingers until the next reconcile
  }
  try {
    await commitSession(newSession);
  } catch (e) {
    enqueueSession(newSession);
  }
}

$("btn-missed-plus").addEventListener("click", () => adjustMissedReps(1));
$("btn-missed-minus").addEventListener("click", () => adjustMissedReps(-1));
$("btn-missed-plus5").addEventListener("click", () => adjustMissedReps(5));
$("btn-missed-minus5").addEventListener("click", () => adjustMissedReps(-5));

// Let's go: Home-run pushup modes start the camera here; everything else
// opens that mode's own screen (setup or its own START), as Explore did.
$("btn-start").addEventListener("click", () => {
  if (state.homeType === "pushups" && HOME_START_MODES.has(state.homeMode)) startWorkout();
  else openExploreMode(state.homeMode);
});
$("btn-complete").addEventListener("click", completeWorkout);


// ---- Cards mode share ----

const SUIT_EMOJI = { spades: "♠️", hearts: "♥️", diamonds: "♦️", clubs: "♣️" };

// Summarises which cards were actually cleared this session so the share
// message can brag about the specific ones (kings, aces, face cards) rather
// than just a rep total.
function buildCardsShareContext() {
  const cleared = state.cardsCleared || [];
  const by = (fn) => cleared.filter(fn).length;
  const suits = {};
  for (const c of cleared) suits[c.suit] = (suits[c.suit] || 0) + 1;
  const topSuit = Object.keys(suits).sort((a, b) => suits[b] - suits[a])[0] || null;
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  return {
    cards: cleared.length,
    cardsText: plural(cleared.length, "card"),
    kings: by((c) => c.label === "K"),
    queens: by((c) => c.label === "Q"),
    jacks: by((c) => c.label === "J"),
    aces: by((c) => c.label === "A"),
    faces: by((c) => ["J", "Q", "K"].includes(c.label)),
    topSuit,
    topSuitEmoji: topSuit ? SUIT_EMOJI[topSuit] : "",
    topSuitCount: topSuit ? suits[topSuit] : 0,
    plural,
  };
}

function buildPokerShareContext() {
  const hands = state.pokerHandsCompleted || [];
  const bestRank = bestPokerRank(hands);
  return {
    hands: hands.length,
    handsText: `${hands.length} hand${hands.length === 1 ? "" : "s"}`,
    bestRank,
    bestHand: POKER_HANDS[bestRank] || "High Card",
  };
}

// ---- Dice mode share ----

// Summarises the rolls actually cleared this session — craps-table trivia
// (doubles, snake eyes, boxcars, sevens) so the share message can brag about
// specifics instead of just a rep total. Mirrors buildCardsShareContext.
function buildDiceShareContext() {
  const cleared = state.diceRollsCleared || [];
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  return {
    rolls: cleared.length,
    rollsText: plural(cleared.length, "roll"),
    doubles: cleared.filter((d) => d.a === d.b).length,
    snakeEyes: cleared.filter((d) => d.sum === 2).length,
    boxcars: cleared.filter((d) => d.sum === 12).length,
    sevens: cleared.filter((d) => d.sum === 7).length,
    plural,
  };
}

// ---- Ladder mode share ----

// isNewBest compares against every other Ladder session (excluding the one
// that was just saved) so it doesn't trivially "beat" itself.
function buildLadderShareContext() {
  const maxRung = state.ladderMaxRungCleared || 0;
  const priorSessions = getAllSessionsForDisplay()
    .filter((s) => s.id !== state.summarySessionId);
  const priorBest = priorSessions
    .filter((s) => s.user === state.currentUser && s.mode === "ladder" && s.id !== state.summarySessionId)
    .reduce((max, s) => Math.max(max, s.ladderMaxRung || 0), 0);
  const passedRivals = buildLadderRivals(priorSessions, state.currentUser)
    .filter((rival) => rival.rung < maxRung)
    .sort((a, b) => b.rung - a.rung)
    .flatMap((rival) => rival.names);
  return { maxRung, isNewBest: maxRung > 0 && maxRung > priorBest, passedRivals };
}

function buildSharpshooterShareContext() {
  const targets = state.sharpshooterTargetsDestroyed || 0;
  return {
    targets,
    targetsText: `${targets} target${targets === 1 ? "" : "s"}`,
    longestShot: state.sharpshooterLongestShot || 0,
    currentTarget: state.sharpshooterTarget || 0,
    currentProgress: state.sharpshooterRepsDone || 0,
    remaining: Math.max(0, (state.sharpshooterTarget || 0) - (state.sharpshooterRepsDone || 0)),
  };
}

function buildPyramidShareContext() {
  const sizeLabel = (pyramidMode.PYRAMID_SIZES.find((tier) => tier.base === state.pyramidSize) || {}).label || "";
  const totalRows = state.pyramidSize;
  const currentRow = state.pyramidRow || totalRows;
  const depth = Math.min(totalRows, Math.max(1, totalRows - currentRow + 1));
  return {
    pyramidSize: state.pyramidSize,
    pyramidSizeLabel: sizeLabel,
    pyramidDirectionLabel: state.pyramidDirection === "updown" ? "Up & down" : "Up only",
    completed: state.pyramidCompleted,
    peakReached: state.pyramidPeakReached,
    totalRows,
    currentRow,
    depth,
    rowsCleared: depth - 1,
    rowsRemaining: Math.max(0, currentRow - 1),
  };
}

function buildChainOfPainShareContext() {
  const cached = getCachedData();
  const session = cached.sessions.find((s) => s.id === state.summarySessionId);
  return {
    squats: session?.chainOfPainSquats || 0,
    pushups: session?.chainOfPainPushups || 0,
    plankSeconds: session?.chainOfPainPlankSeconds || 0,
    segments: session?.chainOfPainSegments || 0,
    durationSeconds: session?.chainOfPainDurationSeconds,
  };
}

function renderSummaryRoadtripResult() {
  const cue = $("summary-roadtrip-cue");
  const wins = state.summaryRoadtripConquests || [];
  if (!wins.length) {
    cue.classList.add("hidden");
    cue.textContent = "";
    return;
  }
  cue.classList.remove("hidden");
  // Group by rival + period so "from X (this month)" is said once, with the
  // places (already ordered neighborhood → city → country) on one line.
  const groups = new Map();
  for (const win of wins) {
    const key = `${win.overtaken}|${win.periods.join(",")}`;
    if (!groups.has(key)) groups.set(key, { overtaken: win.overtaken, periods: win.periods, wins: [] });
    groups.get(key).wins.push(win);
  }
  const placesLine = (list) => {
    const flags = [...new Set(list.map((win) => win.flag).filter(Boolean))];
    const prefix = flags.length === 1 ? `${flags[0]} ` : "";
    return prefix + list.map((win) =>
      `<span class="nowrap">${flags.length > 1 && win.flag ? `${win.flag} ` : ""}${escapeHtml(win.name)}</span>`
    ).join(" · ");
  };
  const fromPhrase = (group) =>
    `from <span class="nowrap">${escapeHtml(group.overtaken)}</span> · <span class="nowrap">${roadtripPeriodPhrase(group.periods)}</span>`;
  const crowns = `${wins.length} crown${wins.length === 1 ? "" : "s"}`;
  const list = [...groups.values()];
  const lines = [];
  if (list.length === 1) {
    lines.push(`<span class="cue-icon" aria-hidden="true">🏆</span>Stole ${crowns} ${fromPhrase(list[0])}`);
    lines.push(placesLine(list[0].wins));
  } else {
    lines.push(`<span class="cue-icon" aria-hidden="true">🏆</span>Stole ${crowns}`);
    list.slice(0, 3).forEach((group) => lines.push(`${placesLine(group.wins)} <span class="summary-roadtrip-cue-from">${fromPhrase(group)}</span>`));
    if (list.length > 3) lines.push(`+${list.length - 3} more`);
  }
  lines.push(`<span class="summary-roadtrip-cue-share">tap to share</span>`);
  cue.innerHTML = lines.map((line) => `<span class="summary-roadtrip-cue-line">${line}</span>`).join("");
}

function refreshSummaryRoadtripConquests() {
  state.summaryRoadtripConquests = state.summarySessionId
    ? detectRoadtripConquests(getAllSessionsForDisplay(), state.summarySessionId)
    : [];
  renderSummaryRoadtripResult();
}

// Builds a share link that deep-links straight into a mode via the #mode=
// hash init() reads on load (see openExploreMode), instead of the bare app
// URL a recipient would otherwise land on with no idea what to play.
// Some share targets (iOS Messages, WhatsApp) drop `text` when a separate
// `url` is passed and share only the link, so the link rides inside the text.
function sharePayload(title, text, url) {
  return { title, text: `${text} ${url}` };
}

function modeShareUrl(modeId) {
  const base = `${location.origin}${location.pathname}`;
  return modeId ? `${base}#mode=${encodeURIComponent(modeId)}` : base;
}

function buildShareContext(adjustedCount) {
  const isPlank = state.lastSessionType === "plank";
  const isDeadhang = state.lastSessionType === "deadhang";
  const isGrip = state.lastSessionType === "grip";
  const isPullup = state.lastSessionType === "pullup";
  const isDip = state.lastSessionType === "dip";
  const isSquat = state.lastSessionType === "squat";
  const isSitup = state.lastSessionType === "situp";
  const isHolland = state.lastSessionType === "holland";
  const isChainOfPain = state.lastSessionType === "chainofpain";
  const isPulse = state.lastSessionType === "pulse";
  const isPushup = !isPlank && !isDeadhang && !isGrip && !isPullup && !isDip && !isSquat && !isSitup && !isHolland && !isChainOfPain;
  // Pulse's `count` is seconds, not reps — filtered out of the generic
  // pushups aggregate the same way plank/pullup/squat/situp already live in
  // their own activity buckets, so a week total never mixes units.
  const mine = indexedSessionsForUser(state.currentUser, isPlank ? "planks" : isDeadhang ? "deadhang" : isGrip ? "grip" : isPullup ? "pullups" : isDip ? "dips" : isSquat ? "squats" : isSitup ? "situps" : "pushups")
    .filter((s) => isPushup ? s.mode !== "pulse" || isPulse : true);
  const weekStart = periodStart("week");
  const weekStartTime = weekStart.getTime();
  const weekTotalRaw = mine
    .filter((s) => sessionTimestamp(s) >= weekStartTime)
    .reduce((sum, s) => sum + s.count, 0);
  return {
    mode: isPlank ? "plank" : isDeadhang ? "deadhang" : isGrip ? gripModeId() : isPullup ? "pullup" : isDip ? "dip" : isSquat ? "squat" : isSitup ? "situp" : isHolland ? "holland" : isChainOfPain ? "chainofpain" : state.pushupMode,
    isPlank,
    isDeadhang,
    isGrip,
    isPullup,
    isDip,
    isSquat,
    isSitup,
    isChainOfPain,
    isZen: isPushup && state.pushupMode === "zen",
    chainOfPainCtx: isChainOfPain ? buildChainOfPainShareContext() : null,
    streak: computeStreak(mine),
    todayRaw: adjustedCount,
    weekTotalRaw,
    weekTotalDisplay: (isPlank || isDeadhang || isPulse) ? formatDuration(weekTotalRaw * 1000) : formatNumber(weekTotalRaw),
    cardsCtx: (isPushup && state.pushupMode === "cards") ? buildCardsShareContext() : null,
    pokerCtx: (isPushup && state.pushupMode === "poker") ? buildPokerShareContext() : null,
    diceCtx: (isPushup && state.pushupMode === "dice") ? buildDiceShareContext() : null,
    sharpshooterCtx: (isPushup && state.pushupMode === "sharpshooter") ? buildSharpshooterShareContext() : null,
    ladderCtx: (isPushup && state.pushupMode === "ladder") ? buildLadderShareContext() : null,
    pyramidCtx: (isPushup && state.pushupMode === "pyramid") ? buildPyramidShareContext() : null,
    countdownCtx: (isPushup && state.pushupMode === "countdown") ? {
      target: state.countdownTarget,
      beat: adjustedCount >= state.countdownTarget,
      margin: Math.max(0, adjustedCount - state.countdownTarget),
      remaining: Math.max(0, state.countdownTarget - adjustedCount),
    } : null,
    weightedCtx: state.summaryMultiplier !== 1 ? {
      weightLbs: state.summaryWeightLbs,
      rawCount: state.summaryBaseCount + state.summaryExtra,
    } : null,
    prCtx: isPushup ? state.summaryPrAchieved : null,
    modifierCtx: (isPushup && state.resolvedModifier && state.resolvedModifier !== "standard")
      ? { id: state.resolvedModifier }
      : null,
  };
}

let workoutShareMessages = null;
let workoutShareMessagesPromise = null;
function preloadWorkoutShareMessages() {
  if (!workoutShareMessagesPromise) {
    workoutShareMessagesPromise = import("./share-messages.js?v=154").then((module) => {
      workoutShareMessages = module;
      return module;
    });
  }
  return workoutShareMessagesPromise;
}

async function shareFlex() {
  const { pickChaseShareMessage, pickShareMessage } = workoutShareMessages || await preloadWorkoutShareMessages();
  const count = $("summary-count").textContent;
  const adjustedCount = Number(count.replace(/,/g, ""));
  const ctx = buildShareContext(adjustedCount);
  const chase = state.summaryChaseResult;
  const message = chase ? pickChaseShareMessage(count, chase, ctx) : pickShareMessage(count, ctx);
  const url = modeShareUrl(ctx.mode);
  if (navigator.share) {
    try {
      await navigator.share(sharePayload("Boys Pushup Bonanza", message, url));
    } catch (e) {
      // user cancelled the share sheet — not an error
    }
    return;
  }
  try {
    await navigator.clipboard.writeText(`${message} ${url}`);
    toast("Copied to clipboard — paste it in the group chat!");
  } catch (e) {
    toast("Couldn't share automatically — copy your result manually.", 4000);
  }
}

async function shareRoadtripConquest() {
  const wins = state.summaryRoadtripConquests || [];
  if (!wins.length) return;
  const message = roadtripConquestShareMessage(state.currentUser, wins);
  const url = `${location.origin}${location.pathname}#roadtrip=${encodeURIComponent(wins[0].id)}`;
  if (navigator.share) {
    try { await navigator.share({ title: "Roadtrip conquered", text: `${message}\n\n${url}` }); } catch (e) { /* cancelled */ }
    return;
  }
  try {
    await navigator.clipboard.writeText(`${message}\n\n${url}`);
    toast("Conquest copied — go ruin someone's day.");
  } catch (e) {
    toast("Couldn't share automatically.", 4000);
  }
}

$("btn-summary-again").addEventListener("click", () => {
  // Pulse doesn't live on the plain screen-workout mode picker — it needs
  // its own setup screen re-rendered (fresh band, band-width/metronome
  // choices carried over) so "Run again" actually loops back into Pulse
  // instead of dumping back to Classic.
  if (state.lastSessionType === "pulse") {
    renderPulseSetup();
    showScreen("screen-pulse-setup");
    return;
  }
  if (state.lastSessionType === "cock") {
    renderCockSetup();
    showScreen("screen-cock-setup");
    return;
  }
  const screenByType = { plank: "screen-plank-workout", deadhang: "screen-deadhang-workout", grip: "screen-grip-workout", pullup: "screen-pullup-workout", dip: "screen-dip-workout", squat: "screen-squat-workout", situp: "screen-situp-workout", holland: "screen-holland-workout", chainofpain: "screen-chainofpain-workout" };
  const screen = screenByType[state.lastSessionType];
  if (!screen) preserveNextModeSelection = true;
  showScreen(screen || "screen-workout");
});
// Split button chevron: pops the Review/Type/Mode/Share row up above the pill.
function setSummaryMoreOpen(open) {
  $("summary-more-drawer").classList.toggle("open", open);
  $("summary-more-drawer").inert = !open;
  $("btn-summary-more").setAttribute("aria-expanded", String(open));
}
$("btn-summary-more").addEventListener("click", () => {
  setSummaryMoreOpen($("btn-summary-more").getAttribute("aria-expanded") !== "true");
});
setSummaryMoreOpen(false);
$("btn-summary-different-mode").addEventListener("click", () => {
  modePickerOrigin = "home";
  showScreen("screen-explore-modes");
});
$("btn-summary-different-type").addEventListener("click", () => {
  renderTypePicker();
  showScreen("screen-type-picker");
});
// Opens the just-finished session's detail view; falls back to this user's
// newest session when the summary didn't record an id (non-pushup types).
$("btn-summary-review").addEventListener("click", () => {
  const sessions = getAllSessionsForDisplay();
  const session = sessions.find((s) => s.id === state.summarySessionId)
    || sessions.filter((s) => s.user === state.currentUser).sort((a, b) => sessionTimestamp(b) - sessionTimestamp(a))[0];
  if (!session) {
    toast("Session not saved yet.", 2500);
    return;
  }
  openSessionDetail(session, "screen-summary");
});
$("btn-summary-share").addEventListener("click", shareFlex);
$("summary-roadtrip-cue").addEventListener("click", shareRoadtripConquest);

// ------------------- plank mode (hidden easter egg) -------------------

$("mascot-badge").addEventListener("click", () => {
  if (localStorage.getItem(LS.plankUnlocked) === "1") {
    showScreen("screen-plank-workout");
    return;
  }
  localStorage.setItem(LS.plankUnlocked, "1");
  showScreen("screen-plank-unlock");
  launchConfetti("plank-unlock-confetti", PLANK_EMOJI);
  if (soundIsEnabled()) unlockVoice();
  speak("Hidden plank mode unlocked!");
  setTimeout(() => showScreen("screen-plank-workout"), 2800);
});

function plankInGhostPhase() {
  return plankState.ghostActive && !plankState.ghostPassed;
}

function updatePlankThermometer(seconds) {
  const wrap = $("plank-thermometer-wrap");
  const inGhostPhase = plankInGhostPhase();
  const target = inGhostPhase ? state.plankLast : state.plankBest;
  if (!target) {
    wrap.classList.add("hidden");
    return;
  }
  wrap.classList.remove("hidden");
  const fill = $("plank-thermometer-fill");
  const pct = Math.min(100, Math.round((seconds / target) * 100));
  fill.style.width = `${pct}%`;
  fill.classList.toggle("thermometer-ghost", inGhostPhase);
  fill.classList.toggle("thermometer-win", !inGhostPhase && seconds > target);
  setThermometerSegments(fill, target);
}

function updatePlankHighscoreMessage(seconds) {
  const el = $("plank-highscore-message");
  const inGhostPhase = plankInGhostPhase();
  el.classList.toggle("ghost-message", inGhostPhase);
  const target = inGhostPhase ? state.plankLast : state.plankBest;
  if (!target) {
    el.textContent = "";
    return;
  }
  const remaining = target - seconds;
  if (inGhostPhase) {
    el.textContent = remaining > 0
      ? `${remaining} second${remaining === 1 ? "" : "s"} behind your ghost 👻`
      : "Tied your ghost — don't let it catch up! 👻";
    return;
  }
  if (remaining > 0) {
    el.textContent = `${remaining} second${remaining === 1 ? "" : "s"} away from your best plank!`;
  } else if (remaining === 0) {
    el.textContent = "Tied your best plank — hold on!";
  } else {
    el.textContent = "New plank record! 🔥";
  }
}

function playPlankGhostTransition() {
  playGhostSurpassEffect($("plank-ghost-transition"), { sound: soundIsEnabled(), playSound: playGhostBoo });
}

function maybePlayRecurringGhostCue(modeState, progress, unit, containerId, skipEffect = false) {
  if (!modeState.ghostActive || progress < modeState.nextGhostCueAt) return;
  modeState.nextGhostCueAt = nextGhostCueAt(progress, unit);
  if (!skipEffect) {
    playSingleGhostEffect($(containerId), { sound: soundIsEnabled(), playSound: playGhostBoo });
  }
}

// Shows a Plank / Crunch screen's variation cue (see renderModifierCue in
// the pushup HUD for the floating version).
function renderTypeModifierCue(prefix, modifierId) {
  const picked = modifierId ? findModifier(modifierId) : null;
  $(`${prefix}-modifier-cue`).classList.toggle("hidden", !picked);
  if (!picked) return;
  $(`${prefix}-modifier-cue-icon`).innerHTML = modifierIconHTML(picked.id) || escapeHtml(picked.icon);
  $(`${prefix}-modifier-cue-label`).textContent = picked.cueLabel;
  $(`${prefix}-modifier-cue-sub`).textContent = picked.cueSub;
}

function stopPlankInterval() {
  if (plankState.intervalId) {
    clearInterval(plankState.intervalId);
    plankState.intervalId = null;
  }
}

// Same shape as maybeEncourage, but for plank seconds instead of pushup reps,
// with a longer cooldown since ticks are once per second rather than per rep.
function maybeEncouragePlank(seconds) {
  if (!state.plankBest || state.plankBest <= 1) return null;
  if (seconds - plankState.lastCheerAtSecond < 5) return null;
  if (Math.random() < cheerProbability(seconds / state.plankBest)) {
    plankState.lastCheerAtSecond = seconds;
    return pickFrom(ENCOURAGE_LINES);
  }
  return null;
}

async function startPlank() {
  if (soundIsEnabled()) unlockVoice();
  state.plankSessionLocation = currentSessionLocationSnapshot();
  state.plankResolvedModifier = resolveModifier(state.typeModifiers.planks, Math.random, PLANK_MODIFIERS);
  renderTypeModifierCue("plank", state.plankResolvedModifier);
  state.plankBest = getPlankBest(state.currentUser);
  state.plankLast = getPlankLast(state.currentUser);
  plankState.seconds = 0;
  plankState.lastCheerAtSecond = 0;
  plankState.recordBroken = false;
  plankState.ghostActive = ghostModeEnabled() && !!state.plankLast;
  plankState.ghostPassed = false;
  plankState.nextGhostCueAt = nextGhostCueAt(0, "seconds");
  $("plank-ghost-transition").classList.remove("playing");
  $("plank-timer").textContent = "0:00";
  updatePlankThermometer(0);
  updatePlankHighscoreMessage(0);
  hideStatusBanner();

  await acquireWakeLock();

  state.plankActive = true;
  state.plankStartedAt = new Date();
  $("plank-idle").classList.add("hidden");
  $("plank-active").classList.remove("hidden");
  setChromeMinimized(true);

  stopPlankInterval();
  plankState.intervalId = setInterval(() => {
    plankState.seconds += 1;
    $("plank-timer").textContent = formatDuration(plankState.seconds * 1000);
    let ghostJustPassed = false;
    if (plankState.ghostActive && !plankState.ghostPassed && plankState.seconds > state.plankLast) {
      plankState.ghostPassed = true;
      ghostJustPassed = true;
      playPlankGhostTransition();
    }
    maybePlayRecurringGhostCue(plankState, plankState.seconds, "seconds", "plank-ghost-transition", ghostJustPassed);
    updatePlankThermometer(plankState.seconds);
    updatePlankHighscoreMessage(plankState.seconds);
    if (state.plankBest && plankState.seconds === state.plankBest + 1 && !plankState.recordBroken) {
      plankState.recordBroken = true;
      launchConfetti("plank-confetti", PLANK_EMOJI);
      speak("New plank record! Absolute legend!");
    } else {
      const cheer = maybeEncouragePlank(plankState.seconds);
      if (cheer) speak(cheer);
    }
  }, 1000);
}

function stopPlankHard() {
  stopPlankInterval();
  releaseWakeLock();
  state.plankActive = false;
  $("plank-active").classList.add("hidden");
  $("plank-idle").classList.remove("hidden");
  setChromeMinimized(false);
}

let lastPlankFunMessageIndex = -1;
function pickPlankFunMessage(s) {
  let idx;
  do {
    idx = Math.floor(Math.random() * FUN_MESSAGES_PLANK.length);
  } while (idx === lastPlankFunMessageIndex && FUN_MESSAGES_PLANK.length > 1);
  lastPlankFunMessageIndex = idx;
  return FUN_MESSAGES_PLANK[idx](s);
}

async function completePlank() {
  const seconds = plankState.seconds;
  stopPlankInterval();
  await releaseWakeLock();
  state.plankActive = false;
  $("plank-active").classList.add("hidden");
  $("plank-idle").classList.remove("hidden");

  const session = {
    id: uuid(),
    user: state.currentUser,
    timestamp: new Date().toISOString(),
    count: seconds,
    avatar: state.currentAvatar,
    startedAt: state.plankStartedAt ? state.plankStartedAt.toISOString() : undefined,
    type: "plank",
    sessionProgression: buildPlankProgression(seconds),
    ...(state.plankResolvedModifier ? { modifier: state.plankResolvedModifier } : {}),
    ...(state.plankSessionLocation ? { location: state.plankSessionLocation } : {}),
  };

  // Optimistically reflect it locally right away so it shows up immediately.
  const cached = getCachedData();
  cached.sessions.push(session);
  cacheData(cached);

  const message = pickPlankFunMessage(seconds);
  state.lastSessionType = "plank";
  state.summarySessionId = null;
  state.summaryMultiplier = 1;
  state.summaryWeightLbs = 0;
  state.summaryPrAchieved = null;
  state.summaryChaseResult = null;
  state.summaryRoadtripConquests = [];
  $("summary-count").textContent = formatDuration(seconds * 1000);
  $("missed-reps-wrap").classList.add("hidden");
  $("summary-weighted-note").classList.add("hidden");
  renderSummaryChaseResult();
  renderSummaryRoadtripResult();
  $("summary-sync-status").textContent = "";
  preloadWorkoutShareMessages();
  showScreen("screen-summary");
  launchConfetti("confetti", PLANK_EMOJI);
  speak(`Plank complete. ${message}`);

  try {
    await commitSession(session);
  } catch (e) {
    enqueueSession(session);
    $("summary-sync-status").textContent = "Saved on this device — will sync automatically when back online.";
  }
}

$("btn-plank-start").addEventListener("click", startPlank);
$("btn-plank-stop").addEventListener("click", completePlank);

// ------------------- dead hang -------------------
// Timed bar hang, one hang per session (see docs/deadhang-mode-plan.md).
// Two timing sources, chosen on the start screen: Manual (3-second countdown,
// then Stop) or Camera (Pull-ups' pose tracking starts the clock on a hang
// and stops it on a drop, via modes/deadhang.js's createHangTimer). Both
// feed the same per-second tick, which runs Planks' record/ghost/cheer flow.

const DEADHANG_EMOJI = ["🙌", "🐒", "🦍", "🪝", "💪"];
const DEADHANG_COUNTDOWN_SECONDS = 3;

const deadhangState = {
  timing: "manual",
  phase: "idle", // idle | countdown | waiting | hanging
  seconds: 0,
  clockStartedAt: 0,
  intervalId: null,
  countdownId: null,
  timer: null,
  lastCheerAtSecond: 0,
  recordBroken: false,
  ghostActive: false,
  ghostPassed: false,
  nextGhostCueAt: 0,
};

function savedDeadhangTiming() {
  return localStorage.getItem(LS.deadhangTiming) === "camera" ? "camera" : "manual";
}

function renderDeadhangIdle() {
  const timing = savedDeadhangTiming();
  deadhangState.timing = timing;
  document.querySelectorAll("#deadhang-timing-select .segment").forEach((b) => b.classList.toggle("active", b.dataset.timing === timing));
  $("deadhang-instructions").textContent = timing === "camera"
    ? "Prop the phone facing the bar with your hands, head, and shoulders in frame. The clock starts when you hang and stops when you drop."
    : "Tap start, get on the bar during the 3-second countdown, and hang as long as you can.";
  $("deadhang-username").textContent = state.currentUser || "Friend";
  setAvatarEl($("deadhang-avatar"), state.currentAvatar, "2rem");
}

$("deadhang-timing-select").addEventListener("click", (e) => {
  const btn = e.target.closest(".segment");
  if (!btn) return;
  localStorage.setItem(LS.deadhangTiming, btn.dataset.timing);
  renderDeadhangIdle();
});

function deadhangInGhostPhase() {
  return deadhangState.ghostActive && !deadhangState.ghostPassed;
}

function updateDeadhangThermometer(seconds) {
  const wrap = $("deadhang-thermometer-wrap");
  const inGhostPhase = deadhangInGhostPhase();
  const target = inGhostPhase ? state.deadhangLast : state.deadhangBest;
  if (!target) {
    wrap.classList.add("hidden");
    return;
  }
  wrap.classList.remove("hidden");
  const fill = $("deadhang-thermometer-fill");
  fill.style.width = `${Math.min(100, Math.round((seconds / target) * 100))}%`;
  fill.classList.toggle("thermometer-ghost", inGhostPhase);
  fill.classList.toggle("thermometer-win", !inGhostPhase && seconds > target);
  setThermometerSegments(fill, target);
}

function updateDeadhangHighscoreMessage(seconds) {
  const el = $("deadhang-highscore-message");
  const inGhostPhase = deadhangInGhostPhase();
  el.classList.toggle("ghost-message", inGhostPhase);
  const target = inGhostPhase ? state.deadhangLast : state.deadhangBest;
  if (!target) {
    el.textContent = "";
    return;
  }
  const remaining = target - seconds;
  if (inGhostPhase) {
    el.textContent = remaining > 0
      ? `${remaining} second${remaining === 1 ? "" : "s"} behind your ghost 👻`
      : "Tied your ghost — don't let it catch up! 👻";
  } else if (remaining > 0) {
    el.textContent = `${remaining} second${remaining === 1 ? "" : "s"} away from your best hang!`;
  } else if (remaining === 0) {
    el.textContent = "Tied your best hang — hold on!";
  } else {
    el.textContent = "New dead hang record! 🔥";
  }
}

function maybeEncourageDeadhang(seconds) {
  if (!state.deadhangBest || state.deadhangBest <= 1) return null;
  if (seconds - deadhangState.lastCheerAtSecond < 5) return null;
  if (Math.random() < cheerProbability(seconds / state.deadhangBest)) {
    deadhangState.lastCheerAtSecond = seconds;
    return pickFrom(ENCOURAGE_LINES);
  }
  return null;
}

// One whole second of hang — Planks' per-second flow.
function onDeadhangSecond(seconds) {
  deadhangState.seconds = seconds;
  $("deadhang-timer").textContent = formatDuration(seconds * 1000);
  let ghostJustPassed = false;
  if (deadhangState.ghostActive && !deadhangState.ghostPassed && seconds > state.deadhangLast) {
    deadhangState.ghostPassed = true;
    ghostJustPassed = true;
    playGhostSurpassEffect($("deadhang-ghost-transition"), { sound: soundIsEnabled(), playSound: playGhostBoo });
  }
  maybePlayRecurringGhostCue(deadhangState, seconds, "seconds", "deadhang-ghost-transition", ghostJustPassed);
  updateDeadhangThermometer(seconds);
  updateDeadhangHighscoreMessage(seconds);
  if (state.deadhangBest && seconds === state.deadhangBest + 1 && !deadhangState.recordBroken) {
    deadhangState.recordBroken = true;
    launchConfetti("deadhang-confetti", DEADHANG_EMOJI);
    speak(DEADHANG_RECORD_LINE);
  } else {
    const cheer = maybeEncourageDeadhang(seconds);
    if (cheer) speak(cheer);
  }
}

function clearDeadhangTimers() {
  if (deadhangState.intervalId) clearInterval(deadhangState.intervalId);
  if (deadhangState.countdownId) clearInterval(deadhangState.countdownId);
  deadhangState.intervalId = null;
  deadhangState.countdownId = null;
}

function setDeadhangStatus(text) {
  $("deadhang-status").textContent = text;
}

// Clock running: Manual drives seconds off wall time; Camera passes elapsed
// time in from the hang timer on every frame instead.
function beginDeadhangHang() {
  deadhangState.phase = "hanging";
  deadhangState.clockStartedAt = Date.now();
  state.deadhangStartedAt = new Date();
  setDeadhangStatus("HANGING");
  $("btn-deadhang-cancel").classList.add("hidden");
  $("btn-deadhang-stop").classList.remove("hidden");
  if (deadhangState.timing === "manual") {
    deadhangState.intervalId = setInterval(() => {
      const seconds = Math.floor((Date.now() - deadhangState.clockStartedAt) / 1000);
      if (seconds > deadhangState.seconds) onDeadhangSecond(seconds);
    }, 200);
  }
}

function deadhangPoseBox(bbox) {
  const video = $("deadhang-camera-video");
  const container = $("deadhang-camera-wrap");
  const scale = Math.max(container.clientWidth / video.videoWidth, container.clientHeight / video.videoHeight);
  const offsetX = (container.clientWidth - video.videoWidth * scale) / 2;
  const offsetY = (container.clientHeight - video.videoHeight * scale) / 2;
  const box = $("deadhang-pose-box");
  box.style.left = `${bbox.originX * scale + offsetX}px`;
  box.style.top = `${bbox.originY * scale + offsetY}px`;
  box.style.width = `${bbox.width * scale}px`;
  box.style.height = `${bbox.height * scale}px`;
  box.classList.remove("hidden");
}

function advanceDeadhangCamera(hanging) {
  if (!deadhangState.timer || (deadhangState.phase !== "waiting" && deadhangState.phase !== "hanging")) return;
  const { phase, elapsedMs } = deadhangState.timer.advance(hanging, performance.now());
  if (phase === "hanging" && deadhangState.phase === "waiting") beginDeadhangHang();
  if (deadhangState.phase !== "hanging") return;
  const seconds = Math.floor(elapsedMs / 1000);
  if (seconds > deadhangState.seconds) onDeadhangSecond(seconds);
  if (phase === "done") completeDeadhang();
}

const deadhangCamera = createCameraController({
  detectorPool: trackerPool,
  moduleUrl: FACE_DETECTOR_MODULE_URL,
  wasmUrl: FACE_DETECTOR_WASM_URL,
  modelUrl: POSE_LANDMARKER_MODEL_URL,
  detectorType: "pose",
  getVideo: () => $("deadhang-camera-video"),
  onDetection(landmarks) {
    const bbox = squatBodyBBox(landmarks.slice(0, 25), $("deadhang-camera-video"));
    if (bbox) deadhangPoseBox(bbox);
    advanceDeadhangCamera(deadhangModeModule.deadhangFrameHanging(landmarks));
  },
  onNoDetection() {
    $("deadhang-pose-box").classList.add("hidden");
    advanceDeadhangCamera(false);
  },
});

function resetDeadhangRun() {
  state.deadhangBest = getDeadhangBest(state.currentUser);
  state.deadhangLast = getDeadhangLast(state.currentUser);
  state.deadhangSessionLocation = currentSessionLocationSnapshot();
  deadhangState.seconds = 0;
  deadhangState.lastCheerAtSecond = 0;
  deadhangState.recordBroken = false;
  deadhangState.ghostActive = ghostModeEnabled() && !!state.deadhangLast;
  deadhangState.ghostPassed = false;
  deadhangState.nextGhostCueAt = nextGhostCueAt(0, "seconds");
  $("deadhang-ghost-transition").classList.remove("playing");
  $("deadhang-timer").textContent = "0:00";
  updateDeadhangThermometer(0);
  updateDeadhangHighscoreMessage(0);
}

function showDeadhangActive(cameraVisible) {
  $("deadhang-idle").classList.add("hidden");
  $("deadhang-active").classList.remove("hidden");
  $("deadhang-camera-wrap").classList.toggle("hidden", !cameraVisible);
  $("btn-deadhang-stop").classList.add("hidden");
  $("btn-deadhang-cancel").classList.remove("hidden");
  setChromeMinimized(true);
}

async function startDeadhang() {
  if (soundIsEnabled()) unlockVoice();
  state.deadhangResolvedModifier = resolveModifier(state.typeModifiers.deadhang, Math.random, DEADHANG_MODIFIERS);
  renderTypeModifierCue("deadhang", state.deadhangResolvedModifier);
  renderDeadhangIdle();
  resetDeadhangRun();
  hideStatusBanner();

  if (deadhangState.timing === "camera") {
    const detectorReady = deadhangCamera.ensureDetector();
    await loadDeadhangMode();
    let stream;
    try { stream = await deadhangCamera.requestStream(); }
    catch {
      toast("Camera access is required for camera timing. Allow it, or switch to Manual.", 4500);
      detectorReady.catch(() => {});
      return;
    }
    toast("Loading body tracker…", 2000);
    try { await detectorReady; }
    catch {
      toast("Couldn't load the body tracking model. Try again, or switch to Manual.", 4500);
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    const video = $("deadhang-camera-video");
    video.srcObject = stream;
    try { await video.play(); } catch { /* autoplay quirks */ }
    await acquireWakeLock();
    state.deadhangActive = true;
    deadhangState.timer = deadhangModeModule.createHangTimer();
    deadhangState.phase = "waiting";
    showDeadhangActive(true);
    setDeadhangStatus("GET ON THE BAR");
    deadhangCamera.startDetection();
    return;
  }

  await acquireWakeLock();
  state.deadhangActive = true;
  deadhangState.phase = "countdown";
  showDeadhangActive(false);
  setDeadhangStatus("GET ON THE BAR");
  let remaining = DEADHANG_COUNTDOWN_SECONDS;
  $("deadhang-timer").textContent = String(remaining);
  const beepKey = Date.now();
  countdownBeep(deadhangState, `${beepKey}:${remaining}`);
  deadhangState.countdownId = setInterval(() => {
    remaining -= 1;
    if (remaining > 0) {
      $("deadhang-timer").textContent = String(remaining);
      countdownBeep(deadhangState, `${beepKey}:${remaining}`);
      return;
    }
    clearInterval(deadhangState.countdownId);
    deadhangState.countdownId = null;
    $("deadhang-timer").textContent = "0:00";
    speak("Hang!");
    beginDeadhangHang();
  }, 1000);
}

function stopDeadhangHard() {
  clearDeadhangTimers();
  deadhangCamera.stop();
  releaseWakeLock();
  state.deadhangActive = false;
  deadhangState.phase = "idle";
  deadhangState.timer = null;
  $("deadhang-active").classList.add("hidden");
  $("deadhang-idle").classList.remove("hidden");
  setChromeMinimized(false);
}

let lastDeadhangFunMessageIndex = -1;
function pickDeadhangFunMessage(seconds) {
  let idx;
  do { idx = Math.floor(Math.random() * FUN_MESSAGES_DEADHANG.length); }
  while (idx === lastDeadhangFunMessageIndex && FUN_MESSAGES_DEADHANG.length > 1);
  lastDeadhangFunMessageIndex = idx;
  return FUN_MESSAGES_DEADHANG[idx](seconds);
}

async function completeDeadhang() {
  if (deadhangState.phase !== "hanging") return;
  const seconds = deadhangState.seconds;
  stopDeadhangHard();
  if (seconds < 1) {
    toast("That hang was too short to log.");
    return;
  }

  const session = {
    id: uuid(),
    user: state.currentUser,
    timestamp: new Date().toISOString(),
    count: seconds,
    avatar: state.currentAvatar,
    startedAt: state.deadhangStartedAt ? state.deadhangStartedAt.toISOString() : undefined,
    type: "deadhang",
    ...(state.deadhangResolvedModifier ? { modifier: state.deadhangResolvedModifier } : {}),
    ...(state.deadhangSessionLocation ? { location: state.deadhangSessionLocation } : {}),
  };

  const cached = getCachedData();
  cached.sessions.push(session);
  cacheData(cached);

  const message = pickDeadhangFunMessage(seconds);
  state.lastSessionType = "deadhang";
  state.summarySessionId = null;
  state.summaryMultiplier = 1;
  state.summaryWeightLbs = 0;
  state.summaryPrAchieved = null;
  state.summaryChaseResult = null;
  state.summaryRoadtripConquests = [];
  $("summary-count").textContent = formatDuration(seconds * 1000);
  $("missed-reps-wrap").classList.add("hidden");
  $("summary-weighted-note").classList.add("hidden");
  renderSummaryChaseResult();
  renderSummaryRoadtripResult();
  $("summary-sync-status").textContent = "";
  preloadWorkoutShareMessages();
  showScreen("screen-summary");
  launchConfetti("confetti", DEADHANG_EMOJI);
  speak(`Dead hang complete. ${message}`);

  try {
    await commitSession(session);
  } catch (e) {
    enqueueSession(session);
    $("summary-sync-status").textContent = "Saved on this device — will sync automatically when back online.";
  }
}

$("btn-deadhang-start").addEventListener("click", startDeadhang);
$("btn-deadhang-stop").addEventListener("click", completeDeadhang);
$("btn-deadhang-cancel").addEventListener("click", stopDeadhangHard);

// ------------------- grip -------------------
// Hand-gripper set (see docs/grip-mode-plan.md). No detection: an open-ended
// clock with Switch hand laps, then the player confirms a squeeze count that
// starts from duration ÷ their learned seconds-per-squeeze (modes/grip.js,
// derived from their last few Grip sessions, so it follows them across
// devices). The hand-grip clip just loops for flavor.

const GRIP_EMOJI = ["✊", "🤜", "💪", "🔥", "🦾"];
const GRIP_COUNTDOWN_SECONDS = 3;
const GRIP_ENCOURAGE_EVERY_SECONDS = 30;
const GRIP_MIN_SECONDS = 3;
const GRIP_MAX_COUNT = 2000;
const GRIP_CLIP_BASES = { spring: "assets/grip/hand-grip", ring: "assets/grip/silicone-grip" };

const gripState = {
  trainer: "spring", // locked in at Start
  phase: "idle", // idle | countdown | running | review
  seconds: 0,
  clockStartedAt: 0,
  intervalId: null,
  countdownId: null,
  switchMarks: [],
  laps: [],
  durationSec: 0,
  rate: GRIP_DEFAULT_SEC_PER_SQUEEZE,
  suggested: 0,
  count: 0,
  stoppedAt: null,
  previousBest: 0,
};

function getGripBest(name) {
  return bestFor(indexedSessionsForUser(name, "grip"), name, () => true);
}

function renderGripIdle() {
  $("grip-username").textContent = state.currentUser || "Friend";
  setAvatarEl($("grip-avatar"), state.currentAvatar, "2rem");
}

function gripClipVideo() {
  return $("grip-clip").querySelector("video");
}

// iOS Safari can pause an inline clip when another media element (a voice
// line) starts, or when its transform layer changes on a hand switch — and
// it never resumes on its own. Keep it playing for as long as the set runs.
gripClipVideo().addEventListener("pause", () => {
  if (gripState.phase !== "countdown" && gripState.phase !== "running") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  setTimeout(() => {
    if (gripState.phase === "countdown" || gripState.phase === "running") gripClipVideo().play().catch(() => {});
  }, 50);
});

function gripPlayClip() {
  const video = gripClipVideo();
  const theme = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  const src = `${GRIP_CLIP_BASES[gripState.trainer]}-${theme}.mp4`;
  if (video.getAttribute("src") !== src) video.src = src;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  video.play().catch(() => {});
}

// One running total per hand (laps still recorded underneath); `liveHand`
// highlights the hand currently counting up.
function gripHandsHTML(laps, liveHand = null) {
  const totals = gripHandTotals(laps);
  return ["L", "R"].map((hand) => `<li class="grip-lap${hand === liveHand ? " live" : ""}"><span class="grip-lap-hand">${hand}</span><span class="grip-lap-time">${formatDuration(totals[hand] * 1000)}</span></li>`).join("");
}

function gripElapsedSeconds() {
  return (Date.now() - gripState.clockStartedAt) / 1000;
}

function renderGripRunning() {
  const elapsed = gripElapsedSeconds();
  $("grip-timer").textContent = formatDuration(Math.floor(elapsed) * 1000);
  const left = gripLapHand(gripState.switchMarks.length) === "L";
  $("grip-laps").innerHTML = gripHandsHTML(gripLapDurations(gripState.switchMarks, elapsed), left ? "L" : "R");
  $("grip-status").textContent = left ? "LEFT HAND" : "RIGHT HAND";
  $("grip-clip").classList.toggle("grip-clip-left", left);
}

function onGripTick() {
  const seconds = Math.floor(gripElapsedSeconds());
  if (seconds === gripState.seconds) return;
  gripState.seconds = seconds;
  renderGripRunning();
  if (seconds > 0 && seconds % GRIP_ENCOURAGE_EVERY_SECONDS === 0) speak(pickFrom(GRIP_ENCOURAGE_LINES));
}

function clearGripTimers() {
  if (gripState.intervalId) clearInterval(gripState.intervalId);
  if (gripState.countdownId) clearInterval(gripState.countdownId);
  gripState.intervalId = null;
  gripState.countdownId = null;
}

function showGripStage(stage) {
  $("grip-idle").classList.toggle("hidden", stage !== "idle");
  $("grip-active").classList.toggle("hidden", stage !== "active");
  $("grip-review").classList.toggle("hidden", stage !== "review");
}

function beginGripClock() {
  gripState.phase = "running";
  gripState.clockStartedAt = Date.now();
  state.gripStartedAt = new Date();
  $("btn-grip-cancel").classList.add("hidden");
  $("grip-controls").classList.remove("hidden");
  renderGripRunning();
  gripState.intervalId = setInterval(onGripTick, 200);
}

async function startGrip() {
  if (soundIsEnabled()) unlockVoice();
  renderGripIdle();
  hideStatusBanner();
  clearGripTimers();
  Object.assign(gripState, { seconds: 0, switchMarks: [], laps: [], durationSec: 0, suggested: 0, count: 0, stoppedAt: null });
  state.gripSessionLocation = currentSessionLocationSnapshot();
  await acquireWakeLock();
  state.gripActive = true;
  gripState.trainer = gripModeId() === "gripring" ? "ring" : "spring";
  gripState.phase = "countdown";
  showGripStage("active");
  $("grip-controls").classList.add("hidden");
  $("btn-grip-cancel").classList.remove("hidden");
  $("grip-laps").innerHTML = "";
  $("grip-status").textContent = "GET READY";
  $("grip-clip").classList.add("grip-clip-left");
  setChromeMinimized(true);
  gripPlayClip();
  let remaining = GRIP_COUNTDOWN_SECONDS;
  $("grip-timer").textContent = String(remaining);
  const beepKey = Date.now();
  countdownBeep(gripState, `${beepKey}:${remaining}`);
  speak(String(remaining));
  gripState.countdownId = setInterval(() => {
    remaining -= 1;
    if (remaining > 0) {
      $("grip-timer").textContent = String(remaining);
      countdownBeep(gripState, `${beepKey}:${remaining}`);
      speak(String(remaining));
      return;
    }
    clearInterval(gripState.countdownId);
    gripState.countdownId = null;
    speak(GRIP_START_LINE);
    beginGripClock();
  }, 1000);
}

function gripSwitchHand() {
  if (gripState.phase !== "running") return;
  const elapsed = gripElapsedSeconds();
  const lastMark = gripState.switchMarks[gripState.switchMarks.length - 1] || 0;
  if (elapsed - lastMark < 1) return;
  gripState.switchMarks.push(elapsed);
  renderGripRunning();
  speak(pickFrom(GRIP_SWITCH_LINES));
  gripPlayClip();
}

function stopGripHard() {
  clearGripTimers();
  gripClipVideo().pause();
  releaseWakeLock();
  state.gripActive = false;
  gripState.phase = "idle";
  showGripStage("idle");
  $("grip-count-input").classList.add("hidden");
  $("grip-count-value").classList.remove("hidden");
  setChromeMinimized(false);
}

function renderGripCount() {
  $("grip-count-value").textContent = formatNumber(gripState.count);
  $("btn-grip-count-minus").disabled = gripState.count <= 1;
}

function stopGrip() {
  if (gripState.phase !== "running") return;
  const elapsed = gripElapsedSeconds();
  clearGripTimers();
  gripClipVideo().pause();
  releaseWakeLock();
  if (elapsed < GRIP_MIN_SECONDS) {
    stopGripHard();
    toast("That set was too short to log.");
    return;
  }
  gripState.phase = "review";
  gripState.stoppedAt = new Date();
  gripState.durationSec = Math.round(elapsed);
  gripState.laps = gripLapDurations(gripState.switchMarks, elapsed);
  gripState.previousBest = getGripBest(state.currentUser);
  const sessions = getAllSessionsForDisplay();
  const userHasHistory = sessions.some((s) => s.type === "grip" && s.user === state.currentUser && Number(s.gripDurationSeconds) > 0);
  gripState.rate = gripRateFor(sessions, state.currentUser);
  gripState.suggested = Math.min(GRIP_MAX_COUNT, gripSuggestedCount(elapsed, gripState.rate));
  gripState.count = gripState.suggested;
  $("grip-review-time").textContent = formatDuration(gripState.durationSec * 1000);
  $("grip-review-hint").textContent = userHasHistory
    ? `Suggested from your usual pace (~${gripState.rate.toFixed(1)} s per squeeze). Fix it if it's off; your pace learns from it.`
    : `Suggested at ${GRIP_DEFAULT_SEC_PER_SQUEEZE} s per squeeze. Fix it if it's off; your pace learns from it.`;
  $("grip-review-laps").innerHTML = gripState.laps.length > 1 ? gripHandsHTML(gripState.laps) : "";
  renderGripCount();
  showGripStage("review");
}

function adjustGripCount(delta) {
  gripState.count = Math.min(GRIP_MAX_COUNT, Math.max(1, gripState.count + delta));
  renderGripCount();
}

// Tap = one step; hold = keeps stepping until released.
function bindGripRepeat(btn, delta) {
  let delay = null;
  let repeat = null;
  const stop = () => {
    clearTimeout(delay);
    clearInterval(repeat);
    delay = repeat = null;
  };
  btn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    stop();
    adjustGripCount(delta);
    delay = setTimeout(() => { repeat = setInterval(() => adjustGripCount(delta), 70); }, 400);
  });
  for (const type of ["pointerup", "pointerleave", "pointercancel"]) btn.addEventListener(type, stop);
  btn.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    adjustGripCount(delta);
  });
}

function openGripCountInput() {
  const input = $("grip-count-input");
  input.value = String(gripState.count);
  $("grip-count-value").classList.add("hidden");
  input.classList.remove("hidden");
  input.focus();
  input.select();
}

function closeGripCountInput() {
  const input = $("grip-count-input");
  if (input.classList.contains("hidden")) return;
  const typed = Math.floor(Number(input.value));
  if (Number.isFinite(typed) && typed >= 1) gripState.count = Math.min(GRIP_MAX_COUNT, typed);
  input.classList.add("hidden");
  $("grip-count-value").classList.remove("hidden");
  renderGripCount();
}

let lastGripFunMessageIndex = -1;
function pickGripFunMessage(count) {
  let idx;
  do { idx = Math.floor(Math.random() * FUN_MESSAGES_GRIP.length); }
  while (idx === lastGripFunMessageIndex && FUN_MESSAGES_GRIP.length > 1);
  lastGripFunMessageIndex = idx;
  return FUN_MESSAGES_GRIP[idx](count);
}

async function saveGrip() {
  if (gripState.phase !== "review") return;
  closeGripCountInput();
  const count = gripState.count;
  const isRecord = gripState.previousBest > 0 && count > gripState.previousBest;
  const session = {
    id: uuid(),
    user: state.currentUser,
    timestamp: (gripState.stoppedAt || new Date()).toISOString(),
    count,
    avatar: state.currentAvatar,
    startedAt: state.gripStartedAt ? state.gripStartedAt.toISOString() : undefined,
    type: "grip",
    gripDurationSeconds: gripState.durationSec,
    gripLaps: gripState.laps,
    gripSuggested: gripState.suggested,
    ...(gripState.trainer === "ring" ? { gripTrainer: "ring" } : {}),
    ...(state.gripSessionLocation ? { location: state.gripSessionLocation } : {}),
  };
  stopGripHard();

  const cached = getCachedData();
  cached.sessions.push(session);
  cacheData(cached);

  const message = pickGripFunMessage(count);
  state.lastSessionType = "grip";
  state.summarySessionId = null;
  state.summaryMultiplier = 1;
  state.summaryWeightLbs = 0;
  state.summaryPrAchieved = null;
  state.summaryChaseResult = null;
  state.summaryRoadtripConquests = [];
  $("summary-count").textContent = formatNumber(count);
  $("missed-reps-wrap").classList.add("hidden");
  $("summary-weighted-note").classList.add("hidden");
  renderSummaryChaseResult();
  renderSummaryRoadtripResult();
  $("summary-sync-status").textContent = "";
  preloadWorkoutShareMessages();
  showScreen("screen-summary");
  launchConfetti("confetti", GRIP_EMOJI, isRecord ? 48 : 24);
  speak(isRecord ? GRIP_RECORD_LINE : `Grip complete. ${message}`);

  try {
    await commitSession(session);
  } catch (e) {
    enqueueSession(session);
    $("summary-sync-status").textContent = "Saved on this device — will sync automatically when back online.";
  }
}

$("btn-grip-start").addEventListener("click", startGrip);
$("btn-grip-cancel").addEventListener("click", stopGripHard);
$("btn-grip-switch").addEventListener("click", gripSwitchHand);
$("btn-grip-stop").addEventListener("click", stopGrip);
bindGripRepeat($("btn-grip-count-minus"), -1);
bindGripRepeat($("btn-grip-count-plus"), 1);
$("grip-count-value").addEventListener("click", openGripCountInput);
$("grip-count-input").addEventListener("blur", closeGripCountInput);
$("grip-count-input").addEventListener("keydown", (e) => {
  if (e.key === "Enter") closeGripCountInput();
});
$("btn-grip-save").addEventListener("click", saveGrip);
$("btn-grip-discard").addEventListener("click", () => {
  if (confirm("Discard this grip set? It won't be saved.")) stopGripHard();
});

// ------------------- squat mode -------------------
// Camera-counted free set, own screen (see docs/squat-mode-plan.md): an
// automatic warmup (watch a rolling sample window until it's seen a real
// stand<->squat swing) derives per-session thresholds — wall tilt/distance
// make an absolute default unreliable — then reuses createRepCounter
// unchanged, same as pushups, just fed normalized hip-midpoint height from
// pose landmarks instead of face size (the short-range face model can't
// see a face at squatting distance at all). camera.js/rep-counter.js are
// shared modules, not forked; this is its own controller instance because
// createCameraController bakes its callbacks in at construction and the
// pushup/plank/squat screens are never active at the same time.

// Lock-after-warmup auto-framing for the body-tracked views (camera-framing.js):
// begin at warmup, lock when counting starts, reset when the set ends.
const bodyFraming = createFramingTracker();
function applyBodyFraming(videoId, framing) {
  const video = $(videoId);
  video.style.transformOrigin = "0 0";
  video.style.transform = framing.zoom === 1 ? "" : `translate(${framing.tx}px, ${framing.ty}px) scale(${framing.zoom})`;
}
function beginBodyFraming(videoId) {
  bodyFraming.begin(videoId);
  applyBodyFraming(videoId, IDENTITY_FRAMING);
}
function resetBodyFraming(videoId) {
  bodyFraming.reset(videoId);
  applyBodyFraming(videoId, IDENTITY_FRAMING);
}
function lockBodyFraming(videoId) {
  const video = $(videoId);
  const wrap = video.closest(".camera-wrap");
  if (!wrap) return;
  applyBodyFraming(videoId, bodyFraming.lock(videoId, { vw: video.videoWidth, vh: video.videoHeight, cw: wrap.clientWidth, ch: wrap.clientHeight }));
}
// Body box given in un-zoomed element pixels, drawn where it lands on the
// framed (zoomed/panned) video.
function placeBodyBox(box, videoId, left, top, width, height) {
  const rect = mapRect({ left, top, width, height }, bodyFraming.framing(videoId));
  box.style.left = `${rect.left}px`;
  box.style.top = `${rect.top}px`;
  box.style.width = `${rect.width}px`;
  box.style.height = `${rect.height}px`;
  box.classList.remove("hidden");
}

function updateSquatFaceBox(bbox) {
  const video = $("squat-camera-video");
  const container = document.querySelector("#screen-squat-workout .camera-wrap");
  const cw = container.clientWidth, ch = container.clientHeight;
  const vw = video.videoWidth, vh = video.videoHeight;
  if (!vw || !vh) return;
  const scale = Math.max(cw / vw, ch / vh);
  const offsetX = (cw - vw * scale) / 2, offsetY = (ch - vh * scale) / 2;
  bodyFraming.sample("squat-camera-video", bbox);
  placeBodyBox($("squat-face-box"), "squat-camera-video", bbox.originX * scale + offsetX, bbox.originY * scale + offsetY, bbox.width * scale, bbox.height * scale);
}
function hideSquatFaceBox() { $("squat-face-box").classList.add("hidden"); }

function hideSquatStatusBanner() { $("squat-status-banner").classList.add("hidden"); }
function showSquatStatusBanner(text) {
  $("squat-status-banner").textContent = text;
  $("squat-status-banner").classList.remove("hidden");
  announce(text);
}

function checkSquatFaceLostTimeout() {
  if (squatState.paused || squatState.stage !== "counting") return;
  const now = performance.now();
  if (now - squatState.lastSeenAt > FACE_LOST_TIMEOUT_MS) {
    squatState.paused = true;
    showSquatStatusBanner("PAUSED — get your whole body in frame");
    speak("Paused");
  }
}

function updateSquatPhaseIndicator(phase) {
  const el = $("squat-phase-indicator");
  el.textContent = squatState.stage === "manual" ? "TAP + FOR EACH SQUAT" : phase === "down" ? "SQUATTING" : "STANDING";
  el.classList.toggle("is-down", phase === "down");
}

function squatInGhostPhase() {
  return squatState.ghostActive && !squatState.ghostPassed;
}

function updateSquatThermometer(count) {
  const wrap = $("squat-thermometer-wrap");
  const inGhostPhase = squatInGhostPhase();
  const target = inGhostPhase ? state.squatLast : state.squatBest;
  if (!target) {
    wrap.classList.add("hidden");
    return;
  }
  wrap.classList.remove("hidden");
  const fill = $("squat-thermometer-fill");
  const pct = Math.min(100, Math.round((count / target) * 100));
  fill.style.width = `${pct}%`;
  fill.classList.toggle("thermometer-ghost", inGhostPhase);
  fill.classList.toggle("thermometer-win", !inGhostPhase && count > target);
  setThermometerSegments(fill, target);
}

function updateSquatHighscoreMessage(count) {
  const el = $("squat-highscore-message");
  const inGhostPhase = squatInGhostPhase();
  el.classList.toggle("ghost-message", inGhostPhase);
  const target = inGhostPhase ? state.squatLast : state.squatBest;
  if (!target) {
    el.textContent = "";
    return;
  }
  const remaining = target - count;
  if (inGhostPhase) {
    el.textContent = remaining > 0
      ? `${remaining} squat${remaining === 1 ? "" : "s"} behind your ghost 👻`
      : "Tied your ghost — don't let it catch up! 👻";
    return;
  }
  if (remaining > 0) {
    el.textContent = `${remaining} squat${remaining === 1 ? "" : "s"} away from your best!`;
  } else if (remaining === 0) {
    el.textContent = "Tied your best squat set — one more!";
  } else {
    el.textContent = "New squat record! 🔥";
  }
}

function playSquatGhostTransition() {
  playGhostSurpassEffect($("squat-ghost-transition"), { sound: soundIsEnabled(), playSound: playGhostBoo });
}

// Same shape as maybeEncourage/maybeEncouragePlank, but for squat reps.
function maybeEncourageSquat(count) {
  if (!state.squatBest || state.squatBest <= 1) return null;
  if (count - squatState.lastCheerAtCount < 3) return null;
  if (Math.random() < cheerProbability(count / state.squatBest)) {
    squatState.lastCheerAtCount = count;
    return pickFrom(SQUAT_CHEER_LINES);
  }
  return null;
}

function onSquatRepCounted(count) {
  recordProgression(state.squatProgression, Date.now() - state.squatStartedAt.getTime());
  $("squat-rep-count").textContent = String(count);
  let ghostJustPassed = false;
  if (squatState.ghostActive && !squatState.ghostPassed && count > state.squatLast) {
    squatState.ghostPassed = true;
    ghostJustPassed = true;
    playSquatGhostTransition();
  }
  maybePlayRecurringGhostCue(squatState, count, "reps", "squat-ghost-transition", ghostJustPassed);
  updateSquatThermometer(count);
  setTimeout(() => {
    updateSquatHighscoreMessage(count);

    let spoken = null;
    let mustSpeak = false;
    if (state.squatBest && count === state.squatBest + 1 && !squatState.recordBroken) {
      squatState.recordBroken = true;
      spoken = SQUAT_RECORD_LINE;
      mustSpeak = true;
      launchConfetti("squat-confetti", CONFETTI_EMOJI);
    } else {
      spoken = maybeEncourageSquat(count);
      if (spoken) mustSpeak = true;
    }

    const now = performance.now();
    const fastPace = now - squatState.lastRepSpokenAt < REP_SPEECH_MIN_GAP_MS;
    if (mustSpeak || !fastPace || count % 5 === 0) {
      squatState.lastRepSpokenAt = now;
      speak(spoken || numberToWords(count));
    }
    vibrate(45);
  }, 0);
}

function processSquatRatio(ratio) {
  const now = performance.now();
  squatState.lastSeenAt = now;
  if (squatState.paused) {
    squatState.paused = false;
    hideSquatStatusBanner();
    speak("Back to it");
  }
  if (!squatState.counter) squatState.counter = createRepCounter({ down: squatState.down, up: squatState.up });
  const result = squatState.counter.advance(ratio, now);
  squatState.phase = result.phase;
  updateSquatPhaseIndicator(result.phase);
  // Count our own total (not result.count) so manual +/− corrections stick.
  if (result.counted) {
    squatState.count += 1;
    onSquatRepCounted(squatState.count);
  }
}

// Hands-free end-session gesture: only watched while standing at rest
// between reps (phase "up"), so an arm swing mid-squat can't be misread as
// the start of it. Reset whenever a squat begins so a stray extended-arm
// moment right after standing back up doesn't carry over across reps.
function processSquatClapGesture(landmarks) {
  if (!squatState.clapGesture) return;
  if (squatState.paused || squatState.phase !== "up") {
    squatState.clapGesture.reset();
    if (squatState.clapBannerShown) {
      squatState.clapBannerShown = false;
      hideSquatStatusBanner();
    }
    return;
  }
  const { stepIndex, completed } = squatState.clapGesture.advance(landmarks, performance.now());
  if (completed) {
    squatState.clapBannerShown = false;
    completeSquat();
    return;
  }
  if (stepIndex >= 2 && !squatState.clapBannerShown) {
    squatState.clapBannerShown = true;
    showSquatStatusBanner("👏 Clap slowly twice to stop");
  } else if (stepIndex === 0 && squatState.clapBannerShown) {
    squatState.clapBannerShown = false;
    hideSquatStatusBanner();
  }
}

// Pose landmark indices (MediaPipe 33-point model) and the visibility floor
// below which a hip is treated as out of frame rather than tracked.
const POSE_LEFT_HIP = 23;
const POSE_RIGHT_HIP = 24;
const POSE_MIN_VISIBILITY = 0.5;

// Hip midpoint height (normalized 0..1 of frame height) — drops when the
// boy squats, same monotonic "rises on the way down" shape the counter
// expects, but far more direct than inferring depth from where the face is.
function squatHipY(landmarks) {
  const lh = landmarks[POSE_LEFT_HIP], rh = landmarks[POSE_RIGHT_HIP];
  if (!lh || !rh) return null;
  if ((lh.visibility ?? 1) < POSE_MIN_VISIBILITY || (rh.visibility ?? 1) < POSE_MIN_VISIBILITY) return null;
  return (lh.y + rh.y) / 2;
}

// Body bounding box in video pixel coords from the visible landmarks, so
// the existing overlay box drawing (which expects a face-detector-style
// bbox) can frame the whole tracked body instead.
function squatBodyBBox(landmarks, video) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const lm of landmarks) {
    if ((lm.visibility ?? 1) < POSE_MIN_VISIBILITY) continue;
    if (lm.x < minX) minX = lm.x;
    if (lm.x > maxX) maxX = lm.x;
    if (lm.y < minY) minY = lm.y;
    if (lm.y > maxY) maxY = lm.y;
  }
  if (minX === Infinity) return null;
  return {
    originX: minX * video.videoWidth,
    originY: minY * video.videoHeight,
    width: (maxX - minX) * video.videoWidth,
    height: (maxY - minY) * video.videoHeight,
  };
}

const squatCamera = createCameraController({
  detectorPool: trackerPool,
  moduleUrl: FACE_DETECTOR_MODULE_URL,
  wasmUrl: FACE_DETECTOR_WASM_URL,
  modelUrl: POSE_LANDMARKER_MODEL_URL,
  detectorType: "pose",
  getVideo: () => $("squat-camera-video"),
  onDetection(landmarks, inferenceMs) {
    const video = $("squat-camera-video");
    const hipY = squatHipY(landmarks);
    if (hipY == null) {
      // A pose was returned but the hips aren't confidently in frame (e.g.
      // phone picked up, boy half out of view) — don't feed the counter
      // garbage; treat it like a lost detection.
      hideSquatFaceBox();
      checkSquatFaceLostTimeout();
      return;
    }
    const bbox = squatBodyBBox(landmarks, video);
    if (bbox) updateSquatFaceBox(bbox);
    if (squatState.stage === "warmup") {
      if (performance.now() - squatState.warmupStartedAt < SQUAT_SETUP_GRACE_MS) return;
      squatState.calSamples.push({ ratio: hipY, t: performance.now() });
      if (squatState.calSamples.length > SQUAT_WARMUP_MAX_SAMPLES) squatState.calSamples.shift();
      tickSquatWarmup();
    } else if (squatState.stage === "counting") {
      processSquatRatio(hipY);
      processSquatClapGesture(landmarks);
    }
  },
  onNoDetection() {
    hideSquatFaceBox();
    checkSquatFaceLostTimeout();
  },
});

// No taps, no "stand still" / "hold a squat" steps — the boy just starts
// squatting in frame and this watches a rolling sample window until it's
// seen a real stand<->squat swing, then derives thresholds and starts
// counting automatically. See docs/squat-mode-plan.md for why the old
// 2-tap wizard didn't work standing 2m from the phone.
function renderSquatWarmup() {
  $("squat-cal-title").textContent = "Get your range";
  $("squat-cal-instructions").textContent = "Squat up and down a couple of times — we'll start counting automatically.";
  $("squat-cal-error").classList.add("hidden");
}

function beginSquatWarmup() {
  squatState.calSamples = [];
  squatState.warmupStartedAt = performance.now();
  squatState.stage = "warmup";
  beginBodyFraming("squat-camera-video");
  $("squat-cal-stage").classList.remove("hidden");
  $("squat-count-stage").classList.add("hidden");
  $("btn-squat-stop").classList.add("hidden");
  $("btn-squat-cancel").classList.remove("hidden");
  renderSquatWarmup();
}

// Checked on every warmup sample. Requires both a minimum sampling time and
// sample count before trusting the observed range (guards against a lucky
// couple of noisy frames looking like a valid swing).
function tickSquatWarmup() {
  const elapsed = performance.now() - squatState.warmupStartedAt;
  if (elapsed < SQUAT_WARMUP_MIN_MS || squatState.calSamples.length < SQUAT_WARMUP_MIN_SAMPLES) return;

  const { standY, squatY } = estimateSquatRange(squatState.calSamples);
  if (squatCalibrationValid(standY, squatY)) {
    $("squat-cal-error").classList.add("hidden");
    const thresholds = deriveSquatThresholds(standY, squatY);
    speak(pickFrom(SQUAT_START_LINES));
    beginSquatCounting(thresholds);
    return;
  }

  if (elapsed > SQUAT_WARMUP_HINT_MS) {
    const pct = Math.min(99, Math.round((squatSwing(standY, squatY) / SQUAT_MIN_SWING) * 100));
    $("squat-cal-error").textContent = `Still watching (${pct}%) — squat a little deeper, or step back so your whole body is in frame. Or tap Count manually instead.`;
    $("squat-cal-error").classList.remove("hidden");
  }
}

function beginSquatCounting(thresholds) {
  squatState.down = thresholds.down;
  squatState.up = thresholds.up;
  squatState.counter = replaySquatCalibration(
    squatState.calSamples,
    (config) => createRepCounter(config),
    { down: thresholds.down, up: thresholds.up },
  );
  squatState.phase = "up";
  squatState.count = squatState.counter.count;
  if (squatState.count > 0) recordProgression(state.squatProgression, Date.now() - state.squatStartedAt.getTime(), squatState.count);
  squatState.lastSeenAt = performance.now();
  squatState.lastRepSpokenAt = 0;
  squatState.paused = false;
  squatState.lastCheerAtCount = 0;
  squatState.recordBroken = false;
  squatState.clapGesture = createClapGestureDetector();
  squatState.clapBannerShown = false;
  squatState.stage = "counting";
  lockBodyFraming("squat-camera-video");
  state.squatBest = getSquatBest(state.currentUser);
  state.squatLast = getSquatLast(state.currentUser);
  squatState.ghostActive = ghostModeEnabled() && !!state.squatLast;
  squatState.ghostPassed = squatState.ghostActive && squatState.count > state.squatLast;
  squatState.nextGhostCueAt = nextGhostCueAt(squatState.count, "reps");
  $("squat-ghost-transition").classList.remove("playing");
  $("squat-rep-count").textContent = String(squatState.count);
  updateSquatPhaseIndicator("up");
  updateSquatThermometer(squatState.count);
  updateSquatHighscoreMessage(squatState.count);
  hideSquatStatusBanner();
  $("squat-cal-stage").classList.add("hidden");
  $("squat-count-stage").classList.remove("hidden");
  $("btn-squat-cancel").classList.add("hidden");
  $("btn-squat-stop").classList.remove("hidden");
}

async function startSquat() {
  if (soundIsEnabled()) unlockVoice();
  state.squatSessionLocation = currentSessionLocationSnapshot();
  state.squatResolvedModifier = resolveModifier(state.typeModifiers.squats, Math.random, SQUAT_MODIFIERS);
  renderTypeModifierCue("squat", state.squatResolvedModifier);

  const detectorReady = squatCamera.ensureDetector();
  let stream;
  try {
    stream = await squatCamera.requestStream();
  } catch (e) {
    toast("No camera access, so you're counting manually. Tap + for each squat.", 4000);
    detectorReady.catch(() => {});
    await beginSquatSession(null);
    enterSquatManual();
    return;
  }
  toast("Loading body tracker…", 2000);
  try {
    await detectorReady;
  } catch (e) {
    toast("Couldn't load the body tracker, so you're counting manually. Tap + for each squat.", 4500);
    stream.getTracks().forEach((t) => t.stop());
    await beginSquatSession(null);
    enterSquatManual();
    return;
  }
  await beginSquatSession(stream);
  squatCamera.startDetection();
}

// Shared by camera and manual starts: wake lock first (CLAUDE.md startX()
// ordering note), then session state and the warmup stage.
async function beginSquatSession(stream) {
  const video = $("squat-camera-video");
  video.srcObject = stream;
  video.closest(".camera-wrap").classList.toggle("hidden", !stream);
  if (stream) { try { await video.play(); } catch (e) { /* autoplay quirks */ } }

  await acquireWakeLock();

  state.squatActive = true;
  state.squatStartedAt = new Date();
  state.squatProgression = createRepProgression();
  $("squat-idle").classList.add("hidden");
  $("squat-in-progress").classList.remove("hidden");
  setChromeMinimized(true);
  beginSquatWarmup();
}

// Manual fallback: no camera (denied, tracker failed, or "Count manually
// instead" when the camera runs but can't lock on). +/− are the input.
function enterSquatManual() {
  squatCamera.stop();
  resetBodyFraming("squat-camera-video");
  squatState.calSamples = [];
  hideSquatFaceBox();
  $("squat-camera-video").closest(".camera-wrap").classList.add("hidden");
  beginSquatCounting({ down: 1, up: 0 });
  resetBodyFraming("squat-camera-video");
  squatState.clapGesture = null;
  squatState.stage = "manual";
  updateSquatPhaseIndicator("up");
}

// +/− work in camera and manual counting: + is a full rep (cheers, records,
// progression), − just corrects an extra count.
function adjustSquatCount(delta) {
  if (squatState.stage !== "counting" && squatState.stage !== "manual") return;
  if (delta > 0) {
    squatState.count += 1;
    onSquatRepCounted(squatState.count);
  } else if (squatState.count > 0) {
    squatState.count -= 1;
    $("squat-rep-count").textContent = String(squatState.count);
    updateSquatThermometer(squatState.count);
    updateSquatHighscoreMessage(squatState.count);
  }
  vibrate(25);
}

function stopSquatHard() {
  squatCamera.stop();
  releaseWakeLock();
  state.squatActive = false;
  squatState.stage = "idle";
  resetBodyFraming("squat-camera-video");
  hideSquatStatusBanner();
  $("squat-in-progress").classList.add("hidden");
  $("squat-idle").classList.remove("hidden");
  setChromeMinimized(false);
}

let lastSquatFunMessageIndex = -1;
function pickSquatFunMessage(n) {
  let idx;
  do {
    idx = Math.floor(Math.random() * FUN_MESSAGES_SQUAT.length);
  } while (idx === lastSquatFunMessageIndex && FUN_MESSAGES_SQUAT.length > 1);
  lastSquatFunMessageIndex = idx;
  return FUN_MESSAGES_SQUAT[idx](n);
}

async function completeSquat() {
  const rawCount = squatState.count;
  squatCamera.stop();
  await releaseWakeLock();
  state.squatActive = false;
  squatState.stage = "idle";
  resetBodyFraming("squat-camera-video");
  hideSquatStatusBanner();
  $("squat-in-progress").classList.add("hidden");
  $("squat-idle").classList.remove("hidden");
  setChromeMinimized(false);

  const squatProfile = getSquatWeightedProfile(state.currentUser);
  const multiplierProfile = getSquatWeightedMultiplierProfile(state.currentUser);
  const weighted = squatProfile.enabled && multiplierProfile.bodyweightLbs > 0;
  const multiplier = weighted ? weightedMultiplier(multiplierProfile) : 1;
  const count = weighted ? Math.round(rawCount * multiplier) : rawCount;

  const completedAt = new Date();
  const session = {
    id: uuid(),
    user: state.currentUser,
    timestamp: completedAt.toISOString(),
    count,
    avatar: state.currentAvatar,
    startedAt: state.squatStartedAt ? state.squatStartedAt.toISOString() : undefined,
    type: "squat",
    ...(state.squatResolvedModifier ? { modifier: state.squatResolvedModifier } : {}),
    sessionProgression: finalizeRepProgression(
      state.squatProgression,
      state.squatStartedAt ? completedAt.getTime() - state.squatStartedAt.getTime() : 0,
      rawCount,
    ),
    ...(weighted ? { rawCount, weightLbs: multiplierProfile.addedWeightLbs || 0 } : {}),
    ...(state.squatSessionLocation ? { location: state.squatSessionLocation } : {}),
  };

  // Optimistically reflect it locally right away so it shows up immediately.
  const cached = getCachedData();
  cached.sessions.push(session);
  cacheData(cached);

  const message = pickSquatFunMessage(count);
  state.lastSessionType = "squat";
  state.summarySessionId = session.id;
  state.summaryBaseCount = rawCount;
  state.summaryExtra = 0;
  state.summaryMultiplier = multiplier;
  state.summaryWeightLbs = weighted ? (multiplierProfile.addedWeightLbs || 0) : 0;
  state.summaryPrAchieved = null;
  state.summaryChaseResult = null;
  state.summaryRoadtripConquests = [];
  $("summary-count").textContent = formatNumber(count);
  $("missed-reps-count").textContent = "0";
  $("missed-reps-wrap").classList.remove("hidden");
  renderSummaryWeightedNote(rawCount, count);
  renderSummaryChaseResult();
  renderSummaryRoadtripResult();
  $("summary-sync-status").textContent = "";
  preloadWorkoutShareMessages();
  showScreen("screen-summary");
  launchConfetti("confetti", CONFETTI_EMOJI);
  speak(`Session complete. ${message}`);

  try {
    await commitSession(session);
  } catch (e) {
    enqueueSession(session);
    $("summary-sync-status").textContent = "Saved on this device — will sync automatically when back online.";
  }
}

$("btn-squat-start").addEventListener("click", startSquat);
$("btn-squat-cancel").addEventListener("click", stopSquatHard);
$("btn-squat-stop").addEventListener("click", completeSquat);
$("btn-squat-manual").addEventListener("click", enterSquatManual);
$("btn-squat-plus").addEventListener("click", () => adjustSquatCount(1));
$("btn-squat-minus").addEventListener("click", () => adjustSquatCount(-1));

// ------------------- pull-ups mode -------------------
// The posture math/state machine lives in modes/pullup.js and is loaded only
// when this activity is selected. This block is DOM and session orchestration.

function updatePullupPoseBox(bbox) {
  const video = $("pullup-camera-video");
  const container = document.querySelector("#screen-pullup-workout .camera-wrap");
  const scale = Math.max(container.clientWidth / video.videoWidth, container.clientHeight / video.videoHeight);
  const offsetX = (container.clientWidth - video.videoWidth * scale) / 2;
  const offsetY = (container.clientHeight - video.videoHeight * scale) / 2;
  bodyFraming.sample("pullup-camera-video", bbox);
  placeBodyBox($("pullup-pose-box"), "pullup-camera-video", bbox.originX * scale + offsetX, bbox.originY * scale + offsetY, bbox.width * scale, bbox.height * scale);
}

function hidePullupPoseBox() { $("pullup-pose-box").classList.add("hidden"); }
function hidePullupStatusBanner() { $("pullup-status-banner").classList.add("hidden"); }
function showPullupStatusBanner(text) {
  $("pullup-status-banner").textContent = text;
  $("pullup-status-banner").classList.remove("hidden");
  announce(text);
}

function checkPullupLostTimeout() {
  if (pullupState.paused || pullupState.stage !== "counting") return;
  if (performance.now() - pullupState.lastSeenAt > FACE_LOST_TIMEOUT_MS) {
    pullupState.paused = true;
    showPullupStatusBanner("PAUSED — get your upper body in frame");
    speak("Paused");
  }
}

function updatePullupPhaseIndicator(phase) {
  const labels = {
    "waiting-for-hang": "FIND DEAD HANG",
    pulling: "PULL — CHIN OVER BAR",
    returning: "RETURN TO DEAD HANG",
    manual: "TAP + FOR EACH PULL-UP",
  };
  const el = $("pullup-phase-indicator");
  el.textContent = labels[phase] || "DEAD HANG";
  el.classList.toggle("is-down", phase === "returning");
}

function pullupInGhostPhase() {
  return pullupState.ghostActive && !pullupState.ghostPassed;
}

function updatePullupThermometer(count) {
  const wrap = $("pullup-thermometer-wrap");
  const inGhostPhase = pullupInGhostPhase();
  const target = inGhostPhase ? state.pullupLast : state.pullupBest;
  if (!target) {
    wrap.classList.add("hidden");
    return;
  }
  wrap.classList.remove("hidden");
  const fill = $("pullup-thermometer-fill");
  const pct = Math.min(100, Math.round((count / target) * 100));
  fill.style.width = `${pct}%`;
  fill.classList.toggle("thermometer-ghost", inGhostPhase);
  fill.classList.toggle("thermometer-win", !inGhostPhase && count > target);
  setThermometerSegments(fill, target);
}

function updatePullupHighscoreMessage(count) {
  const el = $("pullup-highscore-message");
  const inGhostPhase = pullupInGhostPhase();
  el.classList.toggle("ghost-message", inGhostPhase);
  const target = inGhostPhase ? state.pullupLast : state.pullupBest;
  if (!target) { el.textContent = ""; return; }
  const remaining = target - count;
  if (inGhostPhase) {
    el.textContent = remaining > 0
      ? `${remaining} pull-up${remaining === 1 ? "" : "s"} behind your ghost 👻`
      : "Tied your ghost — don't let it catch up! 👻";
    return;
  }
  if (remaining > 0) el.textContent = `${remaining} pull-up${remaining === 1 ? "" : "s"} away from your best!`;
  else if (remaining === 0) el.textContent = "Tied your best pull-up set — one more!";
  else el.textContent = "New pull-up record! 🔥";
}

function playPullupGhostTransition() {
  playGhostSurpassEffect($("pullup-ghost-transition"), { sound: soundIsEnabled(), playSound: playGhostBoo });
}

function maybeEncouragePullup(count) {
  if (!state.pullupBest || state.pullupBest <= 1 || count - pullupState.lastCheerAtCount < 2) return null;
  if (Math.random() < cheerProbability(count / state.pullupBest)) {
    pullupState.lastCheerAtCount = count;
    return pickFrom(PULLUP_CHEER_LINES);
  }
  return null;
}

function onPullupRepCounted(count) {
  recordProgression(state.pullupProgression, Date.now() - state.pullupStartedAt.getTime());
  $("pullup-rep-count").textContent = String(count);
  let ghostJustPassed = false;
  if (pullupState.ghostActive && !pullupState.ghostPassed && count > state.pullupLast) {
    pullupState.ghostPassed = true;
    ghostJustPassed = true;
    playPullupGhostTransition();
  }
  maybePlayRecurringGhostCue(pullupState, count, "reps", "pullup-ghost-transition", ghostJustPassed);
  updatePullupThermometer(count);
  updatePullupHighscoreMessage(count);
  let spoken = null;
  let mustSpeak = false;
  if (state.pullupBest && count === state.pullupBest + 1 && !pullupState.recordBroken) {
    pullupState.recordBroken = true;
    spoken = PULLUP_RECORD_LINE;
    mustSpeak = true;
    launchConfetti("pullup-confetti", CONFETTI_EMOJI);
  } else {
    spoken = maybeEncouragePullup(count);
    mustSpeak = Boolean(spoken);
  }
  const now = performance.now();
  const fastPace = now - pullupState.lastRepSpokenAt < REP_SPEECH_MIN_GAP_MS;
  if (mustSpeak || !fastPace || count % 5 === 0) {
    pullupState.lastRepSpokenAt = now;
    speak(spoken || numberToWords(count));
  }
  vibrate(45);
}

function processPullupMetrics(metrics) {
  pullupState.lastSeenAt = performance.now();
  if (pullupState.paused) {
    pullupState.paused = false;
    hidePullupStatusBanner();
    speak("Back to it");
  }
  const result = pullupState.counter.advance(metrics);
  pullupState.phase = result.phase;
  updatePullupPhaseIndicator(result.phase);
  // Count our own total (not result.count) so manual +/− corrections stick.
  if (result.counted) {
    pullupState.count += 1;
    onPullupRepCounted(pullupState.count);
  }
}

function tickPullupWarmup() {
  const elapsed = performance.now() - pullupState.warmupStartedAt;
  if (elapsed < PULLUP_WARMUP_MIN_MS || pullupState.calSamples.length < PULLUP_WARMUP_MIN_SAMPLES) return;
  if (pullupModeModule.pullupCalibrationValid(pullupState.calSamples)) {
    pullupState.thresholds = pullupModeModule.derivePullupThresholds(pullupState.calSamples);
    pullupState.counter = pullupModeModule.replayPullupSamples(pullupState.calSamples, pullupState.thresholds);
    pullupState.count = pullupState.counter.count;
    if (pullupState.count > 0) recordProgression(state.pullupProgression, Date.now() - state.pullupStartedAt.getTime(), pullupState.count);
    pullupState.phase = pullupState.counter.phase;
    pullupState.stage = "counting";
    lockBodyFraming("pullup-camera-video");
    pullupState.lastSeenAt = performance.now();
    pullupState.paused = false;
    showPullupCountStage();
    return;
  }
  if (elapsed > PULLUP_WARMUP_HINT_MS) {
    $("pullup-cal-error").textContent = "Still watching — show a straight-arm dead hang, put your chin clearly over the bar, then return to hang. Or tap Count manually instead.";
    $("pullup-cal-error").classList.remove("hidden");
  }
}

// Leaves calibration for the counting view — after the camera learns your
// range, or straight away when counting manually (same as Dips).
function showPullupCountStage() {
    state.pullupBest = getPullupBest(state.currentUser);
    state.pullupLast = getPullupLast(state.currentUser);
    pullupState.ghostActive = ghostModeEnabled() && !!state.pullupLast;
    pullupState.ghostPassed = pullupState.ghostActive && pullupState.count > state.pullupLast;
    pullupState.nextGhostCueAt = nextGhostCueAt(pullupState.count, "reps");
    $("pullup-ghost-transition").classList.remove("playing");
    $("pullup-cal-error").classList.add("hidden");
    $("pullup-cal-stage").classList.add("hidden");
    $("pullup-count-stage").classList.remove("hidden");
    $("btn-pullup-cancel").classList.add("hidden");
    $("btn-pullup-stop").classList.remove("hidden");
    $("pullup-rep-count").textContent = String(pullupState.count);
    updatePullupPhaseIndicator(pullupState.phase);
    updatePullupThermometer(pullupState.count);
    updatePullupHighscoreMessage(pullupState.count);
    speak(pickFrom(PULLUP_START_LINES));
}

// Manual fallback: no camera (denied, tracker failed, or "Count manually
// instead" when the camera runs but can't lock on). +/− are the input.
function enterPullupManual() {
  pullupCamera.stop();
  resetBodyFraming("pullup-camera-video");
  hidePullupPoseBox();
  hidePullupStatusBanner();
  $("pullup-camera-video").closest(".camera-wrap").classList.add("hidden");
  pullupState.stage = "manual";
  pullupState.phase = "manual";
  pullupState.paused = false;
  showPullupCountStage();
}

// +/− work in camera and manual counting: + is a full rep (cheers, records,
// progression), − just corrects an extra count.
function adjustPullupCount(delta) {
  if (pullupState.stage !== "counting" && pullupState.stage !== "manual") return;
  if (delta > 0) {
    pullupState.count += 1;
    onPullupRepCounted(pullupState.count);
  } else if (pullupState.count > 0) {
    pullupState.count -= 1;
    $("pullup-rep-count").textContent = String(pullupState.count);
    updatePullupThermometer(pullupState.count);
    updatePullupHighscoreMessage(pullupState.count);
  }
  vibrate(25);
}

const pullupCamera = createCameraController({
  detectorPool: trackerPool,
  moduleUrl: FACE_DETECTOR_MODULE_URL,
  wasmUrl: FACE_DETECTOR_WASM_URL,
  modelUrl: POSE_LANDMARKER_MODEL_URL,
  detectorType: "pose",
  getVideo: () => $("pullup-camera-video"),
  onDetection(landmarks) {
    const metrics = pullupModeModule?.pullupFrameMetrics(landmarks);
    if (!metrics) { hidePullupPoseBox(); checkPullupLostTimeout(); return; }
    const bbox = squatBodyBBox(landmarks.slice(0, 25), $("pullup-camera-video"));
    if (bbox) updatePullupPoseBox(bbox);
    if (pullupState.stage === "warmup") {
      pullupState.calSamples.push({ ...metrics, t: performance.now() });
      if (pullupState.calSamples.length > PULLUP_WARMUP_MAX_SAMPLES) pullupState.calSamples.shift();
      tickPullupWarmup();
    } else if (pullupState.stage === "counting") processPullupMetrics(metrics);
  },
  onNoDetection() { hidePullupPoseBox(); checkPullupLostTimeout(); },
});

async function startPullup() {
  if (soundIsEnabled()) unlockVoice();
  state.pullupResolvedModifier = resolveModifier(state.typeModifiers.pullups, Math.random, PULLUP_MODIFIERS);
  renderTypeModifierCue("pullup", state.pullupResolvedModifier);
  const detectorReady = pullupCamera.ensureDetector();
  await loadPullupMode();
  state.pullupSessionLocation = currentSessionLocationSnapshot();
  let stream;
  try { stream = await pullupCamera.requestStream(); }
  catch {
    toast("No camera access, so you're counting manually. Tap + for each pull-up.", 4000);
    detectorReady.catch(() => {});
    await beginPullupSession(null);
    enterPullupManual();
    return;
  }
  toast("Loading body tracker…", 2000);
  try { await detectorReady; }
  catch {
    toast("Couldn't load the body tracker, so you're counting manually. Tap + for each pull-up.", 4500);
    stream.getTracks().forEach((track) => track.stop());
    await beginPullupSession(null);
    enterPullupManual();
    return;
  }
  await beginPullupSession(stream);
  pullupCamera.startDetection();
}

// Shared by camera and manual starts: wake lock first (CLAUDE.md startX()
// ordering note), then session state and the warmup stage.
async function beginPullupSession(stream) {
  const video = $("pullup-camera-video");
  video.srcObject = stream;
  video.closest(".camera-wrap").classList.toggle("hidden", !stream);
  if (stream) { try { await video.play(); } catch { /* autoplay quirks */ } }
  await acquireWakeLock();
  state.pullupActive = true;
  state.pullupStartedAt = new Date();
  state.pullupProgression = createRepProgression();
  pullupState.stage = "warmup";
  beginBodyFraming("pullup-camera-video");
  pullupState.calSamples = [];
  pullupState.warmupStartedAt = performance.now();
  pullupState.count = 0;
  pullupState.lastCheerAtCount = 0;
  pullupState.recordBroken = false;
  $("pullup-idle").classList.add("hidden");
  $("pullup-in-progress").classList.remove("hidden");
  $("pullup-cal-stage").classList.remove("hidden");
  $("pullup-count-stage").classList.add("hidden");
  $("btn-pullup-stop").classList.add("hidden");
  $("btn-pullup-cancel").classList.remove("hidden");
  setChromeMinimized(true);
}

function stopPullupHard() {
  pullupCamera.stop();
  releaseWakeLock();
  state.pullupActive = false;
  pullupState.stage = "idle";
  resetBodyFraming("pullup-camera-video");
  hidePullupStatusBanner();
  $("pullup-in-progress").classList.add("hidden");
  $("pullup-idle").classList.remove("hidden");
  setChromeMinimized(false);
}

let lastPullupFunMessageIndex = -1;
function pickPullupFunMessage(count) {
  let index;
  do { index = Math.floor(Math.random() * FUN_MESSAGES_PULLUP.length); }
  while (index === lastPullupFunMessageIndex && FUN_MESSAGES_PULLUP.length > 1);
  lastPullupFunMessageIndex = index;
  return FUN_MESSAGES_PULLUP[index](count);
}

async function completePullup() {
  const count = pullupState.count;
  if (count <= 0) {
    toast("Complete one full pull-up before stopping (or tap + to add reps).", 3000);
    return;
  }
  pullupCamera.stop();
  await releaseWakeLock();
  state.pullupActive = false;
  pullupState.stage = "idle";
  resetBodyFraming("pullup-camera-video");
  hidePullupStatusBanner();
  $("pullup-in-progress").classList.add("hidden");
  $("pullup-idle").classList.remove("hidden");
  setChromeMinimized(false);
  const completedAt = new Date();
  const session = {
    id: uuid(), user: state.currentUser, timestamp: completedAt.toISOString(), count,
    avatar: state.currentAvatar,
    startedAt: state.pullupStartedAt?.toISOString(),
    type: "pullup",
    ...(state.pullupResolvedModifier ? { modifier: state.pullupResolvedModifier } : {}),
    sessionProgression: finalizeRepProgression(
      state.pullupProgression,
      state.pullupStartedAt ? completedAt.getTime() - state.pullupStartedAt.getTime() : 0,
      count,
    ),
    ...(state.pullupSessionLocation ? { location: state.pullupSessionLocation } : {}),
  };
  const cached = getCachedData();
  cached.sessions.push(session);
  cacheData(cached);
  state.lastSessionType = "pullup";
  state.summarySessionId = session.id;
  state.summaryBaseCount = count;
  state.summaryExtra = 0;
  state.summaryMultiplier = 1;
  state.summaryWeightLbs = 0;
  state.summaryPrAchieved = null;
  state.summaryChaseResult = null;
  state.summaryRoadtripConquests = [];
  $("summary-count").textContent = formatNumber(count);
  $("missed-reps-count").textContent = "0";
  $("missed-reps-wrap").classList.remove("hidden");
  renderSummaryWeightedNote(count, count);
  renderSummaryChaseResult();
  renderSummaryRoadtripResult();
  $("summary-sync-status").textContent = "";
  preloadWorkoutShareMessages();
  showScreen("screen-summary");
  launchConfetti("confetti", CONFETTI_EMOJI);
  speak(`Session complete. ${pickPullupFunMessage(count)}`);
  try { await commitSession(session); }
  catch {
    enqueueSession(session);
    $("summary-sync-status").textContent = "Saved on this device — will sync automatically when back online.";
  }
}

$("btn-pullup-start").addEventListener("click", startPullup);
$("btn-pullup-cancel").addEventListener("click", stopPullupHard);
$("btn-pullup-stop").addEventListener("click", completePullup);
$("btn-pullup-manual").addEventListener("click", enterPullupManual);
$("btn-pullup-plus").addEventListener("click", () => adjustPullupCount(1));
$("btn-pullup-minus").addEventListener("click", () => adjustPullupCount(-1));

// ------------------- dips mode -------------------
// The posture math/state machine lives in modes/dip.js and is loaded only
// when this activity is selected. This block is DOM and session orchestration.

function updateDipPoseBox(bbox) {
  const video = $("dip-camera-video");
  const container = document.querySelector("#screen-dip-workout .camera-wrap");
  const scale = Math.max(container.clientWidth / video.videoWidth, container.clientHeight / video.videoHeight);
  const offsetX = (container.clientWidth - video.videoWidth * scale) / 2;
  const offsetY = (container.clientHeight - video.videoHeight * scale) / 2;
  bodyFraming.sample("dip-camera-video", bbox);
  placeBodyBox($("dip-pose-box"), "dip-camera-video", bbox.originX * scale + offsetX, bbox.originY * scale + offsetY, bbox.width * scale, bbox.height * scale);
}

function hideDipPoseBox() { $("dip-pose-box").classList.add("hidden"); }
function hideDipStatusBanner() { $("dip-status-banner").classList.add("hidden"); }
function showDipStatusBanner(text) {
  $("dip-status-banner").textContent = text;
  $("dip-status-banner").classList.remove("hidden");
  announce(text);
}

function checkDipLostTimeout() {
  if (dipState.paused || dipState.stage !== "counting") return;
  if (performance.now() - dipState.lastSeenAt > FACE_LOST_TIMEOUT_MS) {
    dipState.paused = true;
    showDipStatusBanner("PAUSED — get your upper body in frame");
    speak("Paused");
  }
}

function updateDipPhaseIndicator(phase) {
  const labels = {
    "waiting-for-top": "STRAIGHT ARMS AT THE TOP",
    lowering: "LOWER — ELBOWS TO 90°",
    pressing: "PRESS BACK TO STRAIGHT ARMS",
    manual: "TAP + FOR EACH DIP",
  };
  const el = $("dip-phase-indicator");
  el.textContent = labels[phase] || "STRAIGHT ARMS";
  el.classList.toggle("is-down", phase === "pressing");
}

function dipInGhostPhase() {
  return dipState.ghostActive && !dipState.ghostPassed;
}

function updateDipThermometer(count) {
  const wrap = $("dip-thermometer-wrap");
  const inGhostPhase = dipInGhostPhase();
  const target = inGhostPhase ? state.dipLast : state.dipBest;
  if (!target) {
    wrap.classList.add("hidden");
    return;
  }
  wrap.classList.remove("hidden");
  const fill = $("dip-thermometer-fill");
  const pct = Math.min(100, Math.round((count / target) * 100));
  fill.style.width = `${pct}%`;
  fill.classList.toggle("thermometer-ghost", inGhostPhase);
  fill.classList.toggle("thermometer-win", !inGhostPhase && count > target);
  setThermometerSegments(fill, target);
}

function updateDipHighscoreMessage(count) {
  const el = $("dip-highscore-message");
  const inGhostPhase = dipInGhostPhase();
  el.classList.toggle("ghost-message", inGhostPhase);
  const target = inGhostPhase ? state.dipLast : state.dipBest;
  if (!target) { el.textContent = ""; return; }
  const remaining = target - count;
  if (inGhostPhase) {
    el.textContent = remaining > 0
      ? `${remaining} pull-up${remaining === 1 ? "" : "s"} behind your ghost 👻`
      : "Tied your ghost — don't let it catch up! 👻";
    return;
  }
  if (remaining > 0) el.textContent = `${remaining} pull-up${remaining === 1 ? "" : "s"} away from your best!`;
  else if (remaining === 0) el.textContent = "Tied your best pull-up set — one more!";
  else el.textContent = "New pull-up record! 🔥";
}

function playDipGhostTransition() {
  playGhostSurpassEffect($("dip-ghost-transition"), { sound: soundIsEnabled(), playSound: playGhostBoo });
}

function maybeEncourageDip(count) {
  if (!state.dipBest || state.dipBest <= 1 || count - dipState.lastCheerAtCount < 2) return null;
  if (Math.random() < cheerProbability(count / state.dipBest)) {
    dipState.lastCheerAtCount = count;
    return pickFrom(DIP_CHEER_LINES);
  }
  return null;
}

function onDipRepCounted(count) {
  recordProgression(state.dipProgression, Date.now() - state.dipStartedAt.getTime());
  $("dip-rep-count").textContent = String(count);
  let ghostJustPassed = false;
  if (dipState.ghostActive && !dipState.ghostPassed && count > state.dipLast) {
    dipState.ghostPassed = true;
    ghostJustPassed = true;
    playDipGhostTransition();
  }
  maybePlayRecurringGhostCue(dipState, count, "reps", "dip-ghost-transition", ghostJustPassed);
  updateDipThermometer(count);
  updateDipHighscoreMessage(count);
  let spoken = null;
  let mustSpeak = false;
  if (state.dipBest && count === state.dipBest + 1 && !dipState.recordBroken) {
    dipState.recordBroken = true;
    spoken = DIP_RECORD_LINE;
    mustSpeak = true;
    launchConfetti("dip-confetti", CONFETTI_EMOJI);
  } else {
    spoken = maybeEncourageDip(count);
    mustSpeak = Boolean(spoken);
  }
  const now = performance.now();
  const fastPace = now - dipState.lastRepSpokenAt < REP_SPEECH_MIN_GAP_MS;
  if (mustSpeak || !fastPace || count % 5 === 0) {
    dipState.lastRepSpokenAt = now;
    speak(spoken || numberToWords(count));
  }
  vibrate(45);
}

function processDipMetrics(metrics) {
  dipState.lastSeenAt = performance.now();
  if (dipState.paused) {
    dipState.paused = false;
    hideDipStatusBanner();
    speak("Back to it");
  }
  const result = dipState.counter.advance(metrics);
  dipState.phase = result.phase;
  updateDipPhaseIndicator(result.phase);
  // Count our own total (not result.count) so manual +/− corrections stick.
  if (result.counted) {
    dipState.count += 1;
    onDipRepCounted(dipState.count);
  }
}

function tickDipWarmup() {
  const elapsed = performance.now() - dipState.warmupStartedAt;
  if (elapsed < DIP_WARMUP_MIN_MS || dipState.calSamples.length < DIP_WARMUP_MIN_SAMPLES) return;
  if (dipModeModule.dipCalibrationValid(dipState.calSamples)) {
    dipState.thresholds = dipModeModule.deriveDipThresholds(dipState.calSamples);
    dipState.counter = dipModeModule.replayDipSamples(dipState.calSamples, dipState.thresholds);
    dipState.count = dipState.counter.count;
    if (dipState.count > 0) recordProgression(state.dipProgression, Date.now() - state.dipStartedAt.getTime(), dipState.count);
    dipState.phase = dipState.counter.phase;
    dipState.stage = "counting";
    lockBodyFraming("dip-camera-video");
    dipState.lastSeenAt = performance.now();
    dipState.paused = false;
    showDipCountStage();
    return;
  }
  if (elapsed > DIP_WARMUP_HINT_MS) {
    $("dip-cal-error").textContent = "Still watching — start with straight arms, lower until your elbows reach about 90°, then press back up. Keep your side to the camera, or tap Count manually instead.";
    $("dip-cal-error").classList.remove("hidden");
  }
}

// Leaves calibration for the counting view — after the camera learns your
// range, or straight away when counting manually.
function showDipCountStage() {
    state.dipBest = getDipBest(state.currentUser);
    state.dipLast = getDipLast(state.currentUser);
    dipState.ghostActive = ghostModeEnabled() && !!state.dipLast;
    dipState.ghostPassed = dipState.ghostActive && dipState.count > state.dipLast;
    dipState.nextGhostCueAt = nextGhostCueAt(dipState.count, "reps");
    $("dip-ghost-transition").classList.remove("playing");
    $("dip-cal-error").classList.add("hidden");
    $("dip-cal-stage").classList.add("hidden");
    $("dip-count-stage").classList.remove("hidden");
    $("btn-dip-cancel").classList.add("hidden");
    $("btn-dip-stop").classList.remove("hidden");
    $("dip-rep-count").textContent = String(dipState.count);
    updateDipPhaseIndicator(dipState.phase);
    updateDipThermometer(dipState.count);
    updateDipHighscoreMessage(dipState.count);
    speak(pickFrom(DIP_START_LINES));
}

// Manual fallback: no camera (denied, tracker failed, or "Count manually
// instead"). The +/− buttons are the only input.
function enterDipManual() {
  dipCamera.stop();
  resetBodyFraming("dip-camera-video");
  hideDipPoseBox();
  hideDipStatusBanner();
  $("dip-camera-video").closest(".camera-wrap").classList.add("hidden");
  dipState.stage = "manual";
  dipState.phase = "manual";
  dipState.paused = false;
  showDipCountStage();
}

// +/− work in both camera and manual counting: + is a full rep (cheers,
// records, progression), − just corrects an extra count.
function adjustDipCount(delta) {
  if (dipState.stage !== "counting" && dipState.stage !== "manual") return;
  if (delta > 0) {
    dipState.count += 1;
    onDipRepCounted(dipState.count);
  } else if (dipState.count > 0) {
    dipState.count -= 1;
    $("dip-rep-count").textContent = String(dipState.count);
    updateDipThermometer(dipState.count);
    updateDipHighscoreMessage(dipState.count);
  }
  vibrate(25);
}

const dipCamera = createCameraController({
  detectorPool: trackerPool,
  moduleUrl: FACE_DETECTOR_MODULE_URL,
  wasmUrl: FACE_DETECTOR_WASM_URL,
  modelUrl: POSE_LANDMARKER_MODEL_URL,
  detectorType: "pose",
  getVideo: () => $("dip-camera-video"),
  onDetection(landmarks) {
    const metrics = dipModeModule?.dipFrameMetrics(landmarks);
    if (!metrics) { hideDipPoseBox(); checkDipLostTimeout(); return; }
    const bbox = squatBodyBBox(landmarks.slice(0, 25), $("dip-camera-video"));
    if (bbox) updateDipPoseBox(bbox);
    if (dipState.stage === "warmup") {
      dipState.calSamples.push({ ...metrics, t: performance.now() });
      if (dipState.calSamples.length > DIP_WARMUP_MAX_SAMPLES) dipState.calSamples.shift();
      tickDipWarmup();
    } else if (dipState.stage === "counting") processDipMetrics(metrics);
  },
  onNoDetection() { hideDipPoseBox(); checkDipLostTimeout(); },
});

async function startDip() {
  if (soundIsEnabled()) unlockVoice();
  state.dipResolvedModifier = resolveModifier(state.typeModifiers.dips, Math.random, DIP_MODIFIERS);
  renderTypeModifierCue("dip", state.dipResolvedModifier);
  const detectorReady = dipCamera.ensureDetector();
  await loadDipMode();
  state.dipSessionLocation = currentSessionLocationSnapshot();
  let stream;
  try { stream = await dipCamera.requestStream(); }
  catch {
    toast("No camera access, so you're counting manually. Tap + for each dip.", 4000);
    detectorReady.catch(() => {});
    await beginDipSession(null);
    enterDipManual();
    return;
  }
  toast("Loading body tracker…", 2000);
  try { await detectorReady; }
  catch {
    toast("Couldn't load the body tracker, so you're counting manually. Tap + for each dip.", 4500);
    stream.getTracks().forEach((track) => track.stop());
    await beginDipSession(null);
    enterDipManual();
    return;
  }
  await beginDipSession(stream);
  dipCamera.startDetection();
}

// Shared by camera and manual starts: wake lock first (CLAUDE.md startX()
// ordering note), then session state and the warmup stage.
async function beginDipSession(stream) {
  const video = $("dip-camera-video");
  video.srcObject = stream;
  $("dip-camera-video").closest(".camera-wrap").classList.toggle("hidden", !stream);
  if (stream) { try { await video.play(); } catch { /* autoplay quirks */ } }
  await acquireWakeLock();
  state.dipActive = true;
  state.dipStartedAt = new Date();
  state.dipProgression = createRepProgression();
  dipState.stage = "warmup";
  beginBodyFraming("dip-camera-video");
  dipState.calSamples = [];
  dipState.warmupStartedAt = performance.now();
  dipState.count = 0;
  dipState.lastCheerAtCount = 0;
  dipState.recordBroken = false;
  $("dip-idle").classList.add("hidden");
  $("dip-in-progress").classList.remove("hidden");
  $("dip-cal-stage").classList.remove("hidden");
  $("dip-count-stage").classList.add("hidden");
  $("btn-dip-stop").classList.add("hidden");
  $("btn-dip-cancel").classList.remove("hidden");
  setChromeMinimized(true);
}

function stopDipHard() {
  dipCamera.stop();
  releaseWakeLock();
  state.dipActive = false;
  dipState.stage = "idle";
  resetBodyFraming("dip-camera-video");
  hideDipStatusBanner();
  $("dip-in-progress").classList.add("hidden");
  $("dip-idle").classList.remove("hidden");
  setChromeMinimized(false);
}

let lastDipFunMessageIndex = -1;
function pickDipFunMessage(count) {
  let index;
  do { index = Math.floor(Math.random() * FUN_MESSAGES_DIP.length); }
  while (index === lastDipFunMessageIndex && FUN_MESSAGES_DIP.length > 1);
  lastDipFunMessageIndex = index;
  return FUN_MESSAGES_DIP[index](count);
}

async function completeDip() {
  const count = dipState.count;
  if (count <= 0) {
    toast("Complete one full dip before stopping (or tap + to add reps).", 3000);
    return;
  }
  dipCamera.stop();
  await releaseWakeLock();
  state.dipActive = false;
  dipState.stage = "idle";
  resetBodyFraming("dip-camera-video");
  hideDipStatusBanner();
  $("dip-in-progress").classList.add("hidden");
  $("dip-idle").classList.remove("hidden");
  setChromeMinimized(false);
  const completedAt = new Date();
  const session = {
    id: uuid(), user: state.currentUser, timestamp: completedAt.toISOString(), count,
    avatar: state.currentAvatar,
    startedAt: state.dipStartedAt?.toISOString(),
    type: "dip",
    ...(state.dipResolvedModifier ? { modifier: state.dipResolvedModifier } : {}),
    sessionProgression: finalizeRepProgression(
      state.dipProgression,
      state.dipStartedAt ? completedAt.getTime() - state.dipStartedAt.getTime() : 0,
      count,
    ),
    ...(state.dipSessionLocation ? { location: state.dipSessionLocation } : {}),
  };
  const cached = getCachedData();
  cached.sessions.push(session);
  cacheData(cached);
  state.lastSessionType = "dip";
  state.summarySessionId = session.id;
  state.summaryBaseCount = count;
  state.summaryExtra = 0;
  state.summaryMultiplier = 1;
  state.summaryWeightLbs = 0;
  state.summaryPrAchieved = null;
  state.summaryChaseResult = null;
  state.summaryRoadtripConquests = [];
  $("summary-count").textContent = formatNumber(count);
  $("missed-reps-count").textContent = "0";
  $("missed-reps-wrap").classList.remove("hidden");
  renderSummaryWeightedNote(count, count);
  renderSummaryChaseResult();
  renderSummaryRoadtripResult();
  $("summary-sync-status").textContent = "";
  preloadWorkoutShareMessages();
  showScreen("screen-summary");
  launchConfetti("confetti", CONFETTI_EMOJI);
  speak(`Session complete. ${pickDipFunMessage(count)}`);
  try { await commitSession(session); }
  catch {
    enqueueSession(session);
    $("summary-sync-status").textContent = "Saved on this device — will sync automatically when back online.";
  }
}

$("btn-dip-start").addEventListener("click", startDip);
$("btn-dip-cancel").addEventListener("click", stopDipHard);
$("btn-dip-stop").addEventListener("click", completeDip);
$("btn-dip-manual").addEventListener("click", enterDipManual);
$("btn-dip-plus").addEventListener("click", () => adjustDipCount(1));
$("btn-dip-minus").addEventListener("click", () => adjustDipCount(-1));

// ------------------- Holland mode -------------------
// Continuous pull-up/pushup/squat circuit (see AGENTS.md "Holland mode").
// Reuses each existing mode's own calibration math through
// modes/holland-adapter.js rather than re-deriving it, and modes/holland.js
// for the difficulty catalog/segment state machine/normalized-cycle math.
// Pull-ups and squats share one pose-tracking camera pipeline; pushups use
// the app's own face-tracking pipeline and its already-calibrated Settings
// thresholds — the live camera controller is only recreated when the
// detector type actually needs to change between segments.

const HOLLAND_WARMUP_MIN_MS = 1200;
const HOLLAND_WARMUP_MIN_SAMPLES = 10;
const HOLLAND_WARMUP_MAX_SAMPLES = 300;
const HOLLAND_WARMUP_HINT_MS = 8000;

const HOLLAND_LABELS = { pullup: "PULL-UPS", pushup: "PUSHUPS", squat: "SQUATS" };
const HOLLAND_CAL_INSTRUCTIONS = {
  pullup: "Do a full pull-up: dead hang, chin over the bar, then back to dead hang. It will count.",
  pushup: "Do a couple of pushups — we'll start counting automatically.",
  squat: "Squat up and down a couple of times — we'll start counting automatically.",
};
const HOLLAND_REPOSITION_HINTS = {
  pullup: "Face the phone and frame your hands, head, shoulders, elbows, and hips.",
  pushup: "Prop the phone so your face fills the frame.",
  squat: "Prop the phone against a wall and stand back so your whole body is in frame.",
};
const HOLLAND_TRANSITION_LINES = {
  pullup: HOLLAND_TO_PULLUP_LINES,
  pushup: HOLLAND_TO_PUSHUP_LINES,
  squat: HOLLAND_TO_SQUAT_LINES,
};

let hollandAdapterModule = null;
let hollandAdapterPromise = null;
function loadHollandAdapter() {
  if (!hollandAdapterPromise) {
    hollandAdapterPromise = Promise.all([loadPullupMode(), import("./modes/holland-adapter.js")])
      .then(([, adapterModule]) => { hollandAdapterModule = adapterModule; });
  }
  return hollandAdapterPromise;
}

const hollandState = {
  stage: "idle", // idle | warmup | counting | transition
  rules: null,
  detectorType: null, // "pose" | "face" currently backing hollandCamera
  calSamples: [],
  warmupStartedAt: 0,
  counter: null,
  lastSeenAt: 0,
  paused: false,
  lastRepSpokenAt: 0,
  startedAt: null,
  holland27Announced: false,
  calibratedThresholds: { pullup: null, pushup: null, squat: null },
  progression: null,
};

let hollandCamera = null;
async function ensureHollandCamera(detectorType) {
  if (hollandCamera && hollandState.detectorType === detectorType) return hollandCamera;
  if (hollandCamera) hollandCamera.stop();
  hollandCamera = createCameraController({
    detectorPool: trackerPool,
    moduleUrl: FACE_DETECTOR_MODULE_URL,
    wasmUrl: FACE_DETECTOR_WASM_URL,
    modelUrl: detectorType === "pose" ? POSE_LANDMARKER_MODEL_URL : FACE_DETECTOR_MODEL_URL,
    detectorType,
    getVideo: () => $("holland-camera-video"),
    onDetection: detectorType === "pose" ? hollandOnPoseDetection : hollandOnFaceDetection,
    onNoDetection: hollandOnNoDetection,
  });
  const detectorReady = hollandCamera.ensureDetector();
  const stream = await hollandCamera.requestStream();
  await detectorReady;
  const video = $("holland-camera-video");
  video.srcObject = stream;
  try { await video.play(); } catch { /* autoplay quirks */ }
  hollandState.detectorType = detectorType;
  hollandCamera.startDetection();
  return hollandCamera;
}

function updateHollandBox(bbox) {
  const video = $("holland-camera-video");
  const container = document.querySelector("#screen-holland-workout .camera-wrap");
  const cw = container.clientWidth, ch = container.clientHeight;
  const vw = video.videoWidth, vh = video.videoHeight;
  if (!vw || !vh) return;
  const scale = Math.max(cw / vw, ch / vh);
  const offsetX = (cw - vw * scale) / 2, offsetY = (ch - vh * scale) / 2;
  bodyFraming.sample("holland-camera-video", bbox);
  placeBodyBox($("holland-pose-box"), "holland-camera-video", bbox.originX * scale + offsetX, bbox.originY * scale + offsetY, bbox.width * scale, bbox.height * scale);
}
function hideHollandBox() { $("holland-pose-box").classList.add("hidden"); }
function hideHollandStatusBanner() { $("holland-status-banner").classList.add("hidden"); }
function showHollandStatusBanner(text) {
  $("holland-status-banner").textContent = text;
  $("holland-status-banner").classList.remove("hidden");
  announce(text);
}
function checkHollandLostTimeout() {
  if (hollandState.paused || hollandState.stage !== "counting") return;
  const now = performance.now();
  if (now - hollandState.lastSeenAt > FACE_LOST_TIMEOUT_MS) {
    hollandState.paused = true;
    showHollandStatusBanner("PAUSED — get back in frame");
    speak("Paused");
  }
}

function processHollandRatio(ratio) {
  const now = performance.now();
  hollandState.lastSeenAt = now;
  if (hollandState.paused) {
    hollandState.paused = false;
    hideHollandStatusBanner();
    speak("Back to it");
  }
  if (!hollandState.counter) return;
  const result = hollandState.counter.advance(ratio, now);
  if (result.counted) onHollandRepCounted();
}

function processHollandPullupMetrics(metrics) {
  const now = performance.now();
  hollandState.lastSeenAt = now;
  if (hollandState.paused) {
    hollandState.paused = false;
    hideHollandStatusBanner();
    speak("Back to it");
  }
  if (!hollandState.counter) return;
  const result = hollandState.counter.advance(metrics);
  if (result.counted) onHollandRepCounted();
}

function hollandOnPoseDetection(landmarks) {
  const exercise = hollandCurrentExercise(hollandState.rules);
  const video = $("holland-camera-video");
  if (exercise === "pullup") {
    const metrics = pullupModeModule?.pullupFrameMetrics(landmarks);
    if (!metrics) { hideHollandBox(); checkHollandLostTimeout(); return; }
    const bbox = squatBodyBBox(landmarks.slice(0, 25), video);
    if (bbox) updateHollandBox(bbox);
    if (hollandState.stage === "warmup") {
      hollandState.calSamples.push({ ...metrics, t: performance.now() });
      if (hollandState.calSamples.length > HOLLAND_WARMUP_MAX_SAMPLES) hollandState.calSamples.shift();
      tickHollandWarmup();
    } else if (hollandState.stage === "counting") {
      processHollandPullupMetrics(metrics);
    }
    return;
  }
  // squat
  const hipY = squatHipY(landmarks);
  if (hipY == null) { hideHollandBox(); checkHollandLostTimeout(); return; }
  const bbox = squatBodyBBox(landmarks, video);
  if (bbox) updateHollandBox(bbox);
  if (hollandState.stage === "warmup") {
    hollandState.calSamples.push({ ratio: hipY, t: performance.now() });
    if (hollandState.calSamples.length > HOLLAND_WARMUP_MAX_SAMPLES) hollandState.calSamples.shift();
    tickHollandWarmup();
  } else if (hollandState.stage === "counting") {
    processHollandRatio(hipY);
  }
}

function hollandOnFaceDetection(bbox) {
  const video = $("holland-camera-video");
  updateHollandBox(bbox);
  if (hollandState.stage === "counting") processHollandRatio(bbox.height / video.videoHeight);
}

function hollandOnNoDetection() {
  hideHollandBox();
  checkHollandLostTimeout();
}

function renderHollandRepDisplay() {
  const exercise = hollandCurrentExercise(hollandState.rules);
  const target = hollandSegmentTarget(hollandState.rules);
  $("holland-rep-count").textContent = String(hollandState.rules.segmentReps);
  $("holland-rep-label").textContent = HOLLAND_LABELS[exercise];
  $("holland-rep-target").textContent = `${hollandState.rules.segmentReps} / ${target} this circuit`;
  renderHollandHUD();
}

function renderHollandHUD() {
  const cycles = hollandNormalizedCycles(hollandState.rules.totals);
  $("holland-hud-difficulty").textContent = hollandDifficultyLabel(hollandState.rules.difficulty);
  $("holland-hud-circuit").textContent = `Circuit ${hollandState.rules.circuitsCompleted + 1}`;
  $("holland-hud-cycles").textContent = `${hollandFormatCycles(cycles)} cycles`;
}

let hollandTimerInterval = null;
function startHollandTimer() {
  stopHollandTimer();
  hollandTimerInterval = setInterval(() => {
    if (!hollandState.startedAt) return;
    $("holland-hud-timer").textContent = formatDuration(Date.now() - hollandState.startedAt.getTime());
  }, 1000);
}
function stopHollandTimer() {
  if (hollandTimerInterval) { clearInterval(hollandTimerInterval); hollandTimerInterval = null; }
}

function onHollandRepCounted() {
  recordProgression(
    hollandState.progression,
    Date.now() - hollandState.startedAt.getTime(),
    1,
    hollandCurrentExercise(hollandState.rules),
  );
  const result = hollandRecordReps(hollandState.rules, 1);
  renderHollandRepDisplay();
  if (soundIsEnabled()) {
    const now = performance.now();
    const fastPace = now - hollandState.lastRepSpokenAt < REP_SPEECH_MIN_GAP_MS;
    if (!fastPace) {
      hollandState.lastRepSpokenAt = now;
      speak(numberToWords(hollandState.rules.segmentReps));
    }
  }
  vibrate(45);
  if (result.reachedTarget) triggerHollandTransition();
}

function triggerHollandTransition() {
  hollandState.stage = "transition";
  resetBodyFraming("holland-camera-video");
  hollandCamera?.stop();
  const completedExercise = hollandCurrentExercise(hollandState.rules);
  const completedTarget = hollandSegmentTarget(hollandState.rules);
  hollandAdvanceSegment(hollandState.rules);
  const nextExercise = hollandCurrentExercise(hollandState.rules);
  const nextTarget = hollandSegmentTarget(hollandState.rules);
  const cycles = hollandNormalizedCycles(hollandState.rules.totals);

  $("holland-transition-title").textContent = `${completedTarget} ${HOLLAND_LABELS[completedExercise]} done!`;
  $("holland-transition-body").textContent = `Next up: ${nextTarget} ${HOLLAND_LABELS[nextExercise]}. ${HOLLAND_REPOSITION_HINTS[nextExercise]}`;
  $("holland-transition-cycles").textContent = hollandCyclesLabel(cycles, hollandState.rules.difficulty);
  $("holland-cal-stage").classList.add("hidden");
  $("holland-count-stage").classList.add("hidden");
  $("holland-transition-stage").classList.remove("hidden");
  hideHollandStatusBanner();
  renderHollandHUD();

  const newlyQualified = hollandQualifiesForHolland27(cycles) && !hollandState.holland27Announced;
  if (newlyQualified) {
    hollandState.holland27Announced = true;
    launchConfetti("holland-confetti", CONFETTI_EMOJI);
  }
  const justCompletedCircuit = nextExercise === "pullup" && hollandState.rules.circuitsCompleted > 0 && hollandState.rules.segmentReps === 0;
  if (soundIsEnabled()) {
    const line = newlyQualified ? HOLLAND_27_LINE
      : justCompletedCircuit ? HOLLAND_CIRCUIT_COMPLETE_LINE
      : pickFrom(HOLLAND_TRANSITION_LINES[nextExercise]);
    speak(line);
  }
}

function beginHollandCounting(exercise, thresholds, calSamples = null) {
  const counter = calSamples
    ? hollandAdapterModule.hollandReplayCalibration(exercise, calSamples, thresholds)
    : hollandAdapterModule.hollandCreateCounter(exercise, thresholds);
  hollandState.counter = counter;
  hollandState.stage = "counting";
  lockBodyFraming("holland-camera-video");
  hollandState.lastSeenAt = performance.now();
  hollandState.paused = false;
  $("holland-cal-stage").classList.add("hidden");
  $("holland-count-stage").classList.remove("hidden");
  hideHollandStatusBanner();
  if (counter.count > 0) {
    recordProgression(
      hollandState.progression,
      Date.now() - hollandState.startedAt.getTime(),
      counter.count,
      exercise,
    );
    const result = hollandRecordReps(hollandState.rules, counter.count);
    if (result.reachedTarget) { triggerHollandTransition(); return; }
  }
  renderHollandRepDisplay();
}

function renderHollandWarmup(exercise) {
  $("holland-cal-title").textContent = "Get your range";
  $("holland-cal-instructions").textContent = HOLLAND_CAL_INSTRUCTIONS[exercise];
  $("holland-cal-error").classList.add("hidden");
}

function beginHollandWarmup(exercise) {
  hollandState.stage = "warmup";
  beginBodyFraming("holland-camera-video");
  hollandState.calSamples = [];
  hollandState.warmupStartedAt = performance.now();
  $("holland-cal-stage").classList.remove("hidden");
  $("holland-count-stage").classList.add("hidden");
  hideHollandStatusBanner();
  renderHollandWarmup(exercise);
}

function tickHollandWarmup() {
  const exercise = hollandCurrentExercise(hollandState.rules);
  const elapsed = performance.now() - hollandState.warmupStartedAt;
  if (elapsed < HOLLAND_WARMUP_MIN_MS || hollandState.calSamples.length < HOLLAND_WARMUP_MIN_SAMPLES) return;
  if (!hollandAdapterModule.hollandCalibrationValid(exercise, hollandState.calSamples)) {
    if (elapsed > HOLLAND_WARMUP_HINT_MS) {
      $("holland-cal-error").textContent = "Still watching — keep going, or reposition so you're fully in frame.";
      $("holland-cal-error").classList.remove("hidden");
    }
    return;
  }
  $("holland-cal-error").classList.add("hidden");
  const thresholds = hollandAdapterModule.hollandDeriveThresholds(exercise, hollandState.calSamples);
  hollandState.calibratedThresholds[exercise] = thresholds;
  beginHollandCounting(exercise, thresholds, hollandState.calSamples);
}

// Only warms up the first time an exercise comes up in this workout —
// later circuits reuse the thresholds captured then. Pushup has no warmup
// at all; it reuses whatever's already calibrated in Settings.
async function beginHollandSegment(exercise) {
  const detectorType = exercise === "pushup" ? "face" : "pose";
  try {
    await ensureHollandCamera(detectorType);
  } catch {
    toast("Camera error — check camera permission and try again.", 4500);
    return false;
  }
  const cached = hollandState.calibratedThresholds[exercise];
  if (exercise === "pushup") beginHollandCounting(exercise, { down: getThresholdDown(), up: getThresholdUp() });
  else if (cached) beginHollandCounting(exercise, cached);
  else beginHollandWarmup(exercise);
  return true;
}

async function hollandReadyForNextSegment() {
  $("holland-transition-stage").classList.add("hidden");
  await beginHollandSegment(hollandCurrentExercise(hollandState.rules));
}

function selectHollandDifficulty(difficulty) {
  if (!HOLLAND_TARGETS[difficulty]) return;
  state.hollandDifficulty = difficulty;
  localStorage.setItem(LS.hollandDifficulty, difficulty);
  renderHollandIdle();
}

function renderHollandIdle() {
  document.querySelectorAll("#holland-difficulty-cards .holland-difficulty-card").forEach((card) => {
    card.classList.toggle("selected", card.dataset.difficulty === state.hollandDifficulty);
  });
  state.hollandBest = getHollandBest(state.currentUser);
  $("holland-personal-best").textContent = state.hollandBest > 0
    ? `Personal best: ${hollandFormatCycles(state.hollandBest)} Holland cycles`
    : "";
}

async function startHolland() {
  if (soundIsEnabled()) unlockVoice();
  await loadHollandAdapter();
  state.hollandSessionLocation = currentSessionLocationSnapshot();
  hollandState.rules = hollandCreateState(state.hollandDifficulty);
  hollandState.startedAt = new Date();
  hollandState.progression = createHollandProgression();
  hollandState.holland27Announced = false;
  hollandState.calibratedThresholds = { pullup: null, pushup: null, squat: null };
  hollandState.paused = false;
  hollandState.lastRepSpokenAt = 0;
  hollandState.detectorType = null;
  hollandState.counter = null;

  const ok = await beginHollandSegment(hollandCurrentExercise(hollandState.rules));
  if (!ok) return;

  await acquireWakeLock();
  state.hollandActive = true;
  $("holland-idle").classList.add("hidden");
  $("holland-in-progress").classList.remove("hidden");
  $("holland-transition-stage").classList.add("hidden");
  setChromeMinimized(true);
  startHollandTimer();
  renderHollandHUD();
  if (soundIsEnabled()) speak(pickFrom(HOLLAND_START_LINES));
}

function stopHollandHard() {
  hollandCamera?.stop();
  stopHollandTimer();
  releaseWakeLock();
  state.hollandActive = false;
  hollandState.stage = "idle";
  resetBodyFraming("holland-camera-video");
  hollandState.counter = null;
  hideHollandStatusBanner();
  $("holland-in-progress").classList.add("hidden");
  $("holland-idle").classList.remove("hidden");
  setChromeMinimized(false);
}

function renderSummaryHollandResult(session) {
  const el = $("summary-holland-result");
  if (!el) return;
  if (!session || session.type !== "holland") {
    el.classList.add("hidden");
    el.innerHTML = "";
    return;
  }
  const achievementMarkup = session.hollandAchievement === "holland27"
    ? `<div class="holland-27-badge">🕷️ Holland 27 unlocked!</div>` : "";
  el.innerHTML = `
    <div class="holland-summary-difficulty">${escapeHtml(hollandCyclesLabel(session.hollandCycles, session.hollandDifficulty))}</div>
    <div class="holland-summary-breakdown">${session.hollandPullups} pull-ups · ${session.hollandPushups} pushups · ${session.hollandSquats} squats</div>
    ${achievementMarkup}
  `;
  el.classList.remove("hidden");
}

async function completeHolland() {
  hollandCamera?.stop();
  stopHollandTimer();
  await releaseWakeLock();
  state.hollandActive = false;
  hollandState.stage = "idle";
  resetBodyFraming("holland-camera-video");
  hideHollandStatusBanner();
  $("holland-in-progress").classList.add("hidden");
  $("holland-idle").classList.remove("hidden");
  setChromeMinimized(false);

  hollandFinish(hollandState.rules, new Date());
  const cycles = hollandNormalizedCycles(hollandState.rules.totals);
  const session = hollandBuildSession(hollandState.rules, {
    id: uuid(),
    user: state.currentUser,
    avatar: state.currentAvatar,
    location: state.hollandSessionLocation,
  });
  session.sessionProgression = finalizeHollandProgression(
    hollandState.progression,
    new Date(session.timestamp).getTime() - hollandState.startedAt.getTime(),
    hollandState.rules.totals,
  );
  const cached = getCachedData();
  cached.sessions.push(session);
  cacheData(cached);
  state.lastSessionType = "holland";
  state.summarySessionId = session.id;
  state.summaryBaseCount = session.count;
  state.summaryExtra = 0;
  state.summaryMultiplier = 1;
  state.summaryWeightLbs = 0;
  state.summaryPrAchieved = null;
  state.summaryChaseResult = null;
  state.summaryRoadtripConquests = [];
  $("summary-count").textContent = `${hollandFormatCycles(cycles)} cycles`;
  $("missed-reps-wrap").classList.add("hidden");
  renderSummaryWeightedNote(0, 0);
  renderSummaryChaseResult();
  renderSummaryRoadtripResult();
  renderSummaryHollandResult(session);
  $("summary-sync-status").textContent = "";
  preloadWorkoutShareMessages();
  showScreen("screen-summary");
  launchConfetti("confetti", CONFETTI_EMOJI);
  speak(session.hollandAchievement === "holland27"
    ? HOLLAND_27_LINE
    : `Session complete. ${hollandCyclesLabel(cycles, session.hollandDifficulty)}.`);
  try { await commitSession(session); }
  catch {
    enqueueSession(session);
    $("summary-sync-status").textContent = "Saved on this device — will sync automatically when back online.";
  }
}

async function confirmFinishHolland() {
  if (!hollandState.rules || hollandTotalReps(hollandState.rules.totals) <= 0) {
    toast("Complete at least one rep before finishing.", 3000);
    return;
  }
  if (!confirm("Finish this Holland workout? Your completed and partial progress will be saved.")) return;
  await completeHolland();
}

function applyHollandCorrection(delta) {
  if (!hollandState.rules || hollandState.stage !== "counting") return;
  const exercise = hollandCurrentExercise(hollandState.rules);
  hollandApplyCorrection(hollandState.rules, delta);
  recordProgression(hollandState.progression, Date.now() - hollandState.startedAt.getTime(), delta, exercise);
  renderHollandRepDisplay();
  if (delta > 0 && hollandState.rules.segmentReps >= hollandSegmentTarget(hollandState.rules)) {
    triggerHollandTransition();
  }
}

$("btn-holland-start").addEventListener("click", startHolland);
$("btn-holland-cancel").addEventListener("click", stopHollandHard);
$("btn-holland-finish").addEventListener("click", confirmFinishHolland);
$("btn-holland-ready").addEventListener("click", hollandReadyForNextSegment);
$("btn-holland-minus").addEventListener("click", () => applyHollandCorrection(-1));
$("btn-holland-plus").addEventListener("click", () => applyHollandCorrection(1));
$("holland-difficulty-cards").addEventListener("click", (e) => {
  const card = e.target.closest(".holland-difficulty-card");
  if (!card) return;
  selectHollandDifficulty(card.dataset.difficulty);
});

// ------------------- Chain of Pain mode -------------------
// Continuous squat/pushup/plank circuit, TIME-driven per segment (unlike
// Holland's rep-target segments) — see docs/chain-of-pain-mode-plan.md and
// modes/chain-of-pain.js for the pure state machine. Squats reuse the same
// pose-tracking pipeline the standalone Squat screen uses (squatHipY/
// squatBodyBBox, defined above), pushups reuse the app's own face-tracking
// pipeline and already-calibrated Settings thresholds (no per-session
// warmup), and planks need no camera at all — just a per-second timer, same
// as Plank mode itself.

const CHAINOFPAIN_WARMUP_MIN_MS = 1200;
const CHAINOFPAIN_WARMUP_MIN_SAMPLES = 10;
const CHAINOFPAIN_WARMUP_MAX_SAMPLES = 300;
const CHAINOFPAIN_WARMUP_HINT_MS = 8000;
const CHAINOFPAIN_TICK_MS = 200;

const CHAINOFPAIN_LABELS = { squat: "SQUATS", pushup: "PUSHUPS", plank: "PLANK HOLD" };
const CHAINOFPAIN_REPOSITION_HINTS = {
  squat: "Prop the phone against a wall, stand back, get your whole body in frame.",
  pushup: "Leave the phone upright near the floor. Face it with both shoulders and hands in view.",
  plank: "Get into plank position — no camera needed, just hold.",
};

const chainOfPainState = {
  rules: null,
  stage: "idle", // "warmup" | "counting" | "resting"
  detectorType: null, // "pose" | "face" | null (plank has no camera)
  counter: null,
  calSamples: [],
  calibratedThresholds: { squat: null }, // squat calibrates once, reused every later cycle
  warmupStartedAt: 0,
  segmentStartedAt: 0,
  restStartedAt: 0,
  paused: false,
  lastSeenAt: 0,
  lastRepSpokenAt: 0,
  plankSecondsTicked: 0,
  startedAt: null,
};

let chainPushupScreenModule = null;
function loadChainPushupScreen() {
  return chainPushupScreenModule ||= import("./screens/chain-of-pain-pushups.js").catch((error) => { chainPushupScreenModule = null; throw error; });
}
let chainPushupScreen = null;

let chainOfPainCamera = null;
async function ensureChainOfPainCamera(detectorType) {
  if (chainOfPainCamera && chainOfPainState.detectorType === detectorType) return chainOfPainCamera;
  if (chainOfPainCamera) chainOfPainCamera.stop();
  chainOfPainCamera = createCameraController({
    detectorPool: trackerPool,
    moduleUrl: FACE_DETECTOR_MODULE_URL,
    wasmUrl: FACE_DETECTOR_WASM_URL,
    modelUrl: detectorType === "pose" ? POSE_LANDMARKER_MODEL_URL : FACE_DETECTOR_MODEL_URL,
    detectorType,
    getVideo: () => $("chainofpain-camera-video"),
    onDetection: detectorType === "pose" ? chainOfPainOnPoseDetection : chainOfPainOnFaceDetection,
    onNoDetection: chainOfPainOnNoDetection,
  });
  // Order matters here — matches startSquat() exactly: wait for the model
  // to fully finish loading BEFORE attaching the stream/calling play(),
  // rather than starting playback first and only then awaiting the model.
  // Model load (WASM + a fresh model fetch) can take several seconds, and
  // starting the video early left it "playing" with zero consumers (no
  // requestVideoFrameCallback registered yet, since startDetection() only
  // runs once the detector is ready) for that whole window — a real-device
  // report matched this exactly: a couple of frames render, then the
  // decode pipeline goes idle and never resumes even once detection
  // finally starts asking for frames. See docs/chain-of-pain-mode-plan.md.
  const detectorReady = chainOfPainCamera.ensureDetector();
  const stream = await chainOfPainCamera.requestStream();
  await detectorReady;
  const video = $("chainofpain-camera-video");
  video.srcObject = stream;
  try { await video.play(); } catch { /* autoplay quirks */ }
  chainOfPainState.detectorType = detectorType;
  chainOfPainCamera.startDetection();
  return chainOfPainCamera;
}

function updateChainOfPainBox(bbox) {
  const video = $("chainofpain-camera-video");
  const container = document.querySelector("#screen-chainofpain-workout .camera-wrap");
  if (!video.videoWidth || !container) return;
  const scale = Math.max(container.clientWidth / video.videoWidth, container.clientHeight / video.videoHeight);
  const offsetX = (container.clientWidth - video.videoWidth * scale) / 2;
  const offsetY = (container.clientHeight - video.videoHeight * scale) / 2;
  bodyFraming.sample("chainofpain-camera-video", bbox);
  placeBodyBox($("chainofpain-face-box"), "chainofpain-camera-video", offsetX + bbox.originX * scale, offsetY + bbox.originY * scale, bbox.width * scale, bbox.height * scale);
}
function hideChainOfPainBox() { $("chainofpain-face-box").classList.add("hidden"); }
function hideChainOfPainStatusBanner() { $("chainofpain-status-banner").classList.add("hidden"); }
function showChainOfPainStatusBanner(text) {
  $("chainofpain-status-banner").textContent = text;
  $("chainofpain-status-banner").classList.remove("hidden");
}

function checkChainOfPainLostTimeout() {
  if (chainOfPainState.paused || chainOfPainState.stage !== "counting") return;
  const now = performance.now();
  if (now - chainOfPainState.lastSeenAt > FACE_LOST_TIMEOUT_MS) {
    chainOfPainState.paused = true;
    showChainOfPainStatusBanner("PAUSED — get back in frame");
  }
}

function renderChainOfPainCountStage() {
  const exercise = chainOfPainCurrentExercise(chainOfPainState.rules);
  $("chainofpain-rep-label").textContent = CHAINOFPAIN_LABELS[exercise];
  $("chainofpain-timer").textContent = chainOfPainCountdown(chainOfPainSegmentDurationMs(chainOfPainState.rules) - (performance.now() - chainOfPainState.segmentStartedAt));
  $("chainofpain-correction-row").classList.toggle("hidden", exercise === "plank");
  $("chainofpain-counter-badge").classList.toggle("hidden", exercise === "plank");
  $("btn-chainofpain-cancel").classList.add("hidden");
  renderChainOfPainHUD();
}

function renderChainOfPainHUD() {
  const cycles = chainOfPainCycles(chainOfPainState.rules);
  const completedCycles = Math.floor(cycles);
  const badge = $("chainofpain-cycle-badge");
  badge.textContent = String(completedCycles);
  badge.classList.toggle("hidden", completedCycles < 1);
}

function onChainOfPainRepCounted(count) {
  chainOfPainRecordReps(chainOfPainState.rules, 1);
  renderChainOfPainCountStage();
  updateModeCounterBadge("chainofpain-counter-badge", chainOfPainState.rules.segmentReps);
  const now = performance.now();
  if (chainOfPainCurrentExercise(chainOfPainState.rules) === "pushup") {
    if (chainOfPainPushupVoiceCue({ count: chainOfPainState.rules.segmentReps }) === "number") {
      speak(numberToWords(chainOfPainState.rules.segmentReps));
    }
    vibrate(45);
    return;
  }
  const fastPace = now - chainOfPainState.lastRepSpokenAt < REP_SPEECH_MIN_GAP_MS;
  let spoken = null;
  if (Math.random() < cheerProbability(Math.min(1, count / 20))) spoken = pickFrom(CHAINOFPAIN_CHEER_LINES);
  if (!fastPace || spoken || count % 5 === 0) {
    chainOfPainState.lastRepSpokenAt = now;
    speak(spoken || numberToWords(count));
  }
  vibrate(45);
}

function processChainOfPainRatio(ratio) {
  const now = performance.now();
  chainOfPainState.lastSeenAt = now;
  if (chainOfPainState.paused) {
    chainOfPainState.paused = false;
    hideChainOfPainStatusBanner();
    speak("Back to it");
  }
  if (!chainOfPainState.counter) chainOfPainState.counter = createRepCounter({ down: chainOfPainState.down, up: chainOfPainState.up });
  const result = chainOfPainState.counter.advance(ratio, now);
  if (result.counted) onChainOfPainRepCounted(result.count);
}

function chainOfPainOnFaceDetection(bbox) {
  const video = $("chainofpain-camera-video");
  updateChainOfPainBox(bbox);
  const ratio = bbox.height / video.videoHeight;
  if (chainOfPainState.stage === "counting") processChainOfPainRatio(ratio);
}

function chainOfPainOnPoseDetection(landmarks) {
  const video = $("chainofpain-camera-video");
  if (chainOfPainCurrentExercise(chainOfPainState.rules) === "pushup" && chainPushupScreen) {
    if (chainOfPainState.stage !== "counting") return;
    const bbox = squatBodyBBox(landmarks, video);
    if (bbox) updateChainOfPainBox(bbox);
    chainPushupScreen.sample(landmarks, performance.now(), video.videoWidth / video.videoHeight || 1);
    return;
  }
  const hipY = squatHipY(landmarks);
  if (hipY == null) { hideChainOfPainBox(); checkChainOfPainLostTimeout(); return; }
  const bbox = squatBodyBBox(landmarks, video);
  if (bbox) updateChainOfPainBox(bbox);
  if (chainOfPainState.stage === "warmup") {
    chainOfPainState.calSamples.push({ ratio: hipY, t: performance.now() });
    if (chainOfPainState.calSamples.length > CHAINOFPAIN_WARMUP_MAX_SAMPLES) chainOfPainState.calSamples.shift();
    tickChainOfPainWarmup();
  } else if (chainOfPainState.stage === "counting") {
    processChainOfPainRatio(hipY);
  }
}

function chainOfPainOnNoDetection() {
  if (chainOfPainCurrentExercise(chainOfPainState.rules) === "pushup" && chainPushupScreen) chainPushupScreen.sample(null, performance.now(), 1);
  hideChainOfPainBox();
  checkChainOfPainLostTimeout();
}

function renderChainOfPainWarmup() {
  $("chainofpain-cal-title").textContent = "Get your range";
  $("chainofpain-cal-instructions").textContent = "Squat up and down a couple of times — we'll start counting automatically.";
  $("chainofpain-cal-error").classList.add("hidden");
}

function beginChainOfPainSetup() {
  chainOfPainState.stage = "setup";
  chainOfPainState.setupStartedAt = performance.now();
  chainOfPainState.setupSeconds = null;
  chainOfPainState.calSamples = [];
  $("chainofpain-setup-stage").classList.remove("hidden");
  $("chainofpain-cal-stage").classList.add("hidden");
  $("chainofpain-count-stage").classList.add("hidden");
  $("btn-chainofpain-cancel").classList.remove("hidden");
  tickChainOfPain();
  startChainOfPainTicker();
}

function beginChainOfPainWarmup() {
  $("chainofpain-setup-stage").classList.add("hidden");
  $("btn-chainofpain-cancel").classList.remove("hidden");
  chainOfPainState.stage = "warmup";
  beginBodyFraming("chainofpain-camera-video");
  chainOfPainState.calSamples = [];
  chainOfPainState.warmupStartedAt = performance.now();
  $("chainofpain-cal-stage").classList.remove("hidden");
  $("chainofpain-count-stage").classList.add("hidden");
  hideChainOfPainStatusBanner();
  renderChainOfPainWarmup();
}

function tickChainOfPainWarmup() {
  const elapsed = performance.now() - chainOfPainState.warmupStartedAt;
  if (elapsed < CHAINOFPAIN_WARMUP_MIN_MS || chainOfPainState.calSamples.length < CHAINOFPAIN_WARMUP_MIN_SAMPLES) return;
  const { standY, squatY } = estimateSquatRange(chainOfPainState.calSamples);
  if (squatCalibrationValid(standY, squatY)) {
    $("chainofpain-cal-error").classList.add("hidden");
    const thresholds = deriveSquatThresholds(standY, squatY);
    chainOfPainState.calibratedThresholds.squat = thresholds;
    speak(pickFrom(CHAINOFPAIN_START_LINES));
    beginChainOfPainCounting(thresholds);
    return;
  }
  if (elapsed > CHAINOFPAIN_WARMUP_HINT_MS) {
    const pct = Math.min(99, Math.round((squatSwing(standY, squatY) / SQUAT_MIN_SWING) * 100));
    $("chainofpain-cal-error").textContent = `Still watching (${pct}%) — squat a little deeper, or step back so your whole body is in frame.`;
    $("chainofpain-cal-error").classList.remove("hidden");
  }
}

function beginChainOfPainCounting(thresholds = null) {
  // Upright pushups learn thresholds during the timed opening rep.
  chainOfPainState.counter = thresholds ? createRepCounter(thresholds) : null;
  chainOfPainState.down = thresholds?.down;
  chainOfPainState.up = thresholds?.up;
  chainOfPainState.stage = "counting";
  lockBodyFraming("chainofpain-camera-video");
  chainOfPainState.lastSeenAt = performance.now();
  chainOfPainState.paused = false;
  chainOfPainState.segmentStartedAt = performance.now();
  $("chainofpain-cal-stage").classList.add("hidden");
  $("chainofpain-count-stage").classList.remove("hidden");
  hideChainOfPainStatusBanner();
  if (chainOfPainState.counter?.count > 0) chainOfPainRecordReps(chainOfPainState.rules, chainOfPainState.counter.count);
  renderChainOfPainCountStage();
  startChainOfPainTicker();
}

function beginChainOfPainPlankHold() {
  chainOfPainState.plankCueIndex = -1;
  chainOfPainState.stage = "counting";
  chainOfPainState.plankSecondsTicked = 0;
  chainOfPainState.segmentStartedAt = performance.now();
  $("chainofpain-cal-stage").classList.add("hidden");
  $("chainofpain-count-stage").classList.remove("hidden");
  hideChainOfPainStatusBanner();
  renderChainOfPainCountStage();
  startChainOfPainTicker();
}

// Squats and upright pushups calibrate once, then reuse their ranges.
// The optional close-up fallback uses Settings thresholds; plank is timed.
async function beginChainOfPainSegment(exercise) {
  chainPushupScreen = null;
  $("chainofpain-status-banner").classList.remove("chainofpain-learning");
  $("btn-chainofpain-face-tracker").classList.add("hidden");
  $(exercise === "squat" ? "chainofpain-camera-overlay" : "chainofpain-timer-scene").appendChild($("chainofpain-counter-badge"));
  $("chainofpain-counter-badge").classList.remove("pop");
  const uprightPushup = exercise === "pushup" && !chainOfPainState.useFaceTracker;
  $("chainofpain-camera-wrap").classList.toggle("preview-hidden", exercise === "pushup" && !uprightPushup && localStorage.getItem(LS.showCameraPreview) !== "1");
  if (exercise === "plank") {
    chainOfPainCamera?.stop();
    chainOfPainState.detectorType = null;
    $("chainofpain-camera-wrap").classList.add("hidden");
    beginChainOfPainPlankHold();
    return true;
  }
  $("chainofpain-camera-wrap").classList.remove("hidden");
  // Keep the camera window stable across both camera-counted exercises.
  $("chainofpain-camera-wrap").classList.add("chainofpain-camera-wrap-large");
  const detectorType = exercise === "squat" || uprightPushup ? "pose" : "face";
  try {
    if (uprightPushup) await loadChainPushupScreen();
    await ensureChainOfPainCamera(detectorType);
  } catch {
    toast("Camera error — check camera permission and try again.", 4500);
    return false;
  }
  if (exercise === "pushup") {
    if (uprightPushup) {
      beginChainOfPainCounting();
      const { createChainPushupScreen } = await loadChainPushupScreen();
      chainPushupScreen = createChainPushupScreen({ $, savedRange: chainOfPainState.pushupRange,
        onReady: (thresholds, range) => {
          chainOfPainState.pushupRange = range;
          chainOfPainState.counter = createRepCounter(thresholds);
          chainOfPainState.lastSeenAt = performance.now();
          chainOfPainState.paused = false;
        },
        onFirstRep: () => onChainOfPainRepCounted(1),
        onRatio: processChainOfPainRatio,
        onLost: (hint) => { chainOfPainState.paused = true; hideChainOfPainBox(); showChainOfPainStatusBanner(hint); },
        onReacquired: (thresholds) => { chainOfPainState.counter = createRepCounter(thresholds); },
      });
    } else beginChainOfPainCounting({ down: getThresholdDown(), up: getThresholdUp() });
  } else {
    const cached = chainOfPainState.calibratedThresholds.squat;
    if (cached) beginChainOfPainCounting(cached);
    else beginChainOfPainSetup();
  }
  return true;
}

let chainOfPainTickerId = null;
function startChainOfPainTicker() {
  stopChainOfPainTicker();
  chainOfPainTickerId = setInterval(tickChainOfPain, CHAINOFPAIN_TICK_MS);
}
function stopChainOfPainTicker() {
  if (chainOfPainTickerId) { clearInterval(chainOfPainTickerId); chainOfPainTickerId = null; }
}

function formatChainOfPainCountdown(msRemaining) {
  return String(Math.max(0, Math.ceil(msRemaining / 1000)));
}

function tickChainOfPain() {
  if (!chainOfPainState.rules) return;
  const now = performance.now();
  if (chainOfPainState.stage === "setup") {
    const seconds = chainOfPainSetupRemainingSeconds(now - chainOfPainState.setupStartedAt);
    if (seconds !== chainOfPainState.setupSeconds) {
      chainOfPainState.setupSeconds = seconds;
      $("chainofpain-setup-countdown").textContent = String(seconds);
      if (seconds > 0 && seconds <= 3) countdownBeep(chainOfPainState, `setup:${chainOfPainState.setupStartedAt}:${seconds}`);
      if (seconds > 0) speak(numberToWords(seconds));
      else { stopChainOfPainTicker(); beginChainOfPainWarmup(); speak(CHAINOFPAIN_GO_LINE); }
    }
    return;
  }
  if (chainOfPainState.stage === "counting" && chainOfPainState.rules.phase === "segment") {
    const elapsed = now - chainOfPainState.segmentStartedAt;
    const remainingMs = chainOfPainSegmentDurationMs(chainOfPainState.rules) - elapsed;
    $("chainofpain-timer").textContent = chainOfPainCountdown(remainingMs);
    const segmentLeft = Math.ceil(remainingMs / 1000);
    if (segmentLeft >= 1 && segmentLeft <= 3) countdownBeep(chainOfPainState, `segment:${chainOfPainState.segmentStartedAt}:${segmentLeft}`);
    if (chainOfPainCurrentExercise(chainOfPainState.rules) === "plank") {
      const cueIndex = chainOfPainPlankCueIndex(chainOfPainSegmentDurationMs(chainOfPainState.rules), elapsed);
      if (cueIndex > chainOfPainState.plankCueIndex) {
        chainOfPainState.plankCueIndex = cueIndex;
        speak(CHAINOFPAIN_PLANK_LINES[cueIndex]);
      }
      const wholeSeconds = Math.min(chainOfPainState.rules.durationSeconds, Math.floor(elapsed / 1000));
      if (wholeSeconds > chainOfPainState.plankSecondsTicked) {
        chainOfPainTickPlank(chainOfPainState.rules, wholeSeconds - chainOfPainState.plankSecondsTicked);
        chainOfPainState.plankSecondsTicked = wholeSeconds;
        renderChainOfPainCountStage();
      }
    }
    if (chainOfPainSegmentExpired(chainOfPainState.rules, elapsed)) triggerChainOfPainRest();
  } else if (chainOfPainState.stage === "resting") {
    const elapsed = now - chainOfPainState.restStartedAt;
    const remainingMs = chainOfPainRestDurationMs() - elapsed;
    $("chainofpain-rest-countdown").textContent = formatChainOfPainCountdown(remainingMs);
    const restLeft = Math.ceil(remainingMs / 1000);
    if (restLeft >= 1 && restLeft <= 3) countdownBeep(chainOfPainState, `rest:${chainOfPainState.restStartedAt}:${restLeft}`);
    if (chainOfPainRestExpired(chainOfPainState.rules, elapsed)) chainOfPainReadyForNextSegment();
  }
}

function renderChainOfPainRestTitle() {
  const { exercise, count } = chainOfPainState.rules.lastSegment;
  const label = exercise === "plank" ? formatDuration(count * 1000) : `${count} ${CHAINOFPAIN_LABELS[exercise].toLowerCase()}`;
  $("chainofpain-rest-title").textContent = `${label} done!`;
  $("chainofpain-rest-cycles").textContent = chainOfPainCyclesLabel(chainOfPainCycles(chainOfPainState.rules));
}

function triggerChainOfPainRest() {
  stopChainOfPainTicker();
  chainOfPainState.stage = "resting";
  resetBodyFraming("chainofpain-camera-video");
  chainOfPainCamera?.stop();
  chainOfPainState.detectorType = null;
  const completedExercise = chainOfPainCurrentExercise(chainOfPainState.rules);
  chainOfPainCompleteSegment(chainOfPainState.rules);
  const nextExercise = chainOfPainNextExercise(chainOfPainState.rules);
  renderChainOfPainRestTitle();
  $("chainofpain-rest-body").textContent = `Next up: ${CHAINOFPAIN_LABELS[nextExercise]}. ${CHAINOFPAIN_REPOSITION_HINTS[nextExercise]}`;
  $("chainofpain-rest-correction-row").classList.toggle("hidden", completedExercise === "plank");
  $("chainofpain-cal-stage").classList.add("hidden");
  $("chainofpain-count-stage").classList.add("hidden");
  $("chainofpain-rest-stage").classList.remove("hidden");
  $("chainofpain-camera-wrap").classList.add("hidden");
  $("btn-chainofpain-cancel").classList.add("hidden");
  hideChainOfPainStatusBanner();
  renderChainOfPainHUD();
  chainOfPainState.restStartedAt = performance.now();
  $("chainofpain-rest-countdown").textContent = formatChainOfPainCountdown(chainOfPainRestDurationMs());
  speak(CHAINOFPAIN_TRANSITION_LINES[nextExercise]);
  startChainOfPainTicker();
}

async function chainOfPainReadyForNextSegment() {
  if (chainOfPainState.stage !== "resting") return;
  chainOfPainState.stage = "loading";
  stopChainOfPainTicker();
  $("chainofpain-rest-stage").classList.add("hidden");
  chainOfPainAdvanceFromRest(chainOfPainState.rules);
  await beginChainOfPainSegment(chainOfPainCurrentExercise(chainOfPainState.rules));
}

function selectChainOfPainDuration(id) {
  const duration = chainOfPainDurationById(id);
  state.chainOfPainDuration = duration.id;
  localStorage.setItem(LS.chainOfPainDuration, duration.id);
  renderChainOfPainIdle();
}

function renderChainOfPainIdle() {
  document.querySelectorAll("#chainofpain-duration-cards .holland-difficulty-card").forEach((card) => {
    card.classList.toggle("selected", card.dataset.duration === state.chainOfPainDuration);
  });
  state.chainOfPainBest = getChainOfPainBest(state.currentUser);
  $("chainofpain-personal-best").textContent = state.chainOfPainBest > 0
    ? `Personal best: ${chainOfPainFormatCycles(state.chainOfPainBest)} cycles`
    : "";
}

async function startChainOfPain() {
  chainOfPainState.useFaceTracker = false;
  chainOfPainState.pushupRange = null;
  if (soundIsEnabled()) unlockVoice();
  const voiceReady = soundIsEnabled() ? initVoice().then(() => Promise.all([
    preloadCountingRange(60),
    preloadVoice([...CHAINOFPAIN_START_LINES, ...CHAINOFPAIN_CHEER_LINES, ...CHAINOFPAIN_PUSHUP_CHEER_LINES, ...CHAINOFPAIN_PLANK_LINES, CHAINOFPAIN_GO_LINE, CHAINOFPAIN_FINISH_LINE, CHAINOFPAIN_RECORD_LINE, ...Object.values(CHAINOFPAIN_TRANSITION_LINES)]),
  ])).catch(() => {}) : Promise.resolve();
  state.chainOfPainSessionLocation = currentSessionLocationSnapshot();
  const duration = chainOfPainDurationById(state.chainOfPainDuration);
  chainOfPainState.rules = chainOfPainCreateState(duration.seconds);
  chainOfPainState.rules.startedAt = new Date();
  chainOfPainState.startedAt = new Date();
  chainOfPainState.calibratedThresholds = { squat: null };
  chainOfPainState.paused = false;
  chainOfPainState.lastRepSpokenAt = 0;
  chainOfPainState.detectorType = null;
  chainOfPainState.counter = null;

  // Acquire the wake lock BEFORE camera/calibration setup, not after — every
  // other vision mode (see startSquat()) does this first specifically so the
  // screen can't dim/lock while the boy is still positioning the phone
  // during the auto-calibration warmup that follows. This function used to
  // await beginChainOfPainSegment() (camera permission + model load +
  // warmup start, which can take a few seconds) before ever requesting the
  // wake lock, leaving exactly that window unprotected — matching a
  // real-device report of the camera stream going stale specifically while
  // still setting up the phone after pressing Start.
  await acquireWakeLock();

  await voiceReady;
  const ok = await beginChainOfPainSegment(chainOfPainCurrentExercise(chainOfPainState.rules));
  if (!ok) return;

  state.chainOfPainActive = true;
  $("chainofpain-idle").classList.add("hidden");
  $("chainofpain-in-progress").classList.remove("hidden");
  $("chainofpain-rest-stage").classList.add("hidden");
  setChromeMinimized(true);
  renderChainOfPainHUD();
}

function stopChainOfPainHard() {
  stopChainOfPainTicker();
  chainOfPainCamera?.stop();
  releaseWakeLock();
  state.chainOfPainActive = false;
  chainOfPainState.stage = "idle";
  resetBodyFraming("chainofpain-camera-video");
  chainOfPainState.counter = null;
  hideChainOfPainStatusBanner();
  $("chainofpain-in-progress").classList.add("hidden");
  $("chainofpain-idle").classList.remove("hidden");
  setChromeMinimized(false);
}

function renderSummaryChainOfPainResult(session, isPB) {
  const el = $("summary-chainofpain-result");
  if (!el) return;
  if (!session || session.type !== "chainofpain") {
    el.classList.add("hidden");
    return;
  }
  $("summary-chainofpain-breakdown").textContent =
    `${session.chainOfPainSquats} squats · ${session.chainOfPainPushups} pushups · ${formatDuration(session.chainOfPainPlankSeconds * 1000)} plank`;
  const pbEl = $("summary-chainofpain-pb");
  pbEl.classList.toggle("hidden", !isPB);
  if (isPB) pbEl.textContent = "⛓️ New personal best!";
  el.classList.remove("hidden");
}

async function completeChainOfPain() {
  stopChainOfPainTicker();
  chainOfPainCamera?.stop();
  await releaseWakeLock();
  state.chainOfPainActive = false;
  chainOfPainState.stage = "idle";
  resetBodyFraming("chainofpain-camera-video");
  hideChainOfPainStatusBanner();
  $("chainofpain-in-progress").classList.add("hidden");
  $("chainofpain-idle").classList.remove("hidden");
  setChromeMinimized(false);

  chainOfPainFinish(chainOfPainState.rules, new Date());
  const cycles = chainOfPainCycles(chainOfPainState.rules);
  const priorBest = getChainOfPainBest(state.currentUser);
  const isPB = cycles > priorBest;
  const session = chainOfPainBuildSession(chainOfPainState.rules, {
    id: uuid(),
    user: state.currentUser,
    avatar: state.currentAvatar,
    location: state.chainOfPainSessionLocation,
  });
  const cached = getCachedData();
  cached.sessions.push(session);
  cacheData(cached);
  state.lastSessionType = "chainofpain";
  state.summarySessionId = session.id;
  state.summaryBaseCount = session.count;
  state.summaryExtra = 0;
  state.summaryMultiplier = 1;
  state.summaryWeightLbs = 0;
  state.summaryPrAchieved = null;
  state.summaryChaseResult = null;
  state.summaryRoadtripConquests = [];
  $("summary-count").textContent = chainOfPainCyclesLabel(cycles);
  $("missed-reps-wrap").classList.add("hidden");
  renderSummaryWeightedNote(0, 0);
  renderSummaryChaseResult();
  renderSummaryRoadtripResult();
  renderSummaryChainOfPainResult(session, isPB);
  $("summary-sync-status").textContent = "";
  preloadWorkoutShareMessages();
  showScreen("screen-summary");
  launchConfetti("confetti", CONFETTI_EMOJI);
  speak(isPB ? CHAINOFPAIN_RECORD_LINE : CHAINOFPAIN_FINISH_LINE);
  try { await commitSession(session); }
  catch {
    enqueueSession(session);
    $("summary-sync-status").textContent = "Saved on this device — will sync automatically when back online.";
  }
}

async function finishChainOfPain() {
  if (!state.chainOfPainActive) return;
  state.chainOfPainActive = false;
  await completeChainOfPain();
}

$("btn-chainofpain-start").addEventListener("click", startChainOfPain);
$("btn-chainofpain-cancel").addEventListener("click", stopChainOfPainHard);
$("btn-chainofpain-finish").addEventListener("click", finishChainOfPain);
$("btn-chainofpain-ready").addEventListener("click", chainOfPainReadyForNextSegment);
$("btn-chainofpain-face-tracker").addEventListener("click", async () => {
  const startedAt = chainOfPainState.segmentStartedAt;
  chainOfPainState.useFaceTracker = true;
  await beginChainOfPainSegment("pushup");
  chainOfPainState.segmentStartedAt = startedAt;
});
$("btn-chainofpain-minus").addEventListener("click", () => {
  const exercise = chainOfPainCurrentExercise(chainOfPainState.rules);
  if (exercise === "plank") return;
  chainOfPainApplyCorrection(chainOfPainState.rules, -1);
  renderChainOfPainCountStage();
  updateModeCounterBadge("chainofpain-counter-badge", chainOfPainState.rules.segmentReps);
});
$("btn-chainofpain-plus").addEventListener("click", () => {
  const exercise = chainOfPainCurrentExercise(chainOfPainState.rules);
  if (exercise === "plank") return;
  chainOfPainApplyCorrection(chainOfPainState.rules, 1);
  renderChainOfPainCountStage();
  updateModeCounterBadge("chainofpain-counter-badge", chainOfPainState.rules.segmentReps);
});
$("btn-chainofpain-rest-minus").addEventListener("click", () => {
  chainOfPainApplyRestCorrection(chainOfPainState.rules, -1);
  renderChainOfPainRestTitle();
});
$("btn-chainofpain-rest-plus").addEventListener("click", () => {
  chainOfPainApplyRestCorrection(chainOfPainState.rules, 1);
  renderChainOfPainRestTitle();
});
$("chainofpain-duration-cards").addEventListener("click", (e) => {
  const card = e.target.closest(".holland-difficulty-card");
  if (!card) return;
  selectChainOfPainDuration(card.dataset.duration);
});

// ------------------- situp mode -------------------
// Camera-counted free set, own screen (see docs/situp-mode-plan.md): phone
// propped at the boy's feet facing him, auto-warmup derives per-session
// crunch/lie thresholds the same way squat derives stand/squat ones. Unlike
// squat, the signal is face SIZE (blaze_face_short_range, same detector
// pushups use) fed through modes/situp.js's inverted-ratio mapping, and a
// face dropout is the EXPECTED reading while lying flat — not a "pause and
// wait" signal like squat's whole-body-left-frame case — so there's no
// status banner/pause here, just a clamped ratio (see situpFrameRatio).

function updateSitupFaceBox(bbox) {
  const video = $("situp-camera-video");
  const container = document.querySelector("#screen-situp-workout .camera-wrap");
  const cw = container.clientWidth, ch = container.clientHeight;
  const vw = video.videoWidth, vh = video.videoHeight;
  if (!vw || !vh) return;
  const scale = Math.max(cw / vw, ch / vh);
  const offsetX = (cw - vw * scale) / 2, offsetY = (ch - vh * scale) / 2;
  const box = $("situp-face-box");
  box.style.left = `${bbox.originX * scale + offsetX}px`;
  box.style.top = `${bbox.originY * scale + offsetY}px`;
  box.style.width = `${bbox.width * scale}px`;
  box.style.height = `${bbox.height * scale}px`;
  box.classList.remove("hidden");
}
function hideSitupFaceBox() { $("situp-face-box").classList.add("hidden"); }

function updateSitupPhaseIndicator(phase) {
  const el = $("situp-phase-indicator");
  el.textContent = situpState.stage === "manual" ? "TAP + FOR EACH CRUNCH" : phase === "down" ? "LYING BACK" : "CRUNCHED";
}

function situpInGhostPhase() {
  return situpState.ghostActive && !situpState.ghostPassed;
}

function updateSitupThermometer(count) {
  const wrap = $("situp-thermometer-wrap");
  const inGhostPhase = situpInGhostPhase();
  const target = inGhostPhase ? state.situpLast : state.situpBest;
  if (!target) {
    wrap.classList.add("hidden");
    return;
  }
  wrap.classList.remove("hidden");
  const fill = $("situp-thermometer-fill");
  const pct = Math.min(100, Math.round((count / target) * 100));
  fill.style.width = `${pct}%`;
  fill.classList.toggle("thermometer-ghost", inGhostPhase);
  fill.classList.toggle("thermometer-win", !inGhostPhase && count > target);
  setThermometerSegments(fill, target);
}

function updateSitupHighscoreMessage(count) {
  const el = $("situp-highscore-message");
  const inGhostPhase = situpInGhostPhase();
  el.classList.toggle("ghost-message", inGhostPhase);
  const target = inGhostPhase ? state.situpLast : state.situpBest;
  if (!target) {
    el.textContent = "";
    return;
  }
  const remaining = target - count;
  if (inGhostPhase) {
    el.textContent = remaining > 0
      ? `${remaining} crunch${remaining === 1 ? "" : "es"} behind your ghost 👻`
      : "Tied your ghost — don't let it catch up! 👻";
    return;
  }
  if (remaining > 0) {
    el.textContent = `${remaining} crunch${remaining === 1 ? "" : "es"} away from your best!`;
  } else if (remaining === 0) {
    el.textContent = "Tied your best crunch set — one more!";
  } else {
    el.textContent = "New crunch record! 🔥";
  }
}

function playSitupGhostTransition() {
  playGhostSurpassEffect($("situp-ghost-transition"), { sound: soundIsEnabled(), playSound: playGhostBoo });
}

// Same shape as maybeEncourageSquat, but for situp reps.
function maybeEncourageSitup(count) {
  if (!state.situpBest || state.situpBest <= 1) return null;
  if (count - situpState.lastCheerAtCount < 3) return null;
  if (Math.random() < cheerProbability(count / state.situpBest)) {
    situpState.lastCheerAtCount = count;
    return pickFrom(SITUP_CHEER_LINES);
  }
  return null;
}

function onSitupRepCounted(count) {
  recordProgression(state.situpProgression, Date.now() - state.situpStartedAt.getTime());
  $("situp-rep-count").textContent = String(count);
  let ghostJustPassed = false;
  if (situpState.ghostActive && !situpState.ghostPassed && count > state.situpLast) {
    situpState.ghostPassed = true;
    ghostJustPassed = true;
    playSitupGhostTransition();
  }
  maybePlayRecurringGhostCue(situpState, count, "reps", "situp-ghost-transition", ghostJustPassed);
  updateSitupThermometer(count);
  if (localStorage.getItem(LS.showHighscore) !== "0") {
    updateSitupHighscoreMessage(count);
  }
  if (soundIsEnabled()) {
    let spoken;
    if (state.situpBest && count === state.situpBest + 1 && !situpState.recordBroken) {
      situpState.recordBroken = true;
      spoken = SITUP_RECORD_LINE;
      speak(spoken);
      launchConfetti("situp-confetti", CONFETTI_EMOJI);
    } else {
      spoken = maybeEncourageSitup(count);
    }
    const now = performance.now();
    const fastPace = now - situpState.lastRepSpokenAt < REP_SPEECH_MIN_GAP_MS;
    if (!fastPace || count % 5 === 0) {
      situpState.lastRepSpokenAt = now;
      speak(spoken || numberToWords(count));
    }
  }
}

// Turns one detection/no-detection frame into the ratio fed to the counter
// (or, during warmup, into the calibration sample window) — same function
// drives both stages, since a dropout is handled identically in either.
function situpRatioForFrame(detected, normalizedFaceSize) {
  return situpFrameRatio({
    detected,
    normalizedFaceSize,
    nowMs: performance.now(),
    trackState: situpState.dropoutTrack,
  });
}

function processSitupRatio(ratio) {
  if (!situpState.counter) situpState.counter = createRepCounter({ down: situpState.down, up: situpState.up });
  const now = performance.now();
  const result = situpState.counter.advance(ratio, now);
  situpState.phase = result.phase;
  updateSitupPhaseIndicator(result.phase);
  // Count our own total (not result.count) so manual +/− corrections stick.
  if (result.counted) {
    situpState.count += 1;
    onSitupRepCounted(situpState.count);
  }
}

const situpCamera = createCameraController({
  detectorPool: trackerPool,
  moduleUrl: FACE_DETECTOR_MODULE_URL,
  wasmUrl: FACE_DETECTOR_WASM_URL,
  modelUrl: FACE_DETECTOR_MODEL_URL,
  getVideo: () => $("situp-camera-video"),
  onDetection(bbox, inferenceMs) {
    const video = $("situp-camera-video");
    updateSitupFaceBox(bbox);
    const ratio = situpRatioForFrame(true, bbox.height / video.videoHeight);
    if (situpState.stage === "warmup") {
      situpState.calSamples.push(ratio);
      if (situpState.calSamples.length > SITUP_WARMUP_MAX_SAMPLES) situpState.calSamples.shift();
      tickSitupWarmup();
    } else if (situpState.stage === "counting") {
      processSitupRatio(ratio);
    }
  },
  onNoDetection() {
    hideSitupFaceBox();
    // Undetected is the expected reading while lying flat (see header
    // comment) — still feed the (clamped) ratio through the same pipeline
    // instead of pausing, so a lying-flat stretch behaves like any other
    // low-face-size frame. During warmup, only once we've actually seen his
    // face at least once — otherwise "not detected yet because he isn't in
    // frame/positioned" (before dropoutTrack has a lastRatio) reads as
    // "lying flat" and can lock calibration onto pure setup noise before he's
    // even started (see bug: counted immediately, kept counting lying still).
    const ratio = situpRatioForFrame(false, null);
    if (situpState.stage === "warmup") {
      if (situpState.dropoutTrack.lastRatio != null) {
        situpState.calSamples.push(ratio);
        if (situpState.calSamples.length > SITUP_WARMUP_MAX_SAMPLES) situpState.calSamples.shift();
        tickSitupWarmup();
      }
    } else if (situpState.stage === "counting") {
      processSitupRatio(ratio);
    }
  },
});

// No taps, no calibration steps — the boy just starts doing situps in frame
// and this watches a rolling sample window until it's seen a real
// crunch<->lie swing, then derives thresholds and starts counting
// automatically. See docs/situp-mode-plan.md.
function renderSitupWarmup() {
  $("situp-cal-title").textContent = "Get your range";
  $("situp-cal-instructions").textContent = "Do a couple of situps — we'll start counting automatically.";
  $("situp-cal-error").classList.add("hidden");
}

function beginSitupWarmup() {
  situpState.calSamples = [];
  situpState.dropoutTrack = {};
  situpState.warmupStartedAt = performance.now();
  situpState.stage = "warmup";
  $("situp-cal-stage").classList.remove("hidden");
  $("situp-count-stage").classList.add("hidden");
  $("btn-situp-stop").classList.add("hidden");
  $("btn-situp-cancel").classList.remove("hidden");
  renderSitupWarmup();
}

function tickSitupWarmup() {
  const elapsed = performance.now() - situpState.warmupStartedAt;
  if (elapsed < SITUP_WARMUP_MIN_MS || situpState.calSamples.length < SITUP_WARMUP_MIN_SAMPLES) return;

  const { crunchRatio, lieRatio } = estimateSitupRange(situpState.calSamples);
  if (situpCalibrationValid(crunchRatio, lieRatio)) {
    $("situp-cal-error").classList.add("hidden");
    const thresholds = deriveSitupThresholds(crunchRatio, lieRatio);
    speak(pickFrom(SITUP_START_LINES));
    beginSitupCounting(thresholds);
    return;
  }

  if (elapsed > SITUP_WARMUP_HINT_MS) {
    const pct = Math.min(99, Math.round((situpSwing(crunchRatio, lieRatio) / SITUP_MIN_SWING) * 100));
    $("situp-cal-error").textContent = `Still watching (${pct}%) — move the phone closer to your feet, or crunch up higher. Or tap Count manually instead.`;
    $("situp-cal-error").classList.remove("hidden");
  }
}

function beginSitupCounting(thresholds) {
  situpState.down = thresholds.down;
  situpState.up = thresholds.up;
  situpState.counter = createRepCounter({ down: thresholds.down, up: thresholds.up });
  situpState.phase = "up";
  situpState.count = 0;
  situpState.lastRepSpokenAt = 0;
  situpState.lastCheerAtCount = 0;
  situpState.recordBroken = false;
  situpState.stage = "counting";
  state.situpBest = getSitupBest(state.currentUser);
  state.situpLast = getSitupLast(state.currentUser);
  situpState.ghostActive = ghostModeEnabled() && !!state.situpLast;
  situpState.ghostPassed = false;
  situpState.nextGhostCueAt = nextGhostCueAt(0, "reps");
  $("situp-ghost-transition").classList.remove("playing");
  state.situpStartedAt = new Date();
  state.situpProgression = createRepProgression();
  $("situp-rep-count").textContent = "0";
  updateSitupPhaseIndicator("up");
  updateSitupThermometer(0);
  updateSitupHighscoreMessage(0);
  $("situp-cal-stage").classList.add("hidden");
  $("situp-count-stage").classList.remove("hidden");
  $("btn-situp-cancel").classList.add("hidden");
  $("btn-situp-stop").classList.remove("hidden");
}

async function startSitup() {
  if (soundIsEnabled()) unlockVoice();
  state.situpSessionLocation = currentSessionLocationSnapshot();
  state.situpResolvedModifier = resolveModifier(state.typeModifiers.situps, Math.random, CRUNCH_MODIFIERS);
  renderTypeModifierCue("situp", state.situpResolvedModifier);

  const detectorReady = situpCamera.ensureDetector();
  let stream;
  try {
    stream = await situpCamera.requestStream();
  } catch (e) {
    toast("No camera access, so you're counting manually. Tap + for each crunch.", 4000);
    detectorReady.catch(() => {});
    await beginSitupSession(null);
    enterSitupManual();
    return;
  }
  toast("Loading face detector…", 2000);
  try {
    await detectorReady;
  } catch (e) {
    toast("Couldn't load the face detector, so you're counting manually. Tap + for each crunch.", 4500);
    stream.getTracks().forEach((t) => t.stop());
    await beginSitupSession(null);
    enterSitupManual();
    return;
  }
  await beginSitupSession(stream);
  situpCamera.startDetection();
}

// Shared by camera and manual starts: wake lock first (CLAUDE.md startX()
// ordering note), then session state and the warmup stage.
async function beginSitupSession(stream) {
  const video = $("situp-camera-video");
  video.srcObject = stream;
  video.closest(".camera-wrap").classList.toggle("hidden", !stream);
  if (stream) { try { await video.play(); } catch (e) { /* autoplay quirks */ } }

  await acquireWakeLock();

  state.situpActive = true;
  $("situp-idle").classList.add("hidden");
  $("situp-in-progress").classList.remove("hidden");
  setChromeMinimized(true);
  beginSitupWarmup();
}

// Manual fallback: no camera (denied, tracker failed, or "Count manually
// instead" when the camera runs but can't lock on). +/− are the input.
function enterSitupManual() {
  situpCamera.stop();
  hideSitupFaceBox();
  $("situp-camera-video").closest(".camera-wrap").classList.add("hidden");
  beginSitupCounting({ down: 1, up: 0 });
  situpState.stage = "manual";
  updateSitupPhaseIndicator("up");
}

// +/− work in camera and manual counting: + is a full rep (cheers, records,
// progression), − just corrects an extra count.
function adjustSitupCount(delta) {
  if (situpState.stage !== "counting" && situpState.stage !== "manual") return;
  if (delta > 0) {
    situpState.count += 1;
    onSitupRepCounted(situpState.count);
  } else if (situpState.count > 0) {
    situpState.count -= 1;
    $("situp-rep-count").textContent = String(situpState.count);
    updateSitupThermometer(situpState.count);
    updateSitupHighscoreMessage(situpState.count);
  }
  vibrate(25);
}

function stopSitupHard() {
  situpCamera.stop();
  releaseWakeLock();
  state.situpActive = false;
  situpState.stage = "idle";
  $("situp-in-progress").classList.add("hidden");
  $("situp-idle").classList.remove("hidden");
  setChromeMinimized(false);
}

let lastSitupFunMessageIndex = -1;
function pickSitupFunMessage(n) {
  let idx;
  do {
    idx = Math.floor(Math.random() * FUN_MESSAGES_SITUP.length);
  } while (idx === lastSitupFunMessageIndex && FUN_MESSAGES_SITUP.length > 1);
  lastSitupFunMessageIndex = idx;
  return FUN_MESSAGES_SITUP[idx](n);
}

async function completeSitup() {
  const count = situpState.count;
  situpCamera.stop();
  await releaseWakeLock();
  state.situpActive = false;
  situpState.stage = "idle";
  $("situp-in-progress").classList.add("hidden");
  $("situp-idle").classList.remove("hidden");
  setChromeMinimized(false);

  const completedAt = new Date();
  const session = {
    id: uuid(),
    user: state.currentUser,
    timestamp: completedAt.toISOString(),
    count,
    avatar: state.currentAvatar,
    startedAt: state.situpStartedAt ? state.situpStartedAt.toISOString() : undefined,
    type: "situp",
    ...(state.situpResolvedModifier ? { modifier: state.situpResolvedModifier } : {}),
    sessionProgression: finalizeRepProgression(
      state.situpProgression,
      state.situpStartedAt ? completedAt.getTime() - state.situpStartedAt.getTime() : 0,
      count,
    ),
    ...(state.situpSessionLocation ? { location: state.situpSessionLocation } : {}),
  };

  // Optimistically reflect it locally right away so it shows up immediately.
  const cached = getCachedData();
  cached.sessions.push(session);
  cacheData(cached);

  const message = pickSitupFunMessage(count);
  state.lastSessionType = "situp";
  state.summarySessionId = session.id;
  state.summaryBaseCount = count;
  state.summaryExtra = 0;
  state.summaryMultiplier = 1;
  state.summaryWeightLbs = 0;
  state.summaryPrAchieved = null;
  state.summaryChaseResult = null;
  state.summaryRoadtripConquests = [];
  $("summary-count").textContent = formatNumber(count);
  $("missed-reps-count").textContent = "0";
  $("missed-reps-wrap").classList.remove("hidden");
  renderSummaryWeightedNote(count, count);
  renderSummaryChaseResult();
  renderSummaryRoadtripResult();
  $("summary-sync-status").textContent = "";
  preloadWorkoutShareMessages();
  showScreen("screen-summary");
  launchConfetti("confetti", CONFETTI_EMOJI);
  speak(`Session complete. ${message}`);

  try {
    await commitSession(session);
  } catch (e) {
    enqueueSession(session);
    $("summary-sync-status").textContent = "Saved on this device — will sync automatically when back online.";
  }
}

$("btn-situp-start").addEventListener("click", startSitup);
$("btn-situp-cancel").addEventListener("click", stopSitupHard);
$("btn-situp-stop").addEventListener("click", completeSitup);
$("btn-situp-manual").addEventListener("click", enterSitupManual);
$("btn-situp-plus").addEventListener("click", () => adjustSitupCount(1));
$("btn-situp-minus").addEventListener("click", () => adjustSitupCount(-1));

// ------------------- Kettlebell workouts -------------------
// Timer-driven preset workouts with user-confirmed reps (see
// docs/kettlebell-mode-plan.md). No camera: each set's countdown comes from
// the target × the boy's learned pace, the rest screen prefills the
// suggested reps for him to correct, and those actuals teach the pace model.
// Pure rules live in modes/kettlebell.js; this is screens, timers, voice,
// and the local per-user profile (last weight per exercise, learned paces,
// "go heavier" nudges) — never synced, same as the weighted profiles.

const KETTLEBELL_DEFAULT_WEIGHT_LBS = 20;
const KETTLEBELL_GET_READY_SECONDS = 8;
const KETTLEBELL_NEXT_CUE_SECONDS = 8;
const KETTLEBELL_EMOJI = ["🏋️", "💪", "🔥", "🔔"];

function getKettlebellProfiles() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS.kettlebellProfiles) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch (e) {
    return {};
  }
}
// `baseWeight` is the main bell weight shared by every kettlebell move;
// `weights` holds only per-move overrides. Profiles saved before the main
// weight existed adopt their most common per-move weight as the base, and
// entries matching it stop counting as overrides.
function getKettlebellProfile(user) {
  const profile = getKettlebellProfiles()[user] || {};
  const weights = { ...(profile.weights || {}) };
  let baseWeight = Number(profile.baseWeight);
  if (!Number.isFinite(baseWeight)) {
    const counts = new Map();
    for (const lbs of Object.values(weights)) counts.set(lbs, (counts.get(lbs) || 0) + 1);
    baseWeight = counts.size ? [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0] : KETTLEBELL_DEFAULT_WEIGHT_LBS;
    for (const [id, lbs] of Object.entries(weights)) if (lbs === baseWeight) delete weights[id];
  }
  return { baseWeight, weights, paces: profile.paces || {}, nudges: profile.nudges || {} };
}
function saveKettlebellProfile(user, profile) {
  const profiles = getKettlebellProfiles();
  profiles[user] = profile;
  try { localStorage.setItem(LS.kettlebellProfiles, JSON.stringify(profiles)); } catch (e) { /* storage full/blocked — best effort */ }
}

const kbState = {
  workout: null,
  sets: [],
  index: 0,
  stage: "idle", // "ready" | "active" | "rest" | "confirm" | "done"
  stageStartedAt: 0,
  stageEndsAt: 0,
  stageSeconds: 0,
  intervalId: null,
  log: [],
  startedAt: null,
  baseWeight: KETTLEBELL_DEFAULT_WEIGHT_LBS,
  weights: {}, // per-move overrides of baseWeight
  editingWeight: null,
  paces: {},
  nudges: {},
  lastCueSecond: null,
  switchCued: false,
  nextCued: false,
};

function kbWeightFor(exerciseId) {
  if (kettlebellExercise(exerciseId).bodyweight) return 0;
  const saved = Number(kbState.weights[exerciseId]);
  return Number.isFinite(saved) ? saved : kbState.baseWeight;
}

function kbHasOverride(exerciseId) {
  return Number.isFinite(Number(kbState.weights[exerciseId]));
}
function kbPaceForSet(set) {
  return kettlebellPaceFor(kbState.paces, set.exerciseId, kbWeightFor(set.exerciseId));
}

function kettlebellSessionsForWorkout(user, workoutId) {
  return getAllSessionsForDisplay()
    .filter((s) => s.user === user && s.type === "kettlebell" && s.kettlebellWorkoutId === workoutId)
    .sort((a, b) => sessionTimestamp(b) - sessionTimestamp(a));
}

function openKettlebellPreview(workoutId) {
  const workout = kettlebellWorkoutById(workoutId);
  if (!workout) return;
  const profile = getKettlebellProfile(state.currentUser);
  kbState.workout = workout;
  kbState.sets = kettlebellExpandSets(workout);
  kbState.baseWeight = profile.baseWeight;
  kbState.weights = { ...profile.weights };
  kbState.editingWeight = null;
  kbState.paces = profile.paces;
  kbState.nudges = profile.nudges;
  renderKettlebellPreview();
  guardLeaveWorkout(() => showScreen("screen-kettlebell-preview"));
}

function renderKettlebellPreview() {
  const workout = kbState.workout;
  if (!workout) return;
  $("kettlebell-preview-icon").innerHTML = modeIconHTML(`kb-${workout.id}`);
  $("kettlebell-preview-title").textContent = workout.name;
  const usesBell = workout.exercises.some((entry) => !kettlebellExercise(entry.exerciseId).bodyweight);
  $("kettlebell-base-weight").classList.toggle("hidden", !usesBell);
  $("kettlebell-base-weight-value").textContent = `${kbState.baseWeight} lb`;
  const estimate = kettlebellEstimateSeconds(kbState.sets, kbPaceForSet);
  const format = workout.format === "circuit" ? `Circuit × ${workout.rounds}` : workout.rounds > 1 ? `${workout.rounds} sets each` : "One pass";
  const rest = workout.format === "circuit" && workout.roundRestSec !== workout.restSec
    ? `${workout.restSec}s rest, ${workout.roundRestSec}s between rounds`
    : `${workout.restSec}s rest`;
  $("kettlebell-preview-meta").textContent = `${format} · ${rest} · ~${Math.max(1, Math.round(estimate / 60))} min`;
  $("kettlebell-preview-list").innerHTML = workout.exercises.map((entry, index) => {
    const exercise = kettlebellExercise(entry.exerciseId);
    const set = kbState.sets.find((s) => s.exerciseIndex === index);
    const seconds = kettlebellSetDurationSec(set, kbPaceForSet(set));
    const sub = `${kettlebellTargetLabel(set)} · ${set.kind === "reps" ? "~" : ""}${seconds}s${exercise.bells === 2 ? " · 2 bells" : ""}`;
    const weight = kbWeightFor(entry.exerciseId);
    const nudge = Number(kbState.nudges[entry.exerciseId]);
    const nudgeChip = !exercise.bodyweight && Number.isFinite(nudge) && nudge > weight
      ? `<button type="button" class="kb-nudge" data-kb-nudge="${entry.exerciseId}" data-lbs="${nudge}">Try ${nudge} lb?</button>`
      : "";
    // Quiet weight text by default (follows the main bell weight); tapping
    // it opens a small stepper that overrides just this move.
    const overridden = kbHasOverride(entry.exerciseId);
    const editing = kbState.editingWeight === entry.exerciseId;
    const resetBtn = overridden
      ? `<button type="button" class="kb-weight-reset" data-kb-reset="${entry.exerciseId}" aria-label="Use the main bell weight for ${escapeHtml(exercise.name)}">↺</button>`
      : "";
    const weightControl = exercise.bodyweight
      ? `<div class="kb-preview-bw">Bodyweight</div>`
      : editing
        ? `<div class="kb-preview-weight">
            <div class="stepper-row">
              <button type="button" class="stepper-btn" data-kb-weight="${entry.exerciseId}" data-dir="-1" aria-label="Lighter ${escapeHtml(exercise.name)}">−</button>
              <button type="button" class="stepper-value kb-weight-text${overridden ? " is-override" : ""}" data-kb-edit="${entry.exerciseId}">${weight} lb</button>
              <button type="button" class="stepper-btn" data-kb-weight="${entry.exerciseId}" data-dir="1" aria-label="Heavier ${escapeHtml(exercise.name)}">+</button>
            </div>
            ${nudgeChip}
          </div>`
        : `<div class="kb-preview-weight kb-preview-weight-compact">
            <button type="button" class="kb-weight-text${overridden ? " is-override" : ""}" data-kb-edit="${entry.exerciseId}" aria-label="Change weight for ${escapeHtml(exercise.name)}">${weight} lb</button>
            ${resetBtn}
            ${nudgeChip}
          </div>`;
    return `<div class="kb-preview-row">
      <div class="kb-preview-num">${index + 1}</div>
      <div class="kb-preview-copy">
        <div class="kb-preview-name">${escapeHtml(exercise.name)}</div>
        <div class="kb-preview-sub">${escapeHtml(sub)}</div>
      </div>
      ${weightControl}
    </div>`;
  }).join("");
  const history = kettlebellSessionsForWorkout(state.currentUser, workout.id);
  const best = history.reduce((max, s) => Math.max(max, Number(s.kettlebellVolumeLbs) || 0), 0);
  $("kettlebell-preview-best").innerHTML = history.length
    ? `Best: <b>${formatNumber(best)} lb</b> moved · last: ${formatNumber(Number(history[0].kettlebellVolumeLbs) || 0)} lb`
    : "First run — set your weights and go";
}

$("kettlebell-preview-list").addEventListener("click", (e) => {
  const nudge = e.target.closest("[data-kb-nudge]");
  if (nudge) {
    kbState.weights[nudge.dataset.kbNudge] = Number(nudge.dataset.lbs);
    renderKettlebellPreview();
    return;
  }
  const edit = e.target.closest("[data-kb-edit]");
  if (edit) {
    kbState.editingWeight = kbState.editingWeight === edit.dataset.kbEdit ? null : edit.dataset.kbEdit;
    renderKettlebellPreview();
    return;
  }
  const reset = e.target.closest("[data-kb-reset]");
  if (reset) {
    delete kbState.weights[reset.dataset.kbReset];
    renderKettlebellPreview();
    return;
  }
  const btn = e.target.closest("[data-kb-weight]");
  if (!btn) return;
  const id = btn.dataset.kbWeight;
  const next = kettlebellStepWeight(kbWeightFor(id), Number(btn.dataset.dir));
  if (next === kbState.baseWeight) delete kbState.weights[id];
  else kbState.weights[id] = next;
  renderKettlebellPreview();
});

$("kettlebell-base-weight").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-kb-base]");
  if (!btn) return;
  kbState.baseWeight = kettlebellStepWeight(kbState.baseWeight, Number(btn.dataset.kbBase));
  // An override that now matches the main weight is no longer an override.
  for (const [id, lbs] of Object.entries(kbState.weights)) if (lbs === kbState.baseWeight) delete kbState.weights[id];
  renderKettlebellPreview();
});
$("btn-kettlebell-preview-back").addEventListener("click", () => showScreen("screen-explore-modes"));
$("btn-kettlebell-start").addEventListener("click", startKettlebell);

// Shows the exercise's demo clip (if it has one) on the active set, looped
// at the learned pace so one loop matches the boy's own rep tempo. Holds and
// clipless exercises hide the panel.
const KB_CLIP_MIN_RATE = 0.75;
const KB_CLIP_MAX_RATE = 2;
function kbShowClip(set) {
  const panel = $("kettlebell-active-clip");
  const video = panel.querySelector("video");
  const clip = set ? kettlebellExercise(set.exerciseId).clip : null;
  panel.classList.toggle("hidden", !clip);
  if (!clip) {
    video.pause();
    return;
  }
  panel.style.setProperty("--kb-clip-aspect", clip.aspect);
  panel.style.setProperty("--kb-clip-zoom", String(clip.zoom || 1));
  panel.style.setProperty("--kb-clip-origin", clip.origin || "50% 50%");
  panel.style.setProperty("--kb-clip-focus", clip.focus || clip.origin || "50% 50%");
  const theme = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  const src = `${clip.base}-${theme}.mp4`;
  if (video.getAttribute("src") !== src) video.src = src;
  const nativeRepSec = clip.loopSec / (clip.repsPerLoop || 1);
  const rate = set.kind === "hold" ? 1 : nativeRepSec / Math.max(0.1, kbPaceForSet(set));
  video.defaultPlaybackRate = video.playbackRate = Math.min(KB_CLIP_MAX_RATE, Math.max(KB_CLIP_MIN_RATE, rate));
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  video.play().catch(() => {});
}

function kbHideClip() {
  $("kettlebell-active-clip").classList.add("hidden");
  $("kettlebell-active-clip").querySelector("video").pause();
}

function kbShowStage(stage) {
  kbState.stage = stage;
  kbHideClip();
  $("kettlebell-active-stage").classList.toggle("hidden", stage !== "active");
  $("kettlebell-rest-stage").classList.toggle("hidden", stage !== "rest" && stage !== "ready" && stage !== "confirm");
  $("kettlebell-done-stage").classList.toggle("hidden", stage !== "done");
  $("btn-kettlebell-quit").classList.toggle("hidden", stage === "done");
}

function kbStartTimer(seconds) {
  const now = Date.now();
  kbState.stageStartedAt = now;
  kbState.stageSeconds = seconds;
  kbState.stageEndsAt = now + seconds * 1000;
  kbState.lastCueSecond = null;
  kbState.switchCued = false;
  kbState.nextCued = false;
  if (!kbState.intervalId) kbState.intervalId = setInterval(kbTick, 200);
}

function kbStopTimer() {
  if (kbState.intervalId) clearInterval(kbState.intervalId);
  kbState.intervalId = null;
}

function kbSpokenTarget(set) {
  const exercise = kettlebellExercise(set.exerciseId);
  if (set.kind === "hold") return `${exercise.spoken}. Hold it.`;
  if (set.kind === "max") return `${exercise.spoken}. Max reps.`;
  return `${exercise.spoken}. ${numberToWords(set.targetReps)}.`;
}

function kbNextUpLine(set) {
  const roundPrefix = kbState.workout.format === "circuit" && kbState.workout.rounds > 1 && set.exerciseIndex === 0
    ? `Round ${numberToWords(set.round)}. ` : "";
  return `Next up. ${roundPrefix}${kbSpokenTarget(set)}`;
}

function kbRoundLabel(set) {
  const workout = kbState.workout;
  const position = `Set ${kbState.sets.indexOf(set) + 1} of ${kbState.sets.length}`;
  return workout.format === "circuit" && workout.rounds > 1 ? `Round ${set.round} of ${workout.rounds} · ${position}` : position;
}

function kbNextLabel(set) {
  const exercise = kettlebellExercise(set.exerciseId);
  const weight = kbWeightFor(set.exerciseId);
  return `Next: ${exercise.name} · ${kettlebellTargetLabel(set)}${weight ? ` · ${weight} lb` : ""}`;
}

async function startKettlebell() {
  if (!kbState.workout) return;
  if (soundIsEnabled()) unlockVoice();
  // Wake lock before any countdown starts (see CLAUDE.md's startX() ordering
  // note) — the screen dimming mid-rest would stall the timers' UI.
  await acquireWakeLock();
  const profile = getKettlebellProfile(state.currentUser);
  profile.baseWeight = kbState.baseWeight;
  for (const entry of kbState.workout.exercises) delete profile.weights[entry.exerciseId];
  profile.weights = { ...profile.weights, ...kbState.weights };
  saveKettlebellProfile(state.currentUser, profile);
  kbState.log = [];
  kbState.index = 0;
  kbState.startedAt = new Date();
  state.kettlebellActive = true;
  showScreen("screen-kettlebell-workout");
  kbEnterReady();
}

// Lead-in before the first set: time to pick up the bell. Same screen as
// rest, minus the rep stepper.
function kbEnterReady() {
  const next = kbState.sets[0];
  kbShowStage("ready");
  $("kettlebell-rest-stage").querySelector(".workout-eyebrow").textContent = "Get ready";
  $("kettlebell-rest-done-name").textContent = "";
  $("kettlebell-rest-reps").classList.add("hidden");
  $("kettlebell-rest-hold").classList.add("hidden");
  $("kettlebell-rest-next").textContent = kbNextLabel(next);
  $("kettlebell-rest-next").classList.remove("hidden");
  $("kettlebell-rest-timer").classList.remove("hidden");
  $("btn-kettlebell-ready").textContent = "Start now";
  $("btn-kettlebell-ready").setAttribute("aria-label", "Start now");
  kbStartTimer(KETTLEBELL_GET_READY_SECONDS);
  kbState.nextCued = true;
  speak(`Get ready. ${kbNextUpLine(next)}`);
  kbRenderTimer();
}

function kbEnterActive() {
  const set = kbState.sets[kbState.index];
  const exercise = kettlebellExercise(set.exerciseId);
  const weight = kbWeightFor(set.exerciseId);
  kbShowStage("active");
  $("kettlebell-active-round").textContent = kbRoundLabel(set);
  $("kettlebell-active-name").textContent = exercise.name;
  $("kettlebell-active-target").textContent = `${kettlebellTargetLabel(set)}${weight ? ` · ${weight} lb${exercise.bells === 2 ? " ×2" : ""}` : ""}`;
  $("kettlebell-active-cue").textContent = set.perSide ? "Switch sides at halfway" : "";
  kbShowClip(set);
  $("btn-kettlebell-done-set").textContent = set.kind === "hold" ? "Done holding" : "Done";
  kbStartTimer(kettlebellSetDurationSec(set, kbPaceForSet(set)));
  speak("Go");
  kbRenderTimer();
}

function kbCompleteActive(timedOut) {
  if (kbState.stage !== "active") return;
  const set = kbState.sets[kbState.index];
  const elapsedSec = Math.min(kbState.stageSeconds, Math.max(1, Math.round((Date.now() - kbState.stageStartedAt) / 1000)));
  const pace = kbPaceForSet(set);
  const suggested = kettlebellSuggestedReps(set, pace);
  kbState.log.push({
    exerciseId: set.exerciseId,
    round: set.round,
    kind: set.kind,
    targetReps: set.targetReps,
    suggestedReps: suggested,
    // Stopped early on a Max window → scale the estimate to the time used.
    actualReps: set.kind === "hold" ? null : set.kind === "max" && !timedOut ? Math.max(0, Math.round(elapsedSec / pace)) : suggested,
    weightLbs: kbWeightFor(set.exerciseId),
    elapsedSec,
    timedOut,
  });
  if (kbState.index >= kbState.sets.length - 1) kbEnterRest(0);
  else kbEnterRest(set.restAfterSec);
}

// Rest (or the final confirm when seconds === 0): correct the just-finished
// set's reps while the next set is previewed.
function kbEnterRest(seconds) {
  const last = kbState.log.at(-1);
  const final = seconds <= 0;
  const next = final ? null : kbState.sets[kbState.index + 1];
  kbShowStage(final ? "confirm" : "rest");
  $("kettlebell-rest-stage").querySelector(".workout-eyebrow").textContent = final ? "Last set done" : "Rest";
  $("kettlebell-rest-done-name").textContent = kettlebellExercise(last.exerciseId).name;
  const isHold = last.kind === "hold";
  $("kettlebell-rest-reps").classList.toggle("hidden", isHold);
  $("kettlebell-rest-hold").classList.toggle("hidden", !isHold);
  $("kettlebell-rest-hold").textContent = isHold ? `Held ${kettlebellFormatClock(last.elapsedSec)}` : "";
  $("kettlebell-reps-value").textContent = String(last.actualReps ?? 0);
  $("kettlebell-rest-next").textContent = next ? kbNextLabel(next) : "";
  $("kettlebell-rest-next").classList.toggle("hidden", !next);
  $("kettlebell-rest-timer").classList.toggle("hidden", final);
  $("btn-kettlebell-ready").textContent = final ? "Finish workout" : "Ready";
  $("btn-kettlebell-ready").setAttribute("aria-label", final ? "Finish workout" : "Ready for next set");
  if (final) {
    kbStopTimer();
    return;
  }
  kbStartTimer(seconds);
  if (seconds <= KETTLEBELL_NEXT_CUE_SECONDS) {
    kbState.nextCued = true;
    speak(`Rest. ${kbNextUpLine(next)}`);
  } else {
    speak("Rest");
  }
  kbRenderTimer();
}

function kbAdjustReps(delta) {
  if (!["rest", "confirm"].includes(kbState.stage)) return;
  const last = kbState.log.at(-1);
  if (!last || last.kind === "hold") return;
  last.actualReps = Math.max(0, Math.min(999, (last.actualReps || 0) + delta));
  $("kettlebell-reps-value").textContent = String(last.actualReps);
}

// Commits the confirmed reps of the set that just finished into the pace
// model (only once the boy has had his chance to correct them).
function kbLearnFromLastSet() {
  const last = kbState.log.at(-1);
  if (!last || last.learned) return;
  last.learned = true;
  kbState.paces = kettlebellUpdatePace(kbState.paces, last);
}

function kbAdvance() {
  if (kbState.stage === "ready") {
    kbEnterActive();
    return;
  }
  if (kbState.stage === "confirm") {
    finishKettlebell();
    return;
  }
  if (kbState.stage !== "rest") return;
  kbLearnFromLastSet();
  kbState.index += 1;
  kbEnterActive();
}

function kbRenderTimer() {
  const remaining = Math.max(0, (kbState.stageEndsAt - Date.now()) / 1000);
  const text = kettlebellFormatClock(remaining);
  if (kbState.stage === "active") $("kettlebell-active-timer").textContent = text;
  else $("kettlebell-rest-timer").textContent = text;
}

function kbTick() {
  if (!["ready", "active", "rest"].includes(kbState.stage)) return;
  const now = Date.now();
  kbRenderTimer();
  const remainingSec = Math.ceil((kbState.stageEndsAt - now) / 1000);
  if (now >= kbState.stageEndsAt) {
    if (kbState.stage === "active") kbCompleteActive(true);
    else kbAdvance();
    return;
  }
  if (remainingSec === kbState.lastCueSecond) return;
  kbState.lastCueSecond = remainingSec;
  if (remainingSec >= 1 && remainingSec <= 3 && kbState.stageSeconds > 3) countdownBeep(kbState, `${kbState.stage}:${kbState.stageStartedAt}:${remainingSec}`);
  if (kbState.stage === "active") {
    const set = kbState.sets[kbState.index];
    if (set.perSide && !kbState.switchCued && now - kbState.stageStartedAt >= kbState.stageSeconds * 500) {
      kbState.switchCued = true;
      $("kettlebell-active-cue").textContent = "Switch sides!";
      speak("Switch sides");
      return;
    }
  }
  if (kbState.stage === "rest" && !kbState.nextCued && remainingSec <= KETTLEBELL_NEXT_CUE_SECONDS) {
    kbState.nextCued = true;
    speak(kbNextUpLine(kbState.sets[kbState.index + 1]));
    return;
  }
  if (remainingSec >= 1 && remainingSec <= 3) speak(numberToWords(remainingSec));
}

function stopKettlebellHard() {
  kbStopTimer();
  releaseWakeLock();
  state.kettlebellActive = false;
  kbState.stage = "idle";
  kbShowStage("idle");
  setChromeMinimized(false);
}

$("btn-kettlebell-done-set").addEventListener("click", () => kbCompleteActive(false));
$("btn-kettlebell-ready").addEventListener("click", kbAdvance);
$("btn-kettlebell-reps-minus").addEventListener("click", () => kbAdjustReps(-1));
$("btn-kettlebell-reps-plus").addEventListener("click", () => kbAdjustReps(1));
$("btn-kettlebell-quit").addEventListener("click", () => {
  if (!state.kettlebellActive) return;
  const hasSets = kbState.log.length > 0;
  const ok = confirm(hasSets ? "End the workout now? Your finished sets will be saved." : "End the workout now? Nothing has been logged yet.");
  if (!ok) return;
  if (hasSets) finishKettlebell();
  else stopKettlebellHard();
});
$("btn-kettlebell-done-home").addEventListener("click", () => {
  kbShowStage("idle");
  selectLeaderboardMode("kettlebell");
  goToDashboard("mine");
});

async function finishKettlebell() {
  kbLearnFromLastSet();
  kbStopTimer();
  await releaseWakeLock();
  state.kettlebellActive = false;
  setChromeMinimized(false);

  const workout = kbState.workout;
  const log = kbState.log.map(({ learned, timedOut, ...set }) => set);
  const previous = kettlebellSessionsForWorkout(state.currentUser, workout.id);

  // Persist what this run taught: paces, and "+5 lb next time" nudges for
  // exercises where every set hit its target (cleared for the ones that didn't).
  const profile = getKettlebellProfile(state.currentUser);
  profile.paces = kbState.paces;
  const nudges = kettlebellNudges(log);
  const nextNudges = { ...profile.nudges };
  for (const entry of workout.exercises) delete nextNudges[entry.exerciseId];
  profile.nudges = { ...nextNudges, ...nudges };
  saveKettlebellProfile(state.currentUser, profile);

  const totals = kettlebellTotals(log);
  kbShowStage("done");
  $("kettlebell-sync-status").textContent = "";
  if (totals.reps <= 0) {
    $("kettlebell-done-volume").textContent = "0";
    $("kettlebell-done-meta").textContent = "No reps logged, so nothing was saved.";
    $("kettlebell-done-pb").classList.add("hidden");
    $("kettlebell-done-table").innerHTML = "";
    return;
  }

  const finishedAt = new Date();
  const session = {
    id: uuid(),
    user: state.currentUser,
    timestamp: finishedAt.toISOString(),
    avatar: state.currentAvatar,
    startedAt: kbState.startedAt ? kbState.startedAt.toISOString() : undefined,
    // No location: self-reported reps stay out of Roadtrip territory totals,
    // same as they stay out of every other rep total.
    ...kettlebellBuildSession({ workout, setLog: log, startedAt: kbState.startedAt, finishedAt }),
  };
  const cached = getCachedData();
  cached.sessions.push(session);
  cacheData(cached);
  state.lastSessionType = "kettlebell";

  renderKettlebellDone(session, log, previous);
  launchConfetti("kettlebell-confetti", KETTLEBELL_EMOJI);
  speak(totals.volumeLbs > 0 ? KETTLEBELL_FINISH_LINE(numberToWords(totals.volumeLbs)) : KETTLEBELL_FINISH_NO_WEIGHT_LINE);

  try {
    await commitSession(session);
  } catch (e) {
    enqueueSession(session);
    $("kettlebell-sync-status").textContent = "Saved on this device — will sync automatically when back online.";
  }
}

function renderKettlebellDone(session, log, previous) {
  const volume = session.kettlebellVolumeLbs;
  const hasVolume = volume > 0;
  $("kettlebell-done-volume").textContent = hasVolume ? formatNumber(volume) : formatNumber(session.count);
  $("kettlebell-done-volume-label").textContent = hasVolume ? "lb moved" : "reps";
  const bestBefore = previous.reduce((max, s) => Math.max(max, Number(s.kettlebellVolumeLbs) || 0), 0);
  $("kettlebell-done-pb").classList.toggle("hidden", !(previous.length && hasVolume && volume > bestBefore));
  $("kettlebell-done-meta").textContent = `${kbState.workout.name} · ${formatNumber(session.count)} reps · ${formatDuration(session.kettlebellDurationSeconds * 1000)}`;
  const prevRows = previous.length ? kettlebellExerciseRollup(kettlebellDecodeSets(previous[0].kettlebellSets)) : [];
  $("kettlebell-done-table").innerHTML = kettlebellExerciseRollup(log).map((row) => {
    const exercise = kettlebellExercise(row.exerciseId);
    const prev = prevRows.find((r) => r.exerciseId === row.exerciseId);
    const stat = row.kind === "hold" ? kettlebellFormatClock(row.holdSec) : `${row.reps} reps`;
    const weight = row.weightLbs ? ` · ${row.weightLbs} lb${exercise.bells === 2 ? " ×2" : ""}` : "";
    let delta = "";
    let direction = "";
    if (prev) {
      const weightDiff = row.weightLbs - prev.weightLbs;
      const diff = weightDiff !== 0 ? weightDiff : row.kind === "hold" ? row.holdSec - prev.holdSec : row.reps - prev.reps;
      const unit = weightDiff !== 0 ? " lb" : row.kind === "hold" ? "s" : "";
      if (diff !== 0) {
        direction = diff > 0 ? "up" : "down";
        delta = `${diff > 0 ? "▲" : "▼"}${Math.abs(diff)}${unit}`;
      } else {
        delta = "=";
      }
    }
    return `<div class="kb-done-row">
      <div><div class="kb-done-name">${escapeHtml(exercise.name)}</div><div class="kb-preview-sub">${row.sets} set${row.sets === 1 ? "" : "s"}${escapeHtml(weight)}</div></div>
      <div class="kb-done-stat">${stat}</div>
      <div class="kb-done-delta ${direction}">${delta}</div>
    </div>`;
  }).join("");
}

// ------------------- Stretches (docs/stretch-mode-plan.md) -------------------
// Guided stretch routines: routine detail (per-stretch time −/+ and swaps,
// saved per user per routine) → player (get-ready → hold → switch sides →
// hold, ring countdown, voice + chime) → logged session (count = seconds
// actually held). Pure rules live in modes/stretch-routines.js; the drawn
// demo figures in modes/stretch-figures.js.

const STRETCH_EMOJI = ["🧘", "🌿", "✨", "🙆"];
const STRETCH_SWAP_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4 3.5 7.5 7 11"/><path d="M3.5 7.5H17a3.5 3.5 0 0 1 3.5 3.5"/><path d="m17 20 3.5-3.5L17 13"/><path d="M20.5 16.5H7A3.5 3.5 0 0 1 3.5 13"/></svg>';

const stState = {
  routine: null,
  items: [],
  timeline: [],
  index: 0,
  stage: "idle", // "run" | "done"
  stepEndsAt: 0,
  stepStartedAt: 0,
  creditedUntil: 0,
  paused: false,
  pausedAt: 0,
  heldByItem: [],
  startedAt: null,
  intervalId: null,
  shownFigure: "",
  swapIndex: null,
};

// Small picture of a stretch for lists: a still from its demo clip once the
// clip exists (assets/stretch/stills/, made by scripts/stretch-stills.js),
// otherwise the drawn figure.
function stretchThumbHTML(id) {
  if (stretchById(id)?.clip) {
    const theme = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    return `<img src="assets/stretch/stills/${id}-${theme}.webp?v=2" alt="" loading="lazy" decoding="async">`;
  }
  return stretchFigureSvg(id, { still: true });
}

function getStretchEdits() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS.stretchRoutines) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch (e) {
    return {};
  }
}

function saveStretchItems(routine, items) {
  const all = getStretchEdits();
  const mine = { ...(all[state.currentUser] || {}) };
  if (stretchItemsCustomized(routine, items)) mine[routine.id] = { items };
  else delete mine[routine.id];
  all[state.currentUser] = mine;
  try { localStorage.setItem(LS.stretchRoutines, JSON.stringify(all)); } catch (e) { /* best effort */ }
}

function stretchSessionsForRoutine(user, routineId) {
  return (getCachedData().sessions || [])
    .filter((s) => s.user === user && s.type === "stretch" && s.stretchRoutineId === routineId)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

function openStretchPreview(routineId) {
  const routine = stretchRoutineById(routineId);
  if (!routine) return;
  stState.routine = routine;
  stState.items = stretchRoutineItems(routine, getStretchEdits()[state.currentUser]?.[routine.id]);
  renderStretchPreview();
  guardLeaveWorkout(() => showScreen("screen-stretch-preview"));
}

function renderStretchPreview() {
  const { routine, items } = stState;
  if (!routine) return;
  const totals = stretchTotals(items);
  $("stretch-preview-icon").innerHTML = modeIconHTML(`st-${routine.id}`);
  $("stretch-preview-title").textContent = routine.name;
  $("stretch-preview-meta").textContent = `~${totals.minutes} min · ${items.length} stretches · ${stretchFormatClock(totals.holdSec)} of holds`;
  $("stretch-preview-list").innerHTML = items.map((entry, index) => {
    const stretch = stretchById(entry.stretchId);
    const preset = routine.items[index];
    const changedTime = !preset || preset.sec !== entry.sec;
    return `<div class="st-row">
      <div class="st-thumb" aria-hidden="true">${stretchThumbHTML(entry.stretchId)}</div>
      <div class="st-row-copy">
        <div class="st-row-name">${escapeHtml(stretch.name)}</div>
        <div class="st-row-sub">${escapeHtml(stretch.area)} · <span class="st-row-time${changedTime ? " is-override" : ""}">${escapeHtml(stretchTimeLabel(entry))}</span></div>
      </div>
      <div class="st-row-actions">
        <button type="button" class="stepper-btn" data-st-time="${index}" data-dir="-1" aria-label="Shorter ${escapeHtml(stretch.name)}"${entry.sec <= STRETCH_MIN_SEC ? " disabled" : ""}>−</button>
        <button type="button" class="stepper-btn" data-st-time="${index}" data-dir="1" aria-label="Longer ${escapeHtml(stretch.name)}"${entry.sec >= STRETCH_MAX_SEC ? " disabled" : ""}>+</button>
        <button type="button" class="st-swap-btn" data-st-swap="${index}" aria-label="Swap ${escapeHtml(stretch.name)}">${STRETCH_SWAP_ICON}</button>
      </div>
    </div>`;
  }).join("");
  $("btn-stretch-reset").classList.toggle("hidden", !stretchItemsCustomized(routine, items));
  const history = stretchSessionsForRoutine(state.currentUser, routine.id);
  $("stretch-preview-best").innerHTML = history.length
    ? `Done <b>${history.length}×</b> · last: ${formatDuration((Number(history[0].count) || 0) * 1000)} stretched`
    : "";
}

$("stretch-preview-list").addEventListener("click", (e) => {
  const timeBtn = e.target.closest("[data-st-time]");
  if (timeBtn) {
    const index = Number(timeBtn.dataset.stTime);
    const entry = stState.items[index];
    if (!entry) return;
    stState.items = stState.items.map((item, i) => (i === index ? { ...item, sec: stretchStepSec(item.sec, Number(timeBtn.dataset.dir)) } : item));
    saveStretchItems(stState.routine, stState.items);
    renderStretchPreview();
    return;
  }
  const swapBtn = e.target.closest("[data-st-swap]");
  if (swapBtn) openStretchSwap(Number(swapBtn.dataset.stSwap));
});

function openStretchSwap(index) {
  const current = stState.items[index];
  if (!current) return;
  stState.swapIndex = index;
  const inRoutine = new Set(stState.items.map((entry) => entry.stretchId));
  $("stretch-swap-title").textContent = `Swap ${stretchById(current.stretchId).name}`;
  $("stretch-swap-list").innerHTML = Object.entries(STRETCHES).map(([id, stretch]) => {
    const isCurrent = id === current.stretchId;
    const tag = isCurrent ? "Current" : inRoutine.has(id) ? "In routine" : stretch.sides === 2 ? "Both sides" : "";
    return `<button type="button" class="st-swap-option${isCurrent ? " is-current" : ""}" data-st-pick="${id}"${isCurrent ? " disabled" : ""}>
      <span class="st-thumb" aria-hidden="true">${stretchThumbHTML(id)}</span>
      <span class="st-row-copy"><span class="st-row-name">${escapeHtml(stretch.name)}</span><span class="st-row-sub" style="display:block">${escapeHtml(stretch.area)}</span></span>
      <span class="st-swap-tag">${tag}</span>
    </button>`;
  }).join("");
  $("stretch-swap-sheet").classList.remove("hidden");
}

function closeStretchSwap() {
  $("stretch-swap-sheet").classList.add("hidden");
  stState.swapIndex = null;
}

$("stretch-swap-sheet").addEventListener("click", (e) => {
  if (e.target.closest("[data-st-close]")) {
    closeStretchSwap();
    return;
  }
  const pick = e.target.closest("[data-st-pick]");
  if (!pick || pick.disabled || stState.swapIndex == null) return;
  const index = stState.swapIndex;
  stState.items = stState.items.map((item, i) => (i === index ? { ...item, stretchId: pick.dataset.stPick } : item));
  saveStretchItems(stState.routine, stState.items);
  closeStretchSwap();
  renderStretchPreview();
});

$("btn-stretch-reset").addEventListener("click", () => {
  if (!stState.routine) return;
  stState.items = stState.routine.items.map((entry) => ({ ...entry }));
  saveStretchItems(stState.routine, stState.items);
  renderStretchPreview();
});
$("btn-stretch-preview-back").addEventListener("click", () => showScreen("screen-explore-modes"));
$("btn-stretch-start").addEventListener("click", startStretch);

async function startStretch() {
  if (!stState.routine || !stState.items.length) return;
  if (soundIsEnabled()) unlockVoice();
  // Wake lock before the first countdown (see CLAUDE.md's startX() ordering
  // note) — a dimmed screen mid-hold would stall the player.
  await acquireWakeLock();
  stState.timeline = stretchTimeline(stState.items);
  stState.heldByItem = stState.items.map(() => 0);
  stState.startedAt = new Date();
  stState.paused = false;
  stState.stage = "run";
  stState.shownFigure = "";
  state.stretchActive = true;
  stShowStage("run");
  showScreen("screen-stretch-workout");
  stEnterStep(0, Date.now());
  if (!stState.intervalId) stState.intervalId = setInterval(stTick, 200);
}

function stShowStage(stage) {
  $("stretch-play-stage").classList.toggle("hidden", stage !== "run");
  $("stretch-done-stage").classList.toggle("hidden", stage !== "done");
  $("btn-stretch-quit").classList.toggle("hidden", stage !== "run");
  if (stage !== "run") stHideClip();
}

function stStopTimer() {
  if (stState.intervalId) clearInterval(stState.intervalId);
  stState.intervalId = null;
}

// A stretch with a `clip` ("portrait" / "landscape") plays its themed video
// instead of the drawn figure (assets/stretch/<id>-<theme>.mp4, mirrored for
// side two); the panel takes the clip's shape.
function stShowDemo(step) {
  const stretch = stretchById(step.stretchId);
  const mirror = step.side === "second";
  const key = `${step.stretchId}:${mirror}`;
  const clipPanel = $("stretch-demo-clip");
  const figure = $("stretch-demo-figure");
  const aspect = stretch.clip ? (stretch.clip === "portrait" ? 3 / 4 : 4 / 3) : stretchDemoAspect(step.stretchId);
  $("stretch-demo").classList.toggle("is-portrait", aspect < 1);
  if (stretch.clip) {
    const video = clipPanel.querySelector("video");
    const theme = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    const src = `assets/stretch/${step.stretchId}-${theme}.mp4`;
    if (video.getAttribute("src") !== src) video.src = src;
    clipPanel.classList.toggle("st-mirror", mirror);
    clipPanel.classList.remove("hidden");
    figure.classList.add("hidden");
    if (!stState.paused && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) video.play().catch(() => {});
    stState.shownFigure = key;
    return;
  }
  stHideClip();
  figure.classList.remove("hidden");
  if (stState.shownFigure === key) return;
  stState.shownFigure = key;
  const still = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  figure.innerHTML = stretchFigureSvg(step.stretchId, { still, title: stretch.name, aspect: aspect < 1 ? 3 / 4 : 4 / 3, margin: 1.22 });
  figure.classList.toggle("st-mirror", mirror);
  if (stState.paused) figure.querySelector("svg")?.pauseAnimations?.();
}

function stHideClip() {
  const clipPanel = $("stretch-demo-clip");
  clipPanel.classList.add("hidden");
  clipPanel.querySelector("video").pause();
}

function stEnterStep(index, startAt) {
  stState.index = index;
  const step = stState.timeline[index];
  stState.stepStartedAt = startAt;
  stState.stepEndsAt = startAt + step.sec * 1000;
  stState.creditedUntil = startAt;
  const stretch = stretchById(step.stretchId);
  const itemCount = stState.items.length;
  const twoSided = stretch.sides === 2;
  const stage = $("stretch-play-stage");
  stage.classList.toggle("is-ready", step.kind === "ready");
  stage.classList.toggle("is-switch", step.kind === "switch");
  $("stretch-play-position").textContent = `Stretch ${step.itemIndex + 1} of ${itemCount}`;
  $("stretch-play-name").textContent = stretch.name;
  $("stretch-play-side").textContent = twoSided ? `Side ${step.side === "second" ? 2 : 1} of 2` : stretch.area;
  $("stretch-play-cue").textContent = step.kind === "ready" ? "Get into position" : step.kind === "switch" ? "Switch sides" : stretch.cue;
  const nextEntry = stState.items[step.itemIndex + 1];
  $("stretch-play-next").textContent = nextEntry ? `Next: ${stretchById(nextEntry.stretchId).name} · ${stretchTimeLabel(nextEntry)}` : "Last stretch";
  stShowDemo(step);
  // Speak only for steps entered live, not ones skipped past while the app
  // was in the background.
  if (Date.now() - startAt < 1500) {
    if (step.kind === "ready") speakZen(step.itemIndex === itemCount - 1 && itemCount > 1 ? `Last one. ${stretch.spoken}` : stretch.spoken);
    else if (step.kind === "switch") speakZen("Switch sides");
  }
  stRender();
}

function stRender() {
  const step = stState.timeline[stState.index];
  if (!step) return;
  const now = stState.paused ? stState.pausedAt : Date.now();
  const remaining = Math.max(0, (stState.stepEndsAt - now) / 1000);
  $("stretch-play-timer").textContent = stretchFormatClock(remaining);
}

function stCreditHold(now) {
  const step = stState.timeline[stState.index];
  if (!step || step.kind !== "hold") return;
  const until = Math.min(now, stState.stepEndsAt);
  if (until > stState.creditedUntil) {
    stState.heldByItem[step.itemIndex] += (until - stState.creditedUntil) / 1000;
    stState.creditedUntil = until;
  }
}

// Beep once per second for the last 3 seconds of a countdown. `key` names the
// countdown instance + second, so each beep plays once even though ticks
// run several times a second.
function countdownBeep(owner, key) {
  if (owner.lastBeepKey === key) return;
  owner.lastBeepKey = key;
  if (soundIsEnabled()) playCountdownBeep();
}

function stTick() {
  if (stState.stage !== "run" || stState.paused) return;
  const now = Date.now();
  // Catch up step by step (a backgrounded tab can miss several).
  for (let guard = 0; guard < 200; guard += 1) {
    stCreditHold(now);
    if (now < stState.stepEndsAt) break;
    const step = stState.timeline[stState.index];
    const live = now - stState.stepEndsAt < 1500;
    if (step.kind === "hold" && live && soundIsEnabled()) playStretchChime();
    if (stState.index >= stState.timeline.length - 1) {
      finishStretch();
      return;
    }
    stEnterStep(stState.index + 1, stState.stepEndsAt);
  }
  // Beep at 3, 2, 1 seconds left on every step (a hold's chime marks 0).
  const step = stState.timeline[stState.index];
  const secondsLeft = Math.ceil((stState.stepEndsAt - now) / 1000);
  if (step && step.sec > 3 && secondsLeft >= 1 && secondsLeft <= 3) countdownBeep(stState, `${stState.index}:${stState.stepStartedAt}:${secondsLeft}`);
  stRender();
}

function stSetPaused(paused) {
  if (stState.stage !== "run" || stState.paused === paused) return;
  const now = Date.now();
  if (paused) {
    stCreditHold(now);
    stState.pausedAt = now;
  } else {
    const shift = now - stState.pausedAt;
    stState.stepEndsAt += shift;
    stState.stepStartedAt += shift;
    stState.creditedUntil = now;
  }
  stState.paused = paused;
  $("stretch-play-stage").classList.toggle("is-paused", paused);
  $("btn-stretch-pause").setAttribute("aria-label", paused ? "Resume" : "Pause");
  const svg = $("stretch-demo-figure").querySelector("svg");
  if (paused) svg?.pauseAnimations?.(); else svg?.unpauseAnimations?.();
  const video = $("stretch-demo-clip").querySelector("video");
  if (paused) video.pause(); else if (!$("stretch-demo-clip").classList.contains("hidden")) video.play().catch(() => {});
  stRender();
}

// Prev restarts the current stretch, or (if it only just started) goes back
// one; Next jumps to the next stretch's get-ready, or finishes after the last.
function stJump(dir) {
  if (stState.stage !== "run") return;
  const now = Date.now();
  if (!stState.paused) stCreditHold(now);
  const step = stState.timeline[stState.index];
  let targetItem = step.itemIndex + dir;
  if (dir < 0) {
    const itemStart = stState.timeline.findIndex((s) => s.itemIndex === step.itemIndex);
    const intoItem = stState.index > itemStart || now - stState.stepStartedAt > 3000;
    if (intoItem) targetItem = step.itemIndex;
  }
  if (targetItem >= stState.items.length) {
    finishStretch();
    return;
  }
  targetItem = Math.max(0, targetItem);
  const wasPaused = stState.paused;
  if (wasPaused) stSetPaused(false);
  stEnterStep(stState.timeline.findIndex((s) => s.itemIndex === targetItem), Date.now());
}

$("btn-stretch-pause").addEventListener("click", () => stSetPaused(!stState.paused));
$("btn-stretch-prev").addEventListener("click", () => stJump(-1));
$("btn-stretch-next").addEventListener("click", () => stJump(1));

function stretchHeldSeconds() {
  return stState.heldByItem.reduce((sum, sec) => sum + Math.round(sec || 0), 0);
}

function stopStretchHard() {
  stStopTimer();
  releaseWakeLock();
  state.stretchActive = false;
  stState.stage = "idle";
  stState.paused = false;
  $("stretch-play-stage").classList.remove("is-paused");
  stShowStage("idle");
  setChromeMinimized(false);
}

$("btn-stretch-quit").addEventListener("click", () => {
  if (!state.stretchActive) return;
  const held = stretchHeldSeconds();
  const ok = confirm(held > 0 ? "End stretching now? The time you've held so far will be saved." : "End stretching now? Nothing has been logged yet.");
  if (!ok) return;
  if (held > 0) finishStretch();
  else stopStretchHard();
});

$("btn-stretch-done-home").addEventListener("click", () => {
  stShowStage("idle");
  selectLeaderboardMode("stretches");
  goToDashboard("mine");
});

async function finishStretch() {
  if (stState.stage !== "run") return;
  if (!stState.paused) stCreditHold(Date.now());
  stStopTimer();
  stState.stage = "done";
  stState.paused = false;
  $("stretch-play-stage").classList.remove("is-paused");
  await releaseWakeLock();
  state.stretchActive = false;
  setChromeMinimized(false);

  const { routine, items } = stState;
  const finishedAt = new Date();
  const built = stretchBuildSession({ routine, items, heldByItem: stState.heldByItem, startedAt: stState.startedAt, finishedAt });
  stShowStage("done");
  $("stretch-sync-status").textContent = "";
  $("stretch-done-total").textContent = stretchFormatClock(built.count);
  $("stretch-done-meta").textContent = `${routine.name} · ${built.stretchItems.length} of ${items.length} stretches · ${formatDuration(built.stretchDurationSeconds * 1000)} total`;
  $("stretch-done-table").innerHTML = items.map((entry, i) => {
    const stretch = stretchById(entry.stretchId);
    const held = Math.round(stState.heldByItem[i] || 0);
    const target = entry.sec * (stretch.sides === 2 ? 2 : 1);
    return `<div class="kb-done-row">
      <div><div class="kb-done-name">${escapeHtml(stretch.name)}</div><div class="kb-preview-sub">${escapeHtml(stretchTimeLabel(entry))}</div></div>
      <div class="kb-done-stat">${held ? stretchFormatClock(held) : "—"}</div>
      <div class="kb-done-delta ${held >= target ? "up" : ""}">${held >= target ? "✓" : held ? "part" : "skip"}</div>
    </div>`;
  }).join("");
  if (built.count <= 0) {
    $("stretch-done-meta").textContent = "No stretch time logged, so nothing was saved.";
    return;
  }
  const session = {
    id: uuid(),
    user: state.currentUser,
    timestamp: finishedAt.toISOString(),
    avatar: state.currentAvatar,
    startedAt: stState.startedAt ? stState.startedAt.toISOString() : undefined,
    // No location: stretches stay out of Roadtrip, like planks.
    ...built,
  };
  const cached = getCachedData();
  cached.sessions.push(session);
  cacheData(cached);
  state.lastSessionType = "stretch";
  launchConfetti("stretch-confetti", STRETCH_EMOJI);
  speakZen(STRETCH_FINISH_LINE);
  try {
    await commitSession(session);
  } catch (e) {
    enqueueSession(session);
    $("stretch-sync-status").textContent = "Saved on this device — will sync automatically when back online.";
  }
}

// ------------------- Recap -------------------

const RECAP_PALETTE_CLASSES = ["recap-week", "recap-month", "recap-quarter", "recap-year"];

// Recap pop-ups are opt-in per tier (Settings → Preferences → Recaps).
// Every tier is still marked seen when it comes due, so switching one on
// later never dumps a backlog of old recaps.
const recapOptKey = (tier) => `bpb-recap-opt-${tier}`;
function recapOptedIn(tier) {
  return localStorage.getItem(recapOptKey(tier)) === "1";
}

const recapStorage = {
  getItem: (key) => localStorage.getItem(`bpb-${key}`),
  setItem: (key, value) => localStorage.setItem(`bpb-${key}`, value),
};

function recapValueDisplay(value, unit) {
  return unit === "seconds" ? formatDuration(value * 1000) : formatNumber(value);
}

// City coordinates never change once resolved, so this cache never expires —
// it just grows as new cities get logged in Roadtrip. Used only by the group
// monthly recap's miles-from-Houston tile (see computeGroupMilesLogged).
// v2: v1 geocoded by "City, CC" alone, which put same-named cities in the
// wrong state (Arlington, VA → Arlington, TX), so those entries are dropped.
const CITY_COORDS_CACHE_KEY = "bpb-cityCoords-v2";
try { localStorage.removeItem("bpb-cityCoords"); } catch (e) { /* storage unavailable */ }

// City ids carry the state ("city:us:virginia:arlington" — see the Worker's
// territoryId), which the search needs to tell same-named cities apart.
function cityGeocodeQuery(territory) {
  const stateSlug = String(territory.id || "").split(":")[2] || "";
  const state = stateSlug && stateSlug !== "unknown" ? stateSlug.replace(/-/g, " ") : "";
  return [territory.name, state, territory.parent].filter(Boolean).join(", ");
}

function loadCityCoordsCache() {
  try {
    return JSON.parse(localStorage.getItem(CITY_COORDS_CACHE_KEY) || "{}");
  } catch (e) {
    return {};
  }
}

function saveCityCoordsCache(cache) {
  try {
    localStorage.setItem(CITY_COORDS_CACHE_KEY, JSON.stringify(cache));
  } catch (e) {
    // storage full/unavailable — cache just won't persist this run
  }
}

// Best-effort: a city that fails to resolve (offline, rate-limited, unknown
// to Geoapify) is simply left out of the map rather than blocking the rest
// of the recap — computeGroupMilesLogged treats a missing entry as "not
// counted yet," never as an error.
async function resolveCityCoords(territories) {
  const cache = loadCityCoordsCache();
  let changed = false;
  for (const territory of territories) {
    if (territory.name.trim().toLowerCase() === "houston") continue;
    if (cache[territory.id]) continue;
    try {
      const coords = await workerGeocodeCity(cityGeocodeQuery(territory));
      if (Number.isFinite(coords?.lat) && Number.isFinite(coords?.lon)) {
        cache[territory.id] = { lat: coords.lat, lon: coords.lon };
        changed = true;
      }
    } catch (e) {
      // offline/unreachable/unresolved — leave this city out for now
    }
  }
  if (changed) saveCityCoordsCache(cache);
  return cache;
}

// Gated the same way checkAndQueueRecaps gates each personal tier (mark the
// completed month's boundary seen the first time it's checked, shown or
// not) but behind ONE shared key, since this card is identical for every
// viewer rather than per-user. Returns true when the "group-month" tier
// should be spliced into the queue this session.
async function maybeQueueGroupRecap(sessions) {
  const { start, end } = completedPeriodRange("month", new Date());
  const key = groupRecapSeenKey();
  if (recapStorage.getItem(key) === start.toISOString()) return false;
  recapStorage.setItem(key, start.toISOString());
  if (!recapOptedIn("group-month")) return false;

  const startTime = start.getTime(), endTime = end.getTime();
  const hadActivity = sessions.some((s) => {
    const t = Date.parse(s.timestamp || s.date || "");
    return Number.isFinite(t) && t >= startTime && t < endTime;
  });
  if (!hadActivity) return false;

  const territories = buildRoadtripTerritories(sessions, { tier: "city", period: "all" });
  const cityCoords = await resolveCityCoords(territories).catch(() => ({}));
  state.recapGroupPayload = buildGroupMonthRecap(sessions, new Date(), state.currentUser, cityCoords);
  return true;
}

// Wins that don't live in the sessions array — goal-based Challenges,
// Horse, and Tug of War — resolved once per recap-queue open and handed to
// recap.js as plain {activityKey, time} events (see computeRecapTab).
// Cockfight wins are already ordinary sessions, so they're not included
// here; recap.js reads them straight off the session pool instead.
function buildRecapExtras(user) {
  const now = new Date();
  const cached = getCachedData();

  const challengeWins = [];
  for (const c of challengeDefs) {
    if (challengeStatus(c, now) !== "past") continue;
    if (!challengeParticipantsOf(c).includes(user)) continue;
    if (!challengeWinners(c).includes(user)) continue;
    const activityKey = CHALLENGE_ACTIVITY_TO_EXERCISE_KEY[challengeActivityId(c)];
    if (!activityKey) continue;
    challengeWins.push({ activityKey, time: challengeWindow(c).endDate.getTime() });
  }

  const horseWins = (cached.horseGames || [])
    .filter((g) => g.status === "complete" && g.winner?.includes(user))
    .map((g) => ({ time: lastArrayActivityAt(g.sets) ?? g.startedAt ?? g.createdAt ?? 0 }));

  const towWins = (cached.towGames || [])
    .filter((g) => g.status === "complete" && g.winner && g.teams?.[g.winner]?.players?.includes(user))
    .map((g) => ({ time: lastArrayActivityAt(g.bursts) ?? g.startedAt ?? g.createdAt ?? 0 }));

  return { challengeWins, horseWins, towWins };
}

function openNextRecap() {
  if (!state.recapQueue.length) return;
  const tier = state.recapQueue[0];
  if (tier === "group-month") {
    if (!state.recapGroupPayload) {
      state.recapQueue.shift();
      openNextRecap();
      return;
    }
    state.recapTier = tier;
    renderRecapModal();
    $("recap-backdrop").classList.remove("hidden");
    return;
  }
  const tabs = buildRecapTier(getAllSessionsForDisplay(), state.currentUser, tier, new Date(), buildRecapExtras(state.currentUser));
  if (!tabs.length) {
    state.recapQueue.shift();
    openNextRecap();
    return;
  }
  state.recapTier = tier;
  state.recapTabs = tabs;
  state.recapTabIndex = 0;
  renderRecapModal();
  $("recap-backdrop").classList.remove("hidden");
}

function advanceRecapQueue() {
  state.recapQueue.shift();
  if (state.recapQueue.length) openNextRecap();
  else $("recap-backdrop").classList.add("hidden");
}

function dismissAllRecaps() {
  state.recapQueue = [];
  $("recap-backdrop").classList.add("hidden");
}

function renderRecapModal() {
  if (state.recapTier === "group-month") {
    renderGroupRecapModal();
    return;
  }
  const tier = state.recapTier;
  const tab = state.recapTabs[state.recapTabIndex];
  if (!tab) return;
  const meta = RECAP_TIER_META[tier];

  const card = $("recap-card");
  card.classList.remove(...RECAP_PALETTE_CLASSES, "recap-group");
  card.classList.add(meta.palette);
  $("recap-strip").classList.remove("hidden");
  $("recap-group-breakdown").classList.add("hidden");
  $("recap-group-subtitle").classList.add("hidden");

  const tabsEl = $("recap-tabs");
  tabsEl.innerHTML = "";
  const hasMultipleTabs = state.recapTabs.length > 1;
  if (hasMultipleTabs) {
    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "recap-tab-arrow";
    prevBtn.setAttribute("aria-label", "Previous mode");
    prevBtn.innerHTML = `<span class="icon-arrow-left" aria-hidden="true"></span>`;
    prevBtn.addEventListener("click", () => switchRecapTab(-1));
    tabsEl.appendChild(prevBtn);
  }
  const label = document.createElement("span");
  label.className = "recap-tab-label";
  label.textContent = tab.label;
  tabsEl.appendChild(label);
  if (hasMultipleTabs) {
    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "recap-tab-arrow";
    nextBtn.setAttribute("aria-label", "Next mode");
    nextBtn.innerHTML = `<span class="icon-arrow-right" aria-hidden="true"></span>`;
    nextBtn.addEventListener("click", () => switchRecapTab(1));
    tabsEl.appendChild(nextBtn);
  }

  $("recap-eyebrow").textContent = tier === "year" ? `${tab.start.getFullYear()} in review` : meta.label;
  $("recap-hero").textContent = recapValueDisplay(tab.total, tab.unit);
  $("recap-hero-label").textContent = tab.label.toUpperCase();

  const deltaEl = $("recap-delta");
  if (tab.deltaPct != null) {
    deltaEl.classList.remove("recap-delta-empty");
    deltaEl.textContent = `${tab.deltaPct >= 0 ? "+" : ""}${tab.deltaPct}% vs last ${tier}`;
  } else {
    deltaEl.classList.add("recap-delta-empty");
    deltaEl.textContent = " ";
  }

  const stripEl = $("recap-strip");
  stripEl.innerHTML = "";
  if (tab.strip.type === "dots") {
    const row = document.createElement("div");
    row.className = "recap-strip-dots";
    tab.strip.days.forEach((active) => {
      const dot = document.createElement("span");
      dot.className = `recap-strip-dot${active ? " active" : ""}`;
      dot.textContent = active ? "🔥" : "❄️";
      row.appendChild(dot);
    });
    stripEl.appendChild(row);
  } else {
    const row = document.createElement("div");
    row.className = "recap-strip-bars";
    const max = Math.max(1, ...tab.strip.buckets);
    tab.strip.buckets.forEach((value, index) => {
      const bar = document.createElement("div");
      bar.className = `recap-strip-bar${index === tab.strip.currentIndex ? " current" : ""}`;
      bar.style.height = `${Math.max(8, Math.round((value / max) * 100))}%`;
      row.appendChild(bar);
    });
    stripEl.appendChild(row);
  }

  const tilesEl = $("recap-tiles");
  const rankLabel = tab.prevRank && tab.prevRank !== tab.rank ? `rank, was #${tab.prevRank}` : "rank";
  const tiles = [
    { value: formatNumber(tab.sessionsCount), label: "sessions" },
    { value: recapValueDisplay(tab.periodBest, tab.unit), label: "best (PB)" },
    { value: formatNumber(tab.totalMinutes), label: "minutes" },
    { value: tab.rank ? `#${tab.rank}` : "—", label: rankLabel },
  ];
  tilesEl.innerHTML = tiles.map((tile) =>
    `<div class="recap-tile"><span class="recap-tile-value">${escapeHtml(tile.value)}</span><span class="recap-tile-label">${escapeHtml(tile.label)}</span></div>`
  ).join("");

  const highlightsEl = $("recap-highlights");
  highlightsEl.innerHTML = tab.highlights.map((h) =>
    `<div class="recap-highlight"><span class="recap-highlight-icon">${h.icon}</span><span>${escapeHtml(h.text)}</span></div>`
  ).join("");

  $("recap-share-label").textContent = `Share your ${tier}`;
}

// Renders the collective "Boys Bonanza" monthly card — reuses the same
// modal shell/classes as the personal recap (recap-eyebrow/hero/delta/tiles/
// highlights) but with a group-only breakdown section swapped in for the
// per-user activity strip, and no tab swiping (one card, not per-exercise).
function renderGroupRecapModal() {
  const payload = state.recapGroupPayload;
  if (!payload) return;

  const card = $("recap-card");
  card.classList.remove(...RECAP_PALETTE_CLASSES);
  card.classList.add("recap-group");

  $("recap-tabs").innerHTML = "";

  const monthLabel = payload.start.toLocaleDateString("en-US", { month: "long" }).toUpperCase();
  $("recap-eyebrow").textContent = `Boys Bonanza · ${monthLabel}`;
  const subtitleEl = $("recap-group-subtitle");
  subtitleEl.textContent = "The boys moved";
  subtitleEl.classList.remove("hidden");
  $("recap-hero").textContent = formatNumber(payload.heroTotal);
  $("recap-hero-label").textContent = "TOGETHER THIS MONTH";

  const deltaEl = $("recap-delta");
  if (payload.deltaPct != null) {
    deltaEl.classList.remove("recap-delta-empty");
    deltaEl.textContent = `${payload.deltaPct >= 0 ? "+" : ""}${payload.deltaPct}% vs last month`;
  } else {
    deltaEl.classList.add("recap-delta-empty");
    deltaEl.textContent = " ";
  }

  $("recap-strip").classList.add("hidden");
  const breakdownEl = $("recap-group-breakdown");
  breakdownEl.classList.remove("hidden");
  breakdownEl.innerHTML = payload.breakdown.map((row) => {
    const pct = row.groupTotal > 0 ? Math.max(2, Math.round((row.yourTotal / row.groupTotal) * 100)) : 0;
    return `<div class="recap-breakdown-row">
      <div class="recap-breakdown-head">
        <span class="recap-breakdown-label">${escapeHtml(row.label)}</span>
        <span class="recap-breakdown-value">${escapeHtml(recapValueDisplay(row.groupTotal, row.unit))} · you ${escapeHtml(recapValueDisplay(row.yourTotal, row.unit))}</span>
      </div>
      <div class="recap-breakdown-track"><div class="recap-breakdown-fill" style="width: ${pct}%"></div></div>
    </div>`;
  }).join("");

  const tilesEl = $("recap-tiles");
  const tiles = [
    { value: payload.stats.hoursDown.toFixed(1), label: "hours down" },
    { value: formatNumber(payload.stats.sessionsCount), label: "sessions" },
    { value: formatNumber(Math.round(payload.stats.milesLogged)), label: "mi round-trip" },
    { value: formatNumber(payload.stats.gamesPlayed), label: "games played" },
  ];
  tilesEl.innerHTML = tiles.map((tile) =>
    `<div class="recap-tile"><span class="recap-tile-value">${escapeHtml(tile.value)}</span><span class="recap-tile-label">${escapeHtml(tile.label)}</span></div>`
  ).join("");

  const highlightsEl = $("recap-highlights");
  highlightsEl.innerHTML = payload.badges.map((b) =>
    `<div class="recap-highlight"><span class="recap-highlight-icon">${b.icon}</span><span>${escapeHtml(b.text)}</span></div>`
  ).join("");

  $("recap-share-label").textContent = "Share the report";
}

function switchRecapTab(direction) {
  const count = state.recapTabs.length;
  if (count < 2) return;
  state.recapTabIndex = (state.recapTabIndex + direction + count) % count;
  renderRecapModal();
}

// Recap tabs are keyed by activity (pushup/situp/squat/pullup/plank/holland);
// "pushup" aggregates every pushup submode, so there's no single mode it can
// deep-link into — that one falls back to the bare app URL.
const RECAP_TAB_SHARE_MODE_ID = { situp: "situp", squat: "squat", pullup: "pullup", dip: "dip", plank: "plank", holland: "holland" };

async function shareGroupRecapCard() {
  const payload = state.recapGroupPayload;
  if (!payload) return;
  try {
    const blob = await exportGroupRecapImage(payload);
    const file = new File([blob], "recap-group-month.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: "Boys Pushup Bonanza" });
    } else if (navigator.share) {
      await navigator.share({ title: "Boys Pushup Bonanza", text: `${formatNumber(payload.heroTotal)} reps together this month 💪` });
    } else {
      toast("Sharing isn't supported on this browser.", 3000);
    }
  } catch (e) {
    // user cancelled the share sheet, or the browser blocked it — no toast needed
  }
  advanceRecapQueue();
}

async function shareRecapCard() {
  if (state.recapTier === "group-month") {
    await shareGroupRecapCard();
    return;
  }
  const tab = state.recapTabs[state.recapTabIndex];
  if (!tab) return;
  const url = modeShareUrl(RECAP_TAB_SHARE_MODE_ID[tab.key] || null);
  try {
    const blob = await exportRecapImage(state.recapTier, tab, state.currentUser);
    const file = new File([blob], `recap-${state.recapTier}.png`, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: "Boys Pushup Bonanza", url });
    } else if (navigator.share) {
      await navigator.share(sharePayload("Boys Pushup Bonanza", `${recapValueDisplay(tab.total, tab.unit)} ${tab.label.toLowerCase()} this ${state.recapTier} 💪`, url));
    } else {
      toast("Sharing isn't supported on this browser.", 3000);
    }
  } catch (e) {
    // user cancelled the share sheet, or the browser blocked it — no toast needed
  }
  advanceRecapQueue();
}

$("btn-recap-dismiss").addEventListener("click", advanceRecapQueue);
$("btn-recap-share").addEventListener("click", shareRecapCard);
$("recap-backdrop").addEventListener("click", (event) => {
  if (event.target === $("recap-backdrop")) dismissAllRecaps();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !$("recap-backdrop").classList.contains("hidden")) dismissAllRecaps();
});

let recapTouchStartX = null;
$("recap-body").addEventListener("touchstart", (event) => {
  recapTouchStartX = event.touches[0].clientX;
}, { passive: true });
$("recap-body").addEventListener("touchend", (event) => {
  if (recapTouchStartX == null) return;
  const deltaX = event.changedTouches[0].clientX - recapTouchStartX;
  recapTouchStartX = null;
  if (Math.abs(deltaX) < 40) return;
  switchRecapTab(deltaX < 0 ? 1 : -1);
});

// ------------------- Activity Feed (docs/activity-feed-plan.md) -------------------
// Home is a two-page pager: Start (0) ↔ Feed (1). The feed model is built in
// feed.js from data /data already returns; only reactions are new state.

const FEED_PAGE_SIZE = 30;
let homePage = 0;
let feedMemo = null;
let feedShown = FEED_PAGE_SIZE;
const feedExpanded = new Set();
let feedFresh = new Set();
let feedItemsById = new Map();

function reactionsOn() {
  return getCachedData().reactionsEnabled === true;
}

function feedSeenKey() {
  return `bpb-feed-seen:${state.currentUser}`;
}
function feedSeenAt() {
  const raw = Number(localStorage.getItem(feedSeenKey()));
  if (Number.isFinite(raw) && raw > 0) return raw;
  // First look on this device: only reactions from here on count as new.
  try { localStorage.setItem(feedSeenKey(), String(Date.now())); } catch { /* nicety only */ }
  return Date.now();
}

function feedReactions() {
  const queued = getQueue().filter((op) => op.type === "reaction").map((op) => op.payload);
  return mergeReactions(getCachedData().reactions || [], queued);
}

function feedScope() {
  if (!groupsOn()) {
    const names = new Set(getAllSessionsForDisplay().map((s) => s.user));
    names.add(state.currentUser);
    return { names, groupId: "all", label: "Everyone" };
  }
  const group = activeGroup();
  if (!group) return { names: new Set([state.currentUser]), groupId: null, label: "Just you" };
  return { names: new Set(groupMemberNames(group)), groupId: group.id, label: group.name };
}

const FEED_TROPHY_THRESHOLDS = (() => {
  const out = {};
  for (const card of trophyCards()) out[card.id] = card.thresholds;
  return out;
})();

function feedTrophyEvents(names) {
  const out = [];
  for (const user of names) {
    let model;
    try { model = trophyModelFor(user); } catch { continue; }
    for (const card of model.cards) {
      for (const tier of card.tiers) {
        if (tier.unlockedAt == null) continue;
        out.push({ user, cardId: card.id, title: card.title, icon: card.icon, tierId: tier.id, tierLabel: TROPHY_TIER_NAME[tier.id], goalLabel: tier.label, at: tier.unlockedAt });
      }
    }
  }
  return out;
}

function feedChallengeEvents(now) {
  const wins = [];
  const joins = [];
  const byId = new Map();
  for (const c of challengeDefs) {
    if (!challengeVisible(c)) continue;
    byId.set(c.id, c);
    if (challengeStatus(c, new Date(now)) !== "past") continue;
    let winners = [];
    try { winners = challengeWinners(c); } catch { winners = []; }
    if (winners.length) wins.push({ challenge: c, winners, at: challengeWindow(c).endDate.getTime() });
  }
  for (const j of getCachedData().challengeJoins || []) {
    const c = byId.get(j.challengeId);
    if (c) joins.push({ challenge: c, user: j.user, at: j.at });
  }
  return { wins, joins };
}

function feedItems() {
  const sessions = getAllSessionsForDisplay();
  const cached = getCachedData();
  const scope = feedScope();
  const now = Date.now();
  const key = [scope.groupId, [...scope.names].join("|"), localDayKey(now), state.currentUser].join("\0");
  if (feedMemo && feedMemo.sessions === sessions && feedMemo.cached === cached && feedMemo.defs === challengeDefs && feedMemo.key === key) return feedMemo;
  const { wins, joins } = feedChallengeEvents(now);
  const items = buildFeedItems({
    sessions, ts: sessionTimestamp, names: scope.names, groupId: scope.groupId,
    horseGames: cached.horseGames, towGames: cached.towGames,
    trophies: feedTrophyEvents(scope.names), challengeWins: wins, challengeJoins: joins,
    trophyThresholds: FEED_TROPHY_THRESHOLDS, now,
  });
  feedMemo = { sessions, cached, defs: challengeDefs, key, items, scope };
  feedItemsById = new Map(items.map((i) => [i.id, i]));
  return feedMemo;
}

function feedNames(list) {
  if (list.length <= 2) return list.join(" & ");
  return `${list.slice(0, -1).join(", ")} & ${list[list.length - 1]}`;
}

function feedBurstTotal(sessions) {
  const s0 = sessions[0];
  const sum = (fn) => sessions.reduce((n, s) => n + (Number(fn(s)) || 0), 0);
  if (s0.type === "plank" || s0.type === "deadhang" || s0.type === "stretch") return formatDuration(sum((s) => s.count) * 1000);
  if (s0.type === "holland") return `${sum((s) => s.hollandCycles).toFixed(1)} cycles`;
  if (s0.type === "chainofpain") return `${sum((s) => s.chainOfPainCycles).toFixed(1)} cycles`;
  if (s0.type === "kettlebell") return `${formatNumber(sum((s) => s.kettlebellVolumeLbs))} lb`;
  if (!s0.type && sessions.some((s) => s.mode === "pulse")) return formatNumber(sum((s) => (s.mode === "pulse" ? s.pulseReps : s.count)));
  return formatNumber(sum((s) => s.count));
}

function feedPrValue(item) {
  return isTimedActivity(item.exercise) ? formatDuration(item.value * 1000) : formatNumber(item.value);
}
function feedPrPrevious(item) {
  return isTimedActivity(item.exercise) ? formatDuration(item.previous * 1000) : formatNumber(item.previous);
}

const FEED_ADD_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.2-8.56"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/><path d="M19 2v6M16 5h6"/></svg>';
function feedAddButtonHTML(extraClass = "") {
  return `<button type="button" class="feed-react-add${extraClass}" aria-label="Add reaction">${FEED_ADD_ICON}</button>`;
}

// Chips row (with its own + at the end) once an item has reactions; until
// then just an inline + (placed by the caller), so quiet items stay compact.
function feedReactsHTML(item, index) {
  if (!reactionsOn()) return "";
  const chips = index.get(item.id) || [];
  if (!chips.length) return "";
  return `<div class="feed-reacts">${chips.map((r) => `<button type="button" class="feed-react-chip${r.mine ? " mine" : ""}" data-emoji="${r.emoji}" aria-pressed="${r.mine}" aria-label="${r.emoji} ${r.users.length}: ${escapeHtml(r.users.join(", "))}">${r.emoji}<span>${r.users.length}</span></button>`).join("")}${feedAddButtonHTML()}</div>`;
}
function feedInlineAddHTML(item, index) {
  if (!reactionsOn() || (index.get(item.id) || []).length) return "";
  return feedAddButtonHTML(" is-inline");
}

// Compact right-aligned time: "now", "12m", "4h", "3d", then a date.
function feedTimeLabel(at) {
  const minutes = Math.floor(Math.max(0, Date.now() - at) / 60000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)}h`;
  if (minutes < 7 * 24 * 60) return `${Math.floor(minutes / 1440)}d`;
  const d = new Date(at);
  const opts = { month: "short", day: "numeric" };
  if (d.getFullYear() !== new Date().getFullYear()) opts.year = "2-digit";
  return d.toLocaleDateString("en-US", opts);
}

const FEED_REP_EXERCISES = new Set(["pushups", "squats", "situps", "pullups", "dips", "grip"]);
const FEED_ROUND_WORDS = { holland: "Holland rounds", chainofpain: "Chain of Pain rounds", kettlebell: "kettlebell workouts", stretches: "stretch sessions", planks: "planks", deadhang: "dead hangs" };

// One session as a single phrase with its count: "45 pushups · Ladder",
// "2:10 plank", "Holland · 3.2 cycles".
function feedSessionSummary(s) {
  const ex = feedExercise(s);
  if (ex === "planks") return `${formatDuration((Number(s.count) || 0) * 1000)} plank`;
  if (ex === "deadhang") return `${formatDuration((Number(s.count) || 0) * 1000)} dead hang`;
  if (ex === "holland") return `Holland · ${(Number(s.hollandCycles) || 0).toFixed(1)} cycles`;
  if (ex === "chainofpain") return `Chain of Pain · ${(Number(s.chainOfPainCycles) || 0).toFixed(1)} cycles`;
  if (ex === "kettlebell") return `Kettlebell · ${formatNumber(Number(s.kettlebellVolumeLbs) || 0)} lb`;
  if (ex === "stretches") return `${stretchRoutineById(s.stretchRoutineId)?.name || "Stretches"} · ${formatDuration((Number(s.count) || 0) * 1000)}`;
  if (s.mode === "pulse") return `${formatNumber(Number(s.pulseReps) || 0)} pushups · Pulse`;
  const base = `${formatNumber(Number(s.count) || 0)} ${activityLabel(ex)}`;
  const mode = ex === "pushups" ? sessionModeLabel(s) : "";
  return mode && mode !== "Classic" ? `${base} · ${mode}` : base;
}

function feedBurstSummary(sessions, ex) {
  if (FEED_REP_EXERCISES.has(ex)) return `${sessions.length} sets · ${feedBurstTotal(sessions)} ${activityLabel(ex)}`;
  return `${sessions.length} ${FEED_ROUND_WORDS[ex] || "sets"} · ${feedBurstTotal(sessions)}`;
}

function feedRowShell(item, index, { line, extraClass = "", after = "" }) {
  const fresh = feedFresh.has(item.id) ? " is-fresh" : "";
  return `<article class="feed-item feed-row${extraClass}${fresh}" data-feed-id="${escapeHtml(item.id)}">
    ${avatarCircleHTML(avatarForUser(item.user), "1.7rem")}
    <div class="feed-row-main">
      <div class="feed-row-top">
        <span class="feed-row-line">${line}</span>
        <span class="feed-row-time">${feedTimeLabel(item.at)}</span>
        ${feedInlineAddHTML(item, index)}
      </div>
      ${after}
      ${feedReactsHTML(item, index)}
    </div>
  </article>`;
}

function feedRowHTML(item, index) {
  const name = `<span class="feed-name">${escapeHtml(item.user)}</span>`;
  if (item.kind === "challengeJoin") {
    const c = item.challenge;
    return feedRowShell(item, index, { line: `${name} joined ${escapeHtml(`${c.emoji || "🎯"} ${c.title}`)}` });
  }
  const sessions = item.sessions;
  const s0 = sessions[0];
  const burst = sessions.length > 1;
  const expanded = burst && feedExpanded.has(item.id);
  const modifier = !burst && s0.modifier ? findModifier(s0.modifier) : null;
  const line = `${name} · ${escapeHtml(burst ? feedBurstSummary(sessions, item.exercise) : feedSessionSummary(s0))}${modifier ? ` <span class="feed-row-modifier">${modifier.icon}</span>` : ""}${burst ? `<span class="feed-burst-chev" aria-hidden="true">${expanded ? "▴" : "▾"}</span>` : ""}`;
  const sets = expanded ? `<div class="feed-sets">${[...sessions].reverse().map((s) => `<button type="button" class="feed-set" data-feed-session="${escapeHtml(s.id)}">
      <span>${escapeHtml(feedSessionSummary(s))}${s.modifier && findModifier(s.modifier) ? ` ${findModifier(s.modifier).icon}` : ""}</span>
      <span class="feed-set-time">${new Date(sessionTimestamp(s)).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</span>
    </button>`).join("")}</div>` : "";
  return feedRowShell(item, index, { line, extraClass: `${burst ? " is-burst" : ""}${expanded ? " is-expanded" : ""}`, after: sets });
}

function feedCardContent(item) {
  const name = (n) => `<b>${escapeHtml(n)}</b>`;
  const names = (list) => `<b>${escapeHtml(feedNames(list))}</b>`;
  switch (item.kind) {
    case "pr": return {
      tone: "gold", kicker: "Personal record", icon: trophyIconHTML({ kind: "stat", id: "award" }),
      headline: `${name(item.user)} smashed a ${escapeHtml(activityLabel(item.exercise, true))} PR`,
      stat: feedPrValue(item), sub: `prev ${feedPrPrevious(item)}`,
    };
    case "cock": return {
      tone: "flame", kicker: "Cock Mode", icon: modeIconHTML("cock"),
      headline: `${name(item.user)} beat Cock Mode`, stat: formatNumber(item.session.count), sub: "pushups",
    };
    case "chase": {
      const period = { day: "daily", week: "weekly", month: "monthly", quarter: "quarterly", year: "yearly" }[item.period] || "";
      return {
        tone: "flame", kicker: "Chase", icon: modeIconHTML("chase"),
        headline: `${name(item.user)} passed ${item.rival ? name(item.rival) : "the leader"}${period ? ` for the ${period} lead` : ""}`,
        stat: formatNumber(item.session.count), sub: `pushups${item.lead ? ` · +${formatNumber(item.lead)}` : ""}`,
      };
    }
    case "milestone": return {
      tone: "flame", kicker: "Milestone", icon: typeIconHTML(item.exercise),
      headline: `${name(item.user)} crossed ${formatNumber(item.value)} lifetime ${escapeHtml(activityLabel(item.exercise))}`,
    };
    case "streak": return {
      tone: "flame", kicker: "Streak", icon: trophyIconHTML({ kind: "stat", id: "flame" }),
      headline: `${name(item.user)} hit a ${item.value}-day streak`,
    };
    case "daily1": return {
      tone: "gold", kicker: "Daily #1", icon: "👑",
      headline: `${names(item.winners)} took ${escapeHtml(new Date(item.periodStart).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }))}`,
      stat: formatNumber(item.value), sub: "pushups",
    };
    case "weekly1": return {
      tone: "gold", kicker: "Weekly #1", icon: "👑",
      headline: `${names(item.winners)} won the week of ${escapeHtml(new Date(item.periodStart).toLocaleDateString(undefined, { month: "short", day: "numeric" }))}`,
      stat: formatNumber(item.value), sub: "pushups",
    };
    case "trophy": return {
      tone: `tier tier-${item.trophy.tierId}`, kicker: `${item.trophy.tierLabel} trophy`, icon: trophyIconHTML(item.trophy.icon),
      headline: `${name(item.user)} · ${escapeHtml(item.trophy.title)}`,
      sub: escapeHtml(item.trophy.goalLabel),
    };
    case "horse": {
      const others = item.players.filter((p) => !item.winners.includes(p));
      return {
        tone: "primary", kicker: "Horse", icon: modeIconHTML("horse"),
        headline: `${names(item.winners)} won Horse${others.length ? ` vs ${escapeHtml(feedNames(others))}` : ""}`,
      };
    }
    case "tow": return {
      tone: "primary", kicker: "Tug of war", icon: modeIconHTML("tow"),
      headline: `<b>${escapeHtml(item.winTeam?.name || "Team")}</b> won Tug of war`,
      stat: `${formatNumber(item.score[0])}–${formatNumber(item.score[1])}`,
      sub: `${escapeHtml(feedNames(item.winTeam?.players || []))} over ${escapeHtml(item.loseTeam?.name || "the other team")}`,
    };
    case "challengeWin": return {
      tone: "gold", kicker: "Challenge", icon: trophyIconHTML({ kind: "stat", id: "target" }),
      headline: `${names(item.winners)} won ${escapeHtml(`${item.challenge.emoji || "🎯"} ${item.challenge.title}`)}`,
    };
    default: return null;
  }
}

function feedCardHTML(item, index) {
  const c = feedCardContent(item);
  if (!c) return "";
  const fresh = feedFresh.has(item.id) ? " is-fresh" : "";
  const owner = item.owners[0];
  // Compact: avatar | kicker row (icon · KICKER · time · +) over one
  // headline line with the stat folded in ("… PR · 95 prev best 41").
  const stat = c.stat || c.sub
    ? ` <span class="feed-card-stat">${c.stat ? `<span class="feed-card-num">${c.stat}</span>` : ""}${c.sub ? ` <span class="feed-card-sub">${c.sub}</span>` : ""}</span>`
    : "";
  return `<article class="feed-item feed-card tone-${c.tone}${fresh}" data-feed-id="${escapeHtml(item.id)}">
    ${owner ? avatarCircleHTML(avatarForUser(owner), "1.7rem") : ""}
    <div class="feed-card-main">
      <div class="feed-card-top">
        <span class="feed-card-icon is-stroke" aria-hidden="true">${c.icon}</span>
        <span class="feed-card-kicker">${escapeHtml(c.kicker)}</span>
        <span class="feed-card-time">${feedTimeLabel(item.at)}</span>
        ${feedInlineAddHTML(item, index)}
      </div>
      <div class="feed-card-headline">${c.headline}${stat}</div>
      ${feedReactsHTML(item, index)}
    </div>
  </article>`;
}

function feedItemHTML(item, index) {
  return item.kind === "sessions" || item.kind === "challengeJoin" ? feedRowHTML(item, index) : feedCardHTML(item, index);
}

function renderHomeFeed() {
  if (!state.currentUser) return;
  const { items, scope } = feedItems();
  $("feed-scope-label").textContent = scope.label;
  const list = $("feed-list");
  if (!items.length) {
    list.innerHTML = `<p class="history-empty feed-empty">No activity yet. Get moving! 💪</p>`;
    $("feed-sentinel").classList.add("hidden");
    return;
  }
  const index = reactionIndex(feedReactions(), state.currentUser);
  const html = items.slice(0, feedShown).map((item) => feedItemHTML(item, index));
  list.innerHTML = html.join("");
  $("feed-sentinel").classList.toggle("hidden", feedShown >= items.length);
}

function repaintFeedItem(itemId) {
  const item = feedItemsById.get(itemId);
  const el = [...document.querySelectorAll("#feed-list [data-feed-id]")].find((n) => n.dataset.feedId === itemId);
  if (!item || !el) return;
  const tmp = document.createElement("div");
  tmp.innerHTML = feedItemHTML(item, reactionIndex(feedReactions(), state.currentUser));
  if (tmp.firstElementChild) el.replaceWith(tmp.firstElementChild);
}

function renderFeedBadge() {
  const badge = $("home-feed-badge");
  if (!state.currentUser || !reactionsOn()) {
    badge.classList.add("hidden");
    return;
  }
  const count = unreadReactions(feedReactions(), state.currentUser, feedSeenAt()).length;
  badge.textContent = count > 9 ? "9+" : String(count);
  badge.classList.toggle("hidden", count === 0 || homePage === 1);
}

function onFeedOpened() {
  const unread = reactionsOn() ? unreadReactions(feedReactions(), state.currentUser, feedSeenAt()) : [];
  feedFresh = new Set(unread.map((r) => r.itemId));
  try { localStorage.setItem(feedSeenKey(), String(Date.now())); } catch { /* nicety only */ }
  feedShown = FEED_PAGE_SIZE;
  renderHomeFeed();
  renderFeedBadge();
}

// Called when Home's data refreshes in the background.
function refreshHomeFeed() {
  renderFeedBadge();
  if (homePage === 1 && state.screen === "screen-workout") renderHomeFeed();
}

// ---- reactions ----
function toggleFeedReaction(itemId, emoji) {
  const item = feedItemsById.get(itemId);
  if (!item || !state.currentUser || !FEED_REACTIONS.includes(emoji)) return;
  const user = state.currentUser;
  const mine = feedReactions().some((r) => r.itemId === itemId && r.user === user && r.emoji === emoji);
  const payload = { itemId, owners: item.owners, user, emoji, on: !mine, at: Date.now() };
  // Optimistic: apply to the cached copy too, so the chip doesn't flicker
  // between the queue flushing and the next /data fetch.
  const cached = getCachedData();
  cached.reactions = mergeReactions(cached.reactions || [], [payload]);
  try { jsonStorage.write(LS.cacheData, cached); } catch { /* memory copy still works */ }
  enqueueMutation("reaction", payload, `reaction:${itemId}:${emoji}:${user}`);
  vibrate(10);
  repaintFeedItem(itemId);
  flushQueue().catch(() => {});
}

let feedPopoverItemId = null;
function openReactPopover(itemId, anchor) {
  const pop = $("feed-react-popover");
  const mine = new Set(feedReactions().filter((r) => r.itemId === itemId && r.user === state.currentUser).map((r) => r.emoji));
  pop.innerHTML = FEED_REACTIONS.map((e) => `<button type="button" class="feed-react-option${mine.has(e) ? " mine" : ""}" data-emoji="${e}" aria-pressed="${mine.has(e)}">${e}</button>`).join("");
  feedPopoverItemId = itemId;
  pop.classList.remove("hidden");
  const rect = anchor.getBoundingClientRect();
  const w = pop.offsetWidth;
  const h = pop.offsetHeight;
  const left = Math.max(8, Math.min(window.innerWidth - w - 8, rect.right - w));
  const above = rect.top - h - 8;
  pop.style.left = `${left}px`;
  pop.style.top = `${above > 60 ? above : rect.bottom + 8}px`;
}
function closeReactPopover() {
  feedPopoverItemId = null;
  $("feed-react-popover").classList.add("hidden");
}
$("feed-react-popover").addEventListener("click", (e) => {
  const btn = e.target.closest(".feed-react-option");
  if (!btn || !feedPopoverItemId) return;
  toggleFeedReaction(feedPopoverItemId, btn.dataset.emoji);
  closeReactPopover();
});
document.addEventListener("pointerdown", (e) => {
  if (!feedPopoverItemId) return;
  if (e.target.closest("#feed-react-popover, .feed-react-add")) return;
  closeReactPopover();
}, true);
window.addEventListener("scroll", () => { if (feedPopoverItemId) closeReactPopover(); }, { passive: true });

// Long-press a chip to see who reacted.
let feedChipPress = null;
let feedSuppressClick = false;
$("feed-list").addEventListener("pointerdown", (e) => {
  const chip = e.target.closest(".feed-react-chip");
  if (!chip) return;
  clearTimeout(feedChipPress);
  feedChipPress = setTimeout(() => {
    const itemId = chip.closest("[data-feed-id]")?.dataset.feedId;
    const r = (reactionIndex(feedReactions(), state.currentUser).get(itemId) || []).find((x) => x.emoji === chip.dataset.emoji);
    if (r) toast(`${r.emoji} ${feedNames(r.users)}`, 3200);
    feedSuppressClick = true;
  }, 500);
});
let feedChipPressAt = null;
$("feed-list").addEventListener("pointerdown", (e) => { feedChipPressAt = { x: e.clientX, y: e.clientY }; }, true);
$("feed-list").addEventListener("pointermove", (e) => {
  if (feedChipPressAt && Math.hypot(e.clientX - feedChipPressAt.x, e.clientY - feedChipPressAt.y) > 8) clearTimeout(feedChipPress);
});
for (const type of ["pointerup", "pointercancel", "pointerleave"]) {
  $("feed-list").addEventListener(type, () => clearTimeout(feedChipPress));
}
$("feed-list").addEventListener("contextmenu", (e) => { if (e.target.closest(".feed-react-chip")) e.preventDefault(); });

// ---- taps ----
function openFeedItem(item) {
  const me = state.currentUser;
  const owner = item.owners[0];
  const userView = (name) => {
    if (name === me) showScreen("screen-trophies");
    else openUserCompare(name);
  };
  switch (item.kind) {
    case "sessions":
      if (item.sessions.length > 1) {
        if (feedExpanded.has(item.id)) feedExpanded.delete(item.id);
        else feedExpanded.add(item.id);
        repaintFeedItem(item.id);
      } else {
        openSessionDetail(item.sessions[0], "screen-workout");
      }
      return;
    case "pr":
    case "cock":
    case "chase":
      openSessionDetail(item.session, "screen-workout");
      return;
    case "trophy": {
      trophyCaseUser = item.user;
      const card = trophyModelFor(item.user).cards.find((c) => c.id === item.trophy.cardId);
      if (card) openTrophySheet(card);
      return;
    }
    case "horse": viewFinishedHorseGame(item.game); return;
    case "tow": viewFinishedTowGame(item.game); return;
    case "challengeWin":
    case "challengeJoin":
      openChallengeDetail(item.challenge.id);
      return;
    case "daily1":
    case "weekly1":
      goToDashboard("boys");
      return;
    default:
      if (owner) userView(owner);
  }
}

$("feed-list").addEventListener("click", (e) => {
  if (feedSuppressClick) {
    feedSuppressClick = false;
    return;
  }
  const itemEl = e.target.closest("[data-feed-id]");
  if (!itemEl) return;
  const itemId = itemEl.dataset.feedId;
  const chip = e.target.closest(".feed-react-chip");
  if (chip) { toggleFeedReaction(itemId, chip.dataset.emoji); return; }
  const add = e.target.closest(".feed-react-add");
  if (add) {
    if (feedPopoverItemId === itemId) closeReactPopover();
    else openReactPopover(itemId, add);
    return;
  }
  const item = feedItemsById.get(itemId);
  if (!item) return;
  const set = e.target.closest("[data-feed-session]");
  if (set) {
    const s = item.sessions?.find((x) => x.id === set.dataset.feedSession);
    if (s) openSessionDetail(s, "screen-workout");
    return;
  }
  openFeedItem(item);
});

// Infinite scroll: next page once the sentinel nears the viewport.
if ("IntersectionObserver" in window) {
  new IntersectionObserver((entries) => {
    if (!entries.some((en) => en.isIntersecting) || homePage !== 1 || state.screen !== "screen-workout") return;
    const total = feedMemo?.items.length || 0;
    if (feedShown >= total) return;
    feedShown += FEED_PAGE_SIZE;
    renderHomeFeed();
  }, { rootMargin: "600px 0px" }).observe($("feed-sentinel"));
}

// ---- pager ----
// Each page is at least one viewport tall (the start page centers in it);
// the page that isn't showing is clipped to that height so it never adds
// scroll length.
// The page itself (not #app-main) is the scroll container.
function pageScroller() {
  return document.scrollingElement || document.documentElement;
}
function syncHomePagerHeight() {
  const main = $("app-main");
  const cs = getComputedStyle(main);
  const top = main.getBoundingClientRect().top + window.scrollY;
  const h = window.innerHeight - top - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - $("home-pager-dots").offsetHeight;
  if (h > 0) $("home-pager").style.setProperty("--home-page-h", `${Math.floor(h)}px`);
  // The location row is fixed above the tab bar, inside that area: reserve
  // its space so the start page centers between the dots and the row's top.
  const loc = $("device-location-row");
  const locRect = loc.getBoundingClientRect();
  const contentBottom = window.innerHeight - parseFloat(cs.paddingBottom);
  const reserve = locRect.height > 0 ? Math.max(0, contentBottom - locRect.top) : 0;
  $("home-pager").style.setProperty("--home-start-reserve", `${Math.ceil(reserve)}px`);
}
window.addEventListener("resize", syncHomePagerHeight);

function setHomePage(index, { animate = true } = {}) {
  const next = Math.max(0, Math.min(1, index));
  const changed = next !== homePage;
  const track = $("home-pager-track");
  track.classList.toggle("no-anim", !animate);
  track.style.transform = `translateX(${-next * 100}%)`;
  homePage = next;
  $("home-page-start").classList.toggle("is-offstage", next !== 0);
  $("home-page-feed").classList.toggle("is-offstage", next !== 1);
  $("home-page-start").setAttribute("aria-hidden", String(next !== 0));
  $("home-page-feed").setAttribute("aria-hidden", String(next !== 1));
  $("screen-workout").classList.toggle("home-feed-active", next === 1);
  document.querySelectorAll(".home-pager-dot").forEach((dot) => {
    const on = Number(dot.dataset.homePage) === next;
    dot.classList.toggle("active", on);
    dot.setAttribute("aria-selected", String(on));
  });
  if (changed) {
    closeReactPopover();
    pageScroller().scrollTop = 0;
    if (next === 1) onFeedOpened();
  }
  renderFeedBadge();
  if (!animate) requestAnimationFrame(() => track.classList.remove("no-anim"));
}

$("home-pager-dots").addEventListener("click", (e) => {
  const dot = e.target.closest(".home-pager-dot");
  if (dot) setHomePage(Number(dot.dataset.homePage));
});

(function attachHomePagerDrag() {
  const pager = $("home-pager");
  const track = $("home-pager-track");
  const start = $("home-page-start");
  let drag = null;
  const reset = () => { start.style.transform = ""; };
  pager.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1 || state.workoutActive || !state.currentUser) { drag = null; return; }
    if (e.target.closest("input, textarea, select") || startsInOwnHorizontalGesture(e.target, pager)) { drag = null; return; }
    const t = e.touches[0];
    drag = { x: t.clientX, y: t.clientY, t: performance.now(), lock: null, dx: 0, width: pager.clientWidth || window.innerWidth };
  }, { passive: true });
  pager.addEventListener("touchmove", (e) => {
    if (!drag) return;
    const t = e.touches[0];
    const dx = t.clientX - drag.x;
    const dy = t.clientY - drag.y;
    if (!drag.lock) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      drag.lock = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (drag.lock === "x") {
        closeReactPopover();
        clearTimeout(feedChipPress);
        track.classList.add("dragging");
        // Leaving a scrolled feed: bring the start page into view alongside it.
        const scrolled = pageScroller().scrollTop;
        if (homePage === 1 && scrolled > 0) start.style.transform = `translateY(${scrolled}px)`;
        if (homePage === 0) renderHomeFeed();
      }
    }
    if (drag.lock !== "x") return;
    e.preventDefault();
    drag.dx = dx;
    let offset = -homePage * drag.width + dx;
    if (offset > 0) offset /= 3;
    if (offset < -drag.width) offset = -drag.width + (offset + drag.width) / 3;
    track.style.transform = `translateX(${offset}px)`;
  }, { passive: false });
  const end = () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.lock !== "x") return;
    track.classList.remove("dragging");
    const velocity = d.dx / Math.max(1, performance.now() - d.t);
    let target = homePage;
    if (d.dx < -d.width * 0.25 || velocity < -0.4) target = 1;
    if (d.dx > d.width * 0.25 || velocity > 0.4) target = 0;
    const leavingFeed = homePage === 1 && target === 0;
    setHomePage(target);
    if (leavingFeed) reset();
    else track.addEventListener("transitionend", reset, { once: true });
  };
  pager.addEventListener("touchend", end);
  pager.addEventListener("touchcancel", end);
})();

// ------------------- init -------------------

// Best-effort native lock — only honored by browsers/contexts that support
// it (mainly installed Android PWAs). The CSS overlay in style.css is the
// real cross-platform lock; this just avoids the rotation flash where supported.
async function lockPortraitOrientation() {
  try {
    await screen.orientation?.lock?.("portrait");
  } catch (e) {
    // unsupported here — CSS overlay handles it
  }
}

// Warms the clips that any session can need, regardless of mode. The number
// range is warmed separately at start, since it depends on the personal best.
function preloadCommonVoice() {
  return preloadVoice([
    ...FIXED_PHRASES,
    ...ENCOURAGE_LINES,
    ...Object.values(CARD_RANK_SPOKEN),
  ]).catch(() => {});
}

async function init() {
  initTheme();
  initFigures();
  lockPortraitOrientation();
  initVoice().then((ok) => { if (ok) preloadCommonVoice(); });
  showScreen(state.currentUser ? "screen-workout" : "screen-user");
  refreshAutomaticDeviceLocation();
  await flushQueue().catch(() => {});
  await loadChallenges();

  if (workerConfigured()) {
    try {
      const data = await workerFetchData();
      cacheData(data);
      lastRemoteFetchAt = Date.now();
      renderUserList();
      renderStreakBadge();
      renderGoalThermometers();
      renderGamesNavDot();
      syncHeaderBack();
      refreshHomeFeed();
    } catch (e) {
      // offline or Worker unreachable; cached data (if any) is already shown
    }
  }

  // Runs off whatever's cached locally, so it still fires offline/unreachable
  // — not gated on the live fetch above succeeding.
  if (state.currentUser) {
    const sessionsForRecap = getAllSessionsForDisplay();
    state.recapQueue = checkAndQueueRecaps(sessionsForRecap, state.currentUser, new Date(), recapStorage).filter(recapOptedIn);
    // Group card slots in right after the viewer's own personal Monthly
    // card (or at the front if Monthly isn't due this session).
    const groupDue = await maybeQueueGroupRecap(sessionsForRecap).catch(() => false);
    if (groupDue) {
      const monthIndex = state.recapQueue.indexOf("month");
      state.recapQueue.splice(monthIndex === -1 ? 0 : monthIndex + 1, 0, "group-month");
    }
    if (state.recapQueue.length) openNextRecap();
  }

  // Open Horse links use the remembered app profile. New devices stay on the
  // normal profile picker; selecting or creating a profile resumes this link.
  if (state.currentUser) await openHorseGameFromHash();
  if (state.currentUser) await openTowGameFromHash();
  if (state.currentUser) await openGroupJoinFromHash();
  else if (groupJoinLinkCode() && groupsOn()) openGroupClaim(groupJoinLinkCode());

  // A shared challenge link (#challenge=id) jumps straight to that challenge's
  // detail screen — but only if this device already has a remembered name;
  // otherwise fall back to the normal pick-a-name flow.
  const hashMatch = location.hash.match(/^#challenge=([a-z0-9-]+)$/);
  if (hashMatch && state.currentUser && challengeDefs.some((c) => c.id === hashMatch[1])) {
    openChallengeDetail(hashMatch[1]);
  } else if (hashMatch && state.currentUser && isBingoCycleId(hashMatch[1]) && bingoCycleById(hashMatch[1])) {
    openBingoDetail(hashMatch[1]);
  } else if (hashMatch && state.currentUser && isPokerCollectionCycleId(hashMatch[1]) && pokerCollectionCycleById(hashMatch[1])) {
    openPokerCollectionDetail(hashMatch[1]);
  }

  // A shared head-to-head link (#compare=NameA|NameB) is read-only and names
  // both people explicitly, so — unlike the challenge link above — it works
  // even for a device that's never picked a name (see openUserCompareFromLink).
  // location.hash is NOT auto-decoded (the "|" comes through as literal
  // %7C), so decode the whole fragment before matching against it.
  const compareMatch = decodeURIComponent(location.hash).match(/^#compare=([^|]+)\|([^|]+)$/);
  if (compareMatch) {
    openUserCompareFromLink(compareMatch[1], compareMatch[2]);
  }

  // A shared workout-result link (#mode=id, from shareFlex/shareSessionDetail/
  // etc. — see modeShareUrl) jumps straight to that mode's start screen so the
  // recipient can play it themselves, instead of landing on the generic app
  // shell with no idea what was shared.
  const modeMatch = location.hash.match(/^#mode=([a-z-]+)$/);
  if (modeMatch && state.currentUser && EXPLORE_MODES.some((m) => m.id === modeMatch[1] && m.live)) {
    await openExploreMode(modeMatch[1]);
  }

  // A shared roadtrip territory link (#roadtrip=id, or plain #roadtrip for a
  // conquest with no single territory) opens the Roadtrip screen, drilling
  // into that territory's detail if the id still exists.
  // Territory ids look like "city:us:texas:houston" and the share link
  // percent-encodes the colons, so decode before matching.
  const roadtripMatch = decodeURIComponent(location.hash).match(/^#roadtrip(?:=([a-z0-9:-]{1,180}))?$/);
  if (roadtripMatch && state.currentUser) {
    showScreen("screen-roadtrip");
    if (roadtripMatch[1]) openRoadtripLink(roadtripMatch[1]);
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").then((reg) => {
      // The browser only checks sw.js for changes on its own throttled
      // schedule (up to ~24h) — force a check every launch and every time
      // the app comes back to the foreground so a new deploy is picked up
      // immediately instead of sitting uninstalled for a day.
      reg.update().catch(() => {});
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") reg.update().catch(() => {});
      });
    }).catch(() => {});

    // Even after a new SW installs and activates, the currently open page
    // keeps running the old cached JS/HTML until it reloads — this is why
    // updates could "not stick" without a manual force-quit. Reload once,
    // automatically, the moment the new SW actually takes control.
    let swRefreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (swRefreshing) return;
      swRefreshing = true;
      window.location.reload();
    });
  }
}

window.addEventListener("online", () => {
  flushQueue().catch(() => {});
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") flushQueue().catch(() => {});
});

// iOS PWA quirk: on a cold or resumed launch, WebKit can report
// env(safe-area-inset-bottom) as 0 for the very first layout pass, so the
// fixed tab bar renders as if there were no home indicator to clear — it
// still touches the true bottom edge (position:fixed; bottom:0), but its
// padding is too short for a frame, leaving a strip of mismatched background
// exposed below it. WebKit corrects the value shortly after, but nothing
// repaints using the corrected value until some other style change forces a
// fresh layout — which is exactly why tapping any nav item (its DOM changes
// force one) makes the gap disappear. Forcing that same kind of no-op style
// invalidation shortly after launch does it before it's ever visible, without
// waiting on the user to tap anything first.
function nudgeSafeAreaLayout() {
  document.body.classList.add("safe-area-nudge");
  void document.body.offsetHeight; // force the mutation above to actually apply before undoing it
  document.body.classList.remove("safe-area-nudge");
}
requestAnimationFrame(() => requestAnimationFrame(nudgeSafeAreaLayout));
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    requestAnimationFrame(() => requestAnimationFrame(nudgeSafeAreaLayout));
  }
});
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", nudgeSafeAreaLayout);
}

// Tone ratings + fill lines for the share pools defined in this file
// (share-tone-ratings.js, share-lines-app.js).
const APP_SHARE_POOLS = { ROADTRIP_SHARE_GENERIC, ROADTRIP_SHARE_LEADING, ROADTRIP_SHARE_ABSENT, ROADTRIP_SHARE_ABSENT_SOLO, COMPARE_SHARE_LEADING, COMPARE_SHARE_TIED, CHALLENGE_INVITE_MESSAGES, SHARE_MESSAGES_MY_BONANZA, SHARE_MESSAGES_BOYS_GENERIC, SHARE_MESSAGES_BOYS_LEADING, SHARE_MESSAGES_BOYS_NO_RANK };
tagTones(APP_SHARE_POOLS, SHARE_TONE_RATINGS);
addTonedLines(APP_SHARE_POOLS, APP_SHARE_EXTRA_LINES);

init();
