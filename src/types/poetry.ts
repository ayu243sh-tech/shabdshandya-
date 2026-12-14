export type PoemEra = 'शास्त्रीय' | 'समकालीन';
export type PoemForm = 'ग़ज़ल' | 'नज़्म' | 'दोहा' | 'मुक्तछंद' | 'गीत';
export type PoemLanguage = 'हिंदी' | 'उर्दू' | 'हिंदुस्तानी';
export type CritiqueAspect = 'भाव' | 'छंद-लय' | 'बिंब' | 'शब्द-चयन' | 'विमर्श';

export interface AlankarNote {
  name: string;
  explanation: string;
}

export interface FarhangEntry {
  word: string;
  meaning: string;
}

export interface PoeticAnalysis {
  bhavarth: string;
  ras: string;
  chhandCraft: string;
  alankar: AlankarNote[];
  farhang: FarhangEntry[];
}

export interface Poem {
  id: string;
  title: string;
  poetName: string;
  era: PoemEra;
  form: PoemForm;
  language: PoemLanguage;
  moods: string[];
  lines: string[];
  blankReason?: string;
  hindiLines?: string[];
  sceneryUrl: string;
  sceneryCaption: string;
  sceneryMood: string;
  scenerySvg?: string;
  authorUid: string;
  isPublic: boolean;
  critiqueCount: number;
  createdAtMs?: number;
  isCanonical?: boolean;
  defaultAnalysis?: PoeticAnalysis;
}

export interface Critique {
  id: string;
  poemId: string;
  lineIndex: number;
  lineExcerpt: string;
  authorUid: string;
  authorName: string;
  aspect: CritiqueAspect;
  body: string;
  createdAtMs?: number;
}

export interface UserPreferenceProfile {
  uid: string;
  displayName: string;
  preferredMoods: string[];
  preferredForms: PoemForm[];
  savedPoemIds: string[];
}

export interface ReaderPresence {
  clientId: string;
  userId: string;
  displayName: string;
  lineIndex: number;
  isTyping: boolean;
}

export interface CuratedRecommendation {
  poemId: string;
  reason: string;
}

export interface SceneryOption {
  key: string;
  title: string;
  sceneryCaption: string;
  sceneryUrl: string;
  reason: string;
}

export const ALL_MOODS = [
  'शांत',
  'विरह',
  'शृंगार',
  'करुण',
  'प्रकृति',
  'दर्शन',
  'उल्लास',
  'विद्रोह',
] as const;

export const ALL_FORMS: PoemForm[] = ['ग़ज़ल', 'नज़्म', 'दोहा', 'मुक्तछंद', 'गीत'];
export const ALL_ERAS: PoemEra[] = ['शास्त्रीय', 'समकालीन'];
export const ALL_LANGUAGES: PoemLanguage[] = ['हिंदी', 'उर्दू', 'हिंदुस्तानी'];
export const CRITIQUE_ASPECTS: CritiqueAspect[] = ['भाव', 'छंद-लय', 'बिंब', 'शब्द-चयन', 'विमर्श'];

export type StoryGenre = 'प्रेम कथा' | 'जीवन दर्शन' | 'संस्मरण' | 'लोक कथा';
export type StoryStatus = 'पूर्ण कथा' | 'क्रमशः (जारी है…)';

export interface StoryScene {
  sceneNumber: number;
  sceneTitle: string;
  sceneSetting: string;
  sceneImageUrl: string;
  sceneSvg?: string;
  narrative: string;
}

export interface HindiStory {
  id: string;
  title: string;
  authorName: string;
  genre: StoryGenre;
  moods: string[];
  summary: string;
  coverImageUrl: string;
  statusText: StoryStatus;
  scenes: StoryScene[];
  authorUid: string;
  isPublic: boolean;
  createdAtMs?: number;
  isCanonical?: boolean;
}

export interface StoryNote {
  id: string;
  storyId: string;
  sceneIndex: number;
  authorUid: string;
  authorName: string;
  body: string;
  createdAtMs?: number;
}

export const ALL_STORY_GENRES: StoryGenre[] = [
  'प्रेम कथा',
  'जीवन दर्शन',
  'संस्मरण',
  'लोक कथा',
];

export interface PoetPublicProfile {
  uid: string;
  displayName: string;
  bio: string;
  favoriteForm: PoemForm;
  followersCount: number;
  followingCount: number;
  createdAtMs?: number;
}

export interface UserConnection {
  id: string;
  followerUid: string;
  targetUid: string;
  followerName: string;
  targetName: string;
  createdAtMs?: number;
}

export interface PoemLike {
  id: string;
  poemId: string;
  userUid: string;
  userName: string;
  createdAtMs?: number;
}

export type NotificationType = 'like' | 'critique' | 'follow';

export interface AppNotification {
  id: string;
  recipientUid: string;
  senderUid: string;
  senderName: string;
  type: NotificationType;
  targetType: 'poem' | 'story' | 'poet';
  targetId: string;
  targetTitle: string;
  message: string;
  read: boolean;
  createdAtMs?: number;
}


