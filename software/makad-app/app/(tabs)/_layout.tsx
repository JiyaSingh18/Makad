import { Tabs } from 'expo-router'
import { View } from 'react-native'
import { Mark } from '@/src/ui/kit'
import { hexAlpha, palette, type, useTheme } from '@/src/ui/theme'

function Glyph({ id, color }: { id: string; color: string }) {
  if (id === 'home') return <Mark size={16} color={color} />
  if (id === 'drive') {
    return (
      <View style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: color, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: color }} />
      </View>
    )
  }
  if (id === 'face') return <View style={{ width: 16, height: 9, borderRadius: 5, backgroundColor: color }} />
  if (id === 'talk') {
    return (
      <View style={{ width: 16, height: 16, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <View style={{ width: 3, height: 7, backgroundColor: color }} />
        <View style={{ width: 3, height: 14, backgroundColor: color }} />
        <View style={{ width: 3, height: 5, backgroundColor: color }} />
      </View>
    )
  }
  return (
    <View style={{ width: 16, height: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 2 }}>
      {[0, 1, 2, 3].map((n) => (
        <View key={n} style={{ width: 6, height: 6, borderRadius: 1, backgroundColor: color }} />
      ))}
    </View>
  )
}

export default function TabLayout() {
  const { accent, fontsReady } = useTheme()
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: accent,
        tabBarInactiveTintColor: palette.dim,
        tabBarStyle: {
          backgroundColor: palette.bgSunken,
          borderTopColor: hexAlpha(accent, 0.2),
          borderTopWidth: 1,
          height: 64,
          paddingTop: 6,
          paddingBottom: 8,
          position: 'relative',
        },
        tabBarLabelStyle: {
          fontFamily: fontsReady ? type.displaySemi : undefined,
          fontSize: 10,
          letterSpacing: 0.8,
          textTransform: 'uppercase',
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color }) => <Glyph id="home" color={String(color)} /> }} />
      <Tabs.Screen name="drive" options={{ title: 'Drive', tabBarIcon: ({ color }) => <Glyph id="drive" color={String(color)} /> }} />
      <Tabs.Screen name="face" options={{ title: 'Face', tabBarIcon: ({ color }) => <Glyph id="face" color={String(color)} /> }} />
      <Tabs.Screen name="talk" options={{ title: 'Talk', tabBarIcon: ({ color }) => <Glyph id="talk" color={String(color)} /> }} />
      <Tabs.Screen name="bay" options={{ title: 'Bay', tabBarIcon: ({ color }) => <Glyph id="bay" color={String(color)} /> }} />
    </Tabs>
  )
}
