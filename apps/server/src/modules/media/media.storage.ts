import { createHash, createHmac } from "node:crypto";
import { env, type AppEnv } from "../../config/env.js";

/** Token DI; `null` bila object storage tidak dikonfigurasi (gambar disimpan di PostgreSQL). */
export const OBJECT_STORAGE = Symbol("OBJECT_STORAGE");

export interface ObjectStorage {
  put(key: string, data: Buffer, contentType: string): Promise<void>;
  /** `null` bila objek tidak ada. */
  get(key: string): Promise<Buffer | null>;
  /** Objek yang sudah tidak ada dianggap berhasil dihapus. */
  delete(key: string): Promise<void>;
}

export interface S3Config {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

const TIMEOUT_MS = 10_000;

const sha256 = (data: Buffer | string) => createHash("sha256").update(data).digest("hex");
const hmac = (key: Buffer | string, data: string) =>
  createHmac("sha256", key).update(data).digest();

/** Header bertanda tangan AWS Signature V4 untuk request tanpa query string. */
export function signRequest(
  config: S3Config,
  method: string,
  url: URL,
  body: Buffer,
  now = new Date()
): Record<string, string> {
  const timestamp = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const date = timestamp.slice(0, 8);
  const scope = `${date}/${config.region}/s3/aws4_request`;
  const bodyHash = sha256(body);
  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
  const canonicalRequest = [
    method,
    url.pathname,
    "",
    `host:${url.host}`,
    `x-amz-content-sha256:${bodyHash}`,
    `x-amz-date:${timestamp}`,
    "",
    signedHeaders,
    bodyHash,
  ].join("\n");
  const key = [date, config.region, "s3", "aws4_request"].reduce<Buffer | string>(
    hmac,
    `AWS4${config.secretAccessKey}`
  );
  const signature = createHmac("sha256", key)
    .update(["AWS4-HMAC-SHA256", timestamp, scope, sha256(canonicalRequest)].join("\n"))
    .digest("hex");
  return {
    "x-amz-content-sha256": bodyHash,
    "x-amz-date": timestamp,
    authorization: `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
}

/** Klien S3 minimal (path-style) untuk penyimpanan yang kompatibel S3, mis. Neon Object Storage. */
export class S3Storage implements ObjectStorage {
  constructor(private readonly config: S3Config) {}

  private async request(method: string, key: string, body?: Buffer, contentType?: string) {
    const base = this.config.endpoint.replace(/\/+$/, "");
    const url = new URL(`${base}/${this.config.bucket}/${key}`);
    const res = await fetch(url, {
      method,
      headers: {
        ...signRequest(this.config, method, url, body ?? Buffer.alloc(0)),
        ...(contentType ? { "content-type": contentType } : {}),
      },
      body: body ? new Uint8Array(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok && res.status !== 404) {
      // Kode error S3 cukup untuk diagnosis; isi respons bisa memuat access key.
      const code = /<Code>(\w+)<\/Code>/.exec(await res.text())?.[1] ?? "tanpa kode";
      throw new Error(`Object storage ${method} gagal: ${res.status} ${code}`);
    }
    return res;
  }

  async put(key: string, data: Buffer, contentType: string) {
    const res = await this.request("PUT", key, data, contentType);
    if (!res.ok) throw new Error(`Object storage PUT gagal: ${res.status} bucket tidak ditemukan`);
  }

  async get(key: string) {
    const res = await this.request("GET", key);
    return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
  }

  async delete(key: string) {
    await this.request("DELETE", key);
  }
}

/** `loadEnv` sudah memastikan kredensial lengkap bila `S3_BUCKET` diisi. */
export function createObjectStorage(source: AppEnv = env): ObjectStorage | null {
  const { S3_BUCKET, AWS_ENDPOINT_URL_S3, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY } = source;
  if (!S3_BUCKET || !AWS_ENDPOINT_URL_S3 || !AWS_ACCESS_KEY_ID || !AWS_SECRET_ACCESS_KEY)
    return null;
  return new S3Storage({
    endpoint: AWS_ENDPOINT_URL_S3,
    region: source.AWS_REGION,
    bucket: S3_BUCKET,
    accessKeyId: AWS_ACCESS_KEY_ID,
    secretAccessKey: AWS_SECRET_ACCESS_KEY,
  });
}
