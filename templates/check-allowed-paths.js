#!/usr/bin/env node
// Claude Code PreToolUse hook: block access to sensitive paths.
// Input: JSON via stdin ({ tool_name, tool_input, ... })
// Output: JSON via stdout ({ decision: "allow" | "block", reason?: string })
// Fail-open: on parse error, allow to avoid breaking Claude Code.

let data = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (c) => { data += c; });
process.stdin.on("end", () => {
  try {
    const j = JSON.parse(data);
    const toolName = j.tool_name || "";
    const ti = j.tool_input || {};

    // Collect target strings to inspect.
    // Grep's "pattern" field is intentionally excluded to avoid false
    // positives when the user legitimately searches for "secrets" etc.
    const targets = [];
    if (ti.file_path) targets.push({ field: "file_path", value: String(ti.file_path) });
    if (ti.notebook_path) targets.push({ field: "notebook_path", value: String(ti.notebook_path) });
    if (ti.path && toolName !== "Grep") targets.push({ field: "path", value: String(ti.path) });
    if (ti.command) targets.push({ field: "command", value: String(ti.command) });

    const patterns = [
      { name: "SSH keys (.ssh)", re: /(^|[\/\\])\.ssh([\/\\]|$)/i },
      { name: "AWS credentials (.aws)", re: /(^|[\/\\])\.aws([\/\\]|$)/i },
      { name: "GCloud credentials", re: /(^|[\/\\])\.config[\/\\]gcloud([\/\\]|$)/i },
      { name: "Env file (.env)", re: /(^|[\/\\])\.env(\.[^\/\\]*)?$/i },
      { name: "Credentials file or dir", re: /(^|[\/\\])credentials([\/\\]|\.[^\/\\]*)?(\s|$)/i },
      { name: "Secrets file or dir", re: /(^|[\/\\])secrets([\/\\]|\.[^\/\\]*)?(\s|$)/i },
    ];

    for (const target of targets) {
      for (const p of patterns) {
        if (p.re.test(target.value)) {
          const reason = `Blocked by check-allowed-paths hook: ${p.name} pattern matched in ${target.field}="${target.value}". If this is a false positive, edit ~/.claude/scripts/check-allowed-paths.js`;
          console.log(JSON.stringify({ decision: "block", reason }));
          return;
        }
      }
    }

    console.log(JSON.stringify({ decision: "allow" }));
  } catch (e) {
    // Fail-open on any error so Claude Code keeps working.
    console.log(JSON.stringify({ decision: "allow" }));
  }
});
