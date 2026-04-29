async function test() {
  for (const url of ['http://localhost:3000/api/status', 'http://localhost:3000/api/market', 'http://localhost:3000/api/scanner']) {
    try {
      const res = await fetch(url);
      const text = await res.text();
      console.log(url, res.status, text.substring(0, 50));
    } catch(err) {
      console.log(url, "Error:", err);
    }
  }
}
test();
