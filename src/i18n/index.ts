import tr from './tr.json';

type NestedRecord = { [key: string]: string | NestedRecord };

export function t(key: string, params?: Record<string, string | number>): string {
  const parts = key.split('.');
  let current: string | NestedRecord | undefined = tr as NestedRecord;

  for (const part of parts) {
    if (typeof current === 'object' && current !== null && part in current) {
      current = current[part];
    } else {
      return key;
    }
  }

  let result = typeof current === 'string' ? current : key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      result = result.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return result;
}
