# brese.ro

Registru public, cu surse, al breșelor de securitate și al expunerilor de date personale din România.

Site: https://vulnerabilitati.axiontic.ro (viitorul domeniu: brese.ro)

Fiecare fișă spune ce s-a întâmplat, ce date ar fi putut fi expuse, ce a făcut firma și ce poate face o persoană afectată, cu sursa la vedere. Registrul este parțial. Zilnic, un script adaugă amenzile noi ANSPDCP pentru breșe și revendicările ransomware pentru România; aceste fișe sunt marcate „adăugată automat” până la verificarea manuală (vezi `scripts/actualizeaza.mjs`).

## Cum funcționează

- `data/firme/*.yaml`: firmele și instituțiile
- `data/brese/{firma}-{AAAA-LL-ZZ}.yaml`: câte un fișier pentru fiecare breșă
- `data/amenzi/*.yaml`: amenzile aplicate de autorități
- `schema/`: schemele JSON după care se validează datele
- `src/`: site-ul (Astro), generat static
- `public/logos/`: siglele firmelor (folosite doar pentru identificare)

Fiecare modificare trece prin verificări automate: schema datelor, legăturile dintre fișiere, tipurile, HTML-ul generat, linkurile către surse și căutarea de secrete.

## Rulare locală

```bash
npm ci
npm run valideaza   # verifică datele
npm run dev         # http://localhost:4321
npm run build       # generează site-ul în dist/
npm run verifica-surse  # compară amenzile cu comunicatele ANSPDCP (internet)
```

## Contribuții

Vezi [CONTRIBUTING.md](CONTRIBUTING.md). Pe scurt: o breșă nouă intră doar cu o sursă verificabilă, fără date personale ale persoanelor afectate și fără linkuri către date scurse.

## Surse și mulțumiri

- [ANSPDCP](https://www.dataprotection.ro), [DNSC](https://dnsc.ro), [Bursa de Valori București](https://bvb.ro) și presa din România
- [ransomware.live](https://www.ransomware.live), pentru datele despre revendicările grupurilor ransomware
- [brechas.es](https://brechas.es), proiectul din Spania care a inspirat acest registru

## Licențe

- Cod: [MIT](LICENSE)
- Date (`data/`): [CC BY 4.0](LICENSE-DATA.md)
- Denumirile și siglele firmelor aparțin proprietarilor lor.

Operat de [Axiontic SRL](https://axiontic.ro).

## Logo

Amprenta în culorile steagului (`public/logo.svg`, `public/favicon.svg`) e generată de `scripts/genereaza-logo.py`. Rulează `python3 scripts/genereaza-logo.py 3 public/logo.svg` și `FAV=1 python3 scripts/genereaza-logo.py 5 public/favicon.svg`.

## Actualizare zilnică și publicare

`.github/workflows/actualizare.yml` rulează zilnic la 05:00 UTC, la fiecare push pe `main` și la cerere (Actions → Run workflow):

1. `node scripts/actualizeaza.mjs` caută date noi (doar la rularea programată sau manuală);
2. validează datele, construiește site-ul și validează HTML-ul;
3. salvează fișele noi în repo, cu un commit;
4. urcă `dist/` pe găzduire prin FTPS.

Are nevoie de trei secrete în repo (Settings → Secrets and variables → Actions): `FTP_SERVER`, `FTP_USER`, `FTP_PASSWORD`. Contul FTP trebuie să aibă ca rădăcină folderul subdomeniului.

Probă locală, fără să scrie nimic: `node scripts/actualizeaza.mjs --proba`.
