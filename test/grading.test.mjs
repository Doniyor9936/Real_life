import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gradeAnswer, isOpen, normalizeAnswer } from '../dist/attempts/utils/grading.util.js';

const opt = (id, isCorrect) => ({ id, text: id, imageUrl: null, isCorrect });
const multi = { type: 'MULTIPLE', points: 2, acceptedAnswers: [], options: [opt('a', true), opt('b', true), opt('c', false)] };

test('ko‘p javobli savolda to‘liq moslik talab qilinadi', () => {
  assert.equal(gradeAnswer(multi, { optionIds: ['b', 'a'], text: null }), true);
  assert.equal(gradeAnswer(multi, { optionIds: ['a'], text: null }), false);
  assert.equal(gradeAnswer(multi, { optionIds: ['a', 'b', 'c'], text: null }), false);
  assert.equal(gradeAnswer(multi, undefined), false);
});
test('ochiq savol: yozilish farqlari va qo‘lda baholash', () => {
  const q = { type: 'OPEN', points: 1, options: [], acceptedAnswers: ['O‘zbekiston', '3.5'] };
  assert.equal(gradeAnswer(q, { optionIds: [], text: "  o'ZBEKISTON " }), true);
  assert.equal(gradeAnswer(q, { optionIds: [], text: '3,5' }), true);
  assert.equal(gradeAnswer(q, { optionIds: [], text: '35' }), false);
  assert.equal(gradeAnswer({ ...q, acceptedAnswers: [] }, { optionIds: [], text: 'insho' }), null);
  assert.equal(normalizeAnswer('a,  b'), 'a, b');
});
test('ochilish qoidalari', () => {
  const past = new Date(Date.now() - 1000), future = new Date(Date.now() + 1e6);
  assert.equal(isOpen('MANUAL', null, past, true), false);
  assert.equal(isOpen('MANUAL', past, null, false), true);
  assert.equal(isOpen('AFTER_END', null, past, false), true);
  assert.equal(isOpen('AFTER_END', null, future, true), false);
  assert.equal(isOpen('AFTER_END', null, null, true), false);
  assert.equal(isOpen('AFTER_SUBMIT', null, null, false), false);
});
