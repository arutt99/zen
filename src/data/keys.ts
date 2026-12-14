export const KEY_ACTIONS: Record<string, string> = {
  W: 'Walk up', A: 'Walk left', S: 'Walk down', D: 'Walk right',
  E: 'Interact', L: 'Listen', B: 'Field notes', F: 'Decorate', R: 'Turn', Q: 'Put back',
};

// Store just the physical letters that differ. Fixed arrows, Space and Enter always work.
export function readKeys(raw: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  const used = new Set<string>();
  if (!raw || typeof raw !== 'object') return result;
  for (const action of Object.keys(KEY_ACTIONS)) {
    const key = (raw as Record<string, unknown>)[action] ?? action;
    if (typeof key !== 'string' || !/^[A-Z]$/.test(key) || used.has(key)) return {};
    if (key !== action) result[action] = key;
    used.add(key);
  }
  return result;
}

export function actionCode(code: string, keys: Record<string, string>): string {
  if (!/^Key[A-Z]$/.test(code)) return code;
  const letter = code.slice(3);
  const action = Object.keys(KEY_ACTIONS).find(id => (keys[id] ?? id) === letter);
  return action ? 'Key' + action : '';
}
