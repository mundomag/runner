// Vercel Function: puente de vuelos ADS-B para runner.html
const FUENTES = [
  ["adsb.fi", (a, o, r) => `https://opendata.adsb.fi/api/v2/lat/${a}/lon/${o}/dist/${r}`],
  ["adsb.one", (a, o, r) => `https://api.adsb.one/v2/point/${a}/${o}/${r}`],
  ["airplanes.live", (a, o, r) => `https://api.airplanes.live/v2/point/${a}/${o}/${r}`],
  ["adsb.lol", (a, o, r) => `https://api.adsb.lol/v2/point/${a}/${o}/${r}`],
];
const num = /^-?\d+(\.\d+)?$/;

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");
  const { a, o, r } = req.query;
  if (![a, o, r].every((v) => v && num.test(v))) {
    res.status(400).send('{"error":"parametros"}');
    return;
  }
  const errs = [];
  let vacia = null; // si una fuente responde sin aviones, se prueba la siguiente (cada una tiene distintos receptores)
  for (const [n, f] of FUENTES) {
    try {
      const rs = await fetch(f(a, o, r), {
        headers: { "User-Agent": "simulador-clima/1.0" },
        signal: AbortSignal.timeout(6000),
      });
      if (rs.ok) {
        const txt = await rs.text();
        let cuantos = 1;
        try { const j = JSON.parse(txt); cuantos = (j.ac || j.aircraft || []).length; } catch (e) {}
        if (cuantos > 0) {
          // caché de 10 s en el borde de Vercel: muchas visitas comparten una sola consulta
          res.setHeader("Cache-Control", "public, s-maxage=10, stale-while-revalidate=20");
          res.status(200).send(txt);
          return;
        }
        if (!vacia) vacia = txt;
        errs.push(n + " sin aviones");
        continue;
      }
      errs.push(n + " HTTP " + rs.status);
    } catch (e) {
      errs.push(n + " " + (e.name === "TimeoutError" ? "timeout" : e.message));
    }
  }
  if (vacia) {
    res.setHeader("Cache-Control", "public, s-maxage=10");
    res.status(200).send(vacia);
    return;
  }
  res.setHeader("Cache-Control", "no-store");
  res.status(502).send(JSON.stringify({ error: errs.join(" | ") }));
};
