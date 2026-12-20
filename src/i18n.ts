import type { ClefMode } from './model/notation'
import type { Rank } from './model/rank'

const en = {
  clef: { TREBLE_ONLY: 'Treble', BASS_ONLY: 'Bass', BOTH: 'Both' } satisfies Record<ClefMode, string>,
  rank: { BEGINNER: 'Beginner', SKILFUL: 'Skilful', MASTER: 'Master', VIRTUOSO: 'Virtuoso' } satisfies Record<Rank, string>,
  bestScore: (n: string) => `Best score: ${n}`,
  sound: 'Sound',
  start: 'Start',
  seconds: 's',
  timeLeft: (s: number) => `⏱ ${s} s`,
  score: (n: string) => `Score ${n}`,
  newBest: 'New best!',
  accuracy: 'Accuracy',
  averageTime: 'Average time',
  fastest: 'Fastest',
  correctOfAnswered: (c: number, a: number) => `${c} / ${a} correct`,
  perCorrectAnswer: 'per correct answer',
  clefModePlayed: (clef: string) => `${clef} clef`,
  home: 'Home',
  playAgain: 'Play again',
  rotate: 'Turn your phone sideways',
  keyboardHint: 'Keys: C–H answer · Space starts · Esc goes home',

  back: '‹ Back',
  leaderboard: 'Leaderboard',
  setNickname: 'Choose a nickname',
  offlineChip: 'Offline',

  // Nickname screen
  nicknameTitle: 'Choose a nickname',
  nicknameHelp: 'This is the name other players see on the leaderboard. 3–16 letters, digits, space, _ or -.',
  nicknamePlaceholder: 'Nickname',
  continue: 'Continue',
  haveTransferCode: 'Played on another device? Enter your transfer code:',
  transferCodePlaceholder: 'XXXX-XXXX-XXXX',
  useCode: 'Use code',
  later: 'Later',

  // Leaderboard
  thisWeek: 'This week',
  allTime: 'All time',
  everyone: 'Everyone',
  noScoresYet: 'No scores yet. Be the first!',
  offline: 'No internet connection.',
  loading: 'Loading…',
  players: (n: number) => `${n} players`,

  // Results
  weeklyPlace: (place: string) => `This week: ${place} place`,
  newOnBoard: 'new',
  scoreQueued: 'Offline – your score will be sent later',
  ordinal: (n: number) => {
    const tens = n % 100
    const suffix = tens >= 11 && tens <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'
    return `${n}${suffix}`
  },

  // Settings
  settings: 'Settings',
  nickname: 'Nickname',
  save: 'Save',
  saved: 'Saved',
  transferCode: 'Transfer code',
  transferHelp:
    'Continue as this player on another device. Write the code down; it works once, and showing a new code cancels the old one.',
  showTransferCode: 'Show a new code',
  useTransferHelp: 'Have a code from another device?',
  groups: 'Groups',
  deletePlayer: 'Delete my player',
  deleteConfirm: 'Delete your player and all your games? This cannot be undone.',
  deleted: 'Your player has been deleted.',

  // Groups
  createGroup: 'Create a group',
  groupNamePlaceholder: 'Group name',
  create: 'Create',
  joinGroup: 'Join a group',
  joinCodePlaceholder: 'Join code',
  join: 'Join',
  myGroups: 'My groups',
  noGroups: 'You are not in any group yet.',
  members: (n: number) => `${n} members`,
  code: 'Code',
  owner: 'owner',
  showMembers: 'Members',
  leave: 'Leave',
  leaveConfirm: (name: string) => `Leave "${name}"?`,
  rename: 'Rename',
  renamePrompt: 'New name for the group:',
  newCode: 'New code',
  newCodeConfirm: 'Make a new join code? The current one stops working.',
  remove: 'Remove',
  removeConfirm: (name: string) => `Remove ${name} from the group?`,
  deleteGroup: 'Delete',
  deleteGroupConfirm: (name: string) => `Delete "${name}" for everyone?`,

  error: {
    network: 'No internet connection. Try again later.',
    auth_failed: 'Could not sign in. Try again later.',
    nickname_length: 'The nickname must be 3–16 characters long.',
    nickname_chars: 'Only letters, digits, space, _ and - are allowed.',
    nickname_blocked: 'Please choose another nickname.',
    nickname_taken: 'This nickname is already taken.',
    transfer_code_invalid: 'This transfer code is not valid.',
    has_own_player:
      'This device already has a player with games. Delete it in Settings first, then use the code.',
    group_name_length: 'The group name must be 1–30 characters long.',
    group_name_blocked: 'Please choose another group name.',
    group_not_found: 'No group has this code.',
    group_full: 'This group is full (100 members).',
    not_owner: 'Only the group owner can do this.',
    not_member: 'You are not a member of this group.',
    rate_limited: 'Too many games in an hour; your score will be sent later.',
    other: 'Something went wrong. Try again later.',
  } as Record<string, string>,
}

type Strings = typeof en

