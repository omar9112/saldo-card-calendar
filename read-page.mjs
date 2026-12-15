// Prints the text of a web page, for reading an issuer's announcement. Exit 0: text printed. Exit 3: the page doesn't exist (yet). Exit 4: there was no text to read.
export const toText = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, "\n")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&reg;|&#174;/g, "")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
/** A page that loads fine but says it isn't there: some issuers answer 200 for an address they haven't published. */
export const isMissing = (status, text) => status === 404 || /PAGE NOT FOUND|page you.{0,20}(looking|requested).{0,30}(not|no longer)/i.test(text.slice(0, 2000));

if (import.meta.url === `file://${process.argv[1]}`) {
  const url = process.argv[2];
  if (!url) {
    console.error("usage: node read-page.mjs <url>");
    process.exit(2);
  }
  const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (saldo-card-calendar)" }, redirect: "follow" });
  const text = toText(await res.text());
  if (isMissing(res.status, text)) {
    console.error(`Not published: ${url} (${res.status})`);
    process.exit(3);
  }
  if (text.length < 500) {
    console.error(`Nothing to read at ${url}: it may need a browser`);
    process.exit(4);
  }
  console.log(text);
}
