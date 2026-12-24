<?php
// Tar emot ett ångermeddelande från angra.html, sparar det och skickar mottagningsbevis till kunden.
// Beviset visar vad kunden skrev och när det kom in, som 2 kap. 10 a § lagen (2005:59) om distansavtal kräver.
declare(strict_types=1);
require __DIR__ . '/gemensamt.php';

$in = ff_in();
$fel = fn(string $kod, int $status = 422) => ff_ut(['ok' => false, 'kod' => $kod], $status);

$falt = [];
foreach (['namn' => [2, 80], 'avtal' => [3, 200], 'epost' => [5, 120], 'del' => [0, 300]] as $namn => [$min, $max]) {
    $falt[$namn] = ff_rad($in[$namn] ?? '');
    // Länkar stoppas, så att ingen kan skicka skräppost via oss.
    if (!preg_match('/^.{' . $min . ',' . $max . '}$/u', $falt[$namn]) || preg_match('~://|www\.~i', $falt[$namn])) {
        $fel($namn);
    }
}
if (!filter_var($falt['epost'], FILTER_VALIDATE_EMAIL)) {
    $fel('epost');
}
$omfattning = $in['omfattning'] ?? '';
if (!in_array($omfattning, ['hela', 'del'], true) || ($omfattning === 'del' && $falt['del'] === '')) {
    $fel('del');
}

if (!ff_las()) {
    $fel('lagring', 500);
}
ff_sparr();

$tid = date('Y-m-d \k\l. H:i:s');
$id = 'angra-' . date('ymd-His') . '-' . bin2hex(random_bytes(4));
$data = ['mottaget' => $tid] + $falt + ['omfattning' => $omfattning, 'mejl' => ['kund' => false, 'foretag' => false]];
if (!ff_spara($id, $data)) {
    $fel('lagring', 500);
}

$bevis = "MOTTAGNINGSBEVIS\n\nFreshFix UF har tagit emot ditt meddelande om att du ångrar ditt köp.\n\n"
    . "Mottaget: $tid (svensk tid)\nNamn: {$falt['namn']}\nAvtal: {$falt['avtal']}\n"
    . 'Ångrar: ' . ($omfattning === 'hela' ? 'hela köpet' : $falt['del'])
    . "\nE-post: {$falt['epost']}\n\nDitt meddelande: Jag meddelar härmed att jag frånträder mitt köpeavtal enligt uppgifterna ovan.\n\n"
    . 'Beviset visar att meddelandet har kommit in och när. Spara det.';
$foretag = ff_installning('foretag');

$data['mejl']['kund'] = ff_mejla($falt['epost'], 'Mottagningsbevis för ditt ångermeddelande', "$bevis\n\n"
    . "Så skickar du tillbaka varan och får pengarna tillbaka står i köpvillkoren, punkt 5:\nhttps://freshfix.se/kopvillkor.html#angerratt\n\n"
    . "Har du frågor? Svara på det här mejlet.\n\nHälsningar\nFreshFix UF\n", $foretag);

// Säg till företaget om ordernumret finns bland de sparade beställningarna.
$ref = strtoupper($falt['avtal']);
$order = preg_match('/^FF-\d{6}-[A-Z0-9]{4}$/D', $ref) ? ff_hamta($ref) : null;
$data['mejl']['foretag'] = ff_mejla($foretag, "Ångrat köp: {$falt['avtal']}",
    "En kund har ångrat ett köp på hemsidan.\n\n$bevis\n\n----------------------------------------\n\n"
    . ($order ? "Beställningen finns sparad. Den gjordes {$order['skapad']} av {$order['innehall']['kund']['namn']}, {$order['innehall']['kund']['epost']}.\n"
              : "Hittade ingen sparad beställning med det numret. Leta upp köpet själva. Kunden kan ha skrivit fel eller köpt på annat sätt.\n")
    . "\nGör så här:\n1. Kontrollera att köpet finns och att kunden ångrade sig i tid.\n"
    . "2. Betala tillbaka senast 14 dagar från det mottagna datumet. Ni får vänta tills varan har kommit eller kunden visar att den är skickad.\n"
    . ($data['mejl']['kund'] ? '' : "3. OBS: mottagningsbeviset gick inte att mejla till kunden. Skicka det själva direkt.\n"), $falt['epost']);
ff_spara($id, $data);

ff_ut(['ok' => true, 'bevis' => $bevis, 'mottaget' => $tid, 'kundmejl' => $data['mejl']['kund']]);
