import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { nexus, GameApp } from './nexus';

type Saved = {
  added: string[];
  removed: string[];
  favs: string[];
  recent: string[];
  privateApps: string[];
};

const empty: Saved = { added: [], removed: [], favs: [], recent: [], privateApps: [] };

export function useLibrary() {
  const [apps, setApps] = useState<GameApp[]>([]);
  const [saved, setSaved] = useState<Saved>(empty);
  const [ready, setReady] = useState(false);
  const [loadingApps, setLoadingApps] = useState(true);

  const fail = useCallback((error: unknown) => {
    Alert.alert('NEXUS', error instanceof Error ? error.message : String(error));
  }, []);

  useEffect(() => {
    let mounted = true;
    nexus.getLaunchableApps()
      .then(result => { if (mounted) setApps(result); })
      .catch(fail)
      .finally(() => { if (mounted) setLoadingApps(false); });
    AsyncStorage.getItem('nexus-library-v2')
      .then(value => {
        if (!mounted) return;
        if (value) {
          const parsed = JSON.parse(value) as Partial<Saved>;
          setSaved({
            added: parsed.added ?? [],
            removed: parsed.removed ?? [],
            favs: parsed.favs ?? [],
            recent: parsed.recent ?? [],
            privateApps: parsed.privateApps ?? [],
          });
        }
      })
      .catch(fail)
      .finally(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, [fail]);

  useEffect(() => {
    if (ready) AsyncStorage.setItem('nexus-library-v2', JSON.stringify(saved)).catch(fail);
  }, [saved, ready, fail]);

  const has = useCallback((app: GameApp) =>
    saved.added.includes(app.pkg) || (app.isGame && !saved.removed.includes(app.pkg)),
  [saved.added, saved.removed]);

  const toggle = useCallback((app: GameApp) => setSaved(current => {
    const isListed = current.added.includes(app.pkg) || (app.isGame && !current.removed.includes(app.pkg));
    return isListed
      ? { ...current, added: current.added.filter(pkg => pkg !== app.pkg), removed: [...new Set([...current.removed, app.pkg])] }
      : { ...current, removed: current.removed.filter(pkg => pkg !== app.pkg), added: [...new Set([...current.added, app.pkg])] };
  }), []);

  const fav = useCallback((app: GameApp) => setSaved(current => ({
    ...current,
    favs: current.favs.includes(app.pkg)
      ? current.favs.filter(pkg => pkg !== app.pkg)
      : [...current.favs, app.pkg],
  })), []);

  const togglePrivate = useCallback((app: GameApp) => setSaved(current => ({
    ...current,
    privateApps: current.privateApps.includes(app.pkg)
      ? current.privateApps.filter(pkg => pkg !== app.pkg)
      : [...current.privateApps, app.pkg],
  })), []);

  const isPrivate = useCallback((app: GameApp) => saved.privateApps.includes(app.pkg), [saved.privateApps]);

  const launch = useCallback(async (app: GameApp, hudEnabled = false) => {
    try {
      // Android controls other apps' lifecycle; this only lets NEXUS release its own temporary objects.
      await nexus.prepareForGame();
      if (hudEnabled) await nexus.startHudOverlay().catch(() => false);
      await nexus.launchGame(app.pkg);
      setSaved(current => ({ ...current, recent: [app.pkg, ...current.recent.filter(pkg => pkg !== app.pkg)].slice(0, 6) }));
    } catch (error) {
      fail(error);
    }
  }, [fail]);

  const games = useMemo(() => apps
    .filter(has)
    .sort((a, b) => Number(saved.favs.includes(b.pkg)) - Number(saved.favs.includes(a.pkg)) || a.name.localeCompare(b.name)),
  [apps, has, saved.favs]);

  const privateGames = useMemo(() => apps.filter(app => saved.privateApps.includes(app.pkg)), [apps, saved.privateApps]);
  const recent = useMemo(() => saved.recent.map(pkg => apps.find(app => app.pkg === pkg)).filter((app): app is GameApp => !!app), [apps, saved.recent]);

  return {
    apps, games, privateGames, recent, favs: saved.favs,
    ready, loadingApps, has, toggle, fav, togglePrivate, isPrivate, launch,
  };
}

export type Library = ReturnType<typeof useLibrary>;
