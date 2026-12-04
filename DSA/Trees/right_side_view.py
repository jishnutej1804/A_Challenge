from collections import deque


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def right_side_view(root):
    if root is None:
        return []

    result = []
    queue = deque([root])

    while queue:
        level_size = len(queue)
        for i in range(level_size):
            node = queue.popleft()
            if i == level_size - 1:
                result.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)

    return result


# Example 1: [1, 2, 3, None, 5, None, 4] -> [1, 3, 4]
root1 = TreeNode(1)
root1.left = TreeNode(2, None, TreeNode(5))
root1.right = TreeNode(3, None, TreeNode(4))

# Example 2: [1, 2, 3, 4, None, None, None, 5] -> [1, 3, 4, 5]
root2 = TreeNode(1)
root2.left = TreeNode(2, TreeNode(4, TreeNode(5)))
root2.right = TreeNode(3)

print(right_side_view(root1))
print(right_side_view(root2))
print(right_side_view(None))