import defaultTheme from 'tailwindcss/defaultTheme';
import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/views/**/*.blade.php',
        './resources/js/**/*.jsx',
    ],

    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
                display: ['"Instrument Serif"', 'Georgia', 'serif'],
                satoshi: ['Satoshi', 'Inter', 'sans-serif'],
                mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
            },
            colors: {
                cream: {
                    50: '#fbf9f0',
                    100: '#f6f3e6',
                    200: '#efece0',
                    300: '#e7e2cf',
                    400: '#d8d2bd',
                    500: '#b8bda9',
                },
                ink: {
                    900: '#0e1812',
                    800: '#1f2b22',
                    700: '#2a3a2c',
                    500: '#5a665b',
                    400: '#8a8f82',
                    300: '#b8bda9',
                    200: '#d8d2bd',
                    100: '#efece0',
                },
                forest: { 900: '#0e1812', 700: '#1a3a22', 500: '#22512d' },
                leaf: { 500: '#22a559', 400: '#3bb86d', 300: '#7fcb9a', 100: '#dbf0e2', 50: '#eaf6ee' },
                amber: { 600: '#c97a14', 500: '#e09028', 100: '#fbeed0' },
                rose: { 600: '#b53224', 500: '#d44a39', 100: '#fae0db' },
                sky: { 600: '#2b6dd0', 100: '#dde9fb' },
            },
        },
    },

    plugins: [forms],
};
