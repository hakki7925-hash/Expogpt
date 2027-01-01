import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { C, nexus } from '../nexus';

type HudData = {
  hz: number | null;
  cpu: number | null;
  temp: number | null;
  tempSource: string;
  ramUsed: number | null;
  ramTotal: number | null;
};

const empty: HudData = { hz: null, cpu: null, temp: null, tempSource: '', ramUsed: null, ramTotal: null };
const gb = (value: number) => `${(value / 1024 ** 3).toFixed(1)} GB`;

export default function StatusHud() {
  const [data, setData] = useState<HudData>(empty);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [display, cpu, thermal, memory] = await Promise.all([
          nexus.getDisplayModes(), nexus.getCpuInfo(), nexus.getThermalInfo(), nexus.getMemoryInfo(),
        ]);
        if (!active) return;
        setData({
          hz: display.current || null,
          cpu: cpu.ghz,
          temp: thermal.celsius,
          tempSource: thermal.source,
          ramUsed: Math.max(0, memory.total - memory.available),
          ramTotal: memory.total,
        });
      } catch {
        // Keep the last valid reading; unavailable sensors are displayed as dashes.
      }
    };
    void load();
    const timer = setInterval(() => { void load(); }, 2500);
    return () => { active = false; clearInterval(timer); };
  }, []);

  const values = [
    { label: 'HZ', value: data.hz ? `${Math.round(data.hz)}` : '—', suffix: 'Hz' },
    { label: 'CPU', value: data.cpu ? data.cpu.toFixed(2) : '—', suffix: 'GHz' },
    { label: data.tempSource === 'Pil' ? 'PİL' : 'TEMP', value: data.temp !== null ? `${Math.round(data.temp)}` : '—', suffix: '°C' },
    { label: 'RAM', value: data.ramUsed !== null && data.ramTotal !== null ? `${gb(data.ramUsed)} / ${gb(data.ramTotal)}` : '—', suffix: '' },
  ];

  return (
    <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line, backgroundColor: '#0D1016' }}>
      <View style={{ height: 2, backgroundColor: C.red, width: '24%', borderRadius: 2 }} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8, gap: 18, alignItems: 'center' }}>
        {values.map(item => (
          <View key={item.label} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
            <Text style={{ color: C.dim, fontSize: 9, fontWeight: '900', letterSpacing: 1 }}>{item.label}</Text>
            <Text style={{ color: C.text, fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{item.value}</Text>
            {!!item.suffix && <Text style={{ color: C.dim, fontSize: 9 }}>{item.suffix}</Text>}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
