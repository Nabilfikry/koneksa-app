import { runSeed } from "./seed.js";

runSeed().catch((err: unknown) => {
  console.error("[seed] gagal:", err);
  process.exit(1);
});
