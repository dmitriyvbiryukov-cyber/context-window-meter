const test=require('node:test');const assert=require('node:assert/strict');const estimate=require('../estimate.js');
test('empty',()=>assert.equal(estimate(''),0));
test('Cyrillic length matters',()=>assert.ok(estimate('контекстуализация')>estimate('да')));
test('mixed scripts',()=>assert.ok(estimate('Привет world 123 😀')>0));
