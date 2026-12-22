/**
 * Glorious Glacier Ride – interest form backend (Google Apps Script)
 *
 * What it does for every submission from gloriousglacier.eu/interest.html:
 *   1. Saves the answers as a new row in the "Interest 2027" tab of this Google Sheet
 *   2. Emails the details to NOTIFY_TO
 *   3. Sends the participant a short confirmation in the language of the website
 *
 * Setup: see apps-script/README.md
 */

var NOTIFY_TO = 'joost@cycling4climate.nl';
var SHEET_NAME = 'Interest 2027';
var SENDER_NAME = 'Glorious Glacier Ride';

// LaPosta newsletter. The API key is NOT in this code: add it under
// Project settings → Script properties as LAPOSTA_API_KEY.
var LAPOSTA_LIST_ID = 'w1s01gmbom';
var LAPOSTA_FIRSTNAME_FIELD = 'voornaam';   // check with checkLaposta()
var LAPOSTA_LASTNAME_FIELD = 'achternaam';  // leave '' if the list has no such field

var FIELDS = [
  ['timestamp', 'Timestamp'],
  ['language', 'Language'],
  ['firstName', 'First name'],
  ['lastName', 'Last name'],
  ['email', 'Email'],
  ['phone', 'Phone'],
  ['city', 'City'],
  ['country', 'Country'],
  ['birthYear', 'Year of birth'],
  ['participation', 'Participation'],
  ['motivation', 'Motivation'],
  ['source', 'How found'],
  ['teamCommitment', 'Team commitment (peloton)'],
  ['newsletter', 'Newsletter']
];

var CONFIRMATION = {
  nl: {
    subject: 'Bedankt voor je interesse in de Glorious Glacier Ride',
    body: 'Hoi {firstName},\n\nBedankt voor je interesse in de Glorious Glacier Ride 2027! We komen er binnenkort bij je op terug.\n\nSportieve groet,\nJoost Brinkman\nCycling 4 Climate\nhttps://gloriousglacier.eu'
  },
  en: {
    subject: 'Thank you for your interest in the Glorious Glacier Ride',
    body: 'Hi {firstName},\n\nThank you for your interest in the Glorious Glacier Ride 2027! We will get back to you soon.\n\nBest regards,\nJoost Brinkman\nCycling 4 Climate\nhttps://gloriousglacier.eu'
  },
  de: {
    subject: 'Danke für dein Interesse an der Glorious Glacier Ride',
    body: 'Hallo {firstName},\n\ndanke für dein Interesse an der Glorious Glacier Ride 2027! Wir melden uns bald bei dir.\n\nSportliche Grüße\nJoost Brinkman\nCycling 4 Climate\nhttps://gloriousglacier.eu'
  },
  fr: {
    subject: 'Merci pour votre intérêt pour la Glorious Glacier Ride',
    body: 'Bonjour {firstName},\n\nMerci pour votre intérêt pour la Glorious Glacier Ride 2027 ! Nous reviendrons vers vous très bientôt.\n\nSportivement,\nJoost Brinkman\nCycling 4 Climate\nhttps://gloriousglacier.eu'
  },
  it: {
    subject: 'Grazie per il tuo interesse per la Glorious Glacier Ride',
    body: 'Ciao {firstName},\n\ngrazie per il tuo interesse per la Glorious Glacier Ride 2027! Ti ricontatteremo presto.\n\nCordiali saluti,\nJoost Brinkman\nCycling 4 Climate\nhttps://gloriousglacier.eu'
  }
};

