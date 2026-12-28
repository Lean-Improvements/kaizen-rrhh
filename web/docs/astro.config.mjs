// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLinksValidator from 'starlight-links-validator';

import { BASE, EDIT_BRANCH, REPO_URL, SITE } from './site.config.mjs';

// Tres apartados: uso (quien usa el plugin en RRHH), contribuir (quien propone un cambio) y
// desarrollo (quien toca el código). Las páginas tienen el mismo nombre en los dos idiomas: el
// español se sirve en la raíz y el inglés bajo /en/. Las etiquetas de página salen de su `title`.
export default defineConfig({
  site: SITE,
  base: BASE,
  // El logo y las capturas se leen de docs/assets, fuera de web/docs: sin esto, `pnpm dev` no los sirve.
  vite: { server: { fs: { allow: ['../..'] } } },
  integrations: [
    starlight({
      title: 'Kaizen RRHH',
      description:
        'Plugin de Claude Code para RRHH: lee los documentos con Claude, cita cada afirmación y nunca puntúa, ordena ni descarta a nadie.',
      logo: {
        // Los mismos logotipos que el README, leídos en su sitio: una sola copia de la marca.
        light: '../../docs/assets/logo-light.svg',
        dark: '../../docs/assets/logo-dark.svg',
        alt: 'Kaizen RRHH',
        replacesTitle: true,
      },
      favicon: '/favicon.svg',
      social: [{ icon: 'github', label: 'GitHub', href: REPO_URL }],
      editLink: { baseUrl: `${REPO_URL}/edit/${EDIT_BRANCH}/web/docs/` },
      // Necesita todo el historial de git: el workflow de despliegue clona con fetch-depth 0.
      lastUpdated: true,
      defaultLocale: 'root',
      locales: {
        root: { label: 'Español', lang: 'es' },
        en: { label: 'English', lang: 'en' },
      },
      // Tema e idioma con controles propios: los <select> nativos de Starlight los pinta cada sistema
      // a su manera y no encajan con la web.
      components: {
        ThemeSelect: './src/components/ThemeSelect.astro',
        LanguageSelect: './src/components/LanguageSelect.astro',
      },
      customCss: ['./src/styles/theme.css', './src/styles/motion.css'],
      plugins: [
        // Falla el build con un enlace interno o un ancla rotos, y con una página en inglés que
        // enlaza a una en español (o al revés).
        starlightLinksValidator({ errorOnInconsistentLocale: true }),
      ],
      sidebar: [
        {
          label: 'Uso',
          translations: { en: 'Usage' },
          items: [
            'uso/primeros-pasos',
            'uso/guia',
            'uso/principios',
            'uso/privacidad-rgpd',
            'uso/reglamento-ia',
          ],
        },
        {
          label: 'Contribuir',
          translations: { en: 'Contributing' },
          items: [
            { slug: 'contribuir', label: 'Cómo contribuir', translations: { en: 'How to contribute' } },
            'contribuir/crear-una-receta',
            'contribuir/seguridad',
            'contribuir/codigo-de-conducta',
          ],
        },
        {
          label: 'Desarrollo',
          translations: { en: 'Development' },
          items: [
            'desarrollo',
            'desarrollo/arquitectura',
            'desarrollo/hoja-de-ruta',
            {
              label: 'Decisiones (ADR)',
              translations: { en: 'Decisions (ADR)' },
              collapsed: true,
              // Una ADR nueva se añade aquí, en orden.
              items: [
                { slug: 'desarrollo/adr', label: 'Índice', translations: { en: 'Index' } },
                'desarrollo/adr/0001-servidor-mcp-sobre-starlette',
                'desarrollo/adr/0002-orden-de-llegada-y-principios-en-codigo',
                'desarrollo/adr/0003-informe-en-react',
                'desarrollo/adr/0004-mcp-app-lanzador',
                'desarrollo/adr/0005-todo-dentro-de-claude',
                'desarrollo/adr/0006-panel-como-mod',
                'desarrollo/adr/0007-defensa-prompt-injection',
              ],
            },
          ],
        },
      ],
    }),
  ],
});
