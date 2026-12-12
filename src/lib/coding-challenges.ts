import type { CodingChallenge } from "@/types/interview";

export const CODING_CHALLENGES: CodingChallenge[] = [
  {
    id: "ch-1",
    slug: "two-sum-indexed",
    title: "Two Sum",
    difficulty: "Easy",
    category: "Arrays & Hashing",
    description:
      "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target. You may assume that each input would have exactly one solution, and you may not use the same element twice.",
    examples: [
      {
        input: "nums = [2, 7, 11, 15], target = 9",
        output: "[0, 1]",
        explanation: "Because nums[0] + nums[1] == 9, we return [0, 1].",
      },
      {
        input: "nums = [3, 2, 4], target = 6",
        output: "[1, 2]",
      },
    ],
    constraints: [
      "2 <= nums.length <= 10^4",
      "-10^9 <= nums[i] <= 10^9",
      "Only one valid answer exists.",
    ],
    starterCode: {
      javascript: `function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const complement = target - nums[i];\n    if (seen.has(complement)) {\n      return [seen.get(complement), i];\n    }\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
      typescript: `function twoSum(nums: number[], target: number): number[] {\n  const seen = new Map<number, number>();\n  for (let i = 0; i < nums.length; i++) {\n    const complement = target - nums[i];\n    if (seen.has(complement)) {\n      return [seen.get(complement)!, i];\n    }\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
      python: `def two_sum(nums: list[int], target: int) -> list[int]:\n    seen = {}\n    for i, num in enumerate(nums):\n        complement = target - num\n        if complement in seen:\n            return [seen[complement], i]\n        seen[num] = i\n    return []`,
      java: `class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        java.util.Map<Integer, Integer> seen = new java.util.HashMap<>();\n        for (int i = 0; i < nums.length; i++) {\n            int comp = target - nums[i];\n            if (seen.containsKey(comp)) return new int[]{seen.get(comp), i};\n            seen.put(nums[i], i);\n        }\n        return new int[]{};\n    }\n}`,
    },
    testCases: [
      { id: "tc-1", input: "[2,7,11,15], 9", expectedOutput: "[0,1]" },
      { id: "tc-2", input: "[3,2,4], 6", expectedOutput: "[1,2]" },
      { id: "tc-3", input: "[3,3], 6", expectedOutput: "[0,1]", isHidden: true },
    ],
  },
  {
    id: "ch-2",
    slug: "valid-parentheses",
    title: "Valid Parentheses",
    difficulty: "Easy",
    category: "Stacks",
    description:
      "Given a string s containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid. Open brackets must be closed by the same type of brackets and in the correct order.",
    examples: [
      { input: 's = "()[]{}"', output: "true" },
      { input: 's = "(]"', output: "false" },
    ],
    constraints: ["1 <= s.length <= 10^4", "s consists of parentheses only."],
    starterCode: {
      javascript: `function isValid(s) {\n  const stack = [];\n  const pairs = { ')': '(', '}': '{', ']': '[' };\n  for (const ch of s) {\n    if (ch in pairs) {\n      if (stack.pop() !== pairs[ch]) return false;\n    } else {\n      stack.push(ch);\n    }\n  }\n  return stack.length === 0;\n}`,
      typescript: `function isValid(s: string): boolean {\n  const stack: string[] = [];\n  const pairs: Record<string, string> = { ')': '(', '}': '{', ']': '[' };\n  for (const ch of s) {\n    if (pairs[ch]) {\n      if (stack.pop() !== pairs[ch]) return false;\n    } else {\n      stack.push(ch);\n    }\n  }\n  return stack.length === 0;\n}`,
      python: `def is_valid(s: str) -> bool:\n    stack = []\n    pairs = {')': '(', '}': '{', ']': '['}\n    for ch in s:\n        if ch in pairs:\n            if not stack or stack.pop() != pairs[ch]:\n                return False\n        else:\n            stack.append(ch)\n    return len(stack) == 0`,
      java: `class Solution {\n    public boolean isValid(String s) {\n        java.util.Deque<Character> st = new java.util.ArrayDeque<>();\n        for (char c : s.toCharArray()) {\n            if (c == '(') st.push(')');\n            else if (c == '{') st.push('}');\n            else if (c == '[') st.push(']');\n            else if (st.isEmpty() || st.pop() != c) return false;\n        }\n        return st.isEmpty();\n    }\n}`,
    },
    testCases: [
      { id: "tc-1", input: '"()[]{}"', expectedOutput: "true" },
      { id: "tc-2", input: '"(]"', expectedOutput: "false" },
      { id: "tc-3", input: '"([{}])"', expectedOutput: "true", isHidden: true },
    ],
  },
  {
    id: "ch-3",
    slug: "longest-substring-no-repeat",
    title: "Longest Substring Without Repeating Characters",
    difficulty: "Medium",
    category: "Sliding Window",
    description:
      "Given a string s, find the length of the longest substring without repeating characters.",
    examples: [
      { input: 's = "abcabcbb"', output: "3", explanation: 'The answer is "abc", with length 3.' },
      { input: 's = "bbbbb"', output: "1" },
    ],
    constraints: ["0 <= s.length <= 5 * 10^4", "s consists of English letters, digits, symbols and spaces."],
    starterCode: {
      javascript: `function lengthOfLongestSubstring(s) {\n  const lastSeen = new Map();\n  let left = 0;\n  let best = 0;\n  for (let right = 0; right < s.length; right++) {\n    const ch = s[right];\n    if (lastSeen.has(ch) && lastSeen.get(ch) >= left) {\n      left = lastSeen.get(ch) + 1;\n    }\n    lastSeen.set(ch, right);\n    best = Math.max(best, right - left + 1);\n  }\n  return best;\n}`,
      typescript: `function lengthOfLongestSubstring(s: string): number {\n  const lastSeen = new Map<string, number>();\n  let left = 0;\n  let best = 0;\n  for (let right = 0; right < s.length; right++) {\n    const ch = s[right];\n    if (lastSeen.has(ch) && lastSeen.get(ch)! >= left) {\n      left = lastSeen.get(ch)! + 1;\n    }\n    lastSeen.set(ch, right);\n    best = Math.max(best, right - left + 1);\n  }\n  return best;\n}`,
      python: `def length_of_longest_substring(s: str) -> int:\n    last_seen = {}\n    left = 0\n    best = 0\n    for right, ch in enumerate(s):\n        if ch in last_seen and last_seen[ch] >= left:\n            left = last_seen[ch] + 1\n        last_seen[ch] = right\n        best = max(best, right - left + 1)\n    return best`,
      java: `class Solution {\n    public int lengthOfLongestSubstring(String s) {\n        int[] idx = new int[128];\n        java.util.Arrays.fill(idx, -1);\n        int left = 0, best = 0;\n        for (int r = 0; r < s.length(); r++) {\n            char c = s.charAt(r);\n            if (idx[c] >= left) left = idx[c] + 1;\n            idx[c] = r;\n            best = Math.max(best, r - left + 1);\n        }\n        return best;\n    }\n}`,
    },
    testCases: [
      { id: "tc-1", input: '"abcabcbb"', expectedOutput: "3" },
      { id: "tc-2", input: '"bbbbb"', expectedOutput: "1" },
      { id: "tc-3", input: '"pwwkew"', expectedOutput: "3", isHidden: true },
    ],
  },
  {
    id: "ch-4",
    slug: "merge-intervals",
    title: "Merge Intervals",
    difficulty: "Medium",
    category: "Intervals & Sorting",
    description:
      "Given an array of intervals where intervals[i] = [start_i, end_i], merge all overlapping intervals and return an array of the non-overlapping intervals that cover all the intervals in the input.",
    examples: [
      {
        input: "intervals = [[1,3],[2,6],[8,10],[15,18]]",
        output: "[[1,6],[8,10],[15,18]]",
      },
    ],
    constraints: ["1 <= intervals.length <= 10^4", "intervals[i].length == 2"],
    starterCode: {
      javascript: `function merge(intervals) {\n  if (!intervals.length) return [];\n  intervals.sort((a, b) => a[0] - b[0]);\n  const res = [intervals[0].slice()];\n  for (let i = 1; i < intervals.length; i++) {\n    const last = res[res.length - 1];\n    if (intervals[i][0] <= last[1]) {\n      last[1] = Math.max(last[1], intervals[i][1]);\n    } else {\n      res.push(intervals[i].slice());\n    }\n  }\n  return res;\n}`,
      typescript: `function merge(intervals: number[][]): number[][] {\n  if (!intervals.length) return [];\n  intervals.sort((a, b) => a[0] - b[0]);\n  const res: number[][] = [[...intervals[0]]];\n  for (let i = 1; i < intervals.length; i++) {\n    const last = res[res.length - 1];\n    if (intervals[i][0] <= last[1]) {\n      last[1] = Math.max(last[1], intervals[i][1]);\n    } else {\n      res.push([...intervals[i]]);\n    }\n  }\n  return res;\n}`,
      python: `def merge(intervals: list[list[int]]) -> list[list[int]]:\n    intervals.sort(key=lambda x: x[0])\n    res = [intervals[0]]\n    for start, end in intervals[1:]:\n        if start <= res[-1][1]:\n            res[-1][1] = max(res[-1][1], end)\n        else:\n            res.append([start, end])\n    return res`,
      java: `class Solution {\n    public int[][] merge(int[][] intervals) {\n        java.util.Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]));\n        java.util.List<int[]> res = new java.util.ArrayList<>();\n        for (int[] cur : intervals) {\n            if (res.isEmpty() || res.get(res.size() - 1)[1] < cur[0]) res.add(cur);\n            else res.get(res.size() - 1)[1] = Math.max(res.get(res.size() - 1)[1], cur[1]);\n        }\n        return res.toArray(new int[res.size()][]);\n    }\n}`,
    },
    testCases: [
      { id: "tc-1", input: "[[1,3],[2,6],[8,10],[15,18]]", expectedOutput: "[[1,6],[8,10],[15,18]]" },
      { id: "tc-2", input: "[[1,4],[4,5]]", expectedOutput: "[[1,5]]" },
    ],
  },
  {
    id: "ch-5",
    slug: "lru-cache",
    title: "LRU Cache",
    difficulty: "Medium",
    category: "Design & Hash Map",
    description:
      "Design a data structure that follows the constraints of a Least Recently Used (LRU) cache with O(1) average time complexity for get(key) and put(key, value).",
    examples: [
      {
        input: 'LRUCache(2), put(1,1), put(2,2), get(1), put(3,3), get(2)',
        output: "[null, null, null, 1, null, -1]",
      },
    ],
    constraints: ["1 <= capacity <= 3000", "O(1) time complexity for get and put"],
    starterCode: {
      javascript: `class LRUCache {\n  constructor(capacity) {\n    this.capacity = capacity;\n    this.cache = new Map();\n  }\n  get(key) {\n    if (!this.cache.has(key)) return -1;\n    const val = this.cache.get(key);\n    this.cache.delete(key);\n    this.cache.set(key, val);\n    return val;\n  }\n  put(key, value) {\n    if (this.cache.has(key)) this.cache.delete(key);\n    this.cache.set(key, value);\n    if (this.cache.size > this.capacity) {\n      const oldest = this.cache.keys().next().value;\n      this.cache.delete(oldest);\n    }\n  }\n}`,
      typescript: `class LRUCache {\n  private capacity: number;\n  private cache = new Map<number, number>();\n  constructor(capacity: number) { this.capacity = capacity; }\n  get(key: number): number {\n    if (!this.cache.has(key)) return -1;\n    const val = this.cache.get(key)!;\n    this.cache.delete(key);\n    this.cache.set(key, val);\n    return val;\n  }\n  put(key: number, value: number): void {\n    if (this.cache.has(key)) this.cache.delete(key);\n    this.cache.set(key, value);\n    if (this.cache.size > this.capacity) {\n      const oldest = this.cache.keys().next().value!;\n      this.cache.delete(oldest);\n    }\n  }\n}`,
      python: `from collections import OrderedDict\n\nclass LRUCache:\n    def __init__(self, capacity: int):\n        self.capacity = capacity\n        self.cache = OrderedDict()\n    def get(self, key: int) -> int:\n        if key not in self.cache:\n            return -1\n        self.cache.move_to_end(key)\n        return self.cache[key]\n    def put(self, key: int, value: int) -> None:\n        if key in self.cache:\n            self.cache.move_to_end(key)\n        self.cache[key] = value\n        if len(self.cache) > self.capacity:\n            self.cache.popitem(last=False)`,
      java: `class LRUCache extends java.util.LinkedHashMap<Integer, Integer> {\n    private int cap;\n    public LRUCache(int capacity) {\n        super(capacity, 0.75f, true);\n        this.cap = capacity;\n    }\n    public int get(int key) { return super.getOrDefault(key, -1); }\n    public void put(int key, int value) { super.put(key, value); }\n    protected boolean removeEldestEntry(java.util.Map.Entry<Integer, Integer> eldest) { return size() > cap; }\n}`,
    },
    testCases: [
      { id: "tc-1", input: "capacity=2: put(1,1), put(2,2), get(1), put(3,3), get(2)", expectedOutput: "1, -1" },
    ],
  },
  {
    id: "ch-6",
    slug: "median-two-sorted-arrays",
    title: "Top K Frequent Elements",
    difficulty: "Medium",
    category: "Heaps & Bucket Sort",
    description:
      "Given an integer array nums and an integer k, return the k most frequent elements. You may return the answer in any order in better than O(n log n) time complexity.",
    examples: [
      { input: "nums = [1,1,1,2,2,3], k = 2", output: "[1,2]" },
      { input: "nums = [1], k = 1", output: "[1]" },
    ],
    constraints: ["1 <= nums.length <= 10^5", "k is in the range [1, unique elements]"],
    starterCode: {
      javascript: `function topKFrequent(nums, k) {\n  const counts = new Map();\n  for (const n of nums) counts.set(n, (counts.get(n) || 0) + 1);\n  const buckets = Array.from({ length: nums.length + 1 }, () => []);\n  for (const [num, freq] of counts.entries()) buckets[freq].push(num);\n  const res = [];\n  for (let f = buckets.length - 1; f >= 0 && res.length < k; f--) {\n    for (const num of buckets[f]) {\n      res.push(num);\n      if (res.length === k) break;\n    }\n  }\n  return res;\n}`,
      typescript: `function topKFrequent(nums: number[], k: number): number[] {\n  const counts = new Map<number, number>();\n  for (const n of nums) counts.set(n, (counts.get(n) || 0) + 1);\n  const buckets: number[][] = Array.from({ length: nums.length + 1 }, () => []);\n  for (const [num, freq] of counts.entries()) buckets[freq].push(num);\n  const res: number[] = [];\n  for (let f = buckets.length - 1; f >= 0 && res.length < k; f--) {\n    for (const num of buckets[f]) {\n      res.push(num);\n      if (res.length === k) break;\n    }\n  }\n  return res;\n}`,
      python: `from collections import Counter\n\ndef top_k_frequent(nums: list[int], k: int) -> list[int]:\n    counts = Counter(nums)\n    buckets = [[] for _ in range(len(nums) + 1)]\n    for num, freq in counts.items():\n        buckets[freq].append(num)\n    res = []\n    for f in range(len(buckets) - 1, -1, -1):\n        for num in buckets[f]:\n            res.append(num)\n            if len(res) == k:\n                return res\n    return res`,
      java: `class Solution {\n    public int[] topKFrequent(int[] nums, int k) {\n        java.util.Map<Integer, Integer> map = new java.util.HashMap<>();\n        for (int n : nums) map.put(n, map.getOrDefault(n, 0) + 1);\n        java.util.PriorityQueue<Integer> pq = new java.util.PriorityQueue<>((a, b) -> map.get(a) - map.get(b));\n        for (int key : map.keySet()) {\n            pq.add(key);\n            if (pq.size() > k) pq.poll();\n        }\n        int[] res = new int[k];\n        for (int i = k - 1; i >= 0; i--) res[i] = pq.poll();\n        return res;\n    }\n}`,
    },
    testCases: [
      { id: "tc-1", input: "[1,1,1,2,2,3], 2", expectedOutput: "[1,2]" },
      { id: "tc-2", input: "[1], 1", expectedOutput: "[1]" },
    ],
  },
];
