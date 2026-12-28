import assert from "node:assert/strict";
import { test } from "node:test";
import { judge, mark } from "./words.ts";

// The real list is stored as numbers. These tests use words of their own, and check that ordinary talk passes the real one.
const list = new Set(["zorp", "glimmer you", "i will blap you"].map(mark));

test("a blocked word is caught however it is dressed up", () => {
  for (const line of ["zorp", "ZORP!", "you zorps", "what a z0rp", "z.o.r.p", "z-o-r-p", "z o r p", "zoooorp", "zorrrrp", "zórp", "zorp42", "42zorp", "hello,zorp", "\"zorp\"", "ｚｏｒｐ", "zоrp"]) assert.equal(judge(line, list), "words", line);
  for (const line of ["I will blap you", "i will BLAP you!!", "ok, i will bl4p you", "Glimmer you"]) assert.equal(judge(line, list), "words", line);
  for (const line of ["zorpian", "czorp", "blap you", "i will not blap you", "glimmer", "z or p"]) assert.equal(judge(line, list), null, line);
});

test("links and phone numbers are caught, times and scores are not", () => {
  for (const line of ["go to https://a.b", "www.example.org", "example.com", "example . com", "example dot com", "example (dot) com", "me@mail.net", "discord.gg/abc", "bit.ly/3x", "site.app/x"]) assert.equal(judge(line), "link", line);
  for (const line of ["call 303 555 0123 4", "303-555-0123", "(303) 555-0123", "555-0123", "3 0 3 5 5 5 0 1 2 3", "+1 303.555.0123"]) assert.equal(judge(line), "number", line);
  for (const line of ["race at 9:30?", "21-19 for us", "i got 12450 points", "3 2 1 go", "room 1B40, level 2", "ok.me too", "wait...what", "nice.lets go", "class at 10.30", "connect the dots", "2026"]) assert.equal(judge(line), null, line);
});

test("ordinary talk and ordinary swearing pass", () => {
  const lines = `Hey! Want to race to Varsity Lake?|that was fucking amazing|holy shit you made that dunk|damn, my bad|who's at the party tonight|kick his ass in the race lol|this class sucks ass
    |spicy ramen at the C4C|the raccoon by the dumpster|Scunthorpe|grape soda|my therapist said so|I'm from Nigeria|Niger is a country|Essex girl|a cocktail party|Dickens is boring|assessment due monday|shoot it!!|shoot from the line
    |you're killing it|I will destroy you in this race|I'm dead lmao|this hill is killing me|kill the lights|snowball fight?|let's play cornhole|summa cum laude|hang out at Norlin?|hang yourself a poster... no wait|meet me on the roof|go buffs|Sko Buffs!
    |look at the Flatirons, wow|ima head out|gonna get food, u want anything|see your ride over there|ride my board|touch the dome|grab my hoverboard|show me your outfit|show me your board|I love you guys|he hit the post|it's midnight, go to bed|analysis homework|the classics building|Hell yeah|1488 Broadway?`;
  const refused = lines.split("|").map((line) => line.trim()).filter((line) => judge(line));
  // The last two are the price of a careful list: a phrase that is nearly always meant badly, and a number with a meaning.
  assert.deepEqual(refused, ["hang yourself a poster... no wait", "1488 Broadway?"]);
});
