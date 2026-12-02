#!/usr/bin/env node
/**
 * ShowSpace Self-Hosted 3D Reconstruction Server — Ngô Minh Tú
 * Chạy bằng Node.js có sẵn, KHÔNG cần Python, KHÔNG cần cloud / API key.
 *
 *   set COLMAP_BAT=C:\COLMAP-windows-cuda\COLMAP.bat
 *   node server.js
 *
 * Endpoints:
 *   GET  /health
 *   GET  /api/system
 *   POST /api/jobs                 (multipart: images[])
 *   GET  /api/jobs/:id
 *   GET  /api/jobs/:id/model.glb
 */
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { Readable } = require('node:stream');

const PORT = Number(process.env.PORT || 8420);
const HOST = process.env.HOST || '0.0.0.0';
const COLMAP_BAT = process.env.COLMAP_BAT || '';
const COLMAP_EXE = process.env.COLMAP_EXE || 'colmap';
const JOBS_DIR = path.join(__dirname, 'jobs');
const CONVERTER = path.join(__dirname, 'convert-ply-to-glb.js');

fs.mkdirSync(JOBS_DIR, { recursive: true });

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    ...CORS,
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function safeJobId(id) {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(id);
}

function jobPath(id) {
  return path.join(JOBS_DIR, id);
}

function writeStatus(id, patch) {
  const file = path.join(jobPath(id), 'status.json');
  let current = {};
  try {
    current = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (_) {
    current = { id, status: 'queued', progress: 0, message: '' };
  }
  const next = { ...current, ...patch };
  fs.writeFileSync(file, JSON.stringify(next, null, 2));
  return next;
}

function readStatus(id) {
  try {
    return JSON.parse(fs.readFileSync(path.join(jobPath(id), 'status.json'), 'utf8'));
  } catch (_) {
    return null;
  }
}

function colmapCommand(args) {
  if (COLMAP_BAT) {
    return spawn('cmd.exe', ['/c', COLMAP_BAT, ...args], { windowsHide: true });
  }
  return spawn(COLMAP_EXE, args, { windowsHide: true });
}

function findMesh(workspace) {
  const candidates = [
    'dense/0/meshed-poisson.ply',
    'dense/0/meshed-advancing-front.ply',
    'dense/0/meshed-delaunay.ply',
    'dense/0/textured/mesh.ply',
    'dense/0/fused.ply',
    'dense/meshed-poisson.ply',
    'dense/fused.ply',
  ];
  for (const relative of candidates) {
    const full = path.join(workspace, relative);
    if (fs.existsSync(full)) return full;
  }
  // Fallback: tìm file .ply đầu tiên trong workspace.
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return null;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isFile() && entry.name.toLowerCase().endsWith('.ply')) return full;
      if (entry.isDirectory()) {
        const found = walk(full);
        if (found) return found;
      }
    }
    return null;
  };
  return walk(workspace);
}

async function processJob(id) {
  const workspace = jobPath(id);
  const imagesDir = path.join(workspace, 'images');
  writeStatus(id, { status: 'processing', progress: 12, message: 'COLMAP: trích xuất đặc trưng SIFT...' });

  const args = [
    'automatic_reconstructor',
    '--workspace_path', workspace,
    '--image_path', imagesDir,
    '--quality', process.env.COLMAP_QUALITY || 'MEDIUM',
    '--mesher', 'POISSON',
  ];

  await new Promise((resolve, reject) => {
    let stderrTail = '';
    const child = colmapCommand(args);
    child.stdout.on('data', (chunk) => {
      const text = chunk.toString();
      if (/matching|triangulat|bundle|dense|fusion|mesh/i.test(text)) {
        writeStatus(id, { message: `COLMAP: ${text.trim().slice(0, 140)}` });
      }
      const status = readStatus(id);
      if (status && status.status === 'processing' && status.progress < 75) {
        writeStatus(id, { progress: Math.min(75, (status.progress || 12) + 1) });
      }
    });
    child.stderr.on('data', (chunk) => {
      stderrTail = (stderrTail + chunk.toString()).slice(-1200);
    });
    child.on('error', (error) => reject(new Error(`Không chạy được COLMAP: ${error.message}`)));
    child.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`COLMAP thoát với mã ${code}. ${stderrTail.slice(-300)}`));
        return;
      }
      resolve();
    });
  });

  writeStatus(id, { progress: 82, message: 'Đang chuyển mesh PLY sang GLB...' });
  const ply = findMesh(workspace);
  if (!ply) throw new Error('COLMAP chạy xong nhưng không tạo được file .ply nào.');
  const glb = path.join(workspace, 'model.glb');
  const { execFileSync } = require('node:child_process');
  execFileSync(process.execPath, [CONVERTER, ply, glb], { stdio: 'pipe' });
  writeStatus(id, {
    status: 'done',
    progress: 100,
    message: `Hoàn tất. File GLB được dựng từ ${path.basename(ply)}.`,
    modelUrl: `/api/jobs/${id}/model.glb`,
    sourcePly: path.basename(ply),
  });
}

