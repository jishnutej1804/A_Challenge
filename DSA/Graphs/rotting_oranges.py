from collections import deque


def oranges_rotting(grid):
    rows, cols = len(grid), len(grid[0])
    queue = deque()
    fresh = 0

    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 2:
                queue.append((r, c))
            elif grid[r][c] == 1:
                fresh += 1

    minutes = 0
    directions = [(1, 0), (-1, 0), (0, 1), (0, -1)]

    while queue and fresh > 0:
        for _ in range(len(queue)):
            r, c = queue.popleft()
            for dr, dc in directions:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1:
                    grid[nr][nc] = 2
                    fresh -= 1
                    queue.append((nr, nc))
        minutes += 1

    return minutes if fresh == 0 else -1


# Example 1: All rot in 4 minutes -> 4
print(oranges_rotting([[2, 1, 1], [1, 1, 0], [0, 1, 1]]))

# Example 2: Isolated fresh orange at bottom-left -> -1
print(oranges_rotting([[2, 1, 1], [0, 1, 1], [1, 0, 1]]))

# Example 3: No fresh oranges initially -> 0
print(oranges_rotting([[0, 2]]))