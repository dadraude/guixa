<?php

namespace App\Http;

/** Reads the news file the deployment leaves. A missing or broken file means no news, never an error. */
final readonly class ReleaseNews
{
    /** @return list<ReleaseNewsRow> */
    public function all(): array
    {
        $path = config('guixa.news_file');

        if (! is_file($path) || ! is_readable($path)) {
            return [];
        }

        $releases = json_decode((string) file_get_contents($path), true);

        if (! is_array($releases)) {
            return [];
        }

        return array_values(array_filter(array_map(ReleaseNewsRow::from(...), $releases)));
    }
}
