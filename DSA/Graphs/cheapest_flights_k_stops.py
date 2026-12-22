def find_cheapest_price(n, flights, src, dst, k):
    prices = [float("inf")] * n
    prices[src] = 0

    for _ in range(k + 1):
        tmp = prices.copy()
        for u, v, w in flights:
            if prices[u] == float("inf"):
                continue
            if prices[u] + w < tmp[v]:
                tmp[v] = prices[u] + w
        prices = tmp

    return prices[dst] if prices[dst] != float("inf") else -1


# Example 1: 0 -> 1 -> 2 -> 3 costs 700 within 1 stop (0 -> 1 -> 3 costs 700; 0 -> 1 -> 2 -> 3 exceeds 1 stop) -> 700
print(
    find_cheapest_price(
        4,
        [[0, 1, 100], [1, 2, 100], [2, 0, 100], [1, 3, 600], [2, 3, 200]],
        0,
        3,
        1,
    )
)

# Example 2: 0 -> 1 -> 2 costs 200 within 1 stop -> 200
print(find_cheapest_price(3, [[0, 1, 100], [1, 2, 100], [0, 2, 500]], 0, 2, 1))

# Example 3: Direct flight only (0 stops) -> 500
print(find_cheapest_price(3, [[0, 1, 100], [1, 2, 100], [0, 2, 500]], 0, 2, 0))

# Example 4: Destination unreachable -> -1
print(find_cheapest_price(3, [[0, 1, 100]], 0, 2, 1))