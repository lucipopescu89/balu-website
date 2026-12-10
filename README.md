# AtelierBalu – site atelier de tâmplărie

Site static (HTML, CSS și puțin JavaScript), fără instalări. Se publică direct pe Vercel.

## Pagini

| Fișier | Pagina |
|---|---|
| `index.html` | Pagina principală (hero cu poze care se schimbă, despre, categorii, lucrări recente, galerie, cum lucrăm, harta lucrărilor cu recenzii, cerere ofertă) |
| `lucrari.html` | Portofoliu cu filtre pe categorii |
| `proiect-scara-lemn-natur.html` | Exemplu de pagină de proiect (galerie, descriere, clip, proiecte similare) |
| `atelier.html` | Povestea, echipa, proiectare 3D, atelier CNC, toate clipurile |
| `shop.html` | Shop „în curând” |

## Unde se schimbă lucrurile

- **Logo:** `assets/img/logo-dark.svg` (pe fundal deschis) și `assets/img/logo-light.svg` (în footer). Monograma AB este în `favicon.svg`.
- **Culori și fonturi:** la începutul fișierului `assets/css/style.css`, în blocul `:root` (alb, piatră, antracit, cerneală; font Albert Sans).
- **Pozele din hero:** în `index.html`, în cele două rame (`frame--wide` și `frame--tall`). Fiecare `<img data-src="...">` în plus intră în rotație.
- **Galeria de pe prima pagină:** în `index.html`, secțiunea `#galerie`. Fiecare `<button class="gallery__item">` este o poză; click pe ea o mărește.
- **Harta lucrărilor:** în `index.html`, secțiunea `#harta`. Fiecare localitate este un buton cu coordonate (`data-lat`, `data-lng`). O recenzie nouă se adaugă ca `<figure class="review" data-review-for="...">` și apare automat pe hartă. Harta folosește Leaflet și OpenStreetMap, încărcate doar când se ajunge la hartă. Deschisă direct de pe calculator, harta folosește imagini Esri, pentru că OpenStreetMap le blochează în afara unui site publicat.
- **Pozele lucrărilor:** în `assets/img/lucrari/`, câte un folder pentru fiecare lucrare (`01.jpg` = poza mare, `01-md.jpg` = varianta mică). Fiecare lucrare are pagina ei (`proiect-....html`), iar cardurile din Lucrări duc la ea. Pozele vechi din `assets/img/` (dsc-, hero-, scari-, usi-, masa-, mansarda-, intrare-) nu mai sunt folosite și se pot șterge.
- **Logoul:** `assets/img/logo-dark.svg` (header) și `assets/img/logo-light.svg` (footer). Pentru un logo nou se înlocuiesc aceste două fișiere.
- **Modelul 3D din secțiunea Proiectare 3D (prima pagină):** în `assets/js/model3d.js`. Dimensiunile mobilierului sunt la începutul fișierului, în centimetri (blocul `DIM`), iar culoarea în `CULOARE`. Modelul se încarcă doar când vizitatorul ajunge la secțiune.
- **Numărul de WhatsApp din formular:** în `assets/js/main.js`, variabila `WHATSAPP`.
- **Fotografii:** în `assets/img/` (lățime de aproximativ 1400 px, JPG).

## Ce rămâne de completat

- Textele dintre paranteze pătrate: `[contact@balu.ro]`, rețelele sociale, detaliile de pe pagina de proiect (`[de completat]`).
- Localitatea fiecărei lucrări: pe cardurile din Lucrări apare acum doar categoria; localitatea se adaugă când e cunoscută.
- Casetele cu linie punctată: randări 3D reale, fotografii sau clipuri CNC, povestea atelierului.
- Recenzii reale: deocamdată două (Costeni, Obârșia-Cloșani).
- Fotografiile marcate „Vizualizare” sunt piese reale prezentate într-un ambient vizualizat digital.

## Pentru programare (etapa următoare)

- Trimiterea reală a formularului (email și fotografii), de exemplu printr-un serviciu de formulare. Acum, formularul pregătește un mesaj pe WhatsApp.
- Versiunile în germană și engleză (butoanele DE / EN afișează acum „în curând”).
- Magazinul online.
