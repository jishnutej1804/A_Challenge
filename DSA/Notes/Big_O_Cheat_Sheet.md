\# Big-O Complexity Cheat Sheet



\## 1. Time Complexity



| Complexity | Name | Example |

|---|---|---|

| O(1) | Constant | Array index access |

| O(log n) | Logarithmic | Binary Search |

| O(n) | Linear | Array traversal |

| O(n log n) | Linearithmic | Merge Sort |

| O(n²) | Quadratic | Nested loops |

| O(n³) | Cubic | Three nested loops |

| O(2ⁿ) | Exponential | Recursive subsets |

| O(n!) | Factorial | Permutations |



\## 2. Common Data Structures



| Data Structure | Access | Search | Insertion | Deletion |

|---|---:|---:|---:|---:|

| Array | O(1) | O(n) | O(n) | O(n) |

| HashMap | — | O(1)\* | O(1)\* | O(1)\* |

| HashSet | — | O(1)\* | O(1)\* | O(1)\* |

| Linked List | O(n) | O(n) | O(1)\*\* | O(1)\*\* |

| Stack | O(n)\*\*\* | O(n) | O(1) | O(1) |

| Queue | O(n)\*\*\* | O(n) | O(1) | O(1) |

| Heap | O(1)\*\*\*\* | O(n) | O(log n) | O(log n) |



\\\* Average-case complexity.



\\\*\* When the required node or position is already known.



\\\*\*\* Accessing/searching arbitrary elements.



\\\*\*\*\* Accessing the min/max element at the root.



\## 3. Sorting Algorithms



| Algorithm | Best | Average | Worst |

|---|---:|---:|---:|

| Bubble Sort | O(n) | O(n²) | O(n²) |

| Selection Sort | O(n²) | O(n²) | O(n²) |

| Insertion Sort | O(n) | O(n²) | O(n²) |

| Merge Sort | O(n log n) | O(n log n) | O(n log n) |

| Quick Sort | O(n log n) | O(n log n) | O(n²) |

| Heap Sort | O(n log n) | O(n log n) | O(n log n) |



\## 4. Common Algorithm Patterns



| Pattern | Typical Complexity |

|---|---|

| Single loop | O(n) |

| Nested loops | O(n²) |

| Two pointers | O(n) |

| Sliding window | O(n) |

| Binary search | O(log n) |

| DFS / BFS | O(V + E) |

| Matrix traversal | O(rows × columns) |

| Heap operations | O(log n) |

| Prefix sum construction | O(n) |

| Dynamic Programming | Depends on states and transitions |



\## 5. Space Complexity



| Complexity | Example |

|---|---|

| O(1) | Fixed number of variables |

| O(n) | HashMap storing n elements |

| O(n) | Recursion depth of n |

| O(n²) | 2D DP table |



\## 6. Quick Rules



\- Ignore constants: O(2n) → O(n)

\- Keep the dominant term: O(n² + n) → O(n²)

\- Sequential operations add complexities.

\- Nested operations multiply complexities.

\- Recursive algorithms require analyzing the recurrence.

\- Always consider auxiliary space separately from input space.



\## Revision Checklist



\- \[ ] Identify loops and nested loops.

\- \[ ] Analyze recursive calls.

\- \[ ] Check data structures used.

\- \[ ] Calculate auxiliary space.

\- \[ ] Identify best, average, and worst cases when relevant.

