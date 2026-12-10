from collections import deque


def oranges_rotting(grid):
    if not grid or not grid[0]:
        return 0

    rows, cols = len(grid), len(grid[0])
    q = deque()
    fresh = 0

    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 2:
                q.append((r, c))
            elif grid[r][c] == 1:
                fresh += 1

    if fresh == 0:
        return 0

    minutes = 0
    directions = ((1, 0), (-1, 0), (0, 1), (0, -1))

    while q and fresh > 0:
        minutes += 1
        for _ in range(len(q)):
            r, c = q.popleft()
            for dr, dc in directions:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1:
                    grid[nr][nc] = 2
                    fresh -= 1
                    q.append((nr, nc))

    return minutes if fresh == 0 else -1


# Example 1 -> 4 minutes
grid1 = [
    [2, 1, 1],
    [1, 1, 0],
    [0, 1, 1],
]

# Example 2: Unreachable fresh orange at bottom-left -> -1
grid2 = [
    [2, 1, 1],
    [0, 1, 1],
    [1, 0, 1],
]

# Example 3: No fresh oranges initially -> 0
grid3 = [[0, 2]]

print(oranges_rotting(grid1))
print(oranges_rotting(grid2))
print(oranges_rotting(grid3))