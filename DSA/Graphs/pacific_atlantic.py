def pacific_atlantic(heights):
    if not heights or not heights[0]:
        return []

    rows, cols = len(heights), len(heights[0])
    pacific = set()
    atlantic = set()
    directions = ((1, 0), (-1, 0), (0, 1), (0, -1))

    def dfs(r, c, visited):
        visited.add((r, c))
        for dr, dc in directions:
            nr, nc = r + dr, c + dc
            if (
                0 <= nr < rows
                and 0 <= nc < cols
                and (nr, nc) not in visited
                and heights[nr][nc] >= heights[r][c]
            ):
                dfs(nr, nc, visited)

    for c in range(cols):
        dfs(0, c, pacific)
        dfs(rows - 1, c, atlantic)

    for r in range(rows):
        dfs(r, 0, pacific)
        dfs(r, cols - 1, atlantic)

    return [
        [r, c]
        for r in range(rows)
        for c in range(cols)
        if (r, c) in pacific and (r, c) in atlantic
    ]


# Example 1 -> [[0, 4], [1, 3], [1, 4], [2, 2], [3, 0], [3, 1], [4, 0]]
heights1 = [
    [1, 2, 2, 3, 5],
    [3, 2, 3, 4, 4],
    [2, 4, 5, 3, 1],
    [6, 7, 1, 4, 5],
    [5, 1, 1, 2, 4],
]

# Example 2: Single cell -> [[0, 0]]
heights2 = [[1]]

print(pacific_atlantic(heights1))
print(pacific_atlantic(heights2))