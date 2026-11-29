
import { createSign } from "node:crypto";

const clientEmail = process.env.GSC_CLIENT_EMAIL;
const privateKey = process.env.GSC_PRIVATE_KEY?.replace(/\\n/g, "\n");
const siteUrl = process.env.GSC_SITE_URL;

const sitemapUrl = "https://aadishaktitours.in/sitemap.xml";

if (!clientEmail || !privateKey || !siteUrl) {
  throw new Error("Google Search Console credentials are missing");
}

// Create Google service account JWT
const base64url = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

const now = Math.floor(Date.now() / 1000);

const header = base64url({
  alg: "RS256",
  typ: "JWT"
});

const payload = base64url({
  iss: clientEmail,
  scope: "https://www.googleapis.com/auth/webmasters",
  aud: "https://oauth2.googleapis.com/token",
  iat: now,
  exp: now + 3600
});

const unsignedToken = `${header}.${payload}`;

const signer = createSign("RSA-SHA256");
signer.update(unsignedToken);
signer.end();

const signature = signer.sign(privateKey, "base64url");
const assertion = `${unsignedToken}.${signature}`;

// Get Google access token
const tokenResponse = await fetch(
  "https://oauth2.googleapis.com/token",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: new URLSearchParams({
      grant_type:
        "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion
    })
  }
);

if (!tokenResponse.ok) {
  throw new Error(
    `Google authentication failed: ${await tokenResponse.text()}`
  );
}

const tokenData = await tokenResponse.json();

// Submit sitemap to Google
const endpoint =
  "https://www.googleapis.com/webmasters/v3/sites/" +
  encodeURIComponent(siteUrl) +
  "/sitemaps/" +
  encodeURIComponent(sitemapUrl);

const response = await fetch(endpoint, {
  method: "PUT",
  headers: {
    Authorization: `Bearer ${tokenData.access_token}`
  }
});

if (!response.ok) {
  throw new Error(
    `Sitemap submission failed: ${await response.text()}`
  );
}

console.log("Google Search Console sitemap submitted successfully!");
console.log(sitemapUrl);
