import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Ogni lavoro è un file .md in src/content/lavori, creato dal pannello (Pages CMS).
const lavori = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/lavori' }),
  schema: ({ image }) =>
    z.object({
      titolo: z.string().min(3),
      tipologia: z.enum([
        'Scala a rampe',
        'Scala a giorno',
        'Scala a chiocciola',
        'Scala a sbalzo',
        'Scala in kit',
        'Ringhiera o parapetto',
        'Altro',
      ]),
      provincia: z.string().min(2).optional(),
      descrizione: z.string().max(220),
      data: z.coerce.date().optional(),
      foto: image(),
      testoAlternativo: z.string().optional(),
      fotoPrima: image().optional(),
      altreFoto: z.array(image()).optional(),
      inEvidenza: z.boolean().default(false),
    }),
});

export const collections = { lavori };
