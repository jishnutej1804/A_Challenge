from collections import defaultdict
import heapq


def network_delay_time(times, n, k):
    graph = defaultdict(list)
    for u, v, w in times:
        graph[u].append((v, w))

    min_heap = [(0, k)]  # (elapsed_time, node)
    visited = set()
    max_time = 0

    while min_heap:
        time, u = heapq.heappop(min_heap)
        if u in visited:
            continue

        visited.add(u)
        max_time = time

        for v, w in graph[u]:
            if v not in visited:
                heapq.heappush(min_heap, (time + w, v))

    return max_time if len(visited) == n else -1


# Example 1: Standard 4-node network starting at 2 -> 2
print(network_delay_time([[2, 1, 1], [2, 3, 1], [3, 4, 1]], 4, 2))

# Example 2: Single edge 1 -> 2 starting at 1 -> 1
print(network_delay_time([[1, 2, 1]], 2, 1))

# Example 3: Node 1 unreachable from node 2 -> -1
print(network_delay_time([[1, 2, 1]], 2, 2))

# Example 4: Multiple paths to node 3 (direct weight 4 vs 1->2->3 weight 3) -> 3
print(network_delay_time([[1, 2, 1], [2, 3, 2], [1, 3, 4]], 3, 1))