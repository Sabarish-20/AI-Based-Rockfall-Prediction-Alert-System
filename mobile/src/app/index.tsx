import { Redirect } from 'expo-router';

import { useSession } from '@/state/session';

export default function Index() {
  const role = useSession((s) => s.role);
  return <Redirect href={role ? '/(tabs)/status' : '/role-select'} />;
}
