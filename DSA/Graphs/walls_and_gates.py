from collections import deque

INF = 2**31 - 1


def walls_and_gates(rooms):
    if not rooms or not rooms[0]:
        return rooms

    rows, cols = len(rooms), len(rooms[0])
    queue = deque()

    for r in range(rows):
        for c in range(cols):
            if rooms[r][c] == 0:
                queue.append((r, c))

    directions = [(1, 0), (-1, 0), (0, 1), (0, -1)]

    while queue:
        r, c = queue.popleft()
        for dr, dc in directions:
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and rooms[nr][nc] == INF:
                rooms[nr][nc] = rooms[r][c] + 1
                queue.append((nr, nc))

    return rooms


# Example 1: Standard 4x4 grid with two gates and walls
grid1 = [
    [INF, -1, 0, INF],
    [INF, INF, INF, -1],
    [INF, -1, INF, -1],
    [0, -1, INF, INF],
]
print(walls_and_gates(grid1))

# Example 2: Single wall cell
print(walls_and_gates([[-1]]))

# Example 3: Unreachable room surrounded by walls stays INF
print(walls_and_gates([[0, -1, INF]]))