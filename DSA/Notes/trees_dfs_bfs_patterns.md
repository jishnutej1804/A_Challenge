# Binary Tree & BST Recursion Patterns

## 1. Core Tree DFS Patterns
- **Top-Down (Preorder):** Pass state from parent to children (`root -> left -> right`). Ideal for path sums, depth tracking, and range bounds (`Validate BST`).
- **Bottom-Up (Postorder):** Compute left and right subtree results first, then combine (`left -> right -> root`). Used in **Invert Binary Tree** and **Maximum Depth**.

## 2. BST Split-Point Pruning (LCA Pattern)
- Leverage the ordering invariant (`left < root < right`) to discard half the tree at every step:
  - Both targets `< root.val` → recurse **left** only.
  - Both targets `> root.val` → recurse **right** only.
  - Targets diverge (or one equals `root`) → `root` is the **Lowest Common Ancestor**.
- Runs in $O(h)$ time instead of scanning all $O(n)$ nodes.

## 3. Complexity Quick Reference
| Approach | Time | Auxiliary Space |
|:---|:---:|:---:|
| Recursive DFS (Full Tree) | $O(n)$ | $O(h)$ call stack |
| BST Guided Search (LCA) | $O(h)$ | $O(h)$ recursive / $O(1)$ iterative |
| Level-Order BFS (`deque`) | $O(n)$ | $O(w)$ max level width |

## 4. BST Inorder Sorted-Sequence & Early-Exit Stack
- **Invariant:** Inorder traversal (Left -> Root -> Right) of a valid BST yields node values in strictly ascending sorted order.
- **Iterative Early-Exit (Kth Smallest):**
  - Push left spine onto an explicit stack (while curr: stack.append(curr); curr = curr.left).
  - Pop nodes one by one, decrement k, and return immediately once k == 0.
  - Runs in (H + k)$ time and (H)$ auxiliary stack space without touching the rest of the tree.

## 5. Level-Order BFS Boundary Capture
- **Invariant:** Snapshotting level_size = len(queue) isolates every horizontal depth layer inside a single or i in range(level_size) loop.
- **Boundary Views:**
  - i == 0 captures the **Left Side View** (first visible node at each depth).
  - i == level_size - 1 captures the **Right Side View** (last visible node at each depth).
- Runs in (n)$ time and (w)$ queue space (where $ is the maximum tree width).

## 6. Top-Down Range-Bound Validation (BST Invariant)
- **Trap:** Checking only local neighbors (
ode.left.val < node.val < node.right.val) fails when a deep right-descendant of a left child exceeds an ancestor's value.
- **Interval Narrowing:**
  - Start with (-inf, +inf) at oot.
  - Branching **left** tightens the upper bound: (low, node.val).
  - Branching **right** tightens the lower bound: (node.val, high).
- Runs in (n)$ time and (h)$ recursion stack space.

## 7. Preorder + Inorder Tree Reconstruction
- **Roles:** preorder supplies root nodes sequentially (Root -> Left -> Right), while inorder partitions remaining nodes into left (in_left .. mid - 1) and right (mid + 1 .. in_right) subtrees.
- **Optimization:** Precompute {val: idx} for inorder in a hash map for (1)$ splits and pass (in_left, in_right) integer bounds instead of slicing subarrays (reducing (n^2)$ slice copies to (n)$).
- **Order:** Always recurse on the **left** subtree before the **right** subtree because pre_idx advances in preorder sequence.

## 8. Post-Order Single-Branch Gain & Global Split Path
- **Two Values Per Node:**
  - **Local Split Candidate:** 
ode.val + left_gain + right_gain represents a path peaking at 
ode (updates global est).
  - **Returned Branch Gain:** 
ode.val + max(left_gain, right_gain) is passed upward to 
ode's parent, since a path cannot fork into both subtrees when continuing upward.
- **Negative Pruning:** Clamp negative child gains with max(dfs(child), 0) so negative subtrees are dropped rather than dragged into the sum.
- Runs in (n)$ time and (h)$ recursion stack space.