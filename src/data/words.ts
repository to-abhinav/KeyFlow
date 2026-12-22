export const COMMON_WORDS: string[] = [
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you',
  'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she', 'or', 'an', 'will', 'my',
  'one', 'all', 'would', 'there', 'their', 'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which',
  'go', 'me', 'when', 'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take', 'people', 'into',
  'year', 'your', 'good', 'some', 'could', 'them', 'see', 'other', 'than', 'then', 'now', 'look', 'only',
  'come', 'its', 'over', 'think', 'also', 'back', 'after', 'use', 'two', 'how', 'our', 'work', 'first', 'well',
  'way', 'even', 'new', 'want', 'because', 'any', 'these', 'give', 'day', 'most', 'us', 'great', 'between',
  'need', 'large', 'often', 'hand', 'high', 'place', 'hold', 'turn', 'such', 'follow', 'act', 'why', 'ask',
  'change', 'went', 'light', 'kind', 'off', 'house', 'picture', 'try', 'again', 'animal', 'point', 'world',
  'near', 'build', 'self', 'earth', 'father', 'head', 'stand', 'own', 'page', 'should', 'country', 'found',
  'answer', 'school', 'grow', 'study', 'still', 'learn', 'plant', 'cover', 'food', 'sun', 'four', 'thought',
  'let', 'keep', 'eye', 'never', 'last', 'door', 'city', 'tree', 'cross', 'since', 'hard', 'start', 'might',
  'story', 'saw', 'far', 'sea', 'draw', 'left', 'late', 'run', 'while', 'press', 'close', 'night', 'real',
  'life', 'few', 'stop', 'open', 'seem', 'together', 'next', 'white', 'children', 'begin', 'got', 'walk',
  'example', 'ease', 'paper', 'often', 'always', 'music', 'those', 'both', 'mark', 'book', 'letter', 'until',
  'mile', 'river', 'car', 'feet', 'care', 'second', 'group', 'carry', 'took', 'rain', 'room', 'friend', 'began',
  'idea', 'fish', 'mountain', 'north', 'once', 'base', 'hear', 'horse', 'cut', 'sure', 'watch', 'color', 'face',
  'wood', 'main', 'enough', 'plain', 'usual', 'young', 'ready', 'above', 'ever', 'red', 'list', 'though',
  'feel', 'talk', 'bird', 'soon', 'body', 'dog', 'family', 'direct', 'pose', 'leave', 'song', 'measure',
  'state', 'product', 'black', 'short', 'numeral', 'class', 'wind', 'question', 'happen', 'complete', 'ship',
  'area', 'half', 'rock', 'order', 'fire', 'south', 'problem', 'piece', 'told', 'knew', 'pass', 'farm', 'top',
  'whole', 'king', 'size', 'heard', 'best', 'hour', 'better', 'true', 'during', 'hundred', 'remember', 'step',
  'early', 'west', 'ground', 'interest', 'reach', 'fast', 'five', 'sing', 'listen', 'table', 'travel', 'less',
  'morning', 'simple', 'several', 'vowel', 'toward', 'against', 'pattern', 'slow', 'center', 'love', 'person',
  'money', 'serve', 'appear', 'road', 'map', 'science', 'rule', 'govern', 'pull', 'cold', 'notice', 'voice',
  'fall', 'power', 'town', 'fine', 'certain', 'fly', 'unit', 'lead', 'dark', 'machine', 'note', 'wait', 'plan',
  'figure', 'star', 'field', 'rest', 'correct', 'able', 'pound', 'done', 'beauty', 'drive', 'stood', 'contain',
  'front', 'teach', 'week', 'final', 'gave', 'green', 'quick', 'develop', 'sleep', 'warm', 'free', 'minute',
  'strong', 'special', 'mind', 'behind', 'clear', 'tail', 'produce', 'fact', 'street', 'inch', 'course', 'stay',
  'wheel', 'full', 'force', 'blue', 'object', 'decide', 'surface', 'deep', 'moon', 'island', 'foot', 'system',
  'busy', 'test', 'record', 'boat', 'common', 'gold', 'possible', 'plane', 'age', 'wonder', 'laugh', 'thousand',
  'check', 'game', 'shape', 'miss', 'brought', 'heat', 'snow', 'bring', 'distant', 'fill', 'east', 'paint',
  'language', 'among', 'focus', 'speed', 'rhythm', 'keyboard', 'finger', 'memory', 'signal', 'window', 'screen',
  'modern', 'simple', 'bright', 'quiet', 'smooth', 'steady', 'balance', 'energy', 'design', 'future', 'method',
  'reason', 'result', 'effort', 'craft', 'habit', 'skill', 'growth', 'motion', 'fluid', 'sharp', 'clear', 'flow',
  'nature', 'coffee', 'bridge', 'garden', 'shadow', 'silver', 'vector', 'cursor', 'stream', 'branch', 'socket',
  'thread', 'module', 'buffer', 'matrix', 'syntax', 'layout', 'canvas', 'border', 'folder', 'volume', 'output',
  'switch', 'engine', 'filter', 'format', 'export', 'search', 'delete', 'update', 'create', 'launch', 'render',
];

