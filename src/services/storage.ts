export interface GameScoreRecord {
  bestScore: number;
  lastScore: number;
  gamesPlayed: number;
  totalScore: number;
  lastPlayedAt: string | null;
}

export interface RecentlyPlayedEntry {
  gameId: string;
  playedAt: string;
}

export interface GameSettings {
  soundEnabled: boolean;
  volume: number;
  showTrajectory: boolean;
  showPlacementHints: boolean;
}

export interface PlayerProfileData {
  version: number;
  userId: string;
  scores: Record<string, GameScoreRecord>;
  recentlyPlayed: RecentlyPlayedEntry[];
  lastPlayedGameId: string | null;
  settings: GameSettings;
}

/**
 * StorageAdapter interface designed so the persistence layer can later
 * be swapped from LocalStorage to a REST/GraphQL backend with user accounts.
 */
export interface StorageAdapter {
  load(): PlayerProfileData;
  save(data: PlayerProfileData): void;
  clear(): void;
}

const STORAGE_KEY = 'minigame_world_profile_v1';

const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  volume: 0.7,
  showTrajectory: true,
  showPlacementHints: true,
};

function createDefaultProfile(): PlayerProfileData {
  return {
    version: 1,
    userId: 'local-guest',
    scores: {},
    recentlyPlayed: [],
    lastPlayedGameId: null,
    settings: { ...DEFAULT_SETTINGS },
  };
}

class LocalStorageAdapter implements StorageAdapter {
  private memoryFallback: PlayerProfileData | null = null;

  private isAvailable(): boolean {
    try {
      return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
    } catch {
      return false;
    }
  }

  load(): PlayerProfileData {
    if (!this.isAvailable()) {
      if (!this.memoryFallback) {
        this.memoryFallback = createDefaultProfile();
      }
      return this.memoryFallback;
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return createDefaultProfile();
      }
      const parsed = JSON.parse(raw) as Partial<PlayerProfileData>;
      return {
        ...createDefaultProfile(),
        ...parsed,
        settings: {
          ...DEFAULT_SETTINGS,
          ...(parsed.settings || {}),
        },
        scores: parsed.scores || {},
        recentlyPlayed: Array.isArray(parsed.recentlyPlayed) ? parsed.recentlyPlayed : [],
      };
    } catch {
      return createDefaultProfile();
    }
  }

  save(data: PlayerProfileData): void {
    this.memoryFallback = data;
    if (!this.isAvailable()) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota / privacy mode write errors gracefully
    }
  }

  clear(): void {
    this.memoryFallback = createDefaultProfile();
    if (!this.isAvailable()) return;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore errors
    }
  }
}

type Listener = (profile: PlayerProfileData) => void;

class StorageService {
  private adapter: StorageAdapter;
  private cache: PlayerProfileData;
  private listeners = new Set<Listener>();

  constructor(adapter: StorageAdapter = new LocalStorageAdapter()) {
    this.adapter = adapter;
    this.cache = this.adapter.load();
  }

  setAdapter(adapter: StorageAdapter): void {
    this.adapter = adapter;
    this.cache = this.adapter.load();
    this.notify();
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener(this.cache);
    }
  }

  private commit(next: PlayerProfileData): void {
    this.cache = next;
    this.adapter.save(next);
    this.notify();
  }

  getProfile(): PlayerProfileData {
    return this.cache;
  }

  getSettings(): GameSettings {
    return this.cache.settings;
  }

  updateSettings(partial: Partial<GameSettings>): GameSettings {
    const nextSettings: GameSettings = {
      ...this.cache.settings,
      ...partial,
    };
    this.commit({
      ...this.cache,
      settings: nextSettings,
    });
    return nextSettings;
  }

  getGameScore(gameId: string): GameScoreRecord {
    return (
      this.cache.scores[gameId] || {
        bestScore: 0,
        lastScore: 0,
        gamesPlayed: 0,
        totalScore: 0,
        lastPlayedAt: null,
      }
    );
  }

  getAllScores(): Record<string, GameScoreRecord> {
    return this.cache.scores;
  }

  recordGameStart(gameId: string): void {
    const now = new Date().toISOString();
    const filtered = this.cache.recentlyPlayed.filter((entry) => entry.gameId !== gameId);
    const recentlyPlayed = [{ gameId, playedAt: now }, ...filtered].slice(0, 12);

    const existing = this.getGameScore(gameId);
    this.commit({
      ...this.cache,
      lastPlayedGameId: gameId,
      recentlyPlayed,
      scores: {
        ...this.cache.scores,
        [gameId]: {
          ...existing,
          lastPlayedAt: now,
        },
      },
    });
  }

  recordScore(gameId: string, score: number, options?: { isGameOver?: boolean }): {
    isNewBest: boolean;
    record: GameScoreRecord;
  } {
    const safeScore = Math.max(0, Math.floor(score));
    const existing = this.getGameScore(gameId);
    const isNewBest = safeScore > existing.bestScore;
    const now = new Date().toISOString();

    const updatedRecord: GameScoreRecord = {
      bestScore: isNewBest ? safeScore : existing.bestScore,
      lastScore: safeScore,
      gamesPlayed: options?.isGameOver ? existing.gamesPlayed + 1 : existing.gamesPlayed,
      totalScore: options?.isGameOver ? existing.totalScore + safeScore : existing.totalScore,
      lastPlayedAt: now,
    };

    const filtered = this.cache.recentlyPlayed.filter((entry) => entry.gameId !== gameId);
    const recentlyPlayed = [{ gameId, playedAt: now }, ...filtered].slice(0, 12);

    this.commit({
      ...this.cache,
      lastPlayedGameId: gameId,
      recentlyPlayed,
      scores: {
        ...this.cache.scores,
        [gameId]: updatedRecord,
      },
    });

    return { isNewBest, record: updatedRecord };
  }

  getRecentlyPlayed(): RecentlyPlayedEntry[] {
    return this.cache.recentlyPlayed;
  }

  getLastPlayedGameId(): string | null {
    return this.cache.lastPlayedGameId;
  }

  resetAllData(): void {
    this.adapter.clear();
    this.cache = createDefaultProfile();
    this.notify();
  }
}

export const storageService = new StorageService();
export default storageService;
