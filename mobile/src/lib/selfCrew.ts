import type { PitLayout } from '@/lib/localCache';
import type { RoleId } from '@/lib/demoAccounts';

/** Which roster entry the signed-in role corresponds to (there's no real
 * GPS/BLE in this demo -- the two personas' fixed pit position is derived
 * from their crew roster entry, see backend/tools/pit_fixtures.py). */
export function findSelfCrewMember(pitLayout: PitLayout | null, role: RoleId | null) {
  if (!pitLayout || !role) return undefined;
  return pitLayout.crew.find((c) =>
    role === 'safety_officer' ? c.role_label === 'Safety Officer' : c.role_label.includes('Excavator Operator')
  );
}

export function findHomeBench(pitLayout: PitLayout | null, role: RoleId | null) {
  const self = findSelfCrewMember(pitLayout, role);
  if (!pitLayout || !self) return undefined;
  return pitLayout.benches.find((_, idx) => idx + 1 === self.home_bench_id);
}
