from collections import defaultdict


def find_itinerary(tickets):
    graph = defaultdict(list)
    for src, dst in sorted(tickets, reverse=True):
        graph[src].append(dst)

    route = []
    stack = ["JFK"]

    while stack:
        while graph[stack[-1]]:
            stack.append(graph[stack[-1]].pop())
        route.append(stack.pop())

    return route[::-1]


# Example 1: Standard linear path -> ['JFK', 'MUC', 'LHR', 'SFO', 'SJC']
print(find_itinerary([["MUC", "LHR"], ["JFK", "MUC"], ["SFO", "SJC"], ["LHR", "SFO"]]))

# Example 2: Multiple valid paths, pick lexicographically smallest -> ['JFK', 'ATL', 'JFK', 'SFO', 'ATL', 'SFO']
print(find_itinerary([["JFK", "SFO"], ["JFK", "ATL"], ["SFO", "ATL"], ["ATL", "JFK"], ["ATL", "SFO"]]))

# Example 3: Dead-end lexical trap (KUL must be visited last) -> ['JFK', 'NRT', 'JFK', 'KUL']
print(find_itinerary([["JFK", "KUL"], ["JFK", "NRT"], ["NRT", "JFK"]]))