# Adjacency-List & Topological Graph Patterns

## 1. Graph Deep-Copy & Hash-Map Visited Tracking
- **Trigger:** Cloning an undirected or cyclic graph structure (e.g., Clone Graph, Copy List with Random Pointer) where nodes reference each other directly.
- **Pre-Recursion Registration:** Create `copy = Node(curr.val)` and insert `old_to_new[curr] = copy` **before** recursing on `curr.neighbors`.
  - If a back-edge or cycle revisits `curr` mid-traversal, `curr in old_to_new` immediately returns the already-allocated `copy` reference and prevents infinite recursion.
- **Complexity:** $O(V + E)$ time to process every vertex and edge once; $O(V)$ space for the `old_to_new` dictionary and call stack.