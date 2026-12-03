class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def kth_smallest(root, k):
    stack = []
    curr = root

    while curr or stack:
        while curr:
            stack.append(curr)
            curr = curr.left

        curr = stack.pop()
        k -= 1
        if k == 0:
            return curr.val

        curr = curr.right

    return -1


# Example 1: [3, 1, 4, None, 2], k = 1 -> 1
root1 = TreeNode(3)
root1.left = TreeNode(1, None, TreeNode(2))
root1.right = TreeNode(4)

# Example 2: [5, 3, 6, 2, 4, None, None, 1], k = 3 -> 3
root2 = TreeNode(5)
root2.left = TreeNode(3, TreeNode(2, TreeNode(1)), TreeNode(4))
root2.right = TreeNode(6)

print(kth_smallest(root1, 1))
print(kth_smallest(root2, 3))
print(kth_smallest(root2, 6))