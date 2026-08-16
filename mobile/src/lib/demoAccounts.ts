export type RoleId = 'operator' | 'safety_officer';

export interface DemoAccount {
  role: RoleId;
  email: string;
  password: string;
  displayName: string;
  roleLabel: string;
}

/**
 * Pre-seeded Supabase accounts (see supabase/schema.sql) so Role Select is a
 * single tap on stage — nobody types a password during the demo. The
 * password here is a placeholder; set the real one via
 * EXPO_PUBLIC_DEMO_PASSWORD when you create the accounts (README "Supabase
 * setup"), so it isn't hard-coded in the repo.
 */
const DEMO_PASSWORD = process.env.EXPO_PUBLIC_DEMO_PASSWORD ?? 'pitguard-demo-2026';

export const DEMO_ACCOUNTS: Record<RoleId, DemoAccount> = {
  operator: {
    role: 'operator',
    email: 'rakesh@pitguard.demo',
    password: DEMO_PASSWORD,
    displayName: 'Rakesh K.',
    roleLabel: 'Excavator Operator, Crew B',
  },
  safety_officer: {
    role: 'safety_officer',
    email: 'menon@pitguard.demo',
    password: DEMO_PASSWORD,
    displayName: 'S. Menon',
    roleLabel: 'Safety Officer',
  },
};
