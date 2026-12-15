
package underground.survival;

/** BST keyed by ID. Fixed catalogue; zero stock is not a deleted definition. */
final class Inventory {

    private static final class Node {
        int id, qty;
        boolean damaged, destroyed;
        Node left, right;

        Node(int id) {
            this.id = id;
        }
    }

    private Node root;

    Inventory() {
        for (int id : new int[]{8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15}) {
            root = insert(root, id);
        }
    }

    private Node insert(Node n, int id) {
        if (n == null) return new Node(id);

        if (id < n.id) {
            n.left = insert(n.left, id);
        } else if (id > n.id) {
            n.right = insert(n.right, id);
        }

        return n;
    }

    private Node node(int id) {
        Item.byId(id);

        Node n = root;

        while (n != null && n.id != id) {
            n = id < n.id ? n.left : n.right;
        }

        return n;
    }

    int qty(int id) {
        return node(id).qty;
    }

    boolean usable(int id) {
        Node n = node(id);
        return n.qty > 0 && !n.damaged;
    }

    void add(int id, int amount) {
        if (amount < 0) {
            throw new IllegalArgumentException("Negative amount");
        }

        Node n = node(id);
        n.qty = Math.addExact(n.qty, amount);

        if (amount > 0) {
            n.destroyed = false;
        }
    }

    void take(int id, int amount) {
        if (amount < 0 || qty(id) < amount) {
            throw new IllegalArgumentException("Insufficient item " + id);
        }

        Node n = node(id);
        n.qty -= amount;

        if (n.qty == 0) {
            n.damaged = false;
        }
    }

    void lose(int id, int amount) {
        take(id, Math.min(qty(id), Math.max(0, amount)));
    }

    void damage(int id) {
        Node n = node(id);

        if (n.qty == 0 || Item.byId(id).consumable) {
            return;
        }

        if (n.damaged) {
            n.qty--;
            n.damaged = false;
            n.destroyed = n.qty == 0;
        } else {
            n.damaged = true;
        }
    }

    void repair(int id) {
        node(id).damaged = false;
    }

    boolean damaged(int id) {
        return node(id).damaged;
    }

    ItemView[] views() {
        ItemView[] out = new ItemView[15];
        walk(root, out);
        return out;
    }

    private void walk(Node n, ItemView[] out) {
        if (n == null) return;

        walk(n.left, out);

        Item i = Item.byId(n.id);

        out[n.id - 1] = new ItemView(
            n.id,
            i.name(),
            n.qty,
            n.qty == 0
                ? (n.destroyed ? "DESTROYED" : "ABSENT")
                : n.damaged ? "DAMAGED" : "AVAILABLE",
            i.slots,
            i.consumable
        );

        walk(n.right, out);
    }

    void restore(ItemView[] a) {
        for (ItemView v : a) {
            Node n = node(v.id());
            n.qty = v.quantity();
            n.damaged = v.condition().equals("DAMAGED");
            n.destroyed = v.condition().equals("DESTROYED");
        }
    }

    int[] traverse(String order) {
        int[] out = new int[15];
        visit(root, order, out, new int[]{0});
        return out;
    }

    private void visit(Node n, String order, int[] out, int[] i) {
        if (n == null) return;

        if (order.equals("PRE")) {
            out[i[0]++] = n.id;
        }

        visit(n.left, order, out, i);

        if (order.equals("IN")) {
            out[i[0]++] = n.id;
        }

        visit(n.right, order, out, i);

        if (order.equals("POST")) {
            out[i[0]++] = n.id;
        }
    }
}
