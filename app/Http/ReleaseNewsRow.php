<?php

namespace App\Http;

use DateTimeImmutable;
use Spatie\TypeScriptTransformer\Attributes\TypeScript;

/** The news of one release as the page shows it. The text is plain text, never markup. */
#[TypeScript]
final readonly class ReleaseNewsRow
{
    public function __construct(
        public string $version,
        public ?string $date,
        public string $text,
    ) {}

    /** Null for anything that is not a release with text: the file comes from the deployment, not from this repository. */
    public static function from(mixed $release): ?self
    {
        if (! is_array($release)) {
            return null;
        }

        $version = $release['version'] ?? null;
        $text = $release['text'] ?? null;

        if (! is_string($version) || ! is_string($text) || trim($text) === '') {
            return null;
        }

        return new self($version, self::calendarDate($release['date'] ?? null), $text);
    }

    private static function calendarDate(mixed $date): ?string
    {
        if (! is_string($date)) {
            return null;
        }

        $parsed = DateTimeImmutable::createFromFormat('!Y-m-d', $date);

        return $parsed !== false && $parsed->format('Y-m-d') === $date ? $date : null;
    }
}
