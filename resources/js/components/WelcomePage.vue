<script setup lang="ts">
import '@fontsource-variable/fraunces/soft.css';
import { ArrowUp } from '@lucide/vue';
import { trans } from 'laravel-vue-i18n';
import LandingContact from '@/components/welcome/LandingContact.vue';
import LandingHeader from '@/components/welcome/LandingHeader.vue';
import LandingHero from '@/components/welcome/LandingHero.vue';
import LandingStory from '@/components/welcome/LandingStory.vue';

defineProps<{ actionHref: string }>();
</script>

<template>
    <div class="welcome-page pilot-theme min-h-svh" data-visual-root>
        <div class="welcome-shell">
            <LandingHeader :action-href="actionHref" />
        </div>
        <main>
            <div class="welcome-hero-band">
                <div class="welcome-shell">
                    <LandingHero />
                </div>
            </div>
            <div class="welcome-shell">
                <LandingStory />
            </div>
            <LandingContact />
        </main>
        <footer class="welcome-shell welcome-footer">
            <a
                class="welcome-footer-brand"
                href="#top"
                :aria-label="trans('La Guixa, back to top')"
            >
                {{ trans('la guixa') }}
                <ArrowUp aria-hidden="true" />
            </a>
            <p>{{ trans('Agroecological consumer cooperative') }}</p>
        </footer>
    </div>
</template>

<style scoped>
.welcome-page {
    --welcome-logo-surface: #ecd9aa;
    --welcome-step: #8b4e10;
    --welcome-deep-blue: #153f54;
    --welcome-serif: 'Fraunces Variable', Georgia, 'Times New Roman', serif;
    --welcome-width: min(100% - clamp(32px, 12vw, 10rem), 72rem);
    --welcome-spacing: clamp(3rem, 6vw, 5.5rem);
    color: var(--welcome-ink);
    background: var(--welcome-paper);
    overflow-wrap: anywhere;
}

:global(.dark .welcome-page) {
    --welcome-logo-surface: #38321f;
    --welcome-step: var(--welcome-ochre);
}

.welcome-shell {
    width: var(--welcome-width);
    margin-inline: auto;
    container-type: inline-size;
}

/* A worn, stamped edge: the paper shows through the blue band like ink on a sack. */
.welcome-hero-band {
    --welcome-focus: var(--welcome-feature-cream);
    position: relative;
    isolation: isolate;
    color: var(--welcome-feature-cream);
    background: var(--welcome-feature-surface);
}

.welcome-hero-band::before {
    position: absolute;
    z-index: -1;
    inset: 0;
    background: var(--welcome-paper);
    mask: url('../../images/welcome/hero-wear-subtle-mask.png') center / 100%
        100% no-repeat;
    pointer-events: none;
    content: '';
}

@media (max-width: 47.999rem) {
    .welcome-hero-band::before,
    .welcome-hero-band::after {
        position: absolute;
        z-index: -1;
        inset: 0 0 auto;
        height: 48px;
        background: var(--welcome-paper);
        mask: url('../../images/welcome/hero-wear-subtle-mask.png') left top /
            200% 250px no-repeat;
        pointer-events: none;
        content: '';
    }

    .welcome-hero-band::after {
        inset: auto 0 0;
        mask-position: left bottom;
    }
}

.welcome-page :deep(:is(h1, h2)) {
    font-family: var(--welcome-serif);
    font-variation-settings: 'SOFT' 100;
}

.welcome-page :deep(h2) {
    margin: 0;
    font-size: min(14cqi, clamp(2rem, 1.4rem + 2.4vw, 3.25rem));
    font-weight: 650;
    letter-spacing: -0.01em;
    line-height: 1.08;
    text-wrap: balance;
}

.welcome-page :deep(.welcome-call) {
    display: inline-flex;
    width: fit-content;
    max-width: 100%;
    min-height: 3rem;
    height: auto;
    gap: 0.75rem;
    border: 0;
    border-radius: 0.375rem;
    padding: 0.75rem 1.375rem;
    background: var(--welcome-feature-cream);
    color: var(--welcome-deep-blue);
    font-size: 1.0625rem;
    font-weight: 800;
    line-height: 1.3;
    text-align: center;
    text-decoration: none;
    white-space: normal;
    text-wrap: balance;
    box-shadow: 0 3px 0 rgb(21 63 84 / 35%);
    transition:
        background-color 160ms ease,
        transform 160ms ease;
}

.welcome-page :deep(.welcome-call svg) {
    width: 1.125em;
    height: 1.125em;
    stroke-width: 2.25;
}

.welcome-page :deep(.welcome-call:hover) {
    background: #fff9eb;
    transform: translateY(-1px);
}

@container (max-width: 16rem) {
    .welcome-page :deep(.welcome-call) {
        padding-inline: 0.75rem;
    }

    .welcome-page :deep(.welcome-call svg) {
        display: none;
    }
}

.welcome-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem 1.5rem;
    padding-block: 1.5rem;
}

.welcome-footer-brand {
    display: inline-flex;
    min-height: 2.75rem;
    align-items: center;
    gap: 0.5em;
    color: var(--welcome-blue);
    font-family: var(--welcome-serif);
    font-size: 1.75rem;
    font-weight: 700;
    font-variation-settings: 'SOFT' 100;
    letter-spacing: -0.01em;
    line-height: 1;
    text-decoration: none;
}

.welcome-footer-brand svg {
    width: 0.75em;
    height: 0.75em;
}

.welcome-footer-brand:hover {
    color: var(--welcome-blue-hover);
}

.welcome-footer p {
    margin: 0;
    font-weight: 650;
}

.welcome-page :deep(:focus-visible) {
    outline: 3px solid var(--welcome-focus);
    outline-offset: 4px;
    box-shadow: none;
}

@media (prefers-reduced-motion: reduce) {
    .welcome-page :deep(.welcome-call) {
        transition: none;
    }

    .welcome-page :deep(.welcome-call:hover) {
        transform: none;
    }
}
</style>
