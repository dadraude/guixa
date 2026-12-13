<script setup lang="ts">
import { MapPin, Sprout, UsersRound } from '@lucide/vue';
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
        icon: MapPin,
        title: trans('Proximity'),
        text: trans('We buy directly from local producers.'),
    },
    {
        icon: UsersRound,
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
        <section
            id="cooperative"
            class="welcome-section"
            aria-labelledby="values-title"
        >
            <h2 id="values-title">{{ trans('We consume with purpose.') }}</h2>
            <ul class="welcome-values">
                <li
                    v-for="value in values"
                    :key="value.title"
                    data-visual-panel
                >
                    <component
                        :is="value.icon"
                        class="welcome-value-icon"
                        aria-hidden="true"
                    />
                    <div>
                        <h3>{{ value.title }}</h3>
                        <p>{{ value.text }}</p>
                    </div>
                </li>
            </ul>
            <p class="welcome-meeting-place">
                {{ trans('We meet at Ateneu La Sèquia in Manresa.') }}
            </p>
        </section>

        <section class="welcome-section" aria-labelledby="criteria-title">
            <h2 id="criteria-title">{{ trans('Our food criteria') }}</h2>
            <ul class="welcome-criteria">
                <li v-for="criterion in criteria" :key="criterion.title">
                    <strong>{{ criterion.title }}</strong>
                    {{ criterion.text }}
                </li>
            </ul>
        </section>

        <section
            id="how-it-works"
            class="welcome-section welcome-process"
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
    gap: clamp(2.75rem, 6vw, 4rem);
    padding-bottom: clamp(3rem, 6vw, 4.5rem);
}

.welcome-process {
    border-radius: 0.625rem;
    background: var(--welcome-logo-surface);
    padding: clamp(1.25rem, 4vw, 2.5rem);
}

.welcome-meeting-place {
    margin: 1.5rem 0 0;
}

.welcome-section h2 {
    margin: 0;
    font-size: clamp(1.65rem, 3.2vw, 2.25rem);
    font-weight: 900;
    letter-spacing: -0.035em;
    line-height: 1.2;
    text-wrap: balance;
    overflow-wrap: anywhere;
}

.welcome-criteria {
    display: grid;
    gap: 0.875rem;
    margin: 1rem 0 0;
    padding-inline-start: 1.25rem;
    list-style: disc;
    line-height: 1.6;
}

.welcome-criteria strong {
    display: block;
}

.welcome-values,
.welcome-steps {
    display: grid;
    gap: 1.5rem;
    margin: 1.5rem 0 0;
    padding: 0;
    list-style: none;
}

.welcome-values li {
    display: grid;
    grid-template-columns: 2.75rem minmax(0, 1fr);
    align-items: center;
    gap: 0.875rem;
    min-width: 0;
}

.welcome-values li > div,
.welcome-steps li > div {
    min-width: 0;
    overflow-wrap: anywhere;
}

.welcome-value-icon {
    width: 2.5rem;
    height: 2.5rem;
    color: var(--welcome-blue);
    stroke-width: 1.5;
}

.welcome-values h3,
.welcome-steps h3 {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 850;
    line-height: 1.3;
}

.welcome-values p,
.welcome-steps p {
    margin: 0.25rem 0 0;
    font-size: 0.9375rem;
    line-height: 1.5;
}

.welcome-steps {
    gap: 1.5rem;
}

.welcome-steps li {
    display: grid;
    grid-template-columns: 2.25rem minmax(0, 1fr);
    gap: 0.75rem;
    min-width: 0;
}

.welcome-step-number {
    color: var(--welcome-ochre);
    font-size: 1.5rem;
    font-weight: 850;
    line-height: 1.2;
}

@media (min-width: 48rem) {
    .welcome-values,
    .welcome-steps {
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
        gap: 2rem;
    }

    .welcome-values li {
        grid-template-columns: 3rem minmax(0, 1fr);
        gap: 1rem;
    }

    .welcome-steps li {
        grid-template-columns: 1fr;
        gap: 0.375rem;
    }
}
</style>
