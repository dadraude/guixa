<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->newsFile = tempnam(sys_get_temp_dir(), 'news');
    config(['guixa.news_file' => $this->newsFile]);
});

afterEach(function () {
    if (is_file($this->newsFile)) {
        unlink($this->newsFile);
    }
});

it('sends a signed-out person to log in (007 S1)', function () {
    file_put_contents($this->newsFile, '[{"version":"v1","date":"2026-12-27","text":"Secret"}]');

    $this->get('/news')->assertRedirect(route('login'))->assertDontSee('Secret');
});

it('refuses a person without a verified email (007 R1)', function () {
    $this->actingAs(User::factory()->unverified()->create())
        ->get('/news')
        ->assertRedirect(route('verification.notice'));
});

it('shows the releases to a signed-in person without any role, in the order of the file (007 S2)', function () {
    $releases = [
        ['version' => 'v2', 'date' => '2026-12-27', 'text' => "- One\n- Two"],
        ['version' => 'v1', 'date' => '2026-12-20', 'text' => '<b>x</b>'],
    ];
    file_put_contents($this->newsFile, json_encode($releases));

    $this->actingAs(User::factory()->create())
        ->get('/news')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('News')->where('releases', $releases));
});

it('drops what is not a release with text and ignores an impossible date (007 R3, R4)', function () {
    file_put_contents($this->newsFile, json_encode([
        null, 'x', [], ['version' => 'v4'], ['version' => 'v3', 'text' => " \n"], ['version' => 2, 'text' => 'x'],
        ['version' => 'v1', 'date' => '2026-02-31', 'text' => 'Kept'],
    ]));

    $this->actingAs(User::factory()->create())
        ->get('/news')
        ->assertInertia(fn (Assert $page) => $page->where('releases', [['version' => 'v1', 'date' => null, 'text' => 'Kept']]));
});

it('has no news when the file is empty or broken (007 S4)', function (string $content) {
    file_put_contents($this->newsFile, $content);

    $this->actingAs(User::factory()->create())
        ->get('/news')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('releases', []));
})->with(['', '[]', '{broken', 'null', '"text"']);

it('has no news when there is no file (007 S4)', function () {
    unlink($this->newsFile);

    $this->actingAs(User::factory()->create())
        ->get('/news')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('releases', []));
});
