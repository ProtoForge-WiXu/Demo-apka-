// ╔══════════════════════════════════════════════════════════════════╗
// ║  Twoja Firma Sp. z o.o. · Google Apps Script v8                              ║
// ║  Nowość: obsługa zgłoszeń awarii od klientów                    ║
// ╚══════════════════════════════════════════════════════════════════╝

const NAZWA_PLIKU = "Twoja Firma Sp. z o.o. Protokoly";
// true = każdy z linkiem może WYŚWIETLAĆ arkusz (jak dotąd). false = arkusz prywatny: blokada aplikacji obejmuje też sam arkusz,
// ale otworzą go tylko konta Google, którym go udostępnisz (przycisk „Excel” w aplikacji też).
const ARKUSZ_PUBLICZNY_LINKIEM = true;

const TYP_MAP = {
  "🔴 SSP":"SSP", "🔊 DSO":"DSO", "📡 PSP":"PSP",
  "🌡️ DSP":"DSP", "🧯 SUG":"SUG",
  "⚡ SO Elektryczne":"SO_EL", "💨 SO Pneumatyczne":"SO_PN",
  "⚡ Oddymianie elektryczne":"ODD_EL", "💨 Oddymianie pneumatyczne":"ODD_PN",
  "🌬️ Oddymianie grawitacyjne":"ODD_GR", "⚙️ Oddymianie mechaniczne":"ODD_ME",
  "📋 Inne":"Inne",
  "⚡ Awaryjne":"awaryjny",
};

