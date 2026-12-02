import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { toQR } from 'toqr';
import { COLORS } from '../../theme';

interface QRCodeRealProps {
  /** Nội dung thật cần mã hoá — thường là shareUrl của showroom. */
  value: string;
  size?: number;
  foreground?: string;
  background?: string;
  /** Vùng trắng bao quanh (theo chuẩn QR là 4 module). */
  quietZone?: number;
}

/**
 * Mã QR THẬT, quét được bằng camera điện thoại.
 * Dùng bộ mã hoá `toqr` có sẵn trong node_modules — không gọi API, không CDN.
 */
const QRCodeReal = ({
  value,
  size = 200,
  foreground = COLORS.textPrimary,
  background = '#FFFFFF',
  quietZone = 4,
}: QRCodeRealProps) => {
  const { cells, dimension } = useMemo(() => {
    try {
      const bits = toQR(value);
      const modules = Math.round(Math.sqrt(bits.length));
      if (!Number.isFinite(modules) || modules <= 0 || modules * modules !== bits.length) {
        return { cells: [] as boolean[][], dimension: 0 };
      }
      const matrix: boolean[][] = [];
      for (let row = 0; row < modules; row += 1) {
        const line: boolean[] = [];
        for (let col = 0; col < modules; col += 1) {
          line.push(bits[row * modules + col] === 1);
        }
        matrix.push(line);
      }
      return { cells: matrix, dimension: modules };
    } catch (error) {
      console.error('[QRCodeReal] Không mã hoá được nội dung:', error);
      return { cells: [] as boolean[][], dimension: 0 };
    }
  }, [value]);

  if (dimension === 0) {
    return <View style={[styles.root, { width: size, height: size, backgroundColor: background }]} />;
  }

  const total = dimension + quietZone * 2;
  const cell = size / total;

  return (
    <View
      style={[
        styles.root,
        {
          width: size,
          height: size,
          backgroundColor: background,
          padding: quietZone * cell,
        },
      ]}
    >
      {cells.map((row, rowIndex) => (
        <View key={`qr-row-${rowIndex}`} style={styles.row}>
          {row.map((filled, colIndex) => (
            <View
              key={`qr-cell-${rowIndex}-${colIndex}`}
              style={{
                width: cell,
                height: cell,
                backgroundColor: filled ? foreground : background,
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { justifyContent: 'center' },
  row: { flexDirection: 'row' },
});

export default QRCodeReal;
