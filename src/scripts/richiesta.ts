/**
 * Richiesta guidata in 5 passi.
 * Senza JavaScript il modulo funziona comunque: tutti i passi sono visibili
 * e la validazione è quella del browser. Con JavaScript diventa a passi,
 * riduce le foto prima dell'invio e mostra errori chiari in italiano.
 */

const LIMITE_PDF = 4 * 1024 * 1024; // 4 MB
const LIMITE_IMMAGINE = 4 * 1024 * 1024; // dopo la riduzione
const LIMITE_TOTALE = 7.5 * 1024 * 1024; // Netlify accetta al massimo 8 MB per invio
const LATO_MAX = 1920;

const kb = (n: number) => (n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

async function riduciImmagine(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) || typeof createImageBitmap !== 'function') return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
  } catch {
    return file; // formato che il browser non sa leggere: lo inviamo così com'è
  }
  const scala = Math.min(1, LATO_MAX / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scala);
  const h = Math.round(bitmap.height * scala);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.8));
  if (!blob || blob.size >= file.size) return file;
  const nome = file.name.replace(/\.[^.]+$/, '') + '.jpg';
  return new File([blob], nome, { type: 'image/jpeg', lastModified: Date.now() });
}

function sostituisciFile(input: HTMLInputElement, file: File): boolean {
  try {
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    return true;
  } catch {
    return false;
  }
}

function messaggioErrore(el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): string {
  const v = el.validity;
  if (el instanceof HTMLInputElement && el.type === 'radio') return 'Scegli una delle opzioni.';
  if (el instanceof HTMLInputElement && el.type === 'checkbox') return 'Serve il consenso per inviare la richiesta.';
  if (v.valueMissing) return el.tagName === 'SELECT' ? 'Scegli una delle opzioni.' : 'Questo campo è obbligatorio.';
  if (el.name === 'cap') return 'Inserisci un CAP di 5 cifre.';
  if (el.name === 'telefono') return 'Inserisci un numero di telefono valido.';
  if (el.type === 'email') return 'Inserisci un indirizzo email valido.';
  return 'Controlla questo campo.';
}

