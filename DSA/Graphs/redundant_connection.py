def find_redundant_connection(edges):
    n = len(edges)
    parent = list(range(n + 1))
    rank = [1] * (n + 1)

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
            return [u, v]

    return []


# Example 1: Triangle cycle formed by [2, 3] -> [2, 3]
print(find_redundant_connection([[1, 2], [1, 3], [2, 3]]))

# Example 2: 4-cycle closed by [1, 4] -> [1, 4]
print(find_redundant_connection([[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]]))

# Example 3: Larger tree with extra chord [2, 4] -> [2, 4]
print(find_redundant_connection([[1, 2], [2, 3], [3, 4], [2, 4], [1, 5]]))