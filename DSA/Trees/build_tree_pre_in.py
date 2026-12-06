from collections import deque


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def build_tree(preorder, inorder):
    inorder_index = {val: idx for idx, val in enumerate(inorder)}
    pre_idx = 0

    def helper(in_left, in_right):
        nonlocal pre_idx
        if in_left > in_right:
            return None

        root_val = preorder[pre_idx]
        pre_idx += 1
        root = TreeNode(root_val)

        mid = inorder_index[root_val]
        root.left = helper(in_left, mid - 1)
        root.right = helper(mid + 1, in_right)
        return root

    return helper(0, len(inorder) - 1)


def level_order_list(root):
    if root is None:
        return []
    res = []
    q = deque([root])
    while q:
        node = q.popleft()
        if node:
            res.append(node.val)
            q.append(node.left)
            q.append(node.right)
        else:
            res.append(None)
    while res and res[-1] is None:
        res.pop()
    return res


# Example 1: preorder = [3, 9, 20, 15, 7], inorder = [9, 3, 15, 20, 7] -> [3, 9, 20, None, None, 15, 7]
t1 = build_tree([3, 9, 20, 15, 7], [9, 3, 15, 20, 7])

# Example 2: single node [-1], [-1] -> [-1]
t2 = build_tree([-1], [-1])

print(level_order_list(t1))
print(level_order_list(t2))