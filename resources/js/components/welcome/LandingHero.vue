<script setup lang="ts">
import { ArrowRight } from '@lucide/vue';
import { trans } from 'laravel-vue-i18n';
import { Button } from '@/components/ui/button';
import smallBasket from '../../../images/welcome/market-basket-small.webp';
import basket from '../../../images/welcome/market-basket.webp';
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
                :srcset="`${smallBasket} 720w, ${basket} 1344w`"
                sizes="(min-width: 88rem) 42rem, (min-width: 55rem) 48vw, (min-width: 38rem) 32rem, 88vw"
                width="1344"
                height="896"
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
    gap: 2rem;
    padding-block: clamp(2.5rem, 6vw, 5.5rem) clamp(3.75rem, 8vw, 7.5rem);
    text-align: center;
}

.welcome-hero-copy {
    min-width: 0;
}

.welcome-eyebrow {
    margin: 0 auto 1.25rem;
    font-size: clamp(0.75rem, 1.12cqi, 0.875rem);
    font-weight: 850;
    letter-spacing: 0.115em;
    line-height: 1.5;
    text-transform: uppercase;
    text-wrap: balance;
}

.welcome-hero h1 {
    position: relative;
    width: fit-content;
    max-width: min(100%, 5.75em);
    margin-inline: auto;
    font-size: min(17.5cqi, 5.75rem);
    font-weight: 1000;
    line-height: 0.94;
    letter-spacing: -0.022em;
    text-wrap: balance;
}

.welcome-hero h1::after {
    position: absolute;
    bottom: -0.14em;
    left: 50%;
    width: min(3.85em, 100%);
    height: 0.19em;
    background: url('../../../images/welcome/underline.svg') center / 100% 100%
        no-repeat;
    transform: translateX(-50%);
    content: '';
}

.welcome-intro {
    max-width: 26em;
    margin: clamp(1.75rem, 3cqi, 2.5rem) auto 1.625rem;
    font-size: clamp(1.0625rem, 0.75rem + 0.75cqi, 1.3125rem);
    font-weight: 550;
    line-height: 1.5;
    text-wrap: balance;
}

.welcome-hero-art {
    position: relative;
    width: min(100%, 32rem);
    justify-self: center;
}

.welcome-basket {
    display: block;
    width: 100%;
    height: auto;
}

.welcome-hero-art::before,
.welcome-hero-art::after {
    position: absolute;
    width: 11%;
    aspect-ratio: 1;
    background: url('../../../images/welcome/rays.svg') center / contain
        no-repeat;
    content: '';
}

.welcome-hero-art::before {
    top: 2%;
    left: 19%;
    transform: rotate(12deg);
}

.welcome-hero-art::after {
    right: 3%;
    bottom: 12%;
    transform: rotate(115deg) scale(0.82);
}

@container (min-width: 48rem) {
    .welcome-hero {
        grid-template-columns: minmax(0, 0.94fr) minmax(0, 1.06fr);
        gap: 0;
        text-align: left;
    }

    .welcome-hero h1 {
        margin: 0 0 0 -0.035em;
        font-size: min(8.4cqi, 6.5rem);
    }

    .welcome-hero h1::after {
        left: 0;
        transform: none;
    }

    .welcome-intro {
        max-width: min(24em, 94%);
        margin-inline: 0;
    }

    .welcome-hero-art {
        width: 104%;
        justify-self: start;
    }
}
</style>
