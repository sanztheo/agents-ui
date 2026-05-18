import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "bun:test";
import { getAgents, getMcpServers, getStatusInfo } from "../src/lib/meta-info";

describe("meta-info", () => {
  test("reads mcp servers and auth status from claude config", async () => {
    const home = await makeHome();
    await writeClaudeFile(home, "settings.json", JSON.stringify({ mcpServers: { github: {} } }));
    await writeClaudeFile(home, "mcp-needs-auth-cache.json", JSON.stringify({ github: { timestamp: 1 } }));
    await withHome(home, async () => {
      const servers = await getMcpServers();
      expect(servers[0]).toEqual({ name: "github", status: "need auth", source: "settings" });
    });
    await rm(home, { recursive: true, force: true });
  });

  test("reads status data and setting sources from .claude.json", async () => {
    const home = await makeHome();
    await writeClaudeFile(
      home,
      ".claude.json",
      JSON.stringify({ loginMethod: "oauth", organization: "Acme", model: "opus" }),
    );
    await writeClaudeFile(home, "settings.json", JSON.stringify({ mcpServers: { github: {} } }));
    await withHome(home, async () => {
      const status = await getStatusInfo("/tmp/project");
      expect(status.loginMethod).toBe("oauth");
      expect(status.organization).toBe("Acme");
      expect(status.model).toBe("opus");
      expect(status.settingSources).toContain(".claude.json");
    });
    await rm(home, { recursive: true, force: true });
  });

  test("maps pending and failed mcp auth states", async () => {
    const home = await makeHome();
    await writeClaudeFile(
      home,
      "settings.json",
      JSON.stringify({ mcpServers: { pending: {}, failed: {} } }),
    );
    await writeClaudeFile(
      home,
      "mcp-needs-auth-cache.json",
      JSON.stringify({ pending: { pending: true }, failed: { error: "boom" } }),
    );
    await withHome(home, async () => {
      const servers = await getMcpServers();
      expect(servers.find((server) => server.name === "pending")?.status).toBe("pending");
      expect(servers.find((server) => server.name === "failed")?.status).toBe("failed");
    });
    await rm(home, { recursive: true, force: true });
  });

  test("reads agents and frontmatter descriptions", async () => {
    const home = await makeHome();
    await writeClaudeFile(
      home,
      "agents/reviewer.md",
      "---\nname: reviewer\ndescription: Reviews code\n---\nBody",
    );
    await withHome(home, async () => {
      const agents = await getAgents();
      expect(agents[0]?.name).toBe("reviewer");
      expect(agents[0]?.description).toBe("Reviews code");
    });
    await rm(home, { recursive: true, force: true });
  });
});

const makeHome = () => mkdtemp(join(tmpdir(), "agents-ui-meta-"));

const writeClaudeFile = async (home: string, path: string, content: string) => {
  const fullPath = join(home, ".claude", path);
  await mkdir(join(fullPath, ".."), { recursive: true });
  await writeFile(fullPath, content, "utf8");
};

const withHome = async (home: string, run: () => Promise<void>) => {
  const previous = process.env["HOME"];
  process.env["HOME"] = home;
  try {
    await run();
  } finally {
    process.env["HOME"] = previous;
  }
};
