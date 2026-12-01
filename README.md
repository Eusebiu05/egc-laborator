# Tema 07 — Shadere GLSL editabile, uniforme, culori procedurale

Proiect bazat pe șablonul laboratorului 07 (.NET 8, OpenTK 4.9.4). Sunt rezolvate problemele
P1–P6 (P6 facultativă) și tema de casă, **varianta A: ceasul**.

## Rulare

În Visual Studio 2022/2026: **Add → Existing Project…** → `EgcLab07/EgcLab07.csproj`, apoi
**Set as Startup Project** și F5. Din terminal, din folderul `Tema`:

```sh
dotnet run --project EgcLab07/EgcLab07.csproj
```

Pe macOS este necesar GLFW (`brew install glfw`); `Program.cs` încarcă biblioteca Homebrew doar pe
macOS, pe Windows este folosită biblioteca din pachetul NuGet.

## Ce s-a implementat

- **P1 (TODO 7.1)** — `Shader.Reload`: se compilează întâi programul nou; dacă apare o eroare,
  programul vechi rămâne activ. Abia după reușită se șterge cel vechi și se golesc locațiile
  uniformelor (ele aparțin programului vechi).
- **P2 (TODO 7.2, 7.3)** — `UniformSet.Apply` tratează `Vector2`, `Vector3` și `bool`;
  `gradient.frag` calculează degradeul după `uAngle`, cu posterizare la `uSteps` trepte;
  `LabScene.Update` copiază valorile tween-urilor `_colorA` / `_colorB` în uniforme la fiecare cadru.
- **P3 (TODO 7.4)** — `pattern.frag`: dungi (`step` + `fract`), tablă de șah (`mod` + `floor`) și
  grilă (`step` pe ambele axe), fără ramificații.
- **P4 (TODO 7.5)** — `rings.frag`: disc cu margine netedă (`smoothstep`) și unde concentrice
  animate cu `uTime`, care pleacă din centru.
- **P5 (TODO 7.6)** — `palette.frag`: paleta cosinus a lui Inigo Quilez, cu `t = vUV.y * uRepeat + uTime * uSpeed`.
- **P6 (TODO 7.7, facultativ)** — `noise.frag`: zgomot „valoare” cu interpolare lină și marmură
  (dungi sinusoidale deformate de `fbm`).

## Tema de casă — varianta A: ceasul

Fișierul scenei: `Teme/ClockScene.cs` (prima linie conține varianta aleasă), shaderul:
`Shaders/clock.frag`. Scena se activează cu **Tab**.

Tot desenul se calculează în fragment shader, pe un singur `Quad`: cadranul rotund, rama, cele 60 de
gradații (cele de oră mai lungi și mai groase), orarul, minutarul, secundarul și butonul central.
În afara cadranului alfa este 0 (`Material.Transparent = true`), deci se vede fundalul ferestrei.

Uniforme proprii (11, din două tipuri — `float` și `vec3`):

| Uniformă | Rol |
|---|---|
| `uHourAngle`, `uMinuteAngle`, `uSecondAngle` | unghiurile acelor, în grade (calculate în C# din timpul de joc) |
| `uDayNight` | 0 = zi, 1 = noapte (Tween) |
| `uTickWidth`, `uHandWidth`, `uRimWidth` | grosimile gradațiilor, acelor și ramei (parametri reglabili) |
| `uDayFace`, `uNightFace`, `uDayInk`, `uNightInk` | culorile cadranului și ale cernelii, pentru zi și noapte |

- **Parametri reglabili** (↑ ↓ aleg, ← → modifică): `ceas.uTickWidth`, `ceas.uHandWidth`, `ceas.uRimWidth`.
- **Tween pe uniformă**: **Space** pornește trecerea lină (0,9 s, EaseInOut) între tema de zi și
  cea de noapte; în pauză tranziția se oprește.
- **Secundarul „sare”**: la fiecare secundă întreagă avansează 6° cu o mișcare scurtă EaseOut, apoi
  stă pe loc; orarul și minutarul se mișcă continuu.
- **Timpul de joc**: P pune pauză (acele îngheață), `[` / `]` încetinesc / accelerează, N revine la normal.
- **U** arată coordonatele UV; **I** afișează uniformele materialului și unghiurile acelor.
- Marginile sunt netede, cu `smoothstep` și `fwidth`, fără trepte vizibile; consola nu raportează
  uniforme inexistente.

Bonusul (cifre romane / faza lunii) nu este implementat.

## Răspunsuri la întrebările laboratorului

- **P1**: dacă `Reload` ar șterge programul vechi înainte de compilarea celui nou, o eroare de
  sintaxă ar lăsa aplicația fără niciun program valid: obiectele ar dispărea (sau ar apărea
  shaderul de rezervă), iar starea anterioară s-ar pierde. De aceea noul program se construiește
  întâi, iar cel vechi se șterge doar după succes.
- **P2**: `Load` rulează o singură dată, dar culorile se schimbă la fiecare cadru în timpul
  tranziției; uniformele trebuie trimise cu valoarea curentă la fiecare desenare. În plus, după o
  reîncărcare, programul nou are toate uniformele 0, deci valorile trebuie trimise din nou.
- **P3**: la `uScale` mare, o celulă devine mai mică decât un pixel; `step` eșantionează un singur
  punct pe pixel, deci benzile care cad aproape de centrul pixelului apar mai late, iar cele de la
  margine mai înguste — este aliasing (moiré), nu o greșeală de formulă.
- **P4**: cu `+ uTime` în loc de `− uTime`, crestele undelor se apropie de centru (undele „vin” spre
  interior). Cu `abs(vUV.x - uCenter.x)` în locul distanței, inelele devin dungi verticale,
  simetrice față de verticală, fiindcă nu mai depind de y.
- **P5**: se schimbă vectorul `c` (frecvența): componenta canalului respectiv se dublează, deci
  canalul se repetă de două ori mai des decât celelalte. Benzile coboară pentru că, la culoare
  constantă, `v = (t − uTime · uSpeed) / uRepeat` scade când timpul crește.

## Predare

Branch-ul GitHub `tema07`, doar folderul `EgcLab07`, fără `bin/` și `obj/`. Prima linie din
`Program.cs` conține adresa de email pentru Classroom, iar prima linie din fișierul scenei conține
varianta aleasă.
