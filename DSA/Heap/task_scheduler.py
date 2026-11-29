def least_interval(tasks, n):
    frequency = {}

    for task in tasks:
        frequency[task] = frequency.get(task, 0) + 1

    max_frequency = max(frequency.values())

    max_count = 0
    for count in frequency.values():
        if count == max_frequency:
            max_count += 1

    time_needed = (max_frequency - 1) * (n + 1) + max_count

    return max(len(tasks), time_needed)


print(least_interval(["A", "A", "A", "B", "B", "B"], 2))
print(least_interval(["A", "A", "A", "B", "B", "B"], 0))
print(least_interval(["A", "A", "A", "B", "B", "B", "C", "C"], 2))
print(least_interval(["A", "A", "A", "A", "B", "B", "C", "C", "D"], 2))