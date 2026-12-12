<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** 005 R28/S28: error page, first paint and tab icons in the landing identity (D16, D17, OQ4). */
class ErrorPagesTest extends TestCase
{
    use RefreshDatabase;

    private const BLUE = '#286585';

    private const DARK_BLUE = '#8fc5df';

    /**
     * @return array<string, array{int, string}>
     */
    public static function errorStatuses(): array
    {
        return [
            'forbidden' => [403, 'Forbidden'],
            'not found' => [404, 'Not Found'],
            'server error' => [500, 'Server Error'],
        ];
    }

    /**
     * @return array<string, array{int}>
     */
    public static function statuses(): array
    {
        return array_map(fn (array $case) => [$case[0]], self::errorStatuses());
    }

    #[DataProvider('errorStatuses')]
    public function test_error_page_keeps_its_copy_and_has_no_illustration(int $status, string $message): void
    {
        $html = $this->errorPage($status)
            ->assertStatus($status)
            ->assertSee((string) $status)
            ->assertSee(__($message))
            ->assertSee('role="main"', false)
            ->getContent();

        $this->assertStringNotContainsString('<img', $html);
        $this->assertStringNotContainsString('<svg', $html);
        $this->assertStringNotContainsString('/build/', $html);
    }

    /**
     * Computed values read from the rendered view's own CSS, light and dark (D16).
     */
    #[DataProvider('statuses')]
    public function test_error_page_resolves_to_the_landing_palette(int $status): void
    {
        $css = $this->inlineCss($this->errorPage($status)->getContent());

        $expected = [
            'light' => ['html' => ['background-color' => '#faf1dc'], 'body' => ['background-color' => '#faf1dc', 'color' => '#2c2c2b'], '.error-code' => ['color' => self::BLUE, 'border-right' => '1px solid #d8d7d1']],
            'dark' => ['html' => ['background-color' => '#1c201f'], 'body' => ['background-color' => '#1c201f', 'color' => '#f2f0e9'], '.error-code' => ['color' => self::DARK_BLUE, 'border-right' => '1px solid #4f5a5d']],
        ];

        foreach ($expected as $scheme => $selectors) {
            foreach ($selectors as $selector => $properties) {
                foreach ($properties as $property => $value) {
                    $this->assertSame($value, $this->computed($css, $selector, $property, $scheme === 'dark'), "$scheme $selector $property");
                }
            }
        }
    }

    /**
     * With the stylesheet unloaded --background is undefined, so the inline fallback is what paints (D17, OQ7).
     */
    public function test_first_paint_background_is_the_landing_paper_on_every_entry_page(): void
    {
        $this->withoutVite();

        $this->assertFirstPaintIsLandingPaper('/');
        $this->assertFirstPaintIsLandingPaper('/login');

        $this->actingAs(User::factory()->create());
        $this->assertFirstPaintIsLandingPaper('/dashboard');
    }

    public function test_head_links_the_three_tab_icons(): void
    {
        $this->withoutVite();

        foreach (['/', '/login'] as $path) {
            $this->get($path)->assertOk()
                ->assertSee('<link rel="icon" href="/favicon.png" type="image/png" sizes="96x96">', false)
                ->assertSee('<link rel="icon" href="/favicon.ico" sizes="32x32">', false)
                ->assertSee('<link rel="apple-touch-icon" href="/apple-touch-icon.png">', false);
        }
    }

    public function test_icon_files_have_their_advertised_dimensions(): void
    {
        $this->assertSame([96, 96, IMAGETYPE_PNG], array_slice(getimagesize(public_path('favicon.png')), 0, 3));
        $this->assertSame([180, 180, IMAGETYPE_PNG], array_slice(getimagesize(public_path('apple-touch-icon.png')), 0, 3));
        $this->assertSame([32, 32, IMAGETYPE_ICO], array_slice(getimagesize(public_path('favicon.ico')), 0, 3));
    }

    private function assertFirstPaintIsLandingPaper(string $path): void
    {
        $css = $this->inlineCss($this->get($path)->assertOk()->getContent());

        $this->assertSame('#faf1dc', $this->computed($css, 'html', 'background-color', false), "light $path");
        $this->assertSame('#1c201f', $this->computed($css, 'html', 'background-color', true), "dark $path");
    }

    private function errorPage(int $status)
    {
        Route::get('/__error/'.$status, fn () => abort($status));

        return $this->get('/__error/'.$status);
    }

    private function inlineCss(string $html): string
    {
        preg_match_all('#<style>(.*?)</style>#s', $html, $matches);

        return implode("\n", $matches[1]);
    }

    /**
     * Value of a declaration after the cascade of the inline CSS that matters here: plain rule, then the dark
     * `:root` variables or `html.dark` rule, with `var()` resolved (fallback when the variable is undefined).
     */
    private function computed(string $css, string $selector, string $property, bool $dark): ?string
    {
        $variables = $this->declarations($css, ':root');
        if ($dark) {
            preg_match('#@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([^}]*)\}#', $css, $media);
            $variables = [...$variables, ...$this->parse($media[1] ?? '')];
        }

        $declarations = $this->declarations($css, $selector);
        if ($dark && $selector === 'html') {
            $declarations = [...$declarations, ...$this->declarations($css, 'html.dark')];
        }
        $value = $declarations[$property] ?? null;

        return $value === null ? null : $this->resolve($value, $variables);
    }

    /**
     * @return array<string, string>
     */
    private function declarations(string $css, string $selector): array
    {
        $css = preg_replace('#@media[^{]*\{(?:[^{}]*\{[^}]*\})*\s*\}#', '', $css);
        preg_match('#(?:^|\})\s*'.preg_quote($selector, '#').'\s*\{([^}]*)\}#', $css, $match);

        return $this->parse($match[1] ?? '');
    }

    /**
     * @return array<string, string>
     */
    private function parse(string $block): array
    {
        $declarations = [];
        foreach (explode(';', $block) as $declaration) {
            if (! str_contains($declaration, ':')) {
                continue;
            }
            [$name, $value] = explode(':', $declaration, 2);
            $declarations[trim($name)] = trim($value);
        }

        return $declarations;
    }

    /**
     * @param  array<string, string>  $variables
     */
    private function resolve(string $value, array $variables): string
    {
        return preg_replace_callback('#var\((--[\w-]+)(?:,\s*([^)]+))?\)#', fn ($m) => $variables[$m[1]] ?? ($m[2] ?? ''), $value);
    }
}
