# FejVesztve

A FejVesztve egy böngészős autóverseny egy 4,2 km-es éjszakai pályán.

## Játék indítása

1. Nyisd meg a [játékot](https://drrakoss.github.io/FejVesztve/) a böngésződben.
2. Hagyd kiválasztva a **Billentyűzet** módot, és kattints a **Rajt** gombra.

| Billentyű | Funkció |
| --- | --- |
| WASD vagy nyilak | Gáz, fék (megállás után hátramenet) és kormányzás |
| Shift | Nitró |
| Szóköz | Kézifék – ezzel indíthatsz driftet |
| P | Szünet; innen nyitható meg a fotómód |
| R | Új verseny |

A **Kamera** módhoz engedélyezd a kamera használatát a böngészőben, majd nézz egyenesen előre, és kattints a **Középállás** gombra. A fejmozgással kormányzol, a szád kinyitásával pedig bekapcsolod a nitrót. A kamera HTTPS-en vagy `localhost` címen használható.

Baráti versenyben és közös városban a **Kamera be** gombbal megoszthatod a webkamerád képét: az autód motorháztetőjén és hátsó szárnyán lévő tévén a többiek látják az arcodat. Alapból ki van kapcsolva, és leáll, ha elhagyod a lapot. A közös városban a tévéd csak annak közvetít, aki előtt ott vagy, és nem takar el egy ház; mindenki legfeljebb a hat legközelebbi tévét látja élőben.

A közös városban legfeljebb 15-en autózhattok együtt. A házigazda a **Parti kör** gombbal 90 másodperces kört indít: mindenki egy véletlenszerű park arénájába kerül, amelyet fal vesz körül. Utána a fal eltűnik, és mindenki onnan autózik tovább. A kör előtt kiválaszthatja a játékot:

- **Forró krumpli**: néhány autón bomba ketyeg; ütközz neki valakinek, hogy továbbadd. Az nyer, aki a legkevesebbszer robbant fel.
- **Szumó**: lökd ki a többieket a piros-fehér körből. Kieséskor −1 pontot kapsz, az pedig +1-et, aki utoljára hozzád ért. Utána a kör közepén éledsz újra, és két másodpercig átmennek rajtad.
- **Véletlen**: a játék is, a káosz is sorsolás.

A **Káosz** gombbal egy extra szabályt is választhat: **Jég** (minden csúszik), **Lökhárító** (minden ütközés repít), **Végtelen nitró** vagy **Óriáslabda** az aréna közepén. A kör végén a legjobb három 3, 2 és 1 partipontot kap. Ha a győztes bekapcsolta a kameráját, a képe mindenkinél nagyban jelenik meg a dobogón.

## Helyi futtatás

Python 3 szükséges. A projekt mappájában futtasd:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Nyisd meg a [http://localhost:8000](http://localhost:8000) címet.
