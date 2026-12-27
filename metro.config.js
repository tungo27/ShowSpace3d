const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// expo-sqlite dùng WebAssembly worker trên Web → Metro phải coi `.wasm` là asset.
// `.glb` là mô hình 3D, `.txt` chứa model-viewer.min.js (văn bản, không phải module JS).
config.resolver.assetExts = [
  ...config.resolver.assetExts.filter((ext) => ext !== 'wasm' && ext !== 'mp3'),
  'wasm',
  'glb',
  'txt',
  'wav',
  'mp3',
];

module.exports = config;
