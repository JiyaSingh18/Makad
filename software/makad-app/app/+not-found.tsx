import { Link, Stack } from 'expo-router'
import { View } from 'react-native'
import { Body, Title } from '@/src/ui/kit'
import { palette } from '@/src/ui/theme'

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Missing', headerShown: false }} />
      <View style={{ flex: 1, backgroundColor: palette.bg, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
        <Title>That bay is empty.</Title>
        <Body dim>This route is not part of Makad Control.</Body>
        <Link href="/" style={{ marginTop: 8 }}>
          <Body>Back to the dashboard</Body>
        </Link>
      </View>
    </>
  )
}
