import { useMemo, useState } from 'react';
import { FlatList, Image, Pressable, Text, TextInput, View } from 'react-native';
import { C, GameApp } from '../nexus';
import { Library } from '../useLibrary';

export default function Games({ lib, onBack }: { lib: Library; onBack: () => void }) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => lib.apps.filter(app => app.name.toLowerCase().includes(query.trim().toLowerCase())), [lib.apps, query]);

  const renderItem = ({ item }: { item: GameApp }) => {
    const listed = lib.has(item);
    const privateApp = lib.isPrivate(item);
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, marginBottom: 8, borderRadius: 13, backgroundColor: C.card, borderWidth: 1, borderColor: C.line }}>
        {item.icon
          ? <Image source={{ uri: `data:image/png;base64,${item.icon}` }} style={{ width: 42, height: 42, borderRadius: 9 }} />
          : <View style={{ width: 42, height: 42, borderRadius: 9, backgroundColor: C.redSoft, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.red, fontWeight: '900' }}>N</Text></View>}
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ color: C.text, fontWeight: '800', fontSize: 12 }}>{item.name}</Text>
          <Text numberOfLines={1} style={{ color: C.dim, fontSize: 9, marginTop: 3 }}>{item.isGame ? 'OYUN' : 'UYGULAMA'}{privateApp ? '  ·  ÖZEL ALAN' : ''}</Text>
        </View>
        <Pressable onPress={() => lib.togglePrivate(item)} style={{ padding: 8 }}>
          <Text style={{ color: privateApp ? C.red : C.dim, fontSize: 16 }}>{privateApp ? '▣' : '□'}</Text>
        </Pressable>
        <Pressable onPress={() => lib.toggle(item)} style={{ borderWidth: 1, borderColor: listed ? C.line : C.red, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: listed ? C.surface : C.redSoft }}>
          <Text style={{ color: listed ? C.dim : C.red, fontWeight: '900', fontSize: 9 }}>{listed ? 'LİSTEDE' : 'EKLE'}</Text>
        </Pressable>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View>
          <Text style={{ color: C.text, fontSize: 18, fontWeight: '900' }}>Kütüphane</Text>
          <Text style={{ color: C.dim, fontSize: 10, marginTop: 3 }}>{lib.apps.length} başlatılabilir uygulama</Text>
        </View>
        <Pressable onPress={onBack} style={{ borderRadius: 10, paddingVertical: 9, paddingHorizontal: 13, backgroundColor: C.redSoft, borderWidth: 1, borderColor: C.red }}>
          <Text style={{ color: C.red, fontWeight: '900', fontSize: 10 }}>OYUN ALANINA DÖN</Text>
        </Pressable>
      </View>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Uygulama veya oyun ara…"
        placeholderTextColor={C.dim}
        autoCapitalize="none"
        style={{ borderRadius: 11, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 11, color: C.text, fontSize: 12 }}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: C.dim, fontSize: 9, fontWeight: '900', letterSpacing: 1 }}>OYUNLARINI SEÇ  ·  ÖZEL ALAN İÇİN ▣</Text>
        <Text style={{ color: C.dim, fontSize: 9 }}>{filtered.length} sonuç</Text>
      </View>
      <FlatList
        data={filtered}
        keyExtractor={app => app.pkg}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 18 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<Text style={{ color: C.dim, textAlign: 'center', padding: 24 }}>Eşleşen uygulama bulunamadı.</Text>}
      />
    </View>
  );
}
