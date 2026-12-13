import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import vm from 'node:vm';

test('distributed DSH factory activates and disposes its styles with the plugin', async () => {
  const source = await readFile(new URL('../dist/client.js', import.meta.url), 'utf8');
  let moduleEntry;
  const styles = new Set();
  const document = {
    // ProseMirror checks browser capabilities when the plugin factory loads.
    documentElement: { style: {} },
    createElement: () => ({ textContent: '', remove() { styles.delete(this); } }),
    head: { append: (element) => styles.add(element) },
  };
  vm.runInNewContext(source, { window: { __ModuleLoader__: { load: (entry) => { moduleEntry = entry; } } }, document });
  assert.equal(moduleEntry.id, '@wtt/dsh-creation-workbench');
  const localRequire = createRequire(import.meta.url);
  const previewId = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview';
  const office = { get: () => ({ maxReaders: 3 }) };
  let previewConfig;
  const plugin = moduleEntry.factory(name => name === previewId
    ? { apply(_scope, config) { previewConfig = config; } } : localRequire(name));
  const disposers = [], registrations = [], sources = new Set();
  const ctx = {
    get: key => key === 'config' ? { resolveConfigByPackage(id) { assert.equal(id, previewId); return { office }; } } : undefined,
    configForms: { get: () => ({}), describe: () => ({}) },
    effect: (apply) => { disposers.push(apply()); },
    inputTriggers: { registerSource: source => { sources.add(source); return () => sources.delete(source); } },
    slots: { inject: (_key, apply) => apply(), entriesOfSlot: () => [], subscribe: () => () => {},
      register: (options, component) => { registrations.push({ options, component }); return () => {}; } },
  };
  plugin.apply(ctx);
  assert.equal(previewConfig.office, office);
  assert.equal(previewConfig.excel.get(), undefined);
  assert.equal(previewConfig.newFilePreview.get(), undefined);
  previewConfig.newFilePreview.subscribe(() => {})();
  assert.equal(styles.size, 1);
  assert.equal(plugin.inject.includes('remote.credentials'), true);
  assert.equal(registrations.find(r => r.options.name === 'settings.models.footer').options.id, 'wtt-media-services');
  assert.deepEqual([...sources].map(s=>s.name).sort(),['wtt-course-native-editor','wtt-project-agent','wtt-project-assistant']);
  const mention=[...sources].find(s=>s.name==='wtt-project-assistant');
  assert.equal(mention.trigger,'@');
  assert.equal((await mention.candidates({sessionId:'unrelated'},{query:'',position:'leading'})).length,0);
  assert.equal(plugin.inject.includes('inputTriggers'), true);
  assert.equal(plugin.inject.includes('conversation'), true);
  assert.deepEqual(registrations.filter(r => r.options.name === 'conversation.input.dock').map(r => r.options.id).sort(),
    ['wtt-canvas-assets', 'wtt-course-edit-reference','wtt-project-agent-input']);
  assert.match([...styles][0].textContent, /\.wtt-course-workbench/);
  assert.equal(registrations.find((r) => r.options.name === 'main').options.key, 'wtt-creation-workbench');
  assert.equal(registrations.find((r) => r.options.name === 'sidebar.panellist').options.id, 'wtt-creation-workbench');
  for (const dispose of disposers) dispose?.();
  assert.equal(styles.size, 0);
  assert.equal(sources.size, 0);
});
