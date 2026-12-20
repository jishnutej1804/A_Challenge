import heapq


def min_cost_connect_points(points):
    n = len(points)
    if n <= 1:
        return 0

    visited = set()
    min_heap = [(0, 0)]  # (cost, point_index)
    total_cost = 0

    while len(visited) < n:
        cost, u = heapq.heappop(min_heap)
        if u in visited:
            continue

        visited.add(u)
        total_cost += cost

        x1, y1 = points[u]
        for v in range(n):
            if v not in visited:
                x2, y2 = points[v]
                dist = abs(x1 - x2) + abs(y1 - y2)
                heapq.heappush(min_heap, (dist, v))

    return total_cost


# Example 1: Standard 5-point plane -> 20
print(min_cost_connect_points([[0, 0], [2, 2], [3, 10], [5, 2], [7, 0]]))

# Example 2: 3 collinear/triangle points -> 18
print(min_cost_connect_points([[3, 12], [-2, 5], [-4, 1]]))

# Example 3: Single point -> 0
print(min_cost_connect_points([[0, 0]]))

# Example 4: Two points -> 4
print(min_cost_connect_points([[1, 1], [3, 3]]))