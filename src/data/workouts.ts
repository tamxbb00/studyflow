/* Typing passages and small coding exercises. Plain English on purpose: programming words are the same in every language. */

export type TypingSet = { id: string; label: string; texts: string[] }

export const TYPING_SETS: TypingSet[] = [
  {
    id: 'study',
    label: 'Study lines',
    texts: [
      'Revise a little every day and the exam feels easy when it comes.',
      'A good answer has a clear start, a neat middle and a short ending.',
      'Write the formula first, put in the numbers, then check the unit.',
      'Read the question twice before you write a single word of the answer.',
      'Short notes made in your own words are the best notes to revise from.',
    ],
  },
  {
    id: 'words',
    label: 'Common words',
    texts: [
      'the of and to in is that for it as with was on are be this by from or had at not but what all were when we there can an your which their said if do will each about how up out them then she many some so these would other into has more her two like him see time could no make than first been its who now people my made over did down only way find use may water long little very after words called just where most know',
    ],
  },
  {
    id: 'code',
    label: 'Code lines',
    texts: [
      'const total = marks.reduce((sum, m) => sum + m, 0);',
      'for (let i = 0; i < names.length; i++) { console.log(names[i]); }',
      'function isEven(n) { return n % 2 === 0; }',
      'const passed = students.filter((s) => s.score >= 35);',
      'if (attendance >= 75) { status = "eligible"; } else { status = "short"; }',
    ],
  },
]

export type Exercise = {
  id: string
  title: string
  task: string
  fn: string
  starter: string
  tests: { args: unknown[]; expect: unknown }[]
}

export const EXERCISES: Exercise[] = [
  { id: 'add', title: 'Add two numbers', task: 'Return the sum of a and b.', fn: 'add', starter: 'function add(a, b) {\n  // your code here\n}', tests: [{ args: [1, 2], expect: 3 }, { args: [-5, 5], expect: 0 }, { args: [10, 32], expect: 42 }] },
  { id: 'even', title: 'Even or odd', task: 'Return true when n is even, otherwise false.', fn: 'isEven', starter: 'function isEven(n) {\n  // your code here\n}', tests: [{ args: [4], expect: true }, { args: [7], expect: false }, { args: [0], expect: true }] },
  { id: 'max', title: 'Biggest number', task: 'Return the biggest number in the list.', fn: 'biggest', starter: 'function biggest(list) {\n  // your code here\n}', tests: [{ args: [[3, 9, 2]], expect: 9 }, { args: [[-4, -1, -8]], expect: -1 }, { args: [[7]], expect: 7 }] },
  { id: 'rev', title: 'Reverse a word', task: 'Return the text written backwards.', fn: 'reverse', starter: 'function reverse(text) {\n  // your code here\n}', tests: [{ args: ['abc'], expect: 'cba' }, { args: [''], expect: '' }, { args: ['level up'], expect: 'pu level' }] },
  { id: 'vowels', title: 'Count vowels', task: 'Count the vowels (a, e, i, o, u, in any case) in the text.', fn: 'countVowels', starter: 'function countVowels(text) {\n  // your code here\n}', tests: [{ args: ['hello'], expect: 2 }, { args: ['RHYTHM'], expect: 0 }, { args: ['Education'], expect: 5 }] },
  { id: 'fact', title: 'Factorial', task: 'Return n! (5! = 5×4×3×2×1). The factorial of 0 is 1.', fn: 'factorial', starter: 'function factorial(n) {\n  // your code here\n}', tests: [{ args: [0], expect: 1 }, { args: [5], expect: 120 }, { args: [8], expect: 40320 }] },
  { id: 'pal', title: 'Palindrome', task: 'Return true when the text reads the same forwards and backwards (ignore capital letters).', fn: 'isPalindrome', starter: 'function isPalindrome(text) {\n  // your code here\n}', tests: [{ args: ['madam'], expect: true }, { args: ['Level'], expect: true }, { args: ['study'], expect: false }] },
  { id: 'fizz', title: 'FizzBuzz one number', task: 'Return "FizzBuzz" if n divides by 3 and 5, "Fizz" if by 3 only, "Buzz" if by 5 only, otherwise the number as text.', fn: 'fizz', starter: 'function fizz(n) {\n  // your code here\n}', tests: [{ args: [15], expect: 'FizzBuzz' }, { args: [9], expect: 'Fizz' }, { args: [10], expect: 'Buzz' }, { args: [7], expect: '7' }] },
  { id: 'avg', title: 'Average marks', task: 'Return the average of the marks, rounded to 2 decimal places. An empty list gives 0.', fn: 'average', starter: 'function average(marks) {\n  // your code here\n}', tests: [{ args: [[80, 90, 70]], expect: 80 }, { args: [[1, 2]], expect: 1.5 }, { args: [[]], expect: 0 }, { args: [[10, 20, 25]], expect: 18.33 }] },
  { id: 'uniq', title: 'Remove repeats', task: 'Return the list without repeated values, keeping the first of each.', fn: 'unique', starter: 'function unique(list) {\n  // your code here\n}', tests: [{ args: [[1, 2, 2, 3, 1]], expect: [1, 2, 3] }, { args: [[]], expect: [] }, { args: [['a', 'a']], expect: ['a'] }] },
  { id: 'prime', title: 'Prime number', task: 'Return true when n is a prime number (2, 3, 5, 7...). 1 and below are not prime.', fn: 'isPrime', starter: 'function isPrime(n) {\n  // your code here\n}', tests: [{ args: [2], expect: true }, { args: [1], expect: false }, { args: [17], expect: true }, { args: [21], expect: false }] },
  { id: 'fib', title: 'Fibonacci', task: 'Return the n-th Fibonacci number, counting from fib(0) = 0, fib(1) = 1.', fn: 'fib', starter: 'function fib(n) {\n  // your code here\n}', tests: [{ args: [0], expect: 0 }, { args: [1], expect: 1 }, { args: [10], expect: 55 }] },
]

