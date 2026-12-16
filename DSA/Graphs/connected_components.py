def count_components(n, edges):
    parent = list(range(n))
    rank = [1] * n
    components = n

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
        if union(u, v):
            components -= 1

    return components


# Example 1: Two separate components {0,1,2} and {3,4} -> 2
print(count_components(5, [[0, 1], [1, 2], [3, 4]]))

# Example 2: Single connected chain {0,1,2,3,4} -> 1
print(count_components(5, [[0, 1], [1, 2], [2, 3], [3, 4]]))

# Example 3: Cyclic component + isolated vertex -> 2
print(count_components(4, [[0, 1], [1, 2], [2, 0]]))

# Example 4: No edges -> n isolated components (3)
print(count_components(3, []))