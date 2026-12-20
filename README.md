# brese.ro

Registru public, cu surse, al breșelor de securitate și al expunerilor de date personale din România.

Site: https://vulnerabilitati.axiontic.ro (viitorul domeniu: brese.ro)

Fiecare fișă spune ce s-a întâmplat, ce date ar fi putut fi expuse, ce a făcut firma și ce poate face o persoană afectată, cu sursa la vedere. Registrul este parțial și actualizat manual. Nimic nu se publică automat.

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