export function avviaRichiesta(): void {
  const form = document.querySelector<HTMLFormElement>('#modulo-richiesta');
  if (!form) return;

  const passi = Array.from(form.querySelectorAll<HTMLFieldSetElement>('fieldset[data-passo]'));
  const btnAvanti = form.querySelector<HTMLButtonElement>('[data-avanti]')!;
  const btnIndietro = form.querySelector<HTMLButtonElement>('[data-indietro]')!;
  const btnInvia = form.querySelector<HTMLButtonElement>('[data-invia]')!;
  const riempimento = form.querySelector<HTMLElement>('.avanzamento__riempimento')!;
  const etichetta = form.querySelector<HTMLElement>('[data-etichetta-passo]')!;
  const numero = form.querySelector<HTMLElement>('[data-numero-passo]')!;
  const erroreGenerale = form.querySelector<HTMLElement>('[data-errore-generale]')!;
  let corrente = 1;
  let inInvio = false;

  form.classList.add('is-enhanced');
  form.noValidate = true;

  /* ---------- Campi condizionali ---------- */
  const condizionali = Array.from(form.querySelectorAll<HTMLElement>('[data-mostra-se], [data-nascondi-se]'));
  const aggiornaCondizionali = () => {
    for (const el of condizionali) {
      const mostra = el.dataset.mostraSe !== undefined;
      const [nome, valore] = ((mostra ? el.dataset.mostraSe : el.dataset.nascondiSe) || '').split('=');
      const scelto = form.querySelector<HTMLInputElement>(`input[name="${nome}"]:checked`);
      el.hidden = mostra ? scelto?.value !== valore : scelto?.value === valore;
    }
  };
  form.addEventListener('change', aggiornaCondizionali);
  aggiornaCondizionali();

  // Dopo una scelta, se il pulsante per proseguire non si vede, lo porta in vista.
  form.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.type !== 'radio') return;
    const pulsante = corrente < passi.length ? btnAvanti : btnInvia;
    const r = pulsante.getBoundingClientRect();
    if (r.bottom > window.innerHeight || r.top < 0) pulsante.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  /* ---------- Errori ---------- */
  const togliErrore = (campo: Element | null) => {
    if (!campo) return;
    campo.classList.remove('is-errore');
    campo.querySelector('.errore-campo')?.remove();
  };
  const mettiErrore = (campo: Element, testo: string, id: string) => {
    togliErrore(campo);
    campo.classList.add('is-errore');
    const p = document.createElement('p');
    p.className = 'errore-campo';
    p.id = id;
    p.textContent = testo;
    campo.appendChild(p);
  };
  form.addEventListener('input', (e) => togliErrore((e.target as Element).closest('.campo, .consenso')));
  form.addEventListener('change', (e) => togliErrore((e.target as Element).closest('.campo, .consenso')));

  function validaPasso(fs: HTMLFieldSetElement): boolean {
    const campi = Array.from(fs.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input, select, textarea'));
    const gruppiVisti = new Set<string>();
    let primo: HTMLElement | null = null;

    for (const el of campi) {
      if (el.closest('[hidden]') || el.type === 'hidden') continue;
      const contenitore = el.closest('.campo, .consenso');
      if (el instanceof HTMLInputElement && el.type === 'file') {
        if (el.required && !el.files?.length && contenitore) {
          mettiErrore(contenitore, 'Carica questo file per continuare.', `errore-${el.name}`);
          primo ??= el;
        }
        continue;
      }
      if (el instanceof HTMLInputElement && el.type === 'radio') {
        if (gruppiVisti.has(el.name)) continue;
        gruppiVisti.add(el.name);
        const gruppo = fs.querySelectorAll<HTMLInputElement>(`input[name="${el.name}"]`);
        const obbligatorio = Array.from(gruppo).some((r) => r.required);
        const scelto = Array.from(gruppo).some((r) => r.checked);
        if (obbligatorio && !scelto && contenitore) {
          mettiErrore(contenitore, messaggioErrore(el), `errore-${el.name}`);
          primo ??= gruppo[0];
        }
        continue;
      }
      if (!el.checkValidity() && contenitore) {
        mettiErrore(contenitore, messaggioErrore(el), `errore-${el.name}`);
        el.setAttribute('aria-describedby', `errore-${el.name}`);
        el.setAttribute('aria-invalid', 'true');
        primo ??= el;
      } else {
        el.removeAttribute('aria-invalid');
      }
    }
    if (primo) primo.focus();
    return !primo;
  }

  /* ---------- Navigazione tra i passi ---------- */
  function mostra(n: number, spostaFocus = true) {
    corrente = n;
    passi.forEach((p) => p.classList.toggle('is-attivo', Number(p.dataset.passo) === n));
    riempimento.dataset.passo = String(n);
    numero.textContent = String(n);
    etichetta.textContent = passi[n - 1].dataset.titolo || '';
    btnIndietro.hidden = n === 1;
    btnAvanti.hidden = n === passi.length;
    btnInvia.hidden = n !== passi.length;
    erroreGenerale.hidden = true;
    if (spostaFocus) {
      const legend = passi[n - 1].querySelector<HTMLElement>('legend');
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
      legend?.focus({ preventScroll: true });
    }
  }

  const avanti = () => {
    if (validaPasso(passi[corrente - 1]) && corrente < passi.length) mostra(corrente + 1);
  };
  btnAvanti.addEventListener('click', avanti);
  btnIndietro.addEventListener('click', () => corrente > 1 && mostra(corrente - 1));
  mostra(1, false);

  /* ---------- Foto e planimetria ---------- */
  form.querySelectorAll<HTMLInputElement>('input[data-file]').forEach((input) => {
    const campo = input.closest('.campo')!;
    const anteprima = campo.querySelector<HTMLElement>('[data-anteprima]')!;
    let urlAnteprima = '';

    input.addEventListener('change', async () => {
      togliErrore(campo);
      if (urlAnteprima) URL.revokeObjectURL(urlAnteprima);
      anteprima.hidden = true;
      anteprima.replaceChildren();
      const file = input.files?.[0];
      if (!file) return;

      const isPdf = file.type === 'application/pdf';
      const isImmagine = file.type.startsWith('image/') || /\.(heic|heif)$/i.test(file.name);
      if (!isPdf && !isImmagine) {
        input.value = '';
        mettiErrore(campo, 'Puoi caricare solo foto o PDF.', `errore-${input.name}`);
        return;
      }

      let finale = file;
      if (isImmagine) {
        anteprima.hidden = false;
        anteprima.textContent = 'Riduco la foto…';
        const ridotta = await riduciImmagine(file);
        if (ridotta !== file && sostituisciFile(input, ridotta)) finale = ridotta;
      }

      const limite = isPdf ? LIMITE_PDF : LIMITE_IMMAGINE;
      if (finale.size > limite) {
        input.value = '';
        anteprima.hidden = true;
        mettiErrore(campo, `Il file pesa ${kb(finale.size)}: il massimo è ${kb(limite)}. Prova con una foto o un PDF più leggero.`, `errore-${input.name}`);
        return;
      }

      anteprima.replaceChildren();
      if (finale.type.startsWith('image/') && finale.type !== 'image/heic') {
        const img = document.createElement('img');
        urlAnteprima = URL.createObjectURL(finale);
        img.src = urlAnteprima;
        img.alt = '';
        anteprima.appendChild(img);
      }
      const testo = document.createElement('span');
      testo.textContent = `${finale.name} · ${kb(finale.size)}`;
      anteprima.appendChild(testo);
      anteprima.hidden = false;
    });
  });

  /* ---------- Invio ---------- */
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (inInvio) return;

    // Invio con il tasto Enter a metà percorso: vale come "Avanti".
    if (corrente < passi.length) {
      avanti();
      return;
    }
    for (let i = 0; i < passi.length; i++) {
      if (!validaPasso(passi[i])) {
        if (i + 1 !== corrente) {
          mostra(i + 1);
          validaPasso(passi[i]);
        }
        return;
      }
    }

    const dati = new FormData(form);
    let totale = 0;
    dati.forEach((v) => {
      if (v instanceof File) totale += v.size;
    });
    if (totale > LIMITE_TOTALE) {
      mostra(3);
      erroreGenerale.textContent = `Le foto insieme pesano ${kb(totale)}: il massimo è ${kb(LIMITE_TOTALE)}. Togli una foto e mandacela dopo per email o WhatsApp.`;
      erroreGenerale.hidden = false;
      return;
    }

    inInvio = true;
    btnInvia.disabled = true;
    btnInvia.textContent = 'Invio in corso…';
    erroreGenerale.hidden = true;

    try {
      const risposta = await fetch('/', { method: 'POST', body: dati });
      if (!risposta.ok) throw new Error(String(risposta.status));
      window.location.assign('/grazie/');
    } catch {
      erroreGenerale.textContent = 'Non siamo riusciti a inviare la richiesta. Controlla la connessione e riprova, oppure scrivici a montaggi@posainopera.eu.';
      erroreGenerale.hidden = false;
      erroreGenerale.focus();
      btnInvia.disabled = false;
      btnInvia.textContent = 'Invia la richiesta';
      inInvio = false;
    }
  });
}
