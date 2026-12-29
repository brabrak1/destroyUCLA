// Unzips a downloaded file, unless the server already has (some do it for you)
export async function unpack(bytes) {
  const b = new Uint8Array(bytes); if (b[0] !== 0x1f || b[1] !== 0x8b) return b.slice().buffer;
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
