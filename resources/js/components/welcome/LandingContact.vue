<script setup lang="ts">
import { ArrowUpRight, Mail, MapPin } from '@lucide/vue';
import { trans } from 'laravel-vue-i18n';
import { Button } from '@/components/ui/button';

const email = 'laguixamanresa@gmail.com';
const instagram = 'https://www.instagram.com/la_guixa/';
</script>

<template>
    <section
        id="contact"
        class="welcome-contact"
        aria-labelledby="contact-title"
    >
        <div class="welcome-contact-inner">
            <div>
                <h2 id="contact-title">
                    {{ trans('Would you like to meet us?') }}
                </h2>
                <p>
                    {{ trans('We will listen and tell you how to take part.') }}
                </p>
                <Button
                    as-child
                    size="lg"
                    class="welcome-call welcome-contact-button"
                >
                    <a :href="`mailto:${email}`">
                        {{ trans('Email us') }}
                        <ArrowUpRight aria-hidden="true" />
                    </a>
                </Button>
            </div>
            <div class="welcome-contact-details">
                <a class="welcome-contact-link" :href="`mailto:${email}`">
                    <Mail aria-hidden="true" />
                    <span>{{ email }}</span>
                </a>
                <a class="welcome-contact-link" :href="instagram">
                    <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                    >
                        <rect x="3" y="3" width="18" height="18" rx="5" />
                        <circle cx="12" cy="12" r="4" />
                        <circle
                            cx="17.5"
                            cy="6.5"
                            r="1"
                            fill="currentColor"
                            stroke="none"
                        />
                    </svg>
                    {{ trans('Instagram · @la_guixa') }}
                </a>
                <p><MapPin aria-hidden="true" />{{ trans('Manresa') }}</p>
            </div>
        </div>
    </section>
</template>

<style scoped>
.welcome-contact {
    --welcome-focus: var(--welcome-feature-cream);
    position: relative;
    color: var(--welcome-feature-cream);
    background: var(--welcome-feature-surface);
    container-type: inline-size;
}

.welcome-contact::before {
    position: absolute;
    inset: 0 0 auto;
    height: 48px;
    background: var(--welcome-paper);
    mask: url('../../../images/welcome/hero-wear-subtle-mask.png') left top /
        max(200%, 72rem) 250px no-repeat;
    pointer-events: none;
    content: '';
}

.welcome-contact-inner {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: center;
    gap: 2rem;
    width: var(--welcome-width);
    margin-inline: auto;
    padding-block: calc(var(--welcome-spacing) + 1rem) var(--welcome-spacing);
}

.welcome-contact p {
    margin: 0.875rem 0 1.5rem;
    font-size: 1.1875rem;
    font-weight: 550;
    line-height: 1.5;
}

.welcome-contact-details {
    display: grid;
    justify-items: start;
    gap: 0.5rem;
    border-top: 1px solid rgb(250 241 220 / 35%);
    padding-top: 1.5rem;
}

.welcome-contact-details p,
.welcome-contact-link {
    display: flex;
    min-height: 2.75rem;
    max-width: 100%;
    align-items: center;
    gap: 0.875rem;
    margin: 0;
    color: var(--welcome-feature-cream);
    font-size: clamp(1rem, 1.6vw, 1.375rem);
    font-weight: 750;
    line-height: 1.45;
    text-decoration: none;
}

.welcome-contact-details svg {
    width: 1.25em;
    height: 1.25em;
    flex: none;
    color: var(--welcome-feature-cream);
    opacity: 0.8;
}

.welcome-contact-link:hover {
    text-decoration: underline;
    text-underline-offset: 0.2em;
}

@container (min-width: 54rem) {
    .welcome-contact-inner {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .welcome-contact-details {
        border-top: none;
        border-left: 1px solid rgb(250 241 220 / 35%);
        padding: 1rem 0 1rem clamp(2rem, 8vw, 8rem);
    }
}
</style>
