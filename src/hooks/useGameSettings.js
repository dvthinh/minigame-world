import { useState, useEffect, useCallback } from 'react';
import storageService from '../services/storage';
import soundService from '../services/sound';

export function useGameSettings() {
  const [settings, setSettings] = useState(() => storageService.getSettings());

  useEffect(() => {
    soundService.configure(settings.soundEnabled, settings.volume);
  }, [settings.soundEnabled, settings.volume]);

  useEffect(() => {
    return storageService.subscribe((profile) => {
      setSettings(profile.settings);
    });
  }, []);

  const updateSettings = useCallback((partial) => {
    const next = storageService.updateSettings(partial);
    soundService.configure(next.soundEnabled, next.volume);
    return next;
  }, []);

  const toggleSound = useCallback(() => {
    const current = storageService.getSettings();
    const nextEnabled = !current.soundEnabled;
    const next = storageService.updateSettings({ soundEnabled: nextEnabled });
    soundService.configure(next.soundEnabled, next.volume);
    if (nextEnabled) {
      soundService.playButton();
    }
    return nextEnabled;
  }, []);

  return {
    settings,
    updateSettings,
    toggleSound,
  };
}

export default useGameSettings;
