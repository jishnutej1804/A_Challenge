from collections import defaultdict, deque


def alien_order(words):
    graph = defaultdict(set)
    indegree = {c: 0 for w in words for c in w}

    for i in range(len(words) - 1):
        w1, w2 = words[i], words[i + 1]
        min_len = min(len(w1), len(w2))

        if len(w1) > len(w2) and w1[:min_len] == w2[:min_len]:
            return ""

        for j in range(min_len):
            if w1[j] != w2[j]:
                if w2[j] not in graph[w1[j]]:
                    graph[w1[j]].add(w2[j])
                    indegree[w2[j]] += 1
                break

    queue = deque([c for c in indegree if indegree[c] == 0])
    result = []

    while queue:
        curr = queue.popleft()
        result.append(curr)
        for nxt in graph[curr]:
            indegree[nxt] -= 1
            if indegree[nxt] == 0:
                queue.append(nxt)

    return "".join(result) if len(result) == len(indegree) else ""


# Example 1: Standard valid ordering -> wertf
print(alien_order(["wrt", "wrf", "er", "ett", "rftt"]))

# Example 2: Simple 3-letter ordering -> zx
print(alien_order(["z", "x"]))

# Example 3: Cycle z -> x -> z -> ""
print(repr(alien_order(["z", "x", "z"])))

# Example 4: Invalid prefix ("abc" before "ab") -> ""
print(repr(alien_order(["abc", "ab"])))