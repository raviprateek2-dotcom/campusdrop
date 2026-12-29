import { execSync } from "child_process";
import fs from "fs";

export function runGitSecretAndSizeGuard() {
  const raw = execSync("git status --porcelain", { encoding: "utf8" });
  const lines = raw
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  for (const line of lines) {
    const file = line.split(/\s+/).pop() ?? "";
    if (!file) continue;

    if (/^\.env($|\.)/.test(file) && file !== ".env.example") {
      throw new Error(`BLOCKED: Refusing to stage secret env file: ${file}`);
    }
    if (/\.(pem|key|p12|pfx|zip)$/i.test(file)) {
      throw new Error(`BLOCKED: Refusing to stage key or zip archive: ${file}`);
    }
    if (fs.existsSync(file) && fs.statSync(file).isFile()) {
      const stat = fs.statSync(file);
      if (stat.size > 5 * 1024 * 1024) {
        throw new Error(`BLOCKED: Oversized file (>5MB): ${file}`);
      }
      const content = fs.readFileSync(file, "utf8");
      if (/BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|sk_live_[0-9a-zA-Z]{16,}|rzp_live_[0-9a-zA-Z]{12,}/.test(content)) {
        throw new Error(`BLOCKED: Potential live credential or private key detected in ${file}`);
      }
    }
  }
  return "Secret and binary guard passed.";
}

if (process.argv.includes("--check-only")) {
  console.log(runGitSecretAndSizeGuard());
}
