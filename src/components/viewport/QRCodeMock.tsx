import React from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS, RADIUS } from '../../theme';
import { Ionicons } from '@expo/vector-icons';

interface QRCodeMockProps {
  size?: number;
  seed: string;
  foreground?: string;
}

const SIZE_MODULES = 25;

const hashString = (input: string): number => {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const mulberry32 = (seed: number) => {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const isFinderCell = (row: number, col: number, top: number, left: number): boolean => {
  const inRow = row >= top && row < top + 7;
  const inCol = col >= left && col < left + 7;
  if (!inRow || !inCol) return false;
  const r = row - top;
  const c = col - left;
  const border = r === 0 || r === 6 || c === 0 || c === 6;
  const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
  return border || core;
};

const QRCodeMock = ({ size = 200, seed, foreground = COLORS.primary }: QRCodeMockProps) => {
  const random = mulberry32(hashString(seed));
  const modules: boolean[][] = [];
  const reserved = (row: number, col: number): boolean =>
    isFinderCell(row, col, 0, 0) ||
    isFinderCell(row, col, 0, SIZE_MODULES - 7) ||
    isFinderCell(row, col, SIZE_MODULES - 7, 0) ||
    (row >= 9 && row <= 15 && col >= 9 && col <= 15);

  for (let row = 0; row < SIZE_MODULES; row += 1) {
    const line: boolean[] = [];
    for (let col = 0; col < SIZE_MODULES; col += 1) {
      const finder =
        isFinderCell(row, col, 0, 0) ||
        isFinderCell(row, col, 0, SIZE_MODULES - 7) ||
        isFinderCell(row, col, SIZE_MODULES - 7, 0);
      if (finder) {
        line.push(true);
      } else if (reserved(row, col)) {
        line.push(false);
      } else {
        line.push(random() > 0.52);
      }
    }
    modules.push(line);
  }

  const cell = size / SIZE_MODULES;

  return (
    <View style={[styles.qrWrapper, { width: size, height: size }]}>
      {modules.map((line, row) => (
        <View key={`qr-row-${row}`} style={styles.qrRow}>
          {line.map((filled, col) => (
            <View
              key={`qr-cell-${row}-${col}`}
              style={{
                width: cell,
                height: cell,
                backgroundColor: filled ? foreground : 'transparent',
              }}
            />
          ))}
        </View>
      ))}
      <View style={styles.logo}>
        <Ionicons name="cube-outline" size={22} color={COLORS.onPrimary} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  qrWrapper: {
    backgroundColor: COLORS.surface,
    padding: 0,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrRow: { flexDirection: 'row' },
  logo: {
    position: 'absolute',
    width: 42,
    height: 42,
    borderRadius: RADIUS.small + 2,
    backgroundColor: COLORS.primary,
    borderWidth: 3,
    borderColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default QRCodeMock;
