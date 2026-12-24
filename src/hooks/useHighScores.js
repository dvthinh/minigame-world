import { useState, useEffect, useCallback } from 'react';
import storageService from '../services/storage';

export function useHighScores(gameId = null) {
  const [profile, setProfile] = useState(() => storageService.getProfile());

  useEffect(() => {
    return storageService.subscribe((nextProfile) => {
      setProfile({ ...nextProfile });
    });
  }, []);

  const gameRecord = gameId ? storageService.getGameScore(gameId) : null;

  const recordScore = useCallback(
    (targetGameId, score, options) => {
      return storageService.recordScore(targetGameId, score, options);
    },
    []
  );

  const recordGameStart = useCallback((targetGameId) => {
    storageService.recordGameStart(targetGameId);
  }, []);

  return {
    scores: profile.scores,
    recentlyPlayed: profile.recentlyPlayed,
    lastPlayedGameId: profile.lastPlayedGameId,
    bestScore: gameRecord ? gameRecord.bestScore : 0,
    gameRecord,
    recordScore,
    recordGameStart,
  };
}

export default useHighScores;
