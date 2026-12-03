import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { getConfig } from './lib/config';
import { supabase } from './lib/supabase';
import type { Profile } from './lib/types';
import AuthScreen from './components/AuthScreen';
import Messenger from './components/Messenger';
import ProfileSetup from './components/ProfileSetup';
import SetupScreen from './components/SetupScreen';
import Splash from './components/Splash';

export default function App() {
  const [config, setConfig] = useState(getConfig());
  const [booting, setBooting] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileChecked, setProfileChecked] = useState(false);

  useEffect(() => {
    if (!config) {
      setBooting(false);
      return;
    }
    let alive = true;
    supabase()
      .auth.getSession()
      .then(({ data }) => {
        if (!alive) return;
        setSession(data.session);
        setBooting(false);
      })
      .catch(() => {
        if (alive) setBooting(false);
      });

    const { data: sub } = supabase().auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });

    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [config]);

  useEffect(() => {
    if (!session) {
      setProfile(null);
      setProfileChecked(false);
      return;
    }
    let alive = true;
    setProfileChecked(false);
    supabase()
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!alive) return;
        setProfile((data as Profile) ?? null);
        setProfileChecked(true);
      });
    return () => {
      alive = false;
    };
  }, [session]);

  if (!config) {
    return (
      <SetupScreen
        onDone={() => {
          setBooting(true);
          setConfig(getConfig());
        }}
      />
    );
  }

  if (booting) return <Splash />;

  if (!session) return <AuthScreen />;

  if (!profileChecked) return <Splash label="Загружаю профиль" />;

  if (!profile) return <ProfileSetup session={session} onDone={setProfile} />;

  return <Messenger session={session} profile={profile} />;
}
