// Minimal IMAP-over-TLS client (LOGIN, SELECT, SEARCH UNSEEN, FETCH RFC822, STORE \Seen).
import tls from "node:tls";

type Conn = {
  cmd: (c: string) => Promise<{ lines: string; literals: Uint8Array[] }>;
  close: () => void;
};

function quote(s: string) {
  return `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

async function connect(host: string, port: number): Promise<Conn> {
  const socket = tls.connect({ host, port, servername: host });
  let buf = Buffer.alloc(0);
  let waiter: (() => void) | null = null;
  let failed: Error | null = null;
  socket.on("data", (d: Buffer) => {
    buf = Buffer.concat([buf, d]);
    waiter?.();
  });
  socket.on("error", (e: Error) => {
    failed = e;
    waiter?.();
  });
  socket.on("close", () => {
    failed ??= new Error("Spojení se schránkou bylo ukončeno");
    waiter?.();
  });
  const wait = () =>
    new Promise<void>((res, rej) => {
      if (failed) return rej(failed);
      const t = setTimeout(() => rej(new Error("Schránka neodpovídá")), 20_000);
      waiter = () => {
        clearTimeout(t);
        waiter = null;
        res();
      };
    });

  // Reads until a line matches `done`, collecting literals {n}.
  async function readUntil(done: (line: string) => boolean) {
    let text = "";
    const literals: Uint8Array[] = [];
    for (;;) {
      const nl = buf.indexOf("\r\n");
      if (nl < 0) {
        await wait();
        continue;
      }
      const line = buf.subarray(0, nl).toString("utf8");
      buf = buf.subarray(nl + 2);
      text += line + "\n";
      const lit = line.match(/\{(\d+)\}$/);
      if (lit) {
        const n = Number(lit[1]);
        while (buf.length < n) await wait();
        literals.push(new Uint8Array(buf.subarray(0, n)));
        buf = buf.subarray(n);
        continue;
      }
      if (done(line)) return { lines: text, literals };
    }
  }

  await readUntil((l) => l.startsWith("* OK") || l.startsWith("* PREAUTH") || l.startsWith("* BYE"));
  let tagN = 0;
  return {
    async cmd(c) {
      const tag = `A${++tagN}`;
      socket.write(`${tag} ${c}\r\n`);
      const r = await readUntil((l) => l.startsWith(tag + " "));
      const last = r.lines.trim().split("\n").pop() ?? "";
      if (!last.startsWith(`${tag} OK`)) throw new Error(`IMAP: ${last.replace(tag, "").trim()}`);
      return r;
    },
    close() {
      try {
        socket.write("Z LOGOUT\r\n");
        socket.end();
      } catch {
        /* ignore */
      }
    },
  };
}

/** Fetches unread messages (raw RFC822), calls handle, then marks each as read. */
export async function processUnread(opts: {
  host: string;
  port: number;
  user: string;
  password: string;
  max: number;
  handle: (raw: Uint8Array) => Promise<void>;
}): Promise<number> {
  const c = await connect(opts.host, opts.port);
  try {
    await c.cmd(`LOGIN ${quote(opts.user)} ${quote(opts.password)}`);
    await c.cmd("SELECT INBOX");
    const s = await c.cmd("UID SEARCH UNSEEN");
    const uids = (s.lines.match(/^\* SEARCH(.*)$/m)?.[1] ?? "").trim().split(/\s+/).filter(Boolean).slice(0, opts.max);
    for (const uid of uids) {
      const f = await c.cmd(`UID FETCH ${uid} BODY.PEEK[]`);
      if (f.literals[0]) await opts.handle(f.literals[0]);
      await c.cmd(`UID STORE ${uid} +FLAGS (\\Seen)`);
    }
    return uids.length;
  } finally {
    c.close();
  }
}
