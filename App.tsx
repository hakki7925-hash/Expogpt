import { useState } from 'react';
import { Alert, Pressable, StatusBar, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { C, nexus } from './src/nexus';
import { useLibrary } from './src/useLibrary';
import Dashboard from './src/screens/Dashboard';
import Games from './src/screens/Games';
import StatusHud from './src/components/StatusHud';

export default function App() {
  const [tab, setTab] = useState<'space' | 'library'>('space');
  const [privateMode, setPrivateMode] = useState(false);
  const [hudEnabled, setHudEnabled] = useState(false);
  const lib = useLibrary();

  const toggleHud = async () => {
    try {
      if (hudEnabled) {
        await nexus.stopHudOverlay();
        setHudEnabled(false);
        return;
      }
      const started = await nexus.startHudOverlay();
      if (started) {
        setHudEnabled(true);
      } else {
        Alert.alert('Oyun içi HUD', 'NEXUS için diğer uygulamaların üzerinde gösterme izni açıldı. Ayarlardan izin verip buraya dön, ardından düğmeye tekrar bas.');
      }
    } catch (error) {
      Alert.alert('NEXUS HUD', error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'left', 'right', 'bottom']}>
        <StatusBar barStyle="light-content" backgroundColor={C.bg} />
        <View style={{ paddingHorizontal: 18, paddingTop: 8, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text style={{ color: C.text, fontSize: 21, fontWeight: '900', letterSpacing: 3 }}>NEXUS <Text style={{ color: C.red }}>//</Text></Text>
            <Text style={{ color: C.dim, fontSize: 9, fontWeight: '800', letterSpacing: 2 }}>GAME SPACE</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ borderWidth: 1, borderColor: hudEnabled ? C.red : C.line, backgroundColor: hudEnabled ? C.redSoft : C.surface, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 20 }}>
              <Text style={{ color: hudEnabled ? C.red : C.dim, fontSize: 9, fontWeight: '900', letterSpacing: 1 }}>{hudEnabled ? 'HUD AÇIK' : 'HUD KAPALI'}</Text>
            </View>
          </View>
        </View>
        <StatusHud />
        <View style={{ flex: 1, paddingHorizontal: 14, paddingTop: 12 }}>
          {tab === 'space'
            ? <Dashboard lib={lib} privateMode={privateMode} onTogglePrivate={() => setPrivateMode(value => !value)} hudEnabled={hudEnabled} onToggleHud={toggleHud} onOpenLibrary={() => setTab('library')} />
            : <Games lib={lib} onBack={() => setTab('space')} />}
        </View>
        <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: C.line, backgroundColor: '#0C0F14', paddingHorizontal: 10, paddingTop: 8, paddingBottom: 6, gap: 8 }}>
          <Pressable onPress={() => setTab('space')} style={{ flex: 1, padding: 11, borderRadius: 12, alignItems: 'center', backgroundColor: tab === 'space' ? C.redSoft : 'transparent' }}>
            <Text style={{ color: tab === 'space' ? C.red : C.dim, fontSize: 11, fontWeight: '900', letterSpacing: 1 }}>OYUN ALANI</Text>
          </Pressable>
          <Pressable onPress={() => setTab('library')} style={{ flex: 1, padding: 11, borderRadius: 12, alignItems: 'center', backgroundColor: tab === 'library' ? C.redSoft : 'transparent' }}>
            <Text style={{ color: tab === 'library' ? C.red : C.dim, fontSize: 11, fontWeight: '900', letterSpacing: 1 }}>KÜTÜPHANE</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
