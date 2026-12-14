// Reading files inside a .zip in the browser, a piece at a time, so a big export file never has to fit
// in memory all at once. Used for Instagram and Facebook export files and for spreadsheets (.xlsx).
// Nothing is uploaded: the file stays on the coach's device.

const bytesOf = async (blob, from, to) => new Uint8Array(await blob.slice(from, to).arrayBuffer());

export async function inflateRaw(bytes, limit = 60 * 1024 * 1024) {
  if (typeof DecompressionStream === "undefined") throw new Error("This browser can't open zip files. Try Chrome, Safari or Edge.");
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), parts = [];
  let size = 0;
  try {
    for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); size += value.length; if (size > limit) throw new Error("A file inside the zip is too big to read."); }
  } catch (e) { if (!size || /too big/.test(e.message)) throw e; }
  const out = new Uint8Array(size); let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

// The list of files in a zip, from the table at its end.
export async function zipOpen(blob) {
  const n = blob.size;
  if (n < 22) throw new Error("That doesn't look like a zip file.");
  const tailFrom = Math.max(0, n - 65557), tail = await bytesOf(blob, tailFrom, n), tv = new DataView(tail.buffer);
  let e = -1;
  for (let i = tail.length - 22; i >= 0; i--) if (tv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("That doesn't look like a zip file, or it didn't finish downloading.");
  let count = tv.getUint16(e + 10, true), cdSize = tv.getUint32(e + 12, true), cdOff = tv.getUint32(e + 16, true);
  // Very big zips (zip64) keep the real numbers in an extra record.
  if ((count === 0xffff || cdOff === 0xffffffff || cdSize === 0xffffffff) && e >= 20 && tv.getUint32(e - 20, true) === 0x07064b50) {
    const at = Number(tv.getBigUint64(e - 12, true));
    const z = await bytesOf(blob, at, at + 56), zv = new DataView(z.buffer);
    if (zv.getUint32(0, true) === 0x06064b50) { count = Number(zv.getBigUint64(32, true)); cdSize = Number(zv.getBigUint64(40, true)); cdOff = Number(zv.getBigUint64(48, true)); }
  }
  if (cdSize > 64 * 1024 * 1024 || cdOff + cdSize > n) throw new Error("That zip file looks damaged.");
  const cd = await bytesOf(blob, cdOff, cdOff + cdSize), v = new DataView(cd.buffer), dec = new TextDecoder();
  const entries = [];
  let p = 0;
  for (let k = 0; k < count && p + 46 <= cd.length; k++) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const method = v.getUint16(p + 10, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true);
    let csize = v.getUint32(p + 20, true), size = v.getUint32(p + 24, true), off = v.getUint32(p + 42, true);
    const name = dec.decode(cd.subarray(p + 46, p + 46 + nl));
    // zip64 sizes and offsets
    let x = p + 46 + nl;
    const xEnd = x + xl;
    while (x + 4 <= xEnd) {
      const id = v.getUint16(x, true), len = v.getUint16(x + 2, true);
      if (id === 1) {
        let q = x + 4;
        if (size === 0xffffffff && q + 8 <= x + 4 + len) { size = Number(v.getBigUint64(q, true)); q += 8; }
        if (csize === 0xffffffff && q + 8 <= x + 4 + len) { csize = Number(v.getBigUint64(q, true)); q += 8; }
        if (off === 0xffffffff && q + 8 <= x + 4 + len) { off = Number(v.getBigUint64(q, true)); q += 8; }
      }
      x += 4 + len;
    }
    if (!name.endsWith("/")) entries.push({ name, method, csize, size, off });
    p = xEnd + cl;
  }
  return { entries, read: (ent, limit) => zipRead(blob, ent, limit) };
}

async function zipRead(blob, ent, limit = 60 * 1024 * 1024) {
  if (ent.size > limit) throw new Error(`${ent.name.split("/").pop()} is too big to read.`);
  const h = await bytesOf(blob, ent.off, ent.off + 30), hv = new DataView(h.buffer);
  if (h.length < 30 || hv.getUint32(0, true) !== 0x04034b50) throw new Error("That zip file looks damaged.");
  const start = ent.off + 30 + hv.getUint16(26, true) + hv.getUint16(28, true);
  const data = await bytesOf(blob, start, start + ent.csize);
  if (ent.method === 0) return data;
  if (ent.method === 8) return inflateRaw(data, limit);
  throw new Error("That zip file uses a kind of packing this site can't open.");
}
