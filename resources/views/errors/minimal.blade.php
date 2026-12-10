<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        <title>@yield('title')</title>

        {{-- Standalone on purpose (no Vite): the palette mirrors the landing tokens in resources/css/app.css (.landing). --}}
        <style>
            :root {
                --paper: #faf1dc;
                --ink: #2c2c2b;
                --accent: #286585;
                --border: #d8d7d1;
            }

            @media (prefers-color-scheme: dark) {
                :root {
                    --paper: #1c201f;
                    --ink: #f2f0e9;
                    --accent: #8fc5df;
                    --border: #4f5a5d;
                }
            }

            *, ::before, ::after {
                box-sizing: border-box;
            }

            html {
                background-color: var(--paper);
                line-height: 1.5;
                -webkit-text-size-adjust: 100%;
            }

            body {
                margin: 0;
                background-color: var(--paper);
                color: var(--ink);
                font-family: 'Nunito Variable', ui-sans-serif, system-ui, sans-serif;
                -webkit-font-smoothing: antialiased;
            }

            .error-page {
                display: flex;
                align-items: center;
                justify-content: center;
                min-height: 100vh;
            }

            .error-summary {
                display: flex;
                align-items: center;
                font-size: 1.125rem;
            }

            .error-code {
                margin: 0;
                padding: 0 1rem;
                border-right: 1px solid var(--border);
                color: var(--accent);
                font-size: inherit;
                font-weight: 700;
            }

            .error-message {
                margin-left: 1rem;
            }
        </style>
    </head>
    <body>
        <div class="error-page" role="main">
            <div class="error-summary">
                <h1 class="error-code">
                    @yield('code')
                </h1>

                <div class="error-message">
                    @yield('message')
                </div>
            </div>
        </div>
    </body>
</html>
