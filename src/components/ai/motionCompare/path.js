const isObjectLike = (v) => v != null && (typeof v === 'object' || typeof v === 'function');

const tokenizePath = (path) => {
  if (typeof path !== 'string' || !path.trim()) return [];
  const tokens = [];
  let i = 0;
  while (i < path.length) {
    const ch = path[i];
    if (ch === '.') {
      i += 1;
      continue;
    }
    if (ch === '[') {
      const end = path.indexOf(']', i + 1);
      if (end === -1) return [];
      const inner = path.slice(i + 1, end).trim();
      if (!inner) return [];
      if ((inner.startsWith('"') && inner.endsWith('"')) || (inner.startsWith("'") && inner.endsWith("'"))) {
        tokens.push(inner.slice(1, -1));
      } else if (/^-?\d+$/.test(inner)) {
        tokens.push(Number(inner));
      } else {
        tokens.push(inner);
      }
      i = end + 1;
      continue;
    }
    let j = i;
    while (j < path.length && path[j] !== '.' && path[j] !== '[') j += 1;
    const seg = path.slice(i, j).trim();
    if (!seg) return [];
    tokens.push(seg);
    i = j;
  }
  return tokens;
};

export const getByPath = (obj, path, fallback = null) => {
  const tokens = Array.isArray(path) ? path : tokenizePath(path);
  if (!tokens.length) return fallback;
  let cur = obj;
  for (const t of tokens) {
    if (!isObjectLike(cur)) return fallback;
    cur = cur[t];
  }
  return cur == null ? fallback : cur;
};

export const hasPath = (obj, path) => getByPath(obj, path, undefined) !== undefined;

