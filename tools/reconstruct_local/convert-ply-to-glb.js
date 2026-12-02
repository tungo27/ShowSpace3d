#!/usr/bin/env node
/**
 * Chuyển mesh/point-cloud PLY do COLMAP tạo ra sang GLB 2.0 — không cần dependency.
 * Hỗ trợ PLY ascii và binary_little_endian, có/không có face, màu vertex và normal.
 *
 *   node convert-ply-to-glb.js input.ply output.glb
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const TYPE_SIZES = {
  char: 1, int8: 1, uchar: 1, uint8: 1,
  short: 2, int16: 2, ushort: 2, uint16: 2,
  int: 4, int32: 4, uint: 4, uint32: 4, float: 4, float32: 4,
  double: 8, float64: 8,
};

function readHeader(buffer) {
  const marker = Buffer.from('end_header\n');
  const end = buffer.indexOf(marker);
  if (end < 0) throw new Error('Không tìm thấy end_header trong file PLY.');
  const headerText = buffer.subarray(0, end + marker.length).toString('latin1');
  const lines = headerText.split(/\r?\n/);
  let format = '';
  const elements = [];
  let current = null;

  for (const line of lines) {
    if (line.startsWith('format ')) {
      format = line.split(/\s+/)[1] || '';
    } else if (line.startsWith('element ')) {
      const [, name, count] = line.split(/\s+/);
      current = { name, count: Number(count), properties: [] };
      elements.push(current);
    } else if (line.startsWith('property ') && current) {
      const parts = line.split(/\s+/);
      if (parts[1] === 'list') {
        current.properties.push({ list: true, countType: parts[2], itemType: parts[3], name: parts[4] });
      } else {
        current.properties.push({ list: false, type: parts[1], name: parts[2] });
      }
    }
  }
  if (!format) throw new Error('File PLY thiếu dòng format.');
  return { format, elements, dataOffset: end + marker.length, headerText };
}

function propSize(prop) {
  if (prop.list) return 1 + TYPE_SIZES[prop.itemType]; // ước lượng, chỉ dùng cho scalar
  const size = TYPE_SIZES[prop.type];
  if (!size) throw new Error(`Kiểu PLY không hỗ trợ: ${prop.type}`);
  return size;
}

function readScalar(buffer, offset, type) {
  switch (type) {
    case 'float': case 'float32': return buffer.readFloatLE(offset);
    case 'double': case 'float64': return buffer.readDoubleLE(offset);
    case 'uchar': case 'uint8': return buffer.readUInt8(offset);
    case 'char': case 'int8': return buffer.readInt8(offset);
    case 'short': case 'int16': return buffer.readInt16LE(offset);
    case 'ushort': case 'uint16': return buffer.readUInt16LE(offset);
    case 'int': case 'int32': return buffer.readInt32LE(offset);
    case 'uint': case 'uint32': return buffer.readUInt32LE(offset);
    default: return 0;
  }
}

function parseBinary(buffer, header) {
  const verticesEl = header.elements.find((e) => e.name === 'vertex');
  const facesEl = header.elements.find((e) => e.name === 'face');
  if (!verticesEl) throw new Error('PLY không có element vertex.');

  const offsets = {};
  let recordSize = 0;
  for (const prop of verticesEl.properties) {
    offsets[prop.name] = recordSize;
    recordSize += propSize(prop);
  }

  const positions = [];
  const normals = [];
  const colors = [];
  const hasNormals = ['nx', 'ny', 'nz'].every((name) =>
    verticesEl.properties.some((p) => p.name === name)
  );
  const hasColor = ['red', 'green', 'blue'].every((name) => verticesEl.properties.some((p) => p.name === name));

  let cursor = header.dataOffset;
  for (let i = 0; i < verticesEl.count; i += 1) {
    const base = cursor;
    const get = (name, fallback = 0) =>
      offsets[name] === undefined || !verticesEl.properties.some((p) => p.name === name)
        ? fallback
        : readScalar(buffer, base + offsets[name], verticesEl.properties.find((p) => p.name === name).type);
    positions.push(get('x'), get('y'), get('z'));
    if (hasNormals) normals.push(get('nx'), get('ny'), get('nz'));
    if (hasColor) colors.push(get('red', 255), get('green', 255), get('blue', 255), 255);
    cursor += recordSize;
  }

  const indices = [];
  if (facesEl) {
    const listProp = facesEl.properties.find((p) => p.list);
    if (!listProp) throw new Error('Element face thiếu property list.');
    for (let i = 0; i < facesEl.count; i += 1) {
      const count = readScalar(buffer, cursor, listProp.countType);
      cursor += TYPE_SIZES[listProp.countType] || 1;
      const face = [];
      for (let j = 0; j < count; j += 1) {
        face.push(readScalar(buffer, cursor, listProp.itemType));
        cursor += TYPE_SIZES[listProp.itemType] || 4;
      }
      for (let j = 1; j < face.length - 1; j += 1) {
        indices.push(face[0], face[j], face[j + 1]);
      }
    }
  }

  return { positions, normals: hasNormals ? normals : [], colors: hasColor ? colors : [], indices };
}

function parseAscii(buffer, header) {
  const text = buffer.subarray(header.dataOffset).toString('latin1');
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  const verticesEl = header.elements.find((e) => e.name === 'vertex');
  const facesEl = header.elements.find((e) => e.name === 'face');
  if (!verticesEl) throw new Error('PLY không có element vertex.');
  const names = verticesEl.properties.map((p) => p.name);
  const hasNormals = ['nx', 'ny', 'nz'].every((name) => names.includes(name));
  const hasColor = ['red', 'green', 'blue'].every((name) => names.includes(name));

  const positions = [];
  const normals = [];
  const colors = [];
  let lineIndex = 0;
  for (let i = 0; i < verticesEl.count; i += 1) {
    const parts = lines[lineIndex++].trim().split(/\s+/).map(Number);
    const value = (name, fallback = 0) => {
      const idx = names.indexOf(name);
      return idx < 0 ? fallback : parts[idx];
    };
    positions.push(value('x'), value('y'), value('z'));
    if (hasNormals) normals.push(value('nx'), value('ny'), value('nz'));
    if (hasColor) colors.push(value('red', 255), value('green', 255), value('blue', 255), 255);
  }

  const indices = [];
  if (facesEl) {
    for (let i = 0; i < facesEl.count; i += 1) {
      const parts = lines[lineIndex++].trim().split(/\s+/).map(Number);
      const count = parts[0] || 0;
      const face = parts.slice(1, 1 + count);
      for (let j = 1; j < face.length - 1; j += 1) {
        indices.push(face[0], face[j], face[j + 1]);
      }
    }
  }
  return { positions, normals: hasNormals ? normals : [], colors: hasColor ? colors : [], indices };
}

const pad4 = (n) => (n + 3) & ~3;

function buildGlb(mesh) {
  const chunks = [];
  const bufferViews = [];
  const accessors = [];
  let byteOffset = 0;

  const addChunk = (buffer, target) => {
    while (byteOffset % 4 !== 0) {
      chunks.push(Buffer.alloc(1));
      byteOffset += 1;
    }
    const viewIndex = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset, byteLength: buffer.length, target });
    chunks.push(buffer);
    byteOffset += buffer.length;
    return viewIndex;
  };

  const positionBuffer = Buffer.from(new Float32Array(mesh.positions).buffer);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < mesh.positions.length; i += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = mesh.positions[i + axis];
      min[axis] = Math.min(min[axis], value);
      max[axis] = Math.max(max[axis], value);
    }
  }
  const positionView = addChunk(positionBuffer, 34962);
  const positionAccessor = accessors.length;
  accessors.push({
    bufferView: positionView, componentType: 5126, count: mesh.positions.length / 3,
    type: 'VEC3', min, max,
  });

  const attributes = { POSITION: positionAccessor };

  if (mesh.normals.length === mesh.positions.length) {
    const view = addChunk(Buffer.from(new Float32Array(mesh.normals).buffer), 34962);
    const index = accessors.length;
    accessors.push({ bufferView: view, componentType: 5126, count: mesh.normals.length / 3, type: 'VEC3' });
    attributes.NORMAL = index;
  }

  if (mesh.colors.length > 0) {
    const view = addChunk(Buffer.from(new Uint8Array(mesh.colors).buffer), 34962);
    const index = accessors.length;
    accessors.push({
      bufferView: view, componentType: 5121, normalized: true,
      count: mesh.colors.length / 4, type: 'VEC4',
    });
    attributes.COLOR_0 = index;
  }

  let indicesAccessor;
  if (mesh.indices.length > 0) {
    let maxIndex = 0;
    for (const value of mesh.indices) if (value > maxIndex) maxIndex = value;
    const useShort = maxIndex <= 65535;
    const values = useShort ? new Uint16Array(mesh.indices) : new Uint32Array(mesh.indices);
    const view = addChunk(Buffer.from(values.buffer), 34963);
    indicesAccessor = accessors.length;
    accessors.push({
      bufferView: view, componentType: useShort ? 5123 : 5125,
      count: mesh.indices.length, type: 'SCALAR',
    });
  }

  const binary = Buffer.concat(chunks);
  const gltf = {
    asset: { version: '2.0', generator: 'ShowSpace COLMAP PLY->GLB (Ngô Minh Tú)' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: 'COLMAP_Reconstruction' }],
    meshes: [{
      name: 'COLMAP_Reconstruction',
      primitives: [{
        attributes,
        ...(indicesAccessor !== undefined ? { indices: indicesAccessor } : {}),
        mode: mesh.indices.length > 0 ? 4 : 0,
        material: 0,
      }],
    }],
    materials: [{
      name: 'VertexColor',
      doubleSided: true,
      pbrMetallicRoughness: {
        baseColorFactor: [1, 1, 1, 1],
        metallicFactor: 0,
        roughnessFactor: 0.85,
      },
    }],
    buffers: [{ byteLength: binary.length }],
    bufferViews,
    accessors,
  };

  let jsonText = JSON.stringify(gltf);
  // Pad theo SỐ BYTE UTF-8, không phải độ dài chuỗi UTF-16 (có dấu tiếng Việt).
  while (Buffer.byteLength(jsonText, 'utf8') % 4 !== 0) jsonText += ' ';
  const jsonBuffer = Buffer.from(jsonText, 'utf8');
  let binBuffer = binary;
  if (binBuffer.length % 4 !== 0) {
    binBuffer = Buffer.concat([binBuffer, Buffer.alloc(pad4(binBuffer.length) - binBuffer.length)]);
  }

  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); // glTF
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + jsonBuffer.length + 8 + binBuffer.length, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonBuffer.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4); // JSON

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binBuffer.length, 0);
  binHeader.writeUInt32LE(0x004e4942, 4); // BIN

  return Buffer.concat([header, jsonHeader, jsonBuffer, binHeader, binBuffer]);
}

function main() {
  const [input, output] = process.argv.slice(2);
  if (!input || !output) {
    console.error('Cách dùng: node convert-ply-to-glb.js input.ply output.glb');
    process.exit(1);
  }
  const buffer = fs.readFileSync(input);
  const header = readHeader(buffer);
  const mesh = header.format === 'ascii' ? parseAscii(buffer, header) : parseBinary(buffer, header);
  if (mesh.positions.length === 0) throw new Error('PLY không có vertex nào.');
  fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
  const glb = buildGlb(mesh);
  fs.writeFileSync(output, glb);
  console.log(
    `[convert] ${path.basename(input)} -> ${path.basename(output)} ` +
    `(${mesh.positions.length / 3} vertices, ${mesh.indices.length / 3} faces, ${glb.length} bytes)`
  );
}

try {
  main();
} catch (error) {
  console.error('[convert] Lỗi:', error.message);
  process.exit(1);
}
