class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def lowest_common_ancestor(root, p, q):
    if root is None:
        return None

    if p.val < root.val and q.val < root.val:
        return lowest_common_ancestor(root.left, p, q)
    if p.val > root.val and q.val > root.val:
        return lowest_common_ancestor(root.right, p, q)

    return root


# Example BST: [6, 2, 8, 0, 4, 7, 9, None, None, 3, 5]
root = TreeNode(6)
root.left = TreeNode(2, TreeNode(0), TreeNode(4, TreeNode(3), TreeNode(5)))
root.right = TreeNode(8, TreeNode(7), TreeNode(9))

print(lowest_common_ancestor(root, TreeNode(2), TreeNode(8)).val)
print(lowest_common_ancestor(root, TreeNode(2), TreeNode(4)).val)
print(lowest_common_ancestor(TreeNode(2, TreeNode(1)), TreeNode(2), TreeNode(1)).val)