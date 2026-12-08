import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Criterion = 1 | 2 | 3 | 4 | 5;
type GuardName = 'singleLine' | 'notBlank' | 'length' | 'ascii' |
  'noDoubledSpace' | 'trimmed' | 'concreteNoun' | 'oneSentence' |
  'noLinks' | 'bannedStock';
type Guard = { name: GuardName; protects: readonly Criterion[]; test: (text: string) => boolean };
type Entry = { text: string; concreteNoun: string; guards: readonly Guard[] };

const CONCRETE_NOUN: string = 'shoe';
const SENTENCE: string = 'A stranger\'s dog sat on my shoe, and she whispered, "He\'s new at making friends, but I think that\'s his business card".';
assert.ok(SENTENCE.includes(CONCRETE_NOUN), 'concreteNoun: literal substring required');
const entry: Entry = {
  text: SENTENCE,
  concreteNoun: CONCRETE_NOUN,
  guards: [
    { name: 'singleLine', protects: [1, 5], test: text => !/[\r\n\u2028\u2029]/.test(text) },
    { name: 'notBlank', protects: [1], test: text => text.trim().length > 0 },
    { name: 'length', protects: [1, 5], test: text => [...text].length >= 1 && [...text].length <= 280 },
    { name: 'ascii', protects: [5], test: text => /^[\x20-\x7e]*$/.test(text) },
    { name: 'noDoubledSpace', protects: [5], test: text => !text.includes('  ') },
    { name: 'trimmed', protects: [5], test: text => text === text.trim() },
    { name: 'concreteNoun', protects: [1, 2, 4], test: text => text.includes(CONCRETE_NOUN) },
    { name: 'oneSentence', protects: [1, 5], test: text => (text.match(/[.!?]/g) ?? []).length === 1 && /[.!?]$/.test(text) },
    { name: 'noLinks', protects: [5], test: text => !/http|www\.|[1-9A-HJ-NP-Za-km-z]{32,}/i.test(text) },
    { name: 'bannedStock', protects: [2, 3, 4], test: text => !/be kind|you are doing (better|great)|the world needs|stay positive|smile more/i.test(text) },
  ],
};

/*
 * Criterion map (guards check form, not a guarantee of a smile):
 * 1 = one smile-worthy sentence; 2 = warmth; 3 = wit;
 * 4 = originality; 5 = single sentence, no links or wallets.
 * singleLine -> 1,5; notBlank -> 1; length -> 1,5; ascii -> 5;
 * noDoubledSpace -> 5; trimmed -> 5; concreteNoun -> 1,2,4;
 * oneSentence -> 1,5; noLinks -> 5; bannedStock -> 2,3,4.
 * The literal-substring assertion above supports 1,2,4 by grounding
 * the scene; byteEquality below supports 1,5 by preserving it on disk.
 * Rejected bus draft: "Good, I was hoping you'd win" was warm but
 * used a familiar race metaphor instead of an intimate, specific image.
 */
for (const guard of entry.guards) {
  assert.ok(
    guard.test(entry.text),
    `Guard failed: ${guard.name} (criteria ${guard.protects.join(',')})`,
  );
}
const directory = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(directory, { recursive: true });
const destination = join(directory, 'entry.txt');
writeFileSync(destination, entry.text, 'utf8');
const actual = readFileSync(destination);
assert.ok(actual.equals(Buffer.from(entry.text, 'utf8')), 'byteEquality');
console.log(`Characters: ${[...entry.text].length}`);
console.log(`Bytes: ${actual.length}`);
console.log(entry.text);
