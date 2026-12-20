import test from 'node:test';
import assert from 'node:assert/strict';

import {
  STORAGE_KEY,
  SEPARATOR,
  normaliseUrl,
  nextSlug,
  formatBookmark,
  parseBookmarks,
  parseCounter,
  sanitiseBookmarks,
} from '../src/lib/bookmarks.js';

test('URL normalisation: with and without https:// produce the same saved value', () => {
  assert.equal(normaliseUrl('example.com'), normaliseUrl('https://example.com'));
  assert.equal(normaliseUrl('  example.com  '), 'https://example.com/');
  assert.equal(normaliseUrl('https://example.com'), 'https://example.com/');
  assert.equal(
    normaliseUrl('github.com/features/copilot'),
    normaliseUrl('https://github.com/features/copilot'),
  );
  assert.equal(normaliseUrl('HTTPS://Example.COM/Path'), 'https://example.com/Path');
  assert.equal(normaliseUrl('http://localhost:4321'), 'http://localhost:4321/');
});

test('URL normalisation rejects junk without throwing', () => {
  for (const bad of ['', '   ', 'not a url', 'javascript:alert(1)', 'ftp://example.com', null, undefined, 42, {}]) {
    assert.equal(normaliseUrl(bad), '');
  }
});

test('slug generation is mona- prefixed base62 and deterministic', () => {
  assert.match(nextSlug(0), /^mona-[0-9A-Za-z]+$/);
  assert.match(nextSlug(250000), /^mona-[0-9A-Za-z]{4}$/);
  assert.equal(nextSlug(250000), 'mona-132G');
  assert.equal(nextSlug(250000), nextSlug(250000));
  assert.notEqual(nextSlug(250000), nextSlug(100001));
  assert.match(nextSlug(-5), /^mona-[0-9A-Za-z]+$/);
  assert.match(nextSlug(Number.MAX_SAFE_INTEGER), /^mona-[0-9A-Za-z]+$/);
});

test('a saved bookmark formats as "<url> :: <slug>" with the exact " :: " separator', () => {
  const saved = { url: 'https://www.example.com/', slug: 'mona-7fk2' };
  assert.equal(formatBookmark(saved), 'https://www.example.com/ :: mona-7fk2');
  assert.equal(SEPARATOR, ' :: ');
  assert.ok(formatBookmark(saved).includes(' :: '));
  assert.equal(formatBookmark(null), '');
});

test('storage key is the expected mona-bookmarks key', () => {
  assert.equal(STORAGE_KEY, 'mona-bookmarks');
});

test('loading empty, corrupted, legacy, or non-array values recovers instead of throwing', () => {
  // Empty / absent values
  assert.deepEqual(parseBookmarks(null), []);
  assert.deepEqual(parseBookmarks(undefined), []);
  assert.deepEqual(parseBookmarks(''), []);
  assert.deepEqual(parseBookmarks('[]'), []);

  // Corrupted JSON
  assert.deepEqual(parseBookmarks('{not json'), []);
  assert.deepEqual(parseBookmarks('[{"url":'), []);

  // Non-array primitives
  assert.deepEqual(parseBookmarks('42'), []);
  assert.deepEqual(parseBookmarks('"hello"'), []);
  assert.deepEqual(parseBookmarks('true'), []);
  assert.deepEqual(parseBookmarks('null'), []);
  assert.deepEqual(parseBookmarks('{}'), []);

  // Legacy wrapper shape
  assert.deepEqual(parseBookmarks(JSON.stringify({ bookmarks: [{ url: 'https://a.example/', slug: 'mona-1' }] })), [
    { url: 'https://a.example/', slug: 'mona-1' },
  ]);

  // Legacy url -> slug map shape
  assert.deepEqual(parseBookmarks(JSON.stringify({ 'https://b.example/': 'mona-2' })), [
    { url: 'https://b.example/', slug: 'mona-2' },
  ]);
});

test('malformed entries are dropped and valid ones kept', () => {
  const raw = JSON.stringify([
    { url: 'https://ok.example/', slug: 'mona-1' },
    null,
    'nope',
    42,
    [],
    { url: '', slug: 'mona-2' },
    { url: 'https://missing-slug.example/' },
    { url: 123, slug: 'mona-3' },
    { url: 'https://badslug.example/', slug: 'not-a-mona-slug' },
    { url: 'https://dup.example/', slug: 'mona-1' },
    { url: 'https://second.example/', slug: 'mona-4' },
  ]);
  assert.deepEqual(parseBookmarks(raw), [
    { url: 'https://ok.example/', slug: 'mona-1' },
    { url: 'https://second.example/', slug: 'mona-4' },
  ]);
  assert.deepEqual(sanitiseBookmarks('not an array'), []);
});

test('counter parsing recovers to the fallback for untrusted values', () => {
  assert.equal(parseCounter('1234', 250000), 1234);
  assert.equal(parseCounter('garbage', 250000), 250000);
  assert.equal(parseCounter(null, 250000), 250000);
  assert.equal(parseCounter('-9', 250000), 250000);
});
