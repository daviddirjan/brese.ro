# Cum contribui

## Reguli editoriale

1. **Doar cu sursă.** Fiecare breșă are cel puțin o sursă verificabilă: comunicat ANSPDCP sau DNSC, raportare BVB, comunicat al firmei, email trimis clienților sau articol de presă cu sursă identificabilă.
2. **Fără date personale.** Nu publicăm date ale persoanelor afectate. Nu descărcăm, nu publicăm și nu linkuim date scurse.
3. **Fără persoane fizice.** PFA-urile și alte persoane fizice nu sunt numite, chiar dacă au fost amendate.
4. **Exact ca în sursă.** Formulăm „date care ar fi putut fi expuse” și nu adăugăm nimic ce sursa nu spune. Datele incidentului și ale detectării se trec doar dacă sursa le dă exact.
5. **Revendicările ransomware** (de exemplu de pe ransomware.live) rămân marcate ca neconfirmate până la confirmarea firmei sau a unei autorități.
6. **Fără linie lungă (—)** în texte.

## Pași

1. Adaugă firma în `data/firme/{id}.yaml`, dacă nu există.
2. Adaugă breșa în `data/brese/{firma}-{AAAA-LL-ZZ}.yaml`. Data este cea a anunțului sau a primei publicări.
3. Dacă există o amendă, adaug-o în `data/amenzi/`.
4. Rulează `npm run valideaza`, apoi deschide un pull request.

Câmpurile permise sunt descrise în `schema/`.

## Corecturi de la firme

Firmele pot cere corectarea unei fișe printr-un issue sau prin pagina /semnaleaza/ de pe site, cu o sursă. Corecturile rămân vizibile în istoricul proiectului.

## Fișele adăugate automat

În fiecare dimineață, `scripts/actualizeaza.mjs` (pornit de `.github/workflows/actualizare.yml`) adaugă comunicatele ANSPDCP noi despre breșe și revendicările ransomware noi pentru România. Aceste fișe au `automat: true` și apar pe site cu iconița „Adăugată automat, în curs de verificare”.

Ca să verifici o fișă:

1. Citește sursa și corectează `titlu`, `cauza`, `risc`, `date_expuse`, textele și, la firmele noi, `tip`, `sector`, `cui`, `judet`, `localitate`.
2. Șterge rândul `automat: true` din breșă și din amenda legată de ea, apoi pune data de azi la `revizuit`.
3. Dacă nu e o breșă, șterge fișierele. Comunicatul rămâne în `data/parcurse.yaml`, deci nu va fi adăugat din nou.

Comunicatele pe care scriptul nu le-a putut citi sigur apar în `data/parcurse.yaml`, la `de_verificat`. După ce le rezolvi, șterge intrarea.
