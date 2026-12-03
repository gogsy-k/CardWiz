const HOST = "cardwiz.in";
const KEY = "7c9f2a4e8b1d4a6f9c3e5a7b8d0e2f4a";

const paths = process.argv.slice(2);
let urls;
if (paths.length) {
  urls = paths.map((p) => `https://${HOST}${p.startsWith("/") ? p : "/" + p}`);
} else {
  const xml = await fetch(`https://${HOST}/sitemap.xml`).then((r) => r.text());
  urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()).filter((u) => u.startsWith(`https://${HOST}`));
}
if (!urls.length) throw new Error("no URLs found");
const keyOk = (await fetch(`https://${HOST}/${KEY}.txt`).then((r) => r.text())).trim() === KEY;
if (!keyOk) throw new Error("key file is not live on the site; deploy first");

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls.slice(0, 10000) }),
});
console.log(`CardWiz IndexNow: ${res.status} ${res.statusText} for ${urls.length} URLs`);
if (res.status >= 400) {
  console.log(await res.text());
  process.exit(1);
}