export const CODE_SNIPPETS: Array<{ title: string; code: string }> = [
  {
    title: 'TypeScript Utility',
    code: 'export function clamp(value: number, min: number, max: number): number { return Math.min(max, Math.max(min, value)); } const score = clamp(94.6, 0, 100); console.log(`score=${score}`);',
  },
  {
    title: 'React State Hook',
    code: 'const [items, setItems] = useState<string[]>([]); useEffect(() => { const saved = localStorage.getItem("notes"); if (saved) setItems(JSON.parse(saved)); }, []);',
  },
  {
    title: 'Async Fetch Pattern',
    code: 'async function loadProfile(userId: string) { const res = await fetch(`/api/users/${userId}`); if (!res.ok) throw new Error("Request failed"); return await res.json(); }',
  },
  {
    title: 'SQLite Analytics Query',
    code: 'SELECT mode, ROUND(AVG(wpm), 1) AS avg_wpm, MAX(wpm) AS best_wpm, ROUND(AVG(accuracy), 1) AS avg_acc FROM sessions WHERE duration_sec >= 60 GROUP BY mode ORDER BY avg_wpm DESC;',
  },
  {
    title: 'Python List Transform',
    code: 'def moving_average(values, window=5): return [round(sum(values[max(0, i - window + 1):i + 1]) / min(i + 1, window), 2) for i in range(len(values))]',
  },
  {
    title: 'Array Deduplication',
    code: 'const uniqueSorted = (nums: number[]): number[] => Array.from(new Set(nums)).sort((a, b) => a - b); const result = uniqueSorted([4, 2, 9, 2, 1, 4, 8]);',
  },
];

const PUNCTUATION_MARKS = [',', '.', '.', '.', ';', '!', '?'];

export function generateWordList(
  count: number,
  options: { includePunctuation?: boolean; includeNumbers?: boolean } = {}
): string {
  const words: string[] = [];
  let capitalizeNext = options.includePunctuation ?? false;

  for (let i = 0; i < count; i++) {
    let word = '';
    if (options.includeNumbers && Math.random() < 0.11 && i > 0) {
      const len = Math.floor(Math.random() * 4) + 1;
      const min = len === 1 ? 0 : Math.pow(10, len - 1);
      const max = Math.pow(10, len) - 1;
      word = String(Math.floor(Math.random() * (max - min + 1)) + min);
    } else {
      let candidate = COMMON_WORDS[Math.floor(Math.random() * COMMON_WORDS.length)];
      while (words.length > 0 && candidate === words[words.length - 1].replace(/[^a-zA-Z]/g, '').toLowerCase()) {
        candidate = COMMON_WORDS[Math.floor(Math.random() * COMMON_WORDS.length)];
      }
      word = candidate;
    }

    if (options.includePunctuation) {
      if (capitalizeNext && /^[a-z]/.test(word)) {
        word = word[0].toUpperCase() + word.slice(1);
        capitalizeNext = false;
      }
      if (i > 0 && i < count - 1 && Math.random() < 0.18) {
        const mark = PUNCTUATION_MARKS[Math.floor(Math.random() * PUNCTUATION_MARKS.length)];
        word += mark;
        if (mark === '.' || mark === '!' || mark === '?') {
          capitalizeNext = true;
        }
      } else if (i === count - 1 && /^[a-zA-Z0-9]+$/.test(word)) {
        word += '.';
      }
    }

    words.push(word);
  }

  return words.join(' ');
}

export function generateCodePassage(): { title: string; content: string } {
  const snippet = CODE_SNIPPETS[Math.floor(Math.random() * CODE_SNIPPETS.length)];
  return { title: snippet.title, content: snippet.code };
}

export function generateWeakKeysText(weakKeys: string[], wordCount = 55): string {
  const normalized = weakKeys.map((k) => k.toLowerCase()).filter((k) => /^[a-z]$/.test(k));
  const coveredKeys = normalized.filter((key) => COMMON_WORDS.some((word) => word.includes(key)));
  if (coveredKeys.length === 0) {
    return generateWordList(wordCount, { includePunctuation: false, includeNumbers: false });
  }

  const keyWeights = new Map<string, number>();
  coveredKeys.forEach((key) => keyWeights.set(key, (keyWeights.get(key) ?? 0) + 1));
  const keyBuckets = [...keyWeights.keys()].map((key) => COMMON_WORDS.filter((word) => word.includes(key)));
  const uniqueKeys = [...keyWeights.keys()];
  const shuffledBuckets = keyBuckets.map((bucket) => [...bucket].sort(() => Math.random() - 0.5));
  const bucketPositions = uniqueKeys.map(() => 0);
  const currentWeights = uniqueKeys.map(() => 0);
  const totalWeight = uniqueKeys.reduce((sum, key) => sum + (keyWeights.get(key) ?? 0), 0);
  const words: string[] = [];
  for (let i = 0; i < wordCount; i++) {
    let bucketIndex = 0;
    let highestCurrentWeight = Number.NEGATIVE_INFINITY;
    uniqueKeys.forEach((key, index) => {
      currentWeights[index] += keyWeights.get(key) ?? 0;
      if (currentWeights[index] > highestCurrentWeight) {
        highestCurrentWeight = currentWeights[index];
        bucketIndex = index;
      }
    });
    currentWeights[bucketIndex] -= totalWeight;

    const bucket = shuffledBuckets[bucketIndex];
    if (bucket.length === 0) continue;

    let position = bucketPositions[bucketIndex] % bucket.length;
    if (bucket[position] === words[words.length - 1] && bucket.length > 1) {
      position = (position + 1) % bucket.length;
    }
    words.push(bucket[position]);
    bucketPositions[bucketIndex] += 1;
  }
  return words.join(' ');
}
