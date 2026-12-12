def solve(board):
    if not board or not board[0]:
        return

    rows, cols = len(board), len(board[0])

    def mark_safe(r, c):
        if r < 0 or r >= rows or c < 0 or c >= cols or board[r][c] != "O":
            return
        board[r][c] = "S"  # Sentinel for border-connected safe cell
        mark_safe(r + 1, c)
        mark_safe(r - 1, c)
        mark_safe(r, c + 1)
        mark_safe(r, c - 1)

    # 1. Mark all border-connected 'O' cells as 'S'
    for c in range(cols):
        if board[0][c] == "O":
            mark_safe(0, c)
        if board[rows - 1][c] == "O":
            mark_safe(rows - 1, c)

    for r in range(rows):
        if board[r][0] == "O":
            mark_safe(r, 0)
        if board[r][cols - 1] == "O":
            mark_safe(r, cols - 1)

    # 2. Capture remaining 'O' -> 'X' and restore 'S' -> 'O'
    for r in range(rows):
        for c in range(cols):
            if board[r][c] == "O":
                board[r][c] = "X"
            elif board[r][c] == "S":
                board[r][c] = "O"


# Example 1: Interior 'O's captured; bottom-border 'O' preserved
board1 = [
    ["X", "X", "X", "X"],
    ["X", "O", "O", "X"],
    ["X", "X", "O", "X"],
    ["X", "O", "X", "X"],
]
solve(board1)
for row in board1:
    print(row)

print("---")

# Example 2: Single cell -> unchanged
board2 = [["X"]]
solve(board2)
print(board2)