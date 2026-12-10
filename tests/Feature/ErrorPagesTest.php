<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Route;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** 005 R28/S28: error page, first paint and tab icons in the landing identity (D16, D17, OQ4). */
class ErrorPagesTest extends TestCase
{
    private const LIGHT = ['#faf1dc', '#2c2c2b', '#286585', '#d8d7d1'];

    private const DARK = ['#1c201f', '#f2f0e9', '#8fc5df', '#4f5a5d'];

    /**
     * @return array<string, array{int, string}>
     */
    public static function errorStatuses(): array
    {
        return [
            '403' => [403, '403'],
            '404' => [404, '404'],
            '500' => [500, '500'],
        ];
    }

    #[DataProvider('errorStatuses')]
    public function test_error_page_renders_with_the_landing_literals_and_no_illustration(int $status, string $code): void
    {
        Route::get('/__error/'.$status, fn () => abort($status));

        $html = $this->get('/__error/'.$status)
            ->assertStatus($status)
            ->assertSee($code)
            ->getContent();

        foreach ([...self::LIGHT, ...self::DARK] as $literal) {
            $this->assertStringContainsString($literal, $html);
        }
        $this->assertStringContainsString('prefers-color-scheme: dark', $html);
        $this->assertStringContainsString('role="main"', $html);
        $this->assertStringNotContainsString('<img', $html);
        $this->assertStringNotContainsString('<svg', $html);
        $this->assertStringNotContainsString('/build/', $html);
        $this->assertStringNotContainsString('bg-white', $html);
    }

    public function test_first_paint_fallback_background_is_the_landing_paper(): void
    {
        $this->withoutVite();

        $html = $this->get('/login')->getContent();

        $this->assertMatchesRegularExpression('/html\s*\{\s*background-color:\s*var\(--background,\s*#faf1dc\)/', $html);
        $this->assertMatchesRegularExpression('/html\.dark\s*\{\s*background-color:\s*var\(--background,\s*#1c201f\)/', $html);
    }

    public function test_head_links_the_three_tab_icons(): void
    {
        $this->withoutVite();

        $html = $this->get('/login')->getContent();

        $this->assertStringContainsString('<link rel="icon" href="/favicon.svg" type="image/svg+xml">', $html);
        $this->assertStringContainsString('<link rel="icon" href="/favicon.ico" sizes="any">', $html);
        $this->assertStringContainsString('<link rel="apple-touch-icon" href="/apple-touch-icon.png">', $html);
    }

    public function test_icon_files_carry_the_landing_blue_with_their_dimensions(): void
    {
        $this->assertSame([166, 166], $this->dimensions('apple-touch-icon.png'));
        $this->assertSame('#286585', $this->dominantColour('apple-touch-icon.png'));

        $this->assertSame([32, 32], $this->dimensions('favicon.ico'));
        $this->assertSame('#286585', $this->dominantColour('favicon.ico'));

        $svg = file_get_contents(public_path('favicon.svg'));
        $this->assertStringContainsString('#286585', $svg);
        $this->assertStringContainsString('#8fc5df', $svg);
        $this->assertStringContainsString('prefers-color-scheme: dark', $svg);
        $this->assertStringNotContainsString('#246b57', $svg);
    }

    /**
     * @return array{int, int}
     */
    private function dimensions(string $file): array
    {
        $image = new \Imagick(public_path($file));

        return [$image->getImageWidth(), $image->getImageHeight()];
    }

    /** Colour carrying the most coverage: every pixel weighs its alpha, so thin antialiased strokes count. */
    private function dominantColour(string $file): string
    {
        $image = new \Imagick(public_path($file));
        $counts = [];
        foreach ($image->getImageHistogram() as $pixel) {
            $colour = $pixel->getColor();
            $coverage = $pixel->getColor(1)['a'] * $pixel->getColorCount();
            $hex = sprintf('#%02x%02x%02x', $colour['r'], $colour['g'], $colour['b']);
            $counts[$hex] = ($counts[$hex] ?? 0) + $coverage;
        }
        arsort($counts);

        return array_key_first($counts);
    }
}
