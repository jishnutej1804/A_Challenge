class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def max_path_sum(root):
    best = float("-inf")

    def dfs(node):
        nonlocal best
        if node is None:
            return 0

        left_gain = max(dfs(node.left), 0)
        right_gain = max(dfs(node.right), 0)

        # Path splitting at current node (left -> node -> right)
        best = max(best, node.val + left_gain + right_gain)

        # Return best single downward branch to parent
        return node.val + max(left_gain, right_gain)

    dfs(root)
    return best


# Example 1: [1, 2, 3] -> 6 (2 -> 1 -> 3)
t1 = TreeNode(1, TreeNode(2), TreeNode(3))

# Example 2: [-10, 9, 20, None, None, 15, 7] -> 42 (15 -> 20 -> 7)
t2 = TreeNode(-10)
t2.left = TreeNode(9)
t2.right = TreeNode(20, TreeNode(15), TreeNode(7))

# Example 3: All negative [-3] -> -3
t3 = TreeNode(-3)

print(max_path_sum(t1))
print(max_path_sum(t2))
print(max_path_sum(t3))