function doPost(e) {
  var p = (e && e.parameter) || {};

  // Honeypot: bots fill in the hidden "website" field. Pretend success, store nothing.
  if (p.website) return json_({ ok: true });

  var email = String(p.email || '').trim();
  if (!p.firstName || !p.lastName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json_({ ok: false, error: 'missing or invalid fields' });
  }

  var lang = CONFIRMATION[p.language] ? p.language : 'en';
  var record = {};
  FIELDS.forEach(function (f) { record[f[0]] = clean_(p[f[0]]); });
  record.timestamp = new Date();
  record.language = lang;
  record.email = email;
  record.participation = { peloton: 'Met het peloton', self: 'Zelf fietsen' }[record.participation] || record.participation;
  var wantsNews = record.newsletter === 'yes';
  record.newsletter = wantsNews ? 'Ja' : '';
  if (wantsNews) record.newsletter = subscribeLaposta_(email, record.firstName, record.lastName);
  record.teamCommitment = record.teamCommitment === 'yes' ? 'Ja: min. €1.000 inzamelen, helpen met koken en afwas' : '';

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheet = getSheet_();
    sheet.appendRow(FIELDS.map(function (f) { return sheetSafe_(record[f[0]]); }));
  } finally {
    lock.releaseLock();
  }

  // Notification to the organiser
  var lines = FIELDS.map(function (f) { return f[1] + ': ' + (record[f[0]] || '—'); });
  MailApp.sendEmail({
    to: NOTIFY_TO,
    replyTo: email,
    name: SENDER_NAME,
    subject: 'Nieuwe interesse GGR 2027: ' + record.firstName + ' ' + record.lastName,
    body: 'Nieuwe aanmelding via het interesseformulier op gloriousglacier.eu\n\n' + lines.join('\n') +
      '\n\nAlle aanmeldingen: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl()
  });

  // Confirmation to the participant, in the language of the website
  var c = CONFIRMATION[lang];
  MailApp.sendEmail({
    to: email,
    replyTo: NOTIFY_TO,
    name: SENDER_NAME,
    subject: c.subject,
    body: c.body.replace('{firstName}', record.firstName)
  });

  return json_({ ok: true });
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(FIELDS.map(function (f) { return f[1]; }));
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, FIELDS.length).setFontWeight('bold');
  } else if (sheet.getLastColumn() < FIELDS.length) {
    // A field was added later: write the missing column headers
    var start = sheet.getLastColumn() + 1;
    sheet.getRange(1, start, 1, FIELDS.length - start + 1)
      .setValues([FIELDS.slice(start - 1).map(function (f) { return f[1]; })])
      .setFontWeight('bold');
  }
  return sheet;
}

// Keep values short
function clean_(v) {
  return String(v == null ? '' : v).trim().slice(0, 2000);
}

// Stop spreadsheet formula injection (=, +, -, @ at the start); keeps "+31 6..." readable
function sheetSafe_(v) {
  return (typeof v === 'string' && /^[=+\-@]/.test(v)) ? "'" + v : v;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Run this once from the editor to grant permissions and send yourself a test.
function testSubmission() {
  doPost({ parameter: {
    firstName: 'Test', lastName: 'Rider', email: NOTIFY_TO, phone: '', city: 'Utrecht', country: 'Nederland',
    birthYear: '1980', participation: 'peloton', motivation: 'Test', source: 'other (Anders)', teamCommitment: 'yes', language: 'nl'
  } });
}

// Adds the participant to the LaPosta list. Never blocks the registration:
// returns a short status for the sheet and the notification email.
function subscribeLaposta_(email, firstName, lastName) {
  var key = PropertiesService.getScriptProperties().getProperty('LAPOSTA_API_KEY');
  if (!key) return 'Ja (niet doorgestuurd: geen LAPOSTA_API_KEY)';
  var payload = {
    list_id: LAPOSTA_LIST_ID,
    ip: '127.0.0.1',
    email: email,
    source_url: 'https://gloriousglacier.eu/interest.html',
    'options[upsert]': 'true'
  };
  if (LAPOSTA_FIRSTNAME_FIELD) payload['custom_fields[' + LAPOSTA_FIRSTNAME_FIELD + ']'] = firstName;
  if (LAPOSTA_LASTNAME_FIELD) payload['custom_fields[' + LAPOSTA_LASTNAME_FIELD + ']'] = lastName;
  try {
    var res = UrlFetchApp.fetch('https://api.laposta.org/v2/member', {
      method: 'post',
      payload: payload,
      headers: { Authorization: 'Basic ' + Utilities.base64Encode(key + ':') },
      muteHttpExceptions: true
    });
    var code = res.getResponseCode();
    if (code === 200 || code === 201) return 'Ja (aangemeld bij LaPosta)';
    var err = {};
    try { err = JSON.parse(res.getContentText()).error || {}; } catch (_) { }
    return 'Ja (LaPosta-fout ' + code + ': ' + (err.message || '') + ')';
  } catch (e) {
    return 'Ja (LaPosta niet bereikbaar)';
  }
}

// Run once from the editor: logs the list name and its field names,
// so you can check LAPOSTA_LIST_ID and the two field constants above.
function checkLaposta() {
  var key = PropertiesService.getScriptProperties().getProperty('LAPOSTA_API_KEY');
  if (!key) throw new Error('Add LAPOSTA_API_KEY under Project settings → Script properties first.');
  var opts = { headers: { Authorization: 'Basic ' + Utilities.base64Encode(key + ':') }, muteHttpExceptions: true };
  var list = UrlFetchApp.fetch('https://api.laposta.org/v2/list/' + LAPOSTA_LIST_ID, opts);
  Logger.log('List: ' + list.getContentText());
  var fields = UrlFetchApp.fetch('https://api.laposta.org/v2/field?list_id=' + LAPOSTA_LIST_ID, opts);
  try {
    JSON.parse(fields.getContentText()).data.forEach(function (f) {
      var x = f.field;
      Logger.log(x.name + ' → custom_fields[' + x.custom_name + ']' + (x.required ? ' (required)' : ''));
    });
  } catch (_) { Logger.log(fields.getContentText()); }
}
