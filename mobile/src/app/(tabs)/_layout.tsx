import { Ionicons } from '@expo/vector-icons';

import { Tabs } from 'expo-router';

import { useSession } from '@/state/session';
import { Colors, Palette } from '@/theme';

export default function TabsLayout() {
  const role = useSession((s) => s.role);
  const isSafetyOfficer = role === 'safety_officer';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Palette.blue,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: { height: 64, paddingBottom: 10, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="status"
        options={{
          title: 'My Status',
          tabBarIcon: ({ color, size }) => <Ionicons name="speedometer" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Pit Map',
          tabBarIcon: ({ color, size }) => <Ionicons name="map" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="crew"
        options={{
          title: 'Crew',
          href: isSafetyOfficer ? undefined : null,
          tabBarIcon: ({ color, size }) => <Ionicons name="people" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="log"
        options={{
          title: 'Incident Log',
          tabBarIcon: ({ color, size }) => <Ionicons name="document-text" color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
