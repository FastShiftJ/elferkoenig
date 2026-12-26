# Elferkönig

3D-Elfmeterschießen im Browser von Fast-Shift_J Studios. Flutlicht, Fans, ein Netz, das sich bewegt, und ein Torwart, der sich deine Lieblingsecke merkt. Alle Teams sind erfunden.

## Starten

`index.html` im Browser öffnen. Es gibt keinen Build-Schritt und keine Installation.

## Spielen

- **Schießen:** Vom Ball ins Tor wischen oder ziehen. Schnell gibt Kraft, ein Bogen gibt Effet.
- **Halten:** Blick und Hüfte des Schützen lesen und kurz vor dem Schuss auf eine Ecke tippen. Tastatur: Q E oben, A D unten, S Mitte.
- **Turnier:** 8 Teams, 3 Runden, Stufen Leicht, Normal und Schwer. Fünf Schüsse pro Seite, danach einzeln weiter.
- **Zwei Spieler:** Gleichzeitig an einem Gerät. Einer wischt, der andere wählt die Ecke.
- **Pause:** Esc oder P. Der Spielstand wird im Browser gespeichert.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `js/logic.js` | Regeln, Turnier, Flugbahn, Torwart-Gedächtnis (ohne Grafik) |
| `js/scene.js` | Stadion, Fans, Netz, Figuren, Kamera |
| `js/game.js` | Ablauf, Eingabe, Menüs, Speichern |
| `js/audio.js` | Klang, im Browser erzeugt |
| `js/three.min.js` | three.js 0.160.1 (MIT, siehe `js/three.LICENSE.txt`) |

## Tests

```sh
node tests/logic.test.js                    # Regeln und Balance
node tests/turnier.test.js hoch normal 1    # ganzes Turnier über die Oberfläche
node tests/turnier.test.js duo normal 1     # Duell
node tests/konto.test.js                    # Sicherung im Konto (nachgebaut)
```

Alle außer dem ersten brauchen [Playwright](https://playwright.dev) mit Chromium. Formate für den Turniertest: `hoch`, `quer`, `handyquer`, `duo`.
