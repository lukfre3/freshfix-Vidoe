# freshfix-Vidoe

## Beställningar

Kassan i `one.com/index.html` skickar beställningen till `one.com/api/bestall.php`, som sparar den på webbhotellet och mejlar både FreshFix och kunden. Kunden behöver inte mejla något själv. Om något går fel visas det gamla sättet, där kunden mejlar beställningen.

Koppla in:

1. Kontrollera i one.com att webbhotellet kör PHP 8.0 eller senare.
2. Skapa mejladressen `order@freshfix.se` hos one.com. Får den ett annat namn, ändra `avsandare` i `one.com/api/installningar.php`.
3. Ladda upp `index.html` och hela mappen `api` till samma plats som dagens sida.
4. Öppna `https://freshfix.se/api/bestall.php`. Där ska det stå att mottagaren är igång.
5. Gör en provbeställning och kontrollera att mejlen kommer fram, även i skräpposten.

Bra att veta:

- Beställningarna sparas i `api/data` på webbhotellet. Radera inte den mappen när ni laddar upp en ny version.
- Priser och frakt finns både i `index.html` och i `api/installningar.php`. Ändra på båda ställena, annars avvisas beställningen och kunden får mejla den själv.
- Servern kan inte se om en Swish-betalning har kommit in. Kontrollera det i Swish innan ni skickar.
- Texten i `one.com/villkor.txt` läggs sist i kundens bekräftelse, om filen finns.

## Köpvillkor och ångerfunktion

- `one.com/kopvillkor.html` är köpvillkoren och ångerblanketten. Samma text finns i `one.com/villkor.txt`, som skickas med i kundens bekräftelse. Ändra alltid på båda ställena.
- Texten är ett första utkast och inte juridisk rådgivning. Fyll i allt som är gult på sidan och står inom `[ ]` i textfilen innan ni laddar upp.
- `one.com/angra.html` är ångerfunktionen. Den skickar till `one.com/api/anger.php`, som sparar meddelandet i `api/data` och mejlar ett mottagningsbevis till kunden och en kopia till FreshFix. Den använder samma mejlinställningar som beställningarna.
- Ladda upp `kopvillkor.html`, `angra.html`, `villkor.txt`, `sidor.css`, `index.html` och mappen `api` samtidigt. Testa sedan att ångra ett påhittat köp och se att båda mejlen kommer fram.
- Ångerfunktionen måste gå att nå hela tiden. Ta inte bort knappen "Ångra avtalet här" från sidfoten.
