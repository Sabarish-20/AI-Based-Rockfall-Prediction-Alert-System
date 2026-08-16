import { create } from 'zustand';

import { DEMO_ACCOUNTS, type DemoAccount, type RoleId } from '@/lib/demoAccounts';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

interface SessionState {
  role: RoleId | null;
  account: DemoAccount | null;
  status: 'signed_out' | 'signing_in' | 'signed_in' | 'error';
  error: string | null;
  signInAs: (role: RoleId) => Promise<void>;
  signOut: () => Promise<void>;
}

export const useSession = create<SessionState>((set) => ({
  role: null,
  account: null,
  status: 'signed_out',
  error: null,

  signInAs: async (role) => {
    const account = DEMO_ACCOUNTS[role];
    set({ status: 'signing_in', error: null });

    // Local-only fallback: Supabase not configured (or offline) — still let
    // the presenter walk the demo. Auth/backend sync just won't be live.
    if (!isSupabaseConfigured) {
      set({ role, account, status: 'signed_in' });
      return;
    }

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: account.email,
        password: account.password,
      });
      if (error) throw error;
      set({ role, account, status: 'signed_in' });
    } catch (err) {
      // Still unblock the demo on a flaky/offline network — role select
      // must never leave the presenter stuck on a spinner.
      console.warn('[PitGuard] Supabase sign-in failed, continuing in local-only mode:', err);
      set({ role, account, status: 'signed_in', error: err instanceof Error ? err.message : String(err) });
    }
  },

  signOut: async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut().catch(() => {});
    }
    set({ role: null, account: null, status: 'signed_out', error: null });
  },
}));
