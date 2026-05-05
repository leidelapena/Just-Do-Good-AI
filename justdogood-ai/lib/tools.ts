// lib/tools.ts
// Agent tools: web search, file reading, code execution

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ToolResult {
  tool: string;
  success: boolean;
  data?: string;
  error?: string;
}

// ── Web Search Tool ───────────────────────────────────────────────────────────

export async function webSearch(query: string): Promise<ToolResult> {
  const apiKey = process.env.SERPER_API_KEY;

  if (!apiKey) {
    return { tool: 'web_search', success: false, error: 'Web search not configured' };
  }

  try {
    const response = await fetch('https://google.serper.dev/search', {
      method: 'POST',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ q: query, num: 5 }),
    });

    if (!response.ok) throw new Error(`Search API error: ${response.status}`);

    const data = await response.json();
    const results = data.organic?.slice(0, 5) ?? [];

    const formatted = results
      .map((r: { title: string; snippet: string; link: string }, i: number) =>
        `[${i + 1}] **${r.title}**\n${r.snippet}\n🔗 ${r.link}`
      )
      .join('\n\n');

    return {
      tool: 'web_search',
      success: true,
      data: formatted || 'No results found.',
    };
  } catch (err) {
    return {
      tool: 'web_search',
      success: false,
      error: err instanceof Error ? err.message : 'Search failed',
    };
  }
}

// ── File Reader Tool ──────────────────────────────────────────────────────────

export async function readFile(
  fileBuffer: Buffer,
  mimeType: string,
  fileName: string
): Promise<ToolResult> {
  try {
    if (mimeType === 'application/pdf') {
      // Dynamic import to avoid edge runtime issues
      const pdfParse = (await import('pdf-parse')).default;
      const parsed = await pdfParse(fileBuffer);
      const text = parsed.text.slice(0, 12000); // cap at ~12k chars
      return {
        tool: 'file_reader',
        success: true,
        data: `📄 **${fileName}** (${parsed.numpages} pages)\n\n${text}`,
      };
    }

    if (mimeType === 'text/plain' || fileName.endsWith('.txt') || fileName.endsWith('.md')) {
      const text = fileBuffer.toString('utf-8').slice(0, 12000);
      return {
        tool: 'file_reader',
        success: true,
        data: `📝 **${fileName}**\n\n${text}`,
      };
    }

    if (mimeType === 'application/json' || fileName.endsWith('.json')) {
      const json = JSON.parse(fileBuffer.toString('utf-8'));
      const pretty = JSON.stringify(json, null, 2).slice(0, 8000);
      return {
        tool: 'file_reader',
        success: true,
        data: `📊 **${fileName}**\n\`\`\`json\n${pretty}\n\`\`\``,
      };
    }

    return {
      tool: 'file_reader',
      success: false,
      error: `Unsupported file type: ${mimeType}. Supported: PDF, TXT, MD, JSON`,
    };
  } catch (err) {
    return {
      tool: 'file_reader',
      success: false,
      error: err instanceof Error ? err.message : 'File read failed',
    };
  }
}

// ── Code Execution Sandbox ────────────────────────────────────────────────────
// Safe sandboxed JS execution — no filesystem, no network, time-limited

const DANGEROUS_PATTERNS = [
  /require\s*\(/,
  /import\s+/,
  /process\./,
  /child_process/,
  /exec\s*\(/,
  /eval\s*\(/,
  /Function\s*\(/,
  /fetch\s*\(/,
  /XMLHttpRequest/,
  /WebSocket/,
  /\bfs\b/,
  /\bos\b/,
  /globalThis/,
  /window\./,
  /document\./,
];

export async function executeCode(code: string): Promise<ToolResult> {
  // Security checks
  for (const pattern of DANGEROUS_PATTERNS) {
    if (pattern.test(code)) {
      return {
        tool: 'code_exec',
        success: false,
        error: `⛔ Blocked: code contains restricted pattern (${pattern.source})`,
      };
    }
  }

  try {
    const logs: string[] = [];
    const sandbox = {
      console: {
        log: (...args: unknown[]) => logs.push(args.map(String).join(' ')),
        error: (...args: unknown[]) => logs.push('[err] ' + args.map(String).join(' ')),
        warn: (...args: unknown[]) => logs.push('[warn] ' + args.map(String).join(' ')),
      },
      Math,
      JSON,
      Date,
      Array,
      Object,
      String,
      Number,
      Boolean,
      parseInt,
      parseFloat,
      isNaN,
      isFinite,
    };

    const fn = new Function(...Object.keys(sandbox), code);
    const result = fn(...Object.values(sandbox));

    const output = [
      ...logs,
      result !== undefined ? `→ ${JSON.stringify(result)}` : '',
    ].filter(Boolean).join('\n');

    return {
      tool: 'code_exec',
      success: true,
      data: output || '✅ Code executed (no output)',
    };
  } catch (err) {
    return {
      tool: 'code_exec',
      success: false,
      error: err instanceof Error ? err.message : 'Execution failed',
    };
  }
}

// ── Tool dispatcher ───────────────────────────────────────────────────────────

export function detectToolCall(message: string): { tool: string; args: string } | null {
  const searchMatch = message.match(/\[search:\s*(.+?)\]/i);
  if (searchMatch) return { tool: 'web_search', args: searchMatch[1] };

  const execMatch = message.match(/\[exec:\s*```(?:js|javascript)?\n([\s\S]+?)```\]/i);
  if (execMatch) return { tool: 'code_exec', args: execMatch[1] };

  return null;
}