const hu: Strings = {
  clef: { TREBLE_ONLY: 'Violinkulcs', BASS_ONLY: 'Basszuskulcs', BOTH: 'Mindkettő' },
  rank: { BEGINNER: 'Kezdő', SKILFUL: 'Ügyes', MASTER: 'Mester', VIRTUOSO: 'Virtuóz' },
  bestScore: (n) => `Legjobb pontszám: ${n}`,
  sound: 'Hang',
  start: 'Indítás',
  seconds: 'mp',
  timeLeft: (s) => `⏱ ${s} mp`,
  score: (n) => `Pontszám: ${n}`,
  newBest: 'Új rekord!',
  accuracy: 'Pontosság',
  averageTime: 'Átlagos idő',
  fastest: 'Leggyorsabb',
  correctOfAnswered: (c, a) => `${c} / ${a} helyes`,
  perCorrectAnswer: 'helyes válaszonként',
  clefModePlayed: (clef) => clef,
  home: 'Főmenü',
  playAgain: 'Új játék',
  rotate: 'Fordítsd el a telefont',
  keyboardHint: 'Billentyűk: C–H válasz · Szóköz indít · Esc főmenü',

  back: '‹ Vissza',
  leaderboard: 'Ranglista',
  setNickname: 'Becenév megadása',
  offlineChip: 'Offline',

  nicknameTitle: 'Válassz becenevet',
  nicknameHelp: 'Ezen a néven látnak a többiek a ranglistán. 3–16 betű, szám, szóköz, _ vagy -.',
  nicknamePlaceholder: 'Becenév',
  continue: 'Tovább',
  haveTransferCode: 'Játszottál már másik eszközön? Add meg az átviteli kódodat:',
  transferCodePlaceholder: 'XXXX-XXXX-XXXX',
  useCode: 'Kód beváltása',
  later: 'Később',

  thisWeek: 'Ezen a héten',
  allTime: 'Minden idők',
  everyone: 'Mindenki',
  noScoresYet: 'Még nincs eredmény. Légy te az első!',
  offline: 'Nincs internetkapcsolat.',
  loading: 'Betöltés…',
  players: (n) => `${n} játékos`,

  weeklyPlace: (place) => `Heti helyezés: ${place}`,
  newOnBoard: 'új',
  scoreQueued: 'Offline – az eredmény később kerül fel a ranglistára',
  ordinal: (n) => `${n}.`,

  settings: 'Beállítások',
  nickname: 'Becenév',
  save: 'Mentés',
  saved: 'Elmentve',
  transferCode: 'Átviteli kód',
  transferHelp:
    'Ezzel a kóddal másik eszközön is folytathatod ezt a játékost. Írd fel; egyszer használható, és új kód kérésekor a régi érvényét veszti.',
  showTransferCode: 'Új kód mutatása',
  useTransferHelp: 'Van kódod egy másik eszközről?',
  groups: 'Csoportok',
  deletePlayer: 'Játékosom törlése',
  deleteConfirm: 'Törlöd a játékosodat és az összes eredményedet? Ez nem vonható vissza.',
  deleted: 'A játékosodat töröltük.',

  createGroup: 'Csoport létrehozása',
  groupNamePlaceholder: 'Csoport neve',
  create: 'Létrehozás',
  joinGroup: 'Csatlakozás csoporthoz',
  joinCodePlaceholder: 'Csatlakozási kód',
  join: 'Csatlakozás',
  myGroups: 'Csoportjaim',
  noGroups: 'Még nem vagy egy csoportban sem.',
  members: (n) => `${n} tag`,
  code: 'Kód',
  owner: 'tulajdonos',
  showMembers: 'Tagok',
  leave: 'Kilépés',
  leaveConfirm: (name) => `Kilépsz a(z) „${name}” csoportból?`,
  rename: 'Átnevezés',
  renamePrompt: 'A csoport új neve:',
  newCode: 'Új kód',
  newCodeConfirm: 'Új csatlakozási kódot készítesz? A mostani érvényét veszti.',
  remove: 'Eltávolítás',
  removeConfirm: (name) => `Eltávolítod ${name} játékost a csoportból?`,
  deleteGroup: 'Törlés',
  deleteGroupConfirm: (name) => `Törlöd a(z) „${name}” csoportot mindenki számára?`,

  error: {
    network: 'Nincs internetkapcsolat. Próbáld újra később.',
    auth_failed: 'Nem sikerült bejelentkezni. Próbáld újra később.',
    nickname_length: 'A becenév 3–16 karakter hosszú lehet.',
    nickname_chars: 'Csak betű, szám, szóköz, _ és - használható.',
    nickname_blocked: 'Kérlek, válassz másik becenevet.',
    nickname_taken: 'Ez a becenév már foglalt.',
    transfer_code_invalid: 'Ez az átviteli kód nem érvényes.',
    has_own_player:
      'Ezen az eszközön már van játékos eredményekkel. Előbb töröld a Beállításokban, aztán váltsd be a kódot.',
    group_name_length: 'A csoport neve 1–30 karakter lehet.',
    group_name_blocked: 'Kérlek, válassz másik csoportnevet.',
    group_not_found: 'Nincs csoport ezzel a kóddal.',
    group_full: 'Ez a csoport megtelt (100 tag).',
    not_owner: 'Ezt csak a csoport tulajdonosa teheti meg.',
    not_member: 'Nem vagy tagja ennek a csoportnak.',
    rate_limited: 'Túl sok játék egy órán belül; az eredmény később kerül fel.',
    other: 'Valami hiba történt. Próbáld újra később.',
  },
}

export function errorText(e: unknown): string {
  const code = e instanceof Error ? e.message : 'other'
  return t.error[code] ?? t.error.other
}

/** Hungarian on Hungarian devices, English everywhere else. */
export const locale = navigator.language.toLowerCase().startsWith('hu') ? 'hu' : 'en'
export const t: Strings = locale === 'hu' ? hu : en

const integer = new Intl.NumberFormat(locale)
const percent = new Intl.NumberFormat(locale, { style: 'percent' })
const twoDecimals = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const formatInt = (n: number) => integer.format(n)
export const formatPercent = (fraction: number) => percent.format(fraction)
export const formatSeconds = (millis: number | null) =>
  millis === null ? '–' : `${twoDecimals.format(millis / 1000)} ${t.seconds}`

document.documentElement.lang = locale
