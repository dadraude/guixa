<script setup lang="ts">
import { ArrowRight } from '@lucide/vue';
import { trans } from 'laravel-vue-i18n';
import { Button } from '@/components/ui/button';
import basket from '../../../images/welcome/cooperative-basket.svg';
</script>

<template>
    <section class="welcome-hero" aria-labelledby="welcome-title">
        <div class="welcome-hero-copy">
            <p class="welcome-eyebrow">
                {{ trans('Agroecological consumer cooperative · Manresa') }}
            </p>
            <h1 id="welcome-title">
                {{ trans('What we eat can transform our world.') }}
            </h1>
            <p class="welcome-intro">
                {{
                    trans(
                        'We are a cooperative in Manresa. Every week we order from local producers and pick up our baskets.',
                    )
                }}
            </p>
            <Button
                as-child
                size="lg"
                class="welcome-call welcome-primary-action"
            >
                <a href="#contact">
                    {{ trans('Come and meet us') }}
                    <ArrowRight aria-hidden="true" />
                </a>
            </Button>
        </div>
        <div class="welcome-hero-art" aria-hidden="true">
            <img
                class="welcome-basket"
                :src="basket"
                width="1003"
                height="1003"
                fetchpriority="high"
                alt=""
            />
        </div>
    </section>
</template>

<style scoped>
.welcome-hero {
    display: grid;
    align-items: center;
    gap: 1.5rem;
    padding-block: clamp(3rem, 7vw, 6rem);
}

.welcome-hero-copy {
    min-width: 0;
}

.welcome-eyebrow {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin: 0 0 1.25rem;
    font-size: 0.8125rem;
    font-weight: 800;
    letter-spacing: 0.1em;
    line-height: 1.5;
    text-transform: uppercase;
}

.welcome-eyebrow::before {
    width: 2rem;
    flex: none;
    border-top: 2px solid currentColor;
    opacity: 0.6;
    content: '';
}

.welcome-hero h1 {
    max-width: 13ch;
    margin: 0;
    font-size: min(15cqi, clamp(2.75rem, 1.5rem + 4.5vw, 5rem));
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.02;
    text-wrap: balance;
}

.welcome-intro {
    max-width: 32rem;
    margin: 1.5rem 0 2rem;
    font-size: clamp(1.0625rem, 0.9rem + 0.5vw, 1.25rem);
    font-weight: 550;
    line-height: 1.55;
    text-wrap: pretty;
}

.welcome-hero-art {
    width: min(100%, 18rem);
    justify-self: center;
}

.welcome-basket {
    display: block;
    width: 100%;
    height: auto;
}

@container (min-width: 48rem) {
    .welcome-hero {
        grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
        gap: 3rem;
    }

    .welcome-hero-art {
        width: min(100%, 26rem);
        justify-self: end;
    }
}
</style>
