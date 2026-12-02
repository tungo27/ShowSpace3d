import { Alert, Platform } from 'react-native';

const runOnWeb = (title: string, message: string): void => {
  if (typeof window !== 'undefined' && typeof window.alert === 'function') {
    window.alert(`${title}\n${message}`);
  }
};

export const showAlert = (title: string, message: string): void => {
  if (Platform.OS === 'web') {
    runOnWeb(title, message);
    return;
  }
  Alert.alert(title, message);
};

export const showConfirm = (
  title: string,
  message: string,
  onConfirm: () => void,
  confirmLabel = 'Đồng ý',
  destructive = false
): void => {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
      const ok = window.confirm(`${title}\n${message}`);
      if (ok) onConfirm();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: 'Hủy', style: 'cancel' },
    {
      text: confirmLabel,
      style: destructive ? 'destructive' : 'default',
      onPress: onConfirm,
    },
  ]);
};
