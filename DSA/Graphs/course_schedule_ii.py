from collections import deque


def find_order(num_courses, prerequisites):
    adj = [[] for _ in range(num_courses)]
    indegree = [0] * num_courses

    for course, prereq in prerequisites:
        adj[prereq].append(course)
        indegree[course] += 1

    queue = deque(i for i in range(num_courses) if indegree[i] == 0)
    order = []

    while queue:
        curr = queue.popleft()
        order.append(curr)
        for nxt in adj[curr]:
            indegree[nxt] -= 1
            if indegree[nxt] == 0:
                queue.append(nxt)

    return order if len(order) == num_courses else []


# Example 1: 2 courses, 0 -> 1 -> [0, 1]
print(find_order(2, [[1, 0]]))

# Example 2: 4-node diamond DAG -> [0, 1, 2, 3] (or [0, 2, 1, 3])
print(find_order(4, [[1, 0], [2, 0], [3, 1], [3, 2]]))

# Example 3: Single course with no prerequisites -> [0]
print(find_order(1, []))

# Example 4: Cycle present -> []
print(find_order(3, [[1, 0], [2, 1], [0, 2]]))