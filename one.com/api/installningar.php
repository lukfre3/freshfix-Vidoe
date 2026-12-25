<?php
// Inställningar för beställningsmejlen. Ändra bara texten mellan citattecknen.
// Skriv aldrig lösenord här. De behövs inte.
return [
    // Hit skickas alla beställningar.
    'foretag' => 'uf.freshfix@gmail.com',

    // Avsändare i mejlen. Måste vara en mejladress som finns på er domän hos one.com.
    // GISSNING: byt till den adress ni skapar, om den får ett annat namn.
    'avsandare' => 'order@freshfix.se',

    // true = ni får även ett mejl när någon har fyllt i sina uppgifter men inte bekräftat
    // betalningen. Då vet ni vem en Swish-betalning hör till även om kunden stänger sidan.
    'mejla_paborjad' => true,

    // Priser i kronor. Måste vara samma som på hemsidan (one.com/index.html).
    'priser' => ['ff' => 349, 'fp' => 179],
    'frakt' => 69,
    'fri_frakt_fran' => 500,

    // Swish-numret som visas i mejlen.
    'swish' => '123 705 47 86',
];
