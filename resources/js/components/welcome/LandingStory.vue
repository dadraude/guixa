<script setup lang="ts">
import { Check, MapPin } from '@lucide/vue';
import { trans } from 'laravel-vue-i18n';

const values = [
    {
        art: 'tomato',
        title: trans('Agroecology'),
        text: trans(
            'We prioritise organic food, from seasonal fruit and vegetables to bread and legumes.',
        ),
    },
    {
        art: 'farm',
        title: trans('Proximity'),
        text: trans('We buy directly from local producers.'),
    },
    {
        art: 'hands',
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
        number: '01',
        title: trans('Choose'),
        text: trans(
            'Choose what you need for the week. There is no minimum order.',
        ),
    },
    {
        number: '02',
        title: trans('We prepare'),
        text: trans('Orders are sent to the producers.'),
    },
    {
        number: '03',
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
                    <span
                        :class="['value-art', value.art]"
                        aria-hidden="true"
                    ></span>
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
            <img
                class="welcome-farm"
                src="../../../images/welcome/bages.webp"
                alt=""
                width="1000"
                height="750"
                loading="lazy"
                decoding="async"
            />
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
                    <span class="welcome-step-number">{{ step.number }}</span>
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
    padding-block: clamp(2.25rem, 3.75vw, 4rem) var(--welcome-spacing);
}

.welcome-story section {
    min-width: 0;
    scroll-margin-top: 2rem;
}

.welcome-story h2,
.welcome-story h3 {
    color: var(--welcome-blue);
}

.welcome-story h2 {
    text-align: center;
}

.welcome-story h3 {
    margin: 0 0 0.375rem;
    font-size: min(14cqi, clamp(1.5rem, 2.5cqi, 1.875rem));
    font-weight: 900;
    line-height: 1.15;
    letter-spacing: -0.015em;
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
    margin: clamp(2rem, 3.25cqi, 3rem) 0 0;
    padding: 0;
    list-style: none;
}

.welcome-values li,
.welcome-steps li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 1rem;
}

.value-art {
    display: block;
    width: clamp(4rem, 18cqi, 5.5rem);
    aspect-ratio: 1;
    background: url('../../../images/welcome/cooperative-values.webp') left
        center / 300% auto no-repeat;
}

.value-art.farm {
    background-position: center;
}

.value-art.hands {
    background-position: right center;
}

.welcome-meeting-place {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    margin: 2.5rem 0 0;
    color: var(--welcome-blue-hover);
    font-size: 1.125rem;
    font-weight: 800;
}

.welcome-meeting-place svg {
    width: 1.375em;
    height: 1.375em;
    flex: none;
    color: var(--welcome-ochre);
}

#criteria {
    display: grid;
    gap: 1.75rem;
}

.welcome-farm {
    width: min(100%, 32rem);
    height: auto;
    place-self: center;
}

.welcome-criteria {
    margin: 0;
    padding: 0;
    list-style: none;
}

.welcome-criteria li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 1rem;
}

.welcome-criteria li + li {
    margin-top: 1.125rem;
    border-top: 1px solid var(--welcome-border);
    padding-top: 1.125rem;
}

.welcome-criteria svg {
    width: 1.625rem;
    height: 1.625rem;
    padding: 0.25rem;
    border-radius: 58% 42% 60% 40% / 63% 55% 45% 37%;
    background: var(--welcome-logo-surface);
    color: var(--welcome-blue-hover);
    stroke-width: 3;
}

.welcome-criteria strong {
    display: block;
    margin-bottom: 0.25rem;
    color: var(--welcome-blue-hover);
    font-size: 1.1875rem;
    font-weight: 850;
    line-height: 1.3;
}

.welcome-process {
    border-radius: 2rem;
    background: var(--welcome-logo-surface);
    padding: clamp(1.5rem, 4.5cqi, 4rem) clamp(1rem, 4cqi, 3rem);
}

.welcome-process :is(h2, h3) {
    color: var(--welcome-blue-hover);
}

.welcome-step-number {
    color: var(--welcome-step);
    font-size: clamp(2rem, 4cqi, 3.125rem);
    font-weight: 1000;
    line-height: 1;
    letter-spacing: -0.015em;
}

@container (max-width: 18rem) {
    .welcome-values li,
    .welcome-steps li {
        grid-template-columns: 1fr;
        justify-items: center;
        text-align: center;
        gap: 0.5rem;
    }

    .welcome-criteria li {
        grid-template-columns: 1fr;
    }

    .welcome-criteria svg {
        display: none;
    }
}

@container (min-width: 48rem) {
    #values-title {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.5em;
    }

    #values-title::before,
    #values-title::after {
        width: 1.15em;
        aspect-ratio: 1.25;
        background: url('../../../images/welcome/sprig.svg') center / contain
            no-repeat;
        content: '';
    }

    #values-title::after {
        transform: scaleX(-1);
    }

    .welcome-story li {
        font-size: 1.0625rem;
    }

    .welcome-values,
    .welcome-steps {
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 0;
    }

    .welcome-values li,
    .welcome-steps li {
        grid-template-columns: 1fr;
        justify-items: center;
        align-content: start;
        text-align: center;
        padding-inline: 2.25cqi;
    }

    .welcome-values li + li {
        border-inline-start: 1px solid var(--welcome-border);
    }

    .value-art {
        width: clamp(6.25rem, 10.25cqi, 8rem);
    }

    .welcome-meeting-place::before,
    .welcome-meeting-place::after {
        height: 1px;
        flex: 1;
        background: var(--welcome-border);
        content: '';
    }

    .welcome-meeting-place::before {
        margin-right: 1rem;
    }

    .welcome-meeting-place::after {
        margin-left: 1rem;
    }

    #criteria {
        grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
        column-gap: 5cqi;
        align-content: center;
    }

    #criteria-title {
        grid-column: 2;
        text-align: left;
    }

    .welcome-farm {
        grid-area: 1 / 1 / 3;
        width: 100%;
    }

    .welcome-steps li {
        position: relative;
        gap: 0.75rem;
    }

    .welcome-steps li + li::before {
        position: absolute;
        top: 1.5rem;
        right: 73%;
        width: 54%;
        border-top: 2px dashed var(--welcome-ochre);
        opacity: 0.5;
        content: '';
    }
}
</style>
