# CPLF · Ciber pa los frenes

Dashboard minimalista en vivo de **ciberseguridad global** (con filtro secundario para **LATAM / CIAC**), **mapa global 3D de densidad de ataques**, **All Tech News** (Linux, Hardware, OS y mercado tech), **podcasts recientes** (*The WAN Show* y similares), **alertas personalizadas por tu stack** y **foro de comunidad**.

- **Sitio en vivo (GitHub Pages):** https://jsposu.github.io/cplf/
- Los datos se actualizan automáticamente cada 2 horas mediante GitHub Actions (`npm run generate:data`).

## Uso local (con backend completo + GitHub OAuth opcional)

```bash
npm install
npm run build
npm start
# Abre http://localhost:8787
```

Para habilitar GitHub OAuth 2.0 real en local, copia `.env.example` a `.env` y agrega `GITHUB_CLIENT_ID` y `GITHUB_CLIENT_SECRET`.

## Atribución de fuentes

- Alertas, ransomware y resúmenes NVD/EPSS: **CIAC** (`@ciberciac` / `landing.ciac.lat`, TLP:CLEAR)
- Vulnerabilidades y priorización: **CISA KEV**, **NIST NVD**, **FIRST EPSS**
- Feeds cyber/tech/podcasts: BleepingComputer, The Hacker News, Krebs on Security, Dark Reading, Phoronix, OMG! Ubuntu, Tom's Hardware, Ars Technica, The Verge, CNBC Tech, TechCrunch, The WAN Show, Waveform, The Vergecast, Linux Unplugged, Risky Business, Security Now y Darknet Diaries.
