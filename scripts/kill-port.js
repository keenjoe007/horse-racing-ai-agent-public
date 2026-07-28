const { existsSync, readFileSync } = require("fs");
const { execSync } = require("child_process");
const { join } = require("path");

function getPort() {
  if (process.env.PORT) {
    return process.env.PORT;
  }

  const envPath = join(process.cwd(), ".env");
  if (existsSync(envPath)) {
    const match = readFileSync(envPath, "utf8").match(/^PORT=(\d+)\s*$/m);
    if (match) {
      return match[1];
    }
  }

  return "3366";
}

const port = getPort();

try {
  const output = execSync(`lsof -ti tcp:${port}`, { encoding: "utf8" }).trim();
  if (!output) {
    process.exit(0);
  }

  for (const pid of output.split("\n")) {
    if (!pid) {
      continue;
    }

    try {
      process.kill(Number(pid), "SIGKILL");
      console.log(`[kill-port] freed port ${port} (pid ${pid})`);
    } catch (error) {
      if (error.code !== "ESRCH") {
        throw error;
      }
    }
  }
} catch (error) {
  if (error.status === 1) {
    process.exit(0);
  }

  throw error;
}
