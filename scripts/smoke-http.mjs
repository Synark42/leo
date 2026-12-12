const base = (process.env.BASE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");

const checks = [
  ["home", "/", "Leo Events &amp; Tours"],
  ["journey detail", "/journeys/spiti", "Spiti"],
  ["journal detail", "/journal/a-slower-way-through-kerala", "Kerala"],
  ["customer portal", "/portal", "My journeys"],
  ["admin workspace", "/admin", "Leo workspace"],
  ["agent inbox", "/agent", "TEAM INBOX"],
  ["robots", "/robots.txt", "User-Agent"],
  ["sitemap", "/sitemap.xml", "<urlset"],
];

let failed = 0;
for (const [name, path, expected] of checks) {
  try {
    const response = await fetch(`${base}${path}`);
    const body = await response.text();
    if (!response.ok || !body.includes(expected)) {
      failed += 1;
      console.error(`FAIL ${name}: ${response.status} or missing ${expected}`);
      continue;
    }
    console.log(`PASS ${name}: ${response.status}`);
  } catch (error) {
    failed += 1;
    console.error(`FAIL ${name}: ${error instanceof Error ? error.message : error}`);
  }
}

if (failed) {
  console.error(`${failed} smoke check(s) failed.`);
  process.exitCode = 1;
} else {
  console.log(`All ${checks.length} smoke checks passed against ${base}.`);
}
