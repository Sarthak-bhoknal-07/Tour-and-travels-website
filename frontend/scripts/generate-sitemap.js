
import fs from "node:fs";
import path from "node:path";

const SITE_URL = "https://aadishaktitours.in";

const appPath = path.resolve("src/App.jsx");
const sitemapPath = path.resolve("public/sitemap.xml");

if (!fs.existsSync(appPath)) {
  throw new Error("App.jsx not found");
}

const appCode = fs.readFileSync(appPath, "utf8");

// Read React Router paths automatically
const routeRegex = /<Route\s+path=["']([^"']+)["']/g;

const routes = [...appCode.matchAll(routeRegex)]
  .map(match => match[1])
  .filter(route =>
    route.startsWith("/") &&
    !route.includes(":") &&
    !route.includes("*")
  );

const uniqueRoutes = [...new Set(routes)];

if (uniqueRoutes.length === 0) {
  throw new Error("No routes found in App.jsx");
}

const escapeXml = (value) =>
  value.replace(/&/g, "&amp;")
       .replace(/</g, "&lt;")
       .replace(/>/g, "&gt;");

const urls = uniqueRoutes.map(route => {
  const url = new URL(route, SITE_URL).href;

  return `  <url>
    <loc>${escapeXml(url)}</loc>
  </url>`;
});

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;

fs.mkdirSync(path.dirname(sitemapPath), {
  recursive: true
});

fs.writeFileSync(sitemapPath, sitemap, "utf8");

console.log("Sitemap generated successfully!");
console.log("Total URLs:", uniqueRoutes.length);
