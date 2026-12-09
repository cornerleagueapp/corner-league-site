import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const target = process.env.CL_MEDIA_DEPLOY_TARGET;
if (target !== "qa" && target !== "production") {
  throw new Error("Set CL_MEDIA_DEPLOY_TARGET to qa or production in this Amplify environment.");
}
if (!process.env.VITE_FIREBASE_API_KEY?.trim()) {
  throw new Error(`Set VITE_FIREBASE_API_KEY to the public ${target} Firebase web API key in this Amplify environment.`);
}

const qa = target === "qa";
const api = qa ? "https://qa.api.cornerleague.com/api" : "https://api.cornerleague.com/api";
const media = qa ? "https://qa.media.cornerleague.com" : "https://media.cornerleague.com";

execFileSync("npm", ["run", "build"], {
  stdio: "inherit",
  env: {
    ...process.env,
    SITE_ORIGIN: media,
    CL_API_URL: qa ? "" : (process.env.CL_API_URL || ""),
    VITE_API_BASE: api,
    VITE_API_URL: api,
    VITE_REFRESH_PATH: "/auth/refresh",
    VITE_APP_ENV: target,
    ...(qa ? { VITE_MIXPANEL_TOKEN: "" } : {}),
  },
});

if (qa) {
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
      const qaBundle = bundle.replaceAll(
        "https://admin.cornerleague.com",
        "https://qa.admin.cornerleague.com",
      );
      if (qaBundle !== bundle) writeFileSync(path, qaBundle);
    }
  }
}