async function handleCreateJob(req, res) {
  let form;
  try {
    const request = new Request(`http://localhost:${PORT}${req.url}`, {
      method: 'POST',
      headers: { 'content-type': req.headers['content-type'] || '' },
      body: Readable.toWeb(req),
      duplex: 'half',
    });
    form = await request.formData();
  } catch (error) {
    sendJson(res, 400, { status: 'error', message: `Không đọc được multipart: ${error.message}` });
    return;
  }

  const images = form.getAll('images').filter((item) => item && typeof item !== 'string' && item.size > 0);
  if (images.length === 0) {
    sendJson(res, 400, { status: 'error', message: 'Không nhận được ảnh nào (cần field "images").' });
    return;
  }

  const id = `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const workspace = jobPath(id);
  const imagesDir = path.join(workspace, 'images');
  fs.mkdirSync(imagesDir, { recursive: true });

  for (let index = 0; index < images.length; index += 1) {
    const file = images[index];
    const extension = (file.name || '').toLowerCase().endsWith('.png') ? '.png' : '.jpg';
    const bytes = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(path.join(imagesDir, `frame_${String(index).padStart(3, '0')}${extension}`), bytes);
  }

  writeStatus(id, {
    id,
    status: 'queued',
    progress: 4,
    message: `Đã nhận ${images.length} khung hình. Đang xếp hàng COLMAP...`,
    imageCount: images.length,
  });
  sendJson(res, 202, { id, status: 'queued', progress: 4, message: 'Đã nhận ảnh.' });

  processJob(id).catch((error) => {
    console.error(`[${id}] Lỗi dựng 3D:`, error.message);
    writeStatus(id, { status: 'error', progress: 0, message: error.message });
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS);
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  if (pathname === '/health' && req.method === 'GET') {
    // `ok` = server đang chạy; `ready` = đã cấu hình COLMAP, dựng được mô hình.
    // Không trả `ready: true` khi thiếu COLMAP_BAT để app không "giả vờ thành công".
    sendJson(res, 200, {
      ok: true,
      ready: !!COLMAP_BAT,
      colmapConfigured: !!COLMAP_BAT,
      service: 'showspace-reconstruct-local',
      port: PORT,
      note: COLMAP_BAT
        ? 'COLMAP đã cấu hình, sẵn sàng dựng mô hình 3D.'
        : 'Chưa cấu hình COLMAP_BAT — server chỉ để kiểm tra kết nối, chưa dựng được mô hình.',
    });
    return;
  }

  if (pathname === '/api/system' && req.method === 'GET') {
    sendJson(res, 200, {
      ok: true,
      colmapConfigured: !!COLMAP_BAT,
      colmapBat: COLMAP_BAT,
      note: 'Dùng COLMAP tự tải, chạy local, không cloud. CPU chạy được; CUDA nhanh hơn nhiều.',
    });
    return;
  }

  if (pathname === '/api/jobs' && req.method === 'POST') {
    await handleCreateJob(req, res);
    return;
  }

  const jobMatch = pathname.match(/^\/api\/jobs\/([^/]+)$/);
  if (jobMatch && req.method === 'GET') {
    const id = jobMatch[1];
    if (!safeJobId(id)) {
      sendJson(res, 400, { status: 'error', message: 'Mã công việc không hợp lệ.' });
      return;
    }
    const status = readStatus(id);
    if (!status) {
      sendJson(res, 404, { status: 'error', message: 'Không tìm thấy công việc.' });
      return;
    }
    sendJson(res, 200, status);
    return;
  }

  const modelMatch = pathname.match(/^\/api\/jobs\/([^/]+)\/model\.glb$/);
  if (modelMatch && req.method === 'GET') {
    const id = modelMatch[1];
    const file = safeJobId(id) ? path.join(jobPath(id), 'model.glb') : '';
    if (!file || !fs.existsSync(file)) {
      sendJson(res, 404, { status: 'error', message: 'Chưa có file .glb cho công việc này.' });
      return;
    }
    res.writeHead(200, {
      ...CORS,
      'Content-Type': 'model/gltf-binary',
      'Content-Length': fs.statSync(file).size,
    });
    fs.createReadStream(file).pipe(res);
    return;
  }

  sendJson(res, 404, { status: 'error', message: 'Endpoint không tồn tại.' });
});

server.listen(PORT, HOST, () => {
  console.log(`ShowSpace reconstruction server: http://localhost:${PORT}`);
  console.log(`COLMAP_BAT: ${COLMAP_BAT || '(chưa set — dùng "colmap" từ PATH)'}`);
  console.log(`Jobs directory: ${JOBS_DIR}`);
});
