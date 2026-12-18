def valid_tree(n, edges):
    if len(edges) != n - 1:
        return False

    parent = list(range(n))
    rank = [1] * n

    def find(x):
        if parent[x] != x:
            parent[x] = find(parent[x])
        return parent[x]

    def union(u, v):
        root_u = find(u)
        root_v = find(v)
        if root_u == root_v:
            return False

        if rank[root_u] < rank[root_v]:
            parent[root_u] = root_v
        elif rank[root_u] > rank[root_v]:
            parent[root_v] = root_u
        else:
            parent[root_v] = root_u
            rank[root_u] += 1
        return True

    for u, v in edges:
        if not union(u, v):
            return False

    return True


# Example 1: Valid tree with 5 nodes and 4 edges -> True
print(valid_tree(5, [[0, 1], [0, 2], [0, 3], [1, 4]]))

# Example 2: 5 nodes, 5 edges (contains cycle) -> False
print(valid_tree(5, [[0, 1], [1, 2], [2, 3], [1, 3], [1, 4]]))

# Example 3: 4 nodes, 3 edges, disconnected cycle {0,1,2} + isolated node 3 -> False
print(valid_tree(4, [[0, 1], [1, 2], [2, 0]]))

# Example 4: Single isolated node with 0 edges -> True
print(valid_tree(1, []))