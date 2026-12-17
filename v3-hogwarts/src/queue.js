// Antrean berurutan dengan jeda minimal, supaya komentar live tidak membanjiri AI & overlay.

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class SequentialQueue {
  constructor({ intervalMs = 3500, maxSize = 20, onProcess, onChange, logger = console }) {
    this.intervalMs = Math.max(0, Number(intervalMs) || 0);
    this.maxSize = Math.max(1, Number(maxSize) || 20);
    this.onProcess = onProcess;
    this.onChange = onChange;
    this.logger = logger;
    this.items = [];
    this.running = false;
    this.current = null;
    this.stopped = false;
  }

  enqueue(item) {
    if (this.stopped) return false;
    if (this.items.length >= this.maxSize) {
      // Buang yang paling lama menunggu supaya pembicaraan tetap relevan.
      this.items.shift();
      this.logger.warn(`[queue] Antrean penuh (${this.maxSize}); komentar tertua dibuang.`);
    }
    this.items.push(item);
    this.emit();
    this.drain();
    return true;
  }

  emit() {
    try {
      this.onChange?.(this.snapshot());
    } catch (error) {
      this.logger.warn(`[queue] onChange error: ${error.message}`);
    }
  }

  snapshot() {
    return {
      pending: this.items.length,
      processing: Boolean(this.current),
      current: this.current ? { username: this.current.username, comment: this.current.comment } : null,
      intervalMs: this.intervalMs,
    };
  }

  clear() {
    this.items = [];
    this.emit();
  }

  stop() {
    this.stopped = true;
    this.items = [];
    this.emit();
  }

  async drain() {
    if (this.running || this.stopped) return;
    this.running = true;

    try {
      while (this.items.length > 0 && !this.stopped) {
        const item = this.items.shift();
        this.current = item;
        this.emit();

        const startedAt = Date.now();
        try {
          await this.onProcess(item);
        } catch (error) {
          this.logger.warn(`[queue] Gagal memproses komentar @${item?.username ?? '?'}: ${error?.message ?? error}`);
        }

        this.current = null;

        if (this.items.length > 0 && !this.stopped) {
          const remaining = this.intervalMs - (Date.now() - startedAt);
          this.emit();
          if (remaining > 0) await sleep(remaining);
        }
      }
    } finally {
      this.current = null;
      this.running = false;
      this.emit();
    }
  }
}
