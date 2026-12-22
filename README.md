# PawLight 2.2

[Otevřít dílnu](https://pawlight.poisedlyre18.chatgpt.site)

Česká aplikace pro plánování domácích svíček. Funguje jako statický web bez účtu a bez serverové databáze.

## Jak začít

1. Na iPhonu otevři odkaz v Safari, vyber **Sdílet → Přidat na plochu** a poprvé spusť aplikaci online. Offline režim zkontroluj v nastavení. Pro načtení aktualizace zavři všechny otevřené instance a otevři aplikaci znovu.
2. V **Skladu** přidej vlastní materiály s přesným názvem, dokumentací a cenami. Sypké a tekuté materiály se evidují v g s cenou v Kč/kg. Kusové položky mají cenu v Kč/ks. Formy se nespotřebovávají.
3. V **Receptech** otevři předlohu, zvol **Vytvořit vlastní** a zkontroluj složení, rozměry, dobu zrání a postup. Nový recept lze vytvořit i přes **Vytvořit**.
4. Výroba ukládá kopii receptu. Před potvrzením spotřeby uprav skutečné navážky. V **Dílně** najdeš časovače, záznamy, cykly hoření a kalendář.
5. Přes **Nastavení → Data a zálohování** pravidelně exportuj celou dílnu do Souborů. Obnova celé dílny nahrazuje místní data. Import sdíleného receptu nebo staré zálohy recepty přidá. U shodných názvů materiálů zkontroluj místní parametry. Importuj pouze důvěryhodné soubory.

## Data

Recepty, fotky a deník jsou v IndexedDB v konkrétním prohlížeči a na konkrétní doméně. Při prvním spuštění se načtou dřívější místní recepty ze záznamu svit. Safari a ikona na ploše mohou mít oddělené úložiště. Smazáním dat, odinstalací nebo uvolněním úložiště lze přijít o nezálohované záznamy. Neupravuj data ve více kartách současně.

## Výpočty a omezení

Každá část má hotovou hmotnost na jeden kus. Po odečtení přísad se základ vypočítá vydělením zbytku hodnotou 1 + podíl vůně / 100. Rezerva se týká jen směsi. Připravené kusové ozdoby přidej zvlášť, pokud již nejsou započtené ve vrstvách. Výpočty se zaokrouhlují pro zobrazení.

Kapacita vosku se zadává vůči hmotnosti báze. IFRA 12 a limit výrobce vůně se zadávají vůči hotové směsi. Kontroly hodnotí jednotlivé části a nenahrazují vyhodnocení celého výrobku a součtu omezených látek. Ověř kompatibilitu i limity směsí samostatně. Aplikace necertifikuje bezpečnost. Všechny předlohy jsou neotestované náměty, ilustrační fotografie vznikly pomocí AI. Dekorativní předlohy nejsou určeny k zapálení. Etikety jsou pro domácí použití. Při práci i hoření zajisti nepřetržitý dohled. Časovače nejsou spolehlivým alarmem na pozadí.

## Podklady

- [CandleScience – Golden Brands 464](https://www.candlescience.com/wax/golden-brands-464-soy-wax/)
- [Penreco – Versagel C](https://penreco.com/wp-content/uploads/2020/04/versagel_c.pdf)
- [IFRA](https://ifrafragrance.org/safe-use/standards-documentation)
- [Knoty](https://www.candlescience.com/learning/wick-guide/) a [test hoření](https://www.candlescience.com/learning/how-to-conduct-a-burn-test/)
- [National Candle Association – rizikové dekorace](https://candles.org/ncas-report-on-botanical-candles/)

## Vývoj

Spusť `python3 -m http.server 8080` v kořeni projektu a otevři http://localhost:8080. Produkční nasazení vyžaduje HTTPS. Výpočty otestuješ pomocí `node tests/calc.cjs`. Při změnách statických souborů zvyš verzi cache v sw.js. Nasazení Sites probíhá odděleně od GitHubu.

V záhlaví je [rukopisná varianta A](brand/pawlight.svg). Ikona používá samostatný [symbol A2](brand/logo.svg). [Světlá varianta](brand/light.svg) je určená pro zelený panel.

## Svíčkařský rádce

Kniha v záhlaví otevře Rádce nad aktuální stránkou. Prohledej návody i své poznámky bez diakritiky, zvol téma, vosk nebo obtížnost. Z detailu dávky otevři **Něco se nepovedlo?** pro diagnostiku s údaji z deníku. Odpovědi vycházejí z pozorování uživatelky. Samy nemohou potvrdit bezpečnost výrobku.

V aplikaci je 75 návodů, 26 diagnostických karet, česko-anglický slovníček a praktické pomůcky. Po úplném načtení a aktivaci offline režimu fungují i bez připojení. Odkazy na externí podklady vyžadují internet. Oblíbené články, historie, stav přečtení a poznámky jsou součástí úplné místní zálohy dílny.

Texty v handbook.js shrnují veřejné podklady uvedené u jednotlivých článků. U doporučení vždy zkontroluj aktuální technické a bezpečnostní listy pro konkrétní produkty. Každou kombinaci otestuj samostatně.

Spusť `node tests/guide.cjs` pro kontrolu struktury, zdrojů a návazností v Rádci a `node tests/calc.cjs` pro kontrolu výpočtů.

## Aktualizace

PawLight hledá novou verzi při spuštění, po návratu připojení a při návratu do aplikace po delší pauze. Ruční kontrola je v **Nastavení → Vyhledat aktualizace**. Pokud máš rozepsaný recept, nejprve ho ulož. Volba **Později** odloží nabídku v otevřeném okně. Po zavření všech oken může prohlížeč připravenou verzi sám aktivovat.

Pro přechod ze starší instalace zavři aplikaci a otevři [aktualizační stránku](https://pawlight.poisedlyre18.chatgpt.site/aktualizace.html) ve stejném prohlížeči a profilu. Nemaž data webu.

Při vydání zvyš číslo mezipaměti v sw.js a verzi v Nastavení. Do seznamu files zahrň všechny nové soubory potřebné offline. Aktualizační stránku ponech mimo mezipaměť. Test `python tests/updates.py` vyžaduje Chromium, Python s Playwright a historii obsahující verzi 2.0.
