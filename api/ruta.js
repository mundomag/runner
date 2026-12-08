// Vercel Function: ruta y aerolínea por callsign (adsbdb)
module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");
  const cs = req.query.cs;
  if (!cs || !/^[A-Za-z0-9]{2,10}$/.test(cs)) {
    res.status(400).send('{"error":"callsign"}');
    return;
  }
  try {
    const rs = await fetch("https://api.adsbdb.com/v0/callsign/" + cs, {
      headers: { "User-Agent": "simulador-clima/1.0" },
      signal: AbortSignal.timeout(6000),
    });
    res.setHeader("Cache-Control", "public, s-maxage=3600");
    res.status(rs.status).send(await rs.text());
  } catch (e) {
    res.setHeader("Cache-Control", "no-store");
    res.status(502).send(JSON.stringify({ error: String(e) }));
  }
};
