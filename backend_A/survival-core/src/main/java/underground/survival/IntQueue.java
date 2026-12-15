
package underground.survival;

/** Linked FIFO queue: unresolved event IDs. */
final class IntQueue {

    private static final class Node {
        int id;
        Node next;

        Node(int id) {
            this.id = id;
        }
    }

    private Node head, tail;
    private int size;

    void offer(int id) {
        Node n = new Node(id);

        if (tail == null) {
            head = n;
        } else {
            tail.next = n;
        }

        tail = n;
        size++;
    }

    int peek() {
        return head == null ? 0 : head.id;
    }

    int poll() {
        if (head == null) {
            throw new IllegalStateException("Empty queue");
        }

        int id = head.id;
        head = head.next;

        if (head == null) {
            tail = null;
        }

        size--;
        return id;
    }

    int[] view() {
        int[] a = new int[size];
        int i = 0;

        for (Node n = head; n != null; n = n.next) {
            a[i++] = n.id;
        }

        return a;
    }

    void restore(int[] a) {
        head = tail = null;
        size = 0;

        for (int id : a) {
            offer(id);
        }
    }
}
