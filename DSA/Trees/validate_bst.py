class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def is_valid_bst(root):
    def validate(node, low, high):
        if node is None:
            return True
        if not (low < node.val < high):
            return False
        return (
            validate(node.left, low, node.val)
            and validate(node.right, node.val, high)
        )

    return validate(root, float("-inf"), float("inf"))


# Example 1: [2, 1, 3] -> True
root1 = TreeNode(2, TreeNode(1), TreeNode(3))

# Example 2: [5, 1, 4, None, None, 3, 6] -> False
root2 = TreeNode(5)
root2.left = TreeNode(1)
root2.right = TreeNode(4, TreeNode(3), TreeNode(6))

# Example 3: Subtree trap [5, 4, 6, None, None, 3, 7] -> False
root3 = TreeNode(5)
root3.left = TreeNode(4)
root3.right = TreeNode(6, TreeNode(3), TreeNode(7))

print(is_valid_bst(root1))
print(is_valid_bst(root2))
print(is_valid_bst(root3))