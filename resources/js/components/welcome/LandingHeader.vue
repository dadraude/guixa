<script setup lang="ts">
import { Menu, UserRound, X } from '@lucide/vue';
import { trans } from 'laravel-vue-i18n';
import { ref, useTemplateRef } from 'vue';

defineProps<{ actionHref: string }>();

const sections = [
    { href: '#cooperative', label: trans('The cooperative') },
    { href: '#criteria', label: trans('Our criteria') },
    { href: '#contact', label: trans('Contact') },
];
const menuOpen = ref(false);
const menuToggle = useTemplateRef('menuToggle');

function dismissMenu() {
    if (!menuOpen.value) return;
    menuOpen.value = false;
    menuToggle.value?.focus();
}
</script>

<template>
    <header id="top" class="welcome-header" @keydown.esc="dismissMenu">
        <a class="welcome-brand" href="#top" :aria-label="trans('La Guixa')">
            <img
                class="welcome-logo"
                src="../../../images/welcome/guixa-logo.webp"
                alt=""
                width="384"
                height="384"
            />
        </a>
        <nav class="welcome-nav" :aria-label="trans('Main navigation')">
            <a v-for="link in sections" :key="link.href" :href="link.href">
                {{ link.label }}
            </a>
        </nav>
        <a id="welcome-action" class="welcome-access" :href="actionHref">
            <UserRound aria-hidden="true" />
            {{ trans('Member access') }}
        </a>
        <button
            ref="menuToggle"
            class="welcome-menu-toggle"
            type="button"
            :aria-label="trans('Navigation menu')"
            aria-controls="welcome-mobile-links"
            :aria-expanded="menuOpen"
            @click="menuOpen = !menuOpen"
        >
            <X v-if="menuOpen" aria-hidden="true" />
            <Menu v-else aria-hidden="true" />
        </button>
        <nav
            v-if="menuOpen"
            id="welcome-mobile-links"
            :aria-label="trans('Main navigation')"
        >
            <a
                v-for="link in sections"
                :key="link.href"
                :href="link.href"
                @click="menuOpen = false"
            >
                {{ link.label }}
            </a>
        </nav>
    </header>
</template>

<style scoped>
.welcome-header {
    display: grid;
    grid-template-columns: minmax(72px, 1fr) minmax(0, max-content) auto;
    align-items: center;
    gap: 0.5rem;
    padding-block: 0.5rem;
    color: var(--welcome-blue);
}

.welcome-brand {
    margin-inline-end: auto;
}

.welcome-logo {
    display: block;
    width: clamp(72px, 6.5vw, 88px);
    height: auto;
}

.welcome-nav {
    display: none;
}

.welcome-header nav a,
.welcome-access,
.welcome-menu-toggle {
    display: inline-flex;
    min-height: 44px;
    align-items: center;
    justify-content: center;
    color: inherit;
    line-height: 1.25;
    text-align: center;
    text-decoration: none;
}

.welcome-header nav a {
    font-weight: 800;
}

.welcome-header nav a:hover {
    color: var(--welcome-blue-hover);
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 0.35em;
}

.welcome-access {
    gap: 0.5em;
    border: 2px solid currentColor;
    border-radius: 0.375rem;
    padding: 0.625em 1em;
    font-size: 0.9375rem;
    font-weight: 850;
}

.welcome-access svg {
    width: 1.25em;
    height: 1.25em;
    flex: none;
    stroke-width: 2.25;
}

.welcome-menu-toggle {
    min-width: 44px;
    border-radius: 50%;
    cursor: pointer;
}

.welcome-access:hover,
.welcome-menu-toggle:hover {
    background: var(--welcome-blue-soft);
}

#welcome-mobile-links {
    display: grid;
    grid-column: 1 / -1;
    row-gap: 0.5rem;
    width: 100%;
    border-top: 1px solid var(--welcome-border);
    padding-block: 0.5rem;
}

@container (max-width: 19rem) {
    .welcome-access {
        padding: 0.5em;
    }

    .welcome-access svg {
        display: none;
    }
}

@media (min-width: 48rem) {
    .welcome-header {
        grid-template-columns: auto minmax(0, 1fr) auto;
        gap: clamp(1rem, 3vw, 3.25rem);
        padding-block: 0.625rem;
    }

    .welcome-nav {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        column-gap: clamp(1.25rem, 3vw, 3.25rem);
        row-gap: 0.375rem;
    }

    .welcome-header nav a {
        font-size: 1.0625rem;
    }

    .welcome-access {
        justify-self: end;
        padding: 0.75em 1.375em;
        font-size: 1rem;
    }

    .welcome-menu-toggle,
    #welcome-mobile-links {
        display: none;
    }

    @container (min-width: 48rem) {
        .welcome-header {
            grid-template-columns: 1fr auto 1fr;
        }
    }

    @container (max-width: 39rem) {
        .welcome-header {
            gap: 0.5rem;
        }

        .welcome-nav {
            column-gap: 0.875rem;
        }

        .welcome-access {
            padding: 0.625em;
        }

        .welcome-access svg {
            display: none;
        }
    }
}
</style>
