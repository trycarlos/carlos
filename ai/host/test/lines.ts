/**
 * @file A turn's NDJSON response, read one event at a time, so a test can answer a tool call while
 * the turn is still streaming.
 */
import assert from "node:assert/strict";

/** A turn's NDJSON, read one event at a time. */
export class EventLines {
  private readonly reader: ReadableStreamDefaultReader<Uint8Array>;
  private readonly decoder = new TextDecoder();
  private buffer = "";

  constructor(response: Response) {
    assert.ok(response.body !== null, "the turn has no body");
    this.reader = response.body.getReader();
  }

  async next(): Promise<Record<string, unknown> | null> {
    while (true) {
      const at = this.buffer.indexOf("\n");
      if (at >= 0) {
        const line = this.buffer.slice(0, at);
        this.buffer = this.buffer.slice(at + 1);
        if (line.length === 0) continue;
        return JSON.parse(line) as Record<string, unknown>;
      }
      const chunk = await this.reader.read();
      if (chunk.done) {
        if (this.buffer.trim().length === 0) return null;
        const line = this.buffer;
        this.buffer = "";
        return JSON.parse(line) as Record<string, unknown>;
      }
      this.buffer += this.decoder.decode(chunk.value, { stream: true });
    }
  }

  async all(): Promise<Record<string, unknown>[]> {
    const events: Record<string, unknown>[] = [];
    while (true) {
      const event = await this.next();
      if (event === null) return events;
      events.push(event);
    }
  }

  cancel(): void {
    void this.reader.cancel();
  }
}
