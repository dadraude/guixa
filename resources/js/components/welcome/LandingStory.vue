<script setup lang="ts">
import { Check, HandHeart, MapPin, Sprout, Tractor } from '@lucide/vue';
import { trans } from 'laravel-vue-i18n';

const values = [
    {
        icon: Sprout,
        title: trans('Agroecology'),
        text: trans(
            'We prioritise organic food, from seasonal fruit and vegetables to bread and legumes.',
        ),
    },
    {
        icon: Tractor,
        title: trans('Proximity'),
        text: trans('We buy directly from local producers.'),
    },
    {
        icon: HandHeart,
        title: trans('Community'),
        text: trans(
            'We make decisions in assemblies. In committees, we welcome new members and keep in touch with producers.',
        ),
    },
];

const criteria = [
    {
        title: trans('Organic and seasonal food'),
        text: trans(
            'We prioritise organic production and food that follows the seasons.',
        ),
    },
    {
        title: trans('Local producers and direct purchasing'),
        text: trans(
            'We buy from producers and makers nearby and support small projects.',
        ),
    },
    {
        title: trans('Local varieties and food traditions'),
        text: trans(
            'We support the recovery of local varieties, breeds and food traditions.',
        ),
    },
    {
        title: trans('Less energy and fairer relationships'),
        text: trans(
            'We look for short supply chains, efficient use of energy and projects that treat people fairly.',
        ),
    },
];

const steps = [
    {
        number: '1',
        title: trans('Choose'),
        text: trans(
            'Choose what you need for the week. There is no minimum order.',
        ),
    },
    {
        number: '2',
        title: trans('We prepare'),
        text: trans('Orders are sent to the producers.'),
    },
    {
        number: '3',
        title: trans('Collect'),
        text: trans('Pick up your basket.'),
    },
];
</script>

<template>
    <div class="welcome-story">
        <section id="cooperative" aria-labelledby="values-title">
            <h2 id="values-title">{{ trans('We consume with purpose.') }}</h2>
            <ul class="welcome-values">
                <li
                    v-for="value in values"
                    :key="value.title"
                    data-visual-panel
                >
                    <span class="value-art" aria-hidden="true">
                        <component :is="value.icon" />
                    </span>
                    <div>
                        <h3>{{ value.title }}</h3>
                        <p>{{ value.text }}</p>
                    </div>
                </li>
            </ul>
            <p class="welcome-meeting-place">
                <MapPin aria-hidden="true" />
                {{ trans('We meet at Ateneu La Sèquia in Manresa.') }}
            </p>
        </section>

        <section id="criteria" aria-labelledby="criteria-title">
            <h2 id="criteria-title">{{ trans('Our food criteria') }}</h2>
            <ul class="welcome-criteria">
                <li v-for="criterion in criteria" :key="criterion.title">
                    <Check aria-hidden="true" />
                    <div>
                        <strong>{{ criterion.title }}</strong>
                        {{ criterion.text }}
                    </div>
                </li>
            </ul>
        </section>

        <section
            id="how-it-works"
            class="welcome-process"
            aria-labelledby="process-title"
        >
            <h2 id="process-title">
                {{ trans('From the order to your basket.') }}
            </h2>
            <ol class="welcome-steps">
                <li v-for="step in steps" :key="step.number" data-visual-panel>
                    <span class="welcome-step-number" aria-hidden="true">{{
                        step.number
                    }}</span>
                    <div>
                        <h3>{{ step.title }}</h3>
                        <p>{{ step.text }}</p>
                    </div>
                </li>
            </ol>
        </section>
    </div>
</template>

<style scoped>
.welcome-story {
    display: grid;
    gap: var(--welcome-spacing);
    padding-block: clamp(2.5rem, 5vw, 4.5rem) var(--welcome-spacing);
}

.welcome-story section {
    min-width: 0;
    scroll-margin-top: 2rem;
}

.welcome-story h2,
.welcome-story h3 {
    color: var(--welcome-blue);
}

.welcome-story h3 {
    margin: 0 0 0.375rem;
    font-size: 1.375rem;
    font-weight: 850;
    line-height: 1.2;
    letter-spacing: -0.01em;
}

.welcome-story li {
    min-width: 0;
    line-height: 1.55;
}

.welcome-story li p {
    margin: 0;
    text-wrap: pretty;
}

.welcome-values,
.welcome-steps {
    display: grid;
    gap: 1.75rem;
    margin: clamp(1.75rem, 3cqi, 2.5rem) 0 0;
    padding: 0;
    list-style: none;
}

.welcome-values li,
.welcome-steps li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: start;
    gap: 1rem;
}

/* Uneven radii give the icon a hand-cut stamp outline rather than a perfect circle. */
.value-art {
    display: grid;
    width: 3.5rem;
    aspect-ratio: 1;
    place-items: center;
    border-radius: 58% 42% 55% 45% / 50% 58% 42% 50%;
    background: var(--welcome-logo-surface);
    color: var(--welcome-step);
}

.value-art svg {
    width: 1.75rem;
    height: 1.75rem;
    stroke-width: 1.75;
}

.welcome-meeting-place {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    margin: 2rem 0 0;
    border-top: 1px dashed var(--welcome-border);
    padding-top: 1.5rem;
    color: var(--welcome-blue-hover);
    font-size: 1.0625rem;
    font-weight: 800;
}

.welcome-meeting-place svg {
    width: 1.25em;
    height: 1.25em;
    flex: none;
    color: var(--welcome-ochre);
}

.welcome-criteria {
    display: grid;
    gap: 1.25rem;
    margin: clamp(1.75rem, 3cqi, 2.5rem) 0 0;
    padding: 0;
    list-style: none;
}

.welcome-criteria li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 0.875rem;
    border-top: 2px solid var(--welcome-blue);
    padding-top: 1rem;
}

.welcome-criteria svg {
    width: 1.375rem;
    height: 1.375rem;
    margin-top: 0.125rem;
    color: var(--welcome-step);
    stroke-width: 2.75;
}

.welcome-criteria strong {
    display: block;
    margin-bottom: 0.25rem;
    color: var(--welcome-blue-hover);
    font-size: 1.125rem;
    font-weight: 850;
    line-height: 1.3;
}

.welcome-process {
    border-radius: 0.5rem;
    background: var(--welcome-logo-surface);
    padding: clamp(1.75rem, 5cqi, 3.5rem) clamp(1.25rem, 5cqi, 3.5rem);
}

.welcome-process :is(h2, h3) {
    color: var(--welcome-blue-hover);
}

.welcome-step-number {
    display: grid;
    width: 2.75rem;
    aspect-ratio: 1;
    place-items: center;
    border: 2px solid currentColor;
    border-radius: 50%;
    color: var(--welcome-step);
    font-family: var(--welcome-serif);
    font-size: 1.375rem;
    font-weight: 700;
    font-variation-settings: 'SOFT' 100;
    line-height: 1;
}

@container (max-width: 18rem) {
    .welcome-values li,
    .welcome-steps li,
    .welcome-criteria li {
        grid-template-columns: 1fr;
        gap: 0.5rem;
    }

    .welcome-criteria svg {
        display: none;
    }
}

@container (min-width: 48rem) {
    .welcome-story li {
        font-size: 1.0625rem;
    }

    .welcome-values,
    .welcome-steps {
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: clamp(1.5rem, 4cqi, 3rem);
    }

    .welcome-values li,
    .welcome-steps li {
        grid-template-columns: 1fr;
        align-content: start;
        gap: 1rem;
    }

    .welcome-criteria {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 1.75rem clamp(1.5rem, 4cqi, 3rem);
    }
}
</style>
