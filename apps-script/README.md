# Interesseformulier GGR 2027 – koppelen aan Google Sheet

Het formulier op `interest.html` stuurt elke inschrijving naar een Google Apps Script.
Dat script slaat de inschrijving op in een Google Sheet, mailt de gegevens naar
joost@cycling4climate.nl en stuurt de deelnemer een bevestiging in de taal van de website.

## Eenmalig instellen (± 10 minuten)

1. Maak in Google Drive een nieuwe Google Sheet, bijvoorbeeld "GGR 2027 – Interesse".
2. Kies in de Sheet **Extensies → Apps Script**.
3. Verwijder de voorbeeldcode en plak de volledige inhoud van `interest-form.gs`. Sla op.
4. Kies bovenin de functie **testSubmission** en klik op **Uitvoeren**. Geef toestemming
   (Google vraagt om toegang tot de Sheet en om mail te versturen). Je krijgt nu twee testmails,
   en in de Sheet verschijnt het tabblad "Interest 2027" met een testregel (die mag je weggooien).
5. Klik op **Implementeren → Nieuwe implementatie** → type **Web-app**:
   - Uitvoeren als: **Ik**
   - Wie heeft toegang: **Iedereen**
   Klik op Implementeren en kopieer de **web-app-URL** (eindigt op `/exec`).
6. Open `interest.html` en vervang `PASTE_APPS_SCRIPT_WEB_APP_URL_HERE` door die URL.

## Goed om te weten

- De mails worden verstuurd vanaf het Google-account waarmee je het script implementeert.
  Antwoorden van deelnemers gaan naar joost@cycling4climate.nl.
- Een gratis Google-account kan ±100 mails per dag versturen via Apps Script (elke inschrijving = 2 mails).
- Pas je later de code aan, kies dan **Implementeren → Implementaties beheren → Bewerken → Nieuwe versie**,
  zodat de URL hetzelfde blijft.
