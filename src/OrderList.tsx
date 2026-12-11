import { SymbolView } from 'expo-symbols';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';

const ROW = 46;
const MINT = '#24dfb2';

type Control = { grab: (i: number) => void; move: (dy: number) => void; drop: (dy: number) => void };

// The handle of one row. It takes the touch at once, so the list around it does not scroll or close.
function Handle({ index, control }: { index: number; control: RefObject<Control> }) {
  const at = useRef(index);
  useEffect(() => { at.current = index; });
  // the handlers only run on touches, never while drawing
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => control.current?.grab(at.current),
    onPanResponderMove: (_, g) => control.current?.move(g.dy),
    onPanResponderRelease: (_, g) => control.current?.drop(g.dy),
    onPanResponderTerminate: () => control.current?.drop(0),
  }));
  return (
    <View {...pan.panHandlers} style={s.handle} hitSlop={{ left: 20, right: 10 }}>
      <SymbolView name="line.3.horizontal" size={20} tintColor="#8e8e93" />
    </View>
  );
}

// A short list that is reordered by dragging the handle on the right of a row.
export function OrderList({ ids, names, onChange, onDrag }: {
  ids: string[]; names: Record<string, string>; onChange: (ids: string[]) => void; onDrag: (on: boolean) => void;
}) {
  const [drag, setDrag] = useState<{ from: number; dy: number } | null>(null);
  const control = useRef<Control>(null);
  const live = useRef({ ids, onChange, onDrag, from: -1 });
  useEffect(() => {
    live.current = { ...live.current, ids, onChange, onDrag };
    (control as { current: Control | null }).current = {
      grab: (i) => { live.current.from = i; live.current.onDrag(true); setDrag({ from: i, dy: 0 }); },
      move: (dy) => { if (live.current.from >= 0) setDrag({ from: live.current.from, dy }); },
      drop: (dy) => {
        const { from, ids: now, onChange: change, onDrag: dragging } = live.current;
        live.current.from = -1;
        setDrag(null);
        dragging(false);
        if (from < 0) return;
        const to = Math.max(0, Math.min(now.length - 1, Math.round(from + dy / ROW)));
        if (to === from) return;
        const next = [...now];
        next.splice(to, 0, ...next.splice(from, 1));
        change(next);
      },
    };
  });

  const to = drag ? Math.max(0, Math.min(ids.length - 1, Math.round(drag.from + drag.dy / ROW))) : -1;
  const shift = (i: number) => {
    if (!drag) return 0;
    if (i === drag.from) return drag.dy;
    if (drag.from < to && i > drag.from && i <= to) return -ROW;
    if (drag.from > to && i < drag.from && i >= to) return ROW;
    return 0;
  };
  return (
    <View style={{ height: ids.length * ROW }}>
      {ids.map((id, i) => (
        <View key={id} style={[s.row, { top: i * ROW, transform: [{ translateY: shift(i) }], zIndex: drag?.from === i ? 1 : 0 }, drag?.from === i && s.lifted]}>
          <Text style={s.num}>{i + 1}</Text>
          <Text style={s.name} numberOfLines={1}>{names[id] ?? id}</Text>
          <Handle index={i} control={control as RefObject<Control>} />
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { position: 'absolute', left: 0, right: 0, height: ROW - 6, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14, borderRadius: 12, backgroundColor: '#1c1c1e' },
  lifted: { backgroundColor: '#26262a', borderWidth: 1, borderColor: MINT },
  num: { color: MINT, fontSize: 15, fontWeight: '600', width: 18 },
  name: { color: '#f5f5f7', fontSize: 16, flex: 1 },
  handle: { width: 56, height: ROW - 6, alignItems: 'center', justifyContent: 'center' },
});
