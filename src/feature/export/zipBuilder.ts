export interface ZipFileEntryInput {
  path: string;
  content: string | Uint8Array;
}

export interface GeneratedZipPart {
  fileName: string;
  blob: Blob;
  sizeBytes: number;
  fileCount: number;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function dataUrlToUint8Array(dataUrl: string): {
  bytes: Uint8Array | null;
  ext: string;
} {
  try {
    if (!dataUrl || !dataUrl.startsWith('data:')) {
      return { bytes: null, ext: 'bin' };
    }
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx < 0) return { bytes: null, ext: 'bin' };
    const meta = dataUrl.slice(5, commaIdx);
    const base64 = dataUrl.slice(commaIdx + 1);
    const mime = meta.split(';')[0] || 'application/octet-stream';

    let ext = 'bin';
    if (mime.includes('jpeg') || mime.includes('jpg')) ext = 'jpg';
    else if (mime.includes('png')) ext = 'png';
    else if (mime.includes('webp')) ext = 'webp';
    else if (mime.includes('wav')) ext = 'wav';
    else if (mime.includes('webm')) ext = 'webm';
    else if (mime.includes('mp4') || mime.includes('m4a')) ext = 'm4a';
    else if (mime.includes('ogg')) ext = 'ogg';
    else if (mime.includes('pdf')) ext = 'pdf';
    else if (mime.includes('text') || mime.includes('json')) ext = 'txt';

    const binaryStr = atob(base64);
    const len = binaryStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    return { bytes, ext };
  } catch {
    return { bytes: null, ext: 'bin' };
  }
}

function packSingleZipBlob(
  entries: { pathBytes: Uint8Array; dataBytes: Uint8Array; crc: number }[]
): { blob: Blob; sizeBytes: number } {
  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((now.getFullYear() - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const item of entries) {
    const nameLen = item.pathBytes.length;
    const dataLen = item.dataBytes.length;

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameLen);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // signature
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 flag
    lv.setUint16(8, 0, true); // store method (uncompressed)
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, item.crc, true);
    lv.setUint32(18, dataLen, true);
    lv.setUint32(22, dataLen, true);
    lv.setUint16(26, nameLen, true);
    lv.setUint16(28, 0, true);
    localHeader.set(item.pathBytes, 30);

    localChunks.push(localHeader, item.dataBytes);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameLen);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // store
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, item.crc, true);
    cv.setUint32(20, dataLen, true);
    cv.setUint32(24, dataLen, true);
    cv.setUint16(28, nameLen, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(item.pathBytes, 46);

    centralChunks.push(centralHeader);
    offset += localHeader.length + dataLen;
  }

  let centralSize = 0;
  for (const c of centralChunks) centralSize += c.length;

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalBytes = offset + centralSize + 22;
  const blobParts: BlobPart[] = [
    ...(localChunks as unknown as BlobPart[]),
    ...(centralChunks as unknown as BlobPart[]),
    eocd as unknown as BlobPart,
  ];
  const blob = new Blob(blobParts, {
    type: 'application/zip',
  });
  return { blob, sizeBytes: totalBytes };
}

/**
 * Builds one or more standard .zip archives asynchronously with progress updates and cancellation support.
 */
export async function buildZipArchivesAsync(params: {
  baseZipName: string;
  files: ZipFileEntryInput[];
  maxPartSizeBytes?: number; // 0 or undefined = single ZIP
  onProgress?: (percent: number) => void;
  shouldCancel?: () => boolean;
}): Promise<GeneratedZipPart[] | null> {
  const {
    baseZipName,
    files,
    maxPartSizeBytes = 0,
    onProgress,
    shouldCancel,
  } = params;

  const encoder = new TextEncoder();
  const prepared: {
    pathBytes: Uint8Array;
    dataBytes: Uint8Array;
    crc: number;
  }[] = [];

  for (let i = 0; i < files.length; i++) {
    if (shouldCancel && shouldCancel()) return null;

    const f = files[i];
    const pathBytes = encoder.encode(f.path);
    const dataBytes =
      typeof f.content === 'string' ? encoder.encode(f.content) : f.content;
    const crc = computeCrc32(dataBytes);
    prepared.push({ pathBytes, dataBytes, crc });

    if (i % 10 === 0) {
      if (onProgress) {
        onProgress(Math.round(((i + 1) / Math.max(1, files.length)) * 85));
      }
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  if (shouldCancel && shouldCancel()) return null;

  const cleanBase = baseZipName.replace(/\.zip$/i, '').slice(0, 64);

  if (!maxPartSizeBytes || maxPartSizeBytes <= 0) {
    const packed = packSingleZipBlob(prepared);
    if (onProgress) onProgress(100);
    return [
      {
        fileName: `${cleanBase}.zip`,
        blob: packed.blob,
        sizeBytes: packed.sizeBytes,
        fileCount: prepared.length,
      },
    ];
  }

  // Split into multiple independent valid ZIP parts when total exceeds maxPartSizeBytes
  const coreFiles = prepared.filter((p) => {
    const name = new TextDecoder().decode(p.pathBytes);
    return !name.startsWith('days/');
  });
  const dayFiles = prepared.filter((p) => {
    const name = new TextDecoder().decode(p.pathBytes);
    return name.startsWith('days/');
  });

  const partsList: (typeof prepared)[] = [];
  let currentPart = [...coreFiles];
  let currentSize = currentPart.reduce((s, x) => s + x.dataBytes.length, 0);

  for (const df of dayFiles) {
    if (
      currentPart.length > coreFiles.length &&
      currentSize + df.dataBytes.length > maxPartSizeBytes
    ) {
      partsList.push(currentPart);
      currentPart = [...coreFiles];
      currentSize = currentPart.reduce((s, x) => s + x.dataBytes.length, 0);
    }
    currentPart.push(df);
    currentSize += df.dataBytes.length;
  }
  if (currentPart.length > 0) {
    partsList.push(currentPart);
  }

  const results: GeneratedZipPart[] = [];
  for (let idx = 0; idx < partsList.length; idx++) {
    const p = packSingleZipBlob(partsList[idx]);
    const suffix =
      partsList.length > 1 ? `_part${idx + 1}of${partsList.length}` : '';
    results.push({
      fileName: `${cleanBase}${suffix}.zip`,
      blob: p.blob,
      sizeBytes: p.sizeBytes,
      fileCount: partsList[idx].length,
    });
  }

  if (onProgress) onProgress(100);
  return results;
}
