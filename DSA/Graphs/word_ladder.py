from collections import defaultdict, deque


def ladder_length(begin_word, end_word, word_list):
    if end_word not in word_list:
        return 0

    word_set = set(word_list)
    word_set.add(begin_word)

    word_len = len(begin_word)
    patterns = defaultdict(list)

    for word in word_set:
        for i in range(word_len):
            pattern = word[:i] + "*" + word[i + 1:]
            patterns[pattern].append(word)

    queue = deque([(begin_word, 1)])
    visited = {begin_word}

    while queue:
        curr_word, steps = queue.popleft()
        if curr_word == end_word:
            return steps

        for i in range(word_len):
            pattern = curr_word[:i] + "*" + curr_word[i + 1:]
            for neighbor in patterns[pattern]:
                if neighbor not in visited:
                    visited.add(neighbor)
                    queue.append((neighbor, steps + 1))
            patterns[pattern].clear()

    return 0


# Example 1: hit -> hot -> dot -> dog -> cog (5 words)
print(ladder_length("hit", "cog", ["hot", "dot", "dog", "lot", "log", "cog"]))

# Example 2: endWord "cog" not in wordList -> 0
print(ladder_length("hit", "cog", ["hot", "dot", "dog", "lot", "log"]))

# Example 3: Single-letter direct transformation -> 2
print(ladder_length("a", "c", ["a", "b", "c"]))

# Example 4: Disconnected dictionary -> 0
print(ladder_length("hit", "cog", ["hot", "lot", "cog"]))