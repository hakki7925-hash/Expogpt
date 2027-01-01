import { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { C, nexus, GameApp } from '../nexus';
import { Library } from '../useLibrary';

type Props = {
  lib: Library;
  privateMode: boolean;
  onTogglePrivate: () => void;
  hudEnabled: boolean;
  onToggleHud: () => void;
  onOpenLibrary: () => void;
};

const tinyLabel = { color: C.dim, fontSize: 9, fontWeight: '900' as const, letterSpacing: 1.5 };

function GameIcon({ app, size = 48 }: { app: GameApp; size?: number }) {
  return app.icon
    ? <Image source={{ uri: `data:image/png;base64,${app.icon}` }} resizeMode="contain" style={{ width: size, height: size, borderRadius: 10 }} />
    : <View style={{ width: size, height: size, borderRadius: 10, backgroundColor: C.redSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: C.red, fontSize: size * 0.42, fontWeight: '900' }}>N</Text>
      </View>;
}

function GameRow({ app, selected, onPress }: { app: GameApp; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, marginBottom: 7, borderRadius: 13, backgroundColor: selected ? C.redSoft : C.card, borderWidth: 1, borderColor: selected ? C.red : C.line }}>
      <GameIcon app={app} size={40} />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ color: selected ? C.text : '#CDD1DA', fontWeight: '800', fontSize: 12 }}>{app.name}</Text>
        <Text style={{ color: C.dim, fontSize: 9, marginTop: 3 }}>{app.isGame ? 'OYUN' : 'UYGULAMA'}</Text>
      </View>
      <Text style={{ color: selected ? C.red : C.dim, fontSize: 16, fontWeight: '900' }}>{selected ? '›' : '·'}</Text>
    </Pressable>
  );
}

