<?php
// Tar emot en beställning från kassan, sparar den och mejlar företaget och kunden.
// steg "start": kunden har fyllt i sina uppgifter och går till betalningen.
// steg "klar":  kunden har kryssat i att det är betalt.
declare(strict_types=1);
require __DIR__ . '/gemensamt.php';

const NAMN = ['ff' => 'FreshFixer', 'fp' => 'Filterpaket (3 filter)'];

// Öppnas adressen i webbläsaren visas om mottagaren fungerar.
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
    header('Content-Type: text/plain; charset=utf-8');
    exit(ff_las() && ff_spara('test', [])
        ? "Mottagaren är igång och kan spara beställningar.\nGör en provbeställning för att se att mejlen kommer fram."
        : 'FEL: mottagaren kan inte spara filer i mappen api/data.');
}

$in = ff_in();
$fel = fn(string $kod, int $status = 422) => ff_ut(['ok' => false, 'kod' => $kod], $status);

$steg = $in['steg'] ?? '';
$ref = $in['ref'] ?? '';
$nyckel = $in['nyckel'] ?? '';
if (!in_array($steg, ['start', 'klar'], true)
    || !is_string($ref) || !preg_match('/^FF-\d{6}-[A-Z0-9]{4}$/D', $ref)
    || !is_string($nyckel) || !preg_match('/^[a-f0-9]{32}$/D', $nyckel)) {
    $fel('format', 400);
}

// Kundens uppgifter. Samma regler som i kassan.
$kund = [];
foreach ([
    'namn' => '/^.{2,80}$/u',
    'epost' => '/^.{5,120}$/u',
    'telefon' => '/^((\+46|0)[\d\s-]{6,15})?$/D',
    'adress' => '/^.{4,100}$/u',
    'postnr' => '/^\d{3}\s?\d{2}$/D',
    'ort' => '/^.{2,60}$/u',
] as $falt => $regel) {
    $kund[$falt] = ff_rad($in['kund'][$falt] ?? '');
    // Länkar i namn eller adress stoppas, så att ingen kan skicka skräppost via oss.
    if (!preg_match($regel, $kund[$falt]) || preg_match('~://|www\.~i', $kund[$falt])) {
        $fel($falt);
    }
}
if (!filter_var($kund['epost'], FILTER_VALIDATE_EMAIL)) {
    $fel('epost');
}

// Priset räknas om här. Det som webbläsaren skickar används bara som kontroll.
$priser = ff_installning('priser');
$varor = [];
$summa = 0;
foreach ($priser as $id => $pris) {
    $antal = $in['varor'][$id] ?? 0;
    if (!is_int($antal) || $antal < 0 || $antal > 999) {
        $fel('varor');
    }
    if ($antal > 0) {
        $varor[$id] = $antal;
        $summa += $antal * $pris;
    }
}
if (!$varor) {
    $fel('varor');
}
$frakt = $summa >= ff_installning('fri_frakt_fran') ? 0 : ff_installning('frakt');
if (($in['total'] ?? null) !== $summa + $frakt) {
    $fel('pris');
}

$paminnelse = 'Nej';
if (($in['paminnelse']['pa'] ?? false) === true) {
    $sms = ($in['paminnelse']['via'] ?? '') === 'sms';
    $mobil = ff_rad($in['paminnelse']['tel'] ?? '');
    if ($sms && !preg_match('/^(\+46|0)[\d\s-]{6,15}$/D', $mobil)) {
        $fel('paminnelse');
    }
    $paminnelse = 'Ja, varannan månad via ' . ($sms ? "SMS till $mobil" : "e-post till {$kund['epost']}");
}

if (!ff_las()) {
    $fel('lagring', 500);
}
ff_sparr();

$innehall = ['kund' => $kund, 'varor' => $varor, 'frakt' => $frakt, 'total' => $summa + $frakt, 'paminnelse' => $paminnelse];
$gammal = ff_hamta($ref);
if ($gammal && !hash_equals($gammal['nyckel'], hash('sha256', $nyckel))) {
    $fel('upptagen', 409);
}
if ($gammal && $gammal['status'] === 'klar') {
    if ($steg === 'start') {
        ff_ut(['ok' => true]);
    }
    if ($gammal['innehall'] != $innehall) {
        $fel('andrad', 409);
    }
}

