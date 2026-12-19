import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMinecraftFacts, MINECRAFT_FACTS } from '../js/minecraft.js';

test('Minecraft facts do not repeat immediately, including at the ends of the list', () => {
  for (const rng of [() => 0, () => 0.999999]) {
    const next = createMinecraftFacts(rng);
    let previous = next();
    for (let i = 0; i < 10; i++) {
      const current = next();
      assert.ok(MINECRAFT_FACTS.includes(current));
      assert.notEqual(current, previous);
      previous = current;
    }
  }
  assert.equal(createMinecraftFacts(() => 0.999999)(), MINECRAFT_FACTS.at(-1));
});
