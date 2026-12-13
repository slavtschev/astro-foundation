// Form enhancement for form[data-enhance] (framework-owned). Adds behaviour, no styles.
//
// The native constraint attributes (required, type, pattern, minlength, …) stay the rules.
// Messages come from data-msg-{validity} on each field and are written into #{field-id}-error.
// Forms with data-netlify or data-ajax are submitted with fetch; others post natively once valid.
// Styling hooks: form[data-state="invalid|submitting|success|error"], [aria-invalid="true"].
// Without JS the browser validates and the form posts natively to its action.

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const MESSAGES: [keyof ValidityState, string][] = [
  ['valueMissing', 'required'],
  ['typeMismatch', 'type'],
  ['patternMismatch', 'pattern'],
  ['tooShort', 'too-short'],
  ['tooLong', 'too-long'],
  ['rangeUnderflow', 'range-underflow'],
  ['rangeOverflow', 'range-overflow'],
];

function fieldsOf(form: HTMLFormElement): Field[] {
  return [...form.elements].filter(
    (el): el is Field =>
      (el instanceof HTMLInputElement ||
        el instanceof HTMLSelectElement ||
        el instanceof HTMLTextAreaElement) &&
      el.willValidate,
  );
}

function messageFor(field: Field): string {
  for (const [key, suffix] of MESSAGES) {
    if (field.validity[key])
      return field.getAttribute(`data-msg-${suffix}`) ?? field.validationMessage;
  }
  return field.validationMessage;
}

function validate(field: Field): boolean {
  const valid = field.checkValidity();
  const errorId = field.id ? `${field.id}-error` : '';
  const errorEl = errorId ? document.getElementById(errorId) : null;
  if (valid) {
    field.removeAttribute('aria-invalid');
    if (errorEl) errorEl.textContent = '';
    return true;
  }
  field.setAttribute('aria-invalid', 'true');
  if (errorEl) {
    errorEl.textContent = messageFor(field);
    const ids = (field.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
    if (!ids.includes(errorId)) field.setAttribute('aria-describedby', [...ids, errorId].join(' '));
  }
  return false;
}

function enhance(form: HTMLFormElement) {
  form.noValidate = true;
  const touched = new WeakSet<Field>();
  const success = form.querySelector<HTMLElement>('[data-form-success]');
  const failure = form.querySelector<HTMLElement>('[data-form-error]');
  const submitButton = form.querySelector<HTMLButtonElement | HTMLInputElement>('[type="submit"]');

  for (const field of fieldsOf(form)) {
    const mark = () => touched.add(field);
    field.addEventListener('input', mark);
    field.addEventListener('change', mark);
    field.addEventListener('blur', () => touched.has(field) && validate(field));
  }

  form.addEventListener('submit', async (event) => {
    const invalid = fieldsOf(form).filter((field) => !validate(field));
    if (invalid.length) {
      event.preventDefault();
      form.dataset.state = 'invalid';
      invalid[0].focus();
      return;
    }
    if (!form.hasAttribute('data-netlify') && !form.hasAttribute('data-ajax')) return;

    event.preventDefault();
    form.dataset.state = 'submitting';
    if (submitButton) submitButton.disabled = true;
    if (failure) failure.hidden = true;

    const data = new FormData(form);
    const name = form.getAttribute('name');
    if (name && !data.has('form-name')) data.set('form-name', name);
    const multipart = form.getAttribute('enctype') === 'multipart/form-data';

    try {
      const response = await fetch(form.dataset.endpoint ?? '/', {
        method: 'POST',
        // Multipart: let the browser set the content type with its boundary.
        body: multipart ? data : new URLSearchParams(data as unknown as Record<string, string>),
        headers: multipart ? undefined : { 'Content-Type': 'application/x-www-form-urlencoded' },
      });
      if (!response.ok) throw new Error(`Form submission failed: ${response.status}`);
      if (form.hasAttribute('data-redirect')) {
        window.location.assign(form.getAttribute('action') ?? '/');
        return;
      }
      form.dataset.state = 'success';
      if (success) {
        success.hidden = false;
        if (!success.hasAttribute('tabindex')) success.tabIndex = -1;
        success.focus();
      }
    } catch {
      form.dataset.state = 'error';
      if (failure) failure.hidden = false;
      if (submitButton) submitButton.disabled = false;
    }
  });
}

document.querySelectorAll<HTMLFormElement>('form[data-enhance]').forEach(enhance);
