<script setup lang="ts">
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
    --welcome-sun: #ffce63;
    --welcome-deep-blue: #153f54;
    --welcome-width: min(100% - clamp(32px, 12vw, 10rem), 77rem);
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

.welcome-hero-band {
    --welcome-focus: var(--welcome-feature-cream);
    position: relative;
    isolation: isolate;
    color: var(--welcome-feature-cream);
    background: var(--welcome-feature-surface);
}

.welcome-hero-band::before,
.welcome-hero-band::after {
    position: absolute;
    z-index: -1;
    inset: auto 0 0;
    pointer-events: none;
    content: '';
}

.welcome-hero-band::before {
    top: 0;
    background:
        url('../../images/welcome/fields.svg') center bottom / 100%
            clamp(7rem, 16vw, 18rem) no-repeat,
        url('../../images/welcome/grain.svg');
    opacity: 0.24;
}

.welcome-hero-band::after {
    bottom: -1px;
    height: clamp(1.5rem, 3.5vw, 4rem);
    background: var(--welcome-paper);
    mask: url('../../images/welcome/hills.svg') center bottom / 100% 100%
        no-repeat;
}

.welcome-page :deep(h2) {
    margin: 0;
    font-size: min(16cqi, clamp(2.125rem, 1.5rem + 2.5vw, 3.75rem));
    font-weight: 950;
    letter-spacing: -0.012em;
    line-height: 1.06;
    text-wrap: balance;
}

.welcome-page :deep(.welcome-call) {
    display: inline-flex;
    width: fit-content;
    max-width: 100%;
    min-height: 3.375rem;
    height: auto;
    gap: 1rem;
    border-radius: 3rem;
    padding: 0.875rem 1.625rem;
    background: var(--welcome-sun);
    color: var(--welcome-deep-blue);
    font-size: 1.0625rem;
    font-weight: 900;
    line-height: 1.3;
    text-align: center;
    text-decoration: none;
    white-space: normal;
    text-wrap: balance;
    transition: background-color 160ms ease;
}

.welcome-page :deep(.welcome-call svg) {
    width: 1.25em;
    height: 1.25em;
    stroke-width: 2.5;
}

.welcome-page :deep(.welcome-call:hover) {
    background: var(--welcome-feature-cream);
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
    font-size: 1.875rem;
    font-weight: 1000;
    letter-spacing: -0.015em;
    line-height: 1;
    text-decoration: none;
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
}
</style>