function makeProtoId(row, sheetName) {
  var data   = row[0] ? String(row[0]).replace(/[^0-9\-]/g,'').substring(0,10) : '';
  var raw    = String(row[2] || '').trim();
  var obiekt = raw.replace(/[^a-zA-Z0-9ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g,'');
  // Bierz ostatnie 8 znaków (żeby złapać numery np. Oddym1, Oddym3) + pierwsze 8
  var obiektId = (obiekt.substring(0,8) + obiekt.slice(-8)).substring(0,16);
  var typ    = (TYP_MAP[sheetName] || sheetName).replace(/[^a-zA-Z]/g,'').substring(0,4);
  return (data + '_' + typ + '_' + obiektId).toLowerCase() || String(Date.now());
}

const TAB_COLORS = {
  SSP:"#e53935", DSO:"#f57c00", PSP:"#f9a825", DSP:"#388e3c",
  SUG:"#1565c0", SO_EL:"#6a1b9a", SO_PN:"#880e4f",
  ODD_EL:"#6a1b9a", ODD_PN:"#880e4f", ODD_GR:"#00695c",
  ODD_ME:"#004d40", DSG:"#00838f", Inne:"#546e7a",
};

const CHECKLISTS = {
  SSP: [
    {id:'ssp_steruje',   l:'Steruje urządzeniami'},
    {id:'ssp_nadzoruje', l:'Nadzoruje urządzenia'},
    {id:'ssp_uta',       l:'Czy jest UTA'},
    {id:'ssp_ksiazka',   l:'Czy jest książka eksploatacji'},
    {id:'ssp_k1',        l:'Zapisy w książce eksploatacji / dzienniku pracy'},
    {id:'ssp_k2',        l:'Zadziałanie ≥1 czujki i ROP w każdej strefie'},
    {id:'ssp_k3',        l:'Poprawność zadziałania scenariusza pożarowego'},
    {id:'ssp_k4',        l:'Sygnalizowanie uszkodzeń centrali'},
    {id:'ssp_k5',        l:'Uaktywnianie wszystkich funkcji wykonawczych'},
    {id:'ssp_k6',        l:'Powiadamianie PSP / centrum powiadamiania'},
    {id:'ssp_k7',        l:'Test automatyczny / załączenie ręczne urządzenia'},
    {id:'ssp_k8',        l:'Kontrola ROP – wyzwolenie ręczne'},
    {id:'ssp_k9',        l:'Kontrola czujek dymu – gaz testowy'},
    {id:'ssp_k10',       l:'Test wszystkich pętli funkcją testowania w centrali'},
    {id:'ssp_k11',       l:'Inne kontrole zlecone przez wykonawcę / producenta'},
    {id:'ssp_k12',       l:'Zapis w książce eksploatacji'},
    {id:'ssp_p1',        l:'Test wskaźników optycznych i akustycznych centrali'},
    {id:'ssp_p2',        l:'Nadzorowanie uszkodzeń linii dozorowych i zasilania'},
    {id:'ssp_p3',        l:'Rozpoznanie zmian budowlanych wpływających na rozmieszczenie czujek'},
    {id:'ssp_r1',        l:'Połączenia kablowe i stan mechaniczny urządzeń centrali'},
    {id:'ssp_r2',        l:'Badanie wszystkich baterii i akumulatorów'},
    {id:'ssp_r3',        l:'Próby sprawności systemu na zasilaniu awaryjnym'},
  ],
  DSO: [
    {id:'dso_steruje',   l:'Steruje urządzeniami'},
    {id:'dso_nadzoruje', l:'Nadzoruje urządzenia'},
    {id:'dso_uta',       l:'Czy jest UTA'},
    {id:'dso_ksiazka',   l:'Czy jest książka eksploatacji'},
    {id:'dso_k1',        l:'Zapisy w książce eksploatacji / dzienniku pracy'},
    {id:'dso_k2',        l:'Wywiad z obsługą – uwagi co do pracy systemu'},
    {id:'dso_k3',        l:'Stan elementów szafy sterującej'},
    {id:'dso_k4',        l:'Sygnalizowanie stanu pracy na urządzeniach w szafie rack'},
    {id:'dso_k5',        l:'Poprawność połączeń DSO z SSP'},
    {id:'dso_k6',        l:'Komunikat słowny słyszalny w deklarowanej strefie'},
    {id:'dso_k7',        l:'Zdolność systemu do włączania elementów obocznych'},
    {id:'dso_k8',        l:'Wzmacniacz rezerwowy przy wyłączeniu podstawowego'},
    {id:'dso_k9',        l:'Sygnalizowanie uszkodzeń na liniach głośnikowych'},
    {id:'dso_k10',       l:'Poprawność działania 25% głośników w obiekcie'},
    {id:'dso_k11',       l:'Inne kontrole zlecone przez wykonawcę / producenta'},
    {id:'dso_p1',        l:'Stan złączy, zamocowań i połączeń kablowych'},
    {id:'dso_p2',        l:'Działanie wszystkich lampek i wyświetlaczy w szafie RACK'},
    {id:'dso_p3',        l:'Test akumulatorów'},
    {id:'dso_p4',        l:'Stan połączeń układu zasilającego i ochronnego'},
    {id:'dso_p5',        l:'Komunikaty alarmowe w czasie < 30s od zaniku napięcia'},
    {id:'dso_p6',        l:'Praca na zasilaniu awaryjnym – pełny zakres funkcji'},
    {id:'dso_p7',        l:'Poprawność komunikatów alarmowych'},
    {id:'dso_p8',        l:'Sygnalizowanie uszkodzeń w czasie < 100s'},
    {id:'dso_p9',        l:'Poprawność działania 50% głośników w obiekcie'},
    {id:'dso_r1',        l:'Czyszczenie i odkurzenie szafy RACK oraz mikrofonu'},
    {id:'dso_r2',        l:'Pomiar pojemności akumulatorów'},
    {id:'dso_r3',        l:'Stan połączeń układu zasilającego i ochronnego'},
    {id:'dso_r4',        l:'Wzmacniacz rezerwowy przy wyłączeniu podstawowego'},
    {id:'dso_r5',        l:'Zgodność impedancji linii głośnikowych z dokumentacją'},
    {id:'dso_r6',        l:'Poprawność działania 100% głośników w obiekcie'},
    {id:'dso_r7',        l:'Zmiany aranżacji mogące wpłynąć na działanie systemu'},
    {id:'dso_r8',        l:'Pomiary zrozumiałości mowy i ciśnienia akustycznego'},
  ],
  SO_EL: [
    {id:'so_ksiazka',    l:'Czy posiada książkę serwisową'},
    {id:'so_e1',         l:'Zapisy w książce eksploatacji / dzienniku pracy systemu'},
    {id:'so_e2',         l:'Wywiad z obsługą – uwagi do pracy systemu'},
    {id:'so_e3',         l:'Optyczna kontrola uszkodzeń mechanicznych'},
    {id:'so_e4',         l:'Optyczna kontrola połączeń kablowych'},
    {id:'so_e5',         l:'Optyczna kontrola miejsca montażu klap'},
    {id:'so_e6',         l:'Otwarcie i zamknięcie klap z przycisku wentylacyjnego'},
    {id:'so_e7',         l:'Alarmowe otwarcie klap z czujek dymu'},
    {id:'so_e8',         l:'Alarmowe otwarcie klap z RPO'},
    {id:'so_e9',         l:'Alarmowe uruchomienie klap oddymiających z centrali SSP'},
    {id:'so_e10',        l:'Zdolność do zadziałania po zaniku zasilania podstawowego'},
    {id:'so_e11',        l:'Stan uszczelek, siłowników oraz uchwytów'},
    {id:'so_e12',        l:'Stan oraz przesmarowanie okuć'},
    {id:'so_e13',        l:'Reakcja systemu na pojawiające się uszkodzenia'},
    {id:'so_e14',        l:'Stan akumulatorów zasilania rezerwowego'},
    {id:'so_e15',        l:'Wpis w książce eksploatacji systemu'},
    {id:'so_e16',        l:'Inne kontrole zlecone przez wykonawcę / dostawcę / producenta'},
  ],
  SO_PN: [
    {id:'so_ksiazka',    l:'Czy posiada książkę serwisową'},
    {id:'so_p1',         l:'Zapisy w książce eksploatacji / dzienniku pracy systemu'},
    {id:'so_p2',         l:'Wywiad z obsługą – uwagi do pracy systemu'},
    {id:'so_p3',         l:'Optyczna kontrola uszkodzeń mechanicznych'},
    {id:'so_p4',         l:'Optyczna kontrola miejsca montażu klap'},
    {id:'so_p5',         l:'Stan sekcyjnych urządzeń wyzwalających'},
    {id:'so_p6',         l:'Uruchomienie klap oddymiających z central sekcyjnych'},
    {id:'so_p7',         l:'Stan uszczelek, siłowników oraz uchwytów'},
    {id:'so_p8',         l:'Stan oraz przesmarowanie okuć'},
    {id:'so_p9',         l:'Uruchomienie termobezpiecznika miejscowo w klapie'},
    {id:'so_p10',        l:'Stan miejscowych urządzeń wyzwalających'},
    {id:'so_p11',        l:'Ważenie naboi CO₂'},
    {id:'so_p12',        l:'Ręczne / automatyczne zamknięcie klap oddymiających'},
    {id:'so_p13',        l:'Stan rezerwy naboi CO₂'},
    {id:'so_p14',        l:'Próba szczelności układu pneumatycznego'},
    {id:'so_p15',        l:'Przywrócenie systemu do stanu dozorowania'},
    {id:'so_p16',        l:'Wpis w książce eksploatacji systemu'},
    {id:'so_p17',        l:'Inne kontrole zlecone przez wykonawcę / dostawcę / producenta'},
  ],
  PSP: [
    {id:'psp_transm',    l:'Stan urządzenia transmisji alarmu'},
    {id:'psp_linia',     l:'Linia telefoniczna / GSM'},
    {id:'psp_test',      l:'Test alarmu – wysłanie i potwierdzenie'},
    {id:'psp_zasil',     l:'Zasilanie i akumulator'},
    {id:'psp_integr',    l:'Integracja z SSP'},
    {id:'psp_centrum',   l:'Gotowość centrum monitoringu / odbiorczego'},
  ],
  DSP: [
    {id:'dsp_panel',     l:'Stan panelu sterującego'},
    {id:'dsp_czujniki',  l:'Czujniki detekcji'},
    {id:'dsp_alarmy',    l:'Alarmy i sygnalizacja'},
    {id:'dsp_logi',      l:'Zapis zdarzeń – weryfikacja logów'},
    {id:'dsp_zasil',     l:'Zasilanie i akumulatory awaryjne'},
  ],
  SUG: [
    {id:'sug_zbiorn',    l:'Zbiornik / butle gazu'},
    {id:'sug_zawory',    l:'Zawory i dysze'},
    {id:'sug_sterow',    l:'Układ sterowania'},
    {id:'sug_test',      l:'Test wyzwalania'},
    {id:'sug_szczeln',   l:'Szczelność strefy'},
    {id:'sug_serwis',    l:'Historia serwisu'},
  ],
  ODD_EL: [
    {id:'odd_central',   l:'Centrala oddymiania'},
    {id:'odd_czujniki',  l:'Czujniki dymu / ciepła wyzwalające'},
    {id:'odd_napedy',    l:'Napędy elektryczne klap'},
    {id:'odd_klapy',     l:'Klapy oddymiające'},
    {id:'odd_test',      l:'Test otwarcia klap'},
    {id:'odd_rop',       l:'Przyciski oddymiania (ROP)'},
    {id:'odd_nawiew',    l:'Klapy / otwory nawiewne'},
    {id:'odd_zasil',     l:'Zasilanie i akumulatory'},
    {id:'odd_reset',     l:'Funkcja resetu centrali po alarmie'},
    {id:'odd_docs',      l:'Dokumentacja techniczna'},
  ],
  ODD_PN: [
    {id:'oddpn_zbiornik', l:'Zbiornik spr. powietrza / CO₂'},
    {id:'oddpn_zawory',   l:'Zawory pneumatyczne'},
    {id:'oddpn_silowniki',l:'Siłowniki pneumatyczne klap'},
    {id:'oddpn_klapy',    l:'Klapy oddymiające'},
    {id:'oddpn_test',     l:'Test otwarcia klap'},
    {id:'oddpn_rop',      l:'Przyciski wyzwalające'},
    {id:'oddpn_nawiew',   l:'Klapy / otwory nawiewne'},
    {id:'oddpn_przewody', l:'Przewody i instalacja pneumatyczna'},
    {id:'oddpn_zasil',    l:'Zasilanie układu sterowania'},
    {id:'oddpn_docs',     l:'Dokumentacja techniczna'},
  ],
  ODD_GR: [
    {id:'oddgr_klapy',   l:'Klapy oddymiające grawitacyjne'},
    {id:'oddgr_napedy',  l:'Napędy klap'},
    {id:'oddgr_test',    l:'Test otwarcia klap'},
    {id:'oddgr_przeplyw',l:'Swobodny przepływ powietrza'},
    {id:'oddgr_nawiew',  l:'Otwory / klapy nawiewne'},
    {id:'oddgr_rop',     l:'Przyciski oddymiania'},
    {id:'oddgr_wyzwal',  l:'Układ wyzwalania'},
    {id:'oddgr_zasil',   l:'Zasilanie układu sterowania'},
    {id:'oddgr_docs',    l:'Dokumentacja techniczna'},
  ],
  ODD_ME: [
    {id:'oddme_went',    l:'Wentylator wyciągowy'},
    {id:'oddme_klapy',   l:'Klapy odcinające'},
    {id:'oddme_nawiew',  l:'Klapy / otwory nawiewne'},
    {id:'oddme_kanal',   l:'Kanały wentylacyjne'},
    {id:'oddme_test',    l:'Test pracy wentylatora'},
    {id:'oddme_rop',     l:'Przyciski oddymiania'},
    {id:'oddme_ssp',     l:'Integracja z SSP'},
    {id:'oddme_zasil',   l:'Zasilanie i zabezpieczenia'},
    {id:'oddme_reset',   l:'Reset i powrót do stanu czuwania'},
    {id:'oddme_docs',    l:'Dokumentacja techniczna'},
  ],
  Inne: [
    {id:'inne_wizual',   l:'Kontrola wizualna'},
    {id:'inne_test',     l:'Test działania'},
    {id:'inne_zasil',    l:'Zasilanie i zabezpieczenia'},
    {id:'inne_docs',     l:'Dokumentacja'},
    {id:'inne_ocena',    l:'Ocena ogólna stanu technicznego'},
  ],
};

const BASE_COLS = [
  "Data przeglądu","Rodzaj przeglądu","Obiekt / Lokalizacja","Serwisant","Uprawnienia",
  "Wynik przeglądu","Następny przegląd","Model centrali","Ilość central","Lokalizacja centrali",
  "Przedstawiciel obiektu","Firma obiektu","Uprawnienia przedstawiciela","Usterki / Uwagi",
  "Zalecenia","Nieprawidłowości","Zalecenie do nieprawidłowości","Info kolejny serwis",
  "Adnotacje biuro","Uwagi dla inwestora",
  "Serwis – liczba osób","Serwis – czas pracy (h)","Serwis – czas dojazdu","Wysłano",
];
// Stare rekordy nie miały 3 kolumn serwisowych — checklist zaczynał się od kolumny 20
const BASE_COLS_OLD_LEN = 20; // bez: Serwis-osoby, Serwis-czas, Serwis-dojazd

// Wykryj ile kolumn base ma dany wiersz:
// - stare (przed serwis): 20 col
// - po dodaniu serwis (bez uwagiInwest): 23 col  
// - nowe (z uwagiInwest): 24 col
function getBaseLen(row, chkItems) {
  // Sprawdź kolumny 19, 20, 23 — szukamy gdzie zaczyna się checklist (OK/BŁĄD/N/D)
  const CHKVALS = ["OK","BŁĄD","BLAD","N/D"];
  function isChk(v) { return CHKVALS.includes(String(v||"").trim()); }
  // Jeśli col19 lub col20 wygląda jak checklist → stare rekordy (20 col base)
  if (isChk(row[19]) || isChk(row[20])) return 20;
  // Jeśli col23 wygląda jak checklist → rekordy z serwis ale bez uwagiInwest (23 col base)
  if (isChk(row[23])) return 23;
  // Nowe rekordy (24 col base)
  return BASE_COLS.length;
}

// ════════════════════════════════════════════════════
// HARMONOGRAM — stałe kolumn
// ════════════════════════════════════════════════════
const HARM_SHEET = "📅 Harmonogram";
const COL_KAT = 2;
const COL_MON = 3;
const COL_FRI = 7;
const COL_H   = 8;
const COL_I   = 9;

// ════════════════════════════════════════════════════
// SPREADSHEET helper — ZAWSZE przez DriveApp
// ════════════════════════════════════════════════════
function getSS() {
  const files = DriveApp.getFilesByName(NAZWA_PLIKU);
  if (files.hasNext()) {
    const ss = SpreadsheetApp.open(files.next());
    try {
      if (ARKUSZ_PUBLICZNY_LINKIEM) {
        DriveApp.getFileById(ss.getId()).setSharing(
          DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } else {
        // arkusz tylko dla kont Google, którym go udostępniono (link nie wystarcza)
        DriveApp.getFileById(ss.getId()).setSharing(
          DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
      }
    } catch(e) {}
    return ss;
  }
  const ss = SpreadsheetApp.create(NAZWA_PLIKU);
  ss.getSheets()[0].setName("_tmp");
  return ss;
}

// Alias dla kompatybilności
function getOrCreateSpreadsheet() { return getSS(); }

// ════════════════════════════════════════════════════
// KONFIGURACJA
// ════════════════════════════════════════════════════
function getOrCreateKonfSheet(ss) {
  let sh = ss.getSheetByName("_KONFIGURACJA");
  if (!sh) {
    sh = ss.insertSheet("_KONFIGURACJA");
    sh.getRange(1,1,1,2).setValues([["KLUCZ","WARTOSC"]])
      .setBackground("#37474f").setFontColor("#ffffff").setFontWeight("bold");
    sh.setFrozenRows(1);
    sh.setColumnWidth(1,200); sh.setColumnWidth(2,600);
  }
  return sh;
}

function konfGet(ss, klucz) {
  const sh = getOrCreateKonfSheet(ss);
  const data = sh.getDataRange().getValues();
  for (let i=1; i<data.length; i++) {
    if (String(data[i][0]) === klucz) {
      try { return JSON.parse(data[i][1]); } catch(e) { return data[i][1]; }
    }
  }
  return null;
}

function konfSet(ss, klucz, wartosc) {
  const sh = getOrCreateKonfSheet(ss);
  const data = sh.getDataRange().getValues();
  const val = typeof wartosc === "string" ? wartosc : JSON.stringify(wartosc);
  for (let i=1; i<data.length; i++) {
    if (String(data[i][0]) === klucz) { sh.getRange(i+1,2).setValue(val); return; }
  }
  sh.appendRow([klucz, val]);
}

// ════════════════════════════════════════════════════
// KATEGORIE — pobieraj z pl_kategorie
// ════════════════════════════════════════════════════
function getKategorie(ss) {
  let data = konfGet(ss, "pl_kategorie");
  if (!data) return [];
  if (typeof data === "string") { try { data = JSON.parse(data); } catch(e) { return []; } }
  return data.map(k => ({
    katId: k.id, katNaz: k.nazwa, kolor: k.kolor||"#b7b7b7",
    noGodziny: k.noGodziny||false
  }));
}

// ════════════════════════════════════════════════════
// HARMONOGRAM — budowanie arkusza
// ════════════════════════════════════════════════════
function rebuildHarmSheet(ss, sh) {
  sh.clearContents(); sh.clearFormats();

  const today = new Date();
  const startMon = new Date(today);
  const dow = today.getDay();
  startMon.setDate(today.getDate() - (dow===0?6:dow-1) - 7*8);

  sh.getRange(1,1,1,9).merge().setValue("📅 HARMONOGRAM Twoja Firma Sp. z o.o.")
    .setBackground("#b71c1c").setFontColor("#ffffff").setFontWeight("bold").setFontSize(13)
    .setHorizontalAlignment("center").setVerticalAlignment("middle");
  sh.setRowHeight(1,28);
  sh.setColumnWidth(1,16); sh.setColumnWidth(2,160);
  for (let c=3;c<=7;c++) sh.setColumnWidth(c,200);
  sh.setColumnWidth(8,140); sh.setColumnWidth(9,100);
  sh.setFrozenRows(1);

  const wpisy = konfGet(ss,"planer_wpisy") || {};
  const kategorie = getKategorie(ss);
  const DN = ["PONIEDZIAŁEK","WTOREK","ŚRODA","CZWARTEK","PIĄTEK"];
  const WEEKS = 28;
  let row = 2;

  for (let w=0; w<WEEKS; w++) {
    const pn = new Date(startMon); pn.setDate(startMon.getDate()+w*7);
    const monLabel = Utilities.formatDate(pn,"Europe/Warsaw","d MMMM yyyy").toUpperCase();

    // Nagłówek tygodnia
    sh.getRange(row,1,1,9).merge().setValue(monLabel)
      .setBackground("#2d2d44").setFontColor("#ffffff").setFontWeight("bold").setFontSize(9)
      .setHorizontalAlignment("center").setVerticalAlignment("middle");
    sh.setRowHeight(row,18);
    row++;

    // Nagłówki dni
    sh.getRange(row,1,1,2).merge().setValue("KATEGORIA")
      .setBackground("#2d2d44").setFontColor("#ffffff").setFontWeight("bold").setFontSize(8)
      .setHorizontalAlignment("center");
    const days = [];
    for (let d=0; d<5; d++) {
      const dt = new Date(pn); dt.setDate(pn.getDate()+d);
      days.push(dt);
      const dk = Utilities.formatDate(dt,"Europe/Warsaw","yyyy-MM-dd");
      const isToday = dk === Utilities.formatDate(today,"Europe/Warsaw","yyyy-MM-dd");
      const cell = sh.getRange(row,COL_MON+d);
      cell.setValue(DN[d]+"\n"+Utilities.formatDate(dt,"Europe/Warsaw","dd.MM"))
        .setBackground(isToday?"#3d3d5c":"#2d2d44")
        .setFontColor(isToday?"#ff6b6b":"#ffffff").setFontWeight("bold")
        .setFontSize(8).setWrap(true).setHorizontalAlignment("center").setVerticalAlignment("middle");
      cell.setNote(dk);
    }
    sh.getRange(row,COL_H).setValue("OSOBY").setBackground("#2d2d44").setFontColor("#ffffff")
      .setFontWeight("bold").setFontSize(8).setHorizontalAlignment("center");
    sh.getRange(row,COL_I).setValue("GODZ.").setBackground("#2d2d44").setFontColor("#ffffff")
      .setFontWeight("bold").setFontSize(8).setHorizontalAlignment("center");
    sh.setRowHeight(row,20);
    row++;

    // Wiersze kategorii
    for (let k=0; k<kategorie.length; k++) {
      const {katId, katNaz, kolor, noGodziny} = kategorie[k];
      sh.getRange(row,COL_KAT).setValue(katNaz).setBackground(kolor)
        .setFontWeight("bold").setFontSize(8).setWrap(true).setVerticalAlignment("top");
      sh.getRange(row,COL_KAT).setNote(katId);

      for (let d=0; d<5; d++) {
        const dk = Utilities.formatDate(days[d],"Europe/Warsaw","yyyy-MM-dd");
        const dniWpisy = (wpisy[dk]||[]).filter(wp=>wp.katId===katId);
        const txt = dniWpisy.map(wp=>{
          const os = (wp.osoby||[]).join(", ");
          const ob = wp.obiekt||"";
          const g  = wp.godziny ? wp.godziny+"h" : "";
          return [os,ob,g].filter(Boolean).join(" · ");
        }).join("\n");
        const cell = sh.getRange(row,COL_MON+d);
        cell.setValue(txt).setFontSize(8).setWrap(true).setVerticalAlignment("top")
          .setBackground(d%2===0?"#fafafa":"#ffffff");
        cell.setNote(dk+"|"+katId);
      }

      if (!noGodziny) {
        const wszyOsoby = new Set(); let sumGodz = 0;
        for (let d=0;d<5;d++) {
          const dk = Utilities.formatDate(days[d],"Europe/Warsaw","yyyy-MM-dd");
          (wpisy[dk]||[]).filter(wp=>wp.katId===katId).forEach(wp=>{
            (wp.osoby||[]).forEach(o=>wszyOsoby.add(o));
            if(wp.godziny&&wp.osoby) sumGodz += wp.godziny*wp.osoby.length;
          });
        }
        sh.getRange(row,COL_H).setValue(wszyOsoby.size||"").setFontSize(8).setHorizontalAlignment("center");
        sh.getRange(row,COL_I).setValue(sumGodz||"").setFontSize(8).setHorizontalAlignment("center");
      }
      row++;
    }

    // Uwagi
    sh.getRange(row,COL_KAT).setValue("UWAGI").setBackground("#f5f5f5")
      .setFontColor("#888888").setFontWeight("bold").setFontSize(7);
    sh.getRange(row,COL_MON,1,5).merge().setBackground("#f5f5f5").setFontSize(8);
    sh.setRowHeight(row,14); row++;
    sh.setRowHeight(row,4); row++;
  }
}

function getOrCreateHarmSheet(ss) {
  let sh = ss.getSheetByName(HARM_SHEET);
  if (!sh) {
    sh = ss.insertSheet(HARM_SHEET); sh.setTabColor("#b71c1c");
    rebuildHarmSheet(ss, sh);
  }
  return sh;
}



// Aktualizuj tylko konkretny dzień (szybkie)
function updateHarmDay(ss, dzien, allWpisy) {
  let sh = ss.getSheetByName(HARM_SHEET);
  if (!sh) { refreshHarmSheet(); return; }

  const lastRow = sh.getLastRow();
  if (lastRow < 3) { rebuildHarmSheet(ss, sh); return; }

  const notes = sh.getRange(2,COL_MON,lastRow-1,5).getNotes();
  let updated = false;

  for (let r=0; r<notes.length; r++) {
    for (let d=0; d<5; d++) {
      const note = notes[r][d];
      if (!note||!note.includes("|")) continue;
      const [dk, katId] = note.split("|");
      if (dk !== dzien) continue;

      const dniWpisy = (allWpisy[dk]||[]).filter(wp=>wp.katId===katId);
      const txt = dniWpisy.map(wp=>{
        const os = (wp.osoby||[]).join(", ");
        const ob = wp.obiekt||"";
        const g  = wp.godziny ? wp.godziny+"h" : "";
        return [os,ob,g].filter(Boolean).join(" · ");
      }).join("\n");
      sh.getRange(r+2, COL_MON+d).setValue(txt);
      updated = true;
    }
  }
  if (!updated) rebuildHarmSheet(ss, sh);
}

// ════════════════════════════════════════════════════
// TRIGGER onEdit — Sheets → aplikacja
// ════════════════════════════════════════════════════
function onHarmEdit(e) {
  try {
    const sh = e.range.getSheet();
    if (sh.getName() !== HARM_SHEET) return;
    const col = e.range.getColumn();
    if (col < COL_MON || col > COL_FRI) return;
    const note = sh.getRange(e.range.getRow(), col).getNote();
    if (!note||!note.includes("|")) return;
    const [dk, katId] = note.split("|");
    if (!dk||!katId) return;

    const val = String(e.range.getValue()||"").trim();
    const ss = getSS();
    const all = konfGet(ss,"planer_wpisy") || {};
    if (!all[dk]) all[dk] = [];
    all[dk] = all[dk].filter(wp=>wp.katId!==katId);

    if (val) {
      val.split("\n").forEach(line=>{
        line = line.trim(); if (!line) return;
        const parts = line.split("·").map(p=>p.trim());
        const osoby = (parts[0]||"").split(",").map(o=>o.trim()).filter(Boolean);
        const obiekt = parts[1]||"";
        const godziny = parseFloat(parts[2])||8;
        all[dk].push({katId, osoby, obiekt, godziny, auto:"", uwagi:""});
      });
    }
    konfSet(ss,"planer_wpisy",all);
  } catch(err) { Logger.log("onHarmEdit: "+err); }
}

// ════════════════════════════════════════════════════
// doGet
// ════════════════════════════════════════════════════
function doGet(e) {
  try {
    _clReset();
    const params = e && e.parameter;
    if (_licenseBlocked_()) return _licenseDenied_(params);
    // ZARZĄDZANIE AWARYJNE (DOSTAWCA): działa niezależnie od _authGuardOk, bo gdy klient zgubi
    // jedyne autoryzowane urządzenie admina (reset telefonu, nowy telefon) sam siebie blokuje ze
    // wszystkiego — łącznie z odzyskiwaniem PIN-ów. Jedynym kluczem jest LICENSE_KEY tej instalacji
    // (zna go tylko dostawca, z panelu licencji), nie trzeba żadnego aktywnego tokenu admina.
    if (params && params.authAwaryjnie && _LIC_KEY_ && params.lk === _LIC_KEY_) {
      const akcja=String(params.akcja||"wylacz");
      if (akcja==="wlacz") { _authProps().setProperty("AUTH_TRYB","wymagany"); return jsonpResp(params.callback,{ok:1,tryb:"wymagany"}); }
      if (akcja==="nowyAdmin") {
        const nazwa=String(params.nazwa||"Admin "+Utilities.formatDate(new Date(),"GMT","dd.MM HH:mm"));
        const res=_authCreate(nazwa,"admin");
        return jsonpResp(params.callback, res);
      }
      authAwaryjnieWylacz();
      return jsonpResp(params.callback, {ok:1, tryb:"wylaczony"});
    }
    if (params) { const AL={bs:'sid',bn:'i',bd:'d',bk:'k',bo:'op'}; Object.keys(AL).forEach(function(a){ if(params[a]!==undefined && params[AL[a]]===undefined) params[AL[a]]=params[a]; }); }   // zapas: nazwy parametrów porcji (Google odrzuca żądania z 'sid')
    if (params && params.auth) return handleAuth(params);   // autoryzacja urządzeń
    // strażnik: wszystko poza publiczną weryfikacją kodu obiektu (formularz zgłoszeń klientów) wymaga tokenu
    if (params && Object.keys(params).length && !params.verifyKodObiektu && !_authGuardOk(params)) return _authDenied(params);
    { const _need=_authNeed(params); if (_need && !_authFnOk(params,_need)) return jsonpResp(params.callback,{ok:0,status:"perm",powod:"brak_uprawnien",funkcja:_need}); }   // zapisy wymagają odpowiedniej funkcji profilu
    if (params && params.clGet) return jsonpResp(params.callback, _clGet(params));   // listy kontrolne globalne: odczyt
    if (params && params.clPub) return jsonpResp(params.callback, _clPub(params));   // listy kontrolne globalne: publikacja (admin)
    if (params && params.big) return jsonpResp(params.callback, _bigHandle(params));      // duże wywołania w porcjach (edycja protokołu)
    if (params && params.uidCheck) return jsonpResp(params.callback, _uidCheck(params));   // czy protokół o tym uid jest w arkuszu
    if (params && params.asgGet) return jsonpResp(params.callback, (function(){ const pm=_katPerm(params); if(!pm.ok) return {ok:0,powod:"brak_uprawnien"}; return _asgGet(); })());   // protokoły spoza _OBIEKTY (tylko z uprawnieniem)
    if (params && params.katGet) return jsonpResp(params.callback, _katGet(params));        // katalogi obiektów: odczyt
    // LOG diagnostyczny — usuń po naprawieniu
    if (params && params.data) {
      try {
        const d = JSON.parse(decodeURIComponent(params.data));
        Logger.log("doGet data: typ="+d.typ+" rodzaj="+d.rodzaj+" typInstalacji="+d.typInstalacji);
      } catch(ex) {}
    }
    let dataStr = null;
    if (params && params.data) dataStr = decodeURIComponent(params.data);
    if (!dataStr && e && e.queryString) {
      const match = e.queryString.match(/(?:^|&)data=([^&]*)/);
      if (match) dataStr = decodeURIComponent(match[1]);
    }

    if (params && params.saveKonfig) {
      const ss = getSS();
      const val = JSON.parse(decodeURIComponent(params.val||'[]'));
      konfSet(ss, params.saveKonfig, val);
      return jsonpResp(params.callback,{ok:1});
    }

    if (params && params.getKonfig) {
      const ss = getSS();
      const data = {};
      params.getKonfig.split(',').forEach(k=>{ data[k.trim()]=konfGet(ss,k.trim()); });
      return jsonpResp(params.callback,{status:'ok',data});
    }

    if (params && params.ai==="1") return handleAiProxy(params);

    if (params && params.podpisy) { return jsonpResp(params.callback, _podpisOdczyt(params.podpisy)); }
    if (params && params.zdjecia) { return jsonpResp(params.callback, _fotoOdczyt(params.zdjecia)); }

    if (dataStr) {
      const data = JSON.parse(dataStr);
      const ss = getSS();
      appendProtocol(ss, data.typ||"Inne", data);
      _lstBust();
      return jsonResp({status:"ok", viewUrl:"https://docs.google.com/spreadsheets/d/"+ss.getId()+"/edit"});
    }

    if (params && params.list==="1") {
      const ss = getSS();
      const _all=getAllProtokolyCached(ss);
      if (params.lim) {   // porcjami: najnowsze najpierw (kolejność jak w aplikacji: „Wysłano", potem data)
        const _k=function(x){ return /^\d{4}-\d{2}-\d{2}/.test(x.wyslano||"") ? x.wyslano : ""; };
        const _s=_all.map(function(x,i){ return {x:x,i:i,k:_k(x)}; }).sort(function(a,b){
          if (a.k && b.k) return a.k<b.k?1:a.k>b.k?-1:(a.i-b.i);
          if (b.k) return 1; if (a.k) return -1;
          const da=String(a.x.data||""), db=String(b.x.data||""); return da<db?1:da>db?-1:(a.i-b.i); }).map(function(o){ return o.x; });
        const _off=Math.max(0,Number(params.off)||0), _lim=Math.max(1,Math.min(500,Number(params.lim)||15));
        return jsonpResp(params.callback,{status:"ok",protokoly:_s.slice(_off,_off+_lim),total:_s.length,off:_off});
      }
      return jsonpResp(params.callback,{status:"ok",protokoly:_all});
    }

    if (params && params.obiekty==="1") {
      const ss = getSS();
      return jsonpResp(params.callback,{status:"ok",obiekty:getAllObiekty(ss)});
    }

    if (params && params.saveObiekt) {
      const ss = getSS();
      saveObiekt(ss, JSON.parse(decodeURIComponent(params.saveObiekt)));
      return jsonResp({status:"ok"});
    }

    if (params && params.qrObiekty==="1") return jsonpResp(params.callback,{ok:1,obiekty:qrObiekty(getSS())});
    if (params && params.qrZapiszOf)    return jsonpResp(params.callback,qrZapiszOf(getSS(),params));

    if (params && params.listaObiektow==="1") {
      const ss = getSS();
      return jsonpResp(params.callback,{status:"ok",lista:getListaObiektowCached(ss)});
    }

    if (params && params.protokolyObiektu) {
      const ss = getSS();
      const nazwa = decodeURIComponent(params.protokolyObiektu);
      return jsonpResp(params.callback,{status:"ok",protokoly:getProtokolyCached(ss,nazwa)});
    }

    if (params && params.getBiuroStatus==="1") {
      const ss = getSS();
      return jsonpResp(params.callback, konfGet(ss,"biuro_status")||{});
    }

    if (params && params.saveBiuroStatus) {
      const ss = getSS();
      konfSet(ss,"biuro_status",JSON.parse(decodeURIComponent(params.saveBiuroStatus)));
      return jsonpResp(params.callback,{ok:1});
    }

    if (params && params.getHarmonogram==="1") {
      const ss = getSS();
      return jsonpResp(params.callback, konfGet(ss,"harmonogram")||[]);
    }

    if (params && params.saveHarmonogram) {
      const ss = getSS();
      konfSet(ss,"harmonogram",JSON.parse(decodeURIComponent(params.saveHarmonogram)));
      return jsonpResp(params.callback,{ok:1});
    }

    if (params && params.getPlanerWpisy==="1") {
      const ss = getSS();
      return jsonpResp(params.callback, konfGet(ss,"planer_wpisy")||{});
    }

    if (params && params.savePlanerWpisy) {
      const ss = getSS();
      konfSet(ss,"planer_wpisy",JSON.parse(decodeURIComponent(params.savePlanerWpisy)));
      return jsonpResp(params.callback,{ok:1});
    }

    if (params && params.rebuildHarm==="1") {
      // Zakładka Harmonogram w Sheets wyłączona
      return jsonpResp(params.callback,{ok:1,msg:"Sheets harm wyłączony"});
    }

    if (params && params.savePlanerDzien) {
      const ss = getSS();
      const {dzien, wpisy} = JSON.parse(decodeURIComponent(params.savePlanerDzien));
      const all = konfGet(ss,"planer_wpisy")||{};
      all[dzien] = wpisy;
      konfSet(ss,"planer_wpisy",all);
      // updateHarmDay wyłączone — brak zakładki Harmonogram w Sheets
      return jsonpResp(params.callback,{ok:1,dzien});
    }

    if (params && params.verifyKodObiektu) {
      return verifyKodObiektu(params.verifyKodObiektu, params.callback);
    }

    if (params && params.getZgloszenia==="1") {
      const ss = getSS();
      return jsonpResp(params.callback, {ok:true, zgloszenia: getZgloszenia(ss)});
    }

    if (params && params.updateZgloszenieStatus) {
      const ss = getSS();
      const {ticket, status} = JSON.parse(decodeURIComponent(params.updateZgloszenieStatus));
      updateZgloszenieStatus(ss, ticket, status);
      return jsonpResp(params.callback, {ok:true});
    }

    // ── EDYCJA PROTOKOŁU ──────────────────────────────────────
    if (params && params.edytujProtokol) {
      const ss = getSS();
      const payload = JSON.parse(decodeURIComponent(params.edytujProtokol));
      const result = edytujProtokolWSheet(ss, payload);
      _lstBust();
      return jsonpResp(params.callback, result);
    }

    return jsonResp({status:"ok",message:"API v8"});
  } catch(err) {
    const cbE=(e&&e.parameter&&e.parameter.callback)||"";
    return jsonpResp(cbE,{status:"error",ok:0,powod:"blad_serwera",message:err.toString()});   // klient dostaje komunikat, a nie ciszę
  }
}

// ════════════════════════════════════════════════════
// doPost
// ════════════════════════════════════════════════════
function doPost(e) {
  try {
    _clReset();
    if (_licenseBlocked_()) return jsonResp({status:"error",ok:0,powod:"aplikacja_wylaczona"});
    let data = null;
    if (e.postData && e.postData.contents) {
      try { data = JSON.parse(e.postData.contents); } catch(ex) {
        try { data = JSON.parse(decodeURIComponent(e.postData.contents.replace(/^data=/,''))); } catch(ex2) {}
      }
    }
    if (!data && e.parameter && e.parameter.data) {
      try { data = JSON.parse(decodeURIComponent(e.parameter.data)); } catch(ex) {}
    }
    if (!data) return jsonResp({status:"error",message:"Brak danych POST"});
    Logger.log("doPost: typ="+data.typ+" rodzaj="+data.rodzaj);
    if (data.action === 'newZgloszenie') {
      return handleNewZgloszenie(data);     // publiczne: formularz zgłoszeń klientów
    }
    const _par = (e && e.parameter) || {};
    if (!_authGuardOk({_pid: _par._pid || data._pid, _tok: _par._tok || data._tok})) return _authDenied(null);
    if (!_authFnOk({_pid: _par._pid || data._pid, _tok: _par._tok || data._tok}, "nowy")) return jsonResp({status:"perm",powod:"brak_uprawnien",funkcja:"nowy"});   // pisanie protokołów to funkcja profilu
    const ss = getSS();
    if (data.action === 'podpisyZapisz') {   // dosyłanie podpisów z telefonu autora (bez ponownego dopisywania protokołu)
      return jsonResp({status: _podpisZapisz(ss, data) ? "ok" : "error"});
    }
    appendProtocol(ss, data.typ||"Inne", data);
    _podpisZapisz(ss, data);
    _fotoZapisz(data);
    _lstBust();
    return jsonResp({status:"ok",viewUrl:"https://docs.google.com/spreadsheets/d/"+ss.getId()+"/edit"});
  } catch(err) {
    return jsonResp({status:"error",message:err.toString()});
  }
}

// ════════════════════════════════════════════════════
// PROTOKOŁY
// ════════════════════════════════════════════════════
// ── PODPISY ODRĘCZNE: PNG w folderze Drive (po uid) + podgląd w arkuszu „_PODPISY" ──
const PODPISY_FOLDER="demoapp_Podpisy", PODPISY_TAB="_PODPISY";
function _podpisFolder(){ const it=DriveApp.getFoldersByName(PODPISY_FOLDER); return it.hasNext()?it.next():DriveApp.createFolder(PODPISY_FOLDER); }
function _podpisBlad(t){ try{ CacheService.getScriptCache().put("PODPIS_ERR", String(t).slice(0,300), 86400); }catch(x){} }
function _podpisB64(d){
  d=String(d||""); if(!d) return "";
  const i=d.indexOf("base64,"); if(d.indexOf("data:image/png")!==0 || i<0){ _podpisBlad("podpis: zły format (nie PNG), długość "+d.length); return ""; }
  const b=d.slice(i+7);
  if(b.length>3000000){ _podpisBlad("podpis za duży: "+b.length+" znaków (limit 3000000)"); return ""; }
  if(!/^[A-Za-z0-9+\/=]+$/.test(b)){ _podpisBlad("podpis: niepoprawne dane base64"); return ""; }
  return b;
}
function _podpisNazwa(uid,k){ return "pod_"+String(uid).replace(/[^\w-]/g,"")+"_"+k+".png"; }
function _podpisArkusz(ss,data,S,K){
  let sh=ss.getSheetByName(PODPISY_TAB);
  if(!sh){ sh=ss.insertSheet(PODPISY_TAB); sh.appendRow(["Data","Obiekt","Typ","Serwisant","Przedstawiciel","UID","Podpis serwisanta","Podpis zleceniodawcy"]); try{ sh.setFrozenRows(1); sh.setColumnWidth(7,220); sh.setColumnWidth(8,220); sh.setColumnWidth(2,220); }catch(e){} }
  const lr=sh.getLastRow(); const uid=String(data.uid);
  for(let r=lr;r>=2;r--){ if(String(sh.getRange(r,6).getValue())===uid){ sh.deleteRow(r); } }   // jedna pozycja na protokół
  sh.appendRow([String(data.data||""),String(data.obiekt||""),String(data.typ||""),String(data.serwisant||""),String(data.przedstawiciel||""),uid,"",""]);
  const row=sh.getLastRow(); try{ sh.setRowHeight(row,72); }catch(e){}
  [[7,S],[8,K]].forEach(function(x){
    if(!x[1]) return;
    try{
      const bytes=Utilities.base64Decode(x[1]);
      const img=sh.insertImage(Utilities.newBlob(bytes,"image/png","p.png"),x[0],row);
      const w=((bytes[16]&255)*16777216)+((bytes[17]&255)<<16)+((bytes[18]&255)<<8)+(bytes[19]&255), h=((bytes[20]&255)*16777216)+((bytes[21]&255)<<16)+((bytes[22]&255)<<8)+(bytes[23]&255);
      if(w>0&&h>0){ const k=Math.min(210/w,66/h); img.setWidth(Math.round(w*k)).setHeight(Math.round(h*k)); }
    }catch(e){ Logger.log("podpis w arkuszu: "+e); }
  });
}
function _podpisZapisz(ss,data){
  const uid=String((data&&data.uid)||"").trim(); if(!uid) return false;
  const S=_podpisB64(data.podpisSerwisanta), K=_podpisB64(data.podpisKlienta); if(!S&&!K) return false;
  try{
    const f=_podpisFolder();
    [["s",S],["k",K]].forEach(function(x){
      if(!x[1]) return; const nm=_podpisNazwa(uid,x[0]);
      const old=f.getFilesByName(nm); while(old.hasNext()) old.next().setTrashed(true);
      f.createFile(Utilities.newBlob(Utilities.base64Decode(x[1]),"image/png",nm));
    });
    _podpisArkusz(ss,data,S,K);
    return true;
  }catch(e){ Logger.log("podpisy: "+e); try{ CacheService.getScriptCache().put("PODPIS_ERR", String(e).slice(0,300), 86400); }catch(x){} return false; }
}
function _podpisOdczyt(uid){
  const out={status:"ok",s:"",k:""}; uid=String(uid||"").trim(); if(!uid) return out;
  try{ const er=CacheService.getScriptCache().get("PODPIS_ERR"); if(er) out.blad=er; }catch(x){}
  try{
    const f=_podpisFolder();
    [["s","s"],["k","k"]].forEach(function(x){
      const it=f.getFilesByName(_podpisNazwa(uid,x[0])); if(!it.hasNext()) return;
      out[x[1]]="data:image/png;base64,"+Utilities.base64Encode(it.next().getBlob().getBytes());
    });
  }catch(e){ out.status="error"; out.message=String(e); }
  return out;
}

// ── ZDJĘCIA Z PRZEGLĄDU: JPG w folderze Drive (po uid), bez podglądu w arkuszu (tylko PDF/aplikacja) ──
const ZDJECIA_FOLDER="demoapp_Zdjecia";
function _fotoFolder(){ const it=DriveApp.getFoldersByName(ZDJECIA_FOLDER); return it.hasNext()?it.next():DriveApp.createFolder(ZDJECIA_FOLDER); }
function _fotoNazwa(uid,i){ return "foto_"+String(uid).replace(/[^\w-]/g,"")+"_"+i+".jpg"; }
function _fotoZapisz(data){
  const uid=String((data&&data.uid)||"").trim();
  const arr=(data&&data.photos)||[];
  if(!uid || !arr.length) return 0;
  try{
    const f=_fotoFolder();
    // usuń ewentualne stare zdjęcia tego protokołu (ponowna wysyłka / edycja)
    const prefix="foto_"+uid.replace(/[^\w-]/g,"")+"_";
    const it=f.getFiles();
    while(it.hasNext()){ const of=it.next(); if(of.getName().indexOf(prefix)===0) of.setTrashed(true); }
    let n=0;
    arr.forEach(function(d,i){
      const s=String(d||""); const idx=s.indexOf("base64,"); if(idx<0) return;
      const b=s.slice(idx+7);
      if(b.length>8000000) return;               // bezpiecznik: pomiń nietypowo duże zdjęcie (>~6 MB)
      if(!/^[A-Za-z0-9+\/=]+$/.test(b)) return;   // bezpiecznik: niepoprawne dane base64
      f.createFile(Utilities.newBlob(Utilities.base64Decode(b),"image/jpeg",_fotoNazwa(uid,i)));
      n++;
    });
    return n;
  }catch(e){ Logger.log("zdjęcia: "+e); return 0; }
}
function _fotoOdczyt(uid){
  const out={status:"ok",photos:[]}; uid=String(uid||"").trim(); if(!uid) return out;
  try{
    const f=_fotoFolder();
    const prefix="foto_"+uid.replace(/[^\w-]/g,"")+"_";
    const it=f.getFiles(); const found=[];
    while(it.hasNext()){ const of=it.next(); if(of.getName().indexOf(prefix)===0) found.push(of); }
    found.sort(function(a,b){ return a.getName()<b.getName()?-1:1; });
    found.forEach(function(of){ out.photos.push("data:image/jpeg;base64,"+Utilities.base64Encode(of.getBlob().getBytes())); });
  }catch(e){ out.status="error"; out.message=String(e); }
  return out;
}

// ── Pamięć podręczna listy protokołów (pełny skan arkuszy bywa wolny) — każdy zapis przez API ją kasuje, a bez tego wygasa po 10 min ──
const LST_TTL=600, LST_CH=30000;
// wersja pamięci podręcznej — każdy zapis przez API (_lstBust) zmienia wersję, więc cache listy obiektów i protokołów obiektu przestaje pasować
function _cver(){
  try{ const c=CacheService.getScriptCache(); let v=c.get("CVER"); if(!v){ v=String(Date.now()); c.put("CVER",v,21600); } return v; }catch(e){ return "0"; }
}
function _lstBust(){ try{ const c=CacheService.getScriptCache(); c.remove("LST_meta"); c.put("CVER",String(Date.now()),21600); }catch(e){} }
function _cacheJGet(key){ try{ const v=CacheService.getScriptCache().get(key); return v?JSON.parse(v):null; }catch(e){ return null; } }
function _cacheJPut(key,obj,ttl){ try{ const t=JSON.stringify(obj); if(t.length<90000) CacheService.getScriptCache().put(key,t,ttl||600); }catch(e){} }
function getListaObiektowCached(ss){
  const k="LO_"+_cver(), h=_cacheJGet(k); if(h) return h;
  const l=getListaObiektow(ss); _cacheJPut(k,l,600); return l;
}
function getProtokolyCached(ss,nazwa){
  let k=null;
  try{ k="PO_"+_cver()+"_"+Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5,String(nazwa).trim().toLowerCase())); }catch(e){}
  if(k){ const h=_cacheJGet(k); if(h) return h; }
  const r=getProtokoly(ss,nazwa); if(k) _cacheJPut(k,r,600); return r;
}
// rozgrzewka: co 5 min odświeża pamięć podręczną (w nocy pomija), żeby pierwsze wejście w panel nie czekało na zimny start
function warmUp(){
  try{
    const h=Number(Utilities.formatDate(new Date(),"Europe/Warsaw","H")); if(h<5||h>=22) return;
    const ss=getSS(); getListaObiektowCached(ss); getAllProtokolyCached(ss);
  }catch(e){ Logger.log("warmUp: "+e); }
}
function przyspieszInstaluj(){
  ScriptApp.getProjectTriggers().forEach(function(t){ if(t.getHandlerFunction()==="warmUp") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("warmUp").timeBased().everyMinutes(5).create();
  warmUp(); Logger.log("Rozgrzewka włączona (co 5 min, 5:00–22:00).");
}
function przyspieszWylacz(){
  ScriptApp.getProjectTriggers().forEach(function(t){ if(t.getHandlerFunction()==="warmUp") ScriptApp.deleteTrigger(t); });
  Logger.log("Rozgrzewka wyłączona.");
}
function getAllProtokolyCached(ss) {
  const c=CacheService.getScriptCache();
  try {
    const m=c.get("LST_meta");
    if (m) { const mm=JSON.parse(m); const keys=[]; for(let i=0;i<mm.n;i++) keys.push("LST_"+mm.t+"_"+i);
      const got=c.getAll?c.getAll(keys):null; let ok=!!got, txt="";
      if (ok) for(let i=0;i<keys.length;i++){ const v=got[keys[i]]; if(v==null){ ok=false; break; } txt+=v; }
      if (ok) { const arr=JSON.parse(txt); if (Array.isArray(arr)) return arr; } }
  } catch(e) {}
  const t=Date.now(), arr=getAllProtokoly(ss);
  try {
    const txt=JSON.stringify(arr), n=Math.ceil(txt.length/LST_CH), put={};
    for(let i=0;i<n;i++) put["LST_"+t+"_"+i]=txt.slice(i*LST_CH,(i+1)*LST_CH);
    put["LST_meta"]=JSON.stringify({t:t,n:n});
    if (n<=60) c.putAll(put, LST_TTL);
  } catch(e) {}
  return arr;
}
function getAllProtokoly(ss) {
  const result = [];
  ss.getSheets().forEach(sheet=>{
    const name = sheet.getName();
    // Wyklucz zakładki systemowe i harmonogram (sprawdź też częściowe dopasowanie)
    if (name.startsWith("_")) return;
    if (name.includes("Harmonogram") || name.includes("harmonogram")) return;
    if (name===HARM_SHEET) return;
    // Wyklucz zakładki których nie ma w TYP_MAP (poza DSG)
    if (_tabTypByNazwa(name)) { readTabRows(sheet,_tabTypByNazwa(name)).forEach(function(x){ result.push(x); }); return; }
    if (name==="💨 DSG") { readDSGRows(sheet).forEach(function(x){ result.push(x); }); return; }
    if (!TYP_MAP[name] && !_clCustomTabs(ss)[name]) return;
    const isAwaryjnySheet = name === "⚡ Awaryjne";
    const sheetTyp = TYP_MAP[name]||_clCustomTabs(ss)[name]||name;
    const data = sheet.getDataRange().getValues();
    let notes19=[]; try{ notes19=sheet.getRange(1,19,data.length,1).getNotes().map(function(x){return x[0];}); }catch(e){}
    let notesA=[]; try{ notesA=sheet.getRange(1,1,data.length,1).getNotes().map(function(x){return x[0];}); }catch(e){}
    if (data.length<4) return;
    const _lay = isAwaryjnySheet ? null : _clLayouts(sheet, data, sheetTyp);
    for (let r=3;r<data.length;r++) {
      const row=data[r]; if (!row[0]&&!row[2]) continue;
      if (_lay && _lay.isMarker(r)) continue;   // linia struktury listy kontrolnej, nie protokół
      // Dla zakładki Awaryjne — typ bierzemy z kolumny rodzaju (row[1] zawiera typ+rodzaj)
      // ale typ instalacji zapisujemy w BASE_COLS jako "rodzaj=awaryjny" a kolumna typ... nie istnieje.
      // Użyjemy "awaryjny" jako podtyp, checklist dobieramy do CHECKLISTS["Inne"] jako fallback
      const rowTyp = isAwaryjnySheet ? (row[2] ? "awaryjny" : sheetTyp) : sheetTyp;
      const _l = _lay ? _lay.at(r) : null;
      const chkItems = _l ? _l.items : (CHECKLISTS[rowTyp]||CHECKLISTS["Inne"]||[]);
      const baseLen = (_l && _l.marker) ? BASE_COLS.length : getBaseLen(row, chkItems);
      const checklist={};
      chkItems.forEach((item,i)=>{
        const v=String(row[baseLen+i]||"").trim();
        if(v==="OK") checklist[item.id]="ok";
        else if(v==="BŁĄD"||v==="BLAD") checklist[item.id]="fail";
        else if(v==="N/D") checklist[item.id]="na";
      });
      result.push({
        id:makeProtoId(row,name),typ:rowTyp,
        data:row[0]instanceof Date?Utilities.formatDate(row[0],"Europe/Warsaw","yyyy-MM-dd"):String(row[0]||"-"),
        rodzaj:row[1]||"-",obiekt:row[2]||"-",serwisant:row[3]||"-",uprawnienia:row[4]||"-",
        wynik:row[5]||"-",dataNastepna:row[6]||"-",modelCentrali:row[7]||"-",
        iloscCentral:row[8]||"-",lokalizacjaCentral:String(row[9]||"").trim()=="-"?"":String(row[9]||""),
        przedstawiciel:row[10]||"-",firmaObiektu:row[11]||"-",
        usterki:row[13]||"-",zalecenia:row[14]||"-",
        nieprawidlowosci:row[15]||"-",zalecenieNieprawidl:row[16]||"-",
        infoKolejnySerwis:row[17]||"-",adnotacjeBiuro:row[18]||"-",uwagiInwestora:row[19]||"-",wyslano:_wyslanoIso(row[23]),checklist,
        _historia: _historiaZNotatki(notes19[r]), uid: _uidFromNote(notesA[r]),
      });
    }
  });
  return result;
}

// Arkusz zamienia tekst „2026-12” na datę — oddajemy z powrotem jako „RRRR-MM” (a nie „Tue Dec 01 2026 …”)
function _tabMonthStr(v) {
  if (Object.prototype.toString.call(v) === "[object Date]") return Utilities.formatDate(v, "Europe/Warsaw", "yyyy-MM").slice(0, 7);
  const t = String(v == null ? "" : v).trim();
  return t === "-" ? "" : t;
}
function _historiaZNotatki(note) {
  try {
    if (!note) return [];
    const out=[];
    String(note).split("\n").forEach(function(line) {
      if(!line) return;
      const m = line.match(/^\[([^\]]+)\]\s*(.*)$/);
      if (m) { const parts = m[1].split(' · '); out.push({ kiedy: parts[0]||'', kto: parts[1]||'', opis: m[2]||'' }); }
      else if (out.length) out[out.length-1].opis += (out[out.length-1].opis?" ":"")+line.trim();   // wpis wieloliniowy (tekst z enterami) = jeden wpis
      else out.push({ kiedy: '', kto: '', opis: line });
    });
    return out;
  } catch(e) { return []; }
}

// "Wysłano" bywa Date, "dd.MM.yyyy HH:mm" albo ISO — zwracamy zawsze "yyyy-MM-dd HH:mm:ss" (sortowalne)
function _wyslanoIso(v) {
  try {
    if (v instanceof Date) return Utilities.formatDate(v,"Europe/Warsaw","yyyy-MM-dd HH:mm:ss");
    const s = String(v||"").trim();
    let m = s.match(/^(\d{2})\.(\d{2})\.(\d{4})(?:[ ,T]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (m) return m[3]+"-"+m[2]+"-"+m[1]+" "+("0"+(m[4]||"0")).slice(-2)+":"+(m[5]||"00")+":"+(m[6]||"00");
    m = s.match(/^(\d{4}-\d{2}-\d{2})[ T]?(\d{2}:\d{2}(?::\d{2})?)?/);
    if (m) return m[1]+" "+(m[2]||"00:00:00");
    return "";
  } catch(e) { return ""; }
}

function getStatusFromWynik(wynik) {
  const w=String(wynik||"").toLowerCase();
  if(w.startsWith("nie")||w.includes("niesprawny")) return "RED";
  if(w.includes("uwag")) return "YELLOW";
  if(w==="-"||w==="") return "GRAY";
  return "GREEN";
}

function getListaObiektow(ss) {
  const map={};
  ss.getSheets().forEach(sheet=>{
    const name=sheet.getName();
    if(name.startsWith("_")) return;
    if(name.includes("Harmonogram")||name.includes("harmonogram")) return;
    if(name===HARM_SHEET) return;
    if(_tabTypByNazwa(name)) {
      const tt=_tabTypByNazwa(name);
      readTabRows(sheet,tt).forEach(function(p){
        const obiekt=String(p.obiekt||"").trim().replace(/\s+/g," ");
        if(!obiekt||obiekt==="-") return;
        const status=getStatusFromWynik(p.wynik), key=obiekt.toLowerCase()+"|"+tt;
        if(!map[key]) map[key]={obiekt,typ:tt,count:0,ostatnia:"",wynik:"",status:"GRAY"};
        map[key].count++;
        if(!map[key].ostatnia||p.data>map[key].ostatnia){
          map[key].ostatnia=p.data; map[key].wynik=p.wynik;
          if(status==="RED") map[key].status="RED";
          else if(status==="YELLOW"&&map[key].status!=="RED") map[key].status="YELLOW";
          else if(status==="GREEN"&&map[key].status==="GRAY") map[key].status="GREEN";
        }
      });
      return;
    }
    if(name!=="💨 DSG" && !TYP_MAP[name] && !_clCustomTabs(ss)[name]) return;
    if(name==="💨 DSG") {
      const data=sheet.getDataRange().getValues();
      if(data.length<3) return;
      for(let r=2;r<data.length;r++) {
        const row=data[r]; if(!row[0]&&!row[1]) continue;
        const obiekt=String(row[1]||"").trim().replace(/\s+/g," ");
        if(!obiekt||obiekt==="-") continue;
        const wynik=String(row[10]||"").trim();
        const status=getStatusFromWynik(wynik);
        const dataVal=row[0]instanceof Date?Utilities.formatDate(row[0],"Europe/Warsaw","yyyy-MM-dd"):String(row[0]);
        const key=obiekt.toLowerCase()+"|DSG";
        if(!map[key]) map[key]={obiekt,typ:"DSG",count:0,ostatnia:"",wynik:"",status:"GRAY"};
        map[key].count++;
        if(!map[key].ostatnia||dataVal>map[key].ostatnia){
          map[key].ostatnia=dataVal; map[key].wynik=wynik;
          if(status==="RED") map[key].status="RED";
          else if(status==="YELLOW"&&map[key].status!=="RED") map[key].status="YELLOW";
          else if(status==="GREEN"&&map[key].status==="GRAY") map[key].status="GREEN";
        }
      }
      return;
    }
    const typ=TYP_MAP[name]||name;
    const data=sheet.getDataRange().getValues();
    if(data.length<4) return;
    for(let r=3;r<data.length;r++) {
      const row=data[r]; if(!row[0]&&!row[2]) continue; if(_clIsMarkerRow(row)) continue;
      const obiekt=String(row[2]||"").trim().replace(/\s+/g," ");
      if(!obiekt||obiekt==="-") continue;
      const wynik=String(row[5]||"").trim();
      const status=getStatusFromWynik(wynik);
      const dataVal=row[0]instanceof Date?Utilities.formatDate(row[0],"Europe/Warsaw","yyyy-MM-dd"):String(row[0]);
      const key=obiekt.toLowerCase()+"|"+typ;
      if(!map[key]) map[key]={obiekt,typ,count:0,ostatnia:"",wynik:"",status:"GRAY"};
      map[key].count++;
      if(!map[key].ostatnia||dataVal>map[key].ostatnia){
        map[key].ostatnia=dataVal; map[key].wynik=wynik;
        if(status==="RED") map[key].status="RED";
        else if(status==="YELLOW"&&map[key].status!=="RED") map[key].status="YELLOW";
        else if(status==="GREEN"&&map[key].status==="GRAY") map[key].status="GREEN";
      }
    }
  });
  return Object.values(map).sort((a,b)=>a.obiekt.localeCompare(b.obiekt,"pl"));
}

function getProtokoly(ss, nazwa) {
  const result=[];
  ss.getSheets().forEach(sheet=>{
    const name=sheet.getName();
    if(name.startsWith("_")) return;
    if(name.includes("Harmonogram")||name.includes("harmonogram")) return;
    if(name===HARM_SHEET) return;
    if(_tabTypByNazwa(name)) {
      readTabRows(sheet,_tabTypByNazwa(name)).forEach(function(p){ if(_normName(p.obiekt)===_normName(nazwa)) result.push(p); });
      return;
    }
    if(name!=="💨 DSG" && !TYP_MAP[name] && !_clCustomTabs(ss)[name]) return;
    if(name==="💨 DSG") {
      readDSGRows(sheet).forEach(p=>{ if(p.obiekt.toLowerCase()===nazwa.toLowerCase()) result.push(p); });
      return;
    }
    const typ=TYP_MAP[name]||name;
    const data=sheet.getDataRange().getValues();
    let notes19=[]; try{ notes19=sheet.getRange(1,19,data.length,1).getNotes().map(function(x){return x[0];}); }catch(e){}
    let notesA=[]; try{ notesA=sheet.getRange(1,1,data.length,1).getNotes().map(function(x){return x[0];}); }catch(e){}
    if(data.length<4) return;
    for(let r=3;r<data.length;r++) {
      const row=data[r]; if(!row[0]&&!row[2]) continue; if(_clIsMarkerRow(row)) continue;
      if(String(row[2]||"").trim().toLowerCase()!==nazwa.toLowerCase()) continue;
      result.push({
        id:makeProtoId(row,name),typ,obiekt:String(row[2]||"").trim(),
        data:row[0]instanceof Date?Utilities.formatDate(row[0],"Europe/Warsaw","yyyy-MM-dd"):String(row[0]||"-"),
        rodzaj:row[1]||"-",serwisant:row[3]||"-",uprawnienia:row[4]||"-",wynik:row[5]||"-",
        dataNastepna:row[6]||"-",modelCentrali:row[7]||"-",iloscCentral:row[8]||"-",
        lokalizacjaCentral:String(row[9]||"").trim()=="-"?"":String(row[9]||""),przedstawiciel:row[10]||"-",firmaObiektu:row[11]||"-",
        usterki:row[13]||"-",zalecenia:row[14]||"-",
        nieprawidlowosci:row[15]||"-",zalecenieNieprawidl:row[16]||"-",
        infoKolejnySerwis:row[17]||"-",adnotacjeBiuro:row[18]||"-",uwagiInwestora:row[19]||"-",wyslano:_wyslanoIso(row[23]),
        _historia: _historiaZNotatki(notes19[r]), uid: _uidFromNote(notesA[r]),
      });
    }
  });
  result.sort((a,b)=>b.data.localeCompare(a.data));
  return result;
}

// ════════════════════════════════════════════════════
// AI PROXY
// ════════════════════════════════════════════════════
function handleAiProxy(params) {
  const cb=params.callback||null;
  try {
    if(!ANTHROPIC_API_KEY||ANTHROPIC_API_KEY.indexOf('WPISZ')>-1)
      return jsonpResp(cb,{error:'Brak klucza API'});
    const payload=JSON.parse(decodeURIComponent(params.payload||'{}'));
    const body=JSON.stringify({
      model:'claude-sonnet-4-20250514',max_tokens:1000,
      system:payload.system||'',
      messages:[{role:'user',content:payload.user||''}],
    });
    const response=UrlFetchApp.fetch('https://api.anthropic.com/v1/messages',{
      method:'post',contentType:'application/json',
      headers:{'x-api-key':ANTHROPIC_API_KEY,'anthropic-version':'2023-06-01'},
      payload:body,muteHttpExceptions:true,
    });
    if(response.getResponseCode()!==200) return jsonpResp(cb,{error:'API error '+response.getResponseCode()});
    const data=JSON.parse(response.getContentText());
    return jsonpResp(cb,{result:(data.content||[]).map(b=>b.text||'').join('')});
  } catch(err){ return jsonpResp(cb,{error:err.toString()}); }
}

// ════════════════════════════════════════════════════
// DSG
// ════════════════════════════════════════════════════
const DSG_COLS = [
  "Data sprawdzenia","Obiekt","Adres / Lokalizacja","Serwisant","Uprawnienia",
  "Model detektora","Wykrywany gaz","Liczba detektorów","Termin następnej kontroli",
  "Uwagi","Stan systemu","Adnotacje biuro","Info kolejny serwis","Wysłano","ID protokołu","dsgDetektory_json",
];

function buildDSGHeader(sheet) {
  const totalCols=DSG_COLS.length;
  sheet.getRange(1,1,1,totalCols).merge()
    .setValue("PROTOKOŁY SPRAWDZEŃ · DSG – DETEKCJA I SYGNALIZACJA GAZÓW  ·  Twoja Firma Sp. z o.o.")
    .setFontSize(12).setFontWeight("bold").setHorizontalAlignment("center")
    .setBackground("#00838f").setFontColor("#ffffff");
  sheet.setRowHeight(1,30);
  DSG_COLS.forEach((h,i)=>{
    sheet.getRange(2,i+1).setValue(h).setFontWeight("bold").setFontSize(9)
      .setWrap(true).setVerticalAlignment("middle").setBackground("#e0f7fa").setFontColor("#006064");
  });
  sheet.setRowHeight(2,50);
  sheet.setFrozenRows(2);
  [110,200,180,130,100,140,80,80,130,200,200,200,200,120,120,400].forEach((w,i)=>{
    try{ sheet.setColumnWidth(i+1,w); }catch(e){}
  });
}

function _dsgUidFind(sheet,uid){
  const n=sheet.getLastRow(); if(n<3||!uid) return 0;
  const notes=sheet.getRange(1,1,n,1).getNotes();
  for(let i=2;i<n;i++){ if(_uidFromNote(notes[i][0])===uid) return i+1; }
  return 0;
}
function appendDSG(ss, data) {
  const tabName="💨 DSG";
  let sheet=ss.getSheetByName(tabName);
  if(!sheet){ sheet=ss.insertSheet(tabName); sheet.setTabColor("#00838f"); buildDSGHeader(sheet); }
  let detektory=data.dsgDetektory||[];
  if(typeof detektory==="string"){ try{detektory=JSON.parse(detektory);}catch(e){detektory=[];} }
  if(!Array.isArray(detektory)) detektory=[];
  const sprawne=detektory.filter(r=>r.wynik==="Sprawny").length;
  const total=detektory.length;
  const stan=total>0?(sprawne===total?"System w pełnej sprawności ("+total+"/"+total+")":"Częściowa sprawność ("+sprawne+"/"+total+")"): "-";
  const rowValues=[
    data.data||"-",data.obiekt||"-",data.lokalizacjaCentral||"-",data.serwisant||"-",data.uprawnienia||"-",
    detektory.length>0?(detektory[0].model||"-"):(data.modelCentrali||"-"),
    detektory.length>0?(detektory[0].gaz||"-"):"-",
    String(detektory.length||0),data.dsgNastepnaKontrola||data.dataNastepna||"-",
    data.dsgUwagi||"-",stan,data.adnotacjeBiuro||"-",data.infoKolejnySerwis||"-",
    Utilities.formatDate(new Date(),"Europe/Warsaw","dd.MM.yyyy HH:mm"),
    String(data.id||data.ts||""),JSON.stringify(detektory),
  ];
  if(data.uid && _dsgUidFind(sheet,String(data.uid))) return;   // ta sama wysyłka drugi raz: bez dubla
  const rowNum=sheet.getLastRow()+1;
  sheet.appendRow(rowValues);
  if(data.uid){ try{ sheet.getRange(rowNum,1).setNote("uid:"+String(data.uid)); }catch(e){} }
  sheet.getRange(rowNum,1,1,DSG_COLS.length).setBackground("#e0f7fa").setFontSize(10).setVerticalAlignment("middle");
  sheet.getRange(rowNum,11).setFontWeight("bold").setFontColor(sprawne===total&&total>0?"#1b5e20":"#b71c1c");
}

function readDSGRows(sheet) {
  const result=[];
  const data=sheet.getDataRange().getValues();
  if(data.length<3) return result;
  let notesDsg=[]; try{ notesDsg=sheet.getRange(1,1,data.length,1).getNotes().map(function(x){return x[0];}); }catch(e){}
  for(let r=2;r<data.length;r++){
    const row=data[r]; if(!row[0]&&!row[1]) continue;
    let detektory=[];
    try{detektory=JSON.parse(String(row[15]||"[]"));}catch(e){}
    result.push({
      id:String(row[14]||(r+"_DSG")),typ:"DSG",
      data:row[0]instanceof Date?Utilities.formatDate(row[0],"Europe/Warsaw","yyyy-MM-dd"):String(row[0]||"-"),
      obiekt:String(row[1]||"-"),lokalizacjaCentral:String(row[2]||"-"),
      serwisant:String(row[3]||"-"),uprawnienia:String(row[4]||"-"),
      dsgNastepnaKontrola:String(row[8]||"-"),dsgUwagi:String(row[9]||"-"),
      adnotacjeBiuro:String(row[11]||"-"),infoKolejnySerwis:String(row[12]||"-"),
      wyslano:_wyslanoIso(row[13]),
      dsgDetektory:detektory,
      uid:_uidFromNote(notesDsg[r]),
    });
  }
  return result;
}


// ════════════════════════════════════════════════════
// PROTOKOŁY TABELARYCZNE: GAŚNICE i HYDRANTY (rozpiska pozycji obiektu)
// Jedna zakładka na typ, wiersz = jeden protokół, pozycje w kolumnie JSON.
// Pozycje poprzedniego protokołu obiektu podstawiają się same w aplikacji.
// ════════════════════════════════════════════════════
const TAB_TYPES = {
  GASN:{tab:"🧯 Gaśnice", color:"#c62828", head:"#b71c1c", bg:"#ffebee", bgW:"#fff8e1", title:"PROTOKOŁY PRZEGLĄDU · GAŚNICE  ·  Twoja Firma Sp. z o.o."},
  HYDR:{tab:"🚰 Hydranty", color:"#1565c0", head:"#0d47a1", bg:"#e3f2fd", bgW:"#fff8e1", title:"PROTOKOŁY PRZEGLĄDU · HYDRANTY WEWNĘTRZNE  ·  Twoja Firma Sp. z o.o."},
};
const TAB_COLS = [
  "Data przeglądu","Obiekt","Adres","Serwisant","Uprawnienia","Okres od","Okres do","Liczba pozycji",
  "Następny przegląd","Uwagi przeglądu","Podsumowanie","Adnotacje biuro","Info kolejny serwis","Wysłano","ID protokołu","Wynik","pozycje_json",
];
const TAB_FIRST = 2;   // indeks pierwszego wiersza danych (0-based): wiersze 1-2 to nagłówek
function _tabTypByNazwa(name){ for(const k in TAB_TYPES){ if(TAB_TYPES[k].tab===name) return k; } return ""; }
function _tabSheetNames(){ return Object.keys(TAB_TYPES).map(function(k){ return TAB_TYPES[k].tab; }); }

function _tabPozycje(v){
  let a=v;
  if(typeof a==="string"){ try{ a=JSON.parse(a); }catch(e){ a=[]; } }
  return Array.isArray(a)?a:[];
}
function _tabPodsumowanie(typ,poz){
  const n=poz.length; if(!n) return "-";
  if(typ==="GASN"){
    const spr=poz.filter(function(r){ return r.spr; }).length;
    const rem=poz.filter(function(r){ return r.stan==="rem"; }).length;
    const kas=poz.filter(function(r){ return r.stan==="kas"; }).length;
    return "Sprawdzono "+spr+" z "+n+(rem?"; do remontu: "+rem:"")+(kas?"; do kasacji: "+kas:"");
  }
  const uw=poz.filter(function(r){ return String(r.uw||"").trim(); }).length;
  return "Hydrantów: "+n+(uw?"; z uwagami: "+uw:"");
}
function _tabWynik(typ,poz){
  const z=poz.some(function(r){
    if(String(r.uw||"").trim()) return true;
    return typ==="GASN" && (r.stan==="rem"||r.stan==="kas");
  });
  return z?"Sprawny z uwagami":"Sprawny";
}
function buildTabHeader(sheet,typ){
  const T=TAB_TYPES[typ], n=TAB_COLS.length;
  sheet.getRange(1,1,1,n).merge().setValue(T.title)
    .setFontSize(12).setFontWeight("bold").setHorizontalAlignment("center")
    .setBackground(T.head).setFontColor("#ffffff");
  sheet.setRowHeight(1,30);
  TAB_COLS.forEach(function(h,i){
    sheet.getRange(2,i+1).setValue(h).setFontWeight("bold").setFontSize(9)
      .setWrap(true).setVerticalAlignment("middle").setBackground(T.bg).setFontColor("#263238");
  });
  sheet.setRowHeight(2,50);
  sheet.setFrozenRows(2);
  [110,220,200,130,100,80,80,70,130,220,220,200,200,120,120,130,400].forEach(function(w,i){
    try{ sheet.setColumnWidth(i+1,w); }catch(e){}
  });
}
function _tabUidFind(sheet,uid){
  const n=sheet.getLastRow(); if(n<=TAB_FIRST||!uid) return 0;
  const notes=sheet.getRange(1,1,n,1).getNotes();
  for(let i=TAB_FIRST;i<n;i++){ if(_uidFromNote(notes[i][0])===uid) return i+1; }
  return 0;
}
function appendTab(ss,typ,data){
  const T=TAB_TYPES[typ];
  let sheet=ss.getSheetByName(T.tab);
  if(!sheet){ sheet=ss.insertSheet(T.tab); sheet.setTabColor(T.color); buildTabHeader(sheet,typ); }
  if(data.uid && _tabUidFind(sheet,String(data.uid))) return;   // ta sama wysyłka drugi raz: bez dubla
  const poz=_tabPozycje(data.tabPoz);
  const wynik=_tabWynik(typ,poz);
  const rowValues=[
    data.data||"-",data.obiekt||"-",data.adres||data.lokalizacjaCentral||"-",data.serwisant||"-",data.uprawnienia||"-",
    data.tabOd||"-",data.tabDo||"-",String(poz.length),
    data.tabNastepny||"-",data.tabUwagi||"-",_tabPodsumowanie(typ,poz),
    data.adnotacjeBiuro||"-",data.infoKolejnySerwis||"-",
    Utilities.formatDate(new Date(),"Europe/Warsaw","dd.MM.yyyy HH:mm"),
    String(data.id||data.ts||""),wynik,JSON.stringify(poz),
  ];
  const rowNum=sheet.getLastRow()+1;
  sheet.appendRow(rowValues);
  if(data.uid){ try{ sheet.getRange(rowNum,1).setNote("uid:"+String(data.uid)); }catch(e){} }
  sheet.getRange(rowNum,1,1,TAB_COLS.length).setBackground(wynik==="Sprawny"?T.bg:T.bgW).setFontSize(10).setVerticalAlignment("middle");
}
function readTabRows(sheet,typ){
  const result=[];
  const data=sheet.getDataRange().getValues();
  if(data.length<=TAB_FIRST) return result;
  let notesA=[]; try{ notesA=sheet.getRange(1,1,data.length,1).getNotes().map(function(x){return x[0];}); }catch(e){}
  for(let r=TAB_FIRST;r<data.length;r++){
    const row=data[r]; if(!row[0]&&!row[1]) continue;
    result.push({
      id:String(row[14]||(r+"_"+typ)),typ:typ,rodzaj:"przeglad",
      data:row[0]instanceof Date?Utilities.formatDate(row[0],"Europe/Warsaw","yyyy-MM-dd"):String(row[0]||"-"),
      obiekt:String(row[1]||"-"),adres:String(row[2]||"").trim()==="-"?"":String(row[2]||""),
      serwisant:String(row[3]||"-"),uprawnienia:String(row[4]||"-"),
      tabOd:_tabMonthStr(row[5]),tabDo:_tabMonthStr(row[6]),
      tabNastepny:_tabMonthStr(row[8]),
      tabUwagi:String(row[9]||"").trim()==="-"?"":String(row[9]||""),
      adnotacjeBiuro:row[11]||"-",infoKolejnySerwis:row[12]||"-",
      wyslano:_wyslanoIso(row[13]),wynik:String(row[15]||"Sprawny"),
      tabPoz:_tabPozycje(String(row[16]||"[]")),
      uid:_uidFromNote(notesA[r]),
    });
  }
  return result;
}

function appendProtocol(ss, typ, data) {
  if(TAB_TYPES[typ]){ appendTab(ss,typ,data); return; }
  if(typ==="DSG"){ appendDSG(ss,data); return; }

  // Wykryj awaryjny — sprawdź typ, rodzaj i oba na raz
  const isAwaryjny = typ === "awaryjny"
    || String(data.rodzaj||"").toLowerCase().trim() === "awaryjny";

  // Prawdziwy typ instalacji (SSP/DSO/etc) — z typInstalacji lub z typ gdy nie awaryjny
  const instTyp = data.typInstalacji || (isAwaryjny ? "SSP" : typ);
  Logger.log("appendProtocol typ="+typ+" rodzaj="+data.rodzaj+" isAwaryjny="+isAwaryjny+" instTyp="+instTyp);
  // ZAWSZE używaj "⚡ Awaryjne" dla awaryjnych — nigdy starej zakładki "awaryjny"
  const tabName = isAwaryjny ? "⚡ Awaryjne" : _clTabFor(ss, instTyp);
  // Jeśli stara zakładka istnieje — nie usuwaj jej (dane) ale nie pisz tam więcej
  const items = isAwaryjny ? (CHECKLISTS[instTyp]||CHECKLISTS["Inne"]) : _clItems(ss, instTyp);
  const chk = data.checklist||{};
  let sheet = ss.getSheetByName(tabName);
  if(!sheet){
    sheet = ss.insertSheet(tabName);
    sheet.setTabColor(isAwaryjny ? "#f44336" : (TAB_COLORS[instTyp]||"#546e7a"));
    buildHeader(sheet, items);
    if(!isAwaryjny) _clStampHeader(sheet, items);   // notatki id przy nagłówkach + podpis układu
  } else {
    // Sprawdź czy arkusz ma kolumnę "Uwagi dla inwestora"
    // Szukaj w wierszu 3 — znajdź "Adnotacje biuro" i sprawdź co jest za nią
    const lastCol = sheet.getLastColumn();
    if (lastCol >= 19) {
      const headerRow = sheet.getRange(3, 1, 1, Math.min(lastCol, 26)).getValues()[0];
      const adnIdx = headerRow.indexOf("Adnotacje biuro"); // 0-based
      if (adnIdx >= 0) {
        const nextHeader = String(headerRow[adnIdx + 1] || "").trim();
        if (nextHeader !== "Uwagi dla inwestora") {
          // Wstaw kolumnę zaraz po "Adnotacje biuro"
          const insertAt = adnIdx + 2; // 1-based
          sheet.insertColumnBefore(insertAt);
          sheet.getRange(3, insertAt)
            .setValue("Uwagi dla inwestora")
            .setFontWeight("bold").setFontSize(9).setWrap(true)
            .setBackground("#eceff1").setFontColor("#263238");
          sheet.getRange(1, insertAt).setBackground("#37474f");
          sheet.getRange(2, insertAt).setBackground("#546e7a");
          sheet.setColumnWidth(insertAt, 200);
          Logger.log("Dodano kolumnę 'Uwagi dla inwestora' po 'Adnotacje biuro' w: " + tabName);
        }
      }
    }
  }
  const w = isAwaryjny ? "" : (data.wynik||"");
  if(!isAwaryjny) _clEnsureLayout(sheet, items, "automat", 3, (CHECKLISTS[instTyp]||CHECKLISTS["Inne"]));   // układ arkusza zgodny z aktualną listą
  const baseValues=[
    data.data||"-",
    isAwaryjny ? ("Interwencja / "+(data.typInstalacji||data.typ||"-")) : (data.rodzaj||"-"),
    data.obiekt||"-",data.serwisant||"-",data.uprawnienia||"-",
    isAwaryjny ? "" : (w||"-"), // dla awaryjnych pusta kolumna Wynik
    data.dataNastepna||"-",data.modelCentrali||"-",data.iloscCentral||"-",data.lokalizacjaCentral||"-",
    data.przedstawiciel||"-",data.firmaObiektu||"-",data.uprawnieniaPrzedst||"-",
    data.usterki||"-",data.zalecenia||"-",data.nieprawidlowosci||"-",data.zalecenieNieprawidl||"-",
    data.infoKolejnySerwis||"-",data.adnotacjeBiuro||"-",
    data.uwagiInwestora||"-",
    data.serwisOsoby||"-",data.serwisCzas||"-",data.serwisDojazd||"-",
    Utilities.formatDate(new Date(),"Europe/Warsaw","dd.MM.yyyy HH:mm"),
  ];
  // Dla awaryjnych pomijamy checklist (brak list kontrolnych)
  const chkValues = isAwaryjny ? [] : items.map(item=>{
    const s=chk[item.id];
    return s==="ok"?"OK":s==="fail"?"BŁĄD":s==="na"?"N/D":"-";
  });
  if(data.uid && _uidFind(sheet,String(data.uid))) return;   // ta sama wysyłka drugi raz: bez dubla
  const rowNum=sheet.getLastRow()+1;
  sheet.appendRow([...baseValues,...chkValues]);
  if(data.uid){ try{ sheet.getRange(rowNum,1).setNote("uid:"+String(data.uid)); }catch(e){} }
  const lastCol = BASE_COLS.length + (isAwaryjny ? 0 : items.length);
  const rowBg = isAwaryjny ? "#fff3e0"
    : (w.startsWith("Nie")||w==="Niesprawny") ? "#ffebee"
    : w.toLowerCase().includes("uwag") ? "#fff8e1" : "#e8f5e9";
  sheet.getRange(rowNum,1,1,Math.max(lastCol,BASE_COLS.length)).setBackground(rowBg).setFontSize(10).setVerticalAlignment("middle");
  if (!isAwaryjny) {
    items.forEach((item,i)=>{
      const s=chk[item.id];
      const cell=sheet.getRange(rowNum,BASE_COLS.length+1+i);
      cell.setHorizontalAlignment("center").setFontWeight("bold");
      if(s==="ok") cell.setBackground("#c8e6c9").setFontColor("#1b5e20");
      if(s==="fail") cell.setBackground("#ffcdd2").setFontColor("#b71c1c");
      if(s==="na") cell.setBackground("#f5f5f5").setFontColor("#9e9e9e");
    });
  }
  sheet.getRange(rowNum,6).setFontWeight("bold").setHorizontalAlignment("center");
}

function buildHeader(sheet, items) {
  const totalCols=BASE_COLS.length+items.length;
  sheet.getRange(1,1,1,totalCols).merge()
    .setValue("PROTOKOŁY PRZEGLĄDÓW · "+sheet.getName().toUpperCase()+"  ·  Twoja Firma Sp. z o.o.")
    .setFontSize(12).setFontWeight("bold").setHorizontalAlignment("center")
    .setBackground("#37474f").setFontColor("#ffffff");
  sheet.setRowHeight(1,30);
  sheet.getRange(2,1,1,BASE_COLS.length).merge().setValue("DANE PODSTAWOWE")
    .setBackground("#546e7a").setFontColor("#ffffff").setFontWeight("bold").setFontSize(9).setHorizontalAlignment("center");
  if(items.length>0) sheet.getRange(2,BASE_COLS.length+1,1,items.length).merge().setValue("LISTA KONTROLNA")
    .setBackground("#37474f").setFontColor("#ffffff").setFontWeight("bold").setFontSize(9).setHorizontalAlignment("center");
  [...BASE_COLS,...items.map(i=>i.l)].forEach((h,i)=>{
    const cell=sheet.getRange(3,i+1);
    cell.setValue(h).setFontWeight("bold").setFontSize(9).setWrap(true).setVerticalAlignment("middle")
      .setHorizontalAlignment(i<BASE_COLS.length?"left":"center");
    cell.setBackground(i<BASE_COLS.length?"#eceff1":"#455a64")
      .setFontColor(i<BASE_COLS.length?"#263238":"#ffffff");
  });
  sheet.setRowHeight(3,60); sheet.setFrozenRows(3);
  [90,120,200,120,100,110,100,120,70,150,120,120,100,200,200,200,200,180,150,110]
    .forEach((w,i)=>sheet.setColumnWidth(i+1,w));
  items.forEach((_,i)=>sheet.setColumnWidth(BASE_COLS.length+1+i,75));
}

function tabLabel(typ) {
  return {"SSP":"🔴 SSP","DSO":"🔊 DSO","PSP":"📡 PSP","DSP":"🌡️ DSP","SUG":"🧯 SUG",
    "SO_EL":"⚡ SO Elektryczne","SO_PN":"💨 SO Pneumatyczne",
    "ODD_EL":"⚡ Oddymianie elektryczne","ODD_PN":"💨 Oddymianie pneumatyczne",
    "ODD_GR":"🌬️ Oddymianie grawitacyjne","ODD_ME":"⚙️ Oddymianie mechaniczne",
    "DSG":"💨 DSG","GASN":"🧯 Gaśnice","HYDR":"🚰 Hydranty","Inne":"📋 Inne"}[typ]||typ;
}

function jsonResp(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function jsonpResp(cb, obj) {
  return cb
    ? ContentService.createTextOutput(cb+"("+JSON.stringify(obj)+")").setMimeType(ContentService.MimeType.JAVASCRIPT)
    : jsonResp(obj);
}

const OBIEKTY_TAB="_OBIEKTY";
const OBIEKTY_COLS=["obiekt","typ","modelCentrali","iloscCentral","lokalizacja","aktywny","uwagi"];

function getOrCreateObjSheet(ss) {
  let sh=ss.getSheetByName(OBIEKTY_TAB);
  if(!sh){
    sh=ss.insertSheet(OBIEKTY_TAB);
    sh.getRange(1,1,1,OBIEKTY_COLS.length).setValues([OBIEKTY_COLS])
      .setBackground("#37474f").setFontColor("#ffffff").setFontWeight("bold");
    sh.setFrozenRows(1); sh.setColumnWidths(1,OBIEKTY_COLS.length,180);
    ss.moveActiveSheet(ss.getNumSheets());
  }
  return sh;
}

function getAllObiekty(ss) {
  const sh=getOrCreateObjSheet(ss);
  const data=sh.getDataRange().getValues();
  if(data.length<2) return [];
  const result=[];
  for(let r=1;r<data.length;r++){
    const row=data[r]; if(!row[0]) continue;
    if(row[5]===false||String(row[5]).toLowerCase()==="nie") continue;
    result.push({obiekt:String(row[0]).trim(),typ:String(row[1]||"").trim(),
      modelCentrali:String(row[2]||"").trim(),iloscCentral:String(row[3]||"").trim(),
      lokalizacja:String(row[4]||"").trim(),uwagi:String(row[6]||"").trim()});
  }
  return result;
}

function saveObiekt(ss, obj) {
  const sh=getOrCreateObjSheet(ss);
  const data=sh.getDataRange().getValues();
  const name=String(obj.obiekt||"").trim().toLowerCase();
  for(let r=1;r<data.length;r++){
    if(String(data[r][0]).trim().toLowerCase()===name){
      sh.getRange(r+1,1,1,OBIEKTY_COLS.length).setValues([[
        obj.obiekt||data[r][0],obj.typ||data[r][1],obj.modelCentrali||data[r][2],
        obj.iloscCentral||data[r][3],obj.lokalizacja||data[r][4],"TAK",obj.uwagi||data[r][6]
      ]]);
      return;
    }
  }
  sh.appendRow([obj.obiekt,obj.typ||"",obj.modelCentrali||"",obj.iloscCentral||"1",obj.lokalizacja||"","TAK",obj.uwagi||""]);
  numerujObiekty();
}

// kolumna _OBIEKTY po nagłówku (bez względu na wielkość liter); create=true dopisuje nagłówek na końcu
function _objCol(sh,name,create){
  const lc=Math.max(1,sh.getLastColumn()), h=sh.getRange(1,1,1,lc).getValues()[0];
  for(let i=0;i<h.length;i++) if(String(h[i]||"").trim().toLowerCase()===name.toLowerCase()) return i+1;
  if(!create) return 0;
  const c=lc+1; sh.getRange(1,c).setValue(name).setBackground("#37474f").setFontColor("#ffffff").setFontWeight("bold"); return c;
}
// zapis nazwy/adresu oficjalnego w wierszu (r = numer wiersza arkusza); puste wartości nic nie zmieniają
function _objZapiszOf(sh,r,nazwaOf,adresOf){
  nazwaOf=String(nazwaOf||"").trim(); adresOf=String(adresOf||"").trim();
  if(nazwaOf) sh.getRange(r,_objCol(sh,"nazwaOficjalna",true)).setValue(nazwaOf);
  if(adresOf) sh.getRange(r,_objCol(sh,"adresOficjalny",true)).setValue(adresOf);
}

// lista wszystkich obiektów do generatora kodów QR (z kodem, także nieaktywne)
function qrObiekty(ss){
  const sh=getOrCreateObjSheet(ss), data=sh.getDataRange().getValues(), out=[];
  if(data.length<2) return out;
  const hdr=data[0].map(function(x){ return String(x||"").trim().toLowerCase(); });
  const iK=hdr.indexOf("kod"), iA=hdr.indexOf("adres"), iN=hdr.indexOf("nazwaoficjalna"), iO=hdr.indexOf("adresoficjalny");
  for(let r=1;r<data.length;r++){
    const row=data[r]; if(!String(row[0]||"").trim()) continue;
    out.push({kod:iK>=0?String(row[iK]||"").trim():"",obiekt:String(row[0]).trim(),typ:String(row[1]||"").trim(),
      aktywny:!(row[5]===false||String(row[5]).toLowerCase()==="nie"),
      adres:iA>=0?String(row[iA]||"").trim():"",nazwaOf:iN>=0?String(row[iN]||"").trim():"",adresOf:iO>=0?String(row[iO]||"").trim():""});
  }
  return out;
}
// zapis nazwy/adresu oficjalnego dla listy kodów (OBJ-001,OBJ-002,…)
function qrZapiszOf(ss,params){
  const sh=getOrCreateObjSheet(ss), data=sh.getDataRange().getValues();
  const hdr=data[0].map(function(x){ return String(x||"").trim().toLowerCase(); }), iK=hdr.indexOf("kod");
  if(iK<0) return {ok:0,powod:"brak_kolumny_kod"};
  const kody={}; String(params.kody||"").split(",").forEach(function(k){ k=k.trim().toUpperCase(); if(/^OBJ-\d+$/.test(k)) kody[k]=1; });
  const nz=String(params.nazwaOf||"").trim(), ad=String(params.adresOf||"").trim();
  if(!nz && !ad) return {ok:0,powod:"puste"};
  let n=0;
  for(let r=1;r<data.length;r++){
    const k=String(data[r][iK]||"").trim().toUpperCase();
    if(kody[k]){ _objZapiszOf(sh,r+1,nz,ad); n++; }
  }
  return {ok:1,zapisano:n};
}

function udostepnij(fileId) {
  try { DriveApp.getFileById(fileId).setSharing(DriveApp.Access.ANYONE_WITH_LINK,DriveApp.Permission.VIEW); } catch(e){}
}

// ═══ PATCH — wklej NA KONIEC istniejącego GAS (zastępuje rebuildHarmSheet) ═══

// Nadpisz rebuildHarmSheet — zawsze bierze świeże dane przez DriveApp
function rebuildHarmSheet(ss, sh) {
  if (!ss) ss = getSS();
  if (!sh) sh = getOrCreateHarmSheet(ss);

  sh.clearContents();
  sh.clearFormats();

  const today = new Date();
  const dow = today.getDay();
  const startMon = new Date(today);
  startMon.setDate(today.getDate() - (dow===0?6:dow-1) - 7*4); // 4 tygodnie wstecz (szybciej)

  sh.getRange(1,1,1,9).merge().setValue("📅 HARMONOGRAM Twoja Firma Sp. z o.o.")
    .setBackground("#b71c1c").setFontColor("#ffffff").setFontWeight("bold").setFontSize(13)
    .setHorizontalAlignment("center").setVerticalAlignment("middle");
  sh.setRowHeight(1,28);
  sh.setColumnWidth(1,16); sh.setColumnWidth(2,160);
  for (var c=3;c<=7;c++) sh.setColumnWidth(c,200);
  sh.setColumnWidth(8,140); sh.setColumnWidth(9,100);
  sh.setFrozenRows(1);

  // Zawsze świeże dane
  var wpisy = konfGet(ss, "planer_wpisy") || {};
  var kategorie = getKategorie(ss);
  
  // Jeśli brak kategorii w GAS — użyj domyślnych
  if (!kategorie || kategorie.length === 0) {
    kategorie = [
      {katId:"wolne",      katNaz:"WOLNE",              kolor:"#cccccc", noGodziny:true},
      {katId:"niewpisani", katNaz:"NIEWPISANI",          kolor:"#cccccc", noGodziny:true},
      {katId:"przeglady",  katNaz:"PRZEGLĄDY / SERWIS",  kolor:"#93c47d", noGodziny:false},
      {katId:"montaz",     katNaz:"MONTAŻ",              kolor:"#e69138", noGodziny:false},
      {katId:"inne",       katNaz:"INNE",                kolor:"#b7b7b7", noGodziny:true},
    ];
  }

  var DN = ["PONIEDZIAŁEK","WTOREK","ŚRODA","CZWARTEK","PIĄTEK"];
  var WEEKS = 20; // 4 wstecz + 16 do przodu
  var row = 2;

  for (var w=0; w<WEEKS; w++) {
    var pn = new Date(startMon); pn.setDate(startMon.getDate()+w*7);
    var monLabel = Utilities.formatDate(pn,"Europe/Warsaw","d MMMM yyyy").toUpperCase();

    sh.getRange(row,1,1,9).merge().setValue(monLabel)
      .setBackground("#2d2d44").setFontColor("#ffffff").setFontWeight("bold").setFontSize(9)
      .setHorizontalAlignment("center").setVerticalAlignment("middle");
    sh.setRowHeight(row,18);
    row++;

    sh.getRange(row,1,1,2).merge().setValue("KATEGORIA")
      .setBackground("#2d2d44").setFontColor("#ffffff").setFontWeight("bold").setFontSize(8)
      .setHorizontalAlignment("center");

    var days = [];
    for (var d=0; d<5; d++) {
      var dt = new Date(pn); dt.setDate(pn.getDate()+d);
      days.push(dt);
      var dk = Utilities.formatDate(dt,"Europe/Warsaw","yyyy-MM-dd");
      var isToday = dk === Utilities.formatDate(today,"Europe/Warsaw","yyyy-MM-dd");
      var cell = sh.getRange(row,COL_MON+d);
      cell.setValue(DN[d]+"\n"+Utilities.formatDate(dt,"Europe/Warsaw","dd.MM"))
        .setBackground(isToday?"#3d3d5c":"#2d2d44")
        .setFontColor(isToday?"#ff6b6b":"#ffffff").setFontWeight("bold")
        .setFontSize(8).setWrap(true).setHorizontalAlignment("center").setVerticalAlignment("middle");
      cell.setNote(dk);
    }
    sh.getRange(row,COL_H).setValue("OSOBY").setBackground("#2d2d44").setFontColor("#ffffff")
      .setFontWeight("bold").setFontSize(8).setHorizontalAlignment("center");
    sh.getRange(row,COL_I).setValue("GODZ.").setBackground("#2d2d44").setFontColor("#ffffff")
      .setFontWeight("bold").setFontSize(8).setHorizontalAlignment("center");
    sh.setRowHeight(row,20);
    row++;

    for (var k=0; k<kategorie.length; k++) {
      var kat = kategorie[k];
      sh.getRange(row,COL_KAT).setValue(kat.katNaz).setBackground(kat.kolor)
        .setFontWeight("bold").setFontSize(8).setWrap(true).setVerticalAlignment("top");
      sh.getRange(row,COL_KAT).setNote(kat.katId);

      var wszyOsoby = {}; var sumGodz = 0;
      for (var d2=0; d2<5; d2++) {
        var dk2 = Utilities.formatDate(days[d2],"Europe/Warsaw","yyyy-MM-dd");
        var dniWpisy = (wpisy[dk2]||[]).filter(function(wp){ return wp.katId===kat.katId; });
        var txt = dniWpisy.map(function(wp){
          var os = (wp.osoby||[]).join(", ");
          var ob = wp.obiekt||"";
          var g  = wp.godziny ? wp.godziny+"h" : "";
          return [os,ob,g].filter(Boolean).join(" · ");
        }).join("\n");
        var cell2 = sh.getRange(row,COL_MON+d2);
        cell2.setValue(txt).setFontSize(8).setWrap(true).setVerticalAlignment("top")
          .setBackground(d2%2===0?"#fafafa":"#ffffff");
        cell2.setNote(dk2+"|"+kat.katId);

        if (!kat.noGodziny) {
          dniWpisy.forEach(function(wp){
            (wp.osoby||[]).forEach(function(o){ wszyOsoby[o]=1; });
            if(wp.godziny&&wp.osoby) sumGodz += wp.godziny*wp.osoby.length;
          });
        }
      }
      if (!kat.noGodziny) {
        sh.getRange(row,COL_H).setValue(Object.keys(wszyOsoby).length||"").setFontSize(8).setHorizontalAlignment("center");
        sh.getRange(row,COL_I).setValue(sumGodz||"").setFontSize(8).setHorizontalAlignment("center");
      }
      row++;
    }

    sh.getRange(row,COL_KAT).setValue("UWAGI").setBackground("#f5f5f5")
      .setFontColor("#888888").setFontWeight("bold").setFontSize(7);
    sh.getRange(row,COL_MON,1,5).merge().setBackground("#f5f5f5").setFontSize(8);
    sh.setRowHeight(row,14); row++;
    sh.setRowHeight(row,4); row++;
  }
}

// Nadpisz refreshHarmSheet — przez getSS() nie getActiveSpreadsheet()
function refreshHarmSheet() {
  var ss = getSS();
  var sh = ss.getSheetByName(HARM_SHEET);
  if (!sh) { sh = ss.insertSheet(HARM_SHEET); sh.setTabColor("#b71c1c"); }
  rebuildHarmSheet(ss, sh);
}

// Nadpisz updateHarmDay — gdy nie znajdzie notatek rób pełny rebuild
function updateHarmDay(ss, dzien, allWpisy) {
  var sh = ss.getSheetByName(HARM_SHEET);
  if (!sh) { rebuildHarmSheet(ss, null); return; }
  var lastRow = sh.getLastRow();
  if (lastRow < 3) { rebuildHarmSheet(ss, sh); return; }

  var notes = sh.getRange(2,COL_MON,lastRow-1,5).getNotes();
  var updated = false;
  for (var r=0; r<notes.length; r++) {
    for (var d=0; d<5; d++) {
      var note = notes[r][d];
      if (!note||!note.includes("|")) continue;
      var parts = note.split("|");
      var dk = parts[0], katId = parts[1];
      if (dk !== dzien) continue;
      var dniWpisy = (allWpisy[dk]||[]).filter(function(wp){ return wp.katId===katId; });
      var txt = dniWpisy.map(function(wp){
        var os = (wp.osoby||[]).join(", ");
        var ob = wp.obiekt||"";
        var g  = wp.godziny ? wp.godziny+"h" : "";
        return [os,ob,g].filter(Boolean).join(" · ");
      }).join("\n");
      sh.getRange(r+2,COL_MON+d).setValue(txt);
      updated = true;
    }
  }
  // Brak notatek = arkusz bez kategorii = przebuduj
  if (!updated) rebuildHarmSheet(ss, sh);
}


// ╔══════════════════════════════════════════════════════════════════╗
// ║  ZGŁOSZENIA AWARII — moduł v8                                    ║
// ╚══════════════════════════════════════════════════════════════════╝

const ZGLOSZENIA_TAB    = '_ZGŁOSZENIA';
const EMAIL_POWIADOMIEN = 'kontakt@twojafirma.pl';

// ════════════════════════════════════════════════════
// WERYFIKACJA KODU OBIEKTU
// ════════════════════════════════════════════════════
function verifyKodObiektu(kod, callback) {
  try {
    const ss = getSS();
    const sh = ss.getSheetByName(OBIEKTY_TAB);
    if (!sh) return jsonpResp(callback, {ok:false, error:'Brak zakładki _OBIEKTY'});
    const data = sh.getDataRange().getValues();
    if (data.length < 2) return jsonpResp(callback, {ok:false, error:'Brak danych w _OBIEKTY'});
    const headers  = data[0].map(h => String(h).toLowerCase().trim());
    const iKod     = headers.indexOf('kod');
    const iNazwa   = headers.indexOf('obiekt');
    const iAdres   = headers.indexOf('adres');
    const iAktywny = headers.indexOf('aktywny');
    if (iKod === -1) return jsonpResp(callback, {ok:false, error:'Brak kolumny "kod" w _OBIEKTY'});
    const kodSzukany = String(kod).trim().toUpperCase();
    for (let r = 1; r < data.length; r++) {
      const row    = data[r];
      const kodRow = String(row[iKod] || '').trim().toUpperCase();
      if (kodRow !== kodSzukany) continue;
      if (iAktywny >= 0) {
        const akt = String(row[iAktywny] || 'TAK').toLowerCase();
        if (akt === 'nie' || akt === 'false') return jsonpResp(callback, {ok:false, error:'Obiekt nieaktywny'});
      }
      return jsonpResp(callback, {
        ok: true,
        obiekt: {
          kod:   kodSzukany,
          nazwa: iNazwa >= 0 ? String(row[iNazwa] || '').trim() : kodSzukany,
          adres: iAdres >= 0 ? String(row[iAdres] || '').trim() : '',
        }
      });
    }
    return jsonpResp(callback, {ok:false});
  } catch(err) {
    Logger.log('verifyKodObiektu error: ' + err);
    return jsonpResp(callback, {ok:false, error:err.toString()});
  }
}

// ════════════════════════════════════════════════════
// ZAKŁADKA _ZGŁOSZENIA
// ════════════════════════════════════════════════════
function getOrCreateZgloszeniaSheet(ss) {
  let sh = ss.getSheetByName(ZGLOSZENIA_TAB);
  if (!sh) {
    sh = ss.insertSheet(ZGLOSZENIA_TAB);
    sh.setTabColor('#D72B2B');
    const headers = ['Ticket','Data zgłoszenia','Kod obiektu','Obiekt','Adres',
      'Instalacja','Priorytet','Opis awarii','Zgłaszający','Telefon','Liczba zdjęć','Status'];
    sh.getRange(1,1,1,headers.length).setValues([headers])
      .setBackground('#b71c1c').setFontColor('#ffffff').setFontWeight('bold');
    sh.setFrozenRows(1);
    [100,160,110,200,220,90,80,350,160,130,80,90].forEach((w,i)=>{
      try { sh.setColumnWidth(i+1,w); } catch(e) {}
    });
  }
  return sh;
}

// ════════════════════════════════════════════════════
// ZAPIS ZGŁOSZENIA
// ════════════════════════════════════════════════════
function zapiszZgloszenie(ss, payload) {
  const sh = getOrCreateZgloszeniaSheet(ss);
  const prioLabel = payload.priorytet === 'high' ? '🔴 Pilne'
                  : payload.priorytet === 'med'  ? '🟡 Średni' : '🟢 Niski';
  const dataFormatted = Utilities.formatDate(
    new Date(payload.dataZgloszenia || new Date()), 'Europe/Warsaw', 'dd.MM.yyyy HH:mm');
  sh.appendRow([
    payload.ticket,
    dataFormatted,
    payload.kod      || '-',
    payload.obiekt   ? (payload.obiekt.nazwa || '-') : '-',
    payload.obiekt   ? (payload.obiekt.adres || '-') : '-',
    payload.instalacja   || '-',
    prioLabel,
    payload.opis         || '-',
    payload['zgłaszający'] || payload.zglaszajacy || '-',
    payload.telefon      || '-',
    (payload.zdjecia || []).length,
    'Nowe'
  ]);
  const rowNum = sh.getLastRow();
  const bg = payload.priorytet === 'high' ? '#ffebee'
           : payload.priorytet === 'med'  ? '#fff8e1' : '#e8f5e9';
  sh.getRange(rowNum,1,1,12).setBackground(bg).setFontSize(10).setVerticalAlignment('middle');
  sh.getRange(rowNum,7).setFontWeight('bold');
}

// ════════════════════════════════════════════════════
// EMAIL POWIADOMIENIE (zdjęcia jako załączniki)
// ════════════════════════════════════════════════════
function wyslijEmailZgloszenie(payload) {
  try {
    const prioEmoji = payload.priorytet === 'high' ? '🔴 PILNE'
                    : payload.priorytet === 'med'  ? '🟡 Średni' : '🟢 Niski';
    const zglaszajacy = payload['zgłaszający'] || payload.zglaszajacy || '-';
    const dataStr = Utilities.formatDate(
      new Date(payload.dataZgloszenia || new Date()), 'Europe/Warsaw', 'dd.MM.yyyy HH:mm');

    // Buduj załączniki z base64
    const attachments = [];
    (payload.zdjecia || []).forEach((zdj, i) => {
      try {
        const base64 = zdj.data.replace(/^data:image\/\w+;base64,/, '');
        const blob = Utilities.newBlob(
          Utilities.base64Decode(base64),
          'image/jpeg',
          zdj.name || ('zdjecie_' + (i+1) + '.jpg')
        );
        attachments.push(blob);
      } catch(e) {
        Logger.log('Błąd załącznika ' + i + ': ' + e);
      }
    });

    const zdjeciaInfo = attachments.length
      ? `${attachments.length} zdjęcie/a w załączniku`
      : 'Brak zdjęć';

    const htmlBody = `
<div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto">
  <div style="background:#D72B2B;color:#fff;padding:18px 24px;border-radius:8px 8px 0 0">
    <h2 style="margin:0;font-size:20px">🔥 Nowe zgłoszenie awarii</h2>
    <div style="opacity:0.85;font-size:13px;margin-top:4px">${payload.ticket} · ${dataStr}</div>
  </div>
  <div style="background:#f9f9f9;border:1px solid #ddd;border-top:none;border-radius:0 0 8px 8px;padding:20px 24px">
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      <tr><td style="padding:7px 0;color:#666;width:150px">Obiekt:</td>
          <td><strong>${payload.obiekt ? payload.obiekt.nazwa : '-'}</strong></td></tr>
      <tr style="background:#f2f2f2"><td style="padding:7px 4px;color:#666">Adres:</td>
          <td>${payload.obiekt ? payload.obiekt.adres : '-'}</td></tr>
      <tr><td style="padding:7px 0;color:#666">Kod obiektu:</td>
          <td><strong>${payload.kod}</strong></td></tr>
      <tr style="background:#f2f2f2"><td style="padding:7px 4px;color:#666">Instalacja:</td>
          <td>${payload.instalacja || '-'}</td></tr>
      <tr><td style="padding:7px 0;color:#666">Priorytet:</td>
          <td><strong>${prioEmoji}</strong></td></tr>
      <tr style="background:#f2f2f2"><td style="padding:7px 4px;color:#666">Zgłaszający:</td>
          <td>${zglaszajacy}</td></tr>
      <tr><td style="padding:7px 0;color:#666">Telefon:</td>
          <td><a href="tel:${payload.telefon}" style="color:#D72B2B">${payload.telefon || '-'}</a></td></tr>
      <tr style="background:#f2f2f2"><td style="padding:7px 4px;color:#666">Zdjęcia:</td>
          <td>${zdjeciaInfo}</td></tr>
    </table>
    <div style="margin-top:16px;padding:14px;background:#fff;border-left:4px solid #D72B2B;border-radius:4px">
      <div style="color:#999;font-size:11px;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px">Opis awarii</div>
      <div style="font-size:14px;line-height:1.6">${String(payload.opis||'-').replace(/\n/g,'<br>')}</div>
    </div>
    <div style="margin-top:20px;font-size:12px;color:#999;border-top:1px solid #eee;padding-top:12px">
      Numer zgłoszenia: <strong>${payload.ticket}</strong> · Twoja Firma Sp. z o.o. System Zgłoszeń
    </div>
  </div>
</div>`;

    MailApp.sendEmail({
      to:          EMAIL_POWIADOMIEN,
      subject:     `[${prioEmoji}] ${payload.ticket} — ${payload.obiekt ? payload.obiekt.nazwa : payload.kod}`,
      htmlBody:    htmlBody,
      attachments: attachments
    });
  } catch(err) {
    Logger.log('wyslijEmailZgloszenie error: ' + err);
  }
}

// ════════════════════════════════════════════════════
// GŁÓWNA FUNKCJA POST
// ════════════════════════════════════════════════════
function handleNewZgloszenie(payload) {
  try {
    const ss = getSS();
    zapiszZgloszenie(ss, payload);
    wyslijEmailZgloszenie(payload);
    return jsonResp({ok:true, ticket: payload.ticket});
  } catch(err) {
    Logger.log('handleNewZgloszenie error: ' + err);
    return jsonResp({ok:false, error: err.toString()});
  }
}

// ════════════════════════════════════════════════════
// POBIERANIE ZGŁOSZEŃ
// ════════════════════════════════════════════════════
function getZgloszenia(ss) {
  const sh = ss.getSheetByName(ZGLOSZENIA_TAB);
  if (!sh) return [];
  const data = sh.getDataRange().getValues();
  if (data.length < 2) return [];
  const result = [];
  for (let r = 1; r < data.length; r++) {
    const row = data[r]; if (!row[0]) continue;
    result.push({
      ticket:      String(row[0]  || ''),
      data:        String(row[1]  || ''),
      kod:         String(row[2]  || ''),
      obiekt:      String(row[3]  || ''),
      adres:       String(row[4]  || ''),
      instalacja:  String(row[5]  || ''),
      priorytet:   String(row[6]  || ''),
      opis:        String(row[7]  || ''),
      zglaszajacy: String(row[8]  || ''),
      telefon:     String(row[9]  || ''),
      zdjecia:     Number(row[10] || 0),
      status:      String(row[11] || 'Nowe'),
    });
  }
  return result.reverse();
}

// ════════════════════════════════════════════════════
// ZMIANA STATUSU ZGŁOSZENIA
// ════════════════════════════════════════════════════
function updateZgloszenieStatus(ss, ticket, status) {
  const sh = ss.getSheetByName(ZGLOSZENIA_TAB);
  if (!sh) return;
  const data = sh.getDataRange().getValues();
  for (let r = 1; r < data.length; r++) {
    if (String(data[r][0]) === ticket) {
      sh.getRange(r+1, 12).setValue(status);
      const bg = status === 'Zamknięte'    ? '#e8f5e9'
               : status === 'W realizacji' ? '#fff8e1' : '#ffebee';
      sh.getRange(r+1, 12).setBackground(bg);
      return;
    }
  }
}

// ════════════════════════════════════════════════════
// AUTONUMEROWANIE OBIEKTÓW
// Uruchom ręcznie raz z edytora GAS: numerujObiekty()
// ════════════════════════════════════════════════════
function numerujObiekty() {
  const ss = getSS();
  const sh = ss.getSheetByName(OBIEKTY_TAB);
  if (!sh) { Logger.log('Brak zakładki _OBIEKTY'); return; }
  const data = sh.getDataRange().getValues();
  if (data.length < 2) return;
  const headers = data[0];
  if (!headers[7] || String(headers[7]).toLowerCase() !== 'kod') {
    sh.getRange(1,8).setValue('kod').setBackground('#37474f').setFontColor('#ffffff').setFontWeight('bold');
  }
  if (!headers[8] || String(headers[8]).toLowerCase() !== 'adres') {
    sh.getRange(1,9).setValue('adres').setBackground('#37474f').setFontColor('#ffffff').setFontWeight('bold');
  }
  const uzyte = new Set();
  for (let r = 1; r < data.length; r++) {
    const kod = String(data[r][7] || '').trim();
    if (/^OBJ-\d+$/.test(kod)) uzyte.add(parseInt(kod.replace('OBJ-',''), 10));
  }
  function nastepnyNumer() {
    let n = 1; while (uzyte.has(n)) n++; uzyte.add(n); return n;
  }
  for (let r = 1; r < data.length; r++) {
    const row   = data[r];
    const nazwa = String(row[0] || '').trim();
    if (!nazwa) continue;
    const kodAkt = String(row[7] || '').trim();
    const adrAkt = String(row[8] || '').trim();
    if (!kodAkt || !/^OBJ-\d+$/.test(kodAkt)) {
      const nowyKod = 'OBJ-' + String(nastepnyNumer()).padStart(3,'0');
      sh.getRange(r+1,8).setValue(nowyKod).setFontWeight('bold').setFontColor('#D72B2B');
    }
    if (!adrAkt) {
      sh.getRange(r+1,9).setValue(nazwa).setFontColor('#333333');
    }
  }
  Logger.log('Numerowanie zakończone. Wierszy: ' + (data.length-1));
}

// ════════════════════════════════════════════════════
// NAPRAWA KOLUMNY "Uwagi dla inwestora" — uruchom raz
// ════════════════════════════════════════════════════
function naprawKolumneUwagi() {
  const ss = getSS();
  const sheets = ss.getSheets();
  const SKIP = ["_KONFIGURACJA","_OBIEKTY","📅 Harmonogram","💨 DSG","Gaśnice","Hydranty"];
  let raport = [];

  sheets.forEach(function(sheet) {
    const name = sheet.getName();
    if (SKIP.some(s => name.includes(s)) || name.startsWith("_")) return;
    if (!TYP_MAP[name] && name !== "⚡ Awaryjne" && name !== "awaryjny") return;

    const lastCol = sheet.getLastColumn();
    if (lastCol < 18) return;

    const headerRow = sheet.getRange(3, 1, 1, Math.min(lastCol, 30)).getValues()[0];

    // Szukaj "Adnotacje biuro"
    const adnIdx = headerRow.findIndex(h => String(h).trim() === "Adnotacje biuro");
    if (adnIdx < 0) { raport.push(name + ": brak 'Adnotacje biuro' — pominięto"); return; }

    const nextVal = String(headerRow[adnIdx + 1] || "").trim();
    if (nextVal === "Uwagi dla inwestora") {
      raport.push(name + ": ✅ już ma kolumnę");
      return;
    }

    // Wstaw kolumnę zaraz po "Adnotacje biuro" (adnIdx jest 0-based, Sheets 1-based)
    const insertAt = adnIdx + 2;
    sheet.insertColumnBefore(insertAt);
    sheet.getRange(3, insertAt)
      .setValue("Uwagi dla inwestora")
      .setFontWeight("bold").setFontSize(9).setWrap(true)
      .setBackground("#eceff1").setFontColor("#263238");
    try {
      sheet.getRange(1, insertAt).setBackground("#37474f").setFontColor("#ffffff");
      sheet.getRange(2, insertAt).setBackground("#546e7a").setFontColor("#ffffff");
    } catch(e) {}
    sheet.setColumnWidth(insertAt, 200);
    raport.push(name + ": ✅ dodano kolumnę na pozycji " + insertAt);
  });

  const msg = raport.join("\n");
  Logger.log(msg);
  SpreadsheetApp.getUi().alert("Naprawa kolumn:\n\n" + msg);
}

// ════════════════════════════════════════════════════
// PRZEBUDUJ WSZYSTKIE NAGŁÓWKI — uruchom raz
// Naprawia kolejność kolumn base we wszystkich zakładkach
// ════════════════════════════════════════════════════
function przebudujNaglowki() {
  const ss = getSS();
  const sheets = ss.getSheets();
  const SKIP = ["_KONFIGURACJA","_OBIEKTY","📅 Harmonogram","💨 DSG","Gaśnice","Hydranty"];
  let raport = [];

  sheets.forEach(function(sheet) {
    const name = sheet.getName();
    if (SKIP.some(s => name.includes(s)) || name.startsWith("_")) return;
    if (!TYP_MAP[name] && name !== "⚡ Awaryjne") return;

    const typ = TYP_MAP[name] || "Inne";
    const items = (name === "⚡ Awaryjne") ? [] : (CHECKLISTS[typ] || CHECKLISTS["Inne"] || []);
    const lastCol = sheet.getLastColumn();
    const lastRow = sheet.getLastRow();

    // Sprawdź czy nagłówki się zgadzają — weryfikuj wiersz 3
    if (lastRow < 3) { raport.push(name + ": pusta — pominięto"); return; }

    const currentHeaders = sheet.getRange(3, 1, 1, Math.min(lastCol, BASE_COLS.length + 2)).getValues()[0];

    // Szukaj "Adnotacje biuro" i "Uwagi dla inwestora"
    const adnIdx = currentHeaders.findIndex(h => String(h).trim() === "Adnotacje biuro");
    const uwagiIdx = currentHeaders.findIndex(h => String(h).trim() === "Uwagi dla inwestora");

    if (adnIdx < 0) { raport.push(name + ": brak 'Adnotacje biuro' — pominięto"); return; }

    if (uwagiIdx < 0) {
      // Brak kolumny — wstaw ją
      const insertAt = adnIdx + 2;
      sheet.insertColumnBefore(insertAt);
      sheet.getRange(3, insertAt).setValue("Uwagi dla inwestora")
        .setFontWeight("bold").setFontSize(9).setWrap(true)
        .setBackground("#eceff1").setFontColor("#263238");
      try {
        sheet.getRange(1, insertAt).setBackground("#37474f").setFontColor("#ffffff");
        sheet.getRange(2, insertAt).setBackground("#546e7a").setFontColor("#ffffff");
      } catch(e) {}
      sheet.setColumnWidth(insertAt, 200);
      raport.push(name + ": ✅ wstawiono 'Uwagi dla inwestora' na pozycji " + insertAt);
    } else if (uwagiIdx !== adnIdx + 1) {
      raport.push(name + ": ⚠️ 'Uwagi dla inwestora' jest na złej pozycji (" + (uwagiIdx+1) + " zamiast " + (adnIdx+2) + ")");
    } else {
      raport.push(name + ": ✅ OK");
    }
  });

  const msg = raport.join("\n");
  Logger.log(msg);
  SpreadsheetApp.getUi().alert("Wynik przebudowy nagłówków:\n\n" + msg);
}

// ════════════════════════════════════════════════════
// EDYCJA PROTOKOŁU W SHEETS
// ════════════════════════════════════════════════════
function edytujProtokolWSheet(ss, payload) {
  try {
    const { id, obiekt, typ, data, zmiany, historia } = payload;
    if (!id || !obiekt) return { ok: 0, err: "Brak id/obiekt" };

    // Znajdź zakładkę
    const sheets = ss.getSheets();
    let znaleziono = false;

    for (let si = 0; si < sheets.length; si++) {
      const sheet = sheets[si];
      const name = sheet.getName();
      if (name.startsWith("_") || name.includes("Harmonogram")) continue;
      if (name==="💨 DSG" || _tabSheetNames().indexOf(name)>=0) continue;   // inny układ kolumn — nie ruszać

      const lastRow = sheet.getLastRow();
      if (lastRow < 4) continue;
      const dataRange = sheet.getRange(3, 1, lastRow - 2, sheet.getLastColumn()).getValues();

      for (let r = 1; r < dataRange.length; r++) {
        const row = dataRange[r];
        // Sprawdź czy wiersz pasuje po dacie + obiekcie
        const rowData = row[0] ? (row[0] instanceof Date
          ? Utilities.formatDate(row[0], "Europe/Warsaw", "yyyy-MM-dd")
          : String(row[0]).substring(0, 10)) : "";
        const rowObiekt = String(row[2] || "").trim().toLowerCase();

        if (rowData !== data || rowObiekt !== obiekt.trim().toLowerCase()) continue;

        // Znaleziono wiersz — zaktualizuj pola
        const sheetRow = r + 3; // offset: header(3) + r(0-based)
        const fieldMap = {
          obiekt: 3, wynik: 6, modelCentrali: 8,
          lokalizacjaCentral: 10, usterki: 14, zalecenia: 15,
          nieprawidlowosci: 16, zalecenieNieprawidl: 17,
          infoKolejnySerwis: 18, adnotacjeBiuro: 19
        };

        // Sprawdź offset dla uwagiInwestora (może być 19 lub 20 zależnie od wersji arkusza)
        const headerRow = sheet.getRange(3, 1, 1, Math.min(sheet.getLastColumn(), 26)).getValues()[0];
        const uwagiIdx = headerRow.findIndex(h => String(h).trim() === "Uwagi dla inwestora");
        if (uwagiIdx >= 0) fieldMap.uwagiInwestora = uwagiIdx + 1;

        Object.keys(zmiany).forEach(function(key) {
          if (fieldMap[key]) {
            sheet.getRange(sheetRow, fieldMap[key]).setValue(zmiany[key] || "-");
          }
        });

        // Dopisz historię zmian do kolumny "Adnotacje biuro" lub specjalnej notatki
        if (historia) {
          const adnIdx = headerRow.findIndex(h => String(h).trim() === "Adnotacje biuro");
          if (adnIdx >= 0) {
            const cell = sheet.getRange(sheetRow, adnIdx + 1);
            const obecna = String(cell.getValue() || "");
            const wpis = "[" + historia.kiedy + " · " + historia.kto + "] " + historia.opis;
            // Dopisz historię jako notatkę komórki (nie nadpisuj wartości)
            const notatkaDotychczas = cell.getNote() || "";
            cell.setNote((notatkaDotychczas ? notatkaDotychczas + "\n" : "") + wpis);
          }
        }

        znaleziono = true;
        Logger.log("Zaktualizowano protokół: " + obiekt + " " + data + " w " + name);
        break;
      }
      if (znaleziono) break;
    }

    return { ok: znaleziono ? 1 : 0, msg: znaleziono ? "Zaktualizowano" : "Nie znaleziono wiersza" };
  } catch(err) {
    Logger.log("edytujProtokolWSheet error: " + err);
    return { ok: 0, err: err.toString() };
  }
}

// ════════════════════════════════════════════════════
// NAPRAWA KOLUMN v2 — uruchom: naprawKolumnyV2()
// ════════════════════════════════════════════════════
function naprawKolumnyV2() {
  const ss = getSS();
  const sheets = ss.getSheets();
  const SKIP = ["_KONFIGURACJA","_OBIEKTY","Harmonogram","DSG","Gaśnice","Hydranty"];
  const raport = [];

  sheets.forEach(function(sheet) {
    const name = sheet.getName();
    if (SKIP.some(function(s){ return name.includes(s); }) || name.startsWith("_")) return;
    if (!TYP_MAP[name] && name !== "⚡ Awaryjne" && name !== "awaryjny") return;

    const lastCol = sheet.getLastColumn();
    const lastRow = sheet.getLastRow();
    if (lastRow < 3 || lastCol < 15) { raport.push(name + ": za mało — pominięto"); return; }

    const headers = sheet.getRange(3, 1, 1, Math.min(lastCol, 30)).getValues()[0].map(function(h){ return String(h).trim(); });
    const adnIdx = headers.indexOf("Adnotacje biuro");
    const uwagiIdx = headers.indexOf("Uwagi dla inwestora");

    if (adnIdx < 0) { raport.push(name + ": brak 'Adnotacje biuro'"); return; }

    const oczekiwanyIdx = adnIdx + 1;

    if (uwagiIdx < 0) {
      sheet.insertColumnBefore(oczekiwanyIdx + 1);
      _ustawNaglowekUwagi(sheet, oczekiwanyIdx + 1);
      raport.push(name + ": wstawiono kolumnę na poz. " + (oczekiwanyIdx+1));
    } else if (uwagiIdx === oczekiwanyIdx) {
      raport.push(name + ": OK (poz. " + (uwagiIdx+1) + ")");
    } else {
      // Przesuń kolumnę
      const zlaKol = uwagiIdx + 1;
      const dobraKol = oczekiwanyIdx + 1;
      const dataRows = lastRow - 3;
      var daneVals = [];
      if (dataRows > 0) daneVals = sheet.getRange(4, zlaKol, dataRows, 1).getValues();
      sheet.insertColumnBefore(dobraKol);
      _ustawNaglowekUwagi(sheet, dobraKol);
      if (dataRows > 0 && daneVals.length) sheet.getRange(4, dobraKol, dataRows, 1).setValues(daneVals);
      const delPos = zlaKol >= dobraKol ? zlaKol + 1 : zlaKol;
      sheet.deleteColumn(delPos);
      raport.push(name + ": przeniesiono z " + zlaKol + " na " + dobraKol);
    }
  });

  Logger.log("=== naprawKolumnyV2 ===\n" + raport.join("\n"));
}

function _ustawNaglowekUwagi(sheet, col1) {
  sheet.getRange(3, col1).setValue("Uwagi dla inwestora")
    .setFontWeight("bold").setFontSize(9).setWrap(true)
    .setBackground("#eceff1").setFontColor("#263238");
  try { sheet.getRange(1,col1).setBackground("#37474f").setFontColor("#fff"); } catch(e){}
  try { sheet.getRange(2,col1).setBackground("#546e7a").setFontColor("#fff"); } catch(e){}
  sheet.setColumnWidth(col1, 200);
}

// ════════════════════════════════════════════════════
// USUŃ ŚMIECIOWE KOLUMNY — uruchom: usunSmiecioweKolumny()
// ════════════════════════════════════════════════════
function usunSmiecioweKolumny() {
  const ss = getSS();
  const sheets = ss.getSheets();
  const SKIP = ["_KONFIGURACJA","_OBIEKTY","Harmonogram","DSG","Gaśnice","Hydranty"];
  const raport = [];

  sheets.forEach(function(sheet) {
    const name = sheet.getName();
    if (SKIP.some(function(s){ return name.includes(s); }) || name.startsWith("_")) return;
    if (!TYP_MAP[name] && name !== "⚡ Awaryjne" && name !== "awaryjny") return;

    let usunieto = 0;
    for (var proba = 0; proba < 50; proba++) {
      const lastCol = sheet.getLastColumn();
      const headers = sheet.getRange(3,1,1,lastCol).getValues()[0];
      let znaleziony = -1;
      for (var i = 0; i < headers.length; i++) {
        const h = String(headers[i]).trim().toLowerCase();
        if (h.indexOf("stare awaryjne") === 0) { znaleziony = i; break; }
      }
      if (znaleziony < 0) break;
      sheet.deleteColumn(znaleziony + 1);
      usunieto++;
    }
    raport.push(name + ": usunięto " + usunieto + " śmieciowych kolumn");
  });

  Logger.log("=== usunSmiecioweKolumny ===\n" + raport.join("\n"));
}

// ════════════════════════════════════════════════════
// DIAGNOZA NAGŁÓWKÓW — uruchom: diagnozaNaglowkow()
// ════════════════════════════════════════════════════
function diagnozaNaglowkow() {
  const ss = getSS();
  const sheets = ss.getSheets();
  const SKIP = ["_KONFIGURACJA","_OBIEKTY","Harmonogram","DSG","Gaśnice","Hydranty"];

  sheets.forEach(function(sheet) {
    const name = sheet.getName();
    if (SKIP.some(function(s){ return name.includes(s); }) || name.startsWith("_")) return;
    const lastCol = sheet.getLastColumn();
    if (lastCol < 3) return;
    const headers = sheet.getRange(3,1,1,Math.min(lastCol,35)).getValues()[0];
    const indexed = headers.map(function(h,i){
      const col = i < 26 ? String.fromCharCode(65+i) : 'A'+String.fromCharCode(65+i-26);
      return col+'['+(i+1)+']='+String(h).trim();
    }).join(' | ');
    Logger.log(name + ':\n' + indexed + '\n');
  });
  Logger.log('GOTOWE');
}

// ════════════════════════════════════════════════════
// WERYFIKACJA STRUKTURY ARKUSZA przed zapisem
// Upewnia się że kolumny BASE_COLS są we właściwej kolejności
// ════════════════════════════════════════════════════
function _weryfikujStrukture(sheet) {
  try {
    const lastCol = sheet.getLastColumn();
    if (lastCol < 5) return; // nowy arkusz — buildHeader się nim zajmie

    const headers = sheet.getRange(3, 1, 1, Math.min(lastCol, BASE_COLS.length + 5)).getValues()[0]
      .map(function(h){ return String(h).trim(); });

    // Sprawdź każdą kolumnę z BASE_COLS
    for (var ei = 0; ei < BASE_COLS.length; ei++) {
      const exp = BASE_COLS[ei];
      const freshHeaders = sheet.getRange(3, 1, 1, sheet.getLastColumn()).getValues()[0]
        .map(function(h){ return String(h).trim(); });
      const currentPos = freshHeaders.indexOf(exp); // 0-based

      if (currentPos < 0) {
        // Brakuje kolumny — wstaw na właściwej pozycji
        const insertAt = ei + 1; // 1-based
        sheet.insertColumnBefore(insertAt);
        const cell = sheet.getRange(3, insertAt);
        cell.setValue(exp).setFontWeight("bold").setFontSize(9).setWrap(true)
          .setBackground("#eceff1").setFontColor("#263238");
        try { sheet.getRange(1,insertAt).setBackground("#37474f").setFontColor("#fff"); } catch(e){}
        try { sheet.getRange(2,insertAt).setBackground("#546e7a").setFontColor("#fff"); } catch(e){}
        Logger.log("_weryfikujStrukture: wstawiono '" + exp + "' na poz. " + insertAt + " w " + sheet.getName());
      } else if (currentPos !== ei) {
        // Kolumna jest ale na złym miejscu — przesuń
        const zlaKol = currentPos + 1; // 1-based
        const dobraKol = ei + 1;       // 1-based
        const dataRows = sheet.getLastRow() - 3;
        var dane = [];
        if (dataRows > 0) dane = sheet.getRange(4, zlaKol, dataRows, 1).getValues();
        sheet.insertColumnBefore(dobraKol);
        sheet.getRange(3, dobraKol).setValue(exp).setFontWeight("bold").setFontSize(9)
          .setWrap(true).setBackground("#eceff1").setFontColor("#263238");
        if (dataRows > 0 && dane.length) sheet.getRange(4, dobraKol, dataRows, 1).setValues(dane);
        const delPos = zlaKol >= dobraKol ? zlaKol + 1 : zlaKol;
        sheet.deleteColumn(delPos);
        Logger.log("_weryfikujStrukture: przesunięto '" + exp + "' z " + zlaKol + " na " + dobraKol + " w " + sheet.getName());
      }
    }
  } catch(err) {
    Logger.log("_weryfikujStrukture error: " + err);
  }
}

// ════════════════════════════════════════════════════
// NAPRAW PRZESUNIĘCIE — uruchom: naprawPrzesuniecie()
// Usuwa dodatkową pustą kolumnę która powstała przez _weryfikujStrukture
// Sprawdza czy między "Wysłano" a checklistą nie ma pustej/nadmiarowej kolumny
// ════════════════════════════════════════════════════
function naprawPrzesuniecie() {
  const ss = getSS();
  const sheets = ss.getSheets();
  const SKIP = ["_KONFIGURACJA","_OBIEKTY","Harmonogram","DSG","Gaśnice","Hydranty"];
  const raport = [];

  sheets.forEach(function(sheet) {
    const name = sheet.getName();
    if (SKIP.some(function(s){ return name.includes(s); }) || name.startsWith("_")) return;
    if (!TYP_MAP[name] && name !== "⚡ Awaryjne" && name !== "awaryjny") return;

    const lastCol = sheet.getLastColumn();
    if (lastCol < 20) return;

    const headers = sheet.getRange(3, 1, 1, Math.min(lastCol, 30)).getValues()[0]
      .map(function(h){ return String(h).trim(); });

    // Znajdź "Wysłano"
    const wysIdx = headers.indexOf("Wysłano"); // 0-based
    if (wysIdx < 0) { raport.push(name + ": brak Wysłano"); return; }

    // Sprawdź czy kolumna po "Wysłano" jest pusta lub duplikat
    const afterWys = headers[wysIdx + 1] || "";

    // Oczekiwana pozycja "Wysłano" = BASE_COLS.length - 1 = 23 (0-based)
    const oczekiwanyWys = BASE_COLS.length - 1;

    if (wysIdx === oczekiwanyWys) {
      raport.push(name + ": ✅ OK");
      return;
    }

    if (wysIdx > oczekiwanyWys) {
      // Za dużo kolumn przed checklistą — znajdź i usuń puste/nadmiarowe
      const nadmiar = wysIdx - oczekiwanyWys;
      raport.push(name + ": nadmiar " + nadmiar + " kolumn przed Wysłano");

      // Szukaj pustych kolumn w obszarze base
      for (var proba = 0; proba < nadmiar; proba++) {
        const freshH = sheet.getRange(3, 1, 1, sheet.getLastColumn()).getValues()[0]
          .map(function(h){ return String(h).trim(); });
        // Szukaj kolumny która nie jest w BASE_COLS ani nie jest checklistą
        let znaleziona = -1;
        for (var i = 0; i < BASE_COLS.length + 2 && i < freshH.length; i++) {
          const h = freshH[i];
          if (!h || BASE_COLS.indexOf(h) < 0) {
            // Sprawdź czy to nie jest kolumna checklisty (po "Wysłano")
            const wysPos = freshH.indexOf("Wysłano");
            if (i < wysPos) {
              znaleziona = i;
              break;
            }
          }
        }
        if (znaleziona >= 0) {
          sheet.deleteColumn(znaleziona + 1);
          raport.push(name + ": usunięto pustą kolumnę na poz. " + (znaleziona + 1));
        }
      }
    }
  });

  Logger.log("=== naprawPrzesuniecie ===\n" + raport.join("\n"));
  Logger.log("GOTOWE");
}

// ════════════════════════════════════════════════════
// PEŁNA NAPRAWA STRUKTURY — uruchom: naprawStrukture()
// Gwarantuje że każda zakładka ma DOKŁADNIE:
// A-X = 24 kolumny BASE_COLS (po nazwach, nie pozycjach)
// Y+ = checklist (nieruszona)
// ════════════════════════════════════════════════════
function naprawStrukture() {
  const ss = getSS();
  const sheets = ss.getSheets();
  const SKIP = ["_KONFIGURACJA","_OBIEKTY","Harmonogram","DSG","Gaśnice","Hydranty"];
  const raport = [];

  sheets.forEach(function(sheet) {
    const name = sheet.getName();
    if (SKIP.some(function(s){ return name.includes(s); }) || name.startsWith("_")) return;
    if (!TYP_MAP[name] && name !== "⚡ Awaryjne" && name !== "awaryjny") return;

    const lastRow = sheet.getLastRow();
    if (lastRow < 3) { raport.push(name + ": pusta"); return; }

    const changes = [];

    // Dla starej zakładki "awaryjny" — sprawdź czy ma "Uwagi dla inwestora"
    // i wstaw ją jeśli brakuje (bez usuwania danych)
    
    // KROK 1: Usuń wszystkie kolumny śmieciowe (nie w BASE_COLS i przed checklistą)
    // Checklist zaczyna się po "Wysłano"
    for (var iter = 0; iter < 20; iter++) {
      const lc = sheet.getLastColumn();
      const hh = sheet.getRange(3, 1, 1, Math.min(lc, 30)).getValues()[0]
        .map(function(h){ return String(h).trim(); });
      
      const wysPos = hh.indexOf("Wysłano");
      if (wysPos < 0) break;
      
      // Szukaj kolumny przed "Wysłano" która nie jest w BASE_COLS
      let found = -1;
      for (var i = 0; i < wysPos; i++) {
        if (BASE_COLS.indexOf(hh[i]) < 0) { found = i; break; }
      }
      if (found < 0) break;
      sheet.deleteColumn(found + 1);
      changes.push("usunięto śmieć: '" + hh[found] + "'");
    }

    // KROK 2: Wstaw brakujące kolumny BASE_COLS
    for (var ei = 0; ei < BASE_COLS.length; ei++) {
      const exp = BASE_COLS[ei];
      const lc2 = sheet.getLastColumn();
      const hh2 = sheet.getRange(3, 1, 1, Math.min(lc2, BASE_COLS.length + 3)).getValues()[0]
        .map(function(h){ return String(h).trim(); });
      
      if (hh2.indexOf(exp) < 0) {
        // Wstaw na pozycji ei+1
        sheet.insertColumnBefore(ei + 1);
        sheet.getRange(3, ei + 1).setValue(exp)
          .setFontWeight("bold").setFontSize(9).setWrap(true)
          .setBackground("#eceff1").setFontColor("#263238");
        try { sheet.getRange(1, ei+1).setBackground("#37474f").setFontColor("#fff"); } catch(e){}
        try { sheet.getRange(2, ei+1).setBackground("#546e7a").setFontColor("#fff"); } catch(e){}
        sheet.setColumnWidth(ei + 1, ei === 19 ? 200 : 100);
        changes.push("wstawiono: '" + exp + "' na poz. " + (ei+1));
      }
    }

    // KROK 3: Sprawdź czy wszystkie BASE_COLS są na właściwych pozycjach
    const lc3 = sheet.getLastColumn();
    const hh3 = sheet.getRange(3, 1, 1, Math.min(lc3, BASE_COLS.length + 1)).getValues()[0]
      .map(function(h){ return String(h).trim(); });
    
    let ok = true;
    for (var ci = 0; ci < BASE_COLS.length; ci++) {
      if (hh3[ci] !== BASE_COLS[ci]) { ok = false; break; }
    }

    if (ok) {
      raport.push(name + ": ✅ OK" + (changes.length ? " (" + changes.join(", ") + ")" : ""));
    } else {
      raport.push(name + ": ⚠️ nadal błędy po naprawie! " + changes.join(", "));
      // Log szczegółowy
      for (var ci2 = 0; ci2 < BASE_COLS.length; ci2++) {
        if (hh3[ci2] !== BASE_COLS[ci2]) {
          Logger.log(name + " poz." + (ci2+1) + ": ma='" + hh3[ci2] + "' oczekuje='" + BASE_COLS[ci2] + "'");
        }
      }
    }
  });

  Logger.log("=== naprawStrukture ===\n" + raport.join("\n"));
  Logger.log("GOTOWE - sprawdź logi powyżej");
}


// ═══ AUTH-START ═══════════════════════════════════════════════════════
// AUTORYZACJA URZĄDZEŃ: profile + jednorazowe kody + tokeny urządzeń.
// Dane trzymane w Script Properties (niewidoczne w arkuszu). Kody i tokeny
// zapisywane wyłącznie jako HMAC-SHA256 z tajną solą (AUTH_SALT).
const AUTH_ROLE = ["serwisant","biuro","admin"];
const AUTH_TRYBY = ["wylaczony","wymagany"];
const AUTH_KOD_DNI = 7;      // ważność jednorazowego kodu
const AUTH_MAX_URZ = 5;      // max urządzeń na profil (najstarsze wypadają)
const AUTH_TZ = "Europe/Warsaw";

function _authProps(){ return PropertiesService.getScriptProperties(); }
function _authSalt(){
  const pr=_authProps(); let s=pr.getProperty("AUTH_SALT");
  if(!s){ s=Utilities.getUuid()+Utilities.getUuid(); pr.setProperty("AUTH_SALT",s); }
  return s;
}
function _authHex(bytes){ return bytes.map(function(b){ return ("0"+(b&255).toString(16)).slice(-2); }).join(""); }
function _authHash(v){ return _authHex(Utilities.computeHmacSha256Signature(String(v), _authSalt())); }
function _authRandHex(n){ let s=""; while(s.length<n) s+=Utilities.getUuid().replace(/-/g,""); return s.slice(0,n); }
function _authNow(plusDays){
  return Utilities.formatDate(new Date(Date.now()+(plusDays||0)*86400000), AUTH_TZ, "yyyy-MM-dd HH:mm:ss");
}
function _authNewCode(){
  const A="ABCDEFGHJKLMNPQRSTUVWXYZ23456789", hex=_authRandHex(16); let out="";
  for(let i=0;i<8;i++) out+=A.charAt(parseInt(hex.substr(i*2,2),16)%32);
  return out;
}
function _authFmtCode(c){ return c.replace(/(.{4})(?=.)/g,"$1-"); }
function _authNorm(k){ return String(k||"").toUpperCase().replace(/[^A-Z0-9]/g,""); }
function _authTryb(){ const t=_authProps().getProperty("AUTH_TRYB"); return AUTH_TRYBY.indexOf(t)>=0 ? t : "wylaczony"; }

function _authIds(){ try{ return JSON.parse(_authProps().getProperty("AUTH_IDX")||"[]"); }catch(e){ return []; } }
function _authGet(id){
  const v=_authProps().getProperty("AUTH_P_"+id); if(!v) return null;
  try{ return JSON.parse(v); }catch(e){ return null; }
}
function _authAll(){ return _authIds().map(_authGet).filter(Boolean); }
function _authPut(p){
  const pr=_authProps(); pr.setProperty("AUTH_P_"+p.id, JSON.stringify(p));
  const ids=_authIds(); if(ids.indexOf(p.id)<0){ ids.push(p.id); pr.setProperty("AUTH_IDX", JSON.stringify(ids)); }
}
function _authDrop(id){
  const pr=_authProps(); pr.deleteProperty("AUTH_P_"+id);
  pr.setProperty("AUTH_IDX", JSON.stringify(_authIds().filter(function(x){ return x!==id; })));
}
function _authLocked(fn){
  const lock=LockService.getScriptLock(); lock.waitLock(10000);
  try{ return fn(); } finally { lock.releaseLock(); }
}
function _authTooMany(){ return Number(CacheService.getScriptCache().get("auth_fail")||0) >= 15; }
function _authFail(){
  const c=CacheService.getScriptCache(); const n=Number(c.get("auth_fail")||0)+1;
  c.put("auth_fail", String(n), 900);
}

// nadaje nowy jednorazowy kod profilowi (opcjonalnie odwołuje wszystkie urządzenia)
function _authIssueCode(p, odwolaj){
  const kod=_authNewCode();
  p.kodHash=_authHash("kod:"+kod); p.kodDo=_authNow(AUTH_KOD_DNI);
  if(odwolaj) p.urzadzenia=[];
  _authPut(p);
  return {kod:_authFmtCode(kod), kodDo:p.kodDo};
}
function _authCreate(nazwa, rola){
  nazwa=String(nazwa||"").trim(); rola=String(rola||"");
  if(nazwa.length<2 || nazwa.length>40) return {ok:0,powod:"nazwa"};
  if(AUTH_ROLE.indexOf(rola)<0) return {ok:0,powod:"rola"};
  const low=nazwa.toLowerCase();
  if(_authAll().some(function(x){ return x.nazwa.toLowerCase()===low; })) return {ok:0,powod:"istnieje"};
  const p={id:_authRandHex(8),nazwa:nazwa,rola:rola,status:"aktywny",utworzono:_authNow(0),kodHash:"",kodDo:"",urzadzenia:[]};
  const k=_authIssueCode(p,false);
  return {ok:1,id:p.id,nazwa:p.nazwa,kod:k.kod,kodDo:k.kodDo};
}

function _authActivate(kodRaw, dev){
  if(_authTooMany()) return {ok:0,powod:"limit"};
  const kod=_authNorm(kodRaw);
  if(kod.length!==8){ _authFail(); return {ok:0,powod:"kod"}; }
  const h=_authHash("kod:"+kod);
  return _authLocked(function(){
    const p=_authAll().filter(function(x){ return x.kodHash && x.kodHash===h; })[0];
    if(!p || !p.kodDo || p.kodDo<_authNow(0)){ _authFail(); return {ok:0,powod:"kod"}; }
    if(p.status==="zawieszony") return {ok:0,powod:"zawieszony",nazwa:p.nazwa};
    const tok=_authRandHex(48);
    p.kodHash=""; p.kodDo="";
    p.urzadzenia=(p.urzadzenia||[]).concat([{h:_authHash("tok:"+tok),nazwa:String(dev||"").slice(0,40),od:_authNow(0),ost:_authNow(0)}]).slice(-AUTH_MAX_URZ);
    _authPut(p);
    return {ok:1,pid:p.id,nazwa:p.nazwa,rola:p.rola,tok:tok};
  });
}

// weryfikacja pid+tok -> {ok,p,d} (bez zapisów)
function _authVerify(pid, tok){
  const p=_authGet(String(pid||"")); if(!p || !tok) return {ok:0,powod:"nieznany"};
  const th=_authHash("tok:"+tok);
  const d=(p.urzadzenia||[]).filter(function(x){ return x.h===th; })[0];
  if(!d) return {ok:0,powod:"token"};
  if(p.status==="zawieszony") return {ok:0,powod:"zawieszony",nazwa:p.nazwa};
  return {ok:1,p:p,d:d};
}
// FUNKCJE (uprawnienia per profil). Admin ma wszystko zawsze. Pozostałe role mają ustawienia domyślne wg roli,
// które administrator może dla konkretnego profilu zmienić: "on" (na stałe), "off" (wyłączone) albo czasowo (znacznik czasu "do").
// Zakładki „Admin” i „Serwer” są zawsze tylko dla administratora (nie są konfigurowalne).
const AUTH_FN = {
  nowy:     {nazwa:"Nowy protokół (pisanie protokołów)", def:{serwisant:1,biuro:0}},
  historia: {nazwa:"Historia", def:{serwisant:1,biuro:1}},
  panel:    {nazwa:"Panel", def:{serwisant:1,biuro:1}},
  biuro:    {nazwa:"Biuro i Harmonogram", def:{serwisant:0,biuro:1}},
  edycja:   {nazwa:"Edycja protokołów", def:{serwisant:1,biuro:1}},
  katalogi: {nazwa:"Katalogi i przypisywanie protokołów", def:{serwisant:0,biuro:0}}
};
function _authFnState(p,fn,now){
  if(!AUTH_FN[fn]) return {wl:false,stan:"nieznana"};
  if(p.rola==="admin") return {wl:true,stan:"admin"};
  const def=!!(AUTH_FN[fn].def[p.rola]), v=(p.perm||{})[fn];
  if(v==="on") return {wl:true,stan:"on"};
  if(v==="off") return {wl:false,stan:"off"};
  if(typeof v==="string" && /^\d{4}-\d\d-\d\d /.test(v)){
    if(v>now) return {wl:true,stan:"czas",do:v};
    return {wl:def,stan:"wygasla",do:v};
  }
  return {wl:def,stan:"domyslnie"};
}
function _authSecTo(v,now){ return Math.max(0,Math.round((Date.parse(String(v).replace(" ","T")+"Z")-Date.parse(String(now).replace(" ","T")+"Z"))/1000)); }
function _authFnAll(p){
  const now=_authNow(0), out={}, sek={}, st={};
  Object.keys(AUTH_FN).forEach(function(k){ const x=_authFnState(p,k,now); out[k]=x.wl; st[k]=x; if(x.stan==="czas") sek[k]=_authSecTo(x.do,now); });
  return {funkcje:out,zaSek:sek,stany:st};
}
// czy wywołanie (_pid/_tok) ma prawo do funkcji; "admin" = tylko rola administratora. Przy wyłączonej autoryzacji: zawsze tak.
function _authFnOk(params,fn){
  if(_authTryb()!=="wymagany") return true;
  const v=_authVerify((params||{})._pid,(params||{})._tok); if(!v.ok) return false;
  if(fn==="admin") return v.p.rola==="admin";
  return _authFnState(v.p,fn,_authNow(0)).wl;
}
// jakiej funkcji wymaga dane wywołanie GET (null = odczyt / bez wymagań ponad ważny token)
function _authNeed(p){
  if(!p) return null;
  if(p.savePin||p.getPiny||p.rebuildHarm) return "admin";
  if(p.saveKonfig) return String(p.saveKonfig)==="serwisanci_piny" ? "admin" : "biuro";
  if(p.saveBiuroStatus||p.saveHarmonogram||p.savePlanerWpisy||p.savePlanerDzien||p.updateZgloszenieStatus) return "biuro";
  if(p.saveObiekt) return "nowy";
  if(p.edytujProtokol) return "edycja";
  return null;
}

function _authCheck(pid, tok){
  const v=_authVerify(pid,tok);
  if(!v.ok) return v;
  // znacznik "ostatnio" odświeżamy najwyżej co 12 h, żeby nie zapisywać przy każdym starcie
  if(v.d.ost < _authNow(-0.5)){
    _authLocked(function(){
      const p=_authGet(v.p.id); if(!p) return;
      const th=_authHash("tok:"+tok);
      p.urzadzenia.forEach(function(x){ if(x.h===th) x.ost=_authNow(0); });
      _authPut(p);
    });
  }
  const fa=_authFnAll(v.p);
  return {ok:1,pid:v.p.id,nazwa:v.p.nazwa,rola:v.p.rola,perm:(v.p.perm||{}),funkcje:fa.funkcje,zaSek:fa.zaSek};
}

function _authAdmin(pr){
  const who=_authVerify(pr.pid, pr.tok);
  if(!who.ok || who.p.rola!=="admin"){ _authFail(); return {ok:0,powod:"brak_uprawnien"}; }
  const op=String(pr.op||""), id=String(pr.id||"");
  return _authLocked(function(){
    if(op==="list"){
      const now=_authNow(0);
      return {ok:1,tryb:_authTryb(),ja:who.p.id,profile:_authAll().map(function(p){
        return {id:p.id,nazwa:p.nazwa,rola:p.rola,status:p.status,utworzono:p.utworzono,
          kodAktywny:!!p.kodHash && p.kodDo>now, kodDo:p.kodDo||"",
          urzadzenia:(p.urzadzenia||[]).map(function(d){ return {nazwa:d.nazwa,od:d.od,ost:d.ost}; }),perm:(p.perm||{}),stany:_authFnAll(p).stany};
      }),slownik:Object.keys(AUTH_FN).map(function(k){ return {k:k,nazwa:AUTH_FN[k].nazwa}; })};
    }
    if(op==="create") return _authCreate(pr.nazwa, pr.rola);
    if(op==="tryb"){
      if(AUTH_TRYBY.indexOf(pr.wart)<0) return {ok:0,powod:"tryb"};
      _authProps().setProperty("AUTH_TRYB", pr.wart); return {ok:1,tryb:pr.wart};
    }
    const p=_authGet(id); if(!p) return {ok:0,powod:"brak"};
    if(op==="code"){
      const odw=String(pr.odwolaj||"")==="1";
      if(odw && p.id===who.p.id) return {ok:0,powod:"self"};
      const k=_authIssueCode(p,odw); return {ok:1,id:p.id,nazwa:p.nazwa,kod:k.kod,kodDo:k.kodDo};
    }
    if(op==="setperm"){
      const fn=String(pr.fn||""); if(!AUTH_FN[fn]) return {ok:0,powod:"funkcja"};
      if(p.rola==="admin") return {ok:0,powod:"admin_pelny"};
      const w=String(pr.wart||""); p.perm=p.perm||{};
      if(w==="default") delete p.perm[fn];
      else if(w==="on"||w==="off") p.perm[fn]=w;
      else if(w==="czas"){ const h=Math.max(1,Math.min(720,Number(pr.godz)||8)); p.perm[fn]=_authNow(h/24); }
      else return {ok:0,powod:"wart"};
      _authPut(p); return {ok:1,id:p.id,fn:fn,stan:_authFnState(p,fn,_authNow(0))};
    }
    if(op==="grant"){
      if(pr.perm!=="katalogi") return {ok:0,powod:"perm"};
      const h=Math.max(1,Math.min(72,Number(pr.godz)||8)); p.perm=p.perm||{}; p.perm.katalogi=_authNow(h/24); _authPut(p);
      return {ok:1,id:p.id,perm:"katalogi",do:p.perm.katalogi};
    }
    if(op==="revoke"){
      if(pr.perm!=="katalogi") return {ok:0,powod:"perm"};
      if(p.perm){ delete p.perm.katalogi; } _authPut(p); return {ok:1,id:p.id};
    }
    if(op==="status"){
      if(p.id===who.p.id) return {ok:0,powod:"self"};
      if(pr.wart!=="aktywny" && pr.wart!=="zawieszony") return {ok:0,powod:"status"};
      p.status=pr.wart; _authPut(p); return {ok:1,id:p.id,status:p.status};
    }
    if(op==="delete"){
      if(p.id===who.p.id) return {ok:0,powod:"self"};
      _authDrop(p.id); return {ok:1};
    }
    return {ok:0,powod:"op"};
  });
}

// WYŁĄCZNIK ZDALNY: sprawdza plik statusu licencji na GitHubie. Błąd sieci/parsowania = fail-open
// (aplikacja działa dalej) — nigdy nie blokuje klienta przez chwilowy problem z siecią.
const _LIC_KEY_="";
const _LIC_URL_="";
function _licenseBlocked_(){
  if(!_LIC_KEY_||!_LIC_URL_||_LIC_URL_.indexOf("###")===0) return false;
  try{
    const cache=CacheService.getScriptCache();
    const cached=cache.get('_licBlocked_'+_LIC_KEY_);
    if(cached!==null) return cached==="1";
    const resp=UrlFetchApp.fetch(_LIC_URL_+(_LIC_URL_.indexOf("?")>-1?"&":"?")+"t="+Date.now(),{muteHttpExceptions:true});
    if(resp.getResponseCode()!==200) return false;
    const data=JSON.parse(resp.getContentText());
    const blocked=!!(data && Array.isArray(data.blocked) && data.blocked.indexOf(_LIC_KEY_)!==-1);
    cache.put('_licBlocked_'+_LIC_KEY_, blocked?"1":"0", 600);
    return blocked;
  }catch(err){ return false; }
}
function _licenseDenied_(params){
  const body={ok:0,status:"blocked",powod:"aplikacja_wylaczona"};
  return (params && params.callback) ? jsonpResp(params.callback, body) : jsonResp(body);
}

// STRAŻNIK DOSTĘPU: tryb "wymagany" => każde wywołanie (poza publicznymi) musi nieść ważny token
// urządzenia (_pid + _tok). Publiczne: verifyKodObiektu i POST action=newZgloszenie (formularz klientów).
function _authGuardOk(p){
  if(_authTryb()!=="wymagany") return true;
  p=p||{};
  return !!_authVerify(p._pid, p._tok).ok;
}
function _authDenied(params){
  const body={ok:0,status:"auth",powod:"brak_autoryzacji"};
  return (params && params.callback) ? jsonpResp(params.callback, body) : jsonResp(body);
}

function handleAuth(params){
  try{
    const a=String(params.auth||""); let res;
    if(a==="status") res={ok:1,tryb:_authTryb()};
    else if(a==="activate") res=_authActivate(params.kod, params.dev);
    else if(a==="check") res=_authCheck(params.pid, params.tok);
    else if(a==="admin") res=_authAdmin(params);
    else res={ok:0,powod:"op"};
    return jsonpResp(params.callback, res);
  }catch(err){
    return jsonpResp(params.callback, {ok:0,powod:"blad"});
  }
}

// ── Funkcje do ręcznego uruchomienia w edytorze Apps Script ────────────
// Pierwszy administrator: zmień NAZWA, uruchom, kod odczytaj w Dzienniku wykonywania.
function utworzProfilAdmin(){
  const NAZWA="Administrator";
  const low=NAZWA.toLowerCase();
  const ex=_authAll().filter(function(x){ return x.nazwa.toLowerCase()===low; })[0];
  const out=_authLocked(function(){
    if(ex){ const k=_authIssueCode(ex,false); return {ok:1,nazwa:ex.nazwa,kod:k.kod,kodDo:k.kodDo}; }
    return _authCreate(NAZWA,"admin");
  });
  Logger.log(out.ok ? ("PROFIL: "+out.nazwa+"\nKOD (jednorazowy, ważny do "+out.kodDo+"): "+out.kod) : ("BŁĄD: "+out.powod));
}
// Awaryjnie: nowy kod dla istniejącego profilu (np. admin zgubił telefon)
function nowyKodDlaProfilu(){
  const NAZWA="Administrator", ODWOLAJ_URZADZENIA=true;
  const low=NAZWA.toLowerCase();
  const p=_authAll().filter(function(x){ return x.nazwa.toLowerCase()===low; })[0];
  if(!p){ Logger.log("Nie ma takiego profilu: "+NAZWA); return; }
  const k=_authLocked(function(){ return _authIssueCode(p,ODWOLAJ_URZADZENIA); });
  Logger.log("PROFIL: "+p.nazwa+"\nKOD (ważny do "+k.kodDo+"): "+k.kod);
}
// Wyłącznik awaryjny: wraca tryb "wylaczony" (aplikacja przestaje wymagać kodu)
function authAwaryjnieWylacz(){ _authProps().setProperty("AUTH_TRYB","wylaczony"); Logger.log("Tryb autoryzacji: wylaczony"); }
function authPokazProfile(){
  Logger.log("Tryb: "+_authTryb());
  _authAll().forEach(function(p){ Logger.log(p.nazwa+" | "+p.rola+" | "+p.status+" | urządzeń: "+(p.urzadzenia||[]).length+" | kod: "+(p.kodHash?("aktywny do "+p.kodDo):"brak")); });
}
// ═══ AUTH-END ═════════════════════════════════════════════════════════


// ═══ CL-START ═════════════════════════════════════════════════════════
// LISTY KONTROLNE GLOBALNE. Admin edytuje listę w aplikacji lokalnie i publikuje przyciskiem „Zastosuj dla wszystkich”.
// Zmiana punktów w istniejącym typie => w zakładce typu powstaje NOWA, zablokowana linia nagłówka (wzór: linia 3),
// poniżej dotychczasowych protokołów; stara linia zostaje. Nowy typ => nowa zakładka przy pierwszym protokole.
let _clMetaCache=null, _clCustCache=null;
function _clReset(){ _clMetaCache=null; _clCustCache=null; }
function _clKGet(ss,key){
  try{ const v=konfGet(ss,key); if(v==null||v==="") return null;
    if(typeof v==="string"){ try{ return JSON.parse(v); }catch(e){ return null; } } return v; }catch(e){ return null; }
}
function _clMeta(ss){
  if(_clMetaCache) return _clMetaCache;
  const m=_clKGet(ss,"cl_meta"); _clMetaCache=(m&&typeof m==="object")?m:{ver:0,typy:null,klucze:[]}; return _clMetaCache;
}
function _clBuiltinKeys(){ return Object.keys(TYP_MAP).map(function(k){ return TYP_MAP[k]; }); }
function _clTabFor(ss,typ){
  if(_clBuiltinKeys().indexOf(typ)>=0) return tabLabel(typ);
  const t=((_clMeta(ss).typy)||[]).filter(function(x){ return x&&x.key===typ; })[0];
  if(!t) return tabLabel(typ);
  return "📋 "+String(t.label||typ).replace(/[:\\\/?*\[\]]/g," ").replace(/\s+/g," ").trim().slice(0,40);
}
function _clCustomTabs(ss){
  if(_clCustCache) return _clCustCache;
  const out={}, b=_clBuiltinKeys();
  ((_clMeta(ss).typy)||[]).forEach(function(t){ if(t&&t.key&&b.indexOf(t.key)<0) out[_clTabFor(ss,t.key)]=t.key; });
  _clCustCache=out; return out;
}
// aktualna lista punktów typu: wersja globalna (bez ukrytych) albo wbudowana
function _clItems(ss,typ){
  const gl=_clKGet(ss,"cl_"+typ);
  if(Array.isArray(gl)) return gl.filter(function(i){ return i&&i.id&&!i.hidden; }).map(function(i){ return {id:String(i.id),l:String(i.l||i.id)}; });
  return CHECKLISTS[typ]||CHECKLISTS["Inne"]||[];
}
function _clSig(items){ return _authHex(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, items.map(function(i){ return i.id+"="+i.l; }).join("|"))); }
function _clIsMarkerRow(row){ return String(row[0]).trim()===BASE_COLS[0] && String(row[2]).trim()===BASE_COLS[2]; }

// pozycje punktów odczytane z nagłówka (id w notatkach komórek); null = nagłówek bez notatek (stary układ)
function _clReadHeaderItems(sheet,row,width){
  const n=width-BASE_COLS.length; if(n<=0) return [];
  const rg=sheet.getRange(row,BASE_COLS.length+1,1,n), vals=rg.getValues()[0], notes=rg.getNotes()[0], items=[];
  for(let i=0;i<n;i++){
    const lab=String(vals[i]==null?"":vals[i]); if(lab==="") break;
    const nt=String(notes[i]||""); if(nt.indexOf("id:")!==0) return null;
    items.push({id:nt.slice(3),l:lab});
  }
  return items;
}
function _clSheetKey(sheet){ return "CLSIG_"+sheet.getSheetId(); }
function _clSetSig(sheet,sig){ PropertiesService.getScriptProperties().setProperty(_clSheetKey(sheet),sig); }
function _clSheetSig(sheet,legacyItems){
  const pr=PropertiesService.getScriptProperties(), s=pr.getProperty(_clSheetKey(sheet)); if(s) return s;
  const last=_clLastLayoutItems(sheet);
  const sig=_clSig(last||legacyItems||[]); pr.setProperty(_clSheetKey(sheet),sig); return sig;
}
// układ obowiązujący na końcu arkusza: ostatnia linia struktury albo nagłówek z notatkami (null = stary układ)
function _clLastLayoutItems(sheet){
  const lastRow=sheet.getLastRow(), lastCol=sheet.getLastColumn(); if(lastRow<3) return null;
  const col1=sheet.getRange(1,1,lastRow,3).getValues(); let hdr=3;
  for(let i=lastRow-1;i>=3;i--){ if(String(col1[i][0]).trim()===BASE_COLS[0]&&String(col1[i][2]).trim()===BASE_COLS[2]){ hdr=i+1; break; } }
  return _clReadHeaderItems(sheet,hdr,lastCol);
}
// po zbudowaniu nowego arkusza: id punktów w notatkach nagłówka + podpis układu
function _clStampHeader(sheet,items){
  try{ if(items.length) sheet.getRange(3,BASE_COLS.length+1,1,items.length).setNotes([items.map(function(i){ return "id:"+i.id; })]); }catch(e){}
  _clSetSig(sheet,_clSig(items));
}
// nowa, zablokowana linia struktury pod dotychczasowymi wierszami (wzór: linia nagłówka hdrRow)
function _clWriteLayoutRow(sheet,items,kto,hdrRow){
  const headers=BASE_COLS.concat(items.map(function(i){ return i.l; })), total=headers.length;
  const row=sheet.getLastRow()+1;
  if(total>sheet.getMaxColumns()) sheet.insertColumnsAfter(sheet.getMaxColumns(), total-sheet.getMaxColumns());
  const rng=sheet.getRange(row,1,1,total);
  let formatted=false;
  try{
    const src=Math.max(1,Math.min(total,sheet.getLastColumn()));
    sheet.getRange(hdrRow,1,1,src).copyTo(sheet.getRange(row,1,1,src), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    if(total>src) sheet.getRange(hdrRow,src,1,1).copyTo(sheet.getRange(row,src+1,1,total-src), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    formatted=true;
  }catch(e){}
  rng.setValues([headers]);
  if(!formatted){ try{ rng.setFontWeight("bold").setFontSize(9).setWrap(true).setBackground("#455a64").setFontColor("#ffffff");
    sheet.getRange(row,1,1,BASE_COLS.length).setBackground("#eceff1").setFontColor("#263238"); }catch(e){} }
  try{
    if(items.length) sheet.getRange(row,BASE_COLS.length+1,1,items.length).setNotes([items.map(function(i){ return "id:"+i.id; })]);
    sheet.getRange(row,1).setNote("Nowa struktura listy kontrolnej od "+_authNow(0)+" ("+(kto||"?")+"). Poniżej obowiązuje ten układ kolumn; wyżej - poprzedni.");
    sheet.setRowHeight(row,60);
  }catch(e){}
  try{ const p=rng.protect().setDescription("Struktura listy kontrolnej — nie edytować"); p.removeEditors(p.getEditors()); if(p.canDomainEdit()) p.setDomainEdit(false); }catch(e){}
  return row;
}
// jeśli układ arkusza różni się od aktualnej listy — dopisz linię struktury (zwraca true, gdy dopisano)
function _clEnsureLayout(sheet,items,kto,hdrRow,legacyItems){
  const sig=_clSig(items);
  if(_clSheetSig(sheet,legacyItems)===sig) return false;
  _clWriteLayoutRow(sheet,items,kto,hdrRow||3); _clSetSig(sheet,sig); return true;
}
// układy w arkuszu: pierwszy z nagłówka (linia 3), kolejne z linii struktury
function _clLayouts(sheet,data,typ){
  const def=(CHECKLISTS[typ]||CHECKLISTS["Inne"]||[]);
  const first=_clReadHeaderItems(sheet,3,(data[2]||[]).length);
  const lay=[{from:0,items:first||def,marker:false}], mk={};
  for(let i=3;i<data.length;i++){
    const r=data[i]; if(_clIsMarkerRow(r)){ lay.push({from:i,items:_clReadHeaderItems(sheet,i+1,r.length)||[],marker:true}); mk[i]=1; }
  }
  return { isMarker:function(i){ return !!mk[i]; }, at:function(i){ let l=lay[0]; for(let k=0;k<lay.length;k++){ if(lay[k].from<=i) l=lay[k]; } return l; } };
}

function _clGet(params){
  const ss=getSS(), meta=_clMeta(ss), ver=Number(meta.ver||0);
  if(ver===0) return {ok:1,ver:0,none:true};
  if(Number(params.have)===ver) return {ok:1,ver:ver,same:true};
  const cl={}; (meta.klucze||[]).forEach(function(k){ const v=_clKGet(ss,"cl_"+k); if(Array.isArray(v)) cl[k]=v; });
  return {ok:1,ver:ver,typy:meta.typy||null,cl:cl,kto:meta.kto||"",kiedy:meta.kiedy||""};
}
function _clAdminOk(params){
  if(_authTryb()!=="wymagany") return {ok:true,kto:"admin (PIN)"};
  const v=_authVerify(params._pid,params._tok);
  return (v.ok&&v.p.rola==="admin") ? {ok:true,kto:v.p.nazwa} : {ok:false};
}
function _clSanItems(arr){
  if(!Array.isArray(arr)||arr.length>80) return null;
  const seen={}, out=[];
  for(let k=0;k<arr.length;k++){
    const it=arr[k]; if(!it||typeof it!=="object") return null;
    const id=String(it.id||""); if(!/^[A-Za-z0-9_\-]{1,60}$/.test(id)||seen[id]) return null; seen[id]=1;
    const l=String(it.l==null?"":it.l).trim(); if(!l||l.length>400) return null;
    const o={id:id,l:l}; if(it.n!=null) o.n=String(it.n).slice(0,400); if(it.scope!=null) o.scope=String(it.scope).slice(0,10); if(it.hidden) o.hidden=true;
    out.push(o);
  }
  return out;
}
function _clSanTypy(arr){
  if(!Array.isArray(arr)||arr.length>40) return null;
  const out=[], seen={};
  for(let k=0;k<arr.length;k++){
    const t=arr[k]; if(!t||typeof t!=="object") return null;
    const key=String(t.key||""); if(!/^[A-Za-z0-9_]{1,30}$/.test(key)||seen[key]) return null; seen[key]=1;
    const o={}; Object.keys(t).forEach(function(f){ const v=t[f]; if(typeof v==="string") o[f]=v.slice(0,200); else if(typeof v==="number"||typeof v==="boolean") o[f]=v; });
    o.key=key; out.push(o);
  }
  return out;
}
function _clPub(params){
  const adm=_clAdminOk(params); if(!adm.ok) return {ok:0,powod:"brak_uprawnien"};
  const sid=String(params.sid||"").replace(/[^A-Za-z0-9]/g,"").slice(0,24); if(!sid) return {ok:0,powod:"sid"};
  const cache=CacheService.getScriptCache();
  if(params.clPub==="chunk"){ cache.put("clpub_"+sid+"_"+Number(params.i),String(params.d||""),900); return {ok:1}; }
  if(params.clPub!=="commit") return {ok:0,powod:"op"};
  const k=Number(params.k)||0; let b64="";
  for(let i=0;i<k;i++){ const p=cache.get("clpub_"+sid+"_"+i); if(p==null) return {ok:0,powod:"chunk"}; b64+=p; }
  let pay; try{ pay=JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(b64)).getDataAsString("UTF-8")); }catch(e){ return {ok:0,powod:"dane"}; }
  return _authLocked(function(){
    const ss=getSS(); _clReset(); const meta=_clMeta(ss);
    if(Number(pay.base||0)!==Number(meta.ver||0)) return {ok:0,powod:"konflikt",ver:Number(meta.ver||0)};
    const zm={}; const keys=Object.keys(pay.zm||{});
    if(keys.length>40) return {ok:0,powod:"dane"};
    for(let i=0;i<keys.length;i++){ if(!/^[A-Za-z0-9_]{1,30}$/.test(keys[i])) return {ok:0,powod:"dane"}; const s=_clSanItems(pay.zm[keys[i]]); if(!s) return {ok:0,powod:"dane"}; zm[keys[i]]=s; }
    let typy=meta.typy||null; if(pay.typy){ typy=_clSanTypy(pay.typy); if(!typy) return {ok:0,powod:"dane"}; }
    const usun=Array.isArray(pay.usun)?pay.usun.filter(function(x){ return /^[A-Za-z0-9_]{1,30}$/.test(String(x)); }):[];
    const klucze=(meta.klucze||[]).filter(function(x){ return usun.indexOf(x)<0; });
    keys.forEach(function(x){ konfSet(ss,"cl_"+x,zm[x]); if(klucze.indexOf(x)<0) klucze.push(x); });
    usun.forEach(function(x){ konfSet(ss,"cl_"+x,null); });
    const nm={ver:Number(meta.ver||0)+1,typy:typy,klucze:klucze,kto:adm.kto,kiedy:_authNow(0)};
    konfSet(ss,"cl_meta",nm); _clMetaCache=nm; _clCustCache=null;
    const arkusze=[];
    keys.forEach(function(x){
      const sh=ss.getSheetByName(_clTabFor(ss,x));
      if(sh && x!=="awaryjny"){ if(_clEnsureLayout(sh,_clItems(ss,x),adm.kto,3,(CHECKLISTS[x]||CHECKLISTS["Inne"]))) arkusze.push(sh.getName()); }
    });
    for(let i=0;i<k;i++) cache.remove("clpub_"+sid+"_"+i);
    return {ok:1,ver:nm.ver,zmienione:keys,arkusze:arkusze};
  });
}
// ═══ CL-END ═══════════════════════════════════════════════════════════


// ═══ ED-START ═════════════════════════════════════════════════════════
// EDYCJA PROTOKOŁÓW: stały uid (notatka w kol. A), edycja tylko zmienionych pól po uid (nie po nazwie obiektu),
// lista kontrolna wg układu kolumn danego wiersza, potwierdzenie w odpowiedzi (duże dane w porcjach).
const ED_FIELDS={obiekt:2,wynik:5,modelCentrali:7,iloscCentral:8,lokalizacjaCentral:9,usterki:13,zalecenia:14,nieprawidlowosci:15,zalecenieNieprawidl:16,infoKolejnySerwis:17,adnotacjeBiuro:18,uwagiInwestora:19};
function _uidFromNote(n){ n=String(n||""); return n.indexOf("uid:")===0 ? n.slice(4) : ""; }
function _uidFind(sheet,uid){
  const n=sheet.getLastRow(); if(n<4||!uid) return 0;
  const notes=sheet.getRange(1,1,n,1).getNotes();
  for(let i=3;i<n;i++){ if(_uidFromNote(notes[i][0])===uid) return i+1; }
  return 0;
}
function _cellDate(v){ return v instanceof Date ? Utilities.formatDate(v,"Europe/Warsaw","yyyy-MM-dd") : String(v||"").substring(0,10); }
function _normName(s){ return String(s||"").replace(/\s+/g," ").trim().toLowerCase(); }
function _isTypeSheetName(n){ return n.charAt(0)!=="_" && n!=="💨 DSG" && _tabSheetNames().indexOf(n)<0 && !/Harmonogram/.test(n); }

function _uidCheck(params){
  const ss=getSS(), uid=String(params.uidCheck||""), typ=String(params.typ||"");
  if(!uid) return {ok:0,powod:"uid"};
  let sheets=[];
  if(typ==="awaryjny"){ const s=ss.getSheetByName("⚡ Awaryjne"); if(s) sheets=[s]; }
  else if(TAB_TYPES[typ]){ const s=ss.getSheetByName(TAB_TYPES[typ].tab); if(s){ const r=_tabUidFind(s,uid); return r?{ok:1,exists:true,arkusz:s.getName(),wiersz:r}:{ok:1,exists:false}; } return {ok:1,exists:false}; }
  else if(typ==="DSG"){ const s=ss.getSheetByName("💨 DSG"); if(s){ const r=_dsgUidFind(s,uid); return r?{ok:1,exists:true,arkusz:s.getName(),wiersz:r}:{ok:1,exists:false}; } return {ok:1,exists:false}; }
  else if(typ){ const s=ss.getSheetByName(_clTabFor(ss,typ)); if(s) sheets=[s]; }
  if(!sheets.length) sheets=ss.getSheets().filter(function(s){ return _isTypeSheetName(s.getName()); });
  for(let i=0;i<sheets.length;i++){ const r=_uidFind(sheets[i],uid); if(r) return {ok:1,exists:true,arkusz:sheets[i].getName(),wiersz:r}; }
  return {ok:1,exists:false};
}

// znajdź JEDEN wiersz: najpierw po uid, potem (stare protokoły) po obiekcie+dacie(+czasie wysłania); niejednoznaczne = odmowa
function _findProtocolRow(ss,p){
  const typ=String(p.typ||""), uid=String(p.uid||"");
  let first=[];
  if(typ==="awaryjny"){ const s=ss.getSheetByName("⚡ Awaryjne"); if(s) first=[s]; }
  else if(typ && typ!=="DSG" && !TAB_TYPES[typ]){ const s=ss.getSheetByName(_clTabFor(ss,typ)); if(s) first=[s]; }
  const firstNames=first.map(function(x){ return x.getName(); });   // porównanie po nazwie: getSheets() zwraca nowe obiekty
  const rest=ss.getSheets().filter(function(s){ return _isTypeSheetName(s.getName()) && firstNames.indexOf(s.getName())<0; });
  function scan(sheets,byUid){
    const hits=[];
    sheets.forEach(function(sh){
      const lastRow=sh.getLastRow(); if(lastRow<4) return;
      const data=sh.getRange(1,1,lastRow,Math.max(sh.getLastColumn(),BASE_COLS.length)).getValues();
      const notes=sh.getRange(1,1,lastRow,1).getNotes();
      for(let i=3;i<lastRow;i++){
        const row=data[i]; if((!row[0]&&!row[2])||_clIsMarkerRow(row)) continue;
        if(byUid){ if(uid && _uidFromNote(notes[i][0])===uid) hits.push({sh:sh,i:i,data:data,u:uid}); }
        else if(_normName(row[2])===_normName(p.obiekt0) && _cellDate(row[0])===String(p.data0||"").substring(0,10)
                && (!p.wyslano0 || _wyslanoIso(row[23])===p.wyslano0)) hits.push({sh:sh,i:i,data:data,u:_uidFromNote(notes[i][0])});
      }
    });
    return hits;
  }
  let hits=uid?scan(first.concat(rest),true):[];
  if(!hits.length && p.obiekt0){ hits=scan(first,false); if(!hits.length) hits=scan(rest,false); }
  { const seen={}; hits=hits.filter(function(h){ const k=h.sh.getName()+"#"+h.i; if(seen[k]) return false; seen[k]=1; return true; }); }   // ten sam wiersz nie liczy się dwa razy
  if(hits.length>1 && uid){ const mine=hits.filter(function(h){ return !h.u || h.u===uid; }); if(mine.length) hits=mine; }   // wiersz z cudzym uid to inny protokół (o ile coś zostaje)
  if(!hits.length) return {ok:0,powod:"nie_znaleziono"};
  if(hits.length>1) return {ok:0,powod:"niejednoznaczny",ile:hits.length,kand:hits.slice(0,6).map(function(h){ return h.sh.getName()+" w."+(h.i+1)+" uid:"+(h.u||_uidFromNote(h.sh.getRange(h.i+1,1).getNote())||"-").slice(0,8); }),szukane:uid?uid.slice(0,8):"-"};
  return {ok:1,sh:hits[0].sh,i:hits[0].i,data:hits[0].data};
}
function _edColor(cell,val){
  cell.setHorizontalAlignment("center").setFontWeight("bold");
  if(val==="OK") cell.setBackground("#c8e6c9").setFontColor("#1b5e20");
  else if(val==="BŁĄD") cell.setBackground("#ffcdd2").setFontColor("#b71c1c");
  else if(val==="N/D") cell.setBackground("#f5f5f5").setFontColor("#9e9e9e");
}
function _edRecolor(sh,rowNum,wynik,baseLen,items){
  const w=String(wynik||"");
  const bg=(w.indexOf("Nie")===0)?"#ffebee":(w.toLowerCase().indexOf("uwag")>=0?"#fff8e1":"#e8f5e9");
  const width=Math.max(sh.getLastColumn(),BASE_COLS.length);
  sh.getRange(rowNum,1,1,width).setBackground(bg);
  const vals=sh.getRange(rowNum,baseLen+1,1,Math.max(1,items)).getValues()[0];
  for(let k=0;k<items;k++){ const v=String(vals[k]); if(v==="OK"||v==="BŁĄD"||v==="N/D") _edColor(sh.getRange(rowNum,baseLen+1+k),v); }
  sh.getRange(rowNum,6).setFontWeight("bold").setHorizontalAlignment("center");
}
// EDYCJA protokołów tabelarycznych (gaśnice, hydranty): wiersz szukany po uid (awaryjnie po obiekcie, dacie i czasie wysyłki);
// pola skalarne w p.zmiany, pozycje (cała lista) w p.tabPoz. Historia zmian trafia do notatki komórki "Obiekt" (notatka w A trzyma uid).
const TAB_ED_MAP={obiekt:2,adres:3,tabOd:6,tabDo:7,tabNastepny:9,tabUwagi:10,adnotacjeBiuro:12,infoKolejnySerwis:13};
function _editTab(ss,p,kto){
  const typ=String(p.typ||""), T=TAB_TYPES[typ];
  const sh=ss.getSheetByName(T.tab); if(!sh) return {ok:0,powod:"nie_znaleziono"};
  let rowNum=_tabUidFind(sh,String(p.uid||""));
  if(!rowNum && p.obiekt0){
    const n=sh.getLastRow(), u0=String(p.uid||""); let hits=[], nts=[];
    if(n>TAB_FIRST){
      const data=sh.getRange(1,1,n,TAB_COLS.length).getValues();
      nts=sh.getRange(1,1,n,1).getNotes();
      for(let i=TAB_FIRST;i<n;i++){
        const r=data[i];
        if(_normName(r[1])===_normName(p.obiekt0) && _cellDate(r[0])===String(p.data0||"").substring(0,10)
           && (!p.wyslano0 || _wyslanoIso(r[13])===p.wyslano0)) hits.push(i+1);
      }
    }
    if(hits.length>1 && u0){ const mine=hits.filter(function(h){ const u=_uidFromNote(nts[h-1][0]); return !u || u===u0; }); if(mine.length) hits=mine; }
    if(hits.length>1) return {ok:0,powod:"niejednoznaczny",ile:hits.length,kand:hits.slice(0,6).map(function(h){ return T.tab+" w."+h+" uid:"+(_uidFromNote(nts[h-1][0])||"-").slice(0,8); }),szukane:u0?u0.slice(0,8):"-"};
    rowNum=hits[0]||0;
  }
  if(!rowNum) return {ok:0,powod:"nie_znaleziono"};
  let poz=null, json="";
  if(p.tabPoz!==undefined){                                   // walidacja PRZED jakimkolwiek zapisem
    poz=_tabPozycje(p.tabPoz);
    if(!poz.length) return {ok:0,powod:"puste_pozycje"};
    json=JSON.stringify(poz);
    if(json.length>48000) return {ok:0,powod:"za_duzo_pozycji"};
  }
  const zm=p.zmiany||{}, zapisane=[], pominiete=[];
  const put=function(col,val){ const v=String(val==null?"":val).trim(); sh.getRange(rowNum,col).setValue(v===""?"-":v); };
  Object.keys(zm).forEach(function(k){
    const col=TAB_ED_MAP[k];
    if(!col || (k==="obiekt" && !String(zm[k]||"").trim())){ pominiete.push(k); return; }
    put(col,zm[k]); zapisane.push(k);
  });
  if(poz){
    const wynik=_tabWynik(typ,poz);
    sh.getRange(rowNum,8).setValue(String(poz.length));
    sh.getRange(rowNum,11).setValue(_tabPodsumowanie(typ,poz));
    sh.getRange(rowNum,16).setValue(wynik);
    sh.getRange(rowNum,17).setValue(json);
    sh.getRange(rowNum,1,1,TAB_COLS.length).setBackground(wynik==="Sprawny"?T.bg:T.bgW);
    zapisane.push("pozycje");
  }
  if(p.historia&&p.historia.opis){
    const c=sh.getRange(rowNum,2), old=c.getNote()||"";
    c.setNote((old?old+"\n":"")+"["+(p.historia.kiedy||_authNow(0))+" · "+(kto||p.historia.kto||"?")+"] "+String(p.historia.opis).slice(0,1500));
  }
  const id=String(sh.getRange(rowNum,15).getValue()||"");
  return {ok:1,arkusz:T.tab,wiersz:rowNum,zapisane:zapisane,pominiete:pominiete,id:id};
}
function _editProtocolV2(ss,p,kto){
  if(TAB_TYPES[String(p.typ||"")]) return _editTab(ss,p,kto);
  const f=_findProtocolRow(ss,p); if(!f.ok) return f;
  const sh=f.sh, i=f.i, rowNum=i+1, name=sh.getName(), isAw=(name==="⚡ Awaryjne");
  const typ=isAw?"awaryjny":(TYP_MAP[name]||_clCustomTabs(ss)[name]||name);
  const row=f.data[i];
  const lay=isAw?null:_clLayouts(sh,f.data,typ).at(i);
  const items=lay?lay.items:(CHECKLISTS[typ]||CHECKLISTS["Inne"]||[]);
  const baseLen=(lay&&lay.marker)?BASE_COLS.length:getBaseLen(row,items);
  const zm=p.zmiany||{}, zapisane=[], pominiete=[];
  Object.keys(zm).forEach(function(k){
    const col=ED_FIELDS[k];
    if(col===undefined||(col>=19&&baseLen<24)||(k==="wynik"&&isAw)){ pominiete.push(k); return; }
    const val=String(zm[k]==null?"":zm[k]).trim();
    sh.getRange(rowNum,col+1).setValue(val===""?"-":val); zapisane.push(k);
  });
  const chk=p.checklist||{}, ids=items.map(function(x){ return x.id; });
  Object.keys(chk).forEach(function(id){
    const ix=ids.indexOf(id); if(ix<0||isAw){ pominiete.push("chk:"+id); return; }
    const s=chk[id], val=s==="ok"?"OK":s==="fail"?"BŁĄD":s==="na"?"N/D":"-";
    const cell=sh.getRange(rowNum,baseLen+ix+1); cell.setValue(val); _edColor(cell,val); zapisane.push("chk:"+id);
  });
  if(zm.wynik!==undefined&&!isAw) _edRecolor(sh,rowNum,String(zm.wynik),baseLen,items.length);
  if(p.historia&&p.historia.opis){
    const c=sh.getRange(rowNum,19), old=c.getNote()||"";
    c.setNote((old?old+"\n":"")+"["+(p.historia.kiedy||_authNow(0))+" · "+(kto||p.historia.kto||"?")+"] "+String(p.historia.opis).slice(0,1500));
  }
  const upd=sh.getRange(rowNum,1,1,BASE_COLS.length).getValues()[0];
  return {ok:1,arkusz:name,wiersz:rowNum,zapisane:zapisane,pominiete:pominiete,id:makeProtoId(upd,name)};
}
function _bigHandle(params){
  const sid=String(params.sid||"").replace(/[^A-Za-z0-9]/g,"").slice(0,24); if(!sid) return {ok:0,powod:"sid"};
  const cache=CacheService.getScriptCache();
  if(params.big==="chunk"){ cache.put("big_"+sid+"_"+Number(params.i),String(params.d||""),900); return {ok:1}; }
  if(params.big!=="commit") return {ok:0,powod:"op"};
  const k=Number(params.k)||0; let b64="";
  for(let i=0;i<k;i++){ const part=cache.get("big_"+sid+"_"+i); if(part==null) return {ok:0,powod:"chunk"}; b64+=part; }
  let pay; try{ pay=JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(b64)).getDataAsString("UTF-8")); }catch(e){ return {ok:0,powod:"dane"}; }
  const v=_authVerify(params._pid,params._tok), kto=v.ok?v.p.nazwa:null;   // przy ważnym tokenie podpis = nazwa profilu
  if(params.op==="kat"){
    const perm=_katPerm(params); if(!perm.ok) return {ok:0,powod:"brak_uprawnien"};
    const ko=_authLocked(function(){ return _katApply(getSS(),pay,perm.kto); });
    for(let i=0;i<k;i++) cache.remove("big_"+sid+"_"+i);
    return ko;
  }
  if(params.op==="asg"){
    const perm=_katPerm(params); if(!perm.ok) return {ok:0,powod:"brak_uprawnien"};
    const ao=_authLocked(function(){ return _asgApply(getSS(),pay,perm.kto); });
    for(let i=0;i<k;i++) cache.remove("big_"+sid+"_"+i);
    return ao;
  }
  if(params.op!=="edit") return {ok:0,powod:"op"};
  if(!_authFnOk(params,"edycja")) return {ok:0,powod:"brak_uprawnien"};
  if(pay.editId){ const seen=cache.get("ed_"+String(pay.editId)); if(seen){ const o=JSON.parse(seen); o.duplicate=true; return o; } }
  const out=_authLocked(function(){ return _editProtocolV2(getSS(),pay,kto); });
  for(let i=0;i<k;i++) cache.remove("big_"+sid+"_"+i);
  if(out.ok&&pay.editId) cache.put("ed_"+String(pay.editId),JSON.stringify(out),21600);
  return out;
}
// ═══ ED-END ═══════════════════════════════════════════════════════════



// ═══ ASG-START ════════════════════════════════════════════════════════
// PRZYPISYWANIE PROTOKOŁÓW DO OBIEKTÓW: protokoły, których nazwa obiektu nie występuje w _OBIEKTY, dostają dokładną nazwę z _OBIEKTY.
// Zmienia się WYŁĄCZNIE komórka z nazwą obiektu w wierszu protokołu (stara nazwa trafia do notatki komórki); każda zmiana jest w dzienniku
// _PRZYPISANIA_LOG i można ją cofnąć. Uprawnienie jak przy katalogach (admin albo tymczasowa zgoda).
const ASG_LOG_TAB = "_PRZYPISANIA_LOG";
function _asgSheets(ss){
  const out=[];
  ss.getSheets().forEach(function(sh){
    const name=sh.getName();
    if(name.charAt(0)==="_"||/Harmonogram/i.test(name)||name===HARM_SHEET) return;
    if(name==="⚡ Awaryjne") return;                       // awaryjne nie mają harmonogramu — poza narzędziem
    if(name==="💨 DSG") out.push({sh:sh,typ:"DSG",first:3,col:1});
    else if(_tabTypByNazwa(name)) out.push({sh:sh,typ:_tabTypByNazwa(name),first:3,col:1});
    else if(TYP_MAP[name]||_clCustomTabs(ss)[name]) out.push({sh:sh,typ:TYP_MAP[name]||name,first:4,col:2});
  });
  return out;
}
function _asgKey(n,t){ return _normName(n)+"|"+String(t||"").trim().toUpperCase(); }
function _asgGet(){
  const ss=getSS(), kat=_katRead(ss), known={}, obiekty=[];
  kat.rows.forEach(function(x){ if(!x.aktywny) return; known[_asgKey(x.obiekt,x.typ)]=1; obiekty.push({obiekt:x.obiekt,typ:x.typ,katalog:x.katalog}); });
  const grp={};
  _asgSheets(ss).forEach(function(d){
    const last=d.sh.getLastRow(); if(last<d.first) return;
    const data=d.sh.getRange(1,1,last,Math.max(d.sh.getLastColumn(),BASE_COLS.length)).getValues();
    for(let i=d.first-1;i<last;i++){
      const row=data[i]; if(_clIsMarkerRow(row)) continue;
      const nm=String(row[d.col]||"").trim(); if(!nm||nm==="-") continue;
      if(!row[0]&&!row[d.col]) continue;
      const k=_asgKey(nm,d.typ); if(known[k]) continue;
      const g=grp[k]=grp[k]||{obiekt:nm.replace(/\s*[\r\n]+\s*/g," · "),surowa:nm,typ:d.typ,n:0,ostatnia:"",refs:[]};
      g.n++; const dv=_cellDate(row[0]); if(dv>g.ostatnia) g.ostatnia=dv; g.refs.push({s:d.sh.getName(),r:i+1});
    }
  });
  const lg=ss.getSheetByName(ASG_LOG_TAB); let ostatni=null;
  if(lg&&lg.getLastRow()>1){ const v=lg.getRange(2,1,lg.getLastRow()-1,6).getValues(); for(let i=v.length-1;i>=0;i--){ if(!v[i][5]){ ostatni={id:String(v[i][0]),czas:String(v[i][1]),kto:String(v[i][2]),opis:String(v[i][3])}; break; } } }
  const lista=Object.keys(grp).map(function(k){ return grp[k]; }).sort(function(a,b){ return a.obiekt.localeCompare(b.obiekt,"pl"); });
  return {ok:1,obiekty:obiekty,nieprzypisane:lista,ostatni:ostatni,razem:lista.reduce(function(s,g){ return s+g.n; },0)};
}
function _asgLog(ss){
  let sh=ss.getSheetByName(ASG_LOG_TAB);
  if(!sh){ sh=ss.insertSheet(ASG_LOG_TAB); sh.getRange(1,1,1,6).setValues([["id","czas","kto","opis","zmiany (arkusz, wiersz, było, jest)","cofnięto"]]); }
  return sh;
}
// kolumna nazw obiektu danej zakładki czytana RAZ (wartości i notatki), zmiany w pamięci, zapis RAZ — zamiast kilku wywołań Arkusza na każdy wiersz
function _asgCol(cache,d){
  const nm=d.sh.getName();
  if(!cache[nm]){
    const last=d.sh.getLastRow(), rng=d.sh.getRange(d.first,d.col+1,Math.max(1,last-d.first+1),1);
    cache[nm]={d:d,vals:rng.getValues(),notes:rng.getNotes(),lo:1e9,hi:0};
  }
  return cache[nm];
}
function _asgFlush(cache){
  Object.keys(cache).forEach(function(nm){
    const c=cache[nm]; if(c.hi<c.lo) return;
    const x=c.lo-c.d.first, y=c.hi-c.d.first+1, rng=c.d.sh.getRange(c.lo,c.d.col+1,c.hi-c.lo+1,1);
    rng.setValues(c.vals.slice(x,y)); rng.setNotes(c.notes.slice(x,y));
  });
}
function _asgApply(ss,pay,kto){
  if(pay.undo) return _asgUndo(ss,String(pay.undo),kto);
  const ops=Array.isArray(pay.ops)?pay.ops:null; if(!ops||!ops.length||ops.length>100) return {ok:0,powod:"dane"};
  const kat=_katRead(ss), byKey={}; kat.rows.forEach(function(x){ if(x.aktywny) byKey[_asgKey(x.obiekt,x.typ)]=x; });
  const sheets={}; _asgSheets(ss).forEach(function(d){ sheets[d.sh.getName()]=d; });
  const cache={}, zm=[], pominiete=[], opis=[];
  for(let o=0;o<ops.length;o++){
    const op=ops[o]||{}, refs=Array.isArray(op.refs)?op.refs:[]; if(!refs.length||!op.na) return {ok:0,powod:"dane"};
    for(let r=0;r<refs.length;r++){
      const d=sheets[String(refs[r].s)]; const rowNum=Number(refs[r].r);
      if(!d||!(rowNum>=d.first)||rowNum>d.sh.getLastRow()){ pominiete.push(String(refs[r].s)+"!"+rowNum); continue; }
      const target=byKey[_asgKey(op.na,d.typ)];                      // docelowy obiekt musi istnieć w _OBIEKTY z TYM SAMYM typem co zakładka
      if(!target){ pominiete.push(String(refs[r].s)+"!"+rowNum+":typ"); continue; }
      const c=_asgCol(cache,d), ix=rowNum-d.first, cur=String(c.vals[ix][0]||"");
      if(op.z && _normName(cur)!==_normName(op.z)){ pominiete.push(String(refs[r].s)+"!"+rowNum+":zmieniony"); continue; }   // wiersz zmienił się w międzyczasie
      if(cur===target.obiekt) continue;
      c.vals[ix][0]=target.obiekt;
      const old=c.notes[ix][0]||"";
      c.notes[ix][0]=(old?old+"\n":"")+"Było: "+cur.replace(/\s*[\r\n]+\s*/g," · ")+" (przypisano "+_authNow(0)+" · "+kto+")";
      if(rowNum<c.lo) c.lo=rowNum; if(rowNum>c.hi) c.hi=rowNum;
      zm.push([d.sh.getName(),rowNum,cur,target.obiekt]);
    }
    opis.push(String(op.na).slice(0,60));
  }
  if(!zm.length) return {ok:1,zmieniono:0,pominiete:pominiete};
  const zmJson=JSON.stringify(zm);
  if(zmJson.length>45000) return {ok:0,powod:"za_duzo"};             // limit komórki dziennika — odmowa PRZED zapisem
  _asgFlush(cache);
  const lg=_asgLog(ss), id="a"+new Date().getTime().toString(36)+Math.floor(Math.random()*1e4).toString(36);
  lg.appendRow([id,_authNow(0),kto,"przypisano "+zm.length+" wierszy → "+opis.slice(0,5).join("; "),zmJson,""]);
  return {ok:1,zmieniono:zm.length,pominiete:pominiete,logId:id};
}
function _asgUndo(ss,id,kto){
  const lg=ss.getSheetByName(ASG_LOG_TAB); if(!lg||lg.getLastRow()<2) return {ok:0,powod:"brak_wpisu"};
  const v=lg.getRange(2,1,lg.getLastRow()-1,6).getValues();
  for(let i=0;i<v.length;i++){
    if(String(v[i][0])!==id) continue;
    if(v[i][5]) return {ok:0,powod:"juz_cofniete"};
    const zm=JSON.parse(String(v[i][4]||"[]")); let cofnieto=0, pom=0;
    const dmap={}, cache={}; _asgSheets(ss).forEach(function(x){ dmap[x.sh.getName()]=x; });
    zm.forEach(function(c){
      const d=dmap[c[0]]; if(!d||!(c[1]>=d.first)||c[1]>d.sh.getLastRow()){ pom++; return; }
      const col=_asgCol(cache,d), ix=c[1]-d.first;
      if(String(col.vals[ix][0]||"")!==String(c[3])){ pom++; return; }      // ktoś zmienił nazwę po przypisaniu — nie nadpisujemy
      col.vals[ix][0]=c[2]; if(c[1]<col.lo) col.lo=c[1]; if(c[1]>col.hi) col.hi=c[1]; cofnieto++;
    });
    _asgFlush(cache);
    lg.getRange(i+2,6).setValue(_authNow(0)+" · "+kto);
    return {ok:1,cofnieto:cofnieto,pominiete:pom};
  }
  return {ok:0,powod:"brak_wpisu"};
}
// ═══ ASG-END ═══════════════════════════════════════════════════════════

// ═══ KAT-START ════════════════════════════════════════════════════════
// KATALOGI OBIEKTÓW: nazwa katalogu ("folderu") siedzi w kolumnie J arkusza _OBIEKTY. Funkcje poniżej zapisują WYŁĄCZNIE tę kolumnę:
// nazwy obiektów, typy, lokalizacje central i wszystkie pozostałe dane obiektów pozostają nietknięte.
const KAT_IDX = 9;                    // kolumna J (indeks od 0), gdy nagłówek "katalog" nie istnieje
const KAT_LOG_TAB = "_KATALOGI_LOG";
function _katKey(s){ return String(s||"").replace(/\s+/g," ").trim().toLowerCase(); }
function _katClean(s){ return String(s||"").replace(/[\r\n\t]+/g," ").replace(/\s+/g," ").trim().slice(0,80); }
function _katRead(ss){
  const sh=ss.getSheetByName(OBIEKTY_TAB); if(!sh) return {sh:null,col:KAT_IDX,rows:[]};
  const data=sh.getDataRange().getValues();
  const headers=(data[0]||[]).map(function(h){ return String(h).trim().toLowerCase(); });
  let col=headers.indexOf("katalog"); if(col<0) col=KAT_IDX;
  const rows=[];
  for(let r=1;r<data.length;r++){
    const row=data[r], nm=String(row[0]||"").trim(); if(!nm) continue;
    rows.push({r:r+1,obiekt:nm,typ:String(row[1]||"").trim(),aktywny:!(row[5]===false||String(row[5]).toLowerCase()==="nie"),katalog:_katClean(row[col])});
  }
  return {sh:sh,col:col,rows:rows};
}
function _katBuild(rows){
  const map={}, bez=[];
  rows.forEach(function(x){
    const o={obiekt:x.obiekt,typ:x.typ,aktywny:x.aktywny};
    if(!x.katalog){ bez.push(o); return; }
    const k=_katKey(x.katalog); if(!map[k]) map[k]={nazwa:x.katalog,obiekty:[]}; map[k].obiekty.push(o);
  });
  const cmp=function(a,b){ return String(a).localeCompare(String(b),"pl",{numeric:true,sensitivity:"base"}); };
  const katalogi=Object.keys(map).map(function(k){ return map[k]; }).sort(function(a,b){ return cmp(a.nazwa,b.nazwa); });
  katalogi.forEach(function(k){ k.obiekty.sort(function(a,b){ return cmp(a.obiekt,b.obiekt); }); });
  bez.sort(function(a,b){ return cmp(a.obiekt,b.obiekt); });
  const ver=_authHex(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, rows.map(function(x){ return x.obiekt+"|"+x.typ+"|"+x.katalog+"|"+x.aktywny; }).join("\n")));
  return {katalogi:katalogi,bez:bez,ver:ver};
}
function _katGet(params){
  const d=_katRead(getSS()), b=_katBuild(d.rows);
  if(params.have && String(params.have)===b.ver) return {ok:1,same:true,ver:b.ver};
  return {ok:1,ver:b.ver,katalogi:b.katalogi,bez:b.bez,razem:d.rows.length};
}
// kto może zmieniać katalogi: admin albo profil z czasowym uprawnieniem nadanym przez admina (tryb "wymagany"); w trybie wyłączonym jak dotąd
function _katPerm(params){
  if(_authTryb()!=="wymagany") return {ok:true,kto:"admin (PIN)"};
  const v=_authVerify(params._pid,params._tok); if(!v.ok) return {ok:false};
  if(v.p.rola==="admin") return {ok:true,kto:v.p.nazwa};
  const st=_authFnState(v.p,"katalogi",_authNow(0));
  if(st.wl) return {ok:true,kto:v.p.nazwa,tymczasowo:st.stan==="czas"};
  return {ok:false};
}
// zapis wielu komórek jednej kolumny jednym odczytem i jednym zapisem (pojedyncze setValue w pętli bywa bardzo wolne w prawdziwym Arkuszu)
function _katWriteCol(sh,col,list){
  if(!list.length) return;
  let lo=1e9, hi=0; list.forEach(function(x){ if(x.r<lo) lo=x.r; if(x.r>hi) hi=x.r; });
  const rng=sh.getRange(lo,col+1,hi-lo+1,1), vals=rng.getValues();
  list.forEach(function(x){ vals[x.r-lo][0]=x.v; });
  rng.setValues(vals);
}
function _katLogSheet(ss){
  let sh=ss.getSheetByName(KAT_LOG_TAB);
  if(!sh){ sh=ss.insertSheet(KAT_LOG_TAB); sh.getRange(1,1,1,6).setValues([["id","czas","kto","opis","zmiany (wiersz, było, jest)","cofnięto"]]); }
  return sh;
}
function _katApply(ss,pay,kto){
  const d=_katRead(ss); if(!d.sh) return {ok:0,powod:"brak_arkusza"};
  if(pay.undo) return _katUndo(ss,d,String(pay.undo),kto);
  const ops=Array.isArray(pay.ops)?pay.ops:null; if(!ops||!ops.length||ops.length>50) return {ok:0,powod:"dane"};
  const canon={}, byName={}, orig={}, cur={}, nieznane=[]; let total=0;
  d.rows.forEach(function(x){
    orig[x.r]=x.katalog; cur[x.r]=x.katalog;
    if(x.katalog&&!canon[_katKey(x.katalog)]) canon[_katKey(x.katalog)]=x.katalog;
    (byName[_katKey(x.obiekt)]=byName[_katKey(x.obiekt)]||[]).push(x);
  });
  const canonOf=function(n){ const k=_katKey(n); if(!canon[k]) canon[k]=n; return canon[k]; };
  const rowsOf=function(names){ const out=[]; (Array.isArray(names)?names:[]).forEach(function(n){ const rs=byName[_katKey(n)]; if(!rs){ nieznane.push(String(n)); return; } rs.forEach(function(x){ out.push(x.r); }); total++; }); return out; };
  const opis=[];
  for(let i=0;i<ops.length;i++){
    const o=ops[i]||{};
    if(o.op==="przypisz"){
      const kat=_katClean(o.katalog); if(!kat) return {ok:0,powod:"dane"};
      const c=canonOf(kat); rowsOf(o.obiekty).forEach(function(r){ cur[r]=c; }); opis.push("przypisz→"+c);
    } else if(o.op==="usun"){
      rowsOf(o.obiekty).forEach(function(r){ cur[r]=""; }); opis.push("usuń z katalogu");
    } else if(o.op==="zmienNazwe"){
      const z=_katKey(o.z), na=_katClean(o.na); if(!z||!na) return {ok:0,powod:"dane"};
      const c=canonOf(na); Object.keys(cur).forEach(function(r){ if(_katKey(cur[r])===z) cur[r]=c; }); opis.push("zmiana nazwy "+o.z+"→"+c);
    } else if(o.op==="usunKatalog"){
      const z=_katKey(o.katalog); if(!z) return {ok:0,powod:"dane"};
      Object.keys(cur).forEach(function(r){ if(_katKey(cur[r])===z) cur[r]=""; }); opis.push("usunięto katalog "+o.katalog);
    } else return {ok:0,powod:"op"};
    if(total>1500) return {ok:0,powod:"dane"};
  }
  const zm=[]; Object.keys(cur).forEach(function(r){ if(cur[r]!==orig[r]) zm.push({r:Number(r),s:orig[r],n:cur[r]}); });
  if(!zm.length) return {ok:1,zmiany:0,nieznane:nieznane,ver:_katBuild(d.rows).ver};
  if(zm.length>1500) return {ok:0,powod:"dane"};
  const zmJson=JSON.stringify(zm);
  if(zmJson.length>45000) return {ok:0,powod:"za_duzo"};                       // komórka dziennika ma limit 50 000 znaków — odmowa PRZED zapisem
  const hc=d.sh.getRange(1,d.col+1);
  if(!String(hc.getValue()||"").trim()) hc.setValue("katalog").setBackground("#37474f").setFontColor("#ffffff").setFontWeight("bold");
  _katWriteCol(d.sh,d.col,zm.map(function(x){ return {r:x.r,v:x.n}; }));       // jedyny zapis: kolumna katalogu
  const id="k"+_authRandHex(8);
  _katLogSheet(ss).appendRow([id,_authNow(0),kto||"?",opis.join("; ").slice(0,300),zmJson,""]);
  return {ok:1,zmiany:zm.length,logId:id,nieznane:nieznane,ver:_katBuild(_katRead(ss).rows).ver};
}
function _katUndo(ss,d,id,kto){
  const lg=_katLogSheet(ss), data=lg.getDataRange().getValues();
  for(let r=1;r<data.length;r++){
    if(String(data[r][0])!==id) continue;
    if(String(data[r][5]||"")) return {ok:0,powod:"juz_cofniete"};
    let zm; try{ zm=JSON.parse(String(data[r][4])); }catch(e){ return {ok:0,powod:"dane"}; }
    const now={}; d.rows.forEach(function(x){ now[x.r]=x.katalog; });
    let cofniete=0, pominiete=0; const back=[];
    zm.forEach(function(x){ if(now[x.r]===x.n){ back.push({r:x.r,v:x.s}); cofniete++; } else pominiete++; });
    _katWriteCol(d.sh,d.col,back);
    lg.getRange(r+1,6).setValue("cofnięto "+_authNow(0)+" ("+(kto||"?")+")");
    return {ok:1,cofniete:cofniete,pominiete:pominiete,ver:_katBuild(_katRead(ss).rows).ver};
  }
  return {ok:0,powod:"nie_znaleziono"};
}
// ═══ KAT-END ══════════════════════════════════════════════════════════
// ════════════════════════════════════════════════════════════════════
// build 181 — EXCEL Z PROTOKOŁU NA MAILA SERWISU (~2 h po wysłaniu protokołu)
// Moduł niezależny: nie zmienia arkuszy bazy. Lista wysłanych = ustawienia skryptu (EXCELMAIL_SENT).
// Jednorazowo uruchom: excelMailInstaluj()  (nadaje uprawnienia, oznacza istniejące protokoły jako „wysłane”, włącza wyzwalacz co 15 min)
// Wyłączenie: excelMailWylacz()
// ════════════════════════════════════════════════════════════════════
const EMAIL_SERWIS = EMAIL_POWIADOMIEN;
const EXCELMAIL_OPOZNIENIE_MIN = 120;   // wysyłka po 2 godzinach od zapisu protokołu
const EXCELMAIL_MAX_WIEK_H = 48;        // starszych niż 48 h nie wysyłamy (zabezpieczenie)

var XM = (function(){
  var W=[5,32,30,18,12,12,12,12,30];
  var LAST=W.length;
  function colL(i){ return String.fromCharCode(65+i); }
  function esc(s){ return String(s==null?'':s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function txt(v){ if(v==null) return ''; var s=String(v).trim(); return s; }
  function dash(v){ var s=txt(v); return (s===''||s==='-'||s==='—')?'-':s; }
  // ── style (indeksy cellXfs) ──
  var S={def:0,title:1,sub:2,sect:3,lab:4,val:5,th:6,td:7,tdc:8,ok:9,bad:10,warn:11,note:12};
  var STYLES='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
   +'<fonts count="6"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="15"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>'
   +'<font><i/><sz val="10"/><color rgb="FF666666"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF1F3864"/><name val="Calibri"/></font></fonts>'
   +'<fills count="9"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'
   +'<fill><patternFill patternType="solid"><fgColor rgb="FFE8360A"/></patternFill></fill>'   // 2 tytuł
   +'<fill><patternFill patternType="solid"><fgColor rgb="FF37474F"/></patternFill></fill>'   // 3 sekcja
   +'<fill><patternFill patternType="solid"><fgColor rgb="FFF2F2F2"/></patternFill></fill>'   // 4 etykieta
   +'<fill><patternFill patternType="solid"><fgColor rgb="FFD9E1F2"/></patternFill></fill>'   // 5 nagłówek tabeli
   +'<fill><patternFill patternType="solid"><fgColor rgb="FFC6EFCE"/></patternFill></fill>'   // 6 ok
   +'<fill><patternFill patternType="solid"><fgColor rgb="FFFFC7CE"/></patternFill></fill>'   // 7 błąd
   +'<fill><patternFill patternType="solid"><fgColor rgb="FFFFEB9C"/></patternFill></fill></fills>'; // 8 uwaga
  var B='<border><left style="thin"><color rgb="FFBFBFBF"/></left><right style="thin"><color rgb="FFBFBFBF"/></right><top style="thin"><color rgb="FFBFBFBF"/></top><bottom style="thin"><color rgb="FFBFBFBF"/></bottom><diagonal/></border>';
  STYLES+='<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>'+B+'</borders>'
   +'<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="13">'
   +'<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
   +'<xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1" indent="1"/></xf>'
   +'<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>'
   +'<xf numFmtId="0" fontId="4" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>'
   +'<xf numFmtId="0" fontId="1" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="top" wrapText="1"/></xf>'
   +'<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="top" wrapText="1"/></xf>'
   +'<xf numFmtId="0" fontId="5" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>'
   +'<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="top" wrapText="1"/></xf>'
   +'<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>'
   +'<xf numFmtId="0" fontId="1" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>'
   +'<xf numFmtId="0" fontId="1" fillId="7" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>'
   +'<xf numFmtId="0" fontId="1" fillId="8" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>'
   +'<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="top" wrapText="1" indent="1"/></xf>'
   +'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  // ── budowniczy arkusza ──
  function Sheet(){ this.rows=[]; this.merges=[]; }
  Sheet.prototype.row=function(cells,height){ this.rows.push({cells:cells,h:height}); return this.rows.length; };
  function lines(s,w){ var n=0; String(s==null?'':s).split(/\r?\n/).forEach(function(l){ n+=Math.max(1,Math.ceil(l.length*1.08/Math.max(1,w))); }); return n; }
  Sheet.prototype.title=function(t){ this.merges.push('A'+(this.rows.length+1)+':'+colL(LAST-1)+(this.rows.length+1)); this.row([{c:0,v:t,s:S.title}],30); };
  Sheet.prototype.sub=function(t){ this.merges.push('A'+(this.rows.length+1)+':'+colL(LAST-1)+(this.rows.length+1)); this.row([{c:0,v:t,s:S.sub}],18); };
  Sheet.prototype.gap=function(){ this.row([],8); };
  Sheet.prototype.sect=function(t){ var r=this.rows.length+1; this.merges.push('A'+r+':'+colL(LAST-1)+r); this.row([{c:0,v:t,s:S.sect}],21); };
  Sheet.prototype.kv=function(label,val,opt){
    opt=opt||{}; var r=this.rows.length+1, v=(opt.raw?txt(val):dash(val));
    this.merges.push('A'+r+':B'+r); this.merges.push('C'+r+':'+colL(LAST-1)+r);
    var wv=0; for(var i=2;i<LAST;i++) wv+=W[i];
    var n=Math.max(lines(label,W[0]+W[1]),lines(v,wv));
    var cells=[{c:0,v:label,s:S.lab},{c:1,v:'',s:S.lab},{c:2,v:v,s:opt.s||S.val}]; for(var j=3;j<LAST;j++) cells.push({c:j,v:'',s:opt.s||S.val});
    this.row(cells,Math.max(18,n*15+4));
  };
  // dwie pary etykieta/wartość w jednym wierszu
  Sheet.prototype.kv2=function(l1,v1,l2,v2){
    var r=this.rows.length+1; this.merges.push('A'+r+':B'+r); this.merges.push('C'+r+':D'+r); this.merges.push('E'+r+':G'+r); this.merges.push('H'+r+':I'+r);
    var n=Math.max(lines(l1,W[0]+W[1]),lines(dash(v1),W[2]+W[3]),lines(l2,W[4]+W[5]+W[6]),lines(dash(v2),W[7]+W[8]));
    this.row([{c:0,v:l1,s:S.lab},{c:1,v:'',s:S.lab},{c:2,v:dash(v1),s:S.val},{c:3,v:'',s:S.val},{c:4,v:l2,s:S.lab},{c:5,v:'',s:S.lab},{c:6,v:'',s:S.lab},{c:7,v:dash(v2),s:S.val},{c:8,v:'',s:S.val}],Math.max(18,n*15+4));
  };
  // tabela: spec = [{c:kolumna,w:szer. (do wysokości; przy scaleniu suma),to:ostatnia kolumna scalenia}]
  Sheet.prototype.th=function(spec){ var cells=[],self=this,r=this.rows.length+1,n=1;
    spec.forEach(function(sp){ cells.push({c:sp.c,v:sp.t,s:S.th}); var to=sp.to||sp.c; for(var k=sp.c+1;k<=to;k++) cells.push({c:k,v:'',s:S.th}); if(to>sp.c) self.merges.push(colL(sp.c)+r+':'+colL(to)+r); var w=0; for(var q=sp.c;q<=to;q++) w+=W[q]; n=Math.max(n,lines(sp.t,w)); });
    this.row(cells,Math.max(20,n*15+4)); };
  Sheet.prototype.td=function(spec){ var cells=[],self=this,r=this.rows.length+1,n=1;
    spec.forEach(function(sp){ cells.push({c:sp.c,v:sp.v,s:sp.s||S.td}); var to=sp.to||sp.c; for(var k=sp.c+1;k<=to;k++) cells.push({c:k,v:'',s:sp.s||S.td}); if(to>sp.c) self.merges.push(colL(sp.c)+r+':'+colL(to)+r); var w=0; for(var q=sp.c;q<=to;q++) w+=W[q]; n=Math.max(n,lines(sp.v,w)); });
    this.row(cells,Math.max(18,n*15+4)); };
  Sheet.prototype.xml=function(){
    var out='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>'
      +'<sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>';
    W.forEach(function(w,i){ out+='<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>'; });
    out+='</cols><sheetData>';
    this.rows.forEach(function(r,ri){
      out+='<row r="'+(ri+1)+'"'+(r.h?' ht="'+r.h+'" customHeight="1"':'')+'>';
      r.cells.forEach(function(c){
        var ref=colL(c.c)+(ri+1), v=c.v;
        if(v===''||v==null) out+='<c r="'+ref+'" s="'+(c.s||0)+'"/>';
        else if(typeof v==='number') out+='<c r="'+ref+'" s="'+(c.s||0)+'"><v>'+v+'</v></c>';
        else out+='<c r="'+ref+'" s="'+(c.s||0)+'" t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>';
      }); out+='</row>';
    });
    out+='</sheetData>';
    if(this.merges.length) out+='<mergeCells count="'+this.merges.length+'">'+this.merges.map(function(m){ return '<mergeCell ref="'+m+'"/>'; }).join('')+'</mergeCells>';
    out+='<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
    return out;
  };

  // ── słowniki ──
  var TYPY={SSP:'SSP – System Sygnalizacji Pożarowej',DSO:'DSO – Dźwiękowy System Ostrzegawczy',DSG:'DSG – Detekcja i Sygnalizacja Gazów',SO_EL:'SO – Oddymianie elektryczne',SO_PN:'SO – Oddymianie pneumatyczne',PSP:'PSP – System Powiadamiania Pożarowego',DSP:'DSP – Detekcja i Sygnalizacja Pożaru',SUG:'SUG – Stałe Urządzenia Gaśnicze',GASN:'Gaśnice – przegląd sprzętu',HYDR:'Hydranty – pomiar ciśnień',ODD_EL:'Oddymianie elektryczne (uproszczony)',ODD_PN:'Oddymianie pneumatyczne (uproszczony)',ODD_GR:'Oddymianie grawitacyjne',ODD_ME:'Oddymianie mechaniczne',Inne:'Inne instalacje',awaryjny:'Serwisowy (awaryjny)'};
  var RODZ={przeglad:'Przegląd',awaryjny:'Serwisowy',odbiorowy:'Odbiorowy',konserwacja:'Konserwacja',kwartalny:'Przegląd kwartalny',polroczny:'Przegląd półroczny',roczny:'Przegląd roczny'};
  var TYTUL={DSG:'PROTOKÓŁ Z SPRAWDZENIA DZIAŁANIA SYSTEMU DETEKCJI GAZÓW',GASN:'FORMULARZ SERWISOWY PRZEGLĄDU SPRZĘTU PPOŻ',HYDR:'PROTOKÓŁ PRZEGLĄDU HYDRANTÓW WEWNĘTRZNYCH',awaryjny:'PROTOKÓŁ SERWISOWY'};

  function wynikStyl(w){ w=String(w||''); if(/^nie/i.test(w)||/niesprawn|błąd|blad/i.test(w)) return S.bad; if(/uwag/i.test(w)) return S.warn; return w?S.ok:S.val; }
  function chkTxt(s){ return s==='ok'?'OK':s==='fail'?'BŁĄD':s==='na'?'N/D':'-'; }
  function chkSt(s){ return s==='ok'?S.ok:s==='fail'?S.bad:S.tdc; }
  function arr(x){ if(typeof x==='string'){ try{ x=JSON.parse(x); }catch(e){ x=[]; } } return Array.isArray(x)?x:[]; }
  function dtp(ts){ try{ var d=new Date(ts); return isNaN(d)?'':d.toLocaleString('pl-PL'); }catch(e){ return ''; } }

  function buildSheet(p,ctx){
    var typ=p.typ, tab=(typ==='GASN'||typ==='HYDR'), sh=new Sheet();
    var of=(ctx&&ctx.of)||{nazwa:'',adres:'',jest:false};
    sh.title(TYTUL[typ]||'PROTOKÓŁ PRZEGLĄDU INSTALACJI PRZECIWPOŻAROWEJ');
    sh.sub('Twoja Firma Sp. z o.o.  |  www.twojafirma.pl  |  wysłano z aplikacji: '+(p.wyslano||'-'));
    sh.gap();
    sh.sect('DANE PROTOKOŁU');
    sh.kv2('Zapisano w bazie',p.wyslano,'Data przeglądu',p.data);
    sh.kv2('Typ instalacji',TYPY[p.typInstalacji||typ]||TYPY[typ]||typ,'Rodzaj przeglądu',RODZ[p.rodzaj]||p.rodzaj||(typ==='awaryjny'?'Serwisowy':''));
    sh.kv2('Serwisant',p.serwisant,'Nr uprawnień serwisanta',p.uprawnienia);
    sh.gap();
    sh.sect('OBIEKT');
    sh.kv('Obiekt (nazwa robocza)',p.obiekt);
    sh.kv('Nazwa oficjalna',of.nazwa&&of.nazwa!==p.obiekt?of.nazwa:(of.jest?of.nazwa:''));
    sh.kv('Adres oficjalny',of.adres||p.adres||p.lokalizacjaCentral);
    if(!tab){ sh.kv2('Model centrali',p.modelCentrali,'Ilość central',p.iloscCentral); sh.kv('Lokalizacja centrali',p.lokalizacjaCentral); }
    sh.gap();

    if(typ==='DSG'){
      sh.sect('CZYNNOŚCI SPRAWDZAJĄCE — TABELA DETEKTORÓW');
      sh.th([{c:0,t:'Lp.'},{c:1,t:'Urządzenie'},{c:2,t:'Miejsce instalacji'},{c:3,t:'Wykrywany gaz'},{c:4,t:'Wynik sprawdzenia',to:5}]);
      var dd=arr(p.dsgDetektory);
      if(!dd.length) sh.td([{c:0,v:'-',s:S.tdc},{c:1,v:'Brak pozycji',to:5}]);
      dd.forEach(function(r,i){ sh.td([{c:0,v:r.lp||i+1,s:S.tdc},{c:1,v:r.model||''},{c:2,v:r.lok||''},{c:3,v:r.gaz||''},{c:4,v:r.wynik||'Sprawny',to:5,s:wynikStyl(r.wynik||'Sprawny')}]); });
      var sp=dd.filter(function(r){ return (r.wynik||'Sprawny')==='Sprawny'; }).length;
      sh.gap();
      sh.sect('WYNIK I UWAGI');
      sh.kv('Stan systemu',dd.length?(sp===dd.length?'System detekcji gazów znajduje się w pełnej sprawności technicznej.':'Część detektorów niesprawna ('+sp+' z '+dd.length+' sprawnych).'):'',{s:dd.length&&sp!==dd.length?S.bad:S.val});
      sh.kv('Uwagi do sprawdzenia',p.dsgUwagi);
      sh.kv('Termin następnej kontroli',p.dsgNastepnaKontrola);
    } else if(tab){
      var poz=arr(p.tabPoz);
      var fm=function(x){return x;};
      sh.sect(typ==='HYDR'?'HYDRANTY — POMIAR CIŚNIEŃ':'SPRZĘT — GAŚNICE');
      sh.kv2('Przegląd za okres od',fm(p.tabOd),'do',fm(p.tabDo));
      sh.gap();
      if(typ==='HYDR'){
        sh.th([{c:0,t:'Lp.'},{c:1,t:'Lokalizacja hydrantu'},{c:2,t:'Uwagi'},{c:3,t:'DN'},{c:4,t:'Ciśn. statyczne [bar]',to:5-0},{c:6,t:'Ciśn. dynamiczne [bar]',to:7}]);
        poz.forEach(function(r,i){ sh.td([{c:0,v:i+1,s:S.tdc},{c:1,v:r.lok||''},{c:2,v:r.uw||''},{c:3,v:r.dn||'',s:S.tdc},{c:4,v:r.ps||'',to:5,s:S.tdc},{c:6,v:r.pd||'',to:7,s:S.tdc}]); });
      } else {
        sh.th([{c:0,t:'Lp.'},{c:1,t:'Lokalizacja'},{c:2,t:'Wyposażenie'},{c:3,t:'Producent'},{c:4,t:'Ilość'},{c:5,t:'Spr.'},{c:6,t:'Remont'},{c:7,t:'Stan'},{c:8,t:'Uwagi'}]);
        poz.forEach(function(r,i){ var st=r.stan==='rem'?'Do REM.':r.stan==='kas'?'Do KAS.':''; sh.td([{c:0,v:i+1,s:S.tdc},{c:1,v:r.lok||''},{c:2,v:r.wyp||''},{c:3,v:r.prod||''},{c:4,v:r.il||'',s:S.tdc},{c:5,v:r.spr?'TAK':'',s:S.tdc},{c:6,v:r.rem||'',s:S.tdc},{c:7,v:st,s:st?S.warn:S.tdc},{c:8,v:r.uw||''}]); });
      }
      if(!poz.length) sh.td([{c:0,v:'-',s:S.tdc},{c:1,v:'Brak pozycji',to:8}]);
      sh.td([{c:0,v:'Razem pozycji: '+poz.length,to:8,s:S.note}]);
      sh.gap();
      sh.sect('WYNIK I UWAGI');
      sh.kv('Wynik przeglądu',p.wynik,{s:wynikStyl(p.wynik)});
      sh.kv('Uwagi przeglądu',p.tabUwagi);
      sh.kv('Następny przegląd',fm(p.tabNastepny));
    } else {
      if(typ!=='awaryjny' && p.rodzaj!=='awaryjny'){
        var it=(ctx&&ctx.items)||[];
        sh.sect('LISTA KONTROLNA');
        sh.th([{c:0,t:'Lp.'},{c:1,t:'Punkt kontrolny',to:7},{c:8,t:'Wynik'}]);
        if(!it.length) sh.td([{c:0,v:'-',s:S.tdc},{c:1,v:'Brak wypełnionych punktów',to:8}]);
        var cnt={ok:0,fail:0,na:0};
        it.forEach(function(x,i){ var s=p.checklist&&p.checklist[x.id]; if(s==='ok')cnt.ok++; else if(s==='fail')cnt.fail++; else if(s==='na')cnt.na++; sh.td([{c:0,v:i+1,s:S.tdc},{c:1,v:x.l||x.id,to:7},{c:8,v:chkTxt(s),s:chkSt(s)}]); });
        sh.td([{c:0,v:'Podsumowanie listy: OK '+cnt.ok+' · BŁĄD '+cnt.fail+' · N/D '+cnt.na,to:8,s:S.note}]);
        sh.gap();
      }
      sh.sect('WYNIK I UWAGI');
      if(typ!=='awaryjny'&&p.rodzaj!=='awaryjny') sh.kv('Wynik przeglądu',p.wynik,{s:wynikStyl(p.wynik)});
    }
    // wspólne pola tekstowe
    sh.kv('Usterki / uszkodzenia',p.usterki||'Brak');
    sh.kv('Zalecenia do uszkodzeń',p.zalecenia);
    sh.kv('Nieprawidłowości',p.nieprawidlowosci);
    sh.kv('Zalecenia do nieprawidłowości',p.zalecenieNieprawidl);
    sh.kv('Uwagi inwestora / zleceniodawcy',p.uwagiInwestora);
    sh.kv('Adnotacje do biura',p.adnotacjeBiuro);
    sh.kv('Info do kolejnego serwisu',p.infoKolejnySerwis);
    sh.gap();
    sh.sect('SERWIS I PRZEDSTAWICIEL');
    sh.kv2('Liczba osób w serwisie',p.serwisOsoby,'Czas serwisu',p.serwisCzas);
    sh.kv('Dojazd',p.serwisDojazd);
    sh.kv2('Przedstawiciel obiektu',p.przedstawiciel,'Firma obiektu',p.firmaObiektu);
    sh.kv('Nr uprawnień przedstawiciela',p.uprawnieniaPrzedst);
    var h=arr(p._historia);
    if(h.length){
      sh.gap(); sh.sect('HISTORIA ZMIAN');
      sh.th([{c:0,t:'Lp.'},{c:1,t:'Kto'},{c:2,t:'Kiedy'},{c:3,t:'Opis zmiany',to:8}]);
      h.forEach(function(x,i){ sh.td([{c:0,v:i+1,s:S.tdc},{c:1,v:x.kto||''},{c:2,v:x.kiedy||''},{c:3,v:x.opis||'',to:8}]); });
    }
    return sh;
  }


  function zipFiles(files){
    var blobs=files.map(function(f){ return Utilities.newBlob(f.data,'application/xml',f.name); });
    return Utilities.zip(blobs,'x.zip').setName('x.zip');
  }
  function buildXlsxBlob(p,ctx,fileName){
    var sh=buildSheet(p,ctx);
    var files=[
      {name:'[Content_Types].xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'},
      {name:'_rels/.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
      {name:'xl/workbook.xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Protokół" sheetId="1" r:id="rId1"/></sheets></workbook>'},
      {name:'xl/_rels/workbook.xml.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'},
      {name:'xl/styles.xml',data:STYLES},
      {name:'xl/worksheets/sheet1.xml',data:sh.xml()}
    ];
    var zb=zipFiles(files);
    return Utilities.newBlob(zb.getBytes(),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',fileName);
  }
  return {build:buildXlsxBlob};
})();

// ── wszystkie protokoły (jak w liście aplikacji) ──
function _xmWszystkie(ss){
  const out=[];
  getAllProtokoly(ss).forEach(function(p){ if(p && p.typ!=="DSG") out.push(p); });
  const dsg=ss.getSheetByName("💨 DSG");
  if(dsg){ try{ readDSGRows(dsg).forEach(function(p){ out.push(p); }); }catch(e){ Logger.log("xm DSG: "+e); } }
  return out;
}
function _xmKlucz(p){ return String(p.uid||p.id||""); }
function _xmTs(p){ const m=String(p.wyslano||"").match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})/); if(!m) return 0;
  // czas z arkusza jest w strefie Europe/Warsaw
  const iso=m[1]+"-"+m[2]+"-"+m[3]+"T"+m[4]+":"+m[5]+":"+m[6];
  const probe=Utilities.parseDate(iso,"Europe/Warsaw","yyyy-MM-dd'T'HH:mm:ss"); return probe.getTime(); }
function _xmSentGet(){ try{ return JSON.parse(PropertiesService.getScriptProperties().getProperty("EXCELMAIL_SENT")||"{}")||{}; }catch(e){ return {}; } }
function _xmSentPut(o){
  let keys=Object.keys(o);
  let txt=JSON.stringify(o);
  if(txt.length>8500){ keys.sort(function(a,b){ return o[a]-o[b]; }); while(txt.length>8000 && keys.length){ delete o[keys.shift()]; txt=JSON.stringify(o); } }
  PropertiesService.getScriptProperties().setProperty("EXCELMAIL_SENT",txt);
}
function _xmOf(ss,p){
  try{
    const n=String(p.obiekt||"").trim().toLowerCase(), typ=String(p.typ||"").toUpperCase();
    const pas=getAllObiekty(ss).filter(function(o){ return String(o.obiekt||"").trim().toLowerCase()===n && (o.nazwaOf||o.adresOf); });
    const o=pas.filter(function(x){ return String(x.typ||"").toUpperCase()===typ; })[0]||pas[0];
    if(o) return {nazwa:String(o.nazwaOf||"").trim(),adres:String(o.adresOf||"").trim(),jest:true};
  }catch(e){}
  return {nazwa:"",adres:"",jest:false};
}
function _xmItems(p){
  const lab={}; Object.keys(CHECKLISTS).forEach(function(k){ CHECKLISTS[k].forEach(function(it){ if(!lab[it.id]) lab[it.id]=it.l; }); });
  const lista=(CHECKLISTS[p.typ]||CHECKLISTS["Inne"]||[]);
  const seen={}, out=[];
  lista.forEach(function(it){ if(p.checklist && p.checklist[it.id]){ out.push({id:it.id,l:it.l}); seen[it.id]=1; } });
  Object.keys(p.checklist||{}).forEach(function(id){ if(!seen[id]) out.push({id:id,l:lab[id]||id}); });
  return out;
}
function _xmWyslij(ss,p){
  const of=_xmOf(ss,p);
  const nazwaPliku=("Protokol_"+(p.typ||"")+"_"+(p.data||"")+"_"+String(p.obiekt||"").replace(/[^A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż]+/g,"-").slice(0,40)).replace(/-+$/,"")+".xlsx";
  const blob=XM.build(p,{of:of,items:_xmItems(p)},nazwaPliku);
  const nazwa=(of.nazwa||p.obiekt||"-");
  const html='<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5">'
    +'<p>W załączeniu protokół w formacie Excel (wysłany z aplikacji Twoja Firma Sp. z o.o. ok. 2 godziny temu).</p>'
    +'<table style="border-collapse:collapse;font-size:14px">'
    +'<tr><td style="padding:3px 12px 3px 0;color:#666">Obiekt</td><td><b>'+nazwa+'</b></td></tr>'
    +'<tr><td style="padding:3px 12px 3px 0;color:#666">Typ / rodzaj</td><td>'+(p.typ||"-")+" / "+(p.rodzaj||"-")+'</td></tr>'
    +'<tr><td style="padding:3px 12px 3px 0;color:#666">Data przeglądu</td><td>'+(p.data||"-")+'</td></tr>'
    +'<tr><td style="padding:3px 12px 3px 0;color:#666">Serwisant</td><td>'+(p.serwisant||"-")+'</td></tr>'
    +'<tr><td style="padding:3px 12px 3px 0;color:#666">Wynik</td><td>'+(p.wynik||"-")+'</td></tr></table>'
    +'<p style="color:#888;font-size:12px">Wiadomość wygenerowana automatycznie.</p></div>';
  MailApp.sendEmail({to:EMAIL_SERWIS,subject:"Protokół "+(p.typ||"")+" — "+nazwa+" — "+(p.data||""),htmlBody:html,attachments:[blob]});
}
// wyzwalacz co 15 min
function excelMailTick(){
  const lock=LockService.getScriptLock(); if(!lock.tryLock(20000)) return;
  try{
    const ss=getSS(), now=Date.now(), sent=_xmSentGet();
    let n=0;
    _xmWszystkie(ss).forEach(function(p){
      const k=_xmKlucz(p); if(!k || sent[k]) return;
      const ts=_xmTs(p); if(!ts) return;
      const wiekMin=(now-ts)/60000;
      if(wiekMin<EXCELMAIL_OPOZNIENIE_MIN) return;            // jeszcze za wcześnie — można poprawiać
      if(wiekMin>EXCELMAIL_MAX_WIEK_H*60){ sent[k]=ts; return; }  // za stary — pomijamy (bez maila)
      if(n>=15) return;                                       // limit na jedno uruchomienie
      try{ _xmWyslij(ss,p); sent[k]=ts; n++; }catch(err){ Logger.log("excelMail "+k+": "+err); }
    });
    _xmSentPut(sent);
  } finally { lock.releaseLock(); }
}
function excelMailInstaluj(){
  const ss=getSS(), sent=_xmSentGet(), now=Date.now();
  _xmWszystkie(ss).forEach(function(p){ const k=_xmKlucz(p); const ts=_xmTs(p); if(k && ts && (now-ts)/60000>=EXCELMAIL_OPOZNIENIE_MIN) sent[k]=ts; });
  _xmSentPut(sent);
  excelMailWylacz();
  ScriptApp.newTrigger("excelMailTick").timeBased().everyMinutes(15).create();
  Logger.log("Włączono wysyłkę Excela na "+EMAIL_SERWIS+" (co 15 min). Oznaczono jako wysłane: "+Object.keys(sent).length);
}
function excelMailWylacz(){
  ScriptApp.getProjectTriggers().forEach(function(t){ if(t.getHandlerFunction()==="excelMailTick") ScriptApp.deleteTrigger(t); });
}
// test: wysyła Excel ostatniego protokołu na EMAIL_SERWIS (bez zmiany listy wysłanych)
function excelMailTest(){
  const ss=getSS(); const l=_xmWszystkie(ss).filter(function(p){ return _xmTs(p); }).sort(function(a,b){ return _xmTs(b)-_xmTs(a); });
  if(!l.length){ Logger.log("Brak protokołów"); return; }
  _xmWyslij(ss,l[0]); Logger.log("Wysłano test: "+l[0].obiekt);
}

