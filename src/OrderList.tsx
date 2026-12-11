import { SymbolView } from 'expo-symbols';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';

const ROW = 46;
const MINT = '#24dfb2';

// A short list that is reordered by dragging the handle on the right of a row.
export function OrderList({ ids, names, onChange, onDrag }: {
  ids: string[]; names: Record<string, string>; onChange: (ids: string[]) => void; onDrag: (on: boolean) => void;
}) {
  const box = useRef<ComponentRef<typeof View>>(null);
  const live = useRef({ ids, onChange, onDrag });
  useEffect(() => { live.current = { ids, onChange, onDrag }; });
  const [drag, setDrag] = useState<{ from: number; dy: number } | null>(null);
  const grab = useRef(-1);

  const finish = (dy: number) => {
    const from = grab.current;
    grab.current = -1;
    setDrag(null);
    const { ids: now, onChange: change, onDrag: dragging } = live.current;
    dragging(false);
    if (from < 0) return;
    const to = Math.max(0, Math.min(now.length - 1, Math.round(from + dy / ROW)));
    if (to === from) return;
    const next = [...now];
    next.splice(to, 0, ...next.splice(from, 1));
    change(next);
  };
  // the handlers only run on touches, never while drawing
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (_, g) => {
      box.current?.measureInWindow((x, y, w) => {
        const i = Math.floor((g.y0 - y) / ROW);
        grab.current = g.x0 > x + w - 64 && i >= 0 && i < live.current.ids.length ? i : -1; // only the handle
        if (grab.current >= 0) { live.current.onDrag(true); setDrag({ from: grab.current, dy: 0 }); }
      });
    },
    onPanResponderMove: (_, g) => { if (grab.current >= 0) setDrag({ from: grab.current, dy: g.dy }); },
    onPanResponderRelease: (_, g) => finish(g.dy),
    onPanResponderTerminate: () => finish(0),
  }));

  const to = drag ? Math.max(0, Math.min(ids.length - 1, Math.round(drag.from + drag.dy / ROW))) : -1;
  const shift = (i: number) => {
    if (!drag) return 0;
    if (i === drag.from) return drag.dy;
    if (drag.from < to && i > drag.from && i <= to) return -ROW;
    if (drag.from > to && i < drag.from && i >= to) return ROW;
    return 0;
  };
  return (
    <View ref={box} style={{ height: ids.length * ROW }} {...pan.panHandlers}>
      {ids.map((id, i) => (
        <View key={id} style={[s.row, { top: i * ROW, transform: [{ translateY: shift(i) }], zIndex: drag?.from === i ? 1 : 0 }, drag?.from === i && s.lifted]}>
          <Text style={s.num}>{i + 1}</Text>
          <Text style={s.name} numberOfLines={1}>{names[id] ?? id}</Text>
          <SymbolView name="line.3.horizontal" size={18} tintColor="#8e8e93" />
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { position: 'absolute', left: 0, right: 0, height: ROW - 6, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, borderRadius: 12, backgroundColor: '#1c1c1e' },
  lifted: { backgroundColor: '#26262a', borderWidth: 1, borderColor: MINT },
  num: { color: MINT, fontSize: 15, fontWeight: '600', width: 18 },
  name: { color: '#f5f5f7', fontSize: 16, flex: 1 },
});
