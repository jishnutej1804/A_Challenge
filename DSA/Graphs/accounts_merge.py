from collections import defaultdict


def accounts_merge(accounts):
    n = len(accounts)
    parent = list(range(n))
    rank = [0] * n

    def find(x):
        if parent[x] != x:
            parent[x] = find(parent[x])
        return parent[x]

    def union(x, y):
        rx, ry = find(x), find(y)
        if rx == ry:
            return
        if rank[rx] < rank[ry]:
            parent[rx] = ry
        elif rank[rx] > rank[ry]:
            parent[ry] = rx
        else:
            parent[ry] = rx
            rank[rx] += 1

    email_to_acc = {}
    for i, acc in enumerate(accounts):
        for email in acc[1:]:
            if email in email_to_acc:
                union(i, email_to_acc[email])
            else:
                email_to_acc[email] = i

    email_groups = defaultdict(list)
    for email, acc_idx in email_to_acc.items():
        email_groups[find(acc_idx)].append(email)

    result = []
    for root, emails in email_groups.items():
        result.append([accounts[root][0]] + sorted(emails))
    return result


# Example 1: Two Johns merge via shared johnsmith@mail.com; third John and Mary stay separate
print(
    accounts_merge(
        [
            ["John", "johnsmith@mail.com", "john_newyork@mail.com"],
            ["John", "johnsmith@mail.com", "john00@mail.com"],
            ["Mary", "mary@mail.com"],
            ["John", "johnnybravo@mail.com"],
        ]
    )
)

# Example 2: Chain merge across 3 accounts
print(
    accounts_merge(
        [
            ["Gabe", "Gabe0@m.co", "Gabe3@m.co", "Gabe1@m.co"],
            ["Kevin", "Kevin3@m.co", "Kevin5@m.co", "Kevin0@m.co"],
            ["Ethan", "Ethan5@m.co", "Ethan4@m.co", "Ethan0@m.co"],
            ["Hanzo", "Hanzo3@m.co", "Hanzo1@m.co", "Hanzo0@m.co"],
            ["Fern", "Fern5@m.co", "Fern1@m.co", "Fern0@m.co"],
        ]
    )
)