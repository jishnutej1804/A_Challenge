# Graph & Grid Traversal Patterns

## 1. 4-Directional Grid Flood-Fill (Connected Components)
- **Trigger:** Counting clusters, islands, or connected regions in a 2D matrix where adjacent cells share an edge (`up`, `down`, `left`, `right`).
- **Core Loop:**
  - Iterate through every cell `(r, c)`.
  - On hitting an unvisited target cell (e.g., `"1"`), increment the component counter and trigger DFS/BFS to mark the entire connected component as visited.
- **Visited Tracking:**
  - **In-Place Mutation:** Overwrite `"1"` with `"0"` (or `"#"`) when mutating the input grid is permitted ($O(1)$ auxiliary visited memory).
  - **Visited Set / Matrix:** Use `visited = set()` when the input grid must stay read-only.
- **Complexity:** $O(m \times n)$ time (every cell is processed at most once) and $O(m \times n)$ worst-case stack/queue space.