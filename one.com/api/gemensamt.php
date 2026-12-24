<?php
// Gemensamma funktioner för formulären på hemsidan: ta emot, spara och mejla.
declare(strict_types=1);

ini_set('display_errors', '0');
date_default_timezone_set('Europe/Stockholm');

const FF_MAPP = __DIR__ . '/data';
// Varje sparad fil börjar så här, så att innehållet aldrig visas om någon öppnar den i webbläsaren.
const FF_SKYDD = "<?php exit; ?>\n";

function ff_installning(string $namn)
{
    static $i = null;
    $i ??= require __DIR__ . '/installningar.php';
    return $i[$namn];
}

/** Svarar med JSON och avslutar. */
function ff_ut(array $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

/** Läser JSON från en POST. Tar bara emot anrop från den egna sidan. */
function ff_in(): array
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        ff_ut(['ok' => false, 'kod' => 'metod'], 405);
    }
    $fran = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($fran !== '' && preg_replace('~^https?://~', '', $fran) !== ($_SERVER['HTTP_HOST'] ?? '')) {
        ff_ut(['ok' => false, 'kod' => 'ursprung'], 403);
    }
    if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) {
        ff_ut(['ok' => false, 'kod' => 'format'], 415);
    }
    $in = json_decode((string) file_get_contents('php://input', false, null, 0, 20000), true);
    if (!is_array($in)) {
        ff_ut(['ok' => false, 'kod' => 'format'], 400);
    }
    return $in;
}

/** Text på en rad utan styrtecken. Ger '' om något annat än text skickas in. */
function ff_rad($v): string
{
    if (!is_string($v)) {
        return '';
    }
    return trim((string) preg_replace('/[\p{C}\s]+/u', ' ', $v));
}

/** Skapar datamappen och låser den medan ett anrop hanteras. */
function ff_las(): bool
{
    static $las = null;
    if (!is_dir(FF_MAPP) && !@mkdir(FF_MAPP, 0700, true) && !is_dir(FF_MAPP)) {
        return false;
    }
    if (!is_file(FF_MAPP . '/.htaccess')) {
        @file_put_contents(FF_MAPP . '/.htaccess',
            "<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n");
    }
    $las = @fopen(FF_MAPP . '/las.php', 'c');
    return $las && flock($las, LOCK_EX);
}

function ff_spara(string $id, array $data): bool
{
    if (!preg_match('/^[A-Za-z0-9-]{1,60}$/', $id)) {
        return false;
    }
    $fil = FF_MAPP . "/$id.php";
    $text = FF_SKYDD . json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    // Skriv klart en ny fil först, så att en gammal order aldrig blir halv.
    return @file_put_contents("$fil.ny.php", $text) === strlen($text) && @rename("$fil.ny.php", $fil);
}

function ff_hamta(string $id): ?array
{
    if (!preg_match('/^[A-Za-z0-9-]{1,60}$/', $id) || !is_file(FF_MAPP . "/$id.php")) {
        return null;
    }
    $data = json_decode(substr((string) file_get_contents(FF_MAPP . "/$id.php"), strlen(FF_SKYDD)), true);
    return is_array($data) ? $data : null;
}

/** Stoppar massutskick: högst 60 anrop i timmen per besökare och 400 per dygn totalt. */
function ff_sparr(): void
{
    $nu = time();
    $vem = substr(hash('sha256', $_SERVER['REMOTE_ADDR'] ?? ''), 0, 16);
    $lista = array_values(array_filter(ff_hamta('sparr') ?? [], fn($r) => $r[0] > $nu - 86400));
    $mina = array_filter($lista, fn($r) => $r[1] === $vem && $r[0] > $nu - 3600);
    if (count($lista) >= 400 || count($mina) >= 60) {
        ff_ut(['ok' => false, 'kod' => 'for_manga'], 429);
    }
    $lista[] = [$nu, $vem];
    ff_spara('sparr', $lista);
}

/** Skickar ett textmejl via webbhotellet. true betyder att webbhotellet tog emot det. */
function ff_mejla(string $till, string $amne, string $text, string $svaraTill): bool
{
    foreach ([$till, $svaraTill, ff_installning('avsandare')] as $adress) {
        if (!filter_var($adress, FILTER_VALIDATE_EMAIL)) {
            return false;
        }
    }
    // Ämnesraden delas i korta bitar, så att å, ä och ö fungerar även i långa ämnen.
    preg_match_all('/.{1,20}/us', ff_rad($amne), $bitar);
    $amne = implode("\r\n ", array_map(fn($b) => '=?UTF-8?B?' . base64_encode($b) . '?=', $bitar[0]));
    return @mail($till, $amne, chunk_split(base64_encode($text)), [
        'From' => 'FreshFix UF <' . ff_installning('avsandare') . '>',
        'Reply-To' => $svaraTill,
        'MIME-Version' => '1.0',
        'Content-Type' => 'text/plain; charset=utf-8',
        'Content-Transfer-Encoding' => 'base64',
    ]);
}
