from collections import deque


class Node:
    def __init__(self, val=0, neighbors=None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []


def clone_graph(node):
    if not node:
        return None

    old_to_new = {}

    def dfs(curr):
        if curr in old_to_new:
            return old_to_new[curr]

        copy = Node(curr.val)
        old_to_new[curr] = copy
        for nei in curr.neighbors:
            copy.neighbors.append(dfs(nei))
        return copy

    return dfs(node)


def build_graph(adj_list):
    if not adj_list:
        return None
    nodes = [Node(i + 1) for i in range(len(adj_list))]
    for i, neighbors in enumerate(adj_list):
        nodes[i].neighbors = [nodes[nei - 1] for nei in neighbors]
    return nodes[0]


def serialize_graph(node):
    if not node:
        return []
    visited = {node}
    q = deque([node])
    adj = {}
    while q:
        curr = q.popleft()
        adj[curr.val] = [nei.val for nei in curr.neighbors]
        for nei in curr.neighbors:
            if nei not in visited:
                visited.add(nei)
                q.append(nei)
    return [adj[i] for i in range(1, len(adj) + 1)]


# Example 1: 4-node cycle [[2,4],[1,3],[2,4],[1,3]]
orig1 = build_graph([[2, 4], [1, 3], [2, 4], [1, 3]])
cloned1 = clone_graph(orig1)
print(serialize_graph(cloned1), orig1 is not cloned1)

# Example 2: Single isolated node [[]]
orig2 = build_graph([[]])
cloned2 = clone_graph(orig2)
print(serialize_graph(cloned2), orig2 is not cloned2)

# Example 3: Empty graph -> None
print(clone_graph(None))