function DetailPanel({ app, lib, privateMode, hudEnabled, onToggleHud }: {
  app: GameApp;
  lib: Library;
  privateMode: boolean;
  hudEnabled: boolean;
  onToggleHud: () => void;
}) {
  const [refreshModes, setRefreshModes] = useState<number[]>([]);
  const [currentRefresh, setCurrentRefresh] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    nexus.getDisplayModes().then(display => {
      if (!active) return;
      setRefreshModes(display.supported);
      setCurrentRefresh(display.current);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  const chooseRefresh = async (hz: number) => {
    try {
      await nexus.setPreferredRefreshRate(hz);
      setTimeout(() => nexus.getDisplayModes().then(d => setCurrentRefresh(d.current)).catch(() => undefined), 700);
    } catch (error) {
      Alert.alert('Ekran yenileme hızı', error instanceof Error ? error.message : String(error));
    }
  };

  const launch = async () => {
    setBusy(true);
    await lib.launch(app, hudEnabled);
    setBusy(false);
  };

  return (
    <View style={{ flex: 1, gap: 12 }}>
      <View style={{ flex: 1, minHeight: 210, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: C.line, backgroundColor: '#11151D' }}>
        <View style={{ position: 'absolute', top: -70, right: -50, width: 240, height: 240, borderRadius: 120, backgroundColor: '#3A1421', opacity: 0.8 }} />
        <View style={{ position: 'absolute', bottom: -70, left: -60, width: 190, height: 190, borderRadius: 100, backgroundColor: '#24121C', opacity: 0.8 }} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, gap: 12 }}>
          <View style={{ width: 92, height: 92, borderRadius: 24, backgroundColor: '#0A0C11', borderWidth: 1, borderColor: '#4E2631', alignItems: 'center', justifyContent: 'center' }}>
            <GameIcon app={app} size={68} />
          </View>
          <Text style={{ color: C.text, fontSize: 22, fontWeight: '900', textAlign: 'center' }} numberOfLines={2}>{app.name}</Text>
          <Text style={{ color: C.dim, fontSize: 9, fontWeight: '900', letterSpacing: 2 }}>{privateMode ? 'NEXUS ÖZEL ALAN' : 'OYUN MERKEZİ'}</Text>
          <Pressable onPress={launch} disabled={busy} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, backgroundColor: C.red, paddingHorizontal: 27, paddingVertical: 12, borderRadius: 11, minWidth: 170, opacity: busy ? 0.6 : 1 }}>
            <Text style={{ color: 'white', fontSize: 12, fontWeight: '900', letterSpacing: 1 }}>{busy ? 'HAZIRLANIYOR…' : '▶  OYUNU BAŞLAT'}</Text>
          </Pressable>
          <Text style={{ color: '#777E8D', fontSize: 9, textAlign: 'center' }}>Başlatmadan önce NEXUS kendi kaynaklarını serbest bırakır.</Text>
        </View>
      </View>

      <View style={{ backgroundColor: C.card, borderRadius: 15, borderWidth: 1, borderColor: C.line, padding: 13, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text style={tinyLabel}>OYUN İÇİ HUD</Text>
            <Text style={{ color: C.text, fontSize: 12, fontWeight: '800', marginTop: 4 }}>Performans çubuğu</Text>
          </View>
          <Pressable onPress={onToggleHud} style={{ borderWidth: 1, borderColor: hudEnabled ? C.red : C.line, borderRadius: 20, backgroundColor: hudEnabled ? C.redSoft : C.surface, paddingHorizontal: 13, paddingVertical: 8 }}>
            <Text style={{ color: hudEnabled ? C.red : C.text, fontWeight: '900', fontSize: 10 }}>{hudEnabled ? 'AÇIK  ●' : 'ETKİNLEŞTİR'}</Text>
          </Pressable>
        </View>
        <Text style={{ color: C.dim, fontSize: 10, lineHeight: 15 }}>İzin verildiğinde oyun ekranının üstünde Hz, CPU frekansı, sıcaklık ve RAM bilgilerini gösterir.</Text>
      </View>

      <View style={{ backgroundColor: C.card, borderRadius: 15, borderWidth: 1, borderColor: C.line, padding: 13, gap: 9 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={tinyLabel}>EKRAN MODU</Text>
          <Text style={{ color: C.text, fontWeight: '900', fontSize: 11 }}>{currentRefresh ? `${Math.round(currentRefresh)} Hz` : '—'}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {refreshModes.map(hz => (
            <Pressable key={hz} onPress={() => chooseRefresh(hz)} style={{ borderRadius: 8, paddingVertical: 7, paddingHorizontal: 12, backgroundColor: currentRefresh && Math.round(currentRefresh) === Math.round(hz) ? C.redSoft : C.surface, borderWidth: 1, borderColor: currentRefresh && Math.round(currentRefresh) === Math.round(hz) ? C.red : C.line }}>
              <Text style={{ color: C.text, fontSize: 10, fontWeight: '800' }}>{Math.round(hz)} Hz</Text>
            </Pressable>
          ))}
        </View>
        <Text style={{ color: C.dim, fontSize: 9 }}>Seçim cihazın ekran ve üretici yazılımı tarafından kabul edilirse uygulanır.</Text>
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable onPress={() => lib.togglePrivate(app)} style={{ flex: 1, padding: 12, borderRadius: 11, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, alignItems: 'center' }}>
          <Text style={{ color: C.text, fontSize: 10, fontWeight: '800' }}>{lib.isPrivate(app) ? '−  ÖZEL ALANDAN ÇIKAR' : '+  ÖZEL ALANA EKLE'}</Text>
        </Pressable>
        <Pressable onPress={() => lib.fav(app)} style={{ paddingHorizontal: 16, paddingVertical: 12, borderRadius: 11, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, alignItems: 'center' }}>
          <Text style={{ color: C.red, fontSize: 17 }}>{lib.favs.includes(app.pkg) ? '★' : '☆'}</Text>
        </Pressable>
      </View>
      <Pressable onPress={() => nexus.openAppManagementSettings().catch(error => Alert.alert('Uygulama ayarları', error instanceof Error ? error.message : String(error)))} style={{ padding: 10, alignItems: 'center' }}>
        <Text style={{ color: C.dim, fontSize: 9, fontWeight: '800', letterSpacing: 1 }}>ANDROID UYGULAMA YÖNETİMİNİ AÇ  ↗</Text>
      </Pressable>
    </View>
  );
}

export default function Dashboard({ lib, privateMode, onTogglePrivate, hudEnabled, onToggleHud, onOpenLibrary }: Props) {
  const { width } = useWindowDimensions();
  const landscape = width > 650;
  const visibleGames = privateMode ? lib.privateGames : lib.games;
  const [selectedPkg, setSelectedPkg] = useState('');
  const selected = useMemo(() => visibleGames.find(app => app.pkg === selectedPkg) ?? visibleGames[0], [visibleGames, selectedPkg]);

  useEffect(() => {
    if (selected && selected.pkg !== selectedPkg) setSelectedPkg(selected.pkg);
  }, [selected, selectedPkg]);

  if (!lib.ready || lib.loadingApps) {
    return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}><Text style={{ color: C.dim }}>Oyun kütüphanesi hazırlanıyor…</Text></View>;
  }

  const gameList = (
    <View style={{ flex: 1, minHeight: 170 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 9 }}>
        <Text style={tinyLabel}>{privateMode ? 'ÖZEL ALAN' : 'OYUN KÜTÜPHANESİ'}  ·  {visibleGames.length}</Text>
        <Pressable onPress={onTogglePrivate} style={{ borderRadius: 20, borderWidth: 1, borderColor: privateMode ? C.red : C.line, paddingVertical: 6, paddingHorizontal: 10, backgroundColor: privateMode ? C.redSoft : C.surface }}>
          <Text style={{ color: privateMode ? C.red : C.dim, fontSize: 9, fontWeight: '900' }}>{privateMode ? '← TÜM OYUNLAR' : '▣ ÖZEL ALAN'}</Text>
        </Pressable>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
        {visibleGames.map(app => <GameRow key={app.pkg} app={app} selected={selected?.pkg === app.pkg} onPress={() => setSelectedPkg(app.pkg)} />)}
      </ScrollView>
    </View>
  );

  if (!visibleGames.length) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 }}>
        <Text style={{ color: C.red, fontSize: 38 }}>⌑</Text>
        <Text style={{ color: C.text, fontSize: 18, fontWeight: '900' }}>{privateMode ? 'Özel Alan boş' : 'Henüz oyun yok'}</Text>
        <Text style={{ color: C.dim, fontSize: 11, textAlign: 'center', lineHeight: 17 }}>{privateMode ? 'Kütüphaneden bir oyunu Özel Alan koleksiyonuna ekleyebilirsin.' : 'Başlatılabilir oyunları kütüphanene ekleyerek burada görebilirsin.'}</Text>
        <Pressable onPress={privateMode ? onTogglePrivate : onOpenLibrary} style={{ backgroundColor: C.red, borderRadius: 10, paddingHorizontal: 18, paddingVertical: 11 }}>
          <Text style={{ color: 'white', fontWeight: '900', fontSize: 10 }}>{privateMode ? 'TÜM OYUNLARA DÖN' : 'KÜTÜPHANEYİ AÇ'}</Text>
        </Pressable>
        {privateMode && <Text style={{ color: C.dim, fontSize: 9, textAlign: 'center' }}>Not: Bu, NEXUS içindeki ayrı bir listedir; Android kullanıcısı veya güvenli profil değildir.</Text>}
      </View>
    );
  }

  return (
    <View style={{ flex: 1, gap: 12 }}>
      {landscape ? (
        <View style={{ flex: 1, flexDirection: 'row', gap: 12 }}>
          <View style={{ width: '34%', maxWidth: 320, minWidth: 210 }}>{gameList}</View>
          {selected && <View style={{ flex: 1 }}><DetailPanel app={selected} lib={lib} privateMode={privateMode} hudEnabled={hudEnabled} onToggleHud={onToggleHud} /></View>}
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 18 }}>
          {selected && <View style={{ minHeight: 310 }}><DetailPanel app={selected} lib={lib} privateMode={privateMode} hudEnabled={hudEnabled} onToggleHud={onToggleHud} /></View>}
          {gameList}
        </ScrollView>
      )}
      {!privateMode && lib.recent.length > 0 && !landscape && (
        <Text style={{ color: C.dim, fontSize: 9, paddingBottom: 3 }}>SON OYNANAN: {lib.recent.slice(0, 3).map(app => app.name).join('  ·  ')}</Text>
      )}
      <View style={{ paddingBottom: 2 }}>
        <Text style={{ color: '#626977', fontSize: 9, textAlign: 'center' }}>Özel Alan, NEXUS içi ayrı koleksiyondur; Android kullanıcı profilini değiştirmez.</Text>
      </View>
    </View>
  );
}
