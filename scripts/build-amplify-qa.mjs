import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const qaApi = "https://qa.api.cornerleague.com/api";
const qaSite = "https://qa.media.cornerleague.com";
const qaAdmin = "https://qa.admin.cornerleague.com";

if (!process.env.VITE_FIREBASE_API_KEY?.trim()) {
  throw new Error("Set VITE_FIREBASE_API_KEY to the public Corner League QA Firebase web API key.");
}

execFileSync("npm", ["run", "build"], {
  stdio: "inherit",
  env: {
    ...process.env,
    SITE_ORIGIN: qaSite,
    CL_API_URL: "",
    VITE_API_BASE: qaApi,
    VITE_API_URL: qaApi,
    VITE_REFRESH_PATH: "/auth/refresh",
    VITE_APP_ENV: "qa",
    VITE_MIXPANEL_TOKEN: "",
  },
});

const index = "dist/index.html";
const html = readFileSync(index, "utf8").replace(
  /<meta\b[^>]*\bname=["']robots["'][^>]*>/gi,
  "",
);
if (!html.includes("</head>")) {
  throw new Error("Could not add the QA robots directive to the built index.");
}
writeFileSync(
  index,
  html.replace("</head>", '<meta name="robots" content="noindex, nofollow">\n</head>'),
);
writeFileSync("dist/robots.txt", "User-agent: *\nDisallow: /\n");
rmSync("dist/sitemap.xml", { force: true });

for (const directory of ["dist/assets", "dist/widgets"]) {
  for (const file of readdirSync(directory).filter((name) => name.endsWith(".js"))) {
    const path = join(directory, file);
    const bundle = readFileSync(path, "utf8");
    const qaBundle = bundle.replaceAll("https://admin.cornerleague.com", qaAdmin);
    if (qaBundle !== bundle) writeFileSync(path, qaBundle);
  }
}
