/** Read the nonfragmented audio sample table, not a client-supplied duration. */
export function m4aDurationSeconds(audio: Uint8Array): number {
  const view = new DataView(audio.buffer, audio.byteOffset, audio.byteLength);
  const word = (offset: number) => view.getUint32(offset, false);
  const fourcc = (offset: number) => String.fromCharCode(...audio.subarray(offset, offset + 4));
  type Box = { type: string; start: number; end: number };
  const boxes = (start: number, end: number): Box[] => {
    const result: Box[] = [];
    for (let offset = start; offset < end;) {
      if (end - offset < 8 || result.length >= 256) throw new Error("Invalid M4A box table.");
      const size = word(offset), type = fourcc(offset + 4);
      const extended = size === 1;
      const header = extended ? 16 : 8;
      if (extended && end - offset < 16) throw new Error("Invalid M4A box size.");
      const length = extended ? Number(view.getBigUint64(offset + 8, false)) : size === 0 && start === 0 && type === "mdat" ? end - offset : size;
      if (!Number.isSafeInteger(length) || length < header || length > end - offset) throw new Error("Invalid M4A box size.");
      result.push({ type, start: offset + header, end: offset + length });
      offset += length;
    }
    return result;
  };
  const exactly = (items: Box[], type: string) => {
    const matches = items.filter(item => item.type === type);
    if (matches.length !== 1) throw new Error(`Missing or duplicate M4A ${type} box.`);
    return matches[0];
  };
  const children = (box: Box) => boxes(box.start, box.end);
  const top = boxes(0, audio.byteLength);
  if (top[0]?.type !== "ftyp" || !top.some(box => box.type === "mdat") || top.some(box => box.type === "moof")) throw new Error("A nonfragmented M4A recording is required.");
  const movieBoxes = children(exactly(top, "moov"));
  const movieHeader = exactly(movieBoxes, "mvhd");
  const movieVersion = audio[movieHeader.start];
  const movieScaleOffset = movieHeader.start + (movieVersion === 0 ? 12 : movieVersion === 1 ? 20 : 0);
  const movieHeaderLength = movieVersion === 0 ? 20 : movieVersion === 1 ? 32 : 0;
  if (!movieHeaderLength || movieHeader.end - movieHeader.start < movieHeaderLength) throw new Error("Invalid M4A movie header.");
  const movieTimescale = word(movieScaleOffset);
  const movieTicks = movieVersion === 0 ? word(movieScaleOffset + 4) : Number(view.getBigUint64(movieScaleOffset + 4, false));
  if (!movieTimescale || movieTimescale > 192_000 || !Number.isSafeInteger(movieTicks) || !movieTicks) throw new Error("Invalid M4A movie duration.");
  const tracks = movieBoxes.filter(box => box.type === "trak");
  const durations: number[] = [];
  for (const track of tracks) {
    const trackBoxes = children(track);
    const editBoxes = trackBoxes.filter(box => box.type === "edts");
    if (editBoxes.length > 1) throw new Error("Duplicate M4A edit list.");
    const media = children(exactly(trackBoxes, "mdia"));
    const handler = exactly(media, "hdlr");
    if (handler.end - handler.start < 12) throw new Error("Invalid M4A handler.");
    if (fourcc(handler.start + 8) !== "soun") throw new Error("Only an audio track is supported.");
    const header = exactly(media, "mdhd");
    const version = audio[header.start];
    const scaleOffset = header.start + (version === 0 ? 12 : version === 1 ? 20 : 0);
    const length = version === 0 ? 20 : version === 1 ? 32 : 0;
    if (!length || header.end - header.start < length) throw new Error("Invalid M4A media header.");
    const timescale = word(scaleOffset);
    const declared = version === 0 ? word(scaleOffset + 4) : Number(view.getBigUint64(scaleOffset + 4, false));
    if (!timescale || timescale > 192_000 || !Number.isSafeInteger(declared) || !declared) throw new Error("Invalid M4A duration.");
    const sampleTable = children(exactly(children(exactly(media, "minf")), "stbl"));
    const timing = exactly(sampleTable, "stts");
    if (timing.end - timing.start < 8) throw new Error("Invalid M4A sample timing.");
    const count = word(timing.start + 4);
    if (!count || count > 100_000 || timing.end - timing.start !== 8 + count * 8) throw new Error("Invalid M4A sample timing.");
    let samples = 0, ticks = 0;
    for (let i = 0; i < count; i++) {
      const quantity = word(timing.start + 8 + i * 8), delta = word(timing.start + 12 + i * 8);
      if (!quantity || !delta) throw new Error("Invalid M4A sample timing.");
      samples += quantity; ticks += quantity * delta;
      if (!Number.isSafeInteger(samples) || !Number.isSafeInteger(ticks)) throw new Error("Invalid M4A sample timing.");
    }
    const sizes = exactly(sampleTable, "stsz");
    if (sizes.end - sizes.start < 12 || word(sizes.start + 8) !== samples) throw new Error("M4A sample count mismatch.");
    if (Math.abs(ticks - declared) > timescale) throw new Error("M4A duration mismatch.");
    let presentationSeconds = movieTicks / movieTimescale;
    if (editBoxes.length) {
      const edit = exactly(children(editBoxes[0]), "elst");
      const editVersion = audio[edit.start];
      const entrySize = editVersion === 0 ? 12 : editVersion === 1 ? 20 : 0;
      if (!entrySize || edit.end - edit.start < 8) throw new Error("Invalid M4A edit list.");
      const entryCount = word(edit.start + 4);
      if (!entryCount || entryCount > 256 || edit.end - edit.start !== 8 + entryCount * entrySize) throw new Error("Invalid M4A edit list.");
      let editTicks = 0;
      for (let i = 0; i < entryCount; i++) {
        const offset = edit.start + 8 + i * entrySize;
        const segment = editVersion === 0 ? word(offset) : Number(view.getBigUint64(offset, false));
        const mediaTime = editVersion === 0 ? view.getInt32(offset + 4, false) : Number(view.getBigInt64(offset + 8, false));
        const rateOffset = offset + (editVersion === 0 ? 8 : 16);
        if (!Number.isSafeInteger(segment) || !segment || !Number.isSafeInteger(mediaTime) || mediaTime < -1 || mediaTime > declared
          || view.getInt16(rateOffset, false) !== 1 || view.getInt16(rateOffset + 2, false) !== 0) throw new Error("Unsupported M4A edit list.");
        editTicks += segment;
        if (!Number.isSafeInteger(editTicks)) throw new Error("Invalid M4A edit duration.");
      }
      presentationSeconds = Math.max(presentationSeconds, editTicks / movieTimescale);
    }
    durations.push(Math.max(Math.max(ticks, declared) / timescale, presentationSeconds));
  }
  if (durations.length !== 1 || !Number.isFinite(durations[0]) || durations[0] <= 0) throw new Error("One valid M4A audio track is required.");
  return durations[0];
}
