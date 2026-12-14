from collections import deque


def can_finish(num_courses, prerequisites):
    adj = [[] for _ in range(num_courses)]
    indegree = [0] * num_courses

    for course, prereq in prerequisites:
        adj[prereq].append(course)
        indegree[course] += 1

    queue = deque(i for i in range(num_courses) if indegree[i] == 0)
    completed = 0

    while queue:
        curr = queue.popleft()
        completed += 1
        for nxt in adj[curr]:
            indegree[nxt] -= 1
            if indegree[nxt] == 0:
                queue.append(nxt)

    return completed == num_courses


# Example 1: Valid prerequisite chain (0 -> 1) -> True
print(can_finish(2, [[1, 0]]))

# Example 2: Direct 2-cycle (0 <-> 1) -> False
print(can_finish(2, [[1, 0], [0, 1]]))

# Example 3: Multi-branch DAG -> True
print(can_finish(4, [[1, 0], [2, 0], [3, 1], [3, 2]]))

# Example 4: Disconnected cycle alongside valid courses -> False
print(can_finish(4, [[1, 0], [2, 3], [3, 2]]))