/* Runs the student's code in a worker with a time limit. The worker has no page, no cookies and no account. */
export type RunResult = { ok: boolean; pass: number; total: number; message: string }

const WORKER_SRC = `
self.onmessage = (e) => {
  const { code, fn, tests } = e.data
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  try {
    const f = new Function(code + '\\n;return typeof ' + fn + ' === "function" ? ' + fn + ' : undefined')()
    if (!f) { self.postMessage({ ok: false, pass: 0, total: tests.length, message: 'Function ' + fn + ' was not found. Keep its name.' }); return }
    let pass = 0, first = ''
    for (const t of tests) {
      let got
      try { got = f(...JSON.parse(JSON.stringify(t.args))) } catch (err) { got = 'error: ' + err.message }
      if (same(got, t.expect)) pass++
      else if (!first) first = fn + '(' + t.args.map((a) => JSON.stringify(a)).join(', ') + ') gave ' + (got === undefined ? 'nothing (did you return?)' : JSON.stringify(got)) + ', expected ' + JSON.stringify(t.expect)
    }
    self.postMessage({ ok: pass === tests.length, pass, total: tests.length, message: first })
  } catch (err) {
    self.postMessage({ ok: false, pass: 0, total: tests.length, message: String(err && err.message || err) })
  }
}`

export function runExercise(code: string, ex: Exercise): Promise<RunResult> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }))
    const w = new Worker(url)
    const done = (r: RunResult) => {
      clearTimeout(timer)
      w.terminate()
      URL.revokeObjectURL(url)
      resolve(r)
    }
    const timer = setTimeout(() => done({ ok: false, pass: 0, total: ex.tests.length, message: 'Took too long (maybe a loop that never ends).' }), 2000)
    w.onmessage = (e: MessageEvent<RunResult>) => done(e.data)
    w.onerror = (e) => done({ ok: false, pass: 0, total: ex.tests.length, message: e.message || 'Error in the code' })
    w.postMessage({ code, fn: ex.fn, tests: ex.tests })
  })
}