$andrad = !$gammal || $gammal['innehall'] != $innehall;
$order = [
    'ref' => $ref,
    'status' => $steg === 'klar' ? 'klar' : 'påbörjad',
    'skapad' => $gammal['skapad'] ?? date('Y-m-d H:i:s'),
    'andrad' => date('Y-m-d H:i:s'),
    'nyckel' => hash('sha256', $nyckel),
    'innehall' => $innehall,
    'mejl' => $gammal['mejl'] ?? ['paborjad' => false, 'kund' => false, 'foretag' => false],
];
if (!ff_spara($ref, $order)) {
    $fel('lagring', 500);
}

$kr = fn(int $n) => number_format($n, 0, ',', ' ') . ' kr';
$rader = implode("\n", array_map(
    fn($id, $antal) => "- $antal st " . NAMN[$id] . ' à ' . $kr($priser[$id]), array_keys($varor), $varor));
$uppgifter = "Ordernummer: $ref\n\nProdukter:\n$rader\nFrakt: " . ($frakt ? $kr($frakt) : 'gratis')
    . "\nTotalt: " . $kr($summa + $frakt)
    . "\n\nLevereras till:\n{$kund['namn']}\n{$kund['adress']}\n{$kund['postnr']} {$kund['ort']}"
    . "\n\nE-post: {$kund['epost']}" . ($kund['telefon'] !== '' ? "\nTelefon: {$kund['telefon']}" : '');
$foretag = ff_installning('foretag');

if ($steg === 'start') {
    // Påbörjade beställningar som aldrig blev klara raderas efter 30 dagar.
    foreach (glob(FF_MAPP . '/FF-*.php') ?: [] as $fil) {
        if (filemtime($fil) < time() - 30 * 86400 && (ff_hamta(basename($fil, '.php'))['status'] ?? '') === 'påbörjad') {
            unlink($fil);
        }
    }
    if (ff_installning('mejla_paborjad') && ($andrad || !$order['mejl']['paborjad'])) {
        $order['mejl']['paborjad'] = ff_mejla($foretag, "Påbörjad beställning $ref",
            "En kund har fyllt i sina uppgifter och gått vidare till betalningen, men är inte klar än.\n\n"
            . 'Skicka inget ännu. Kommer det en Swish-betalning på ' . $kr($summa + $frakt) . " med meddelandet $ref "
            . "hör den till den här kunden.\n\n$uppgifter\n", $kund['epost']);
        ff_spara($ref, $order);
    }
    ff_ut(['ok' => true]);
}

if (!$order['mejl']['kund']) {
    $villkor = trim((string) @file_get_contents(dirname(__DIR__) . '/villkor.txt'));
    $order['mejl']['kund'] = ff_mejla($kund['epost'], "Vi har tagit emot din beställning $ref",
        "Hej!\n\nTack för din beställning hos FreshFix UF. Vi har tagit emot den.\n\n$uppgifter\n"
        . "Påminnelse om filterbyte: $paminnelse\n\n"
        . 'Nu kontrollerar vi din Swish-betalning till ' . ff_installning('swish') . '. Du får ett nytt mejl när '
        . "paketet är på väg.\n\nStämmer något inte? Svara på det här mejlet.\n\nHälsningar\nFreshFix UF\nhttps://freshfix.se\n"
        . ($villkor !== '' ? "\n----------------------------------------\n\n$villkor\n" : ''), $foretag);
}
if (!$order['mejl']['foretag']) {
    $order['mejl']['foretag'] = ff_mejla($foretag, "Ny beställning $ref, " . $kr($summa + $frakt),
        "Kunden har kryssat i att beställningen är betald.\n\n"
        . 'Kontrollera i Swish att ' . $kr($summa + $frakt) . " har kommit in med meddelandet $ref innan ni skickar.\n\n"
        . "$uppgifter\nPåminnelse om filterbyte: $paminnelse\n\n"
        . ($order['mejl']['kund'] ? 'Kunden har fått en bekräftelse via mejl.' : 'OBS: bekräftelsen till kunden gick inte att skicka. Mejla kunden själva.')
        . "\nSvara på det här mejlet för att skriva till kunden.\n", $kund['epost']);
}
ff_spara($ref, $order);
if (!$order['mejl']['foretag']) {
    $fel('mejl', 502);
}
ff_ut(['ok' => true, 'kundmejl' => $order['mejl']['kund']]);
