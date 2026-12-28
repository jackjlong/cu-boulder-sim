import { drawBar } from "./music.ts";

// Works out one bar of music at a time beside the game, so that no frame has to wait for it.
self.onmessage = ({ data }: MessageEvent<number>) => {
  const [left, right] = drawBar(data);
  (self as unknown as { postMessage(m: unknown, move: Transferable[]): void }).postMessage({ bar: data, left, right }, [left.buffer, right.buffer]);
};
