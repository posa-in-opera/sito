import azienda from '../data/azienda.json';
import faq from '../data/faq.json';
import { getCollection, type CollectionEntry } from 'astro:content';

export const SITO = 'https://posainopera.eu';
export const AZIENDA = azienda;

const NUMERI = ['Zero', 'Una', 'Due', 'Tre', 'Quattro', 'Cinque', 'Sei', 'Sette', 'Otto', 'Nove', 'Dieci'];
/** Numero di squadre in lettere, con l'iniziale maiuscola (es. "Tre"). */
export const SQUADRE_LETTERE = NUMERI[azienda.squadre] ?? String(azienda.squadre);

export const INDIRIZZO_RIGA = `${azienda.via}, ${azienda.cap} ${azienda.citta} (${azienda.provincia})`;

/** Solo cifre, con prefisso internazionale (es. 393331234567). */
const soloCifre = (s: string) => s.replace(/\D/g, '');

export const haTelefono = soloCifre(azienda.telefono).length >= 8;
export const haWhatsapp = soloCifre(azienda.whatsapp).length >= 8;

export const telHref = haTelefono ? `tel:+${soloCifre(azienda.telefono)}` : '';

const TESTO_WA = 'Ciao, vorrei informazioni per il montaggio di una scala.';

/** Link a WhatsApp. Finché il numero non c'è, porta alla richiesta online. */
export function whatsappUrl(testo = TESTO_WA): string {
  if (!haWhatsapp) return '/richiedi-un-montaggio/';
  return `https://wa.me/${soloCifre(azienda.whatsapp)}?text=${encodeURIComponent(testo)}`;
}

export type Faq = { domanda: string; risposta: string; pagine: string[] };
export const FAQ: Faq[] = faq.domande;
export const faqPer = (pagina: string) => FAQ.filter((f) => f.pagine.includes(pagina));

export type Lavoro = CollectionEntry<'lavori'>;

export async function getLavori(): Promise<Lavoro[]> {
  const tutti = await getCollection('lavori');
  const t = (l: Lavoro) => l.data.data?.getTime() ?? 0;
  return tutti.sort((a, b) => Number(b.data.inEvidenza) - Number(a.data.inEvidenza) || t(b) - t(a));
}

export const TIPOLOGIE = [
  { id: 'a-rampe', nome: 'Scale a rampe' },
  { id: 'a-giorno', nome: 'Scale a giorno' },
  { id: 'a-chiocciola', nome: 'Scale a chiocciola' },
  { id: 'a-sbalzo', nome: 'Scale a sbalzo' },
  { id: 'alzata-aperta-o-chiusa', nome: 'Alzata aperta o chiusa' },
  { id: 'in-kit', nome: 'Scale in kit' },
  { id: 'ringhiere-in-vetro', nome: 'Ringhiere in vetro' },
  { id: 'ringhiere-e-parapetti-in-metallo', nome: 'Ringhiere e parapetti in metallo' },
] as const;

/* ---------- Dati strutturati (schema.org) ---------- */

export const ID_AZIENDA = `${SITO}/#azienda`;
export const ID_SITO = `${SITO}/#sito`;

export function schemaAzienda() {
  const s: Record<string, unknown> = {
    '@type': 'HomeAndConstructionBusiness',
    '@id': ID_AZIENDA,
    name: azienda.nome,
    legalName: azienda.ragioneSociale,
    description:
      `Impresa di Milano specializzata nel montaggio di scale di ogni tipo e di qualsiasi produttore, per privati, rivenditori e scalifici. ${SQUADRE_LETTERE} squadre, circa vent'anni di esperienza, garanzia di 12 mesi sul montaggio.`,
    url: `${SITO}/`,
    logo: `${SITO}/logo-posa-in-opera.png`,
    image: `${SITO}/og-posa-in-opera.jpg`,
    email: azienda.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: azienda.via,
      postalCode: azienda.cap,
      addressLocality: azienda.citta,
      addressRegion: azienda.provincia,
      addressCountry: 'IT',
    },
    areaServed: [
      { '@type': 'City', name: 'Milano' },
      { '@type': 'AdministrativeArea', name: 'Città metropolitana di Milano' },
      { '@type': 'AdministrativeArea', name: 'Lombardia' },
      { '@type': 'Country', name: 'Italia' },
    ],
    knowsAbout: [
      'montaggio scale',
      'posa in opera di scale',
      'scale a chiocciola',
      'scale a sbalzo',
      'scale a giorno',
      'scale a rampe',
      'scale in kit',
      'ringhiere in vetro',
      'parapetti',
      'smontaggio e smaltimento scale',
    ],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Servizi di montaggio scale',
      itemListElement: [
        'Montaggio scale per privati',
        'Montaggio scale per rivenditori e scalifici',
        'Rilievo misure',
        'Smontaggio e smaltimento della vecchia scala',
        'Montaggio ringhiere e parapetti',
        'Ricevimento merce, deposito e consegna in cantiere',
      ].map((name) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name } })),
    },
  };
  if (haTelefono) s.telephone = `+${soloCifre(azienda.telefono)}`;
  if (azienda.partitaIva) s.vatID = `IT${soloCifre(azienda.partitaIva)}`;
  return s;
}

export function schemaSito() {
  return {
    '@type': 'WebSite',
    '@id': ID_SITO,
    url: `${SITO}/`,
    name: azienda.nome,
    inLanguage: 'it-IT',
    publisher: { '@id': ID_AZIENDA },
  };
}

export function schemaBriciole(voci: { nome: string; url: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: voci.map((v, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: v.nome,
      item: `${SITO}${v.url}`,
    })),
  };
}

export function schemaFaq(voci: Faq[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: voci.map((f) => ({
      '@type': 'Question',
      name: f.domanda,
      acceptedAnswer: { '@type': 'Answer', text: f.risposta },
    })),
  };
}

export function schemaServizio(nome: string, descrizione: string, url: string, pubblico?: string) {
  const s: Record<string, unknown> = {
    '@type': 'Service',
    name: nome,
    description: descrizione,
    url: `${SITO}${url}`,
    serviceType: 'Montaggio scale',
    provider: { '@id': ID_AZIENDA },
    areaServed: [
      { '@type': 'AdministrativeArea', name: 'Lombardia' },
      { '@type': 'Country', name: 'Italia' },
    ],
  };
  if (pubblico) s.audience = { '@type': 'Audience', audienceType: pubblico };
  return s;
}
