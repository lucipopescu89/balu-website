# AtelierBalu – site atelier de tâmplărie

Site static (HTML, CSS și puțin JavaScript), fără instalări. Se publică direct pe Vercel.

## Pagini

| Fișier | Pagina |
|---|---|
| `index.html` | Pagina principală, 7 secțiuni: landing cu poze care se schimbă, bara cu cifre, galeria mozaic, Proiectare 3D cu cei 4 pași, Atelier CNC, harta lucrărilor cu recenzii, cererea de ofertă |
| `lucrari.html` | Portofoliu cu filtre pe categorii |
| `proiect-scara-lemn-natur.html` | Exemplu de pagină de proiect (galerie, descriere, clip, proiecte similare) |
| `atelier.html` | Clipul din atelier, povestea, proiectare 3D și atelier CNC |
| `shop.html` | Shop: piesele de vânzare, cu prețuri (acum 3 mese; obiectele noi se adaugă pe parcurs) |
| `shop-masa-frasin.html`, `shop-birou-frasin.html`, `shop-masa-rotunda.html` | Pagina fiecărei piese din Shop, cu formular de rezervare |

## Unde se schimbă lucrurile

- **Logo:** `assets/img/logo-dark.svg` (pe fundal deschis) și `assets/img/logo-light.svg` (în footer). Monograma AB este în `favicon.svg` (iconița din tabul browserului); `favicon.ico` și `apple-touch-icon.png` sunt aceeași iconiță pentru Safari și pentru ecranul telefonului.
- **Culori și fonturi:** la începutul fișierului `assets/css/style.css`, în blocul `:root` (alb, piatră, antracit, cerneală; font Albert Sans).
- **Pozele din hero:** în `index.html`, în cele două rame (`frame--wide` și `frame--tall`). Fiecare `<img data-src="...">` în plus intră în rotație.
- **Galeria de pe prima pagină:** în `index.html`, secțiunea `#galerie`. Fiecare `<button class="mosaic__item">` este o poză; click pe ea o mărește și arată linkul spre pagina lucrării (`data-project`). Locul fiecărei poze îl dă litera din clasă (`mosaic__a` … `mosaic__f`), iar desenul mozaicului este în `assets/css/style.css`, la `.mosaic` (`grid-template-areas`). Ultima casetă, cu săgeata, duce la pagina Lucrări.
- **Pașii de lucru:** în `index.html`, secțiunea `#proiectare`, lista `proiectare__steps`. Modelul 3D și poza sunt sub ea.
- **Pozele de la Atelier CNC (prima pagină):** în `index.html`, secțiunea `#cnc`, cele trei `<a class="cnc__item">`. Toate au același crop, vertical (2:3).
- **Paginile pieselor CNC** (panouri, sculpturi, firmă): pozele și clipurile stau în `project-grid`, toate cu același crop (3:4). Numărul de coloane îl dă clasa `project-grid--2`, `--3` sau `--4`.
- **Împărțirea textului pe rânduri:** se face singură pe tot site-ul, din `assets/js/main.js` (partea „tipografie”). Cuvintele scurte și ultimul cuvânt nu rămân singure, iar o propoziție nouă începe pe rând nou dacă nu mai are loc. Textele noi se scriu normal, fără nimic special.
- **Harta lucrărilor:** în `index.html`, secțiunea `#harta`. Fiecare localitate este un buton cu coordonate (`data-lat`, `data-lng`), în lista care se deschide sub hartă. O recenzie nouă se adaugă ca `<figure class="review" data-review-for="...">`, lângă hartă, și apare automat pe ea; textele lungi se scurtează singure, cu butonul „Citește tot”. La o localitate nouă se schimbă și cifra din bara cu experiența („13 localități”). Harta folosește Leaflet și OpenStreetMap, încărcate doar când se ajunge la hartă. Deschisă direct de pe calculator, harta folosește imagini Esri, pentru că OpenStreetMap le blochează în afara unui site publicat.
- **Pozele lucrărilor:** în `assets/img/lucrari/`, câte un folder pentru fiecare lucrare (`01.jpg` = poza mare, `01-md.jpg` = varianta mică). Fiecare lucrare are pagina ei (`proiect-....html`), iar cardurile din Lucrări duc la ea. Pozele vechi din `assets/img/` (dsc-, hero-, scari-, usi-, masa-, mansarda-, intrare-) nu mai sunt folosite și se pot șterge.
- **Logoul:** `assets/img/logo-dark.svg` (header) și `assets/img/logo-light.svg` (footer). Pentru un logo nou se înlocuiesc aceste două fișiere.
- **Modelul 3D din secțiunea Proiectare 3D (prima pagină):** în `assets/js/model3d.js`. Dimensiunile mobilierului sunt la începutul fișierului, în centimetri (blocul `DIM`), iar culoarea în `CULOARE`. Modelul se încarcă doar când vizitatorul ajunge la secțiune.
- **Prețurile din Shop:** în `assets/js/shop.js`, în blocul `PRETURI` (în lei, pentru dimensiunile din fotografii). Un preț schimbat acolo apare peste tot: pe pagina Shop, pe pagina piesei și în mesajul de rezervare. Cu `0` în loc de preț, pe site apare „Preț la cerere”. Echivalentul în euro se calculează cu `CURS_EURO` din același fișier.
- **Textele pieselor din Shop (dimensiuni, esență, descriere):** direct în fișierele `shop-....html`. Formularul de rezervare trimite cererea pe e-mail și o pregătește și pentru WhatsApp, la numărul din `assets/js/main.js` (variabila `WHATSAPP`).
- **Clipurile video:** în `assets/video/`, câte un `.mp4` scurt, fără sunet, cu poza lui de început (`.jpg`, același nume). Pornesc singure când ajung pe ecran și se opresc când ies. Sunt folosite pe pagina Atelierul (`atelier.mp4`, `proiectare-3d.mp4`, `cnc-frezare.mp4`), pe prima pagină la CNC (`cnc-relief.mp4`), pe paginile pieselor CNC (`cnc-relief.mp4`, `sculptura-cnc.mp4`, `sculptura-mana.mp4`) și pe paginile scării din lemn natur (`scara-natur.mp4`) și a ușilor natur (`usa-natur.mp4`). Filmările originale sunt în `D:\WORK\BALU\FILMARI MAI VECHI LIVIU` și în `D:\WORK\BALU\POZE WEBSITE\modificate selectate luci\cnc`.
- **Cererile pe e-mail:** cererea de ofertă și rezervările din Shop ajung la contact@atelierbalu.com prin `api/cerere.js`, care rulează pe Vercel. Parola căsuței stă doar în Vercel, la Settings > Environment Variables, cu numele `SMTP_PASS`; dacă parola căsuței se schimbă, se schimbă și acolo, apoi se publică din nou site-ul. Dacă e-mailul nu pleacă, vizitatorul primește varianta cu WhatsApp. Pe site-ul deschis local, e-mailul nu se trimite. Fișierele `package.json` și `package-lock.json` sunt necesare pentru trimitere și nu se șterg.
- **Numărul de WhatsApp din formular:** în `assets/js/main.js`, variabila `WHATSAPP`.
- **Fotografii:** în `assets/img/` (lățime de aproximativ 1400 px, JPG).

## Ce rămâne de completat

- Textele dintre paranteze pătrate: rețelele sociale, detaliile de pe pagina de proiect (`[de completat]`).
- Localitatea fiecărei lucrări: pe cardurile din Lucrări apare acum doar categoria; localitatea se adaugă când e cunoscută.
- Casetele cu linie punctată: randări 3D reale și alte fotografii.
- Recenzii reale: deocamdată două (Costeni, Obârșia-Cloșani).
- Fotografiile marcate „Vizualizare” sunt piese reale prezentate într-un ambient vizualizat digital.

## Pentru programare (etapa următoare)

- Pagina cu politica de confidențialitate, la care trimite acordul din formulare.
- Versiunile în germană și engleză (butoanele DE / EN afișează acum „în curând”).
- Magazinul online cu plată pe site (acum, piesele din Shop se rezervă prin formular și se plătesc prin transfer).
