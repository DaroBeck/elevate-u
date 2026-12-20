// Uncompressed ZIP for already-compressed PDFs. No filesystem writes.
const crcTable = Uint32Array.from({ length: 256 }, (_, byte) => {
  for (let i = 0; i < 8; i++) byte = (byte >>> 1) ^ (byte & 1 ? 0xedb88320 : 0);
  return byte >>> 0;
});
function crc32(data: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of data) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
  return (crc ^ 0xffffffff) >>> 0;
}
export function storedZip(entries: readonly { name: string; data: Uint8Array }[]): Buffer[] {
  const chunks: Buffer[] = [], directory: Buffer[] = [];
  let at = 0, directorySize = 0;
  for (const { name, data } of entries) {
    if ((name !== "[Content_Types].xml" && !/^[a-z0-9_][a-z0-9_./-]{0,245}$/i.test(name)) || name.split("/").some(p => !p || p === "." || p === "..")) throw new Error("Invalid archive path");
    const path = Buffer.from(name), checksum = crc32(data);
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50,0); header.writeUInt16LE(20,4); header.writeUInt16LE(33,12);
    header.writeUInt32LE(checksum,14); header.writeUInt32LE(data.length,18); header.writeUInt32LE(data.length,22); header.writeUInt16LE(path.length,26);
    chunks.push(header,path,Buffer.from(data.buffer,data.byteOffset,data.byteLength));
    const record = Buffer.alloc(46);
    record.writeUInt32LE(0x02014b50,0); record.writeUInt16LE(20,4); record.writeUInt16LE(20,6); record.writeUInt16LE(33,14);
    record.writeUInt32LE(checksum,16); record.writeUInt32LE(data.length,20); record.writeUInt32LE(data.length,24);
    record.writeUInt16LE(path.length,28); record.writeUInt32LE(at,42);
    directory.push(record,path); directorySize += record.length + path.length;
    at += header.length + path.length + data.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50,0); end.writeUInt16LE(entries.length,8); end.writeUInt16LE(entries.length,10);
  end.writeUInt32LE(directorySize,12); end.writeUInt32LE(at,16);
  return [...chunks,...directory,end];
}
