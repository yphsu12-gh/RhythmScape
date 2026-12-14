import { useEffect, useState } from 'react';
import { onVoicesReady } from './audio/narrator';
import type { ActivityRecord, IndoorActivityId, LandscapeId, TimbreId } from './data/types';
import { loadPrefs, savePrefs, type Prefs } from './lib/storage';
import { Home } from './screens/Home';
import { IndoorSetup } from './screens/IndoorSetup';
import { StorySelect } from './screens/StorySelect';
import { IndoorPlayer } from './screens/IndoorPlayer';
import { OutdoorRoutes } from './screens/OutdoorRoutes';
import { OutdoorPlayer } from './screens/OutdoorPlayer';
import { Summary } from './screens/Summary';
import { Records } from './screens/Records';
import { About } from './screens/About';

export interface IndoorConfig {
  activityId: IndoorActivityId;
  durationMin: number;
  baseBpm: number;
  beatMappingId: string;
  timbre: TimbreId;
  storyId?: string;
}

export interface OutdoorConfig {
  startLandscape: LandscapeId;
  baseBpm: number;
}

export type SessionResult = Omit<ActivityRecord, 'feedback' | 'id' | 'appVersion'>;

type Route =
  | { name: 'home' }
  | { name: 'indoorSetup' }
  | { name: 'storySelect'; cfg: IndoorConfig }
  | { name: 'indoorPlayer'; cfg: IndoorConfig }
  | { name: 'outdoorRoutes' }
  | { name: 'outdoorPlayer'; cfg: OutdoorConfig }
  | { name: 'summary'; result: SessionResult }
  | { name: 'records' }
  | { name: 'about' };

export default function App() {
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const [indoorDraft, setIndoorDraft] = useState<IndoorConfig | null>(null);

  const updatePrefs = (p: Partial<Prefs>) => {
    const next = { ...prefs, ...p };
    setPrefs(next);
    savePrefs(next);
  };

  useEffect(() => {
    document.documentElement.style.fontSize = prefs.largeText ? '118.75%' : '100%';
  }, [prefs.largeText]);

  useEffect(() => onVoicesReady(() => {}), []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route.name]);

  const home = () => setRoute({ name: 'home' });

  switch (route.name) {
    case 'home':
      return (
        <Home
          prefs={prefs}
          onPrefs={updatePrefs}
          onIndoor={() => setRoute({ name: 'indoorSetup' })}
          onOutdoor={() => setRoute({ name: 'outdoorRoutes' })}
          onRecords={() => setRoute({ name: 'records' })}
          onAbout={() => setRoute({ name: 'about' })}
        />
      );
    case 'indoorSetup':
      return (
        <IndoorSetup
          initial={indoorDraft}
          prefs={prefs}
          onPrefs={updatePrefs}
          onBack={home}
          onNext={(cfg) => {
            setIndoorDraft(cfg);
            setRoute({ name: 'storySelect', cfg });
          }}
        />
      );
    case 'storySelect':
      return (
        <StorySelect
          cfg={route.cfg}
          onBack={() => setRoute({ name: 'indoorSetup' })}
          onStart={(storyId) => setRoute({ name: 'indoorPlayer', cfg: { ...route.cfg, storyId } })}
        />
      );
    case 'indoorPlayer':
      return (
        <IndoorPlayer
          cfg={route.cfg}
          ttsRate={prefs.ttsRate}
          onExit={() => setRoute({ name: 'storySelect', cfg: route.cfg })}
          onFinish={(result) => setRoute({ name: 'summary', result })}
        />
      );
    case 'outdoorRoutes':
      return <OutdoorRoutes onBack={home} onStart={(cfg) => setRoute({ name: 'outdoorPlayer', cfg })} />;
    case 'outdoorPlayer':
      return (
        <OutdoorPlayer
          cfg={route.cfg}
          onExit={() => setRoute({ name: 'outdoorRoutes' })}
          onFinish={(result) => setRoute({ name: 'summary', result })}
        />
      );
    case 'summary':
      return <Summary result={route.result} onHome={home} onRecords={() => setRoute({ name: 'records' })} />;
    case 'records':
      return <Records onBack={home} />;
    case 'about':
      return <About onBack={home} prefs={prefs} onPrefs={updatePrefs} />;
  }
}
