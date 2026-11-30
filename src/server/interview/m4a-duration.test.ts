import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { m4aDurationSeconds } from "./m4a-duration";

const u32 = (n: number) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
const box = (name: string, ...parts: Buffer[]) => Buffer.concat([u32(8 + parts.reduce((sum, part) => sum + part.length, 0)), Buffer.from(name), ...parts]);
function recording(seconds: number, editedSeconds?: number) {
  const timescale = 48_000;
  const samples = 100;
  const ticks = Math.round(seconds * timescale);
  const mdhd = box("mdhd", Buffer.alloc(12), u32(timescale), u32(ticks), Buffer.alloc(4));
  const hdlr = box("hdlr", Buffer.alloc(8), Buffer.from("soun"), Buffer.alloc(12));
  const stts = box("stts", Buffer.alloc(4), u32(1), u32(samples), u32(ticks / samples));
  const stsz = box("stsz", Buffer.alloc(8), u32(samples));
  const stbl = box("stbl", stts, stsz);
  const edit = editedSeconds === undefined ? [] : [box("edts", box("elst", Buffer.alloc(4), u32(1), u32(editedSeconds * 1000), u32(0), Buffer.from([0, 1, 0, 0])))];
  const trak = box("trak", ...edit, box("mdia", mdhd, hdlr, box("minf", stbl)));
  const mvhd = box("mvhd", Buffer.alloc(12), u32(1000), u32(seconds * 1000), Buffer.alloc(4));
  return Buffer.concat([box("ftyp", Buffer.from("M4A "), Buffer.alloc(8)), box("moov", mvhd, trak), box("mdat", Buffer.alloc(16))]);
}

test("reads a bounded M4A audio sample table", () => {
  assert.equal(m4aDurationSeconds(recording(60)), 60);
  assert.equal(m4aDurationSeconds(recording(180)), 180);
  assert.equal(m4aDurationSeconds(recording(181)), 181);
  assert.equal(m4aDurationSeconds(recording(60, 200)), 200);
  const eofMdat = recording(60);
  eofMdat.writeUInt32BE(0, eofMdat.indexOf(Buffer.from("mdat")) - 4);
  assert.equal(m4aDurationSeconds(eofMdat), 60);
});

test("accepts an actual AAC M4A with a standard edit list", () => {
  const audio = readFileSync(new URL("./fixtures/edited-aac.m4a", import.meta.url));
  assert.ok(m4aDurationSeconds(audio) > 1 && m4aDurationSeconds(audio) < 1.1);
});

test("rejects incomplete and inconsistent M4A metadata", () => {
  assert.throws(() => m4aDurationSeconds(Buffer.from("not audio")));
  const shortExtended = Buffer.concat([u32(1), Buffer.from("ftyp")]);
  assert.throws(() => m4aDurationSeconds(shortExtended));
  const changed = recording(60);
  const stsz = changed.indexOf(Buffer.from("stsz"));
  changed.writeUInt32BE(99, stsz + 12);
  assert.throws(() => m4aDurationSeconds(changed));
  const fragmented = Buffer.concat([recording(60), box("moof")]);
  assert.throws(() => m4aDurationSeconds(fragmented));
});
