import type { APIRoute } from 'astro';
import { AZIENDA, FAQ, INDIRIZZO_RIGA, SITO, haTelefono, getLavori } from '../lib/sito';

// File per gli assistenti AI (convenzione llms.txt): fatti essenziali e pagine principali,
// generato dagli stessi dati del sito così resta sempre aggiornato.
export const GET: APIRoute = async () => {
  const lavori = await getLavori();
  const righe = [
    `# ${AZIENDA.nome}`,
    '',
    `> ${AZIENDA.ragioneSociale} è un'impresa di Milano specializzata nel montaggio di scale di ogni tipo e di qualsiasi produttore, per privati, rivenditori e scalifici. Lavora ogni giorno entro circa due ore da Milano (Milano, provincia e Lombardia) e in tutta Italia per cantieri complessi, appalti o forniture di più scale.`,
    '',
    '## Fatti principali',
    '',
    `- Sede: ${INDIRIZZO_RIGA}`,
    `- Email: ${AZIENDA.email}`,
    ...(haTelefono ? [`- Telefono: ${AZIENDA.telefono}`] : []),
    `- Esperienza: circa ${AZIENDA.anniEsperienza} anni, migliaia di scale montate`,
    `- Squadre di montaggio: ${AZIENDA.squadre}, ogni caposquadra con oltre dieci anni di esperienza`,
    '- Preventivo gratuito; il rilievo delle misure in cantiere, se serve, ha un costo che dipende dalla distanza',
    '- Prima del montaggio l\'ambiente deve essere finito: pavimenti, prima mano di imbiancatura, corrente elettrica, serramenti, zona libera e senza altre imprese al lavoro',
    `- Garanzia sul montaggio: ${AZIENDA.garanziaMesi} mesi; assicurazione di responsabilità civile`,
    '- Tipologie: scale a rampe, a giorno, a chiocciola, a sbalzo, con alzata aperta o chiusa, in kit; ringhiere in vetro e in metallo; parapetti',
    '- Servizi: montaggio, rilievo misure, smontaggio e smaltimento della vecchia scala, ricevimento merce dal produttore, deposito, consegna in cantiere, documentazione per l\'ingresso in cantiere, autogru, carrelli elevatori, occupazione del suolo pubblico',
    '- Tempi: una giornata per una scala normale; due o più giorni per scale particolari',
    '- Escluso: assistenza muraria, sempre a carico del cliente',
    `- Richiesta di preventivo: ${SITO}/richiedi-un-montaggio/`,
    '',
    '## Pagine',
    '',
    `- [Home](${SITO}/): montaggio scale a Milano e in Lombardia`,
    `- [Privati](${SITO}/privati/): montaggio di scale comprate in negozio, online o in kit`,
    `- [Rivenditori e scalifici](${SITO}/rivenditori-e-scalifici/): montaggio conto terzi, logistica e cantieri`,
    `- [Scale che montiamo](${SITO}/scale-che-montiamo/): tipologie e cosa comporta il montaggio di ciascuna`,
    `- [Domande frequenti](${SITO}/domande-frequenti/)`,
    `- [Prima del montaggio](${SITO}/prima-del-montaggio/): come preparare casa, errori da evitare, la giornata di montaggio`,
    `- [Garanzia](${SITO}/garanzia/)`,
    `- [Richiedi un montaggio](${SITO}/richiedi-un-montaggio/)`,
    ...(lavori.length ? [`- [Lavori](${SITO}/lavori/): scale montate, con tipologia e provincia`] : []),
    '',
    '## Domande frequenti',
    '',
    ...FAQ.flatMap((f) => [`### ${f.domanda}`, '', f.risposta, '']),
  ];
  return new Response(righe.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
