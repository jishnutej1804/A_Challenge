import heapq


def swim_in_water(grid):
    n = len(grid)
    min_heap = [(grid[0][0], 0, 0)]  # (max_elevation, r, c)
    visited = {(0, 0)}
    directions = [(1, 0), (-1, 0), (0, 1), (0, -1)]

    while min_heap:
        t, r, c = heapq.heappop(min_heap)
        if r == n - 1 and c == n - 1:
            return t

        for dr, dc in directions:
            nr, nc = r + dr, c + dc
            if 0 <= nr < n and 0 <= nc < n and (nr, nc) not in visited:
                visited.add((nr, nc))
                heapq.heappush(min_heap, (max(t, grid[nr][nc]), nr, nc))

    return -1


# Example 1: 2x2 grid -> 3
print(swim_in_water([[0, 2], [1, 3]]))

# Example 2: 5x5 grid with winding optimal path -> 16
print(
    swim_in_water(
        [
            [0, 1, 2, 3, 4],
            [24, 23, 22, 21, 5],
            [12, 13, 14, 15, 16],
            [11, 17, 18, 19, 20],
            [10, 9, 8, 7, 6],
        ]
    )
)

# Example 3: 1x1 grid -> 0
print(swim_in_water([[0]]))