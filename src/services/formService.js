const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/+$/, '');
const DEFAULT_USER_ID = Number(import.meta.env.VITE_DEFAULT_USER_ID ?? 1);

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok || payload?.isSuccess === false) {
    const error = new Error(
      payload?.error?.message
        ?? payload?.title
        ?? `The API request failed with status ${response.status}.`,
    );
    error.status = response.status;
    throw error;
  }

  if (!payload || !Object.hasOwn(payload, 'value')) {
    throw new Error('The API returned an unexpected response.');
  }

  return payload.value;
}

function toForm(form) {
  return { ...form, id: String(form.id) };
}

function toQuestion(question, lookupOptions = []) {
  return {
    ...question,
    id: String(question.id),
    formId: String(question.formId),
    lookupAttributeId: question.lookupAttributeId == null ? null : String(question.lookupAttributeId),
    lookupOptions: lookupOptions.map((option) => ({ ...option, id: String(option.id) })),
  };
}

function toResponse(response) {
  return {
    ...response,
    id: String(response.id),
    formId: String(response.formId),
    userId: String(response.userId),
    answers: (response.answers ?? []).map((answer) => {
      const answerValue = answer.answerValue === 'true'
        ? 'Yes'
        : answer.answerValue === 'false'
          ? 'No'
          : answer.answerValue;
      return {
        ...answer,
        questionId: String(answer.questionId),
        lookupValueId: answer.lookupValueId == null ? null : String(answer.lookupValueId),
        displayValue: answer.lookupValueName ?? answerValue ?? '—',
      };
    }),
  };
}

function questionRequest(question) {
  return {
    questionText: question.questionText,
    questionType: question.questionType,
    lookupAttributeId: question.lookupAttributeId ? Number(question.lookupAttributeId) : null,
    isRequired: question.isRequired,
    displayOrder: Number(question.displayOrder),
    isActive: question.isActive,
  };
}

function responseRequest(answers) {
  return answers
    .filter((answer) => answer.value !== '' && answer.value !== null && answer.value !== undefined
      && (!Array.isArray(answer.value) || answer.value.length > 0))
    .map((answer) => {
      if (Array.isArray(answer.value) && answer.value.length > 1) {
        throw new Error('This form includes a MULTISELECT answer with more than one choice. The current response schema supports only one lookup value per question.');
      }

      const value = Array.isArray(answer.value) ? answer.value[0] : answer.value;
      const lookupValueId = ['DROPDOWN', 'RADIO', 'MULTISELECT'].includes(answer.questionType)
        ? Number(value)
        : null;

      return {
        questionId: Number(answer.questionId),
        answerValue: lookupValueId === null ? String(value) : null,
        lookupValueId,
      };
    });
}

export async function getForms() {
  const forms = await request('/forms');
  return forms.map(toForm);
}

export async function getFormById(id) {
  try {
    const form = await request(`/forms/${encodeURIComponent(id)}`);
    return toForm(form);
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

export async function createForm(form) {
  return toForm(await request('/forms', {
    method: 'POST',
    body: JSON.stringify(form),
  }));
}

export async function updateForm(id, updates) {
  if (Object.keys(updates).length === 1 && Object.hasOwn(updates, 'isActive')) {
    return toForm(await request(`/forms/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: updates.isActive }),
    }));
  }

  return toForm(await request(`/forms/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  }));
}

export async function getLookupAttributes() {
  return request('/lookups/attributes');
}

export async function getLookupValues(attributeId) {
  return request(`/lookups/${encodeURIComponent(attributeId)}/values`);
}

export async function getQuestions(formId) {
  const questions = await request(`/forms/${encodeURIComponent(formId)}/questions`);
  const valuesByAttribute = new Map();
  await Promise.all(questions.map(async (question) => {
    if (question.lookupAttributeId == null || valuesByAttribute.has(question.lookupAttributeId)) return;
    valuesByAttribute.set(question.lookupAttributeId, getLookupValues(question.lookupAttributeId));
  }));

  const lookupOptionsByAttribute = new Map(
    await Promise.all([...valuesByAttribute].map(async ([attributeId, valuesPromise]) => [
      attributeId,
      await valuesPromise,
    ])),
  );

  return questions
    .map((question) => toQuestion(
      question,
      lookupOptionsByAttribute.get(question.lookupAttributeId) ?? [],
    ))
    .sort((left, right) => left.displayOrder - right.displayOrder);
}

export async function createQuestion(question) {
  const created = await request(`/forms/${encodeURIComponent(question.formId)}/questions`, {
    method: 'POST',
    body: JSON.stringify(questionRequest(question)),
  });
  return toQuestion(created);
}

export async function updateQuestion(id, updates) {
  const updated = await request(`/questions/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(questionRequest(updates)),
  });
  return toQuestion(updated);
}

export async function deleteQuestion(id) {
  return request(`/questions/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function getResponses() {
  const responses = await request('/responses');
  return responses.map(toResponse);
}

export async function getResponseById(id) {
  try {
    return toResponse(await request(`/responses/${encodeURIComponent(id)}`));
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

export async function saveDraft({ formId, answers, responseId }) {
  const body = JSON.stringify({ answers: responseRequest(answers) });
  const response = responseId
    ? await request(`/responses/${encodeURIComponent(responseId)}`, { method: 'PUT', body })
    : await request('/responses', {
      method: 'POST',
      body: JSON.stringify({
        formId: Number(formId),
        userId: DEFAULT_USER_ID,
        answers: responseRequest(answers),
      }),
    });
  return toResponse(response);
}

export async function submitResponse({ formId, answers, responseId }) {
  const draft = responseId
    ? await request(`/responses/${encodeURIComponent(responseId)}`, {
      method: 'PUT',
      body: JSON.stringify({ answers: responseRequest(answers) }),
    })
    : await request('/responses', {
      method: 'POST',
      body: JSON.stringify({
        formId: Number(formId),
        userId: DEFAULT_USER_ID,
        answers: responseRequest(answers),
      }),
    });

  try {
    return toResponse(await request(`/responses/${encodeURIComponent(draft.id)}/submit`, {
      method: 'POST',
    }));
  } catch (error) {
    error.responseId = String(draft.id);
    throw error;
  }
}

export const apiConfiguration = {
  mode: 'real API',
  baseUrl: API_BASE_URL,
  defaultUserId: DEFAULT_USER_ID,
};
