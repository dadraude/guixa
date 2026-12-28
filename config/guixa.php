<?php

return [

    /*
    | The cooperative's timezone: every local date and time in the specs (cutoffs, pickup dates)
    | is read in it. Instants are stored in UTC.
    */
    'timezone' => env('COOP_TIMEZONE', 'Europe/Madrid'),

    /*
    | What each release brought. The deployment writes it at the root of the release, outside public/,
    | so only signed-in people can read it (specs/007-release-news).
    */
    'news_file' => base_path('novetats.json'),

];
